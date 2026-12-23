import { component$, useSignal, type Signal } from '@builder.io/qwik';
import type { ComponentNr } from '~/@types/uecapabilityparser';
import {
  type BandwidthCriterion,
  hasBandwidth,
  parseBandwidthFilter,
} from '~/helpers/bandwidth-filter';
import FilterInput from './filter-input';

interface Props {
  criteria: Signal<BandwidthCriterion[]>;
  /** NR components of each combo, the filter is offered only if one has a bandwidth */
  combos: ComponentNr[][];
}

export default component$(({ criteria, combos }: Props) => {
  const error = useSignal<string | undefined>();
  const supported = combos.some((it) => it.some(hasBandwidth));
  // The filter is kept when the log changes, so it must always be possible to reset
  if (!supported && criteria.value.length === 0) {
    return <></>;
  }

  return (
    <FilterInput
      class="sm:min-w-56"
      label="Min NR DL bandwidth"
      placeholder="e.g. n78:100, n28:30"
      help="Minimum DL bandwidth by NR band, in MHz. Repeat a band to require more carriers"
      error={error.value}
      onInput$={(value) => {
        // Keep the previous filter while the text is incomplete
        const parsed = parseBandwidthFilter(value);
        if (parsed !== undefined) {
          criteria.value = parsed;
          error.value = undefined;
        }
      }}
      onChange$={(value) => {
        if (parseBandwidthFilter(value) === undefined) {
          error.value = 'Use band:bandwidth, e.g. n78:100, n28:30';
        }
      }}
    />
  );
});
