import type {
  Bandwidth,
  ComponentLte,
  ComponentNr,
  Mimo,
  Modulation,
} from '~/@types/uecapabilityparser';
import type { NrValues, ShareCard, ShareLink } from '~/@types/throughput-share';
import type { ComboComponents } from './combo-filters';
import { bwClassCCs, perCarrier } from './combos';
import { isFr2Band, isTddBand, sulBands } from './band-types';
import { fr1Rbs, fr2Rbs, lteRbs } from './throughput-rb';

interface LinkDirection {
  bw: number;
  mimo: number;
  /** Some logs don't have it, the calculator uses its default */
  mod?: number;
}

/** The limit of the calculator, a link with all of them isn't too long */
const maxCards = 32;

/** The bandwidth of LTE carriers isn't in the combos */
const lteBw = 20;

const modulationOrders: Record<string, number> = {
  qam16: 4,
  qam64: 6,
  qam256: 8,
  qam1024: 10,
};

/** Return the carriers of a direction, undefined if some values are unknown */
function directions(
  { band }: ComponentLte | ComponentNr,
  nr: boolean,
  bwClass?: string,
  mimo?: Mimo,
  modulation?: Modulation,
  bandwidth?: Bandwidth,
): LinkDirection[] | undefined {
  const count = bwClass ? bwClassCCs(band, bwClass, nr) : 0;
  const mimos = perCarrier<number>(mimo, count);
  const mods = perCarrier<string>(modulation, count);
  const bws = nr ? perCarrier<number>(bandwidth, count) : [];

  const carriers = [...Array(count).keys()].map((i) => ({
    bw: nr ? bws[i] : lteBw,
    mimo: mimos[i],
    mod: modulationOrders[mods[i]],
  }));
  return carriers.every((it) => it.bw && it.mimo) ? carriers : undefined;
}

/** What the calculator accepts, other values would be replaced silently */
const options = {
  lte: {
    dl: { mimo: [1, 2, 3, 4], mod: [4, 6, 8, 10] },
    ul: { mimo: [1], mod: [4, 6, 8] },
  },
  nr: {
    dl: { mimo: [1, 2, 3, 4, 6, 7, 8], mod: [4, 6, 8, 10] },
    ul: { mimo: [1, 2], mod: [4, 6, 8] },
  },
} as const;

const nrScs: Partial<Record<number, NrValues['scs']>> = {
  15: '0',
  30: '1',
  60: '2',
  120: '3',
  480: '5',
  960: '6',
};

/** It also narrows the types, so the cards are checked against the link format */
function isSupported<M extends number, Q extends number>(
  carrier: LinkDirection | undefined,
  { mimo, mod }: { mimo: readonly M[]; mod: readonly Q[] },
): carrier is { bw: number; mimo: M; mod?: Q } | undefined {
  return (
    !carrier ||
    (mimo.some((it) => it === carrier.mimo) &&
      (carrier.mod === undefined || mod.some((it) => it === carrier.mod)))
  );
}

/** A card of the calculator, undefined if it can't represent the carrier */
function toCard(
  band: number,
  nr: boolean,
  scs: number,
  dl?: LinkDirection,
  ul?: LinkDirection,
  ulTxSwitch = false,
): ShareCard | undefined {
  const fr2 = nr && isFr2Band(band);
  const rbs = (nr ? (fr2 ? fr2Rbs : fr1Rbs) : lteRbs)[scs];
  const main = dl ?? ul;
  const dlRb = rbs?.[main?.bw ?? 0];
  const ulRb = rbs?.[(ul ?? dl)?.bw ?? 0];
  if (!main || !dlRb || !ulRb) return undefined;

  // Different bandwidths can be set only as resource blocks
  const bandwidth: Pick<Partial<NrValues>, 'bw' | 'dl.rb' | 'ul.rb'> = dlRb ===
  ulRb
    ? { bw: `${main.bw}` }
    : { bw: 'manual', 'dl.rb': dlRb, 'ul.rb': ulRb };
  // SDL carriers are FDD ones without the uplink, the result is the same
  const duplex = isTddBand(band, nr) ? 'TDD' : 'FDD';

  // The undefined values aren't in the JSON, the calculator uses its defaults
  if (!nr) {
    if (!isSupported(dl, options.lte.dl) || !isSupported(ul, options.lte.ul)) {
      return undefined;
    }
    return {
      rat: 'lte',
      values: {
        ...bandwidth,
        duplex,
        aggregate: dl ? (ul ? 'dl-ul' : 'dl') : 'ul',
        'dl.mimo': dl && `${dl.mimo}`,
        'dl.mod': dl?.mod && `${dl.mod}`,
        'ul.mod': ul?.mod && `${ul.mod}`,
      },
    };
  }

  const sul = sulBands.has(band);
  if (!nrScs[scs] || (sul && dl)) return undefined;
  if (!isSupported(dl, options.nr.dl) || !isSupported(ul, options.nr.ul)) {
    return undefined;
  }
  const aggregate = dl
    ? ul
      ? ulTxSwitch
        ? 'dl-ul-tx-switch'
        : 'dl-ul'
      : 'dl'
    : ulTxSwitch
      ? 'ul-tx-switch'
      : 'ul';
  return {
    rat: 'nr',
    values: {
      ...bandwidth,
      range: fr2 ? 'fr2' : 'fr1',
      duplex: sul ? 'SUL' : duplex,
      scs: nrScs[scs],
      aggregate,
      'dl.mimo': dl && `${dl.mimo}`,
      'dl.mod': dl?.mod && `${dl.mod}`,
      'ul.mimo': ul && `${ul.mimo}`,
      'ul.mod': ul?.mod && `${ul.mod}`,
    },
  };
}

function toCarriers(
  component: ComponentLte | ComponentNr,
  nr: boolean,
  ulTxSwitch = false,
) {
  const { band } = component;
  const { maxBwDl, maxBwUl, maxScs } = component as ComponentNr;
  const dl = directions(
    component,
    nr,
    component.bwClassDl,
    component.mimoDl,
    component.modulationDl,
    maxBwDl,
  );
  const ul = directions(
    component,
    nr,
    component.bwClassUl,
    component.mimoUl,
    component.modulationUl,
    maxBwUl,
  );
  if (!dl || !ul) return undefined;

  const scs = nr
    ? (maxScs ?? (isFr2Band(band) ? 120 : isTddBand(band, true) ? 30 : 15))
    : 15;

  return [...Array(Math.max(dl.length, ul.length)).keys()].map((i) => ({
    card: toCard(band, nr, scs, dl[i], ul[i], ulTxSwitch),
    modulationKnown: [dl[i], ul[i]].every((it) => !it || it.mod !== undefined),
  }));
}

/** base64url(deflate-raw(JSON)), as the calculator does */
async function encode(link: ShareLink) {
  const json = new Blob([JSON.stringify(link)]).stream();
  const compressed = json.pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/**
 * The cards of the calculator with the carriers of a combo, undefined if some
 * values are unknown or not supported: the result would be wrong.
 */
export function throughputCards(combo: ComboComponents) {
  const components = [
    ...combo.lte.map((it) => toCarriers(it, false)),
    ...combo.nr.map((it) => toCarriers(it, true, it.ulTxSwitch)),
  ];
  if (components.includes(undefined)) return undefined;

  const carriers = components.flatMap((it) => it ?? []);
  const cards = carriers.flatMap(({ card }) => card ?? []);
  if (!cards.length || cards.length < carriers.length) return undefined;
  if (cards.length > maxCards) return undefined;
  return {
    cards,
    modulationKnown: carriers.every((it) => it.modulationKnown),
  };
}

export async function throughputLink(baseUrl: string, cards: ShareCard[]) {
  const base = new URL(baseUrl.replace(/\/*$/, '/'), location.href);
  const hasLte = cards.some((card) => card.rat === 'lte');
  const hasNr = cards.some((card) => card.rat === 'nr');
  const page = !hasNr ? 'lte' : !hasLte ? 'nr' : 'lte-nr-dc';
  const url = new URL(`${page}/`, base);
  url.hash = `s=${await encode({ v: 1, cards })}`;
  return url.href;
}
