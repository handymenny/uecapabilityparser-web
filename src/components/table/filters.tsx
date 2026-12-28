import { component$ } from '@builder.io/qwik';
import type { IUeCapabilityFilter } from '~/@types/uecapabilityparser';
import FilterTable from './filter-table';
import CellActions from './cell-actions';

interface Props {
  filters?: IUeCapabilityFilter[];
  title?: string;
}

export default component$(({ filters, title }: Props) => {
  if (filters === undefined) {
    return <></>;
  }

  return (
    <details open={false}>
      <summary class="mt-10 mb-2 text-xl font-bold">{title}</summary>
      <CellActions>
        {filters.map((filter, index) => (
          <FilterTable key={index} filter={filter} />
        ))}
      </CellActions>
    </details>
  );
});
