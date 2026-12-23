import type {
  Bandwidth,
  ComponentLte,
  ComponentNr,
  Mimo,
} from '~/@types/uecapabilityparser';
import type { ComboType } from './combo-filters';
import { bwClassCCs, meetsMinimums, perCarrier } from './combos';

type Component = ComponentLte | ComponentNr;

interface SearchDirection {
  bwClass: string;
  mimo?: number[];
  bw?: number[];
}

export interface SearchComponent {
  band: number;
  nr: boolean;
  dl: SearchDirection;
  ul?: SearchDirection;
}

export class ComboSearchError extends Error {}

const lteClasses = /^[A-F]$/;
const nrFr1Classes = /^[A-EG-O]$/;
const nrFr2Classes = /^([A-M]|[O-W]|R([2-9]|1[0-2]))$/;

function isValidClass(band: number, bwClass: string, nr: boolean) {
  if (!nr) {
    return lteClasses.test(bwClass);
  }
  return (band <= 256 ? nrFr1Classes : nrFr2Classes).test(bwClass);
}

/** A single value is valid for all carriers. */
function expand(values: number[], carriers: number): number[] | undefined {
  if (values.length === 1) {
    return new Array(carriers).fill(values[0]);
  }
  return values.length === carriers ? values : undefined;
}

/**
 * Parse a class followed by optional MIMO layers, like "A4", "C42" or "R222".
 *
 * FR2 classes can end with a number (R2-R12). Use the longest class that leaves
 * a valid number of layers, so "R222" is the class R2 with 2 layers on both
 * carriers, and "R22222" is the class R with 2 layers on five carriers.
 */
function parseClass(
  input: string,
  band: number,
  nr: boolean,
): SearchDirection | undefined {
  for (let length = Math.min(3, input.length); length > 0; length--) {
    const bwClass = input.slice(0, length);
    if (!isValidClass(band, bwClass, nr)) {
      continue;
    }
    const layers = [...input.slice(length)].map(Number);
    if (layers.length === 0) {
      return { bwClass };
    }
    const mimo = expand(layers, bwClassCCs(band, bwClass, nr));
    if (mimo !== undefined) {
      return { bwClass, mimo };
    }
  }
  return undefined;
}

function parseComponent(input: string): SearchComponent {
  // band, class and MIMO DL, BW DL, class and MIMO UL, BW UL
  const match =
    /^(N?)(\d+)([A-Z]\d*)(?::([\d_]+))?(?:\|?([A-Z]\d*)(?::([\d_]+))?)?$/.exec(
      input,
    );
  if (match === null) {
    throw new ComboSearchError(`"${input}" is not a valid component`);
  }

  const nr = match[1] !== '';
  const band = parseInt(match[2]);

  const parseDirection = (classAndMimo: string, bwStr?: string) => {
    const direction = parseClass(classAndMimo, band, nr);
    if (direction === undefined) {
      throw new ComboSearchError(
        `"${classAndMimo}" is not a valid class or number of layers in "${input}"`,
      );
    }
    if (bwStr !== undefined) {
      if (!nr) {
        throw new ComboSearchError(
          `Bandwidth is available only for NR bands, but "${input}" is LTE`,
        );
      }
      const bws = bwStr.split('_').map((it) => parseInt(it));
      direction.bw = expand(bws, bwClassCCs(band, direction.bwClass, nr));
      if (direction.bw === undefined || bws.some(isNaN)) {
        throw new ComboSearchError(`"${bwStr}" is not valid in "${input}"`);
      }
    }
    return direction;
  };

  return {
    band,
    nr,
    dl: parseDirection(match[3], match[4]),
    ul: match[5] ? parseDirection(match[5], match[6]) : undefined,
  };
}

/**
 * Parse a combo like "1A4+3C44A+n78C44:100_60|A2:100". Layers and bandwidths are
 * optional. Throw ComboSearchError if it's invalid.
 */
export function parseComboSearch(
  input: string,
  type: ComboType,
): SearchComponent[] {
  const text = input.replace(/\s/g, '').toUpperCase();
  if (text === '') {
    return [];
  }
  const components = text.split('+').map(parseComponent);

  if (type === 'lteca' && components.some((it) => it.nr)) {
    throw new ComboSearchError('LTE CA combos have only LTE bands');
  }
  if ((type === 'nrca' || type === 'nrdc') && components.some((it) => !it.nr)) {
    throw new ComboSearchError('NR bands must start with n, e.g. n78A');
  }
  return components;
}

/** Check that the carriers, in any order, have at least the required values. */
function atLeast(required: number[] | undefined, actual: number[]) {
  return required === undefined || meetsMinimums(actual, required);
}

function matchesDirection(
  { band, nr }: SearchComponent,
  search: SearchDirection,
  bwClass?: string,
  mimo?: Mimo,
  bw?: Bandwidth,
) {
  if (search.bwClass !== bwClass) {
    return false;
  }
  const carriers = bwClassCCs(band, bwClass, nr);
  return (
    atLeast(search.mimo, perCarrier<number>(mimo, carriers)) &&
    atLeast(search.bw, perCarrier<number>(bw, carriers))
  );
}

function matchesComponent(search: SearchComponent, component: Component) {
  if (search.band !== component.band) {
    return false;
  }
  const { maxBwDl, maxBwUl } = component as ComponentNr;
  const { bwClassDl, bwClassUl, mimoDl, mimoUl } = component;
  return (
    matchesDirection(search, search.dl, bwClassDl, mimoDl, maxBwDl) &&
    (search.ul === undefined ||
      matchesDirection(search, search.ul, bwClassUl, mimoUl, maxBwUl))
  );
}

/** Check that each search component matches a different component. */
function matchesAll(search: SearchComponent[], components: Component[]) {
  if (search.length === 0) {
    return true;
  }
  const [first, ...others] = search;
  return components.some(
    (component, index): boolean =>
      matchesComponent(first, component) &&
      matchesAll(
        others,
        components.filter((_, otherIndex) => otherIndex !== index),
      ),
  );
}

/**
 * Check that the combo contains all the components of the search. LTE and NR
 * are separate because their bands can have the same number.
 */
export function matchesComboSearch(
  search: SearchComponent[],
  componentsLte: ComponentLte[],
  componentsNr: ComponentNr[],
): boolean {
  return (
    matchesAll(
      search.filter((it) => !it.nr),
      componentsLte,
    ) &&
    matchesAll(
      search.filter((it) => it.nr),
      componentsNr,
    )
  );
}
