/**
 * The text of a cell, with a line for each block or nested row.
 * The cells of a nested table are separated by tabs.
 */
export function cellText(cell: Element) {
  const copy = cell.cloneNode(true) as Element;
  copy
    .querySelectorAll('[aria-hidden], [popover]')
    .forEach((it) => it.remove());
  copy.querySelectorAll('div, tr, br').forEach((it) => it.after('\n'));
  copy.querySelectorAll('th, td').forEach((it) => it.after('\t'));
  return (copy.textContent ?? '').replace(/\s*\n\s*/g, '\n').trim();
}

/** A spreadsheet would run a text that starts like a formula */
const escapeFormula = (value: string) =>
  /^[=+@-]./.test(value) ? `'${value}` : value;

/** The cells of a row separated by tabs, to paste them in a spreadsheet */
export const rowText = (row: HTMLTableRowElement) =>
  [...row.cells]
    .map((it) => escapeFormula(cellText(it).replace(/\s+/g, ' ')))
    .join('\t');
