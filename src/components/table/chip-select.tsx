import { component$, type PropFunction } from '@builder.io/qwik';
import { ChevronDownIcon } from 'qwik-feather-icons';
import type { FilterOption } from '~/helpers/combo-filters';

interface Props {
  id?: string;
  label?: string;
  options: FilterOption[];
  /** Options in named groups, after the other options */
  groups?: { label: string; options: FilterOption[] }[];
  /** Shown after the other options, in their own group */
  bands?: FilterOption[];
  selected: string;
  /** Go back to the first option after each choice */
  resets?: boolean;
  /** Shown when no option is selected */
  placeholder?: string;
  onChange$: PropFunction<(value: string) => void>;
}

/** A select without borders, to be used inside a filter chip. */
export default component$((props: Props) => {
  const {
    id,
    label,
    options,
    groups,
    bands,
    selected,
    resets,
    placeholder,
    onChange$,
  } = props;

  const renderOptions = (items: FilterOption[]) =>
    items.map((it) => (
      <option
        key={it.value}
        value={it.value}
        selected={it.value === selected ? true : undefined}
      >
        {it.label}
      </option>
    ));

  return (
    <span class="relative inline-flex max-w-full items-center hover:bg-gray-100 dark:hover:bg-zinc-700">
      <select
        id={id}
        aria-label={label}
        class={
          'field-sizing-content max-w-full cursor-pointer appearance-none bg-transparent py-1 pr-5 pl-1 focus:ring-2 focus:ring-gray-400 focus:outline-hidden' +
          (resets ? ' text-gray-500 dark:text-zinc-400' : '')
        }
        onChange$={(_, element) => {
          const { value } = element;
          if (resets) element.value = '';
          onChange$(value);
        }}
      >
        {selected === '' && !options.some((it) => it.value === '') && (
          <option value="" hidden selected>
            {placeholder}
          </option>
        )}
        {renderOptions(options)}
        {groups?.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {renderOptions(group.options)}
          </optgroup>
        ))}
        {bands && bands.length > 0 && (
          <optgroup label="Band">{renderOptions(bands)}</optgroup>
        )}
      </select>
      <ChevronDownIcon
        size={14}
        class="pointer-events-none absolute right-0.5 text-gray-500 dark:text-zinc-400"
      />
    </span>
  );
});
