import {
  type Component,
  component$,
  useVisibleTask$,
  useSignal,
  useOnWindow,
  $,
} from '@builder.io/qwik';
import { type IconProps } from 'qwik-feather-icons';
import { Link } from '@builder.io/qwik-city';
import type { LogType } from '~/@types/uecapabilityparser';
import { logTypeToString } from '~/helpers/metadata';

interface Props {
  label?: string;
  multilineLabel?: string;
  logTypes?: LogType[];
  url?: string;
  Icon?: Component<IconProps>;
  inverted?: boolean;
}

export default component$((props: Props) => {
  const { label, multilineLabel, logTypes = [], url, Icon, inverted } = props;
  const invertedClass = inverted
    ? ' border-2 border-solid border-black dark:border-zinc-600 bg-white dark:bg-zinc-800 text-black dark:text-zinc-50'
    : ' bg-black dark:bg-zinc-800 dark:inset-ring dark:inset-ring-zinc-600 text-white';
  const maxTextLen = 150;

  const outputRef = useSignal<Element>();

  const truncateIfNeeded = $((reset: boolean) => {
    if (outputRef.value) {
      const el = outputRef.value;
      const span = el.querySelector('span');
      const content = span?.parentElement;
      if (span == null || content == null) return;

      if (reset && span.textContent !== multilineLabel) {
        span.textContent = multilineLabel ?? null;
      }

      // If the span is empty, return
      if (span.textContent == null) return;

      // Handle text overflow
      const clientHeight = el.clientHeight;
      if (el.scrollHeight == clientHeight) return;

      // cap the text length to maxTextLen
      let textLen = Math.min(span.textContent.length, maxTextLen);
      // 16 is the vertical padding of the cell
      while (content.offsetHeight + 16 > clientHeight && textLen > 3) {
        // Reduce the text length by 5% of the current length or 3, whichever is greater
        textLen -= Math.max(3, Math.floor(textLen / 20));
        const truncStr: string = span.textContent.slice(0, textLen);
        span.textContent = truncStr + '…';
      }
    }
  });

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(() => {
    truncateIfNeeded(false);
  });

  useOnWindow(
    'resize',
    $(() => {
      truncateIfNeeded(true);
    }),
  );

  return (
    <Link
      class={
        'multiellipsis my-2 flex h-[150px] w-full overflow-hidden p-2 text-center text-lg focus:ring-3 focus:ring-gray-400 focus:outline-hidden' +
        invertedClass
      }
      ref={outputRef}
      href={url}
      prefetch={false}
    >
      <div class={'m-auto wrap-anywhere'}>
        <span>{multilineLabel}</span>
        {multilineLabel && label && <br />}
        <span>{label}</span>
        {logTypes.length > 0 && (
          <div class="text-sm text-gray-400 dark:text-zinc-400">
            {logTypeToString(logTypes[0])}
            {logTypes.length > 1 && ` +${logTypes.length - 1}`}
          </div>
        )}
        {Icon !== undefined && <Icon class={'m-auto'} />}
      </div>
    </Link>
  );
});
