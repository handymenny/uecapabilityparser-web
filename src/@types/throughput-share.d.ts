// Copied from src/@types/share.d.ts of https://github.com/handymenny/throughput-calculator
// Keep it in sync: change it there first, then copy it here

/**
 * The format of the shareable links. This file has no imports, copy it to build
 * links from another project:
 *
 *   https://<site>/<page>/#s=<base64url(deflate-raw(JSON of ShareLink))>
 *
 * - base64url without padding, at most 8192 characters.
 * - page: lte, nr, wifi, or lte-nr-dc that accepts both LTE and NR cards.
 * - A missing value is the default. Numbers are between -100000 and 100000.
 * - An unknown key or value makes the whole link invalid.
 * - An option that isn't available with the other inputs of the card, e.g. a
 *   bandwidth that the SCS doesn't have, is replaced by an available one. So
 *   with fr2 also set duplex, scs and bw, their defaults are for fr1.
 */
export interface ShareLink {
  v: 1;
  /** From 1 to 32 */
  cards: ShareCard[];
}

export type ShareCard =
  | { rat: 'lte'; values: Partial<LteValues> }
  | { rat: 'nr'; values: Partial<NrValues> }
  | { rat: 'wifi'; values: Partial<WifiValues> };

/** Add a prefix to the keys, e.g. mod becomes dl.mod and ul.mod */
export type Prefixed<P extends string, T> = {
  [K in keyof T & string as `${P}.${K}`]: T[K];
};

export interface NrValues
  extends
    Prefixed<'dl' | 'ul', NrDirectionValues>,
    Prefixed<'p1' | 'p2', NrPatternValues> {
  /** @default 'fr1' */
  range: 'fr1' | 'fr2';
  /** fr2 has only TDD. @default 'FDD' */
  duplex: 'FDD' | 'TDD' | 'SDL' | 'SUL';
  /** 15, 30, 60, 120, 480 or 960 kHz. @default '0' */
  scs: '0' | '1' | '2' | '3' | '5' | '6';
  /** MHz, or manual to use dl.rb and ul.rb. @default '20' */
  bw: `${number}` | 'manual';
  /** @default '2' */
  'dl.mimo': '1' | '2' | '3' | '4' | '6' | '7' | '8';
  /** @default '1' */
  'ul.mimo': '1' | '2';
  /** true is DFT-s-OFDM, false is CP-OFDM. @default 'false' */
  'ul.waveform': 'true' | 'false';
  /** Must be dl or none with SDL, ul, ul-tx-switch or none with SUL. @default 'dl-ul' */
  aggregate:
    'dl-ul' | 'dl-ul-tx-switch' | 'dl' | 'ul' | 'ul-tx-switch' | 'none';
  /** @default 'max-data-rate' */
  'oh.type': 'max-data-rate' | 'tbs';
  /** percent uses tdd.dlPct and tdd.ulPct, pattern p1, pattern12 p1 and p2. @default 'percent' */
  'tdd.mode': 'percent' | 'pattern' | 'pattern12';
  /** @default 'guard' */
  'tdd.flex': 'guard' | 'dl' | 'ul';
  /** @default 74 */
  'tdd.dlPct': number;
  /** @default 23 */
  'tdd.ulPct': number;
}

export interface NrDirectionValues {
  /** Resource blocks, only with bw manual. @default 106 */
  rb: number;
  /**
   * Modulation order, -1 to use mcsTable and mcsIndex, -2 to use modOrder and
   * codeRate. 1 is only for UL with DFT-s-OFDM, 10 only for DL. @default '8'
   */
  mod: '1' | '2' | '4' | '6' | '8' | '10' | '-1' | '-2';
  /** qam1024 is only for DL, dft only for UL with DFT-s-OFDM. @default 'qam256' */
  mcsTable:
    | 'qam64'
    | 'qam256'
    | 'qam64LowSE'
    | 'qam1024'
    | 'dftQam64'
    | 'dftQam64LowSE';
  /** From 0 to the last index of the table. @default '0' */
  mcsIndex: `${number}`;
  /** Same limits as mod. @default '8' */
  modOrder: '1' | '2' | '4' | '6' | '8' | '10';
  /** From 0 to 1. @default 0.92578125 */
  codeRate: number;
  /** Type and symbols, -1 to use dmrsRes. Only with oh.type tbs. @default '1-1' */
  dmrsType: '1-1' | '2-1' | '1-2' | '2-2' | '-1';
  /** Additional positions. @default 1 */
  dmrsPos: number;
  /** @default 12 */
  dmrsRes: number;
  /** Scheduled symbols. @default 13 for DL, 14 for UL */
  symbols: number;
  /** @default '0' */
  xoh: '0' | '6' | '12' | '18';
}

/** Defaults: 5 ms, 7 DL slots, 2 UL slots, 6 DL symbols, 4 UL symbols */
export interface NrPatternValues {
  /** ms */
  periodicity:
    '0.5' | '0.625' | '1' | '1.25' | '2' | '2.5' | '3' | '4' | '5' | '10';
  dlSlots: number;
  ulSlots: number;
  dlSymbols: number;
  ulSymbols: number;
}

export interface LteValues extends Prefixed<'dl' | 'ul', LteDirectionValues> {
  /** @default 'FDD' */
  duplex: 'FDD' | 'TDD' | 'SDL';
  /** MHz, or manual to use dl.rb and ul.rb. @default '20' */
  bw: `${number}` | 'manual';
  /** @default '2' */
  'dl.mimo': '1' | '2' | '3' | '4';
  /** Must be dl or none with SDL. @default 'dl-ul' */
  aggregate: 'dl-ul' | 'dl' | 'ul' | 'none';
  /** percent uses tdd.dlPct and tdd.ulPct, tddconfig the other two. @default 'percent' */
  'tdd.mode': 'percent' | 'tddconfig';
  /** From 0 to 6. @default '2' */
  'tdd.config': `${number}`;
  /** Special subframe config, from 0 to 10. @default '7' */
  'tdd.special': `${number}`;
  /** @default 74 */
  'tdd.dlPct': number;
  /** @default 23 */
  'tdd.ulPct': number;
}

export interface LteDirectionValues {
  /** Resource blocks, only with bw manual. @default 100 */
  rb: number;
  /** Modulation order, -1 to use mcsTable and mcsIndex. 10 is only for DL. @default '8' */
  mod: '2' | '4' | '6' | '8' | '9' | '10' | '-1';
  /** pusch is for UL, the others for DL. @default 'qam256pdsch' for DL, 'qam64pusch' for UL */
  mcsTable:
    | 'qam64pdsch'
    | 'qam256pdsch'
    | 'qam1024pdsch'
    | 'bit6pdsch'
    | 'qam64pusch'
    | 'qam256pusch';
  /** An index of the table, 27-1 is the first alternative TBS of 27. @default '0' */
  mcsIndex: `${number}` | '27-1' | '27-2' | '28-1';
}

export interface WifiValues {
  /** @default 'ht' */
  standard: 'ht' | 'vht' | 'he' | 'eht';
  /** MHz. @default '20' */
  bw: `${number}`;
  /** From 1 to 8, to 4 with ht. @default '2' */
  mimo: `${number}`;
  /**
   * -1 to use mod and codeRate. With ht it's the index of one stream, the out of
   * spec ones come after the others. @default '7'
   */
  mcs: `${number}`;
  /** Modulation order. @default '6' */
  mod: '1' | '2' | '4' | '6' | '8' | '10' | '12';
  /** The result of 1/2, 2/3, 3/4 or 5/6 as a JavaScript string. @default '0.8333333333333334' */
  codeRate: '0.5' | '0.6666666666666666' | '0.75' | '0.8333333333333334';
  /** medium is only for he and eht. @default 'short' */
  gi: 'short' | 'medium' | 'long';
  /** From 0 to 100. @default 0 */
  overhead: number;
}
