import { component$, useId } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';

interface Props {
  label?: string;
  placeholder?: string;
  value?: string;
  name?: string;
  disabled?: boolean;
  hidden?: boolean;
  /** Shown under the field */
  error?: string;
  /** Shown under the field, it isn't an error */
  hint?: string;
  onText$?: PropFunction<(value: string) => void>;
}

export default component$((props: Props) => {
  const { label, placeholder, value, name, disabled, hidden, onText$ } = props;
  const randId = useId();
  const id = `text-input-${randId}`;
  const hiddenCssClass = hidden ? 'hidden' : '';

  return (
    <div class="relative flex flex-col">
      <label for={id} aria-label={label} class={`my-2 ${hiddenCssClass}`}>
        {label}
      </label>
      <input
        type="text"
        id={id}
        placeholder={placeholder}
        value={value}
        class={`appearance-none border-2 border-solid border-gray-500 bg-white p-2 placeholder:text-gray-400 focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:bg-gray-300 disabled:opacity-70 ${hiddenCssClass}`}
        name={name}
        disabled={disabled}
        onInput$={(_, currentTarget) => onText$?.(currentTarget.value)}
      />
      {props.hint && (
        <p
          role="status"
          class="mt-2 border-2 border-solid border-yellow-500 bg-yellow-50 p-2 text-sm"
        >
          {props.hint}
        </p>
      )}
      {props.error && (
        <p
          role="alert"
          class="mt-2 border-2 border-solid border-red-600 bg-red-50 p-2 text-sm"
        >
          {props.error}
        </p>
      )}
    </div>
  );
});
