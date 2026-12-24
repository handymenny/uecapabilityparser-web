import type { ComponentLte, ComponentNr } from '~/@types/uecapabilityparser';
import { perCarrier } from './combos';

type Component = ComponentLte | ComponentNr;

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

export function has4RxLowBand(components: Component[]): boolean {
  return components.some(
    (it) =>
      isLowBand(it.band) && Math.max(...perCarrier<number>(it.mimoDl)) >= 4,
  );
}
