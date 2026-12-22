import { component$, useId } from '@builder.io/qwik';

interface Props {
  label?: string;
  placeholder?: string;
  value?: string;
  name?: string;
  disabled?: boolean;
  hidden?: boolean;
  halfHeight?: boolean;
}

export default component$((props: Props) => {
  const { label, placeholder, value, name, disabled, hidden, halfHeight } =
    props;
  const randId = useId();
  const id = `text-input-${randId}`;
  const hiddenCssClass = hidden ? 'hidden' : '';
  const halfHeightCssClass = halfHeight ? 'h-40' : 'h-72';

  return (
    <div class="relative flex flex-col">
      <label for={id} aria-label={label} class={`my-2 ${hiddenCssClass}`}>
        {label}
      </label>
      <textarea
        id={id}
        placeholder={placeholder}
        value={value}
        // Disable spell check as it causes huge cpu spikes on chromium browsers
        spellcheck={false}
        class={`appearance-none border-2 border-solid border-gray-500 bg-white p-2 placeholder:text-gray-400 focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:bg-gray-300 disabled:opacity-70 ${halfHeightCssClass} ${hiddenCssClass}`}
        name={name}
        disabled={disabled}
      />
    </div>
  );
});
