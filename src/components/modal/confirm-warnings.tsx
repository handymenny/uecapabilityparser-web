import { component$, useSignal } from '@builder.io/qwik';
import type { PropFunction, Signal } from '@builder.io/qwik';
import Alert from './alert';
import Button from '~/components/inputs/button';
import CheckboxInput from '~/components/inputs/checkbox-input';
import { markdownToHtml } from '~/helpers/alert';
import type { FormWarning } from '~/helpers/input-warning';

interface Props {
  show: Signal<boolean>;
  warnings: FormWarning[];
  onConfirm$: PropFunction<(hideWarnings: boolean) => void>;
}

export default component$(({ show, warnings, onConfirm$ }: Props) => {
  const doNotShowAgain = useSignal(false);

  return (
    <Alert show={show} title="Check before submitting">
      {warnings.map((it) => (
        <div key={it.title + it.text} class="mb-3">
          <h3 class="font-bold">{it.title}</h3>
          <p
            class="[&_a]:underline"
            dangerouslySetInnerHTML={markdownToHtml(it.text)}
          />
        </div>
      ))}
      <CheckboxInput
        label="Do not show again"
        value={doNotShowAgain.value}
        onInput$={(checked) => {
          doNotShowAgain.value = checked;
        }}
      />
      <div class="mt-4 flex gap-x-4">
        <Button
          type="button"
          label="Go back"
          onClick$={() => {
            doNotShowAgain.value = false;
            show.value = false;
          }}
        />
        <Button
          type="button"
          label="Submit anyway"
          onClick$={() => {
            const hideWarnings = doNotShowAgain.value;
            doNotShowAgain.value = false;
            show.value = false;
            onConfirm$(hideWarnings);
          }}
        />
      </div>
    </Alert>
  );
});
