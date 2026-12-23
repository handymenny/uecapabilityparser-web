import { component$ } from '@builder.io/qwik';
import type { BandNrDetails } from '~/@types/uecapabilityparser';

import {
  modulationToStr,
  bwsDlToStr,
  bwsUlToStr,
  mimoToStr,
  powerClassToStr,
  maxUplinkDutyCycleClassToStr,
} from '~/helpers/bands';
import ComboTable from '~/components/table/combo-table';
import type { TableHeader } from '~/helpers/table-sort';
interface Props {
  bands?: BandNrDetails[];
  title?: string;
}

export default component$(({ bands, title }: Props) => {
  if (bands === undefined || bands.length == 0) {
    return <></>;
  }

  const headers: TableHeader[] = [
    { title: 'Band' },
    { title: 'MIMO DL', sort: 'total' },
    { title: 'MOD DL', sort: 'max' },
    { title: 'BWs DL (MHz)', sort: 'max' },
    { title: 'MIMO UL', sort: 'total' },
    { title: 'MOD UL', sort: 'max' },
    { title: 'BWs UL (MHz)', sort: 'max' },
    { title: 'Power Class' },
    { title: 'Max Uplink Duty Cycle' },
    { title: 'DSS' },
  ];

  const data: string[][] = [];
  for (let i = 0; i < headers.length; i++) {
    data.push([]);
  }

  bands.forEach((band) => {
    let i = 0;
    data[i++].push(band.band.toString());
    data[i++].push(mimoToStr(band.mimoDl));
    data[i++].push(modulationToStr(band.modulationDl));
    data[i++].push(bwsDlToStr(band.bandwidths).join('\n'));
    data[i++].push(mimoToStr(band.mimoUl));
    data[i++].push(modulationToStr(band.modulationUl));
    data[i++].push(bwsUlToStr(band.bandwidths).join('\n'));
    data[i++].push(powerClassToStr(band.powerClass));
    data[i++].push(maxUplinkDutyCycleClassToStr(band.maxUplinkDutyCycle));
    data[i++].push(band.rateMatchingLteCrs === true ? 'True' : 'False');
  });

  return (
    <ComboTable title={title} hideEmpty={true} headers={headers} data={data} />
  );
});
