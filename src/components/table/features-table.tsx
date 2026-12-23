import { component$ } from '@builder.io/qwik';
import type { Capabilities } from '~/@types/uecapabilityparser';
import { getFeatures } from '~/helpers/features';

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
      <summary class="mt-10 text-xl font-bold">{title}</summary>
      {groups.map((group) => (
        <details key={group.title} open={true} class="ml-3">
          <summary class="mt-5 text-[1.2rem]/7 font-bold">
            {group.title}
          </summary>
          <table class="w-full table-auto border-collapse border border-gray-500 text-left">
            <tbody class="align-text-top">
              {group.features.map(({ label, values }) => (
                <tr key={label}>
                  <th class="w-2/5 border-collapse border border-gray-500 p-1.5 sm:w-72">
                    {label}
                  </th>
                  <td
                    class={
                      'border-collapse border border-gray-500 p-1.5' +
                      (values.length === 0 ? ' text-gray-500' : '')
                    }
                  >
                    {values.length === 0
                      ? 'Not supported'
                      : values.map((it) => <div key={it}>{it}</div>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ))}
    </details>
  );
});
