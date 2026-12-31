import {
  $,
  component$,
  useSignal,
  useStore,
  useVisibleTask$,
} from '@builder.io/qwik';
import type { Criteria, Query } from '~/@types/uecapabilityparser';
import Button from '~/components/inputs/button';
import {
  type SearchField,
  isAdvancedBandSearch,
  newSearchField,
  searchFields,
  toCriteria,
} from '~/helpers/advancedsearch';
import { AlertException } from '~/helpers/alert';
import { fromCriteria } from '~/helpers/search-link';
import { StatusHelper } from '~/helpers/status';
import SearchBands from './search-bands';
import SearchCombos from './search-combos';
import SearchFieldChip from './search-field-chip';

interface Props {
  query: Query;
  /** To fill the form at the start, e.g. from a link */
  initial?: Criteria[];
}

export default component$(({ query, initial }: Props) => {
  const search = useStore<{ fields: SearchField[] }>(() => ({
    fields: initial?.map(fromCriteria) ?? [],
  }));
  const nextId = useSignal(initial?.length ?? 0);
  const supported = useSignal<string[] | undefined>();

  // The status is requested by the browser, the page is built without a server
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    supported.value = await StatusHelper.getSearchableFields();
  });

  const submit = $(() => {
    try {
      query.criteriaList = search.fields.map(toCriteria);
    } catch (error: any) {
      throw new AlertException(error.message ?? error);
    }
  });

  const remove = $((id: number) => {
    search.fields = search.fields.filter((it) => it.id !== id);
  });

  return (
    <form
      class="mx-auto w-full max-w-page"
      autocomplete="off"
      data-stacked
      preventdefault:submit
      onSubmit$={submit}
    >
      {search.fields.length > 0 && (
        <div class="my-2 flex flex-col gap-2">
          {search.fields.map((it) =>
            searchFields[it.field].type === 'combos' ? (
              <SearchCombos
                key={`${it.id}-${it.field}`}
                search={it}
                supported={supported.value}
                onRemove$={() => remove(it.id)}
              />
            ) : isAdvancedBandSearch(it) ? (
              <SearchBands
                key={`${it.id}-${it.field}`}
                search={it}
                onRemove$={() => remove(it.id)}
              />
            ) : (
              <SearchFieldChip
                key={`${it.id}-${it.field}`}
                search={it}
                onRemove$={() => remove(it.id)}
              />
            ),
          )}
        </div>
      )}
      {search.fields.length === 0 && (
        <p class="my-2 text-gray-500 dark:text-zinc-400">
          Finds the logs that match all the filters.
        </p>
      )}
      <div class="flex gap-x-4">
        <Button
          type="button"
          label="Add filter"
          onClick$={() => {
            search.fields = [
              ...search.fields,
              newSearchField('DESCRIPTION', nextId.value++),
            ];
          }}
        />
        <Button
          type="submit"
          label="Search"
          disabled={search.fields.length === 0}
        />
      </div>
    </form>
  );
});
