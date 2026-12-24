import { component$ } from '@builder.io/qwik';
import type { ComboNrDc } from '~/@types/uecapabilityparser';

import {
  componentsDlToStr,
  componentsUlToStr,
  componentsMimoDlToStr,
  componentsMimoUlToStr,
  componentsModDlToStr,
  componentsModUlToStr,
  componentsBwDlToStr,
  componentsBwUlToStr,
  componentsScsDlToStr,
  componentsScsUlToStr,
  bcsToStr,
} from '~/helpers/combos';
import ComboTable from '~/components/table/combo-table';
import type { TableHeader } from '~/helpers/table-sort';
interface Props {
  combos?: ComboNrDc[];
  title?: string;
}

export default component$((props: Props) => {
  const { combos, title } = props;

  if (combos === undefined || combos.length == 0) {
    return <></>;
  }

  const headers: TableHeader[] = [
    { title: 'FR1 DL' },
    { title: 'FR1 MIMO DL', sort: 'total' },
    { title: 'FR1 MOD DL (QAM)', sort: 'max' },
    { title: 'FR1 SCS DL (kHz)' },
    { title: 'FR1 BW DL (MHz)', sort: 'total' },
    { title: 'FR2 DL' },
    { title: 'FR2 MIMO DL', sort: 'total' },
    { title: 'FR2 MOD DL (QAM)', sort: 'max' },
    { title: 'FR2 SCS DL (kHz)' },
    { title: 'FR2 BW DL (MHz)', sort: 'total' },
    { title: 'FR1 UL' },
    { title: 'FR1 MIMO UL', sort: 'total' },
    { title: 'FR1 MOD UL (QAM)', sort: 'max' },
    { title: 'FR1 SCS UL (kHz)' },
    { title: 'FR1 BW UL (MHz)', sort: 'total' },
    { title: 'FR2 UL' },
    { title: 'FR2 MIMO UL', sort: 'total' },
    { title: 'FR2 MOD UL (QAM)', sort: 'max' },
    { title: 'FR2 SCS UL (kHz)' },
    { title: 'FR2 BW UL (MHz)', sort: 'total' },
    { title: 'BCS' },
  ];

  const data: string[][] = [];
  for (let i = 0; i < headers.length; i++) {
    data.push([]);
  }

  combos.forEach(({ componentsFr1, componentsFr2, bcs }) => {
    let i = 0;
    const fr1Fr2 = [componentsFr1, componentsFr2];
    fr1Fr2.forEach((components) => {
      data[i++].push(componentsDlToStr(components, true));
      data[i++].push(componentsMimoDlToStr(components, true));
      data[i++].push(componentsModDlToStr(components, true));
      data[i++].push(componentsScsDlToStr(components));
      data[i++].push(componentsBwDlToStr(components));
    });

    fr1Fr2.forEach((components) => {
      data[i++].push(componentsUlToStr(components, true));
      data[i++].push(componentsMimoUlToStr(components, true));
      data[i++].push(componentsModUlToStr(components, true));
      data[i++].push(componentsScsUlToStr(components));
      data[i++].push(componentsBwUlToStr(components));
    });
    data[i++].push(bcsToStr(bcs));
  });

  return (
    <ComboTable
      title={title}
      hideEmpty={true}
      headers={headers}
      data={data}
      pagination={combos && combos.length > 25}
      comboType="nrdc"
      components={combos.map((it) => ({
        lte: [],
        nr: [...it.componentsFr1, ...it.componentsFr2],
        bcs: { BCS: it.bcs },
      }))}
    />
  );
});
