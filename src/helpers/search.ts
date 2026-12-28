import type { FuzzySearcher } from '@nozbe/microfuzz';
import createFuzzySearch from '@nozbe/microfuzz';
import { logTypeToString } from './metadata';
import { sleep } from './sleep';

// The pieces indexed so far
const libraryFuzzer: Record<string, FuzzySearcher<any>[]> = {};

const getText = (item: any, keys: string[]) =>
  keys.map((key) => {
    switch (key) {
      case 'timestamp':
        return new Date(item.timestamp).toLocaleString().replace(', ', ' ');
      case 'logTypes':
        return item.logTypes.map(logTypeToString).join(' ');
      default:
        return item[key];
    }
  });

/**
 * Build the index in the background, one piece at a time. The keys are in order
 * of priority: the good matches of a key come before the ones of the next keys.
 */
export const initializeFuzzySearcher = async (
  id: string,
  keys: string[],
  data: any[],
) => {
  // Small, so the page doesn't freeze while a piece is indexed. Phones and
  // tablets are slower.
  const isMobile = matchMedia('(pointer: coarse)').matches;
  const pieceSize = isMobile ? 500 : 2000;
  const pieces: FuzzySearcher<any>[] = [];
  libraryFuzzer[id] = pieces;
  for (let start = 0; start < data.length; start += pieceSize) {
    // Stop if the data is replaced
    if (libraryFuzzer[id] !== pieces) return;
    const piece = data.slice(start, start + pieceSize);
    const searches = keys.map((key) =>
      createFuzzySearch(piece, {
        getText: (item) => getText(item, [key]),
      }),
    );
    pieces.push((value) =>
      searches.flatMap((search, priority) =>
        // A lower score is better: up to 2 the text is there, then it's similar
        search(value).map((it) => ({ ...it, score: it.score + 2 * priority })),
      ),
    );
    await sleep(0);
  }
};

/** Search in the items indexed so far */
export const searchFuzzyLibrary = (id: string, value: string) => {
  // Same order as a single index: by score, then by position
  const items = (libraryFuzzer[id] ?? [])
    .flatMap((search) => search(value))
    .sort((a, b) => a.score - b.score)
    .map((it) => it.item);
  // An item can be found by more searches of a piece
  return [...new Set(items)];
};
