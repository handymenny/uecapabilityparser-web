import type { ComponentNr } from '~/@types/uecapabilityparser';
import { bwClassCCs, meetsMinimums, perCarrier } from './combos';

export interface BandwidthCriterion {
  band: number;
  minBw: number;
}

/**
 * Parse a list of band:bandwidth pairs, like "n78:100, 28:30". Return undefined
 * if it's invalid.
 */
export function parseBandwidthFilter(
  input: string,
): BandwidthCriterion[] | undefined {
  const pairs = input
    .split(',')
    .map((it) => it.trim())
    .filter((it) => it.length > 0);

  const result: BandwidthCriterion[] = [];
  for (const pair of pairs) {
    const match = /^n?(\d+)\s*:\s*(\d+)$/i.exec(pair);
    if (match === null) {
      return undefined;
    }
    result.push({ band: parseInt(match[1]), minBw: parseInt(match[2]) });
  }
  return result;
}

/** Return the max downlink bandwidth of each carrier of the component. */
function carriersBwDl({ band, bwClassDl, maxBwDl }: ComponentNr): number[] {
  return bwClassDl === undefined
    ? []
    : perCarrier<number>(maxBwDl, bwClassCCs(band, bwClassDl, true));
}

export function hasBandwidth(component: ComponentNr): boolean {
  return carriersBwDl(component).length > 0;
}

/**
 * Check that each criterion is satisfied by a different carrier, so that
 * "78:100, 78:100" matches only combos with two n78 carriers of 100 MHz.
 */
export function matchesBandwidth(
  components: ComponentNr[],
  criteria: BandwidthCriterion[],
): boolean {
  const bands = new Set(criteria.map((it) => it.band));

  return [...bands].every((band) => {
    const required = criteria
      .filter((it) => it.band === band)
      .map((it) => it.minBw);
    const available = components
      .filter((it) => it.band === band)
      .flatMap(carriersBwDl);

    return meetsMinimums(available, required);
  });
}
