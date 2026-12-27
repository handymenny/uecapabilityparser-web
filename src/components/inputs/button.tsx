import { component$ } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';
interface Props {
  label?: string;
  type: 'submit' | 'button' | 'reset';
  disabled?: boolean;
  hidden?: boolean;
  onClick$?: PropFunction<() => void>;
}

export default component$((props: Props) => {
  const { label, type, disabled, onClick$, hidden } = props;
  return (
    <div class={'flex grow basis-0 flex-col ' + (hidden ? 'hidden' : '')}>
      <button
        type={type}
        class="my-2 w-full grow bg-black p-2 text-lg text-white focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:bg-gray-300 disabled:text-gray-400 disabled:opacity-70 dark:bg-zinc-700 dark:inset-ring dark:inset-ring-zinc-600 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
        disabled={disabled}
        onClick$={onClick$}
        preventdefault:click={onClick$ != null}
      >
        {label}
      </button>
    </div>
  );
});
