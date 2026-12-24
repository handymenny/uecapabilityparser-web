import type { ComponentLte, ComponentNr } from '~/@types/uecapabilityparser';
import { perCarrier } from './combos';

type Component = ComponentLte | ComponentNr;

/**
 * - off: every combo
 * - any: combos with at least one low band with 4Rx
 * - all: combos with low bands, all of them with 4Rx
 */
export type LowBand4RxMode = 'off' | 'any' | 'all';

/** LTE and NR bands with the downlink below 1 GHz. */
const lowBandsDl = new Set([
  5, 6, 8, 12, 13, 14, 17, 18, 19, 20, 26, 27, 28, 29, 31, 44, 67, 68, 71, 72,
  73, 85, 87, 88, 100, 103, 105, 106, 107, 108,
]);

export function isLowBand(band: number) {
  return lowBandsDl.has(band);
}

export function has4RxLowBand(components: Component[]): boolean {
  return components.some(
    (it) =>
      isLowBand(it.band) && Math.max(...perCarrier<number>(it.mimoDl)) >= 4,
  );
}

export function matchesLowBand4Rx(
  components: Component[],
  mode: LowBand4RxMode,
): boolean {
  if (mode === 'off') {
    return true;
  }

  const layers = components
    .filter((it) => isLowBand(it.band))
    .map((it) => perCarrier<number>(it.mimoDl));

  if (mode === 'any') {
    return layers.some((it) => Math.max(...it) >= 4);
  }
  return (
    layers.length > 0 &&
    layers.every((it) => it.length > 0 && Math.min(...it) >= 4)
  );
}
