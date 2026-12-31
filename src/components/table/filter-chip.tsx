import { component$, Slot, type PropFunction } from '@builder.io/qwik';
import ChipSelect from './chip-select';

interface Props {
  label: string;
  /** If the label alone isn't enough to tell the filters apart */
  fullLabel?: string;
  /** If set, the label becomes a menu to change the filter */
  labelGroups?: {
    label: string;
    options: { value: string; label: string }[];
  }[];
  labelValue?: string;
  onLabelChange$?: PropFunction<(value: string) => void>;
  /** Id of the control inside the chip */
  controlId: string;
  /** Shown below the chip while it's in use */
  hint?: string;
  hintId?: string;
  error?: string;
  errorId?: string;
  /** To show it on its own row, using all the available width */
  fullWidth?: boolean;
  /** Spread the controls evenly across the full width */
  spread?: boolean;
  hideRemove?: boolean;
  onRemove$: PropFunction<() => void>;
}

/**
 * An active filter: its label, its controls and a button to remove it. Inside an
 * element with data-stacked, on phones the controls are below the label.
 */
export default component$((props: Props) => {
  const {
    label,
    fullLabel = label,
    labelGroups,
    labelValue,
    onLabelChange$,
    controlId,
    hint,
    hintId,
    error,
    errorId,
    fullWidth,
    spread,
    hideRemove,
    onRemove$,
  } = props;

  return (
    <div
      class={
        'group relative flex max-w-full flex-col max-sm:in-data-stacked:w-full ' +
        (fullWidth ? 'w-full' : '')
      }
    >
      <div
        class={
          'flex min-h-10 max-w-full items-stretch border bg-white focus-within:border-gray-500 max-sm:in-data-stacked:flex-wrap dark:bg-zinc-800 dark:focus-within:border-zinc-700 ' +
          (error !== undefined
            ? 'border-red-600'
            : 'border-gray-300 dark:border-zinc-700')
        }
      >
        {labelGroups && onLabelChange$ ? (
          <span class="flex shrink-0 items-center bg-gray-200 px-1.5 font-bold max-sm:in-data-stacked:min-h-10 dark:bg-zinc-700">
            <ChipSelect
              label="Filter type"
              options={[]}
              groups={labelGroups}
              selected={labelValue ?? ''}
              onChange$={onLabelChange$}
            />
          </span>
        ) : (
          <label
            for={controlId}
            class="flex shrink-0 items-center bg-gray-200 px-2.5 font-bold max-sm:in-data-stacked:min-h-10 dark:bg-zinc-700"
          >
            {label}
          </label>
        )}
        <div
          class={
            'flex min-w-0 flex-wrap items-center gap-y-1 px-2.5 py-1 max-sm:in-data-stacked:order-last max-sm:in-data-stacked:min-h-10 max-sm:in-data-stacked:w-full ' +
            (spread
              ? 'flex-1 gap-x-8 max-sm:in-data-stacked:gap-x-2'
              : 'gap-x-2 ' + (hideRemove ? 'flex-1' : ''))
          }
        >
          <Slot />
        </div>
        {!hideRemove && (
          <button
            type="button"
            aria-label={`Remove filter ${fullLabel}`}
            class="ml-auto w-8 shrink-0 cursor-pointer text-gray-500 hover:bg-gray-100 hover:text-black focus:ring-2 focus:ring-gray-400 focus:outline-hidden focus:ring-inset max-sm:in-data-stacked:w-10 max-sm:in-data-stacked:bg-gray-200 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50 max-sm:in-data-stacked:dark:bg-zinc-700"
            onClick$={() => onRemove$()}
          >
            ✕
          </button>
        )}
      </div>
      {hint && error === undefined && (
        // Above the table, to not move it when the chip gets or loses the focus
        <div
          id={hintId}
          class="pointer-events-none absolute top-full left-0 z-10 mt-1 hidden w-max max-w-full border border-gray-300 bg-white px-2 py-1 text-gray-700 shadow-md group-focus-within:block dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
        >
          {hint}
        </div>
      )}
      {error !== undefined && (
        <span id={errorId} class="mt-1 text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
});
