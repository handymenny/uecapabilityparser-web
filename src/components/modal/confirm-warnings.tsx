import { component$ } from '@builder.io/qwik';
import type { PropFunction, Signal } from '@builder.io/qwik';
import Alert from './alert';
import Button from '~/components/inputs/button';
import { markdownToHtml } from '~/helpers/alert';

interface Props {
  show: Signal<boolean>;
  /** Markdown */
  warnings: string[];
  onConfirm$: PropFunction<() => void>;
}

export default component$(({ show, warnings, onConfirm$ }: Props) => {
  return (
    <Alert show={show} title="Are you sure?">
      {warnings.map((it) => (
        <p
          key={it}
          class="mb-2 [&_a]:underline"
          dangerouslySetInnerHTML={markdownToHtml(it)}
        />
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
