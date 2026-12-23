import type { ComponentLte, ComponentNr } from '~/@types/uecapabilityparser';
import { type LowBand4RxMode, matchesLowBand4Rx } from './low-band-4rx';

export type ComboType = 'endc' | 'nrca';

/** The components of a row of a combo table. */
export interface ComboComponents {
  lte: ComponentLte[];
  nr: ComponentNr[];
}

export interface ComboCriteria {
  lowBand4Rx: LowBand4RxMode;
}

export function isFiltering(criteria: ComboCriteria) {
  return criteria.lowBand4Rx !== 'off';
}

export function matchesCriteria(
  { lte, nr }: ComboComponents,
  criteria: ComboCriteria,
) {
  return matchesLowBand4Rx([...lte, ...nr], criteria.lowBand4Rx);
}
