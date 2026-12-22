import type {
  IndexLine,
  LibraryIndex,
  MultiIndexLine,
} from '~/@types/uecapabilityparser';

export type LibraryItem = IndexLine | MultiIndexLine;

/** Items to show, newest first. Items that are part of a multi item are hidden. */
export function getLibraryItems(library: LibraryIndex): LibraryItem[] {
  const itemsById = new Map(library.items.map((item) => [item.id, item]));
  const multiItemsToShow: LibraryItem[] = [];
  const hiddenIds = new Set<string>();

  library.multiItems?.forEach((multiItem) => {
    const items = multiItem.indexLineIds.flatMap(
      (id) => itemsById.get(id) ?? [],
    );
    if (items.length == 0) return;

    items.forEach(({ id }) => hiddenIds.add(id));
    multiItemsToShow.push(multiItem);
  });

  const itemsToShow = library.items.filter(({ id }) => !hiddenIds.has(id));

  return [...itemsToShow, ...multiItemsToShow].sort(
    (a, b) => b.timestamp - a.timestamp,
  );
}
