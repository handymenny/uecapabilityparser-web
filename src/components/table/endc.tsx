import { component$ } from '@builder.io/qwik';
import type { ComboEnDc } from '~/@types/uecapabilityparser';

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
  combos?: ComboEnDc[];
  title?: string;
}

export default component$((props: Props) => {
  const { combos, title } = props;

  if (combos === undefined || combos.length == 0) {
    return <></>;
  }

  const headers: TableHeader[] = [
    { title: 'LTE DL' },
    { title: 'LTE MIMO DL', sort: 'total' },
    { title: 'LTE MOD DL (QAM)', sort: 'max' },
    { title: 'NR DL' },
    { title: 'NR MIMO DL', sort: 'total' },
    { title: 'NR MOD DL (QAM)', sort: 'max' },
    { title: 'NR SCS DL (kHz)' },
    { title: 'NR BW DL (MHz)', sort: 'total' },
    { title: 'LTE UL' },
    { title: 'LTE MIMO UL', sort: 'total' },
    { title: 'LTE Mod UL (QAM)', sort: 'max' },
    { title: 'NR UL' },
    { title: 'NR MIMO UL', sort: 'total' },
    { title: 'NR MOD UL (QAM)', sort: 'max' },
    { title: 'NR SCS UL (kHz)' },
    { title: 'NR BW UL (MHz)', sort: 'total' },
    { title: 'BCS LTE' },
    { title: 'BCS NR' },
    { title: 'BCS INTRA ENDC' },
  ];

  const data: string[][] = [];
  for (let i = 0; i < headers.length; i++) {
    data.push([]);
  }

  combos.forEach(
    ({ componentsLte, componentsNr, bcsEutra, bcsNr, bcsIntraEndc }) => {
      let i = 0;
      data[i++].push(componentsDlToStr(componentsLte));
      data[i++].push(componentsMimoDlToStr(componentsLte));
      data[i++].push(componentsModDlToStr(componentsLte));
      data[i++].push(componentsDlToStr(componentsNr, true));
      data[i++].push(componentsMimoDlToStr(componentsNr, true));
      data[i++].push(componentsModDlToStr(componentsNr, true));
      data[i++].push(componentsScsDlToStr(componentsNr));
      data[i++].push(componentsBwDlToStr(componentsNr));
      data[i++].push(componentsUlToStr(componentsLte));
      data[i++].push(componentsMimoUlToStr(componentsLte));
      data[i++].push(componentsModUlToStr(componentsLte));
      data[i++].push(componentsUlToStr(componentsNr, true));
      data[i++].push(componentsMimoUlToStr(componentsNr, true));
      data[i++].push(componentsModUlToStr(componentsNr, true));
      data[i++].push(componentsScsUlToStr(componentsNr));
      data[i++].push(componentsBwUlToStr(componentsNr));
      data[i++].push(bcsToStr(bcsEutra));
      data[i++].push(bcsToStr(bcsNr));
      data[i++].push(bcsToStr(bcsIntraEndc));
    },
  );

  return (
    <ComboTable
      title={title}
      hideEmpty={true}
      headers={headers}
      data={data}
      pagination={combos && combos.length > 25}
      comboType="endc"
      components={combos.map((it) => ({
        lte: it.componentsLte,
        nr: it.componentsNr,
        bcs: {
          'BCS LTE': it.bcsEutra,
          'BCS NR': it.bcsNr,
          'BCS intra EN-DC': it.bcsIntraEndc,
        },
      }))}
    />
  );
});
