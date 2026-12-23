import type { ComponentLte, ComponentNr } from '~/@types/uecapabilityparser';
import { type BandwidthCriterion, matchesBandwidth } from './bandwidth-filter';
import { type SearchComponent, matchesComboSearch } from './combo-search';
import { type LowBand4RxMode, matchesLowBand4Rx } from './low-band-4rx';

export type ComboType = 'lteca' | 'endc' | 'nrca' | 'nrdc';

/** The components of a row of a combo table. */
export interface ComboComponents {
  lte: ComponentLte[];
  nr: ComponentNr[];
}

export interface ComboCriteria {
  lowBand4Rx: LowBand4RxMode;
  bandwidths: BandwidthCriterion[];
  search: SearchComponent[];
}

export function isFiltering(criteria: ComboCriteria) {
  return (
    criteria.lowBand4Rx !== 'off' ||
    criteria.bandwidths.length > 0 ||
    criteria.search.length > 0
  );
}

export function matchesCriteria(
  { lte, nr }: ComboComponents,
  criteria: ComboCriteria,
) {
  return (
    matchesLowBand4Rx([...lte, ...nr], criteria.lowBand4Rx) &&
    matchesBandwidth(nr, criteria.bandwidths) &&
    matchesComboSearch(criteria.search, lte, nr)
  );
}
