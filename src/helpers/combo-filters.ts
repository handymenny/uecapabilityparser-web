import type {
  BCS,
  ComponentLte,
  ComponentNr,
  UplinkTxSwitchConfig,
} from '~/@types/uecapabilityparser';
import { type SearchComponent, matchesComboSearch } from './combo-search';
import { bwClassCCs, perCarrier } from './combos';
import {
  getKnownBands,
  isFddOrSdlBand,
  isFr2Band,
  isLowBand,
  isLowBandUl,
  isTddBand,
  sulBands,
} from './band-types';

export type ComboType = 'lteca' | 'endc' | 'nrca' | 'nrdc';

/** What the filters need to know about a row of a combo table. */
export interface ComboComponents {
  lte: ComponentLte[];
  nr: ComponentNr[];
  /** By name, because EN-DC has more than one */
  bcs?: Record<string, BCS | undefined>;
  ulTxSwitchConfigs?: UplinkTxSwitchConfig[];
}

interface Carriers {
  component: ComponentLte | ComponentNr;
  nr: boolean;
}

/**
 * - components: the combo contains the components
 * - carrier: compare the value of each carrier
 * - total: compare the sum of the values of all the carriers
 * - list: the combo has any, all or none of the selected values
 * - tx-switch: one of the UL Tx switching configs has all the selected values
 */
type Mode = 'components' | 'carrier' | 'total' | 'list' | 'tx-switch';

/** The shape of the filter in the request to the server. */
type ServerFilterType =
  | 'components'
  | 'bcs'
  | 'ulTxSwitch'
  | 'carrierNumber'
  | 'modulation'
  | 'totalNumber'
  | 'scs';

export interface FilterKind {
  label: string;
  group: 'Downlink' | 'Uplink' | 'Other';
  mode: Mode;
  serverType: ServerFilterType;
  unit?: string;
  /** The log has it only for NR */
  nrOnly?: boolean;
  /** Explains what is compared */
  hint?: string;
  /** Typed by the user, instead of chosen from the available values */
  typed?: boolean;
  direction?: 'dl' | 'ul';
  /** The bands to check can be chosen */
  scoped?: boolean;
  /** Look only for the exact value */
  exact?: boolean;
  /** Values of the carriers of a component */
  values?: (component: Carriers) => number[];
  /** Values of the whole combo, for the list mode */
  comboValues?: (combo: ComboComponents) => string[];
}

export type ChipMatch = 'any' | 'all' | 'none';

export type ChipOperator = '>=' | '=' | '<=';

export interface ComboFilter {
  /** Unique in the table, the same kind can be used more than once */
  id: number;
  kind: string;
  operator: ChipOperator;
  /** Empty if the filter is not set yet */
  value: string;
  scope: string;
  /** Text of the components mode, also when it can't be parsed */
  text: string;
  /** Parsed value, for the components mode */
  search: SearchComponent[];
  /** For the list mode */
  selected: string[];
  /** For the list mode */
  match: ChipMatch;
  /** For the tx-switch mode, empty to accept any value */
  txSwitch: TxSwitch;
}

export type TxSwitchField = 'release' | 'mode' | 'option' | 'pair';
export type TxSwitch = Record<TxSwitchField, string>;

function carriers({ component, nr }: Carriers, direction: 'dl' | 'ul') {
  const { band, bwClassDl, bwClassUl } = component;
  const bwClass = direction === 'dl' ? bwClassDl : bwClassUl;
  return bwClass === undefined ? 0 : bwClassCCs(band, bwClass, nr);
}

/** Return the values of a feature for each carrier, empty if unknown. */
function featureValues(
  it: Carriers,
  direction: 'dl' | 'ul',
  feature?: { type: string; value?: any },
): number[] {
  const count = carriers(it, direction);
  if (count === 0) return [];
  return perCarrier<number | string>(feature, count)
    .map((value) => Number(String(value).replace('qam', '')))
    .filter((value) => value > 0);
}

const mimoValues = (direction: 'dl' | 'ul') => (it: Carriers) =>
  featureValues(
    it,
    direction,
    direction === 'dl' ? it.component.mimoDl : it.component.mimoUl,
  );

const modulationValues = (direction: 'dl' | 'ul') => (it: Carriers) =>
  featureValues(
    it,
    direction,
    direction === 'dl' ? it.component.modulationDl : it.component.modulationUl,
  );

const bandwidthValues = (direction: 'dl' | 'ul') => (it: Carriers) => {
  const { maxBwDl, maxBwUl } = it.component as ComponentNr;
  return featureValues(it, direction, direction === 'dl' ? maxBwDl : maxBwUl);
};

const carrierCount = (direction: 'dl' | 'ul') => (it: Carriers) => [
  carriers(it, direction),
];

function directionKinds(direction: 'dl' | 'ul'): Record<string, FilterKind> {
  const name = direction.toUpperCase();
  const group = direction === 'dl' ? 'Downlink' : 'Uplink';
  const base = { group, direction } as const;
  return {
    [`${direction}-components`]: {
      ...base,
      label: `${name} components`,
      mode: 'components',
      serverType: 'components',
    },
    [`${direction}-mimo`]: {
      ...base,
      scoped: true,
      label: `${name} MIMO`,
      hint:
        direction === 'dl'
          ? 'Layers of a single carrier: 4 layers need 4Rx, 6 layers need 6Rx'
          : 'Layers of a single carrier: 2 layers need 2Tx',
      mode: 'carrier',
      serverType: 'carrierNumber',
      unit: 'layers',
      values: mimoValues(direction),
    },
    [`${direction}-modulation`]: {
      ...base,
      label: `${name} modulation`,
      hint: 'At least one carrier must match',
      mode: 'carrier',
      serverType: 'modulation',
      unit: 'QAM',
      values: modulationValues(direction),
    },
    [`${direction}-bw`]: {
      ...base,
      scoped: true,
      nrOnly: true,
      label: `${name} carrier BW`,
      hint: 'Bandwidth of a single carrier',
      mode: 'carrier',
      serverType: 'carrierNumber',
      unit: 'MHz',
      typed: true,
      values: bandwidthValues(direction),
    },
    [`${direction}-total-bw`]: {
      ...base,
      nrOnly: true,
      label: `${name} total BW`,
      hint: 'Sum of the bandwidths of all the NR carriers',
      mode: 'total',
      serverType: 'totalNumber',
      unit: 'MHz',
      typed: true,
      values: bandwidthValues(direction),
    },
    [`${direction}-carriers`]: {
      ...base,
      label: `${name} carriers`,
      hint: 'Number of carriers, e.g. 3C counts as 2',
      mode: 'total',
      serverType: 'totalNumber',
      values: carrierCount(direction),
    },
    [`${direction}-streams`]: {
      ...base,
      label: `${name} total streams`,
      hint: 'Sum of the layers of all the carriers',
      mode: 'total',
      serverType: 'totalNumber',
      typed: true,
      values: mimoValues(direction),
    },
  };
}

function bcsValues(bcs?: BCS): string[] {
  switch (bcs?.type) {
    case 'all':
      return ['All'];
    case 'single':
      return [String((bcs as BCS.single).value)];
    case 'multi':
      return (bcs as BCS.multi).value.map(String);
    default:
      return [];
  }
}

const bcsKind = (name: string): FilterKind => ({
  label: name,
  hint: 'Bandwidth combination sets. Combos with "All" have every number',
  group: 'Other',
  mode: 'list',
  serverType: 'bcs',
  comboValues: ({ bcs }) => bcsValues(bcs?.[name]),
});

export const filterKinds: Record<string, FilterKind> = {
  ...directionKinds('dl'),
  ...directionKinds('ul'),
  scs: {
    nrOnly: true,
    label: 'SCS',
    hint: 'At least one component with this max subcarrier spacing',
    group: 'Other',
    mode: 'carrier',
    serverType: 'scs',
    unit: 'kHz',
    exact: true,
    values: ({ component }) => {
      const { maxScs } = component as ComponentNr;
      return maxScs ? [maxScs] : [];
    },
  },
  bcs: bcsKind('BCS'),
  'bcs-lte': bcsKind('BCS LTE'),
  'bcs-nr': bcsKind('BCS NR'),
  'bcs-intra-endc': bcsKind('BCS intra EN-DC'),
  'ul-tx-switch': {
    label: 'UL Tx switch',
    hint: 'Has UL Tx switch. One configuration must match all your choices',
    group: 'Other',
    mode: 'tx-switch',
    serverType: 'ulTxSwitch',
  },
};

/** As in the table headers, only EN-DC needs to tell what is only for NR. */
export function getFilterLabel(kind: string, type: ComboType) {
  const { label, nrOnly, direction } = filterKinds[kind];
  if (!nrOnly || type !== 'endc') return label;
  // DL total BW -> DL NR total BW
  return direction ? label.replace(' ', ' NR ') : `NR ${label}`;
}

/** The label without the direction, that is chosen in the chip. */
export function getShortLabel(kind: string, type: ComboType) {
  const label = getFilterLabel(kind, type).replace(/^(DL|UL) /, '');
  return label[0].toUpperCase() + label.slice(1);
}

/** The kinds that differ from this one only by direction, itself included. */
export function getDirectionKinds(kind: string) {
  const { direction } = filterKinds[kind];
  if (!direction) return [];
  const name = kind.slice(direction.length);
  return [`dl${name}`, `ul${name}`];
}

/** Return the values of each UL Tx switching config of the combo. */
function txSwitchConfigs({ nr, ulTxSwitchConfigs = [] }: ComboComponents) {
  const pair = nr
    .filter((it) => it.ulTxSwitch)
    .map((it) => it.band)
    .sort((a, b) => a - b)
    .map((band) => `n${band}`)
    .join('-');
  return ulTxSwitchConfigs
    .filter(({ option }) => (option as string) !== 'NONE')
    .map(({ release, modes, option }) => ({
      release: [String(release)],
      // MODE_1T2T -> 1Tx-2Tx
      mode: modes.map((it) => `${it[5]}Tx-${it[7]}Tx`),
      option:
        (option as string) === 'BOTH'
          ? ['Switched UL', 'Dual UL']
          : [(option as string) === 'DUAL_UL' ? 'Dual UL' : 'Switched UL'],
      pair: pair ? [pair] : [],
    }));
}

const txSwitchFields: TxSwitchField[] = ['release', 'mode', 'option', 'pair'];

const allComponents = ({ lte, nr }: ComboComponents): Carriers[] => [
  ...lte.map((component) => ({ component, nr: false })),
  ...nr.map((component) => ({ component, nr: true })),
];

const bandName = ({ component, nr }: Carriers) =>
  `${nr ? 'n' : ''}${component.band}`;

const isLow = ({ component: { band } }: Carriers, direction?: 'dl' | 'ul') =>
  direction === 'ul' ? isLowBandUl(band) : isLowBand(band);

/** The scopes "all" and "all-low" need the condition on every carrier. */
const scopes: Record<
  string,
  {
    label: string;
    /** If different for the uplink */
    labelUl?: string;
    has: (it: Carriers, direction?: 'dl' | 'ul') => boolean;
  }
> = {
  any: { label: 'any band', has: () => true },
  all: { label: 'all bands', has: () => true },
  fdd: {
    label: 'any FDD/SDL',
    labelUl: 'any FDD/SUL',
    has: ({ component: { band }, nr }, direction) =>
      isFddOrSdlBand(band, nr) || (direction === 'ul' && sulBands.has(band)),
  },
  tdd: {
    label: 'any TDD',
    has: ({ component, nr }) => isTddBand(component.band, nr),
  },
  low: {
    label: 'any low band',
    has: isLow,
  },
  'all-low': {
    label: 'all low bands',
    has: isLow,
  },
  lte: { label: 'any LTE band', has: ({ nr }) => !nr },
  nr: { label: 'any NR band', has: ({ nr }) => nr },
  fr1: {
    label: 'any FR1 band',
    has: ({ component, nr }) => nr && !isFr2Band(component.band),
  },
  fr2: {
    label: 'any FR2 band',
    has: ({ component, nr }) => nr && isFr2Band(component.band),
  },
};

const inScope = (it: Carriers, scope: string, direction?: 'dl' | 'ul') =>
  scopes[scope]?.has(it, direction) ?? bandName(it) === scope;

export interface FilterOption {
  value: string;
  label: string;
}

/** The scopes and the values found in the combos. */
export interface FilterChoices {
  /** Values by kind, the kinds that can't be used are missing */
  values: Record<string, string[]>;
  /** Ids of the scopes that can match by kind, bands included */
  scopes: Record<string, string[]>;
  txSwitch: Record<TxSwitchField, string[]>;
  /** Values of the new filters, the best ones if missing */
  defaults?: Record<string, string>;
  /** The band pair of UL Tx switching is written by the user */
  typedPair?: boolean;
}

/** Return the scopes with at least one of the components. */
function getScopes(
  components: Carriers[],
  collator: Intl.Collator,
  direction?: 'dl' | 'ul',
) {
  const used = Object.keys(scopes).filter((id) =>
    components.some((it) => scopes[id].has(it, direction)),
  );
  const both = (a: string, b: string) => used.includes(a) && used.includes(b);
  // LTE bands first, then the NR ones
  const bands = [false, true].flatMap((nr) =>
    [...new Set(components.filter((it) => it.nr === nr).map(bandName))].sort(
      collator.compare,
    ),
  );
  return [
    ...used.filter(
      (id) =>
        !(['lte', 'nr'].includes(id) && !both('lte', 'nr')) &&
        !(['fr1', 'fr2'].includes(id) && !both('fr1', 'fr2')),
    ),
    ...bands,
  ];
}

export function getFilterChoices(combos: ComboComponents[]): FilterChoices {
  const collator = new Intl.Collator('en', { numeric: true });
  const rows = combos.map(allComponents);
  const components = rows.flat();

  const configs = combos.flatMap(txSwitchConfigs);
  const txValues = (field: TxSwitchField) =>
    [...new Set(configs.flatMap((it) => it[field]))].sort(collator.compare);

  const values: Record<string, string[]> = {};
  for (const [id, { mode, values: getValues, comboValues }] of Object.entries(
    filterKinds,
  )) {
    const found = new Set<string>();
    if (mode === 'list') {
      combos.forEach((it) => comboValues!(it).forEach((v) => found.add(v)));
    } else if (mode === 'carrier') {
      components.forEach((it) =>
        getValues!(it).forEach((v) => found.add(String(v))),
      );
    } else if (mode === 'total') {
      rows.forEach((row) => found.add(String(sum(row.flatMap(getValues!)))));
      found.delete('0');
    }
    if (
      found.size > 0 ||
      mode === 'components' ||
      (mode === 'tx-switch' && configs.length > 0)
    ) {
      values[id] = [...found].sort(collator.compare);
    }
  }

  const scopesByKind: Record<string, string[]> = {};
  for (const [id, { scoped, direction, values: getValues }] of Object.entries(
    filterKinds,
  )) {
    if (scoped) {
      // E.g. LTE has no bandwidth, and some bands have no uplink
      const known = components.filter((it) => getValues!(it).length > 0);
      scopesByKind[id] = getScopes(known, collator, direction);
    }
  }

  return {
    values,
    txSwitch: {
      release: txValues('release'),
      mode: txValues('mode'),
      option: txValues('option'),
      pair: txValues('pair'),
    },
    scopes: scopesByKind,
  };
}

const commonValues: Record<string, string[]> = {
  'dl-components': [],
  'dl-mimo': ['1', '2', '4', '6', '8'],
  'dl-modulation': ['16', '64', '256', '1024'],
  'dl-carriers': Array.from({ length: 20 }, (_, index) => `${index + 1}`),
  'dl-streams': ['16'],
  'ul-components': [],
  'ul-mimo': ['1', '2', '3', '4'],
  'ul-modulation': ['16', '64', '256', '1024'],
  'ul-carriers': Array.from({ length: 8 }, (_, index) => `${index + 1}`),
  'ul-streams': ['2'],
};

const nrValues: Record<string, string[]> = {
  'dl-bw': ['100'],
  'dl-total-bw': ['200'],
  'ul-bw': ['100'],
  'ul-total-bw': ['200'],
  scs: ['15', '30', '60', '120'],
};

// BCS go from 0 to 31
const bcsChoices = [...Array(32).keys()].map(String).concat('All');

const bcsKinds: Record<ComboType, string[]> = {
  lteca: ['bcs'],
  endc: ['bcs-lte', 'bcs-nr', 'bcs-intra-endc'],
  nrca: ['bcs'],
  nrdc: ['bcs'],
};

/** The known bands of a kind, to fill the choices without a log. */
function knownCarriers(kind: string, type: ComboType): Carriers[] {
  const { direction = 'dl', nrOnly } = filterKinds[kind];
  const lte = (type === 'lteca' || type === 'endc') && !nrOnly;
  const nr = type !== 'lteca';
  return [
    ...(lte
      ? getKnownBands(false, direction).map((band) => ({
          component: { band } as ComponentLte,
          nr: false,
        }))
      : []),
    ...(nr
      ? getKnownBands(true, direction).map((band) => ({
          component: { band } as ComponentNr,
          nr: true,
        }))
      : []),
  ];
}

/** The choices of a search in the library, where the combos aren't known. */
export function getKnownChoices(type: ComboType): FilterChoices {
  const values = {
    ...commonValues,
    ...(type !== 'lteca' && nrValues),
    ...Object.fromEntries(bcsKinds[type].map((it) => [it, bcsChoices])),
    ...(type === 'nrca' && { 'ul-tx-switch': [] }),
  };
  const collator = new Intl.Collator('en', { numeric: true });
  const scopesByKind: Record<string, string[]> = {};
  for (const kind of Object.keys(values)) {
    const { scoped, direction } = filterKinds[kind];
    if (scoped) {
      scopesByKind[kind] = getScopes(
        knownCarriers(kind, type),
        collator,
        direction,
      );
    }
  }
  return {
    values,
    scopes: scopesByKind,
    txSwitch: {
      release: ['16', '17', '18'],
      mode: ['1Tx-1Tx', '1Tx-2Tx', '2Tx-2Tx'],
      option: ['Dual UL', 'Switched UL'],
      pair: [],
    },
    defaults: {
      'dl-mimo': '4',
      'dl-modulation': '256',
      'dl-carriers': '2',
      'ul-mimo': '2',
      'ul-modulation': '256',
      'ul-carriers': '2',
      scs: '30',
    },
    typedPair: true,
  };
}

/** The bands of a scope, to translate the old scopes for the server. */
export function scopeToBands(scope: string, kind: string, type: ComboType) {
  const { direction = 'dl', nrOnly } = filterKinds[kind];
  const hasLte = (type === 'lteca' || type === 'endc') && !nrOnly;
  const hasNr = type !== 'lteca';
  const lteBands = hasLte ? getKnownBands(false, direction) : [];
  const nrBands = hasNr ? getKnownBands(true, direction) : [];
  const collect = (
    lte: (band: number) => boolean,
    nr: (band: number) => boolean,
  ) =>
    [...new Set([...lteBands.filter(lte), ...nrBands.filter(nr)])].sort(
      (a, b) => a - b,
    );
  const ul = direction === 'ul';
  const low = (band: number) => (ul ? isLowBandUl(band) : isLowBand(band));
  switch (scope) {
    case 'any':
    case 'all':
      return [];
    case 'fdd':
      return collect(
        (band) => isFddOrSdlBand(band, false) || (ul && sulBands.has(band)),
        (band) => isFddOrSdlBand(band, true) || (ul && sulBands.has(band)),
      );
    case 'tdd':
      return collect(
        (band) => isTddBand(band, false),
        (band) => isTddBand(band, true),
      );
    case 'low':
    case 'all-low':
      return collect(low, low);
    case 'lte':
      return collect(
        () => true,
        () => false,
      );
    case 'nr':
      return collect(
        () => false,
        () => true,
      );
    case 'fr1':
      return collect(
        () => false,
        (band) => !isFr2Band(band),
      );
    case 'fr2':
      return collect(
        () => false,
        (band) => isFr2Band(band),
      );
    default: {
      const match = /^n?(\d+)$/.exec(scope);
      if (!match) throw new Error(`Unknown scope "${scope}"`);
      return [Number(match[1])];
    }
  }
}

/** The carrier target of the server for one of the scopes. */
export function scopeToTarget(scope: string, kind: string, type: ComboType) {
  return {
    bands: scopeToBands(scope, kind, type),
    match: (scope === 'all' || scope === 'all-low'
      ? 'all'
      : 'any') as ChipMatch,
  };
}

/** The scope that makes a carrier target, if it can be shown in the form. */
export function targetToScope(
  target: { bands?: number[]; match?: ChipMatch },
  kind: string,
  type: ComboType,
) {
  const match = target.match ?? 'any';
  const bands = [...new Set(target.bands ?? [])].sort((a, b) => a - b);
  if (bands.length === 0) {
    if (match === 'any') return 'any';
    if (match === 'all') return 'all';
    throw new Error('Unsupported carrier target');
  }
  const collator = new Intl.Collator('en', { numeric: true });
  const candidates = getScopes(
    knownCarriers(kind, type),
    collator,
    filterKinds[kind].direction,
  );
  for (const scope of candidates) {
    const value = scopeToTarget(scope, kind, type);
    if (value.match !== match || value.bands.length !== bands.length) continue;
    if (value.bands.every((band, index) => band === bands[index])) {
      return scope;
    }
  }
  if (bands.length === 1 && match === 'any') {
    return type === 'lteca' ? String(bands[0]) : `n${bands[0]}`;
  }
  throw new Error('Unsupported carrier target');
}

export const isBandScope = (scope: string) => !(scope in scopes);

export function getScopeLabel(
  scope: string,
  type: ComboType,
  direction?: 'dl' | 'ul',
) {
  if (isBandScope(scope)) {
    // As in the table, only EN-DC needs to tell LTE and NR bands apart
    if (type !== 'endc') return scope.replace('n', '');
    return scope.startsWith('n') ? scope : `B${scope}`;
  }
  const { label, labelUl } = scopes[scope];
  return (direction === 'ul' && labelUl) || label;
}

/** Never used again, or a new filter would get the state of an old one */
let nextId = 0;

/** A filter as it is when the user adds it. */
export function newComboFilter(
  kind: string,
  { values, defaults }: FilterChoices,
): ComboFilter {
  const { mode, typed, exact } = filterKinds[kind];
  const best = defaults?.[kind] ?? values[kind]?.at(-1) ?? '';
  return {
    id: nextId++,
    kind,
    operator: exact ? '=' : '>=',
    value: mode === 'components' || typed ? '' : best,
    scope: 'any',
    text: '',
    search: [],
    selected: [],
    match: 'any',
    txSwitch: { release: '', mode: '', option: '', pair: '' },
  };
}

/** Add a filter with its initial value to the ones of a table */
export function addFilter(
  filters: ComboFilter[],
  kind: string,
  values: string[] = [],
  changes: Partial<ComboFilter> = {},
): ComboFilter[] {
  const { mode, typed, exact } = filterKinds[kind];
  return [
    ...filters,
    {
      id: nextId++,
      kind,
      operator: exact ? '=' : '>=',
      value: mode === 'components' || typed ? '' : (values.at(-1) ?? ''),
      scope: 'any',
      text: '',
      search: [],
      selected: [],
      match: 'any',
      txSwitch: { release: '', mode: '', option: '', pair: '' },
      ...changes,
    },
  ];
}

const sum = (array: number[]) => array.reduce((acc, it) => acc + it, 0);

function compare(actual: number, operator: ChipOperator, expected: number) {
  switch (operator) {
    case '>=':
      return actual >= expected;
    case '<=':
      return actual <= expected;
    default:
      return actual === expected;
  }
}

/** A filter without a value doesn't exclude anything. */
export function isActive({ kind, value, search, selected }: ComboFilter) {
  switch (filterKinds[kind].mode) {
    case 'components':
      return search.length > 0;
    case 'list':
      return selected.length > 0;
    case 'tx-switch':
      return true;
    default:
      return value !== '';
  }
}

function matchesItems<T>(
  match: ChipMatch,
  items: T[],
  has: (it: T) => boolean,
) {
  switch (match) {
    case 'all':
      return items.every(has);
    case 'none':
      return !items.some(has);
    default:
      return items.some(has);
  }
}

function matchesFilter(combo: ComboComponents, filter: ComboFilter): boolean {
  const { kind, operator, value, scope, search } = filter;
  const { mode, direction, nrOnly, values, comboValues } = filterKinds[kind];

  if (mode === 'components') {
    return matchesComboSearch(search, combo.lte, combo.nr);
  }
  if (mode === 'list') {
    const available = comboValues!(combo);
    return matchesItems(
      filter.match,
      filter.selected,
      (it) => available.includes(it) || available.includes('All'),
    );
  }
  if (mode === 'tx-switch') {
    return txSwitchConfigs(combo).some((config) =>
      txSwitchFields.every((field) => {
        const wanted = filter.txSwitch[field];
        if (wanted === '') return true;
        // The release is the minimum one
        return field === 'release'
          ? config.release.some((it) => Number(it) >= Number(wanted))
          : config[field].includes(wanted);
      }),
    );
  }

  const expected = Number(value);
  const components = allComponents(combo).filter((it) =>
    inScope(it, scope, direction),
  );
  const byComponent = components.map((it) => values!(it));

  if (mode === 'total') {
    const actual = byComponent.flat();
    return actual.length > 0 && compare(sum(actual), operator, expected);
  }
  if (scope === 'all' || scope === 'all-low') {
    // Skip the bands without this direction, but not the unknown values
    const used = components.filter(
      (it) => carriers(it, direction!) > 0 && (it.nr || !nrOnly),
    );
    return (
      used.length > 0 &&
      used.every((it) => {
        const known = values!(it);
        return (
          known.length > 0 &&
          known.every((actual) => compare(actual, operator, expected))
        );
      })
    );
  }
  return byComponent.flat().some((it) => compare(it, operator, expected));
}

export function matchesFilters(combo: ComboComponents, filters: ComboFilter[]) {
  return filters.every((it) => !isActive(it) || matchesFilter(combo, it));
}
