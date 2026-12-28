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

/** CSV with tab as separator */
function toCsv(rows: string[][]) {
  const quote = (value: string) =>
    /[\t"\r\n]/.test(value)
  ? `"${value.replace(/"/g, '""')}"`
  : value;
  
  return rows
    .map((row) => row.map(escapeFormula).map(quote).join('\t'))
    .join('\n');
}

/** The visible columns and the given rows of a table. The cells have HTML */
export function columnsToCsv(
  headers: string[],
  columns: string[][],
  rows: number[],
) {
  const toText = (html = '') => html.replace(/<[^>]*>/g, '').trim();
  const visible = headers
    .map((title, index) => ({ title, cells: columns[index] }))
    .filter(({ cells }) => cells.some(Boolean));
  return toCsv([
    visible.map((it) => it.title),
    ...rows.map((row) => visible.map(({ cells }) => toText(cells[row]))),
  ]);
}

/** The titles and the tables of a section, as they are in the page */
export function sectionToCsv(section: Element) {
  // The first one is the title of the section itself
  const [, ...parts] = section.querySelectorAll(
    'summary, table, details > span',
  );
  return parts
    .filter((it) => !it.parentElement!.closest('table'))
    .map((it) =>
      it instanceof HTMLTableElement
        ? toCsv([...it.rows].map((row) => [...row.cells].map(cellText)))
        : toCsv([[cellText(it)]]),
    )
    .join('\n');
}
