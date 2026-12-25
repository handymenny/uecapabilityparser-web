import { $, component$, useSignal, useStore } from '@builder.io/qwik';
import SelectInput from '~/components/inputs/select-input';
import TextArea from '~/components/inputs/text-area';
import InputFile from '~/components/inputs/input-file';
import TextInput from '~/components/inputs/text-input';
import type { Signal } from '@builder.io/qwik';
import { type LogType } from '~/@types/uecapabilityparser';
import {
  autoType,
  findSupportedType,
  getLogTypeHelpFile,
  getLogTypeHelpTextArea,
  getLogTypeOption,
  getSupportedLogTypeOptions,
} from '~/helpers/logtypes';
import { detectInputs, READ_SIZE, type Detection } from '~/helpers/input-type';
import { getInputWarning } from '~/helpers/input-warning';
import { markdownToHtml } from '~/helpers/alert';
import {
  getDescriptionError,
  getDescriptionHint,
  missingDescriptionHint,
} from '~/helpers/description';

interface Props {
  submitting: Signal<boolean>;
  prefix: string;
  supportedLogs?: LogType[];
}

export default component$((props: Props) => {
  const prefix = props.prefix;
  const submitting = props.submitting;
  const type = useSignal(autoType);
  const descriptionError = useSignal<string>();
  const descriptionHint = useSignal<string>();
  const hintTimer = useSignal<number>();
  const lastDescription = useSignal('');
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
    const supportedLogs = props.supportedLogs ?? [];
    const detected = findSupportedType(current?.types ?? [], supportedLogs);
    isDetectedType.value = detected !== undefined;
    type.value = detected ?? autoType;
  });

  // Only when there's a log, not as soon as the form is opened
  const isDescriptionMissing = !!detection && !lastDescription.value.trim();

  const warning =
    detection &&
    getInputWarning(detection, type.value, supportedTypes, !detections.file);

  return (
    <>
      <SelectInput
        label="Log Type"
        options={[{ value: autoType, label: 'Automatic' }, ...options]}
        name={`${prefix}type`}
        disabled={submitting.value}
        selectedValue={type.value}
        onInput$={async (value) => {
          type.value = value;
          isManualType.value = value !== autoType;
          isDetectedType.value = false;
        }}
      />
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
        placeholder="E.g. device model, firmware version, carrier"
        name={`${prefix}description`}
        error={descriptionError.value}
        hint={
          isDescriptionMissing ? missingDescriptionHint : descriptionHint.value
        }
        onText$={async (text) => {
          lastDescription.value = text;
          descriptionHint.value = undefined;
          // Wait for the end of the typing
          window.clearTimeout(hintTimer.value);
          hintTimer.value = window.setTimeout(async () => {
            const hint = await getDescriptionHint(text);
            if (text === lastDescription.value) descriptionHint.value = hint;
          }, 1500);

          const error = await getDescriptionError(text);
          // The text can change in the meantime
          if (text === lastDescription.value) descriptionError.value = error;
        }}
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
