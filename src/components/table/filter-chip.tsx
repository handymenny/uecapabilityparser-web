import { component$, Slot, type PropFunction } from '@builder.io/qwik';

interface Props {
  label: string;
  /** If the label alone isn't enough to tell the filters apart */
  fullLabel?: string;
  /** Id of the control inside the chip */
  controlId: string;
  /** Shown below the chip while it's in use */
  hint?: string;
  hintId?: string;
  error?: string;
  errorId?: string;
  onRemove$: PropFunction<() => void>;
}

/** An active filter: its label, its controls and a button to remove it. */
export default component$((props: Props) => {
  const {
    label,
    fullLabel = label,
    controlId,
    hint,
    hintId,
    error,
    errorId,
    onRemove$,
  } = props;

  return (
    <div class="group relative flex max-w-full flex-col">
      <div
        class={
          'flex min-h-10 max-w-full items-stretch border bg-white focus-within:border-gray-500 dark:bg-zinc-800 dark:focus-within:border-zinc-700 ' +
          (error !== undefined
            ? 'border-red-600'
            : 'border-gray-300 dark:border-zinc-700')
        }
      >
        <label
          for={controlId}
          class="flex shrink-0 items-center bg-gray-200 px-2.5 font-bold dark:bg-zinc-700"
        >
          {label}
        </label>
        <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-2.5 py-1">
          <Slot />
        </div>
        <button
          type="button"
          aria-label={`Remove filter ${fullLabel}`}
          class="w-8 shrink-0 cursor-pointer text-gray-500 hover:bg-gray-100 hover:text-black focus:ring-2 focus:ring-gray-400 focus:outline-hidden focus:ring-inset dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-50"
          onClick$={() => onRemove$()}
        >
          ✕
        </button>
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
