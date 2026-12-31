import {
  $,
  Resource,
  component$,
  useResource$,
  useSignal,
  useStore,
  useVisibleTask$,
} from '@builder.io/qwik';
import type { DocumentHead } from '@builder.io/qwik-city';
import { isServer } from '@builder.io/qwik/build';
import axios from 'axios';
import type {
  Criteria,
  LibraryIndex,
  Query,
} from '~/@types/uecapabilityparser';
import LibraryGrid from '~/components/grid/libraryGrid';
import Title from '~/components/header/title';
import Alert from '~/components/modal/alert';
import AdvancedsearchForm from '~/components/search/advancedsearch-form';
import CircleSpinner from '~/components/spinner/circle-spinner';
import { AlertException, markdownToHtml } from '~/helpers/alert';
import { getWordTypes } from '~/helpers/description';
import { Endpoints } from '~/helpers/endpoints';
import { getLibraryItems } from '~/helpers/library';
import { encodeFilter, parseFilter } from '~/helpers/search-link';
import { StatusHelper } from '~/helpers/status';

export default component$(() => {
  const query = useStore<Query>({ criteriaList: [] });
  /** Search of the link that opened this page */
  const linked = useSignal<Criteria[] | undefined>();
  const showAlert = useSignal<boolean>(false);
  const alertMessage = useSignal<string>('');

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    async () => {
      const filter = new URLSearchParams(window.location.search).get('filter');
      if (!filter) return;
      linked.value = await parseFilter(filter);
      if (linked.value) {
        query.criteriaList = linked.value;
      } else {
        alertMessage.value = 'The search of this link is wrong or incomplete';
        showAlert.value = true;
      }
    },
    { strategy: 'document-ready' },
  );

  const getList = $(async (query: Query) => {
    const url = Endpoints.STORE + 'list/filtered';

    try {
      const isAdvancedSearchSupported =
        await StatusHelper.isAdvancedSearchSupported();

      if (!isAdvancedSearchSupported) {
        throw 'Advanced search is not available';
      }

      // In parallel with the list, that needs them
      getWordTypes();
      const response = await axios.post(url, query);
      try {
        const filter = await encodeFilter(query.criteriaList);
        // To share the search, and to find it again after going back from a log
        history.replaceState(history.state, '', `?filter=${filter}`);
      } catch (err) {
        console.error(err);
      }
      return getLibraryItems(response.data as LibraryIndex);
    } catch (err: any) {
      if (axios.isAxiosError(err)) {
        switch (err.response?.status) {
          case 413:
          case 400:
          case 500:
            throw new AlertException('Invalid search');
          default:
            throw new AlertException(err.message);
        }
      }
      throw new AlertException(err);
    }
  });

  const resultData = useResource$(({ track }) => {
    track(() => {
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      query.criteriaList;
    });

    if (isServer) return;
    if (query.criteriaList.length == 0) return;

    return getList(query);
  });

  const spinner = <CircleSpinner centered={true} />;

  return (
    <>
      <Title text="Advanced Search" />
      <div class={'flex flex-1 flex-col'}>
        <AdvancedsearchForm
          key={linked.value ? 'linked' : 'empty'}
          query={query}
          initial={linked.value}
        />
        <Alert title="Error" show={showAlert}>
          <p dangerouslySetInnerHTML={alertMessage.value} />
        </Alert>
        {query.criteriaList.length == 0 || (
          <Resource
            value={resultData}
            onPending={() => spinner}
            onResolved={(data) => {
              if (data == null) {
                return <></>;
              } else {
                return (
                  <LibraryGrid
                    data={data}
                    advancedSearchMode={true}
                    searchId="advancedSearch"
                  />
                );
              }
            }}
            onRejected={(error) => {
              showAlert.value = true;
              alertMessage.value = markdownToHtml(error.message);
              return <></>;
            }}
          />
        )}
      </div>
    </>
  );
});

export const head: DocumentHead = {
  title: 'AdvancedSearch - UE Capability Parser Web',
  meta: [
    {
      name: 'description',
      content: 'AdvancedSearch - UE Capability Parser Web',
    },
  ],
};
