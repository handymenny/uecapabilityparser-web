import { component$ } from '@builder.io/qwik';
import type { ComboNr } from '~/@types/uecapabilityparser';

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
  ulTxSwitchToStr,
} from '~/helpers/combos';
import ComboTable from '~/components/table/combo-table';
import type { TableHeader } from '~/helpers/table-sort';
interface Props {
  combos?: ComboNr[];
  title?: string;
}

export default component$((props: Props) => {
  const { combos, title } = props;

  if (combos === undefined || combos.length == 0) {
    return <></>;
  }

  const headers: TableHeader[] = [
    { title: 'NR DL' },
    { title: 'MIMO DL', sort: 'total' },
    { title: 'MOD DL (QAM)', sort: 'max' },
    { title: 'SCS DL (kHz)' },
    { title: 'BW DL (MHz)', sort: 'total' },
    { title: 'NR UL' },
    { title: 'MIMO UL', sort: 'total' },
    { title: 'MOD UL (QAM)', sort: 'max' },
    { title: 'SCS UL (kHz)' },
    { title: 'BW UL (MHz)', sort: 'total' },
    { title: 'UL TX Switch' },
    { title: 'BCS' },
  ];

  // check if any has ulTxSwitch not null/empty
  const supportUplinkTxSwitch = combos.some(
    ({ ulTxSwitchConfigs }) => (ulTxSwitchConfigs?.length ?? 0) > 0,
  );

  const data: string[][] = [];
  for (let i = 0; i < headers.length; i++) {
    data.push([]);
  }

  combos.forEach(({ components, bcs, ulTxSwitchConfigs }) => {
    let i = 0;
    data[i++].push(componentsDlToStr(components, true));
    data[i++].push(componentsMimoDlToStr(components, true));
    data[i++].push(componentsModDlToStr(components, true));
    data[i++].push(componentsScsDlToStr(components));
    data[i++].push(componentsBwDlToStr(components));
    data[i++].push(componentsUlToStr(components, true));
    data[i++].push(componentsMimoUlToStr(components, true));
    data[i++].push(componentsModUlToStr(components, true));
    data[i++].push(componentsScsUlToStr(components));
    data[i++].push(componentsBwUlToStr(components));
    data[i++].push(
      ulTxSwitchToStr(components, ulTxSwitchConfigs, supportUplinkTxSwitch),
    );
    data[i++].push(bcsToStr(bcs));
  });

  return (
    <ComboTable
      title={title}
      hideEmpty={true}
      headers={headers}
      data={data}
      pagination={combos && combos.length > 25}
      comboType="nrca"
      components={combos.map((it) => ({
        lte: [],
        nr: it.components,
        bcs: { BCS: it.bcs },
        ulTxSwitchConfigs: it.ulTxSwitchConfigs,
      }))}
    />
  );
});
