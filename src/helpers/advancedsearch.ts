import type {
  Criteria,
  IBandDetailsValue,
  PowerClass,
} from '~/@types/uecapabilityparser';
import {
  type ComboFilter,
  type ComboType,
  type FilterOption,
  getKnownChoices,
  newComboFilter,
} from './combo-filters';
import { toComboValue } from './combo-query';
import { singleLogTypeOptions } from './logtypes';

type FieldType =
  'number' | 'date' | 'text' | 'logType' | 'strings' | 'bands' | 'combos';

interface FieldVariant {
  value: string;
  label: string;
  /** The field of the server */
  field: string;
  /** One row for each band, instead of the comma separated text */
  advanced?: boolean;
  placeholder?: string;
  hint?: string;
}

interface FieldInfo {
  label: string;
  group: 'Log' | 'Capabilities' | 'Combos';
  type: FieldType;
  placeholder?: string;
  hint?: string;
  /** For the combos */
  comboType?: ComboType;
  /** What the variants choose, e.g. direction */
  variantLabel?: string;
  /** Choices that map to different fields of the server, or to its modes */
  variants?: FieldVariant[];
}

/** One of the combos to look for, with the shape of a signal of filters. */
export interface SearchCombo {
  id: number;
  value: ComboFilter[];
}

/** One band of the structured band filter. */
export interface SearchBand {
  id: number;
  band: string;
  mimoDl: string;
  mimoUl: string;
  powerClass: string;
  bw: string;
}

/** A filter of the advanced search. */
export interface SearchField {
  /** Unique in the search, the same field can be used more than once */
  id: number;
  field: string;
  /** One of the variants of the field, if it has them */
  variant: string;
  comparator: string;
  value: string;
  /** The bands of the structured filter */
  bands: SearchBand[];
  combos: SearchCombo[];
}

/** By name of the server. */
export const searchFields: Record<string, FieldInfo> = {
  DESCRIPTION: { label: 'Description', group: 'Log', type: 'text' },
  LOG_TYPE: { label: 'Log type', group: 'Log', type: 'logType' },
  TIMESTAMP: { label: 'Date', group: 'Log', type: 'date' },
  LTE_CATEGORY: {
    label: 'LTE category',
    group: 'Capabilities',
    type: 'number',
    variants: [
      {
        value: 'dl',
        label: 'DL',
        field: 'LTE_CATEGORY_DL',
        placeholder: '20',
      },
      {
        value: 'ul',
        label: 'UL',
        field: 'LTE_CATEGORY_UL',
        placeholder: '18',
      },
    ],
  },
  LTE_BANDS: {
    label: 'LTE bands',
    group: 'Capabilities',
    type: 'bands',
    placeholder: '7, 8, 20',
    hint: 'Band numbers separated by commas',
    variantLabel: 'mode',
    variants: [
      { value: 'basic', label: 'Basic', field: 'LTE_BANDS' },
      {
        value: 'advanced',
        label: 'Advanced',
        field: 'LTE_BANDS',
        advanced: true,
        hint: 'One row for each band. MIMO layers and power class are minimums.',
      },
    ],
  },
  NR_BANDS: {
    label: 'NR bands',
    group: 'Capabilities',
    type: 'bands',
    placeholder: '28, 78',
    hint: 'Band numbers separated by commas',
    variantLabel: 'mode',
    variants: [
      { value: 'basic', label: 'Basic', field: 'NR_BANDS' },
      {
        value: 'advanced',
        label: 'Advanced',
        field: 'NR_BANDS',
        advanced: true,
        hint: 'One row for each band. MIMO layers, power class and bandwidth are minimums.',
      },
    ],
  },
  NSA_BANDS: {
    label: 'NSA bands (I-RAT)',
    group: 'Capabilities',
    type: 'strings',
    placeholder: '28, 78',
    hint: 'From the EUTRA capability, separated by commas',
  },
  SA_BANDS: {
    label: 'SA bands (I-RAT)',
    group: 'Capabilities',
    type: 'strings',
    placeholder: '28, 78',
    hint: 'From the EUTRA capability, separated by commas',
  },
  LTE_ALT_TBS_IND: {
    label: 'LTE alt TBS index',
    group: 'Capabilities',
    type: 'strings',
    placeholder: '26a, 33a, 33b',
    hint: 'Separated by commas',
  },
  LTE_COMBOS: {
    label: 'LTE CA combos',
    group: 'Combos',
    type: 'combos',
    comboType: 'lteca',
  },
  ENDC_COMBOS: {
    label: 'EN-DC combos',
    group: 'Combos',
    type: 'combos',
    comboType: 'endc',
  },
  NR_COMBOS: {
    label: 'NR CA combos',
    group: 'Combos',
    type: 'combos',
    comboType: 'nrca',
  },
  NRDC_COMBOS: {
    label: 'NR-DC combos',
    group: 'Combos',
    type: 'combos',
    comboType: 'nrdc',
  },
};

export const searchFieldGroups = ['Log', 'Capabilities', 'Combos'].map(
  (group) => ({
    label: group,
    options: Object.entries(searchFields)
      .filter(([, it]) => it.group === group)
      .map(([value, { label }]) => ({ value, label })),
  }),
);

const emptyComparators: FilterOption[] = [
  { value: 'IS_EMPTY', label: 'is empty' },
  { value: 'IS_NOT_EMPTY', label: 'is not empty' },
];

const listComparators: FilterOption[] = [
  { value: 'HAS_ANY', label: 'has any of' },
  { value: 'HAS_ALL', label: 'has all of' },
  { value: 'HAS_NONE', label: 'has none of' },
  ...emptyComparators,
];

/** The first one is the default. */
export const searchComparators: Record<FieldType, FilterOption[]> = {
  number: [
    { value: 'GREATER_OR_EQUAL', label: '≥' },
    { value: 'EQUALS', label: '=' },
    { value: 'LESS_OR_EQUAL', label: '≤' },
    { value: 'GREATER', label: '>' },
    { value: 'LESS', label: '<' },
    { value: 'NOT_EQUALS', label: '≠' },
  ],
  date: [
    { value: 'GREATER', label: 'after' },
    { value: 'LESS', label: 'before' },
  ],
  text: [
    { value: 'CONTAINS', label: 'contains' },
    { value: 'NOT_CONTAINS', label: "doesn't contain" },
    { value: 'EQUALS', label: 'is' },
    { value: 'NOT_EQUALS', label: 'is not' },
    ...emptyComparators,
  ],
  logType: [
    { value: 'EQUALS', label: 'is' },
    { value: 'NOT_EQUALS', label: 'is not' },
  ],
  strings: listComparators,
  bands: listComparators,
  combos: [
    { value: 'HAS_ANY', label: 'has any of these' },
    { value: 'HAS_ALL', label: 'has all of these' },
    { value: 'HAS_NONE', label: 'has none of these' },
    ...emptyComparators,
  ],
};

/** A lower number is a higher power. */
export const powerClassOptions: FilterOption[] = [
  { value: '', label: 'Any' },
  { value: 'pc1', label: 'PC1' },
  { value: 'pc1dot5', label: 'PC1.5' },
  { value: 'pc2', label: 'PC2' },
  { value: 'pc3', label: 'PC3' },
  { value: 'pc4', label: 'PC4' },
  { value: 'pc5', label: 'PC5' },
  { value: 'pc6', label: 'PC6' },
  { value: 'pc7', label: 'PC7' },
];

/** IS_EMPTY and IS_NOT_EMPTY don't need a value. */
export const needsValue = (comparator: string) =>
  !emptyComparators.some((it) => it.value === comparator);

export function newSearchBand(id: number): SearchBand {
  return {
    id,
    band: '',
    mimoDl: '',
    mimoUl: '',
    powerClass: '',
    bw: '',
  };
}

export function newSearchField(field: string, id: number): SearchField {
  const { type, variants, comboType } = searchFields[field];
  const first = variants?.[0];
  return {
    id,
    field,
    variant: first?.value ?? '',
    comparator: searchComparators[type][0].value,
    value: type === 'logType' ? singleLogTypeOptions[0].value : '',
    bands: type === 'bands' && first?.advanced ? [newSearchBand(0)] : [],
    combos:
      type === 'combos' && comboType
        ? [
            {
              id: 0,
              value: [
                newComboFilter('dl-components', getKnownChoices(comboType)),
              ],
            },
          ]
        : [],
  };
}

/** Change the field of a filter, resetting what doesn't apply to the new one. */
export function setSearchField(search: SearchField, field: string) {
  const next = newSearchField(field, search.id);
  search.field = next.field;
  search.variant = next.variant;
  search.comparator = next.comparator;
  search.value = next.value;
  search.bands = next.bands;
  search.combos = next.combos;
}

/** Whether the filter uses the structured band editor. */
export function isAdvancedBandSearch(search: SearchField) {
  const { type, variants } = searchFields[search.field];
  if (type !== 'bands') return false;
  return Boolean(variants?.find((it) => it.value === search.variant)?.advanced);
}

/** Find the field of the form for a field of the server, or one of its variants. */
export function resolveSearchField(
  field: string,
  advanced = false,
): {
  field: string;
  info: FieldInfo;
  variant?: FieldVariant;
} {
  const info = searchFields[field];
  if (info) {
    const variant =
      info.variants?.find((it) => Boolean(it.advanced) === advanced) ??
      info.variants?.[0];
    return variant ? { field, info, variant } : { field, info };
  }
  for (const [name, info] of Object.entries(searchFields)) {
    const variant = info.variants?.find((it) => it.field === field);
    if (variant) return { field: name, info, variant };
  }
  throw new Error(`Unknown field "${field}"`);
}

const splitList = (value: string) =>
  value
    .split(',')
    .map((it) => it.trim())
    .filter((it) => it !== '');

/** Parse a simple band number, without any detail. */
function parseBand(text: string, nr: boolean) {
  const match = /^[bn]?(\d+)$/i.exec(text.replace(/\s/g, ''));
  if (match === null) throw new Error(`"${text}" is not a valid band`);
  return {
    type: nr ? 'nr' : 'lte',
    band: parseInt(match[1]),
  } as IBandDetailsValue;
}

function toBand(text: string, name: string) {
  const value = text.trim();
  if (!/^\d+$/.test(value)) {
    throw new Error(
      value === '' ? `Insert ${name}` : `"${text}" is not a valid ${name}`,
    );
  }
  return parseInt(value);
}

function toAdvancedBand(item: SearchBand, nr: boolean) {
  const band = toBand(item.band, 'band');
  const mimoDl = item.mimoDl.trim()
    ? toBand(item.mimoDl, 'MIMO DL')
    : undefined;
  const mimoUl =
    nr && item.mimoUl.trim() ? toBand(item.mimoUl, 'MIMO UL') : undefined;
  const bw = nr && item.bw.trim() ? toBand(item.bw, 'bandwidth') : undefined;
  return {
    type: nr ? 'nr' : 'lte',
    band,
    ...(mimoDl !== undefined && { minMimoDl: mimoDl }),
    ...(mimoUl !== undefined && { minMimoUl: mimoUl }),
    ...(bw !== undefined && { supportedBw: bw }),
    ...(item.powerClass && {
      minPowerClass: item.powerClass as PowerClass,
    }),
  } as IBandDetailsValue;
}

/** Convert a band of a criteria to a row of the structured filter. */
export function fromBandValue(value: any, id: number): SearchBand {
  return {
    id,
    band: String(value.band),
    mimoDl: value.minMimoDl != null ? String(value.minMimoDl) : '',
    mimoUl: value.minMimoUl != null ? String(value.minMimoUl) : '',
    powerClass: value.minPowerClass ?? '',
    bw: value.supportedBw != null ? String(value.supportedBw) : '',
  };
}

function bandsFromText(text: string, nr: boolean) {
  const result: SearchBand[] = [];
  for (const part of splitList(text)) {
    try {
      result.push(fromBandValue(parseBand(part, nr), result.length));
    } catch {
      // Keep the bands that are complete while the text is being edited
    }
  }
  return result.length > 0 ? result : [newSearchBand(0)];
}

/** Change the mode of a filter, converting the bands from basic to advanced. */
export function setSearchVariant(search: SearchField, value: string) {
  const info = searchFields[search.field];
  const previous = info.variants?.find((it) => it.value === search.variant);
  const next = info.variants?.find((it) => it.value === value);
  if (!next || next.value === search.variant) return;
  search.variant = next.value;
  if (info.type !== 'bands') return;
  if (next.advanced) {
    search.bands = bandsFromText(search.value, next.field === 'NR_BANDS');
    search.value = '';
  } else if (previous?.advanced) {
    search.value = '';
    search.bands = [];
  }
}

/** Whole numbers, so the older servers don't need the new comparators. */
function toNumberCriteria(comparator: string, value: number) {
  switch (comparator) {
    case 'GREATER_OR_EQUAL':
      return { comparator: 'GREATER', value: value - 1 };
    case 'LESS_OR_EQUAL':
      return { comparator: 'LESS', value: value + 1 };
    default:
      return { comparator, value };
  }
}

/** Convert to a criteria of the server, throw an error if it's incomplete. */
export function toCriteria(search: SearchField): Criteria {
  const {
    field,
    variant: variantValue,
    comparator,
    value,
    bands,
    combos,
  } = search;
  const { label, type, comboType, variants } = searchFields[field];
  const variant =
    variants?.find((it) => it.value === variantValue) ?? variants?.[0];
  const advanced = variant?.advanced;
  const serverField = variant?.field ?? field;
  const text = value.trim();
  const hasValue = needsValue(comparator);

  if (hasValue && type !== 'combos' && !advanced && text === '') {
    throw new Error(`Insert a value for "${label}"`);
  }

  if (type === 'number' && !/^\d+$/.test(text)) {
    throw new Error(`"${text}" is not a valid number`);
  }

  switch (type) {
    case 'number':
      return {
        type,
        field: serverField,
        ...toNumberCriteria(comparator, parseInt(text)),
      } as Criteria.number;
    case 'date':
      return {
        type: 'number',
        field: serverField,
        comparator,
        value: new Date(text).getTime(),
      } as Criteria.number;
    case 'text':
    case 'logType':
      return {
        type: 'string',
        field: serverField,
        comparator,
        ...(hasValue && { value: text }),
      } as Criteria.string;
    case 'strings':
      return {
        type,
        field: serverField,
        comparator,
        ...(hasValue && {
          // NSA and SA bands are only numbers
          value: splitList(text).map((it) => it.replace(/^n/i, '')),
        }),
      } as Criteria.strings;
    case 'bands': {
      const nr = serverField === 'NR_BANDS';
      if (hasValue && advanced) {
        if (bands.length === 0) {
          throw new Error(`Add at least one band to "${label}"`);
        }
        return {
          type,
          field: serverField,
          comparator,
          value: bands.map((it, index) => {
            try {
              return toAdvancedBand(it, nr);
            } catch (err) {
              if (bands.length === 1) throw err;
              throw new Error(`Band ${index + 1}: ${(err as Error).message}`, {
                cause: err,
              });
            }
          }),
        } as Criteria.bands;
      }
      return {
        type,
        field: serverField,
        comparator,
        ...(hasValue && {
          value: splitList(text).map((it) => parseBand(it, nr)),
        }),
      } as Criteria.bands;
    }
    case 'combos':
      if (hasValue && combos.some((it) => it.value.length === 0)) {
        throw new Error(
          `Add a filter to every combo of "${label}", or use "is not empty" to find any combo`,
        );
      }
      return {
        type,
        field: serverField,
        comparator,
        ...(hasValue && {
          value: combos.map((it) => toComboValue(it.value, comboType!)),
        }),
      } as Criteria.combos;
  }
}

enum FieldNumber {
  LTE_CATEGORY_DL = 'LTE_CATEGORY_DL',
  LTE_CATEGORY_UL = 'LTE_CATEGORY_UL',
  TIMESTAMP = 'TIMESTAMP',
}

enum FieldString {
  DESCRIPTION = 'DESCRIPTION',
  LOG_TYPE = 'LOG_TYPE',
}

enum FieldStrings {
  NSA_BANDS = 'NSA_BANDS',
  SA_BANDS = 'SA_BANDS',
  LTE_ALT_TBS_IND = 'LTE_ALT_TBS_IND',
}

enum FieldCombos {
  LTE_COMBOS = 'LTE_COMBOS',
  NR_COMBOS = 'NR_COMBOS',
  ENDC_COMBOS = 'ENDC_COMBOS',
  NRDC_COMBOS = 'NRDC_COMBOS',
}

enum FieldBandsDetails {
  LTE_BANDS = 'LTE_BANDS',
  NR_BANDS = 'NR_BANDS',
}

export const isLogType = (input: string) => input == FieldString.LOG_TYPE;

export const isLteBands = (input: string) =>
  input == FieldBandsDetails.LTE_BANDS;

export const isAltTbsIndex = (input: string) =>
  input == FieldStrings.LTE_ALT_TBS_IND;

export const isNumber = (input: string) =>
  !isDate(input) && Object.values(FieldNumber).includes(input as FieldNumber);

export const isDate = (input: string) => input == FieldNumber.TIMESTAMP;

export const isText = (input: string) =>
  !isLogType(input) &&
  Object.values(FieldString).includes(input as FieldString);

export const isListString = (input: string) =>
  Object.values(FieldStrings).includes(input as FieldStrings);

export const isListBand = (input: string) =>
  Object.values(FieldBandsDetails).includes(input as FieldBandsDetails);

export const isListCombos = (input: string) =>
  Object.values(FieldCombos).includes(input as FieldCombos);
