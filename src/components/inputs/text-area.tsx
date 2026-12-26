import { component$, useId, useSignal } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';

interface Props {
  label?: string;
  placeholder?: string;
  value?: string;
  name?: string;
  disabled?: boolean;
  hidden?: boolean;
  halfHeight?: boolean;
  /** Called when the text changes, but not at each key: it can be very long */
  onText$?: PropFunction<(value: string) => void>;
}

export default component$((props: Props) => {
  const {
    label,
    placeholder,
    value,
    name,
    disabled,
    hidden,
    halfHeight,
    onText$,
  } = props;
  const randId = useId();
  const id = `text-input-${randId}`;
  const timer = useSignal<number>();
  const hiddenCssClass = hidden ? 'hidden' : '';
  const halfHeightCssClass = halfHeight ? 'h-textarea-half' : 'h-textarea';

  return (
    <div class="relative flex flex-col">
      <label for={id} aria-label={label} class={`my-2 ${hiddenCssClass}`}>
        {label}
      </label>
      <textarea
        id={id}
        placeholder={placeholder}
        value={value}
        onInput$={(event, currentTarget) => {
          if (!onText$) return;
          const { inputType } = event as InputEvent;
          const isPaste = inputType?.startsWith('insertFrom');
          // Wait for the end of the typing
          const delay = isPaste || !currentTarget.textLength ? 0 : 1000;
          window.clearTimeout(timer.value);
          timer.value = window.setTimeout(
            () => onText$(currentTarget.value),
            delay,
          );
        }}
        // Disable spell check as it causes huge cpu spikes on chromium browsers
        spellcheck={false}
        class={`appearance-none border-2 border-solid border-gray-500 bg-white p-2 placeholder:text-gray-400 focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:bg-gray-300 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-800 dark:placeholder:text-zinc-400 dark:disabled:bg-zinc-700 ${halfHeightCssClass} ${hiddenCssClass}`}
        name={name}
        disabled={disabled}
      />
    </div>
  );
});
