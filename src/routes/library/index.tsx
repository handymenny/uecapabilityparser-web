import {
  $,
  Resource,
  component$,
  useResource$,
  useSignal,
  useVisibleTask$,
} from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { isServer } from '@builder.io/qwik/build';
import axios from 'axios';
import type { LibraryIndex } from '~/@types/uecapabilityparser';
import LibraryGrid from '~/components/grid/libraryGrid';
import Title from '~/components/header/title';
import Alert from '~/components/modal/alert';
import CircleSpinner from '~/components/spinner/circle-spinner';
import { AlertException, markdownToHtml } from '~/helpers/alert';
import { getWordTypes } from '~/helpers/description';
import { Endpoints } from '~/helpers/endpoints';
import { getLibraryItems } from '~/helpers/library';

export default component$(() => {
  const documentReady = useSignal(false);

  const getList = $(async () => {
    const url = Endpoints.STORE + 'list';

    try {
      // In parallel with the list, that needs them
      getWordTypes();
      const response = await axios.get(url);
      return getLibraryItems(response.data as LibraryIndex);
    } catch (err: any) {
      throw new AlertException(err);
    }
  });

  const resultData = useResource$(({ track }) => {
    track(() => {
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      documentReady.value;
    });
    if (isServer) return;
    return getList();
  });

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    () => {
      documentReady.value = true;
    },
    { strategy: 'document-ready' },
  );

  const spinner = <CircleSpinner centered={true} />;
  const showAlert = useSignal<boolean>(false);
  const alertMessage = useSignal<string>('');

  return (
    <>
      <Title text="Library" />
      <div class={'flex flex-1 flex-col'}>
        <Resource
          value={resultData}
          onPending={() => spinner}
          onResolved={(data) => {
            if (data == null) {
              return spinner;
            } else {
              return <LibraryGrid data={data} searchId="library" />;
            }
          }}
          onRejected={(error) => {
            showAlert.value = true;
            alertMessage.value = markdownToHtml(error.message);
            return <></>;
          }}
        />
        <Alert title="Error" show={showAlert}>
          <p dangerouslySetInnerHTML={alertMessage.value} />
        </Alert>
      </div>
    </>
  );
});

export const head: DocumentHead = {
  title: 'Library - UE Capability Parser Web',
  meta: [
    {
      name: 'description',
      content: 'Library - UE Capability Parser Web',
    },
  ],
};
