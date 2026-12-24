import { component$, Slot, type PropFunction } from '@builder.io/qwik';

interface Props {
  /** Read by screen readers */
  label: string;
  onRemove$: PropFunction<() => void>;
}

/** One of the values of a filter chip, removed by clicking it. */
export default component$(({ label, onRemove$ }: Props) => (
  <button
    type="button"
    aria-label={`Remove ${label}`}
    class="cursor-pointer border border-gray-300 bg-gray-100 px-2 py-0.5 text-left hover:bg-gray-200 focus:ring-2 focus:ring-gray-400 focus:outline-hidden"
    onClick$={() => onRemove$()}
  >
    <Slot /> <span class="ml-0.5 text-xs text-gray-500">✕</span>
  </button>
));
