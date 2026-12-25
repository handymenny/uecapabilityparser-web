import type {
  Bandwidth,
  Capabilities,
  ComboNr,
  IRatCapabilities,
  ComponentLte,
  ComponentNr,
  Mimo,
  Modulation,
} from '~/@types/uecapabilityparser';
import { bwClassCCs, perCarrier } from './combos';
import { isFddOrSdlBand, isLowBand, nrTddBands, sulBands } from './band-types';

type Component = ComponentLte | ComponentNr;

export interface Feature {
  label: string;
  /** One for each line, empty if not supported */
  values: string[];
  /** True if numbers without the "n" prefix are LTE bands */
  lteBands?: boolean;
}

export interface FeatureGroup {
  title: string;
  features: Feature[];
}

const sdlBands = new Set([29, 67, 75, 76]);
const modulationOrders = ['qam16', 'qam64', 'qam256', 'qam1024'];

const isFr2 = ({ band }: ComponentNr) => band > 256;
const isTdd = ({ band }: ComponentNr) => nrTddBands.has(band);
const isFdd = ({ band }: ComponentNr) => isFddOrSdlBand(band, true);

const layers = (mimo?: Mimo) => perCarrier<number>(mimo);
const bandwidths = (bw?: Bandwidth) => perCarrier<number>(bw);

// Not Math.max(...array), because it fails with too many items
const max = (array: number[]) =>
  array.reduce((acc, it) => Math.max(acc, it), 0);
const sum = (array: number[]) => array.reduce((acc, it) => acc + it, 0);

const carriersDl = ({ band, bwClassDl }: Component, nr: boolean) =>
  bwClassDl === undefined ? 0 : bwClassCCs(band, bwClassDl, nr);

function totalLayers(components: Component[], nr: boolean) {
  return sum(
    components.flatMap((it) =>
      perCarrier<number>(it.mimoDl, carriersDl(it, nr)),
    ),
  );
}

function totalBw(components: ComponentNr[]) {
  return sum(
    components.flatMap((it) =>
      perCarrier<number>(it.maxBwDl, carriersDl(it, true)),
    ),
  );
}

/** Remove duplicates, sort by band numbers and join. */
function toList(items: string[]): string | undefined {
  const collator = new Intl.Collator('en', { numeric: true });
  return [...new Set(items)].sort(collator.compare).join(', ') || undefined;
}

/** Join the parts that are known, undefined if there are none. */
const joinKnown = (parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join(', ') || undefined;

const bandList = (components: { band: number }[], prefix = '') =>
  toList(components.map((it) => prefix + it.band));

/** Return the pairs of different low bands that are in the same combo. */
function lowBandPairs(combos: Component[][], prefix: string) {
  const pairs = combos.flatMap((combo) => {
    const lowBands = combo
      .filter((it) => isLowBand(it.band))
      .map((it) => it.band);
    const bands = [...new Set(lowBands)].sort((a, b) => a - b);
    return bands.flatMap((first, index) =>
      bands
        .slice(index + 1)
        .map((second) => `${prefix}${first}+${prefix}${second}`),
    );
  });
  return toList(pairs);
}

function lowBands4Rx(components: Component[], prefix = '') {
  return bandList(
    components.filter(
      (it) => isLowBand(it.band) && max(layers(it.mimoDl)) >= 4,
    ),
    prefix,
  );
}

const hasUlMimo = (it: Component) => max(layers(it.mimoUl)) > 1;

function maxModulation(modulations: (Modulation | undefined)[]) {
  const index = modulations
    .flatMap((it) => perCarrier<string>(it))
    .reduce((acc, it) => Math.max(acc, modulationOrders.indexOf(it)), -1);
  return modulationOrders[index]?.replace('qam', '');
}

/** Return the max modulations, e.g. "DL 1024QAM, UL 256QAM". */
function modulationDlUl(components: Component[]) {
  const dl = maxModulation(components.map((it) => it.modulationDl));
  const ul = maxModulation(components.map((it) => it.modulationUl));
  return joinKnown([dl && `DL ${dl}QAM`, ul && `UL ${ul}QAM`]);
}

/** Return the max value of each band, e.g. "n1 (50 MHz), n3 (40 MHz)". */
function maxByBand(entries: [number, number][], unit = '') {
  const result = new Map<number, number>();
  entries.forEach(([band, value]) =>
    result.set(band, Math.max(value, result.get(band) ?? 0)),
  );
  return toList(
    [...result].map(([band, value]) => `n${band} (${value}${unit})`),
  );
}

/** Return the max downlink layers, e.g. "4 per carrier, 16 in CA". */
function layersDl(combos: Component[][], nr: boolean) {
  const carrier = max(combos.flat().flatMap((it) => layers(it.mimoDl)));
  const ca = max(combos.map((it) => totalLayers(it, nr)));
  return joinKnown([
    carrier > 0 && `${carrier} per carrier`,
    ca > carrier && `${ca} in CA`,
  ]);
}

/**
 * Return the band combinations with uplink CA. The classes are shown only for
 * intra-band CA, e.g. "n28+n41, n41C".
 */
function uplinkCa(combos: ComponentNr[][]) {
  const items = combos.flatMap((combo) => {
    // SUL isn't CA
    const uplink = combo.filter(
      (it) => it.bwClassUl !== undefined && !sulBands.has(it.band),
    );
    const bands = [...new Set(uplink.map((it) => it.band))].sort(
      (a, b) => a - b,
    );
    const intraBand = bands
      .map((band) => uplink.filter((it) => it.band === band))
      .filter((it) => it.length > 1 || it[0].bwClassUl !== 'A')
      .map((it) => it.map((c) => `n${c.band}${c.bwClassUl}`).join('+'));
    const interBand =
      bands.length > 1 ? [bands.map((band) => `n${band}`).join('+')] : [];
    return [...interBand, ...intraBand];
  });
  return toList(items);
}

/** Return the band pairs with UL TX switching, by the best mode they support. */
function uplinkTxSwitching(combos: ComboNr[]): string[] {
  const modesByPair = new Map<string, Set<string>>();
  combos.forEach(({ components, ulTxSwitchConfigs }) => {
    const pair = components
      .filter((it) => it.ulTxSwitch)
      .map((it) => it.band)
      .sort((a, b) => a - b)
      .map((band) => `n${band}`)
      .join('+');
    const modes = modesByPair.get(pair) ?? new Set<string>();
    ulTxSwitchConfigs
      ?.filter(({ option }) => (option as string) !== 'NONE')
      .forEach((it) => it.modes.forEach((mode) => modes.add(mode)));
    modesByPair.set(pair, modes);
  });

  const order = ['MODE_2T2T', 'MODE_1T2T', 'MODE_1T1T'];
  return order.flatMap((mode, index) => {
    const pairs = [...modesByPair]
      .filter(
        ([, modes]) =>
          modes.has(mode) && !order.slice(0, index).some((it) => modes.has(it)),
      )
      .map(([pair]) => pair);
    const list = toList(pairs);
    // MODE_1T2T -> 1Tx-2Tx
    return list ? [`${mode[5]}Tx-${mode[7]}Tx: ${list}`] : [];
  });
}

/**
 * Split a value so that the band names, with their bandwidth class if any, are
 * at the odd indexes.
 */
export const splitBands = (value: string, lteBands = false) =>
  value.split(lteBands ? /(n?\d+[A-Z]?)/ : /\b(n\d+[A-Z]?)\b/);

/**
 * Summarize the capabilities. Features that can't be known from the log, and rare
 * ones that aren't supported, are not returned.
 */
export function getFeatures(capabilities: Capabilities): FeatureGroup[] {
  const {
    lteca = [],
    nrca = [],
    endc = [],
    nrdc = [],
    nrNsaBandsEutra = [],
    nrSaBandsEutra = [],
  } = capabilities;

  const lteCombos = [
    ...lteca.map((it) => it.components),
    ...endc.map((it) => it.componentsLte),
  ];
  const saCombos = [
    ...nrca.map((it) => it.components),
    ...nrdc.map((it) => [...it.componentsFr1, ...it.componentsFr2]),
  ];
  const nsaCombos = endc.map((it) => it.componentsNr);
  const nrCombos = [...saCombos, ...nsaCombos];
  const fr1Combos = nrCombos.map((combo) => combo.filter((it) => !isFr2(it)));
  const fr2Combos = nrCombos.map((combo) => combo.filter(isFr2));
  const lte = lteCombos.flat();
  const fr1 = fr1Combos.flat();
  const fr2 = fr2Combos.flat();

  const groups: FeatureGroup[] = [];
  const addGroup = (title: string) => groups.push({ title, features: [] });
  const add = (
    known: boolean,
    label: string,
    ...values: (string | undefined)[]
  ) => {
    if (known) {
      groups[groups.length - 1].features.push({
        label,
        values: values.filter((it) => it !== undefined),
      });
    }
  };
  // For features that a log may not report, or not relevant if unsupported
  const addIfFound = (label: string, ...values: (string | undefined)[]) =>
    add(
      values.some((it) => it !== undefined),
      label,
      ...values,
    );
  /** Mark the last added feature, if it's the given one. */
  const hasLteBands = (label: string) => {
    const feature = groups[groups.length - 1].features.at(-1);
    if (feature?.label === label) {
      feature.lteBands = true;
    }
  };
  const addSegmentation = (it?: IRatCapabilities) => {
    const supported = it?.ueCapSegmentationSupported === true;
    // If it's missing in release 16, the support is unknown
    const known = supported || (!!it?.release && it.release !== 16);
    add(
      known,
      'UE capability segmentation',
      supported ? 'Supported' : undefined,
    );
  };
  const mimoDlKnown = (it: Component) => layers(it.mimoDl).length > 0;
  const mimoUlKnown = (it: Component) => layers(it.mimoUl).length > 0;
  const lowBandMimoDlKnown = (it: Component) =>
    isLowBand(it.band) && mimoDlKnown(it);

  const rat = capabilities.ratCapabilities ?? [];
  const lteRat = rat.find((it) => it.type === 'RatCapabilitiesLte');
  const nrRat = rat.find((it) => it.type === 'RatCapabilitiesNr');
  const { lteCategoryDl, lteCategoryUl } = capabilities;

  addGroup('LTE');
  addIfFound('RRC release', lteRat?.release?.toString());
  addIfFound(
    'Category',
    joinKnown([
      lteCategoryDl != null && `DL ${lteCategoryDl}`,
      lteCategoryUl != null && `UL ${lteCategoryUl}`,
    ]),
  );
  addSegmentation(lteRat);
  addIfFound('Max DL MIMO layers', layersDl(lteCombos, false));
  addIfFound('Max modulation', modulationDlUl(lte));
  add(lte.some(lowBandMimoDlKnown), '4Rx on low bands', lowBands4Rx(lte));
  hasLteBands('4Rx on low bands');
  add(lte.length > 0, 'CA of low bands', lowBandPairs(lteCombos, ''));
  hasLteBands('CA of low bands');
  addIfFound(
    'Alternative TBS indexes',
    capabilities.altTbsIndexes?.join(', ').replace('33b', '33b/256qam+') ||
      undefined,
  );
  addIfFound('NR NSA bands (I-RAT)', bandList(nrNsaBandsEutra, 'n'));
  addIfFound('NR SA bands (I-RAT)', bandList(nrSaBandsEutra, 'n'));

  addGroup('EN-DC');
  const enDcLayers = max(
    endc.map(
      (it) =>
        totalLayers(it.componentsLte, false) +
        totalLayers(it.componentsNr, true),
    ),
  );
  addIfFound(
    'Max DL MIMO layers',
    enDcLayers > 0 ? `${enDcLayers} in total` : undefined,
  );
  const lowBandUl = (it: Component) =>
    it.bwClassUl !== undefined && isLowBand(it.band);
  add(
    endc.length > 0,
    'LTE + NR low band primary cell',
    toList(
      endc.flatMap(({ componentsLte, componentsNr }) =>
        componentsLte
          .filter(lowBandUl)
          .flatMap((lteBand) =>
            componentsNr
              .filter(lowBandUl)
              .map((nrBand) => `${lteBand.band}+n${nrBand.band}`),
          ),
      ),
    ),
  );

  hasLteBands('LTE + NR low band primary cell');

  addGroup('NR');
  addIfFound('RRC release', nrRat?.release?.toString());
  addIfFound(
    'UE type',
    nrRat?.ueType === 'eMBB' ? undefined : nrRat?.ueType?.replace('_', ' '),
  );
  addSegmentation(nrRat);

  const fddBw = max(fr1Combos.map((it) => totalBw(it.filter(isFdd))));
  const tddBw = max(fr1Combos.map((it) => totalBw(it.filter(isTdd))));
  const mixedBw = max(
    fr1Combos
      .filter((it) => it.some(isFdd) && it.some(isTdd))
      .map((it) => totalBw(it)),
  );
  // SDL bands are counted with the FDD ones
  const fdd = fr1.some((it) => sdlBands.has(it.band)) ? 'FDD/SDL' : 'FDD';
  addIfFound(
    'Max DL bandwidth',
    joinKnown([
      fddBw > 0 && `${fdd} ${fddBw} MHz`,
      tddBw > 0 && `TDD ${tddBw} MHz`,
      mixedBw > 0 && `${fdd}+TDD ${mixedBw} MHz`,
    ]),
  );
  addIfFound(
    `${fdd} bands over 20 MHz`,
    maxByBand(
      fr1
        .filter(isFdd)
        .map((it): [number, number] => [it.band, max(bandwidths(it.maxBwDl))])
        .filter(([, value]) => value > 20),
      ' MHz',
    ),
  );

  const over4Layers = maxByBand(
    fr1
      .map((it): [number, number] => [it.band, max(layers(it.mimoDl))])
      .filter(([, value]) => value > 4),
  );
  addIfFound(
    'Max DL MIMO layers',
    layersDl(fr1Combos, true),
    over4Layers && `More than 4: ${over4Layers}`,
  );
  addIfFound('Max modulation', modulationDlUl(fr1));
  add(fr1.some(lowBandMimoDlKnown), '4Rx on low bands', lowBands4Rx(fr1, 'n'));
  add(fr1.length > 0, 'CA of low bands', lowBandPairs(fr1Combos, 'n'));
  const ulMimo = [
    { mode: 'SA', components: saCombos.flat() },
    { mode: 'NSA', components: nsaCombos.flat() },
  ]
    .map((it) => ({
      ...it,
      components: it.components.filter((c) => !isFr2(c) && mimoUlKnown(c)),
    }))
    .filter((it) => it.components.length > 0)
    .map((it) => ({
      ...it,
      bands: bandList(it.components.filter(hasUlMimo), 'n'),
    }));
  add(
    ulMimo.length > 0,
    'UL MIMO',
    ...(ulMimo.some((it) => it.bands)
      ? ulMimo.map((it) => `${it.mode}: ${it.bands ?? 'Not supported'}`)
      : []),
  );
  add(
    nrca.length > 0,
    'UL CA',
    uplinkCa(saCombos.map((combo) => combo.filter((it) => !isFr2(it)))),
  );
  addIfFound(
    'SUL bands',
    bandList(
      fr1.filter((it) => sulBands.has(it.band)),
      'n',
    ),
  );

  addIfFound('UL TX switching', ...uplinkTxSwitching(nrca));

  addGroup('NR mmWave (FR2)');
  addIfFound('Bands', bandList(fr2, 'n'));
  const fr2Bw = max(fr2Combos.map(totalBw));
  const fr2CarrierBw = max(fr2.flatMap((it) => bandwidths(it.maxBwDl)));
  addIfFound(
    'Max DL bandwidth',
    fr2Bw > 0 ? `${fr2Bw} MHz, ${fr2CarrierBw} MHz per carrier` : undefined,
  );
  const [nrDcBw] = nrdc
    .map((it) => [totalBw(it.componentsFr1), totalBw(it.componentsFr2)])
    .sort((a, b) => sum(b) - sum(a));
  addIfFound(
    'Max DL bandwidth in NR-DC',
    nrDcBw && sum(nrDcBw) > 0
      ? `FR1 ${nrDcBw[0]} MHz + FR2 ${nrDcBw[1]} MHz`
      : undefined,
  );

  addIfFound('Max modulation', modulationDlUl(fr2));
  addIfFound('UL MIMO', bandList(fr2.filter(hasUlMimo), 'n'));

  return groups.filter((it) => it.features.length > 0);
}

/** False if the input was parsed, but nothing was found in it */
export const hasData = (cap: Capabilities) =>
  !!cap.lteCategoryDl ||
  !!cap.lteCategoryUl ||
  [
    cap.lteca,
    cap.lteBands,
    cap.nrNsaBandsEutra,
    cap.nrSaBandsEutra,
    cap.nrBands,
    cap.altTbsIndexes,
    cap.endc,
    cap.nrca,
    cap.nrdc,
    cap.ueCapFilters,
    cap.ratCapabilities,
  ].some((it) => !!it?.length);
