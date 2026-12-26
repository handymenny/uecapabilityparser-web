import type {
  IndexLine,
  LibraryIndex,
  LogType,
  MultiIndexLine,
} from '~/@types/uecapabilityparser';
import { hideRejectedDescriptions } from './description';

export type LibraryItem = (IndexLine | MultiIndexLine) & {
  logTypes: LogType[];
};

/** Items to show, newest first. Items that are part of a multi item are hidden. */
export async function getLibraryItems(
  library: LibraryIndex,
): Promise<LibraryItem[]> {
  const itemsById = new Map(library.items.map((item) => [item.id, item]));
  const multiItemsToShow: LibraryItem[] = [];
  const hiddenIds = new Set<string>();

  library.multiItems?.forEach((multiItem) => {
    const items = multiItem.indexLineIds.flatMap(
      (id) => itemsById.get(id) ?? [],
    );
    if (items.length == 0) return;

    items.forEach(({ id }) => hiddenIds.add(id));
    multiItemsToShow.push({ ...multiItem, logTypes: getLogTypes(items) });
  });

  const itemsToShow = library.items
    .filter(({ id }) => !hiddenIds.has(id))
    .map((item) => ({ ...item, logTypes: getLogTypes([item]) }));

  const result = [...itemsToShow, ...multiItemsToShow];
  // Before the search, or they would be found by their words. Not the hidden
  // items: they are most of the library.
  await hideRejectedDescriptions(result);
  return result.sort((a, b) => b.timestamp - a.timestamp);
}

/** Distinct log types, empty if the server doesn't return them */
function getLogTypes(items: IndexLine[]): LogType[] {
  return [...new Set(items.flatMap(({ logType }) => logType || []))];
}
