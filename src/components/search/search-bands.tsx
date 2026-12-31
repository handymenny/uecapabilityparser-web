import { component$, useId } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';
import {
  type SearchField,
  needsValue,
  newSearchBand,
  powerClassOptions,
  searchComparators,
  searchFieldGroups,
  searchFields,
  setSearchField,
  setSearchVariant,
} from '~/helpers/advancedsearch';
import ChipInput from '../table/chip-input';
import ChipSelect from '../table/chip-select';
import FilterChip from '../table/filter-chip';

interface Props {
  /** Object of a store, changed here */
  search: SearchField;
  onRemove$: PropFunction<() => void>;
}

const removeClass =
  'w-8 max-sm:w-10 shrink-0 cursor-pointer self-stretch text-gray-500 hover:bg-gray-100 hover:text-black focus:ring-2 focus:ring-gray-400 focus:outline-hidden focus:ring-inset dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50';

/** A band filter with one structured row for each band. */
export default component$(({ search, onRemove$ }: Props) => {
  const {
    label,
    hint: fieldHint,
    variants,
    variantLabel,
  } = searchFields[search.field];
  const variant =
    variants?.find((it) => it.value === search.variant) ?? variants?.[0];
  const nr = (variant?.field ?? search.field) === 'NR_BANDS';
  const hint = variant?.hint ?? fieldHint;
  const hasValue = needsValue(search.comparator);
  const randId = useId();
  const id = `search-bands-${randId}`;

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
          {variants && (
            <ChipSelect
              label={`${label} ${variantLabel ?? 'mode'}`}
              options={variants.map(({ value, label }) => ({ value, label }))}
              selected={search.variant}
              onChange$={(value) => setSearchVariant(search, value)}
            />
          )}
          <ChipSelect
            label={`${label} comparison`}
            options={searchComparators.bands}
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
          {search.bands.map((band, index) => {
            const prefix = `Band ${index + 1}`;
            return (
              <div
                key={`${search.field}-${band.id}`}
                role="group"
                aria-label={`${prefix} of ${label}`}
                class="my-2"
              >
                <FilterChip
                  label="Band"
                  fullLabel={`${prefix} of ${label}`}
                  controlId={`${id}-${band.id}-band`}
                  fullWidth={true}
                  spread={true}
                  hideRemove={search.bands.length === 1}
                  onRemove$={() => {
                    search.bands = search.bands.filter(
                      (it) => it.id !== band.id,
                    );
                  }}
                >
                  <ChipInput
                    id={`${id}-${band.id}-band`}
                    focused={
                      index === search.bands.length - 1 && band.band === ''
                    }
                    label={`${prefix} number`}
                    type="number"
                    value={band.band}
                    placeholder="1"
                    class="w-12"
                    onText$={(value) => {
                      band.band = value;
                    }}
                  />
                  <span class="flex items-center gap-x-2 whitespace-nowrap">
                    <span class="font-semibold">MIMO DL</span>
                    <ChipInput
                      label={`${prefix} minimum MIMO DL`}
                      type="number"
                      value={band.mimoDl}
                      placeholder="Any"
                      class="w-12"
                      onText$={(value) => {
                        band.mimoDl = value;
                      }}
                    />
                  </span>
                  {nr && (
                    <span class="flex items-center gap-x-2 whitespace-nowrap">
                      <span class="font-semibold">MIMO UL</span>
                      <ChipInput
                        label={`${prefix} minimum MIMO UL`}
                        type="number"
                        value={band.mimoUl}
                        placeholder="Any"
                        class="w-12"
                        onText$={(value) => {
                          band.mimoUl = value;
                        }}
                      />
                    </span>
                  )}
                  <span class="flex items-center gap-x-2 whitespace-nowrap">
                    <span class="font-semibold">Power class</span>
                    <span
                      class={
                        band.powerClass === ''
                          ? 'text-gray-400 focus-within:text-black dark:text-zinc-400 dark:focus-within:text-zinc-50'
                          : ''
                      }
                    >
                      <ChipSelect
                        label={`${prefix} minimum power class`}
                        options={powerClassOptions}
                        selected={band.powerClass}
                        onChange$={(value) => {
                          band.powerClass = value;
                        }}
                      />
                    </span>
                  </span>
                  {nr && (
                    <span class="flex items-center gap-x-2 whitespace-nowrap">
                      <span class="font-semibold">BW</span>
                      <ChipInput
                        label={`${prefix} minimum bandwidth`}
                        type="number"
                        value={band.bw}
                        placeholder="Any"
                        class="w-12"
                        onText$={(value) => {
                          band.bw = value;
                        }}
                      />
                    </span>
                  )}
                </FilterChip>
              </div>
            );
          })}
          <button
            type="button"
            class="my-1 min-h-11 cursor-pointer border-2 border-black bg-white px-4 py-2 font-bold hover:bg-gray-200 focus:ring-3 focus:ring-gray-400 focus:outline-hidden focus:ring-inset max-sm:w-full dark:border-zinc-600 dark:bg-zinc-800 dark:hover:bg-zinc-700"
            onClick$={() => {
              const next = Math.max(-1, ...search.bands.map((it) => it.id)) + 1;
              search.bands = [...search.bands, newSearchBand(next)];
            }}
          >
            + Add band
          </button>
          {hint && <p class="pb-1 text-gray-500 dark:text-zinc-400">{hint}</p>}
        </div>
      )}
    </div>
  );
});
