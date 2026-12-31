import {
  component$,
  useSignal,
  useVisibleTask$,
  type PropFunction,
} from '@builder.io/qwik';

interface Props {
  id?: string;
  label: string;
  type?: 'text' | 'number' | 'date';
  value: string;
  placeholder?: string;
  /** For the width */
  class?: string;
  describedBy?: string;
  /** Focus it when the chip is added */
  focused?: boolean;
  onText$: PropFunction<(value: string) => void>;
}

/** An input without borders, to be used inside a filter chip. */
export default component$((props: Props) => {
  const { id, label, type = 'text', placeholder, onText$ } = props;
  // Only at the start, then the text belongs to the input
  const initial = useSignal(props.value);
  const input = useSignal<HTMLInputElement>();

  // The chip has just been added, let the user type
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(() => {
    if (props.focused) input.value?.focus();
  });

  return (
    <input
      ref={input}
      id={id}
      type={type}
      aria-label={label}
      aria-describedby={props.describedBy}
      autocomplete="off"
      min={type === 'number' ? '0' : undefined}
      placeholder={placeholder}
      value={initial.value}
      class={`min-w-0 [appearance:textfield] bg-transparent py-1 placeholder:text-gray-400 focus:outline-hidden dark:scheme-dark dark:placeholder:text-zinc-400 [&::-webkit-inner-spin-button]:appearance-none ${props.class ?? ''}`}
      onInput$={(_, element) => onText$(element.value)}
    />
  );
});
