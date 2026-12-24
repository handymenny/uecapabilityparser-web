import {
  component$,
  useComputed$,
  useSignal,
  type Signal,
} from '@builder.io/qwik';
import {
  type ComboComponents,
  type ComboFilter,
  type ComboType,
  filterKinds,
  getFilterChoices,
  getFilterLabel,
} from '~/helpers/combo-filters';
import ComboFilterChip from './combo-filter-chip';

interface Props {
  type: ComboType;
  combos: ComboComponents[];
  filters: Signal<ComboFilter[]>;
}

const groups = ['Downlink', 'Uplink', 'Other'] as const;

/** The filters of a combo table, shown as chips added by the user. */
export default component$((props: Props) => {
  const { type, filters } = props;
  const nextId = useSignal(0);
  const addSelect = useSignal<HTMLSelectElement>();
  const choices = useComputed$(() => getFilterChoices(props.combos));

  const available = Object.entries(filterKinds).filter(
    ([kind]) => kind in choices.value.values,
  );

  return (
    <div class="my-2 flex max-w-full flex-wrap items-start gap-2">
      <select
        ref={addSelect}
        aria-label="Add filter"
        class="w-36 cursor-pointer appearance-none border-2 border-black bg-black px-4 py-2 font-bold text-white focus:ring-3 focus:ring-gray-400 focus:outline-hidden focus:ring-inset"
        onChange$={(_, element) => {
          const kind = element.value;
          element.value = '';
          if (kind === '') return;
          const { mode, typed, exact } = filterKinds[kind];
          const best = choices.value.values[kind].at(-1) ?? '';
          filters.value = [
            ...filters.value,
            {
              id: nextId.value++,
              kind,
              operator: exact ? '=' : '>=',
              value: mode === 'components' || typed ? '' : best,
              scope: 'any',
              search: [],
              selected: [],
              match: 'any',
              txSwitch: { release: '', mode: '', option: '', pair: '' },
            },
          ];
        }}
      >
        <option value="">+ Add filter</option>
        {groups.map((group) => {
          const kinds = available.filter(([, it]) => it.group === group);
          return (
            kinds.length > 0 && (
              <optgroup key={group} label={group}>
                {kinds.map(([kind]) => (
                  <option key={kind} value={kind}>
                    {getFilterLabel(kind, type)}
                  </option>
                ))}
              </optgroup>
            )
          );
        })}
      </select>
      {filters.value.map((filter) => {
        const { id, kind } = filter;
        return (
          <ComboFilterChip
            key={id}
            type={type}
            filter={filter}
            values={choices.value.values[kind] ?? []}
            scopes={choices.value.scopes[kind] ?? []}
            txSwitch={choices.value.txSwitch}
            onChange$={(changes) => {
              filters.value = filters.value.map((it) =>
                it.id === id ? { ...it, ...changes } : it,
              );
            }}
            onRemove$={() => {
              filters.value = filters.value.filter((it) => it.id !== id);
              addSelect.value?.focus();
            }}
          />
        );
      })}
    </div>
  );
});
