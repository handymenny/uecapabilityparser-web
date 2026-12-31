import type {
  ComponentFilter,
  IComboFilter,
  IComboValue,
} from '~/@types/uecapabilityparser';
import {
  type ChipMatch,
  type ChipOperator,
  type ComboFilter,
  type ComboType,
  filterKinds,
  getFilterLabel,
  isActive,
  scopeToTarget,
} from './combo-filters';
import { type SearchComponent, parseComboSearch } from './combo-search';

const comparators: Record<ChipOperator, string> = {
  '>=': 'GREATER_OR_EQUAL',
  '=': 'EQUALS',
  '<=': 'LESS_OR_EQUAL',
};

const matches: Record<ChipMatch, string> = {
  any: 'HAS_ANY',
  all: 'HAS_ALL',
  none: 'HAS_NONE',
};

/** Names of the server, e.g. dl-total-bw -> DL_TOTAL_BW */
const toServerName = (id: string) => id.toUpperCase().replaceAll('-', '_');

/** Name of the filter in the searchable fields of the server. */
export function getServerFilter(kind: string) {
  const { mode } = filterKinds[kind];
  return mode === 'components' ? 'COMPONENTS' : toServerName(kind);
}

function toComponentFilter(component: SearchComponent): ComponentFilter {
  const { band, nr, dl, ul } = component;
  const toDirection = (spec?: SearchComponent['dl']) =>
    spec && { bwClass: spec.bwClass, minMimo: spec.mimo, minBw: spec.bw };
  return { band, nr, dl: toDirection(dl), ul: toDirection(ul) };
}

/** n78-n1 -> [78, 1] */
function parsePair(pair: string) {
  const bands = pair.split(/[-+,\s]+/).map((it) => it.replace(/^n/i, ''));
  if (!bands.every((it) => /^\d+$/.test(it))) {
    throw new Error(`"${pair}" is not a valid band pair, use e.g. n1-n78`);
  }
  return bands.map(Number);
}

/** The filter must be active. */
function toServerFilter(filter: ComboFilter, type: ComboType): IComboFilter {
  const { kind, operator, value, scope, selected, match, txSwitch } = filter;
  const { serverType, direction } = filterKinds[kind];

  switch (serverType) {
    case 'components':
      return {
        type: 'components',
        components: parseComboSearch(filter.text, type, direction).map(
          toComponentFilter,
        ),
      } as IComboFilter.components;
    case 'bcs':
      return {
        type: 'bcs',
        field: toServerName(kind),
        match: matches[match],
        value: selected,
      } as IComboFilter.bcs;
    case 'ulTxSwitch': {
      const { release, mode, option, pair } = txSwitch;
      return {
        type: 'ulTxSwitch',
        ...(release && { minRelease: Number(release) }),
        // 1Tx-2Tx -> MODE_1T2T
        ...(mode && { mode: `MODE_${mode.replace(/x|-/g, '')}` }),
        ...(option && { option: option.toUpperCase().replace(' ', '_') }),
        ...(pair.trim() && { bands: parsePair(pair.trim()) }),
      } as IComboFilter.ulTxSwitch;
    }
    case 'carrierNumber': {
      const target = scopeToTarget(scope, kind, type);
      return {
        type: 'carrierNumber',
        field: toServerName(kind),
        operator: comparators[operator],
        value: Number(value),
        target: {
          bands: target.bands,
          match: matches[target.match],
        },
      } as IComboFilter.carrierNumber;
    }
    case 'modulation':
      return {
        type: 'modulation',
        field: toServerName(kind),
        operator: comparators[operator],
        // The UI uses 256, while the server expects qam256
        value: value.startsWith('qam') ? value : `qam${value}`,
      } as IComboFilter.modulation;
    case 'totalNumber':
      return {
        type: 'totalNumber',
        field: toServerName(kind),
        operator: comparators[operator],
        value: Number(value),
      } as IComboFilter.totalNumber;
    case 'scs':
      return {
        type: 'scs',
        operator: comparators[operator],
        value: Number(value),
      } as IComboFilter.scs;
  }
}

/**
 * Convert the filters to a query of the server, where the same combo must match
 * all of them. Throw an error if one is empty or invalid.
 */
export function toComboValue(
  filters: ComboFilter[],
  type: ComboType,
): IComboValue {
  for (const filter of filters) {
    const { mode } = filterKinds[filter.kind];
    // The search is empty also when the text is wrong
    if (mode === 'components' ? !filter.text.trim() : !isActive(filter)) {
      throw new Error(
        `Insert a value for "${getFilterLabel(filter.kind, type)}"`,
      );
    }
  }

  return {
    type: 'filters',
    filters: filters.map((it) => toServerFilter(it, type)),
  } as IComboValue.filters;
}
