import { component$, type Signal } from '@builder.io/qwik';
import type { ComboComponents, ComboType } from '~/helpers/combo-filters';
import type { LowBand4RxMode } from '~/helpers/low-band-4rx';
import LowBand4RxSelect from './low-band-4rx-select';

interface Props {
  type: ComboType;
  combos: ComboComponents[];
  lowBand4Rx: Signal<LowBand4RxMode>;
}

/** The filters of a combo table, other than the column ones. */
export default component$((props: Props) => {
  const { type, combos, lowBand4Rx } = props;

  return (
    <>
      {(type === 'endc' || type === 'nrca') && (
        <LowBand4RxSelect
          mode={lowBand4Rx}
          combos={combos.map((it) => [...it.lte, ...it.nr])}
        />
      )}
    </>
  );
});
