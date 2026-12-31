import { component$, useComputed$ } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';
import {
  type SearchField,
  needsValue,
  searchComparators,
  searchFieldGroups,
  searchFields,
  setSearchField,
} from '~/helpers/advancedsearch';
import {
  type ComboType,
  getKnownChoices,
  newComboFilter,
} from '~/helpers/combo-filters';
import { getServerFilter } from '~/helpers/combo-query';
import ChipSelect from '../table/chip-select';
import ComboFilters from '../table/combo-filters';

interface Props {
  /** Object of a store, changed here */
  search: SearchField;
  /** Searchable fields of the server, undefined if not known yet */
  supported?: string[];
  onRemove$: PropFunction<() => void>;
}

const examples: Record<ComboType, [string, string]> = {
  lteca: ['1A', '3A'],
  endc: ['3A', 'n78A'],
  nrca: ['28A', '78A'],
  nrdc: ['78A', '258A'],
};

const removeClass =
  'w-8 max-sm:w-10 shrink-0 cursor-pointer self-stretch text-gray-500 hover:bg-gray-100 hover:text-black focus:ring-2 focus:ring-gray-400 focus:outline-hidden focus:ring-inset dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50';

/** A filter of the advanced search on the combos of a type. */
export default component$((props: Props) => {
  const { search, onRemove$ } = props;
  const { label, comboType } = searchFields[search.field];
  const hasValue = needsValue(search.comparator);
  // Between the combos, inside a combo the filters are always together
  const joiner = search.comparator === 'HAS_ALL' ? 'AND' : 'OR';

  const choices = useComputed$(() => {
    const type = searchFields[props.search.field]?.comboType;
    if (!type) return getKnownChoices('lteca');
    const known = getKnownChoices(type);
    const { supported } = props;
    if (!supported) return known;
    const values = Object.entries(known.values).filter(([kind]) =>
      supported.includes(getServerFilter(kind)),
    );
    return { ...known, values: Object.fromEntries(values) };
  });

  if (!comboType) return null;
  const [first, second] = examples[comboType];

  return (
    <div class="w-full border border-gray-300 dark:border-zinc-700">
      <div class="flex min-h-10 items-center bg-gray-200 dark:bg-zinc-700">
        <span class="flex shrink-0 items-center px-1.5 font-bold">
          <ChipSelect
            label="Filter type"
            options={[]}
            groups={searchFieldGroups}
            selected={search.field}
            onChange$={(field) => setSearchField(search, field)}
          />
        </span>
        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-8 max-sm:in-data-stacked:gap-x-2">
          <ChipSelect
            label={`${label} comparison`}
            options={searchComparators.combos}
            selected={search.comparator}
            onChange$={(value) => {
              search.comparator = value;
            }}
          />
        </div>
        <button
          type="button"
          aria-label={`Remove filter ${label}`}
          class={`min-h-10 ${removeClass}`}
          onClick$={() => onRemove$()}
        >
          ✕
        </button>
      </div>
      {hasValue && (
        <div class="px-2.5 py-1">
          {search.combos.map((combo, index) => (
            <div key={combo.id}>
              {index > 0 && (
                <div class="flex items-center gap-x-3 font-bold">
                  <span class="h-px flex-1 bg-gray-400 dark:bg-zinc-600" />
                  <span>{joiner}</span>
                  <span class="h-px flex-1 bg-gray-400 dark:bg-zinc-600" />
                </div>
              )}
              <div
                role="group"
                aria-label={`Combo ${index + 1} of ${label}`}
                class="my-2 border border-gray-300 dark:border-zinc-700"
              >
                <div class="flex min-h-10 items-center gap-x-2 pl-2.5">
                  <span>
                    <b>Combo {index + 1}</b> with all of these
                  </span>
                  {search.combos.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove combo ${index + 1} of ${label}`}
                      class={`ml-auto min-h-10 ${removeClass}`}
                      onClick$={() => {
                        search.combos = search.combos.filter(
                          (it) => it.id !== combo.id,
                        );
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div class="px-2.5">
                  <ComboFilters
                    type={comboType!}
                    choices={choices.value}
                    filters={combo}
                    fullWidth={true}
                  />
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            class="my-1 min-h-11 cursor-pointer border-2 border-black bg-white px-4 py-2 font-bold hover:bg-gray-200 focus:ring-3 focus:ring-gray-400 focus:outline-hidden focus:ring-inset max-sm:w-full dark:border-zinc-600 dark:bg-zinc-800 dark:hover:bg-zinc-700"
            onClick$={() => {
              const id = Math.max(...search.combos.map((it) => it.id)) + 1;
              search.combos = [
                ...search.combos,
                {
                  id,
                  value: [newComboFilter('dl-components', choices.value)],
                },
              ];
            }}
          >
            + Add combo
          </button>
          <p class="pb-1 text-gray-500 dark:text-zinc-400">
            {first}+{second} in Components: both in the same combo. {first}{' '}
            {joiner.toLowerCase()} {second}:{' '}
            {joiner === 'OR'
              ? 'one is enough'
              : 'both, even in different combos'}
            .
          </p>
        </div>
      )}
    </div>
  );
});
