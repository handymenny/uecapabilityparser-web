import { component$, useId } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';

interface Props {
  label?: string;
  placeholder?: string;
  value?: string;
  onInput$?: PropFunction<(value: string) => void>;
  onFiles$?: PropFunction<(files: File[]) => void>;
  name?: string;
  disabled?: boolean;
  multiple?: boolean;
  hidden?: boolean;
}

export default component$((props: Props) => {
  const {
    label,
    placeholder,
    value,
    onInput$,
    onFiles$,
    name,
    disabled,
    multiple,
    hidden,
  } = props;
  const randId = useId();
  const id = `input-file-${randId}`;
  const hiddenCssClass = hidden ? 'hidden' : '';

  return (
    <div class="relative flex flex-col">
      <label for={id} aria-label={label} class={`my-2 ${hiddenCssClass}`}>
        {label}
      </label>
      <input
        type="file"
        id={id}
        placeholder={placeholder}
        value={value}
        oninput$={(_, currentTarget) => {
          onInput$ && onInput$(currentTarget.value);
          onFiles$ && onFiles$([...(currentTarget.files ?? [])]);
        }}
        class={`appearance-none border-2 border-solid border-gray-500 bg-white p-2 file:mr-4 file:w-1/3 file:border-2 file:border-solid file:border-gray-400 file:bg-[#efefef] file:p-2 file:text-sm file:font-semibold file:text-gray-900 placeholder:text-gray-400 focus:ring-3 focus:ring-gray-400 focus:outline-hidden disabled:bg-gray-300 disabled:opacity-70 ${hiddenCssClass}`}
        name={name}
        multiple={multiple}
        disabled={disabled}
      />
    </div>
  );
});
