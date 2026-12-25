import type {
  LogType,
  MultiCapabilities,
  RequestMultiPart,
} from '~/@types/uecapabilityparser';
import axios from 'axios';
import { Endpoints } from '~/helpers/endpoints';
import { StatusHelper } from './status';
import { detectInputs } from './input-type';
import { autoType, findSupportedType, getLogTypeOption } from './logtypes';

const preprocessorLink = `[preprocessor](${import.meta.env.PUBLIC_PREPROCESSOR_URL})`;
const tooBigError = `Input data too big for this instance.<br> You can use ${preprocessorLink} to reduce its size.<br>Alternatively, you can run you own instance or use cli.`;
const noLogError = 'No log attached.';
const unknownTypeError =
  "The log type wasn't recognized.<br>Check the input, or select the log type from the list.";
const multiOutputNotSupportedError =
  'Uploading multiple logs is not supported when one of them is a PCAP or Diag Log.<br>Please upload them separately.';
const parseError = `Parsing failed. The input is invalid, empty, not supported or contains no capabilities.<br>Check the log type and the file.<br>If you think this is wrong, or you want support for this format, [open an issue on GitHub](${import.meta.env.PUBLIC_NEW_ISSUE_URL}).`;

const hexToUint8Array = (hex: string) => {
  const cleanString = hex.replace(/\s|0x|,|;/g, '').toUpperCase();
  const array = cleanString
    .match(/[0-9A-Fa-f]{1,2}/g)
    ?.map((byte) => parseInt(byte, 16));
  return Uint8Array.from(array ?? []);
};

const textToFile = (type: string, data: string) => {
  const binaryTypes = ['E', 'SHLTE', 'SHNR', 'P', 'DLF', 'QMDL', 'HDF', 'SDM'];
  if (binaryTypes.includes(type)) {
    const uint8 = hexToUint8Array(data);
    return new File([uint8], '');
  } else {
    return new File([data], '');
  }
};

const getInputFiles = (
  formData: FormData,
  type: string,
  textKey: string,
  filekey: string,
) => {
  const text = formData.get(textKey) as string;
  const inputText = textToFile(type, text);
  const attachedFiles = formData.getAll(filekey) as File[];
  const inputFiles = attachedFiles.filter((it) => it.size > 0);
  if (inputFiles.length > 0) {
    return inputFiles;
  }
  if (inputText.size > 0) {
    return [inputText];
  }
  return [];
};

/**
 * Type and inputs of an entry of the form, EN-DC and NR only for hexdumps. The
 * type is undefined if it's automatic and the input isn't recognized.
 */
export const getFormInputs = async (formData: FormData, index: number) => {
  const selected = formData.get(`${index}-type`) as string;
  const getInputs = (key: string) =>
    getInputFiles(
      formData,
      selected,
      `${index}-${key}Text`,
      `${index}-${key}File`,
    );
  const inputs = getInputs('input');

  let type: string | undefined = selected;
  if (selected === autoType) {
    // The form can be submitted before the end of its own detection
    const { types } = await detectInputs(inputs);
    type = findSupportedType(types, await StatusHelper.getSupportedLogs());
  }

  return {
    type: type as LogType | undefined,
    inputs,
    inputEnDc: type == 'H' ? getInputs('inputENDC')[0] : undefined,
    inputNr: type == 'H' ? getInputs('inputNR')[0] : undefined,
  };
};

export const submitMultiPart = async (
  form: HTMLFormElement,
  capSize: number,
) => {
  const formData = new FormData(form);
  const requests: RequestMultiPart[] = [];
  const files: File[] = [];
  for (let index = 0; index < capSize; index++) {
    const { type, inputs, inputEnDc, inputNr } = await getFormInputs(
      formData,
      index,
    );
    const description = formData.get(`${index}-description`) as string;

    if (inputEnDc) inputs.push(inputEnDc);
    if (inputNr) inputs.push(inputNr);

    if (inputs.length == 0) {
      throw noLogError;
    }
    if (type === undefined) {
      throw unknownTypeError;
    }

    const subTypes: string[] = [];
    const inputIndexes: number[] = [];
    let fileIndex = files.length;
    inputs.forEach((it) => {
      if (it == null) return;
      if (type == 'H') {
        if (it == inputEnDc) {
          subTypes.push('ENDC');
        } else if (it == inputNr) {
          subTypes.push('NR');
        } else {
          subTypes.push('LTE');
        }
      }
      files.push(it);
      inputIndexes.push(fileIndex);
      fileIndex++;
    });

    requests.push({
      type: type,
      inputIndexes: inputIndexes,
      subTypes: subTypes,
      description: description,
    });
  }

  // check if there's more than one request and one is multioutput
  const foundMultiOutputType = requests.some(
    (it) => getLogTypeOption(it.type)?.multiOutput,
  );
  if (requests.length > 1 && foundMultiOutputType) {
    throw multiOutputNotSupportedError;
  }

  const maxRequestSize = await StatusHelper.getMaxRequestSize();
  const sizes = files.map((it) => it.size);
  const fullSize = sizes.reduce((acc, current) => acc + current);

  if (fullSize >= maxRequestSize - 1000) {
    throw tooBigError;
  }

  const url = Endpoints.PARSEMULTIPART;

  let multi: MultiCapabilities | undefined;

  try {
    const result = await axios.postForm(url, {
      requests: JSON.stringify(requests),
      file: files,
    });

    multi = result.data as MultiCapabilities;
  } catch (err: any) {
    console.error(err);
    if (axios.isAxiosError(err)) {
      switch (err.response?.status) {
        case 413:
          throw tooBigError;
        case 400:
        case 500:
          throw parseError;
        default:
          throw err.message;
      }
    }
    throw err;
  }

  if (multi?.capabilitiesList == undefined) {
    throw parseError;
  }

  return multi;
};
