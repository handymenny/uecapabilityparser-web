import { component$ } from '@builder.io/qwik';
import type { ComboLte } from '~/@types/uecapabilityparser';

import {
  componentsDlToStr,
  componentsUlToStr,
  componentsMimoDlToStr,
  componentsMimoUlToStr,
  componentsModDlToStr,
  componentsModUlToStr,
  bcsToStr,
} from '~/helpers/combos';
import ComboTable from '~/components/table/combo-table';
import type { TableHeader } from '~/helpers/table-sort';
interface Props {
  combos?: ComboLte[];
  title?: string;
  noSpoiler?: boolean;
  noPagination?: boolean;
  noSearch?: boolean;
}

export default component$((props: Props) => {
  const { combos, title, noSpoiler, noPagination, noSearch } = props;

  if (combos === undefined || combos.length == 0) {
    return <></>;
  }

  const headers: TableHeader[] = [
    { title: 'LTE DL' },
    { title: 'MIMO DL', sort: 'total' },
    { title: 'Mod DL (QAM)', sort: 'max' },
    { title: 'LTE UL' },
    { title: 'MIMO UL', sort: 'total' },
    { title: 'Mod UL (QAM)', sort: 'max' },
    { title: 'BCS' },
  ];

  const data: string[][] = [];
  for (let i = 0; i < headers.length; i++) {
    data.push([]);
  }

  combos.forEach(({ components, bcs }) => {
    let i = 0;
    data[i++].push(componentsDlToStr(components));
    data[i++].push(componentsMimoDlToStr(components));
    data[i++].push(componentsModDlToStr(components));
    data[i++].push(componentsUlToStr(components));
    data[i++].push(componentsMimoUlToStr(components));
    data[i++].push(componentsModUlToStr(components));
    data[i++].push(bcsToStr(bcs));
  });

  return (
    <ComboTable
      title={title}
      hideEmpty={true}
      headers={headers}
      data={data}
      noSpoiler={noSpoiler}
      pagination={!noPagination && combos && combos.length > 25}
      noSearch={noSearch}
      comboType="lteca"
      components={combos.map((it) => ({
        lte: it.components,
        nr: [],
        bcs: { BCS: it.bcs },
      }))}
    />
  );
});
