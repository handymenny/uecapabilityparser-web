/**
 * How the cells of a column are compared:
 * - natural: value by value, e.g. bands
 * - total: by the sum of the values, e.g. MIMO layers or bandwidth
 * - max: by the highest value, e.g. modulation
 *
 * With total and max, ties are compared value by value.
 */
export type SortMode = 'natural' | 'total' | 'max';

export interface TableHeader {
  title: string;
  /** Default: natural */
  sort?: SortMode;
}

export interface TableSort {
  column: number;
  descending: boolean;
}

export type SortKey = (number | string)[];

/** Remove the html and expand the multipliers, e.g. `256(*2)` or `66(4A)`. */
function normalizeCell(cell: string) {
  return cell
    .replace(/<[^>]*>/g, '')
    .replace(/(\d+)\(\*(\d+)\)/g, (_, value: string, times: string) =>
      `${value} `.repeat(Number(times)),
    )
    .replace(
      /(\d+)\((\d+)([A-Z]\d*)\)/g,
      (_, band: string, times: string, bwClass: string) =>
        `${band}${bwClass} `.repeat(Number(times)),
    )
    .toUpperCase();
}

/** Return the sort key of a cell, empty if it has no value to compare. */
export function getSortKey(
  cell: string | undefined,
  mode: SortMode = 'natural',
): SortKey {
  const text = normalizeCell(cell ?? '');
  if (mode === 'natural') {
    const tokens = text.match(/\d+(?:\.\d+)?|[A-Z]+/g) ?? [];
    return tokens.map((it) => (/^\d/.test(it) ? Number(it) : it));
  }

  // The SCS is only the label of a list of bandwidths, e.g. `30kHz: 20, 40`
  const numbers = (text.replace(/\d+KHZ:/g, '').match(/\d+/g) ?? []).map(
    Number,
  );
  if (numbers.length === 0) {
    return [];
  }
  const first =
    mode === 'total'
      ? numbers.reduce((sum, it) => sum + it, 0)
      : Math.max(...numbers);
  return [first, ...numbers];
}

function compareKeys(a: SortKey, b: SortKey) {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) {
    const x = a[i];
    const y = b[i];
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    // Numbers before text, e.g. BCS 0 before All
    if (typeof x === 'number') return -1;
    if (typeof y === 'number') return 1;
    return x < y ? -1 : 1;
  }
  return a.length - b.length;
}

/**
 * Sort the rows by their key. The rows without a value are always the last
 * ones, equal rows keep their order.
 */
export function sortRows(
  rowIds: number[],
  keys: SortKey[],
  descending: boolean,
) {
  if (keys.length === 0) {
    return [...rowIds];
  }

  return [...rowIds].sort((a, b) => {
    const keyA = keys[a];
    const keyB = keys[b];
    if (keyA.length === 0 || keyB.length === 0) {
      return Number(keyA.length === 0) - Number(keyB.length === 0);
    }
    const result = compareKeys(keyA, keyB);
    return descending ? -result : result;
  });
}

/** Ascending, then descending, then back to the original order. */
export function nextSort(
  current: TableSort | null,
  column: number,
): TableSort | null {
  if (current?.column !== column) {
    return { column, descending: false };
  }
  return current.descending ? null : { column, descending: true };
}
