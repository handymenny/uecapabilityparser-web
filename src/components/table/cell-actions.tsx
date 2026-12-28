import {
  type QRL,
  $,
  Slot,
  component$,
  sync$,
  useSignal,
} from '@builder.io/qwik';
import { ExternalLinkIcon } from 'qwik-feather-icons';
import type { ComboComponents } from '~/helpers/combo-filters';
import { Endpoints } from '~/helpers/endpoints';
import { throughputCards, throughputLink } from '~/helpers/throughput-link';
import { cellText, rowText } from '~/helpers/table-text';
import { useCopy } from '~/helpers/use-copy';

const isEnabled = import.meta.env.PUBLIC_ROW_ACTIONS === 'true';

// Not the header of a nested table, which is also inside a tbody
const cells = 'tbody > tr > td, tbody > tr > th';

/** Cell of an event, undefined in a control or in a nested table with its own popup */
function getCell(event: Event, root: Element) {
  const target = event.target as Element;
  if (target.closest('[data-cell-actions]') !== root) return undefined;
  if (target.closest('a, button, input, summary, [popover]')) return undefined;
  const cell = target.closest<HTMLTableCellElement>(cells);
  // From the header of a nested table it's a cell of the table around it
  return cell && root.contains(cell) ? cell : undefined;
}

/** The rows that can be selected, without the ones in a closed group */
const getRows = (root: Element) =>
  [...root.querySelectorAll<HTMLTableRowElement>('tbody > tr')].filter(
    (it) => it.closest('[data-cell-actions]') === root && it.checkVisibility(),
  );

const actionClass =
  'min-w-20 grow p-2 sm:min-w-24 sm:px-3 text-center hover:bg-zinc-700 focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:outline-hidden focus-visible:ring-inset dark:hover:bg-slate-700';

interface Props {
  /** Components of each row, only for the tables of combos */
  combos?: ComboComponents[];
  /** Filter the table by the components of the combo, if it has the filters */
  onFilter$?: QRL<(combo: ComboComponents) => void>;
}

/** Popup with the actions of the selected row, for the tables in the slot */
export default component$((props: Props) => {
  const root = useSignal<HTMLDivElement>();
  const popup = useSignal<HTMLDivElement>();
  const selected = useSignal<HTMLTableCellElement>();
  /** Undefined if the table has no combos */
  const combo = useSignal<ComboComponents>();
  /** Null if the selected combo can't have a link */
  const throughput = useSignal<ReturnType<typeof throughputCards> | null>();
  const { copied, copy } = useCopy();

  const open = $((cell: HTMLTableCellElement) => {
    const newCombo = props.combos?.[Number(cell.closest('tr')!.dataset.row)];
    throughput.value =
      newCombo && Endpoints.THROUGHPUT
        ? (throughputCards(newCombo) ?? null)
        : undefined;
    selected.value?.removeAttribute('data-selected');
    cell.setAttribute('data-selected', '');
    selected.value = cell;
    combo.value = newCombo;
    copied.value = undefined;
    popup.value?.showPopover();
  });

  if (!isEnabled) return <Slot />;

  return (
    <div
      ref={root}
      data-cell-actions
      role="group"
      tabIndex={0}
      aria-label="Table, press Enter to move in it with the arrows, and again to select a row"
      class="focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:outline-hidden [&_[data-selected]]:[anchor-name:--selected-cell] [&_tbody>tr>*]:cursor-pointer [&_tr:has(>[data-selected])]:bg-gray-200 [&_tr:has(>[data-selected])]:outline-2 [&_tr:has(>[data-selected])]:-outline-offset-2 [&_tr:has(>[data-selected])]:outline-zinc-800 dark:[&_tr:has(>[data-selected])]:bg-slate-800 dark:[&_tr:has(>[data-selected])]:outline-slate-600"
      onClick$={(event: MouseEvent) => {
        const cell = getCell(event, root.value!);
        // Dragging selects the text, not the cell
        if (cell && !window.getSelection()?.toString()) open(cell);
      }}
      onKeyDown$={[
        sync$((event: KeyboardEvent, element: Element) => {
          const target = event.target as Element;
          const isTable = target === element || target.matches('td, th');
          // The arrows still scroll the page until a cell has the focus
          const keys = target === element ? /^Enter$/ : /^(Arrow.*|Enter| )$/;
          if (isTable && keys.test(event.key)) {
            event.preventDefault();
          }
        }),
        $(async (event: KeyboardEvent) => {
          const element = root.value!;
          const focus = (cell?: HTMLElement | null) => {
            if (!cell) return;
            cell.tabIndex = -1;
            cell.focus();
          };
          if (event.target === element) {
            if (event.key === 'Enter') {
              focus(getRows(element)[0]?.cells[0]);
            }
            return;
          }
          const cell = getCell(event, element);
          if (!cell || cell !== event.target) return;
          if (event.key === 'Enter' || event.key === ' ') {
            await open(cell);
            popup.value?.querySelector('button')?.focus();
            return;
          }
          // A section can have more tables, and some can be closed
          const row = cell.parentElement as HTMLTableRowElement;
          const rows = getRows(element);
          const index = rows.indexOf(row);
          const column = cell.cellIndex;
          const targets: Record<string, HTMLElement | undefined> = {
            ArrowLeft: row.cells[column - 1],
            ArrowRight: row.cells[column + 1],
            ArrowUp: rows[index - 1]?.cells[column],
            ArrowDown: rows[index + 1]?.cells[column],
          };
          focus(targets[event.key]);
        }),
      ]}
    >
      <Slot />
      <div
        ref={popup}
        popover="auto"
        role="group"
        aria-label="Actions of the selected row"
        class="inset-auto m-0 mr-5 bg-zinc-800 text-sm font-medium whitespace-nowrap text-white [position-anchor:--selected-cell] [position-area:bottom_span-right] [position-try-fallbacks:flip-block] dark:bg-slate-600"
        // With the keyboard the table can change while it's open
        document:onFocusIn$={({ target }) => {
          const isInside =
            target === root.value ||
            target === selected.value ||
            popup.value?.contains(target as Node);
          if (!isInside) popup.value?.hidePopover();
        }}
        onToggle$={() => {
          // It can already be open again, on another cell
          if (popup.value?.matches(':popover-open')) return;
          selected.value?.removeAttribute('data-selected');
        }}
      >
        <div class="flex divide-x divide-zinc-600 dark:divide-slate-500">
          {!props.combos && (
            <button
              type="button"
              class={actionClass}
              onClick$={() => {
                if (selected.value) copy(cellText(selected.value), 'cell');
              }}
            >
              {copied.value === 'cell' ? 'Copied' : 'Copy cell'}
            </button>
          )}
          <button
            type="button"
            class={actionClass}
            onClick$={() => {
              const row = selected.value?.closest('tr');
              if (row) copy(rowText(row), 'row');
            }}
          >
            {copied.value === 'row' ? 'Copied' : 'Copy row'}
          </button>
          {combo.value && props.onFilter$ && (
            <button
              type="button"
              class={actionClass}
              onClick$={() => {
                props.onFilter$?.(combo.value!);
                popup.value?.hidePopover();
              }}
            >
              Use as filter
            </button>
          )}
          {throughput.value && (
            <button
              type="button"
              class={actionClass}
              onClick$={async () => {
                const { cards } = throughput.value!;
                const link = await throughputLink(Endpoints.THROUGHPUT, cards);
                window.open(link, '_blank', 'noreferrer');
              }}
              title={
                throughput.value.modulationKnown
                  ? undefined
                  : 'Modulation unknown, the calculator uses its default'
              }
            >
              Throughput
              <ExternalLinkIcon size={14} class="ml-1 inline align-[-2px]" />
            </button>
          )}
          {throughput.value === null && (
            <span class="p-2 text-zinc-400 sm:px-3 dark:text-slate-300">
              No throughput
            </span>
          )}
        </div>
        <span role="status" class="sr-only">
          {copied.value && 'Copied'}
        </span>
      </div>
    </div>
  );
});
