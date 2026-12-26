import { autoType, getLogTypeOption } from './logtypes';
import { detectInputs, type Detection } from './input-type';
import { getFormInputs } from './submit';

const preprocessorLink = `[preprocessor](${import.meta.env.PUBLIC_PREPROCESSOR_URL})`;

const basebandTypes = ['DLF', 'QMDL', 'HDF', 'SDM'];
/** Types that preprocessor can convert to PCAP */
const convertibleTypes = [...basebandTypes, 'NSG'];

const label = (type: string) => `"${getLogTypeOption(type)?.label ?? type}"`;

/**
 * Warning (markdown) if the input doesn't look right for the log type or isn't
 * recognized, undefined if it's fine.
 */
export function getInputWarning(
  { types, content, issue }: Detection,
  type: string,
  supportedTypes: string[],
  pasted = false,
  detected = false,
): string | undefined {
  switch (issue) {
    case 'preprocessor':
      return `This format isn't natively supported, convert it to PCAP with ${preprocessorLink} first.`;
    case 'efiraSummary':
      return "This looks like the preprocessed UE capability of Efira, which can't be parsed. Upload the real UE capability instead.";
    case 'nsgLog':
      return "This is a log in the format of NSG, which isn't supported. Export it as JSON instead.";
    case 'archive':
      return 'This is a compressed file, extract it first.';
    case 'document':
      return 'This is a document, not a log. Upload the original log instead.';
    case 'mixed':
      // A single message, instead of also saying that the type was detected
      if (detected) {
        return `Log type detected from the input, but it may also contain other formats, like ${label(types.find((it) => it !== type) ?? types[0])}. Only the selected one will be read.`;
      }
      // The first two are enough to understand what's wrong
      return `The input may contain different formats, like ${types.slice(0, 2).map(label).join(' and ')}. If so, only the format of the selected log type will be read.`;
  }

  const selected = getLogTypeOption(type);
  if (types.length === 0) {
    if (content === 'blank') return undefined;
    if (type === autoType) {
      return "The format of the input wasn't recognized, it seems unsupported. If you know its log type, select it from the list.";
    }
    if (content === 'binary') {
      // Baseband logs are recognized only by extension, and combos are also
      // found inside the binary files of carrier policies
      const binaryTypes = [...basebandTypes, 'C', 'CNR'];
      if (binaryTypes.includes(type)) return undefined;
      if (selected?.type !== 'binary') {
        return `This is a binary file, but ${label(type)} needs a text.`;
      }
    }
    return "The format of the input wasn't recognized, it seems unsupported.";
  }
  if (types.includes(type)) return undefined;
  // Binary inputs can be pasted as hexdump
  if (pasted && content === 'hex' && selected?.type === 'binary') {
    return undefined;
  }

  // It's going to be selected
  const isSupported = types.some((it) => supportedTypes.includes(it));
  if (type === autoType && isSupported) return undefined;

  const found = types[0];
  if (!supportedTypes.includes(found)) {
    const hint = convertibleTypes.includes(found)
      ? ` Convert it to PCAP with ${preprocessorLink} first.`
      : '';
    return `This looks like ${label(found)}, which isn't supported by this server.${hint}`;
  }
  return `This looks like ${label(found)}, but the selected log type is ${label(type)}.`;
}

export interface FormWarning {
  title: string;
  /** Markdown */
  text: string;
}

/**
 * More direct than the one under the log type field, as it says what's going to
 * be read
 */
function getMixedWarning(types: string[], type: string): FormWarning {
  // The first two are enough to understand what's wrong
  const found = types.includes(type)
    ? `also seems to contain ${label(types.find((it) => it !== type) ?? types[0])}`
    : `seems to contain ${types.slice(0, 2).map(label).join(' and ')}`;
  return {
    title: 'More than one format found',
    text: `Only ${label(type)} will be read. The input ${found}.`,
  };
}

/** Warnings about all the inputs of the form, without duplicates */
export async function getFormWarnings(
  form: HTMLFormElement,
  capSize: number,
  supportedTypes: string[],
) {
  const formData = new FormData(form);
  const warnings = new Map<string, FormWarning>();

  for (let index = 0; index < capSize; index++) {
    const { type, inputs, inputEnDc, inputNr } = await getFormInputs(
      formData,
      index,
    );
    // It can't be submitted without a type, so there's nothing to confirm
    if (type === undefined) continue;

    // The hexdumps of LTE, EN-DC and NR are separate inputs
    const groups = [inputs, [inputEnDc], [inputNr]];
    for (const group of groups) {
      const files = group.filter((it) => it != null);
      if (files.length === 0) continue;

      const detection = await detectInputs(files);
      const pasted = files[0].name === '';
      let warning: FormWarning;
      if (detection.issue === 'mixed') {
        warning = getMixedWarning(detection.types, type);
      } else {
        const text = getInputWarning(detection, type, supportedTypes, pasted);
        if (!text) continue;
        warning = { title: 'Check the input', text };
      }
      // The form can have many logs, say which one it is
      if (capSize > 1) warning.title = `Log ${index + 1}: ${warning.title}`;
      warnings.set(`${warning.title}\n${warning.text}`, warning);
    }
  }
  return [...warnings.values()];
}
