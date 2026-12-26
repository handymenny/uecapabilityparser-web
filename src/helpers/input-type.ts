/** Why an input can't be parsed as it is */
export type InputIssue =
  /** Files uploaded together have different formats, the ones in types */
  | 'mixed'
  /** It has to be converted by preprocessor first */
  | 'preprocessor'
  /** It's a readable summary, not the real UE capability */
  | 'efiraSummary'
  /** Log in the format of NSG instead of JSON */
  | 'nsgLog'
  /** It has to be extracted first */
  | 'archive'
  /** PDF or Office */
  | 'document';

export interface Detection {
  /** Log types that can read the input, the most likely first. Empty if unknown */
  types: string[];
  content: 'text' | 'hex' | 'binary' | 'blank';
  issue?: InputIssue;
}

type Format = Pick<Detection, 'types' | 'issue'>;

/** Enough to know if it's binary, text or a hexdump */
const HEAD_SIZE = 1000;

/**
 * Texts and hexdumps can have other formats after the head, but they're
 * recognized by the start of their lines. It's only a guess, so long lines are
 * cut
 */
const MAX_LINES = 100;
const MAX_LINE_LENGTH = 300;

/** How much is read at most, to not slow down big files. Includes the cut part */
export const READ_SIZE = 100_000;

/**
 * Extensions that are enough to know the format. Baseband logs are recognized
 * only by these, their content isn't checked. PCAP isn't here because many
 * PCAPNG have its extension, other ones are too generic (txt, bin, json...).
 */
const extensions: Record<string, Format> = {
  dlf: { types: ['DLF'] },
  hdf: { types: ['HDF'] },
  qmdl: { types: ['QMDL'] },
  qmdl2: { types: ['QMDL'] },
  sdm: { types: ['SDM'] },
  sdmraw: { types: ['SDM'] },
  // Only preprocessor supports these
  mlog: { types: [], issue: 'preprocessor' },
  muxraw: { types: [], issue: 'preprocessor' },
  muxz: { types: [], issue: 'preprocessor' },
  qdss: { types: [], issue: 'preprocessor' },
  trp: { types: [], issue: 'preprocessor' },
};

/** First bytes of the known binary formats, one character for each byte */
const magics: [string, Format][] = [
  // PCAP, big endian, microseconds
  ['\xa1\xb2\xc3\xd4', { types: ['P'] }],
  // PCAP, little endian, microseconds
  ['\xd4\xc3\xb2\xa1', { types: ['P'] }],
  // PCAP, big endian, nanoseconds
  ['\xa1\xb2\x3c\x4d', { types: ['P'] }],
  // PCAP, little endian, nanoseconds
  ['\x4d\x3c\xb2\xa1', { types: ['P'] }],
  // PCAPNG, type of its first block (0x0A0D0D0A)
  ['\n\r\r\n', { types: [], issue: 'preprocessor' }],
  // zlib, some nvitems 28874 are compressed
  ['\x78\x9c', { types: ['E'] }],
  // Native log of Network Signal Guru, only its JSON export is supported
  ['!NSG', { types: [], issue: 'nsgLog' }],
  // PDF
  ['%PDF', { types: [], issue: 'document' }],
  // Office up to 2003 (doc, xls, ppt)
  ['\xd0\xcf\x11\xe0', { types: [], issue: 'document' }],
  // zip, also used by the newer Office formats
  ['PK\x03\x04', { types: [], issue: 'archive' }],
  // gzip
  ['\x1f\x8b', { types: [], issue: 'archive' }],
  // 7z
  ['7z\xbc\xaf\x27\x1c', { types: [], issue: 'archive' }],
  // rar
  ['Rar!\x1a\x07', { types: [], issue: 'archive' }],
  // xz
  ['\xfd7zXZ\x00', { types: [], issue: 'archive' }],
  // bzip2
  ['BZh', { types: [], issue: 'archive' }],
  // lz4
  ['\x04\x22\x4d\x18', { types: [], issue: 'archive' }],
  // zstd
  ['\x28\xb5\x2f\xfd', { types: [], issue: 'archive' }],
];

/**
 * What makes a text recognizable, for each type. If more than one matches the
 * input may be mixed, and the first one is selected.
 */
const textMarkers: [Format, RegExp[]][] = [
  [
    { types: ['NSG'] },
    [
      // First keys of its JSON
      /^\s*\{[^]*"library"[^]*"device"/,
    ],
  ],
  [
    { types: [], issue: 'efiraSummary' },
    [
      // Title, then a list of combos: LTE CA: 94
      /^\s*Efira\b[^]*\n(?:LTE CA|EN-DC|NR CA|NR-DC)\s*:\s*\d/,
    ],
  ],
  [
    { types: ['QC'] },
    [
      // value UE-NR-Capability ::=
      /value [\w-]+ ::=\s/,
      // Header of a decoded packet
      /Pkt Version = \d/,
      /UL_DCCH \/ UECapability/i,
    ],
  ],
  [
    { types: ['N'] },
    [
      // message -> c1 -> ueCapabilityInformation
      /\w -> \w.* -> \w/,
      /^ ?Direction : (?:Up|Down)link$/m,
      /^\s*(?:LTE|NR5G) RRC OTA Packet$/m,
      /rat-Type : (?:eutra-nr|eutra|nr)\s/,
    ],
  ],
  [
    { types: ['O'] },
    [
      /Polystar OSIX/,
      // Name of a protocol between two lines
      /^'?-{50,}\n\w+\n-{50,}$/m,
      /RRC-Definitions\.UE-/,
    ],
  ],
  [
    { types: ['A'] },
    [
      /\[RRC\] (?:UL|DL) /,
      // message c1: ueCapabilityInformation: {
      /message c1: \w+/,
      /rat-Type (?:eutra-nr|eutra|nr),\s+ue-CapabilityRAT-Container\s\{/,
    ],
  ],
  [
    { types: ['T'] },
    [
      /^(?:UE Capability Information \(UL-DCCH\)|Vendor Header)$/m,
      /^[ \t]*(?:UE EUTRA Capability|ue-(?:NR|MRDC)-Capability)[ \t]*$/m,
    ],
  ],
  [
    { types: ['W'] },
    [
      // Wireshark: Frame 1: ..., Item 0: ..., c1: ueCapabilityInformation (7)
      /^\s*(?:Frame|Item) \d+: /m,
      /^[ \t]*[\w-]+: [\w-]+ \(\d+\)$/m,
      /^UERadioCapability\b.*: [\da-f]{8}/m,
      /(?<!Definitions\.)UE-(?:EUTRA|NR|MRDC)-Capability(?: IE)?[ \t]*$/m,
      // MediaTek tools
      /\[(?:MS->NW|NW->MS)\]/,
    ],
  ],
  [{ types: ['M'] }, [/band_comb\[\d+\]/, /errc_rcm_ue_(?:pre_)?ca_comb_info/]],
  [{ types: ['MNR'] }, [/\[CAP\][^\n[]*(?:NL1|NR|CA idx|FSC)/]],
  [{ types: ['RF'] }, [/^source *:.*\n+type *:.*\n+combos *:/im]],
  [
    { types: ['CNR'] },
    [
      // Combo that ends with a NR band: b2A[4]A[1]-n78A[4]A[1]; or 1A_n7AA;
      /(?:^|[-_;\s">])n\d{1,3}(?:s\d+)?_?[A-Q][^\s;"]*(?:[;"]|$)/im,
    ],
  ],
  [
    { types: ['C'] },
    [
      /<ca_band_combos/,
      /carrier[ _]policy|<policy\b/i,
      // Combo of LTE bands that ends with its BCS: b1A4A-b3A4-mAll; or 1A4-0;
      /(?:^|[-;\s">])b?\d{1,3}[A-F][\dA-F[\]]*-(?:\d{0,3};|m\w+\s*(?:[;"]|$))/im,
    ],
  ],
  [
    { types: ['Q'] },
    [
      // Decoded table
      /\|\s*DL BW\b.*\|/,
    ],
  ],
  [
    { types: ['QLTE'] },
    [
      // scat
      /\bLTE UE CA Combos Raw:/,
      // Log code, then its payload. Not the title, tables have it too
      /^0xB0CD[ \t]+(?:0x)?[\da-f]{2}/im,
      // Hexdump with the log code, or without header and version 41
      /Header:\s+\w\w \w\w CD B0/i,
      /Payload:\s*(?:\w\w\s?\w\w\s?cd\s?b0|29)/i,
    ],
  ],
  [
    { types: ['QNR'] },
    [
      /0xB826\b|NR5G RRC Supported CA Combos/,
      /\bNR UE CA Combos Raw:/,
      /Header:\s+\w\w \w\w 26 B8/i,
      // With the log code, or without header: version as a 32-bit number
      /Payload:\s*(?:\w\w\s?\w\w\s?26\s?b8|\w\w\s?00\s?00\s?00)/i,
    ],
  ],
];

const uint16 = (bytes: Uint8Array, offset: number) =>
  bytes[offset] | (bytes[offset + 1] << 8);

/** Lines of comment in a hexdump */
const COMMENTS = /^#.*$/gm;

/** Empty lines, comments, or the additional header of the next packet */
const PACKET_SEPARATOR = /^(?:#.*|\s*)$|(?=0x9801)/m;

/** Hexdump to bytes, the last one can be incomplete */
const hexToBytes = (text: string) =>
  Uint8Array.from(
    text.replace(/0x|[\s,]/g, '').match(/[\da-f]{2}/gi) ?? [],
    (it) => parseInt(it, 16),
  );

/** Type of a Qualcomm diag packet, undefined if it isn't a known one */
function detectQcDiag(bytes: Uint8Array) {
  if (bytes.length < 6) return undefined;

  // An additional header of 12 bytes can come before the standard one
  const start = uint16(bytes, 0) === 0x0198 ? 12 : 0;
  const logCode = uint16(bytes, start + 2);
  if (logCode === 0xb0cd) return 'QLTE';
  if (logCode === 0xb826) return 'QNR';

  // 0xB826 without header: version as a 32-bit number
  const version = bytes[0];
  if (version > 1 && version < 64 && !bytes[1] && !uint16(bytes, 2)) {
    return 'QNR';
  }
  // 0xB0CD without header: version, number of combos, then the first combo with
  // its number of components (only version 41), its first band and BW class
  const band = uint16(bytes, 3);
  const isLte =
    [24, 32, 40, 41].includes(version) &&
    bytes[1] > 0 &&
    bytes[2] <= 6 &&
    band > 0 &&
    band < 100 &&
    bytes[5] > 0 &&
    bytes[5] <= 6;
  return isLte ? 'QLTE' : undefined;
}

/** Each type reads only its own format, so more than one means mixed */
function toDetection(
  found: string[],
  content: Detection['content'],
): Detection {
  const types = [...new Set(found)];
  return { types, content, issue: types.length > 1 ? 'mixed' : undefined };
}

function detectHex(text: string): Detection {
  const content = 'hex';
  const packets = text
    .split(PACKET_SEPARATOR)
    .filter((it) => it.trim())
    .map((it) => detectQcDiag(hexToBytes(it)));
  // If the first one is unknown, the others can be a part of it
  if (packets[0]) {
    return toDetection(
      packets.filter((it) => it !== undefined),
      content,
    );
  }
  // Most likely a UE capability, but without a header it isn't sure. It can't
  // have comments
  return { types: text.includes('#') ? [] : ['H', 'QLTE', 'QNR'], content };
}

function detectText(text: string): Detection {
  const formats = textMarkers
    .filter(([, markers]) => markers.some((it) => it.test(text)))
    .map(([format]) => format);
  const issue = formats.find((it) => it.issue)?.issue;
  if (issue) return { types: [], content: 'text', issue };
  return toDetection(
    formats.flatMap((it) => it.types),
    'text',
  );
}

/** The part of a text that is used to recognize it: the head, then the lines */
const sampleText = (text: string) =>
  text.slice(0, HEAD_SIZE) +
  text
    .slice(HEAD_SIZE)
    .split('\n', MAX_LINES)
    .map((it) => it.slice(0, MAX_LINE_LENGTH))
    .join('\n');

/** Shannon UE cap config, it's a protobuf */
function detectShannon(bytes: Uint8Array) {
  const skipVarint = (offset: number) => {
    while (bytes[offset] >= 0x80) offset++;
    return offset + 1;
  };
  // Field 1 is the version, optional in NR
  const hasVersion = bytes[0] === 0x08;
  let i = hasVersion ? skipVarint(1) : 0;
  // LTE: the combos are the field 2, and start with their components
  if (hasVersion && bytes[i] === 0x12 && bytes[skipVarint(i + 1)] === 0x0a)
    return 'SHLTE';
  // NR: optional id (field 2), then the combo groups are the field 3
  if (bytes[i] === 0x10) i = skipVarint(i + 1);
  if (bytes[i] === 0x1a && bytes[skipVarint(i + 1)] === 0x0a) return 'SHNR';
  return undefined;
}

/**
 * nvitem 28874 not compressed: unknown, number of combos, then the type of the
 * first descriptor. The types are the ones of ImportNvItem in the parser
 */
const isNvItem = (bytes: Uint8Array) =>
  !uint16(bytes, 0) &&
  [137, 138, 201, 202, 333, 334].includes(uint16(bytes, 4));

const findMagic = (head: Uint8Array) => {
  // Not TextDecoder, it reads latin1 as windows-1252
  const start = String.fromCharCode(...head.subarray(0, 8));
  return magics.find(([magic]) => start.startsWith(magic))?.[1];
};

/** Many control or invalid characters. A few are fine, e.g. a NUL at the end */
function isBinary(text: string) {
  // eslint-disable-next-line no-control-regex
  const invalid = text.match(/[\x00-\x08\x0e-\x1f\ufffd]/g)?.length ?? 0;
  return invalid > text.length * 0.05;
}

/** Binary formats without a magic */
function detectBinary(head: Uint8Array, extension: string): Detection {
  const content = 'binary';
  // Text logs have this extension too, so it can't be checked before
  if (extension === 'log') {
    return { types: [], content, issue: 'preprocessor' };
  }
  const type = isNvItem(head) ? 'E' : detectShannon(head);
  return { types: type ? [type] : [], content };
}

/**
 * Detect the log type of a file, or of a pasted text if it has no name.
 * 1. By extension, when it's enough
 * 2. By content: binary, hexdump or text, each one with its own rules
 */
export async function detectInput(file: File): Promise<Detection> {
  const extension = /\.([^.]+)$/.exec(file.name)?.[1].toLowerCase() ?? '';
  if (Object.hasOwn(extensions, extension)) {
    return { ...extensions[extension], content: 'binary' };
  }

  const buffer = await file.slice(0, HEAD_SIZE).arrayBuffer();
  const head = new Uint8Array(buffer);
  // In a regex both \r and \n end a line, so \r\n would add empty lines
  const text = new TextDecoder().decode(head).replaceAll('\r\n', '\n');

  const magic = findMagic(head);
  // docx, xlsx and pptx are zip files that contain this one
  if (magic?.issue === 'archive' && text.includes('[Content_Types].xml')) {
    return { types: [], content: 'binary', issue: 'document' };
  }
  if (magic) return { ...magic, content: 'binary' };
  if (isBinary(text)) return detectBinary(head, extension);

  if (!text.trim()) return { types: [], content: 'blank' };

  // Only hex digits and separators
  const isHexdump = /^[\s,x\da-f]*[\da-f][\s,x\da-f]*$/i.test(
    text.replace(COMMENTS, ''),
  );
  const longText = await file.slice(0, READ_SIZE).text();
  const sample = sampleText(longText.replaceAll('\r\n', '\n'));
  return isHexdump ? detectHex(sample) : detectText(sample);
}

/** Detect the log type of inputs that are parsed together */
export async function detectInputs(files: File[]): Promise<Detection> {
  const detections = await Promise.all(files.map((it) => detectInput(it)));

  // One file that can't be parsed is enough for a warning. Not an unknown text,
  // it can be the next part of a log and have no markers
  const wrong =
    detections.find((it) => it.issue) ??
    detections.find((it) => it.content === 'binary' && !it.types.length);
  if (wrong) return wrong;

  const known = detections.filter((it) => it.types.length > 0);
  if (known.length === 0) {
    const unknown = detections.find((it) => it.content !== 'blank');
    return unknown ?? { types: [], content: 'blank' };
  }
  const common = known[0].types.filter((type) =>
    known.every((it) => it.types.includes(type)),
  );
  if (common.length > 0) return { ...known[0], types: common };

  const types = [...new Set(known.map((it) => it.types[0]))];
  return { types, content: known[0].content, issue: 'mixed' };
}
