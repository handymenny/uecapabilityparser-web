import { component$, useVisibleTask$, useSignal } from '@builder.io/qwik';
import { Link } from '@builder.io/qwik-city';
import { InfoIcon } from 'qwik-feather-icons';
import { StatusHelper } from '~/helpers/status';
import ThemeToggle from './theme-toggle';

export default component$(() => {
  const getUrlFromVersion = (version: string) => {
    const url = import.meta.env.PUBLIC_REPO_URL;
    if (version.startsWith('nightly-')) {
      return url + 'releases/tag/' + version;
    }
    if (version.startsWith('commit@')) {
      return url + 'commit/' + version.split('@')[1];
    }
    if (version.match(/\d+.\d+.\d+/)) {
      return url + 'releases/tag/v' + version;
    }
    return url;
  };

  const getShortVersion = (version: string) => {
    if (version.startsWith('nightly-')) {
      return version.substring(8).replace(/-/g, '');
    }
    if (version.startsWith('commit@')) {
      return version.substring(7);
    }

    return version;
  };

  const version = useSignal<string | undefined>(undefined);

  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(
    async () => {
      version.value = await StatusHelper.getVersion();
    },
    { strategy: 'document-ready' },
  );

  const credit = import.meta.env.PUBLIC_CREDIT;
  const creditUrl = import.meta.env.PUBLIC_CREDIT_URL;

  const versionLink = (css = '') =>
    version.value !== undefined && (
      <a
        class={`hover:underline active:underline ${css}`}
        target="_blank"
        href={getUrlFromVersion(version.value)}
      >
        {getShortVersion(version.value)}
      </a>
    );
  const creditLink = (css = '') =>
    credit && (
      <a
        class={`text-white hover:underline active:underline ${css}`}
        href={creditUrl}
        target="_blank"
      >
        {credit}
      </a>
    );
  const hasInfo = version.value !== undefined || !!credit;

  return (
    <header class="flex items-center justify-between gap-x-3 bg-black px-5 py-2 dark:bg-zinc-950">
      <div>
        <Link
          class="text-xl text-white hover:underline active:underline"
          href="/"
          title="UE Capability Parser"
        >
          UE Capability Parser
        </Link>
        <span class="max-sm:hidden">
          {versionLink('ml-0.5 align-super text-sm text-gray-300')}
        </span>
      </div>
      <div class="flex items-center gap-x-3">
        <span class="max-sm:hidden">{creditLink('text-xl')}</span>
        {/* Small screens have no room for the version and the credit */}
        {hasInfo && (
          <>
            <button
              type="button"
              class="text-white focus:ring-3 focus:ring-gray-400 focus:outline-hidden sm:hidden"
              title="Info"
              aria-label="Info"
              popovertarget="header-info"
            >
              <InfoIcon />
            </button>
            <div
              id="header-info"
              popover="auto"
              class="fixed inset-auto top-12 right-5 max-w-[calc(100vw-2.5rem)] border-2 border-solid border-gray-500 bg-black px-4 py-2 text-white sm:hidden dark:border-zinc-600 dark:bg-zinc-950"
            >
              {version.value !== undefined && (
                <p class="my-1">Version {versionLink()}</p>
              )}
              {credit && <p class="my-1">{creditLink()}</p>}
            </div>
          </>
        )}
        <ThemeToggle />
      </div>
    </header>
  );
});
