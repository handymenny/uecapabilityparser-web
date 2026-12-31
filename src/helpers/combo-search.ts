import type {
  Bandwidth,
  ComponentLte,
  ComponentNr,
  Mimo,
} from '~/@types/uecapabilityparser';
import type { ComboComponents, ComboType } from './combo-filters';
import { bwClassCCs, meetsMinimums, perCarrier } from './combos';

type Component = ComponentLte | ComponentNr;

/** Class, minimum layers and minimum bandwidths of the carriers. */
export interface ComponentSpec {
  /** Any class if missing */
  bwClass?: string;
  mimo?: number[];
  bw?: number[];
}

export interface SearchComponent {
  band: number;
  nr: boolean;
  /** At least one direction is set */
  dl?: ComponentSpec;
  ul?: ComponentSpec;
}

export class ComboSearchError extends Error {}

const lteClasses = /^[A-F]$/;
const nrFr1Classes = /^[A-EG-O]$/;
const nrFr2Classes = /^([A-M]|[O-W]|R([2-9]|1[0-2]))$/;

const isNrOnly = (type: ComboType) => type === 'nrca' || type === 'nrdc';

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
): ComponentSpec | undefined {
  if (input.startsWith('*')) {
    const layers = [...input.slice(1)].map(Number);
    return layers.length > 0 ? { mimo: layers } : {};
  }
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

function parseComponent(input: string, type: ComboType): SearchComponent {
  // band, class and MIMO DL, BW DL, class and MIMO UL, BW UL
  const match =
    /^(N?)(\d+)([A-Z*]\d*)?(?::([\d_]+))?(?:\|?([A-Z*]\d*)(?::([\d_]+))?)?$/.exec(
      input,
    );
  if (match === null) {
    throw new ComboSearchError(`"${input}" is not a valid component`);
  }

  const prefix = match[1];
  // Only EN-DC needs the prefix, to distinguish NR from LTE
  const nr = prefix === 'N' || (prefix === '' && isNrOnly(type));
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
      direction.bw =
        direction.bwClass === undefined
          ? bws
          : expand(bws, bwClassCCs(band, direction.bwClass, nr));
      if (direction.bw === undefined || bws.some(isNaN)) {
        throw new ComboSearchError(`"${bwStr}" is not valid in "${input}"`);
      }
    }
    return direction;
  };

  return {
    band,
    nr,
    dl: parseDirection(match[3] ?? '*', match[4]),
    ul: match[5] ? parseDirection(match[5], match[6]) : undefined,
  };
}

/**
 * Parse a combo like "1A4+3C44A+n78C44:100_60|A2:100". Layers and bandwidths are
 * optional, and a band alone or with * matches any class, like "78*4:100". For
 * the uplink, the components have only one class, like "1A+n78A2". NR bands need
 * the prefix only in EN-DC.
 * Throw ComboSearchError if it's invalid.
 */
export function parseComboSearch(
  input: string,
  type: ComboType,
  direction: 'dl' | 'ul' = 'dl',
): SearchComponent[] {
  const text = input.replace(/\s/g, '').toUpperCase();
  if (text === '') {
    return [];
  }
  const components = text.split('+').map((it) => parseComponent(it, type));

  if (type === 'lteca' && components.some((it) => it.nr)) {
    throw new ComboSearchError('LTE CA combos have only LTE bands');
  }
  if (direction === 'ul') {
    if (components.some((it) => it.ul)) {
      throw new ComboSearchError('Use only the uplink class, e.g. 1A');
    }
    return components.map(({ dl, ...others }) => ({ ...others, ul: dl }));
  }
  return components;
}

/**
 * Bands and classes of a direction of a combo, as parseComboSearch reads them,
 * for example "3A + n78A". Empty if the combo doesn't have the direction.
 */
export function comboToSearch(
  { lte, nr }: ComboComponents,
  type: ComboType,
  direction: 'dl' | 'ul',
) {
  const toText = (component: Component, prefix: string) => {
    const { band, bwClassDl, bwClassUl } = component;
    const bwClass = direction === 'dl' ? bwClassDl : bwClassUl;
    return bwClass ? [prefix + band + bwClass] : [];
  };
  return [
    ...lte.flatMap((it) => toText(it, '')),
    ...nr.flatMap((it) => toText(it, type === 'endc' ? 'n' : '')),
  ].join(' + ');
}

/** Check that the carriers, in any order, have at least the required values. */
function atLeast(required: number[] | undefined, actual: number[]) {
  return required === undefined || meetsMinimums(actual, required);
}

function matchesDirection(
  { band, nr }: SearchComponent,
  search: ComponentSpec,
  bwClass?: string,
  mimo?: Mimo,
  bw?: Bandwidth,
) {
  if (
    bwClass === undefined ||
    (search.bwClass !== undefined && search.bwClass !== bwClass)
  ) {
    return false;
  }
  const carriers = bwClassCCs(band, bwClass, nr);
  // If the class isn't in the search, the number of carriers is known only now
  const required = (values?: number[]) =>
    values && (expand(values, carriers) ?? values);
  return (
    atLeast(required(search.mimo), perCarrier<number>(mimo, carriers)) &&
    atLeast(required(search.bw), perCarrier<number>(bw, carriers))
  );
}

function matchesComponent(search: SearchComponent, component: Component) {
  if (search.band !== component.band) {
    return false;
  }
  const { maxBwDl, maxBwUl } = component as ComponentNr;
  const { bwClassDl, bwClassUl, mimoDl, mimoUl } = component;
  return (
    (search.dl === undefined ||
      matchesDirection(search, search.dl, bwClassDl, mimoDl, maxBwDl)) &&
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
