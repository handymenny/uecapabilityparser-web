import { component$ } from '@builder.io/qwik';
import type { Component, PropFunction } from '@builder.io/qwik';
import type { IconProps } from 'qwik-feather-icons';

interface Props {
  label?: string;
  Icon: Component<IconProps>;
  type: 'submit' | 'button' | 'reset';
  disabled?: boolean;
  hidden?: boolean;
  onClick$?: PropFunction<() => void>;
}

export default component$((props: Props) => {
  const { label, type, disabled, onClick$, hidden, Icon } = props;
  return (
    <div
      class={'flex grow basis-0 flex-col-reverse ' + (hidden ? 'hidden' : '')}
    >
      <button
        type={type}
        class={`appearance-none p-[5.6px] focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:bg-gray-300 disabled:opacity-70 dark:disabled:bg-zinc-700`}
        disabled={disabled}
        onClick$={onClick$}
        aria-label={label}
        aria-hidden={hidden}
        preventdefault:click={onClick$ != null}
      >
        <Icon size={32} strokeWidth={1.2} />
      </button>
    </div>
  );
});
