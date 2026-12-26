import {
  component$,
  type PropFunction,
  type Signal,
  useComputed$,
} from '@builder.io/qwik';
import { Pagination } from '@qwik-ui/headless';
import { ChevronRightIcon, ChevronLeftIcon } from 'qwik-feather-icons';
import SelectInput from '../inputs/select-input';

interface Props {
  totalPages: Signal<number>;
  selectedPage: Signal<number>;
  combosPerPage: Signal<number>;
  onCombosPerPageChange$: PropFunction<(combosPerPage: number) => void>;
  onPageChange$: PropFunction<(page: number) => void>;
}

export default component$(
  ({
    totalPages,
    selectedPage,
    combosPerPage,
    onPageChange$,
    onCombosPerPageChange$,
  }: Props) => {
    const options = [
      { label: '25', value: '25' },
      { label: '50', value: '50' },
      { label: '100', value: '100' },
      { label: 'Unlimited', value: '-1' },
    ];

    const hidePrev = useComputed$(() => selectedPage.value == 1);
    const hideNext = useComputed$(() => selectedPage.value == totalPages.value);

    return (
      <>
        <div class={'my-2'}>
          <span class="block text-center text-base sm:inline">Combos/Page</span>
          <SelectInput
            class="inline-flex! flex-row-reverse! py-1 align-middle sm:ml-4 sm:py-0"
            selectClass={'border-black! dark:border-zinc-600!'}
            labelClass={'hidden'}
            label={'Combos/Page'}
            options={options}
            selectedValue={combosPerPage.value.toString()}
            onInput$={async (page: string) => {
              onCombosPerPageChange$(parseInt(page));
              (document.activeElement as HTMLElement)?.blur();
            }}
          />
        </div>
        <div class={'my-2'}>
          <span class="block text-center text-base sm:inline sm:text-left">
            Pages
          </span>
          <Pagination
            selectedPage={selectedPage.value}
            totalPages={totalPages.value}
            siblingCount={1}
            onPageChange$={async (page: any) => {
              onPageChange$(page);
              (document.activeElement as HTMLElement)?.blur();
            }}
            customArrowTexts={{ previous: '', next: '' }}
            class="p-1 sm:inline"
            defaultClass="align-middle -mx-px box-content min-w-6 min-h-7 border-2 border-solid border-black dark:border-zinc-600 bg-white dark:bg-zinc-800 p-1 text-black dark:text-zinc-50 outline-hidden hover:font-bold focus:ring-2 focus:ring-inset focus:ring-gray-400 active:font-bold active:ring-0"
            selectedClass="bg-black! dark:bg-zinc-600! text-white hover:font-normal!"
            dividerClass="hidden"
            prevButtonClass="align-middle p-1 ml-[2.5px] min-w-6 min-h-7 box-content outline-hidden focus:ring-2 focus:ring-offset-[-0.15px] focus:ring-gray-400 active:ring-0"
            nextButtonClass="align-middle p-1 mr-[2.5px] min-w-6 min-h-7 box-content outline-hidden focus:ring-2 focus:ring-offset-[-0.15px] focus:ring-gray-400 active:ring-0"
          >
            <ChevronLeftIcon
              q:slot="prefix"
              class={
                hidePrev.value ? undefined : 'hover:stroke-2 active:stroke-2'
              }
              size={24}
              strokeWidth={1.3}
              color={hidePrev.value ? 'rgb(106, 112, 129)' : undefined}
            />
            <ChevronRightIcon
              q:slot="suffix"
              class={
                hideNext.value ? undefined : 'hover:stroke-2 active:stroke-2'
              }
              size={24}
              strokeWidth={1.3}
              color={hideNext.value ? 'rgb(106, 112, 129)' : undefined}
            />
          </Pagination>
        </div>
      </>
    );
  },
);
