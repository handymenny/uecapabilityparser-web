/** NR bands, FR2 ones excluded. */
export const nrTddBands = new Set([
  34, 38, 39, 40, 41, 46, 47, 48, 50, 51, 53, 54, 77, 78, 79, 90, 96, 101, 102,
  104,
]);
export const sulBands = new Set([80, 81, 82, 83, 84, 86, 89, 95, 97, 98, 99]);

const sdlBands = { lte: [29, 32, 67, 69], nr: [29, 67, 75, 76] };

/** Bands of the specifications, to choose one without a log */
const lteBands = [
  1, 2, 3, 4, 5, 7, 8, 11, 12, 13, 14, 17, 18, 19, 20, 21, 24, 25, 26, 28, 29,
  30, 31, 32, 34, 38, 39, 40, 41, 42, 43, 46, 48, 66, 67, 69, 70, 71, 72, 74,
  85, 87, 88,
];
const nrBands = [
  1, 2, 3, 5, 7, 8, 12, 13, 14, 18, 20, 24, 25, 26, 28, 29, 30, 34, 38, 39, 40,
  41, 46, 47, 48, 50, 51, 53, 54, 65, 66, 67, 70, 71, 74, 75, 76, 77, 78, 79,
  80, 81, 82, 83, 84, 85, 86, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100,
  101, 102, 104, 105, 106, 109, 257, 258, 259, 260, 261, 262, 263,
];

/** All the known bands that can have this direction. */
export function getKnownBands(nr: boolean, direction: 'dl' | 'ul') {
  const others = direction === 'ul' ? sdlBands[nr ? 'nr' : 'lte'] : [];
  return (nr ? nrBands : lteBands).filter(
    (it) =>
      !others.includes(it) && !(nr && direction === 'dl' && sulBands.has(it)),
  );
}

export const isFr2Band = (band: number) => band > 256;

export function isTddBand(band: number, nr: boolean) {
  return nr
    ? nrTddBands.has(band) || isFr2Band(band)
    : band >= 33 && band <= 54;
}

/** SUL bands are neither FDD, SDL nor TDD. */
export function isFddOrSdlBand(band: number, nr: boolean) {
  return !isTddBand(band, nr) && !sulBands.has(band);
}

/** LTE and NR bands with the downlink below 1 GHz. */
const lowBandsDl = new Set([
  5, 6, 8, 12, 13, 14, 17, 18, 19, 20, 26, 27, 28, 29, 31, 44, 67, 68, 71, 72,
  73, 85, 87, 88, 100, 103, 105, 106, 107, 108,
]);

/** NR bands with only the uplink below 1 GHz, SUL included. */
const lowBandsUlOnly = new Set([81, 82, 83, 89, 91, 92, 93, 94, 109]);

export function isLowBand(band: number) {
  return lowBandsDl.has(band);
}

export function isLowBandUl(band: number) {
  return isLowBand(band) || lowBandsUlOnly.has(band);
}
