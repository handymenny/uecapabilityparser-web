import {
  $,
  component$,
  useSignal,
  useOnDocument,
  useOnWindow,
  useVisibleTask$,
} from '@builder.io/qwik';
import Cell from '~/components/grid/cell';
import { PlusCircleIcon } from 'qwik-feather-icons';
import Search from '../search/search';
import type { LibraryItem } from '~/helpers/library';
import { initializeFuzzySearcher, searchFuzzyLibrary } from '~/helpers/search';
import { sleep } from '~/helpers/sleep';
import ButtonLink from '../inputs/button-link';

interface Props {
  data: LibraryItem[];
  searchId: string;
  advancedSearchMode?: boolean;
}

export default component$(({ data, searchId, advancedSearchMode }: Props) => {
  const getUrl = (item: LibraryItem) => {
    const multi = 'indexLineIds' in item;
    const path = multi ? '/view/multi/' : '/view/';
    return `${path}?id=${item.id}`;
  };

  const searchValue = useSignal('');
  const searchTimer = useSignal<number>();
  const filteredData = useSignal<LibraryItem[]>(data);
  const total = data.length;
  const count = useSignal<number>(Math.min(total, 60));
  const scrollData = useSignal<{
    scrollHeigth: number;
    clientHeigth: number;
    clientWidth: number;
  }>();

  const updateSearch = $(() => {
    const value = searchValue.value;
    filteredData.value =
      value.trim().length == 0 ? data : searchFuzzyLibrary(searchId, value);
  });

  const bumpCount = $((doc: Document) => {
    const el = doc.scrollingElement;
    if (el == null) return false;

    const newScrollData = {
      scrollHeigth: el.scrollHeight,
      clientHeigth: el.clientHeight,
      clientWidth: el.clientWidth,
    };

    if (newScrollData == scrollData.value) return false;

    const scrollAbs = el.clientHeight + el.scrollTop;
    const scrollRel = scrollAbs / el.scrollHeight;
    if (scrollRel > 0.85 && count.value < total) {
      scrollData.value = newScrollData;
      count.value = Math.min(total, count.value + 60);
      return true;
    }
    return false;
  });

  useOnDocument(
    'scroll',
    $((e) => {
      const doc = e.target as Document;
      bumpCount(doc);
    }),
  );

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(async () => {
    // Now the first items are visible. A search made before the end has only
    // some of the results, so repeat it.
    initializeFuzzySearcher(
      searchId,
      ['description', 'timestamp', 'logTypes'],
      data,
    ).then(() => updateSearch());

    while (await bumpCount(document)) {
      await sleep(200);
    }
  });

  useOnWindow(
    'resize',
    $(async () => {
      while (await bumpCount(document)) {
        await sleep(200);
      }
    }),
  );

  return (
    <div class={'mx-auto w-full max-w-page'}>
      <div class="flex flex-wrap-reverse gap-x-4 sm:flex-nowrap">
        {advancedSearchMode == true || (
          <div class={'w-full sm:w-auto'}>
            <ButtonLink
              href="/library/advancedsearch/"
              label="Advanced Search"
            />
          </div>
        )}
        <Search
          placeholder={'Search logs'}
          hidden={false}
          disabled={false}
          onText$={(value: string) => {
            searchValue.value = value;
            // Don't search at every change, e.g. while a key is held down
            clearTimeout(searchTimer.value);
            searchTimer.value = window.setTimeout(() => updateSearch(), 150);
          }}
        />
      </div>
      <div
        class={
          'grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 3xl:grid-cols-6 4xl:grid-cols-8'
        }
      >
        {advancedSearchMode == true || (
          <Cell
            label={'Add New'}
            url={'/parser'}
            Icon={PlusCircleIcon}
            inverted={true}
          />
        )}
        {filteredData.value.slice(0, count.value)?.map((item) => (
          <Cell
            key={item.id}
            multilineLabel={item.description}
            label={new Date(item.timestamp).toLocaleString().replace(', ', ' ')}
            logTypes={item.logTypes}
            url={getUrl(item)}
          />
        ))}
      </div>
    </div>
  );
});
