import { component$, useId } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';
import {
  type SearchField,
  needsValue,
  searchComparators,
  searchFieldGroups,
  searchFields,
  setSearchField,
  setSearchVariant,
} from '~/helpers/advancedsearch';
import { singleLogTypeOptions } from '~/helpers/logtypes';
import ChipInput from '../table/chip-input';
import ChipSelect from '../table/chip-select';
import FilterChip from '../table/filter-chip';

interface Props {
  /** Object of a store, changed here */
  search: SearchField;
  onRemove$: PropFunction<() => void>;
}

const inputTypes: Record<string, 'number' | 'date'> = {
  number: 'number',
  date: 'date',
};

const widths: Record<string, string> = {
  number: 'w-14',
  date: 'w-36',
};

/** A filter of the advanced search on anything but the combos. */
export default component$(({ search, onRemove$ }: Props) => {
  const {
    label,
    type,
    placeholder: fieldPlaceholder,
    hint: fieldHint,
    variants,
    variantLabel,
  } = searchFields[search.field];
  const variant =
    variants?.find((it) => it.value === search.variant) ?? variants?.[0];
  const placeholder = variant?.placeholder ?? fieldPlaceholder;
  const hint = variant?.hint ?? fieldHint;
  const valueLabel = variant ? `${label} ${variant.label}` : label;
  const randId = useId();
  const id = `search-field-${randId}`;
  const hintId = `${id}-hint`;
  const hasValue = needsValue(search.comparator);

  return (
    <FilterChip
      label={label}
      controlId={id}
      hint={hasValue ? hint : undefined}
      hintId={hintId}
      labelGroups={searchFieldGroups}
      labelValue={search.field}
      onLabelChange$={(field) => setSearchField(search, field)}
      fullWidth={true}
      spread={true}
      onRemove$={onRemove$}
    >
      {variants && (
        <ChipSelect
          label={`${label} ${variantLabel ?? 'direction'}`}
          options={variants.map(({ value, label }) => ({ value, label }))}
          selected={search.variant}
          onChange$={(value) => {
            setSearchVariant(search, value);
          }}
        />
      )}
      <ChipSelect
        id={hasValue ? undefined : id}
        label={`${label} comparison`}
        options={searchComparators[type]}
        selected={search.comparator}
        onChange$={(value) => {
          search.comparator = value;
        }}
      />
      {hasValue && type === 'logType' && (
        <ChipSelect
          id={id}
          label={valueLabel}
          options={singleLogTypeOptions.map(({ value, label }) => ({
            value,
            label,
          }))}
          selected={search.value}
          onChange$={(value) => {
            search.value = value;
          }}
        />
      )}
      {hasValue && type !== 'logType' && (
        <ChipInput
          id={id}
          focused={true}
          label={valueLabel}
          type={inputTypes[type]}
          value={search.value}
          placeholder={placeholder}
          describedBy={hint && hintId}
          class={`max-sm:flex-1 ${widths[type] ?? 'w-48'}`}
          onText$={(value) => {
            search.value = value;
          }}
        />
      )}
    </FilterChip>
  );
});
