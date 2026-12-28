import { component$ } from '@builder.io/qwik';
import type { Capabilities } from '~/@types/uecapabilityparser';
import { getFeatures, splitBands } from '~/helpers/features';
import CellActions from './cell-actions';
import SectionTitle from './section-title';

interface Props {
  capabilities?: Capabilities;
  title: string;
}

export default component$(({ capabilities, title }: Props) => {
  if (capabilities === undefined) {
    return <></>;
  }

  const groups = getFeatures(capabilities);
  if (groups.length === 0) {
    return <></>;
  }

  return (
    <details open={false}>
      <SectionTitle title={title} />
      <CellActions>
        {groups.map((group) => (
          <details key={group.title} open={true} class="ml-3">
            <summary class="mt-5 mb-1 text-[1.2rem]/7 font-bold">
              {group.title}
            </summary>
            <table class="w-full table-auto border-collapse border border-gray-500 text-left dark:border-zinc-700">
              <tbody class="align-text-top">
                {group.features.map(({ label, values, lteBands }) => (
                  <tr key={label}>
                    <th class="w-2/5 border-collapse border border-gray-500 p-1.5 sm:w-72 dark:border-zinc-700">
                      {label}
                    </th>
                    <td
                      class={
                        'border-collapse border border-gray-500 p-1.5 dark:border-zinc-700' +
                        (values.length === 0
                          ? ' text-gray-500 dark:text-zinc-400'
                          : '')
                      }
                    >
                      {values.length === 0
                        ? 'Not supported'
                        : values.map((value) => (
                            <div key={value}>
                              {splitBands(value, lteBands).map((part, i) =>
                                i % 2 === 0 ? (
                                  part
                                ) : (
                                  <span key={i} class={`B${part.match(/\d+/)}`}>
                                    {part}
                                  </span>
                                ),
                              )}
                            </div>
                          ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ))}
      </CellActions>
    </details>
  );
});
