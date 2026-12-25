import { $, component$, useSignal, useStore } from '@builder.io/qwik';
import SelectInput from '~/components/inputs/select-input';
import TextArea from '~/components/inputs/text-area';
import InputFile from '~/components/inputs/input-file';
import TextInput from '~/components/inputs/text-input';
import type { Signal } from '@builder.io/qwik';
import { type LogType } from '~/@types/uecapabilityparser';
import {
  getLogTypeHelpFile,
  getLogTypeHelpTextArea,
  getLogTypeOption,
  getSupportedLogTypeOptions,
} from '~/helpers/logtypes';
import { detectInputs, READ_SIZE, type Detection } from '~/helpers/input-type';
import { getInputWarning } from '~/helpers/input-warning';
import { markdownToHtml } from '~/helpers/alert';

interface Props {
  submitting: Signal<boolean>;
  prefix: string;
  supportedLogs?: LogType[];
}

export default component$((props: Props) => {
  const prefix = props.prefix;
  const submitting = props.submitting;
  const defaultType = 'H';
  const type = useSignal(defaultType);
  const supLogs = props.supportedLogs ?? [];
  const options = getSupportedLogTypeOptions(supLogs);
  const supportedTypes = options.map((it) => it.value);
  // A type chosen by the user is never replaced, there's only a warning
  const isManualType = useSignal(false);
  const isDetectedType = useSignal(false);
  // Files and text can both be there, only the files are sent
  const detections = useStore<{ file?: Detection; text?: Detection }>({});
  const lastCall = useStore({ file: 0, text: 0 });
  const detection = detections.file ?? detections.text;

  const onInputs = $(async (source: 'file' | 'text', files: File[]) => {
    const call = ++lastCall[source];
    const inputs = files.filter((it) => it.size > 0);
    const result = inputs.length ? await detectInputs(inputs) : undefined;
    // The input has changed in the meantime
    if (call !== lastCall[source]) return;
    detections[source] = result;
    if (isManualType.value) return;

    const current = detections.file ?? detections.text;
    // Not from the render: the list arrives after the first one
    const supported = getSupportedLogTypeOptions(props.supportedLogs ?? []);
    const detected = current?.types.find((type) =>
      supported.some((it) => it.value === type),
    );
    isDetectedType.value = detected !== undefined;
    if (detected) type.value = detected;
    // Without inputs, don't keep a type that the user hasn't chosen
    if (!current) type.value = defaultType;
  });

  const warning =
    detection &&
    getInputWarning(detection, type.value, supportedTypes, !detections.file);

  return (
    <>
      <SelectInput
        label="Log Type"
        options={options}
        name={`${prefix}type`}
        disabled={submitting.value}
        selectedValue={type.value}
        onInput$={async (value) => {
          type.value = value;
          isManualType.value = true;
          isDetectedType.value = false;
        }}
      />
      {prefix === '0-' && options.some((it) => it.value === 'P') && (
        <p class="mt-2 text-sm text-gray-600">
          PCAPNG captures and some baseband traces are supported through{' '}
          <a
            class="underline"
            href={import.meta.env.PUBLIC_PREPROCESSOR_URL}
            target="_blank"
            rel="noreferrer"
          >
            preprocessor
          </a>
          : it converts them to PCAP and can also reduce the size of large logs.
        </p>
      )}
      {type.value === 'N' && (
        <p class="mt-2 text-sm text-gray-600">
          For Efira, upload the real UE capability, not the preprocessed one.
        </p>
      )}
      {isDetectedType.value && (
        <p
          role="status"
          class="mt-2 border-2 border-solid border-green-600 bg-green-50 p-2 text-sm"
        >
          Log type detected from the input, change it if it's wrong.
        </p>
      )}
      {warning && (
        <p
          role="alert"
          class="mt-2 border-2 border-solid border-yellow-500 bg-yellow-50 p-2 text-sm [&_a]:underline"
          dangerouslySetInnerHTML={markdownToHtml(warning)}
        />
      )}
      <TextInput
        label="Description"
        placeholder="Enter a description. The description will be saved if store is enabled"
        name={`${prefix}description`}
      />
      <InputFile
        label={getLogTypeHelpFile(type.value)}
        name={`${prefix}inputFile`}
        multiple={getLogTypeOption(type.value)?.multiInput ?? false}
        disabled={submitting.value}
        onFiles$={(files) => onInputs('file', files)}
      />
      <TextArea
        label={getLogTypeHelpTextArea(type.value)}
        placeholder="Paste the log content"
        name={`${prefix}inputText`}
        onText$={(text) =>
          onInputs('text', [new File([text.slice(0, READ_SIZE)], '')])
        }
        halfHeight={type.value == 'H'}
        disabled={submitting.value}
      />
      <InputFile
        label="Attach a file containing the UE MRDC Capability hexdump"
        name={`${prefix}inputENDCFile`}
        disabled={submitting.value}
        hidden={type.value != 'H'}
      />
      <TextArea
        label={getLogTypeHelpTextArea(type.value)}
        placeholder="Paste the log content"
        name={`${prefix}inputENDCText`}
        disabled={submitting.value}
        halfHeight={true}
        hidden={type.value != 'H'}
      />
      <InputFile
        label="Attach a file containing the UE NR Capability hexdump"
        name={`${prefix}inputNRFile`}
        disabled={submitting.value}
        hidden={type.value != 'H'}
      />
      <TextArea
        label={getLogTypeHelpTextArea(type.value)}
        placeholder="Paste the log content"
        name={`${prefix}inputNRText`}
        disabled={submitting.value}
        halfHeight={true}
        hidden={type.value != 'H'}
      />
    </>
  );
});
