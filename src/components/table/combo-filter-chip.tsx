import {
  component$,
  useId,
  useSignal,
  useVisibleTask$,
  type PropFunction,
} from '@builder.io/qwik';
import {
  type ComboFilter,
  type ComboType,
  type FilterChoices,
  type FilterOption,
  type ChipMatch,
  type ChipOperator,
  type TxSwitchField,
  filterKinds,
  getFilterLabel,
  getScopeLabel,
  getShortLabel,
  isBandScope,
} from '~/helpers/combo-filters';
import { ComboSearchError, parseComboSearch } from '~/helpers/combo-search';
import ChipInput from './chip-input';
import ChipSelect from './chip-select';
import ChipTag from './chip-tag';
import FilterChip from './filter-chip';

interface Props {
  type: ComboType;
  filter: ComboFilter;
  /** Values found in the table */
  values: string[];
  /** Scopes that can match */
  scopes: string[];
  txSwitch: FilterChoices['txSwitch'];
  typedPair?: boolean;
  /** The kinds of the directions that can be chosen */
  directionKinds: string[];
  fullWidth?: boolean;
  onChange$: PropFunction<(changes: Partial<ComboFilter>) => void>;
  onRemove$: PropFunction<() => void>;
}

const examples: Record<ComboType, { dl: string; ul: string }> = {
  lteca: { dl: '1A+3C', ul: '1A+3A' },
  endc: { dl: '3A+n78A', ul: '3A+n78A2' },
  nrca: { dl: '28A+78C', ul: '28A+78A2' },
  nrdc: { dl: '78A+258I', ul: '78A+258A' },
};

const componentHints: Record<ComboType, string> = {
  lteca: '3A4 = class A, 4+ layers. 3*4 = any class',
  endc: 'n78A4:100 = NR class A, 4+ layers, 100+ MHz. * = any class',
  nrca: '78A4:100 = class A, 4+ layers, 100+ MHz. * = any class',
  nrdc: '78A4:100 = class A, 4+ layers, 100+ MHz. * = any class',
};

const operators: { value: ChipOperator; label: string }[] = [
  { value: '>=', label: '≥' },
  { value: '=', label: '=' },
  { value: '<=', label: '≤' },
];

const matches: { value: ChipMatch; label: string }[] = [
  { value: 'any', label: 'has any of' },
  { value: 'all', label: 'has all of' },
  { value: 'none', label: 'has none of' },
];

const txSwitchFields: { field: TxSwitchField; any: string }[] = [
  { field: 'release', any: 'any release' },
  { field: 'mode', any: 'any mode' },
  { field: 'option', any: 'any option' },
  { field: 'pair', any: 'any band pair' },
];

/** The values of the log can change, keep the selected one anyway. */
function withSelected(values: string[], selected: string) {
  return selected === '' || values.includes(selected)
    ? values
    : [...values, selected];
}

const toOption = (value: string): FilterOption => ({ value, label: value });

export default component$((props: Props) => {
  const { type, filter, onChange$, onRemove$ } = props;
  const kind = filterKinds[filter.kind];
  const label = getFilterLabel(filter.kind, type);
  const { mode, unit, typed, direction, scoped, exact } = kind;
  const randId = useId();
  const id = `combo-filter-${randId}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const hint = mode === 'components' ? componentHints[type] : kind.hint;
  const error = useSignal<string | undefined>();
  const input = useSignal<HTMLInputElement>();
  // Only at the start, then the text belongs to the input
  const initialText = useSignal(
    mode === 'components' ? filter.text : filter.value,
  );

  // The chip has just been added, let the user type if it's empty
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(() => {
    if (!filter.text) input.value?.focus();
  });

  const shortLabel = getShortLabel(filter.kind, type);
  const directionSelect = direction && (
    <ChipSelect
      label={`${shortLabel} direction`}
      options={withSelected(props.directionKinds, filter.kind).map((value) => ({
        value,
        label: filterKinds[value].direction!.toUpperCase(),
      }))}
      selected={filter.kind}
      onChange$={(value) => {
        if (mode !== 'components') return onChange$({ kind: value });
        // The same text, searched in the other direction
        const { direction } = filterKinds[value];
        try {
          const text = input.value?.value ?? '';
          const search = parseComboSearch(text, type, direction);
          error.value = undefined;
          onChange$({ kind: value, search });
        } catch (err) {
          if (!(err instanceof ComboSearchError)) throw err;
          error.value = err.message;
          onChange$({ kind: value, search: [] });
        }
      }}
    />
  );

  if (mode === 'components') {
    return (
      <FilterChip
        label={shortLabel}
        fullLabel={label}
        controlId={id}
        error={error.value}
        errorId={errorId}
        hint={hint}
        hintId={hintId}
        fullWidth={props.fullWidth}
        spread={props.fullWidth}
        onRemove$={onRemove$}
      >
        {directionSelect}
        <input
          ref={input}
          id={id}
          type="text"
          autocomplete="off"
          placeholder={`e.g. ${examples[type][direction!]}`}
          value={initialText.value}
          aria-invalid={error.value !== undefined}
          aria-describedby={error.value !== undefined ? errorId : hintId}
          class={
            (props.fullWidth ? 'min-w-0 flex-1 ' : 'w-48 min-w-0 ') +
            'appearance-none bg-transparent py-1 placeholder:text-gray-400 focus:outline-hidden max-sm:in-data-stacked:flex-1 dark:placeholder:text-zinc-400'
          }
          onInput$={(_, element) => {
            try {
              const search = parseComboSearch(element.value, type, direction);
              error.value = undefined;
              onChange$({ search, text: element.value });
            } catch (err) {
              if (!(err instanceof ComboSearchError)) throw err;
              // Keep the previous search while the text is incomplete
              onChange$({ text: element.value });
            }
          }}
          onChange$={(_, element) => {
            try {
              parseComboSearch(element.value, type, direction);
            } catch (err) {
              if (!(err instanceof ComboSearchError)) throw err;
              error.value = err.message;
              // Don't filter by a text that is no longer there
              onChange$({ search: [] });
            }
          }}
        />
      </FilterChip>
    );
  }

  if (mode === 'list') {
    const { selected } = filter;
    const others = props.values.filter((it) => !selected.includes(it));
    return (
      <FilterChip
        label={label}
        controlId={id}
        hint={hint}
        hintId={hintId}
        fullWidth={props.fullWidth}
        spread={props.fullWidth}
        onRemove$={onRemove$}
      >
        <ChipSelect
          label={`${label} match`}
          options={matches}
          selected={filter.match}
          onChange$={(value) => onChange$({ match: value as ChipMatch })}
        />
        {selected.map((it) => (
          <ChipTag
            key={it}
            label={`${label} ${it}`}
            onRemove$={() =>
              onChange$({ selected: selected.filter((other) => other !== it) })
            }
          >
            {it}
          </ChipTag>
        ))}
        {others.length > 0 && (
          <ChipSelect
            key="add"
            id={id}
            options={[{ value: '', label: '+ add' }, ...others.map(toOption)]}
            selected=""
            resets={true}
            onChange$={(value) => {
              if (value !== '') onChange$({ selected: [...selected, value] });
            }}
          />
        )}
      </FilterChip>
    );
  }

  if (mode === 'tx-switch') {
    return (
      <FilterChip
        label={label}
        controlId={`${id}-release`}
        hint={hint}
        hintId={hintId}
        fullWidth={props.fullWidth}
        spread={props.fullWidth}
        onRemove$={onRemove$}
      >
        {txSwitchFields
          .filter(({ field }) => props.txSwitch[field].length > 0)
          .map(({ field, any }) => (
            <ChipSelect
              key={field}
              id={`${id}-${field}`}
              label={`${label} ${field}`}
              options={[
                { value: '', label: any },
                ...withSelected(
                  props.txSwitch[field],
                  filter.txSwitch[field],
                ).map((value) => ({
                  value,
                  label: field === 'release' ? `≥ R${value}` : value,
                })),
              ]}
              selected={filter.txSwitch[field]}
              onChange$={(value) =>
                onChange$({ txSwitch: { ...filter.txSwitch, [field]: value } })
              }
            />
          ))}
        {props.typedPair && (
          <ChipInput
            label={`${label} band pair`}
            placeholder="e.g. n1-n78"
            value={filter.txSwitch.pair}
            class="w-36"
            onText$={(pair) =>
              onChange$({ txSwitch: { ...filter.txSwitch, pair } })
            }
          />
        )}
      </FilterChip>
    );
  }

  const scopeOptions = withSelected(props.scopes, filter.scope).map(
    (value) => ({
      value,
      label: getScopeLabel(value, type, direction),
    }),
  );

  return (
    <FilterChip
      label={direction ? shortLabel : label}
      fullLabel={label}
      controlId={id}
      hint={hint}
      hintId={hintId}
      fullWidth={props.fullWidth}
      spread={props.fullWidth}
      onRemove$={onRemove$}
    >
      {directionSelect}
      {!exact && (
        <ChipSelect
          label={`${label} comparison`}
          options={operators}
          selected={filter.operator}
          onChange$={(value) => onChange$({ operator: value as ChipOperator })}
        />
      )}
      {typed ? (
        <input
          ref={input}
          id={id}
          type="number"
          aria-describedby={hintId}
          min="0"
          placeholder={props.values.at(-1)}
          value={initialText.value}
          class="w-14 min-w-0 [appearance:textfield] bg-transparent py-1 placeholder:text-gray-400 focus:outline-hidden dark:placeholder:text-zinc-400 [&::-webkit-inner-spin-button]:appearance-none"
          onInput$={(_, element) => onChange$({ value: element.value })}
        />
      ) : (
        <ChipSelect
          id={id}
          options={withSelected(props.values, filter.value).map(toOption)}
          placeholder="Select"
          selected={filter.value}
          onChange$={(value) => onChange$({ value })}
        />
      )}
      {unit && <span>{unit}</span>}
      {scoped && (
        <>
          <span class="text-gray-500 dark:text-zinc-400">on</span>
          <ChipSelect
            label={`${label} bands`}
            options={scopeOptions.filter((it) => !isBandScope(it.value))}
            bands={scopeOptions.filter((it) => isBandScope(it.value))}
            selected={filter.scope}
            onChange$={(value) => onChange$({ scope: value })}
          />
        </>
      )}
    </FilterChip>
  );
});
