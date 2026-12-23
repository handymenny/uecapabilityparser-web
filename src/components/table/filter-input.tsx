import { component$, useId, type PropFunction } from '@builder.io/qwik';

interface Props {
  label: string;
  placeholder: string;
  /** Shown as tooltip */
  help: string;
  error?: string;
  class?: string;
  /** Called on each key */
  onInput$: PropFunction<(value: string) => void>;
  /** Called when the user confirms or leaves the input */
  onChange$: PropFunction<(value: string) => void>;
}

export default component$((props: Props) => {
  const { label, placeholder, help, error, onInput$, onChange$ } = props;
  const randId = useId();
  const id = `filter-input-${randId}`;
  const errorId = `${id}-error`;

  return (
    <div
      class={
        'flex min-w-full flex-1 flex-col' +
        (props.class ? ` ${props.class}` : '')
      }
    >
      <label for={id} class="my-2">
        {label}
      </label>
      <input
        id={id}
        type="text"
        autocomplete="off"
        title={help}
        placeholder={placeholder}
        aria-invalid={error !== undefined}
        aria-describedby={error !== undefined ? errorId : undefined}
        class={
          'appearance-none border-2 border-solid bg-white p-2 placeholder:text-gray-400 focus:ring-3 focus:ring-gray-400 focus:outline-hidden ' +
          (error !== undefined ? 'border-red-600' : 'border-gray-500')
        }
        onInput$={(_, element) => onInput$(element.value)}
        onChange$={(_, element) => onChange$(element.value)}
      />
      {error !== undefined && (
        <span id={errorId} class="mt-1 text-red-600">
          {error}
        </span>
      )}
    </div>
  );
});
