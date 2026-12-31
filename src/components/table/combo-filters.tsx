import { component$, useComputed$, useSignal } from '@builder.io/qwik';
import {
  type ComboComponents,
  type ComboFilter,
  type ComboType,
  type FilterChoices,
  filterKinds,
  getDirectionKinds,
  getFilterChoices,
  getShortLabel,
  newComboFilter,
} from '~/helpers/combo-filters';
import ComboFilterChip from './combo-filter-chip';

interface Props {
  type: ComboType;
  /** To offer only what can be found in them */
  combos?: ComboComponents[];
  /** Used instead of the combos, if they aren't known */
  choices?: FilterChoices;
  /** A signal, or an object of a store */
  filters: { value: ComboFilter[] };
  /** To show each filter on its own row */
  fullWidth?: boolean;
}

/** The filters of some combos, shown as chips added by the user. */
export default component$((props: Props) => {
  const { type, filters } = props;
  const addSelect = useSignal<HTMLSelectElement>();
  const choices = useComputed$(
    () => props.choices ?? getFilterChoices(props.combos ?? []),
  );

  const available = Object.entries(filterKinds).filter(
    ([kind]) => kind in choices.value.values,
  );
  // One entry for both directions, DL if it can be used
  const directional = available.filter(
    ([kind, { direction }]) =>
      direction === 'dl' ||
      (direction === 'ul' &&
        !(getDirectionKinds(kind)[0] in choices.value.values)),
  );
  const groups = [
    { label: 'DL or UL', kinds: directional },
    {
      label: 'Other',
      kinds: available.filter(([, { direction }]) => !direction),
    },
  ];

  return (
    <div
      class={
        'my-2 flex max-w-full items-start gap-2 ' +
        (props.fullWidth ? 'w-full flex-col' : 'flex-wrap')
      }
    >
      <select
        ref={addSelect}
        aria-label="Add filter"
        class={
          'cursor-pointer appearance-none border-2 border-black bg-black px-4 py-2 font-bold text-white focus:ring-3 focus:ring-gray-400 focus:outline-hidden focus:ring-inset dark:border-zinc-600 dark:bg-zinc-800 ' +
          (props.fullWidth ? 'w-full' : 'w-44')
        }
        onChange$={(_, element) => {
          const kind = element.value;
          element.value = '';
          if (kind === '') return;
          filters.value = [
            ...filters.value,
            newComboFilter(kind, choices.value),
          ];
        }}
      >
        <option value="">+ Add filter</option>
        {groups.map(
          ({ label, kinds }) =>
            kinds.length > 0 && (
              <optgroup key={label} label={label}>
                {kinds.map(([kind]) => (
                  <option key={kind} value={kind}>
                    {getShortLabel(kind, type)}
                  </option>
                ))}
              </optgroup>
            ),
        )}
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
            typedPair={choices.value.typedPair}
            directionKinds={getDirectionKinds(kind).filter(
              (it) => it in choices.value.values,
            )}
            fullWidth={props.fullWidth}
            onChange$={(changes) => {
              filters.value = filters.value.map((it) => {
                if (it.id !== id) return it;
                const next = { ...it, ...changes };
                if (next.kind !== it.kind) {
                  // The other direction may not have the selected value
                  const { typed } = filterKinds[next.kind];
                  const values = choices.value.values[next.kind];
                  if (!typed && !values.includes(next.value)) {
                    next.value = values.at(-1) ?? '';
                  }
                }
                return next;
              });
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
