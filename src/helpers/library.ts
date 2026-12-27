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
  const { items } = library;
  const indexes = new Map<string, number>();
  items.forEach(({ id }, index) => indexes.set(id, index));
  const multiItemsToShow: LibraryItem[] = [];
  // Same positions as items, true if the item is part of a multi item
  const isHidden = new Array<boolean>(items.length);

  for (const multiItem of library.multiItems ?? []) {
    const logTypes: LogType[] = [];
    let isEmpty = true;
    for (const id of multiItem.indexLineIds) {
      const index = indexes.get(id);
      if (index === undefined) continue;
      isEmpty = false;
      isHidden[index] = true;
      // The server doesn't always return it
      const { logType } = items[index];
      if (logType && !logTypes.includes(logType)) logTypes.push(logType);
    }
    if (!isEmpty) multiItemsToShow.push({ ...multiItem, logTypes });
  }

  const itemsToShow = items
    .filter((_, index) => !isHidden[index])
    .map((item) => ({ ...item, logTypes: item.logType ? [item.logType] : [] }));

  const result = [...itemsToShow, ...multiItemsToShow];
  // Before the search, or they would be found by their words. Not the hidden
  // items: they are most of the library.
  await hideRejectedDescriptions(result);
  return result.sort((a, b) => b.timestamp - a.timestamp);
}
