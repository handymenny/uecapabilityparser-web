import { component$, useId } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';

interface Props {
  label: string;
  value?: boolean;
  name?: string;
  disabled?: boolean;
  hidden?: boolean;
  onInput$?: PropFunction<(checked: boolean) => void>;
}

export default component$((props: Props) => {
  const randId = useId();
  const id = `checkbox-input-${randId}`;
  const hiddenCssClass = props.hidden ? 'hidden' : '';

  return (
    <div class={`flex items-center gap-x-2 ${hiddenCssClass}`}>
      <input
        type="checkbox"
        id={id}
        name={props.name}
        checked={props.value}
        disabled={props.disabled}
        onInput$={(_, currentTarget) => props.onInput$?.(currentTarget.checked)}
        class="h-4 w-4 shrink-0 cursor-pointer accent-black focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:cursor-default disabled:opacity-70 dark:accent-zinc-50"
      />
      <label
        for={id}
        class={`select-none ${props.disabled ? '' : 'cursor-pointer'}`}
      >
        {props.label}
      </label>
    </div>
  );
});
