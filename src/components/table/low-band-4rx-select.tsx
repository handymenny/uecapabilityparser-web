import { component$, type Signal } from '@builder.io/qwik';
import type { ComponentLte, ComponentNr } from '~/@types/uecapabilityparser';
import { type LowBand4RxMode, matchesLowBand4Rx } from '~/helpers/low-band-4rx';
import SelectInput from '../inputs/select-input';

interface Props {
  mode: Signal<LowBand4RxMode>;
  /** Components of each combo, the filter is offered only if one has 4Rx low bands */
  combos: (ComponentLte | ComponentNr)[][];
}

const options: { label: string; value: LowBand4RxMode }[] = [
  { label: 'Off', value: 'off' },
  { label: 'At least one low band', value: 'any' },
  { label: 'All low bands', value: 'all' },
];

export default component$(({ mode, combos }: Props) => {
  const supported = combos.some((it) => matchesLowBand4Rx(it, 'any'));
  // The mode is kept when the log changes, so it must always be possible to reset
  if (!supported && mode.value === 'off') {
    return <></>;
  }

  return (
    <SelectInput
      class="min-w-full sm:min-w-60"
      label="4Rx filter"
      options={options}
      selectedValue={mode.value}
      onInput$={(value) => {
        mode.value = value as LowBand4RxMode;
      }}
    />
  );
});
