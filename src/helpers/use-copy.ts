import { $, useSignal } from '@builder.io/qwik';

/** Copy a text, and know for a moment what has been copied to confirm it */
export function useCopy() {
  const copied = useSignal<string>();
  const timer = useSignal<number>();

  const copy = $(async (text: string, name = 'text') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // The browser refused or doesn't support it, let the user copy it by hand
      prompt(`Copy ${name}`, text);
      return;
    }
    copied.value = name;
    window.clearTimeout(timer.value);
    timer.value = window.setTimeout(() => (copied.value = undefined), 2000);
  });

  return { copied, copy };
}
