import type {
  ComponentFilter,
  Criteria,
  IComboFilter,
  IComboValue,
  SearchLink,
} from '~/@types/search-share';
import type { Criteria as ServerCriteria } from '~/@types/uecapabilityparser';
import {
  type SearchField,
  fromBandValue,
  newSearchField,
  resolveSearchField,
  toCriteria,
} from './advancedsearch';
import {
  type ComboFilter,
  type ComboType,
  getKnownChoices,
  newComboFilter,
  targetToScope,
} from './combo-filters';

const operators: Record<string, ComboFilter['operator']> = {
  GREATER_OR_EQUAL: '>=',
  EQUALS: '=',
  LESS_OR_EQUAL: '<=',
};

/** DL_TOTAL_BW -> dl-total-bw */
const toId = (name: string) => name.toLowerCase().replaceAll('_', '-');

const toText = (value?: number | null) => value?.toString() ?? '';

/** HAS_ANY -> any */
const toMatch = (value?: string): ComboFilter['match'] =>
  (value ?? 'HAS_ANY')
    .toLowerCase()
    .replace(/^has_/, '') as ComboFilter['match'];

/** The text of the combo search, e.g. n78C44:100_60|A2 */
function toComponentText(it: ComponentFilter, type: ComboType) {
  const write = (direction: 'dl' | 'ul') => {
    const { bwClass, minMimo = [], minBw = [] } = it[direction]!;
    const bw = minBw.length > 0 ? `:${minBw.join('_')}` : '';
    return `${bwClass ?? '*'}${minMimo.join('')}${bw}`;
  };
  const prefix = it.nr && type === 'endc' ? 'n' : '';
  const directions = (['dl', 'ul'] as const).filter((name) => it[name]);
  return `${prefix}${it.band}${directions.map(write).join('|')}`;
}

function fromComboFilter(
  filter: IComboFilter,
  type: ComboType,
): Partial<ComboFilter>[] {
  switch (filter.type as string) {
    case 'components': {
      const { components } = filter as IComboFilter.components;
      const isUplink = components.every((it) => !it.dl);
      return [
        {
          kind: isUplink ? 'ul-components' : 'dl-components',
          text: components.map((it) => toComponentText(it, type)).join('+'),
        },
      ];
    }
    case 'carrierNumber': {
      const it = filter as IComboFilter.carrierNumber;
      const kind = toId(it.field);
      const target = {
        bands: it.target?.bands ?? [],
        match: toMatch(it.target?.match),
      };
      return [
        {
          kind,
          operator: operators[it.operator],
          value: String(it.value),
          scope: targetToScope(target, kind, type),
        },
      ];
    }
    case 'modulation': {
      const it = filter as IComboFilter.modulation;
      return [
        {
          kind: toId(it.field),
          operator: operators[it.operator],
          // qam256 -> 256, as stored in the UI
          value: String(it.value).replace(/^qam/, ''),
        },
      ];
    }
    case 'totalNumber': {
      const it = filter as IComboFilter.totalNumber;
      return [
        {
          kind: toId(it.field),
          operator: operators[it.operator],
          value: String(it.value),
        },
      ];
    }
    case 'scs': {
      const it = filter as IComboFilter.scs;
      return [
        {
          kind: 'scs',
          operator: operators[it.operator],
          value: String(it.value),
        },
      ];
    }
    case 'bcs': {
      const it = filter as IComboFilter.bcs;
      return [
        {
          kind: toId(it.field),
          match: toMatch(it.match),
          selected: it.value,
        },
      ];
    }
    case 'ulTxSwitch': {
      const it = filter as IComboFilter.ulTxSwitch;
      const option = it.option as string | undefined;
      return [
        {
          kind: 'ul-tx-switch',
          txSwitch: {
            release: toText(it.minRelease),
            // MODE_1T2T -> 1Tx-2Tx
            mode: it.mode ? `${it.mode[5]}Tx-${it.mode[7]}Tx` : '',
            option: option
              ? option === 'DUAL_UL'
                ? 'Dual UL'
                : 'Switched UL'
              : '',
            pair: it.bands?.map((band) => `n${band}`).join('-') ?? '',
          },
        },
      ];
    }
    default:
      throw new Error(`Unknown filter ${filter.type}`);
  }
}

function fromComboValue(value: IComboValue, type: ComboType): ComboFilter[] {
  const choices = getKnownChoices(type);
  if ((value.type as string) !== 'filters') {
    throw new Error(`Unknown combo value ${value.type}`);
  }
  const filters = (value as IComboValue.filters).filters.flatMap((it) =>
    fromComboFilter(it, type),
  );
  return filters.map((it, id) => {
    if (!(it.kind! in choices.values)) {
      throw new Error(`Unknown filter ${it.kind}`);
    }
    return { ...newComboFilter(it.kind!, choices), ...it, id };
  });
}

function toBandText(it: any) {
  return String(it.band);
}

const hasBandDetails = (value: any) =>
  Array.isArray(value) &&
  value.some(
    (it) =>
      it.minMimoDl != null ||
      it.minMimoUl != null ||
      it.minPowerClass != null ||
      it.supportedBw != null,
  );

/** The filter of the form that makes this criteria, the inverse of toCriteria. */
export function fromCriteria(criteria: Criteria, id: number): SearchField {
  const { field, comparator } = criteria;
  const value: any = criteria.value;
  const {
    field: name,
    info,
    variant,
  } = resolveSearchField(field, hasBandDetails(value));
  const { type, comboType } = info;
  const search = {
    ...newSearchField(name, id),
    comparator,
    variant: variant?.value ?? '',
  };
  const advanced = variant?.advanced;
  // Without a value the comparator doesn't need it
  if (value == null) return search;

  switch (type) {
    case 'date':
      return { ...search, value: new Date(value).toISOString().slice(0, 10) };
    case 'strings':
      return { ...search, value: value.join(', ') };
    case 'bands':
      if (advanced) {
        return {
          ...search,
          bands: value.map((it: any, index: number) =>
            fromBandValue(it, index),
          ),
        };
      }
      return {
        ...search,
        value: value.map(toBandText).join(', '),
      };
    case 'combos':
      return {
        ...search,
        combos: value.map((it: IComboValue, index: number) => ({
          id: index,
          value: fromComboValue(it, comboType!),
        })),
      };
    default:
      return { ...search, value: String(value) };
  }
}

/** Check that a criteria of a link can be shown in the form. */
export function isSearchCriteria(criteria: any): criteria is Criteria {
  try {
    toCriteria(fromCriteria(criteria, 0));
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}

/** Raw deflate, then base64url: it doesn't need to be escaped in a URL */
async function compress(text: string) {
  const stream = new Blob([text])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = '';
  bytes.forEach((it) => (binary += String.fromCharCode(it)));
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

async function decompress(text: string) {
  const bytes = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
  const stream = new Blob([Uint8Array.from(bytes, (it) => it.charCodeAt(0))])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

/** The filter of a search to put in its link */
export async function encodeFilter(criteria: SearchLink) {
  return compress(JSON.stringify(criteria));
}

/** Criteria of a [filter] made by encodeFilter, undefined if it's wrong */
export async function parseFilter(
  filter: string,
): Promise<ServerCriteria[] | undefined> {
  try {
    const criteria = JSON.parse(await decompress(filter));
    const isValid =
      Array.isArray(criteria) &&
      criteria.length > 0 &&
      criteria.every(isSearchCriteria);
    return isValid ? (criteria as ServerCriteria[]) : undefined;
  } catch (err) {
    console.error(err);
    return undefined;
  }
}
