import { component$, useSignal, type Signal } from '@builder.io/qwik';
import type { ComboType } from '~/helpers/combo-filters';
import {
  ComboSearchError,
  type SearchComponent,
  parseComboSearch,
} from '~/helpers/combo-search';
import FilterInput from './filter-input';

interface Props {
  type: ComboType;
  search: Signal<SearchComponent[]>;
}

const examples: Record<ComboType, string> = {
  lteca: '1A4+3C44A',
  endc: '3A4+n78A4:100|A2',
  nrca: 'n28A+n78C44:100_60',
  nrdc: 'n78A4+n258R22',
};

const help =
  'Components in any order. Band and class, then optional MIMO layers and ' +
  ':bandwidth of each carrier. Add the uplink class after them, or after |. ' +
  'Layers and bandwidths are the minimum';

/** Return the components, or the error message if the text is invalid. */
function parse(value: string, type: ComboType): SearchComponent[] | string {
  try {
    return parseComboSearch(value, type);
  } catch (err) {
    if (err instanceof ComboSearchError) {
      return err.message;
    }
    throw err;
  }
}

export default component$(({ type, search }: Props) => {
  const error = useSignal<string | undefined>();

  return (
    <FilterInput
      class="sm:min-w-72"
      label="Contains components"
      placeholder={`e.g. ${examples[type]}`}
      help={help}
      error={error.value}
      onInput$={(value) => {
        // Keep the previous search while the text is incomplete
        const parsed = parse(value, type);
        if (typeof parsed !== 'string') {
          search.value = parsed;
          error.value = undefined;
        }
      }}
      onChange$={(value) => {
        const parsed = parse(value, type);
        if (typeof parsed === 'string') {
          error.value = parsed;
        }
      }}
    />
  );
});
