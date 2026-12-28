import { component$ } from '@builder.io/qwik';
import type { IUeCapabilityFilter } from '~/@types/uecapabilityparser';
import FilterTable from './filter-table';
import CellActions from './cell-actions';
import SectionTitle from './section-title';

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
      <SectionTitle title={title} />
      <CellActions>
        {filters.map((filter, index) => (
          <FilterTable key={index} filter={filter} />
        ))}
      </CellActions>
    </details>
  );
});
