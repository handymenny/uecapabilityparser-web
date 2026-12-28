import { type QRL, component$, useSignal } from '@builder.io/qwik';
import { CheckIcon, CopyIcon } from 'qwik-feather-icons';
import { sectionToCsv } from '~/helpers/table-text';
import { useCopy } from '~/helpers/use-copy';

interface Props {
  title?: string;
  /** Number of rows, to say how many are copied */
  rows?: number;
  isFiltered?: boolean;
  /** Default is what is in the page. Only when needed, it can be long */
  getText$?: QRL<() => string>;
}

/** The summary of a section, with a button that copies its tables */
export default component$(({ title, rows, isFiltered, getText$ }: Props) => {
  const summary = useSignal<HTMLElement>();
  const { copied, copy } = useCopy();

  const rowsText = rows === 1 ? '1 row' : `${rows} rows`;
  const label = isFiltered ? `Copy ${rowsText}` : 'Copy table';

  return (
    <summary ref={summary} class="mt-10 mb-2 text-xl font-bold">
      {title}
      {/* A button doesn't open or close the section around it */}
      <span class="ml-1 inline-flex items-center gap-1 align-middle text-sm font-normal [details:not([open])>summary>&]:hidden">
        <button
          type="button"
          title={label}
          aria-label={`${label}: ${title}`}
          class="-my-2 p-2 text-gray-600 hover:text-black focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:outline-hidden dark:text-zinc-400 dark:hover:text-white"
          onClick$={async () =>
            copy(
              getText$
                ? await getText$()
                : sectionToCsv(summary.value!.parentElement!),
            )
          }
        >
          {copied.value ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
        </button>
        <span role="status">
          {copied.value &&
            (rows === undefined ? 'Copied' : `${rowsText} copied`)}
        </span>
      </span>
    </summary>
  );
});
