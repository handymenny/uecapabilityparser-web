import { component$ } from '@builder.io/qwik';
import type { PropFunction, Signal } from '@builder.io/qwik';
import Alert from './alert';
import Button from '~/components/inputs/button';
import { markdownToHtml } from '~/helpers/alert';
import type { FormWarning } from '~/helpers/input-warning';

interface Props {
  show: Signal<boolean>;
  warnings: FormWarning[];
  onConfirm$: PropFunction<() => void>;
}

export default component$(({ show, warnings, onConfirm$ }: Props) => {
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
      <div class="flex gap-x-4 dark:[&_button]:bg-zinc-700">
        <Button
          type="button"
          label="Go back"
          onClick$={() => {
            show.value = false;
          }}
        />
        <Button
          type="button"
          label="Submit anyway"
          onClick$={() => {
            show.value = false;
            onConfirm$();
          }}
        />
      </div>
    </Alert>
  );
});
