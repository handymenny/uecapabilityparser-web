import { component$, type Signal } from '@builder.io/qwik';
import type { ComboComponents, ComboType } from '~/helpers/combo-filters';
import type { BandwidthCriterion } from '~/helpers/bandwidth-filter';
import type { SearchComponent } from '~/helpers/combo-search';
import type { LowBand4RxMode } from '~/helpers/low-band-4rx';
import BandwidthFilterInput from './bandwidth-filter-input';
import ComboSearchInput from './combo-search-input';
import LowBand4RxSelect from './low-band-4rx-select';

interface Props {
  type: ComboType;
  combos: ComboComponents[];
  lowBand4Rx: Signal<LowBand4RxMode>;
  bandwidths: Signal<BandwidthCriterion[]>;
  search: Signal<SearchComponent[]>;
}

/** The filters of a combo table, other than the column ones. */
export default component$((props: Props) => {
  const { type, combos, lowBand4Rx, bandwidths, search } = props;

  return (
    <>
      <ComboSearchInput type={type} search={search} />
      <BandwidthFilterInput
        criteria={bandwidths}
        combos={combos.map((it) => it.nr)}
      />
      {(type === 'endc' || type === 'nrca') && (
        <LowBand4RxSelect
          mode={lowBand4Rx}
          combos={combos.map((it) => [...it.lte, ...it.nr])}
        />
      )}
    </>
  );
});
