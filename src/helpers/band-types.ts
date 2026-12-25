/** NR bands, FR2 ones excluded. */
export const nrTddBands = new Set([
  34, 38, 39, 40, 41, 46, 47, 48, 50, 51, 53, 54, 77, 78, 79, 90, 96, 101, 102,
  104,
]);
export const sulBands = new Set([80, 81, 82, 83, 84, 86, 89, 95, 97, 98, 99]);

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
