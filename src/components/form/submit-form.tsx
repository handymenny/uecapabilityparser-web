import { $, component$, useSignal, useVisibleTask$ } from '@builder.io/qwik';
import Button from '~/components/inputs/button';
import type { LogType, Capabilities } from '~/@types/uecapabilityparser';
import { isServer } from '@builder.io/qwik/build';
import FormInput from './form-input';
import MulticapabilityView from '../viewer/multicapability-view';
import CircleSpinner from '../spinner/circle-spinner';
import Title from '../header/title';
import { StatusHelper } from '~/helpers/status';
import { submitMultiPart } from '~/helpers/submit';
import { getFormWarnings } from '~/helpers/input-warning';
import { getSupportedLogTypeOptions } from '~/helpers/logtypes';
import ConfirmWarnings from '../modal/confirm-warnings';
import { AlertException } from '~/helpers/alert';
import AnnoyingMessage from '../modal/annoying-message';
import { getDescriptionError, scoreDescription } from '~/helpers/description';

const isPowerOfBase = (num: number, base: number): boolean => {
  if (num <= 0 || base <= 1) return false;
  const lnBase = Math.log(base);
  const log = Math.log(num) / lnBase;
  const rounded = Math.round(log);

  return num == Math.pow(base, rounded);
};

export default component$(() => {
  const annoyingAlertBase = import.meta.env.PUBLIC_ANNOYING_ALERT_EXP_BASE ?? 0;
  const annoyingAlertTimer = import.meta.env.PUBLIC_ANNOYING_ALERT_TIMER ?? 0;
  const annoyingAlertThreshold =
    import.meta.env.PUBLIC_ANNOYING_ALERT_THRESHOLD ?? 0;
  const resultData = useSignal<Capabilities[] | undefined>(undefined);
  const resultGroupDescription = useSignal<string | undefined>(undefined);
  const submitting = useSignal(false);
  const count = useSignal(1);
  const supportedLogTypes = useSignal<LogType[]>([]);
  const showAnnoyingAlert = useSignal(false);
  const formRef = useSignal<HTMLFormElement>();
  const checking = useSignal(false);
  const showWarnings = useSignal(false);
  const warnings = useSignal<string[]>([]);

  const showAnnoyingAlertFun = $((description?: string) => {
    const counter = localStorage.getItem('parsedCapabilitiesCounter') ?? '0';
    let counterInt = parseInt(counter);
    if (isNaN(counterInt)) counterInt = 0;
    counterInt++;
    localStorage.setItem('parsedCapabilitiesCounter', counterInt.toString());

    setTimeout(() => {
      const scoreBelowThreshold =
        scoreDescription(description ?? '') < annoyingAlertThreshold;
      const counterTrigger =
        counterInt > 1 && isPowerOfBase(counterInt, annoyingAlertBase);
      if (scoreBelowThreshold || counterTrigger) {
        if (scoreBelowThreshold) {
          console.warn("Bad quality description... Let's annoy the user!");
        }
        showAnnoyingAlert.value = true;
      }
    }, annoyingAlertTimer);
  });

  const submitFun = $(async (form: HTMLFormElement) => {
    if (submitting.value) return;
    resultData.value = undefined;
    submitting.value = true;
    try {
      const isMultiPartSupported = await StatusHelper.isMultiPartSupported();

      if (!isMultiPartSupported) {
        throw 'This UE Capability Parser version is not supported';
      }

      const url = '/view/multi/?id=';
      const result = await submitMultiPart(form, count.value);
      const id = result.id;
      const capList = result.capabilitiesList ?? [];
      const groupDescription = result.description;

      if (!isServer && id != null) {
        history.pushState({}, '', url + id);
        window.addEventListener(
          'popstate',
          () => {
            resultData.value = undefined;
            resultGroupDescription.value = undefined;
            submitting.value = false;
          },
          { once: true },
        );

        if (!!annoyingAlertBase || !!annoyingAlertThreshold) {
          showAnnoyingAlertFun(groupDescription);
        }
      }

      submitting.value = false;
      resultData.value = capList;
      resultGroupDescription.value = groupDescription;
    } catch (error: any) {
      submitting.value = false;
      throw new AlertException(error);
    }
  });

  const checkAndSubmit = $(async (_: any, form: HTMLFormElement) => {
    // Already submitted, e.g. with a double click
    if (checking.value) return;
    // Checked before the warnings, as it can't be submitted anyway
    const formData = new FormData(form);
    for (let index = 0; index < count.value; index++) {
      const description = formData.get(`${index}-description`) as string;
      const error = getDescriptionError(description);
      if (error) {
        const prefix = count.value > 1 ? `Log ${index + 1}: ` : '';
        throw new AlertException(prefix + error);
      }
    }
    checking.value = true;
    const supportedTypes = getSupportedLogTypeOptions(
      supportedLogTypes.value,
    ).map((it) => it.value);

    try {
      warnings.value = await getFormWarnings(form, count.value, supportedTypes);
    } catch (error) {
      // The check must never prevent the upload
      console.error(error);
      warnings.value = [];
    }
    checking.value = false;
    if (warnings.value.length > 0) {
      showWarnings.value = true;
    } else {
      await submitFun(form);
    }
  });

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    async () => {
      supportedLogTypes.value = await StatusHelper.getSupportedLogs();
    },
    { strategy: 'document-ready' },
  );

  return (
    <>
      <div
        class={
          submitting.value || resultData.value !== undefined ? 'hidden' : ''
        }
      >
        <Title text="Parser" addClasses="mb-4" />
        <div class="-my-4 flex flex-1 flex-col">
          <form
            class={'m-auto w-full max-w-2xl'}
            autocomplete="off"
            preventdefault:submit
            ref={formRef}
            onSubmit$={checkAndSubmit}
          >
            {[...Array(count.value).keys()].map((value) => (
              <FormInput
                key={value}
                prefix={`${value}-`}
                submitting={submitting}
                supportedLogs={supportedLogTypes.value}
              />
            ))}

            <div class="flex flex-wrap gap-x-4">
              <Button
                type="button"
                label="Remove"
                hidden={count.value < 2}
                onClick$={async () => {
                  if (count.value > 1) {
                    count.value--;
                  }
                }}
              />
              <Button
                type="button"
                label="Add"
                onClick$={async () => {
                  count.value++;
                }}
              />
              <div class={(count.value > 1 && 'min-w-full') || 'flex-1'}>
                <Button type="submit" label="Submit" />
              </div>
            </div>
          </form>
        </div>
      </div>
      {resultData.value == undefined && submitting.value && (
        <div class="flex flex-1 flex-col">
          <CircleSpinner centered={true} />
        </div>
      )}
      {resultData.value !== undefined && !submitting.value && (
        <>
          <Title text="View" />
          <MulticapabilityView
            capabilitiesList={resultData.value}
            groupDescription={resultGroupDescription.value}
          />
        </>
      )}

      <ConfirmWarnings
        show={showWarnings}
        warnings={warnings.value}
        onConfirm$={async () => {
          if (formRef.value) await submitFun(formRef.value);
        }}
      />
      {(!!annoyingAlertBase || !!annoyingAlertThreshold) && (
        <AnnoyingMessage show={showAnnoyingAlert} />
      )}
    </>
  );
});
