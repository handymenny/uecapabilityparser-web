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

/** Build the index in the background, one piece at a time */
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
    pieces.push(
      createFuzzySearch(data.slice(start, start + pieceSize), {
        getText: (item) => getText(item, keys),
      }),
    );
    await sleep(0);
  }
};

/** Search in the items indexed so far */
export const searchFuzzyLibrary = (id: string, value: string) => {
  // Same order as a single index: by score, then by position
  return (libraryFuzzer[id] ?? [])
    .flatMap((search) => search(value))
    .sort((a, b) => a.score - b.score)
    .map((it) => it.item);
};
