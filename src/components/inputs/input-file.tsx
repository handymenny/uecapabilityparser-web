import { $, component$, useId, useSignal } from '@builder.io/qwik';
import type { PropFunction } from '@builder.io/qwik';
import { XIcon } from 'qwik-feather-icons';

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
  const inputRef = useSignal<HTMLInputElement>();
  const hasFiles = useSignal(false);

  const clear = $(() => {
    const input = inputRef.value;
    if (!input) return;
    input.value = '';
    hasFiles.value = false;
    // Setting the value from code fires no input event
    onInput$?.('');
    onFiles$?.([]);
    // The button disappears, don't lose the keyboard focus
    input.focus();
  });

  return (
    <div class="relative flex flex-col">
      <label for={id} aria-label={label} class={`my-2 ${hiddenCssClass}`}>
        {label}
      </label>
      {/* The wrapper draws the field, so the button never covers the native input */}
      <div
        class={`flex items-center border-2 border-solid border-gray-500 bg-white focus-within:ring-3 focus-within:ring-gray-400 has-[input:disabled]:bg-gray-300 has-[input:disabled]:opacity-70 dark:border-zinc-700 dark:bg-zinc-800 dark:has-[input:disabled]:bg-zinc-700 ${hiddenCssClass}`}
      >
        <input
          type="file"
          ref={inputRef}
          id={id}
          placeholder={placeholder}
          value={value}
          oninput$={(_, currentTarget) => {
            hasFiles.value = !!currentTarget.files?.length;
            onInput$ && onInput$(currentTarget.value);
            onFiles$ && onFiles$([...(currentTarget.files ?? [])]);
          }}
          class="min-w-0 flex-1 appearance-none p-2 file:mr-4 file:border-2 file:border-solid file:border-gray-400 file:bg-[#efefef] file:p-2 file:text-sm file:font-semibold file:text-gray-900 placeholder:text-gray-400 focus:outline-hidden sm:file:w-1/3 dark:file:border-zinc-500 dark:file:bg-zinc-700 dark:file:text-zinc-100 dark:placeholder:text-zinc-400"
          name={name}
          multiple={multiple}
          disabled={disabled}
        />
        {hasFiles.value && !hidden && (
          <button
            type="button"
            class="mr-1 shrink-0 p-2 text-gray-500 hover:text-gray-900 focus-visible:ring-3 focus-visible:ring-gray-400 focus-visible:outline-hidden disabled:opacity-50 dark:text-zinc-400 dark:hover:text-zinc-100"
            aria-label="Remove attached file"
            title="Remove attached file"
            disabled={disabled}
            onClick$={clear}
          >
            <XIcon size={20} />
          </button>
        )}
      </div>
    </div>
  );
});
