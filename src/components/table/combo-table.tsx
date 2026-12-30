import {
  $,
  component$,
  useSignal,
  useComputed$,
  useStore,
} from '@builder.io/qwik';
import Pagination from './pagination';
import ComboFilters from './combo-filters';
import CellActions from './cell-actions';
import { comboToSearch, parseComboSearch } from '~/helpers/combo-search';
import SectionTitle from './section-title';
import { columnsToCsv } from '~/helpers/table-text';
import {
  type ComboComponents,
  type ComboFilter,
  type ComboType,
  addFilter,
  isActive,
  matchesFilters,
} from '~/helpers/combo-filters';
import {
  type TableHeader,
  type TableSort,
  getSortKey,
  nextSort,
  sortRows,
} from '~/helpers/table-sort';
interface Props {
  title?: string;
  headers: TableHeader[];
  data: string[][];
  hideEmpty: boolean;
  noSpoiler?: boolean;
  pagination?: boolean;
  noSearch?: boolean;
  comboType?: ComboType;
  /** Components of each row, to offer the filters by component */
  components?: ComboComponents[];
}

export default component$((props: Props) => {
  const getEmptyColumns = () => {
    return data.map((col) =>
      col.every((cell) => cell === '' || cell === undefined),
    );
  };
  const { title, headers, data, hideEmpty, noSpoiler, pagination, noSearch } =
    props;
  const emptyColumns = hideEmpty ? getEmptyColumns() : [];

  const columnsIds = [...data.keys()];
  const filters = useStore<string[]>(columnsIds.map(() => ''));
  // Combo tables filter by chips, the other tables have inputs in the headers
  const hasChips = Boolean(!noSearch && props.comboType && props.components);
  const comboFilters = useSignal<ComboFilter[]>(
    hasChips
      ? ['dl-components', 'dl-mimo'].reduce<ComboFilter[]>(
          (filters, kind) => addFilter(filters, kind),
          [],
        )
      : [],
  );
  const validIds = useComputed$(() => {
    const filterArray = filters;
    // Not the data of the first render, it changes with the log
    const data = props.data;
    const activeFilters = comboFilters.value.filter(isActive);
    const validIds = [...data[0].keys()].map((rowId) => {
      if (activeFilters.length > 0) {
        const combo = props.components?.[rowId];
        if (!combo || !matchesFilters(combo, activeFilters)) return;
      }
      const res = columnsIds.every((colId) => {
        const valueToSearch = filterArray[colId];
        if (valueToSearch == '') {
          return true;
        } else {
          const value = data[colId][rowId].replace(
            /(?:<span .*?>)|(?:<\/span>)|\s/g,
            '',
          );
          return value.toUpperCase().includes(valueToSearch);
        }
      });
      if (res) return rowId;
    });
    return validIds.filter((it) => it !== undefined) as number[];
  });

  const sort = useSignal<TableSort | null>(null);
  // Apart from the sorting, to not parse the cells again when filtering
  const sortKeys = useComputed$(() => {
    const column = sort.value?.column;
    if (column === undefined) return [];
    const mode = props.headers[column].sort;
    return props.data[column].map((cell) => getSortKey(cell, mode));
  });
  const sortedIds = useComputed$(() =>
    // The sort keys may not be ready yet, sortedIds is recomputed when they are
    sort.value === null || sortKeys.value.length === 0
      ? validIds.value
      : sortRows(validIds.value, sortKeys.value, sort.value.descending),
  );

  const totalCombos = useComputed$(() => validIds.value.length);
  const combosPerPage = useSignal<number>(50);
  const selectedPage = useSignal<number>(1);

  const totalPages = useComputed$(() => {
    const total = Math.max(
      1,
      Math.ceil(totalCombos.value / combosPerPage.value),
    );
    selectedPage.value = 1;
    return total;
  });

  const range = useComputed$(() => {
    const selPage = selectedPage.value;
    const totalcomb = totalCombos.value;
    const combPage =
      !pagination || combosPerPage.value == -1
        ? totalcomb
        : combosPerPage.value;

    return {
      start: Math.max(0, Math.min(totalcomb, (selPage - 1) * combPage)),
      end: Math.min(totalcomb, selPage * combPage),
    };
  });

  // Key of the filter inputs, it changes to empty them
  const clearCount = useSignal(0);
  const clearFilters = $(() => {
    filters.fill('');
    comboFilters.value = [];
    clearCount.value++;
  });
  const filtersActive =
    comboFilters.value.some(isActive) || filters.some((it) => it !== '');

  const filterByCombo = $((combo: ComboComponents) => {
    const type = props.comboType!;
    let newFilters: ComboFilter[] = [];
    for (const direction of ['dl', 'ul'] as const) {
      const text = comboToSearch(combo, type, direction);
      if (text === '') continue;
      const search = parseComboSearch(text, type, direction);
      const changes = { text, search };
      newFilters = addFilter(
        newFilters,
        `${direction}-components`,
        [],
        changes,
      );
    }
    comboFilters.value = newFilters;
  });
  // The combos have pages, the other tables are all in the page
  const getCombosCsv = $(() =>
    columnsToCsv(
      props.headers.map((it) => it.title),
      props.data,
      sortedIds.value,
    ),
  );

  const table = (
    <>
      {hasChips && (
        <ComboFilters
          type={props.comboType!}
          combos={props.components!}
          filters={comboFilters}
        />
      )}
      <div class="flex max-w-full flex-wrap items-center justify-around gap-x-5 sm:justify-end">
        {filtersActive && (
          <div class="my-2 min-w-full sm:mr-auto sm:min-w-0">
            <span class="font-bold">
              Showing {totalCombos.value} of {data[0].length}
            </span>
            <button
              type="button"
              class="ml-3 underline focus:ring-3 focus:ring-gray-400 focus:outline-hidden"
              onClick$={clearFilters}
            >
              Clear filters
            </button>
          </div>
        )}
        {pagination && (
          <Pagination
            totalPages={totalPages}
            selectedPage={selectedPage}
            combosPerPage={combosPerPage}
            onPageChange$={async (page: number) => {
              if (page > 0 && page <= totalPages.value) {
                selectedPage.value = page;
              } else {
                selectedPage.value = 1;
              }
            }}
            onCombosPerPageChange$={async (combos: number) => {
              combosPerPage.value = combos;
              selectedPage.value = 1;
            }}
          />
        )}
      </div>
      <CellActions
        combos={props.components}
        onFilter$={hasChips ? filterByCombo : undefined}
      >
        <table class="w-full table-auto border-collapse border border-gray-500 text-left dark:border-zinc-700">
          <thead>
            <tr>
              {headers.map(
                (header, columnIndex) =>
                  !emptyColumns[columnIndex] && (
                    <th
                      class="min-w-20 border-collapse border border-gray-500 p-1.5 align-bottom dark:border-zinc-700"
                      key={columnIndex}
                      aria-sort={
                        sort.value?.column !== columnIndex
                          ? undefined
                          : sort.value.descending
                            ? 'descending'
                            : 'ascending'
                      }
                    >
                      <button
                        type="button"
                        class="flex w-full cursor-pointer items-end justify-between gap-x-1 text-left focus:ring-2 focus:ring-gray-400 focus:outline-hidden"
                        onClick$={() => {
                          sort.value = nextSort(sort.value, columnIndex);
                          selectedPage.value = 1;
                        }}
                      >
                        {header.title}
                        <span
                          aria-hidden="true"
                          class={
                            sort.value?.column === columnIndex
                              ? undefined
                              : 'text-gray-400 dark:text-zinc-500'
                          }
                        >
                          {sort.value?.column !== columnIndex
                            ? '↕'
                            : sort.value.descending
                              ? '↓'
                              : '↑'}
                        </span>
                      </button>
                      {!noSearch && !hasChips && (
                        <input
                          key={clearCount.value}
                          aria-label={`Filter ${header.title}`}
                          onKeyUp$={(_, ex) => {
                            filters[columnIndex] = ex.value
                              .replace(/\s/g, '')
                              .toUpperCase()
                              .trim();
                          }}
                          class="float-bottom mt-1 w-full appearance-none border border-solid border-gray-500 bg-white font-normal placeholder:text-gray-400 focus:ring-2 focus:ring-gray-400 focus:outline-hidden dark:border-zinc-700 dark:bg-zinc-800 dark:placeholder:text-zinc-400"
                        />
                      )}
                    </th>
                  ),
              )}
            </tr>
          </thead>
          <tbody class="align-text-top whitespace-pre">
            {sortedIds.value
              .slice(range.value.start, range.value.end)
              .map((rowIndex) => (
                <tr
                  key={rowIndex}
                  data-row={props.components ? rowIndex : undefined}
                >
                  {data.map(
                    (column, columnIndex) =>
                      !emptyColumns[columnIndex] && (
                        <td
                          class="border-collapse border border-gray-500 p-1.5 dark:border-zinc-700"
                          key={rowIndex + '-' + columnIndex}
                          dangerouslySetInnerHTML={column[rowIndex]}
                        />
                      ),
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </CellActions>
    </>
  );

  if (noSpoiler) {
    return table;
  } else {
    return (
      <details open={false}>
        <SectionTitle
          title={title}
          rows={totalCombos.value}
          isFiltered={filtersActive}
          getText$={props.components ? getCombosCsv : undefined}
        />
        {table}
      </details>
    );
  }
});
