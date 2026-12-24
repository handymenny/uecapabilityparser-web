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
