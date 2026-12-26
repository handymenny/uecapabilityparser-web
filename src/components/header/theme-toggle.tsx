import { $, component$ } from '@builder.io/qwik';
import { MoonIcon, SunIcon } from 'qwik-feather-icons';
import { THEME_STORAGE_KEY } from '~/helpers/theme';

export default component$(() => {
  const toggle = $(() => {
    const root = document.documentElement;
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage is disabled, the choice lasts until the page is reloaded
    }
  });

  // The icons are switched by CSS, the theme is known before the app starts
  return (
    <button
      type="button"
      class="theme-toggle text-xl text-white focus:ring-3 focus:ring-gray-400 focus:outline-hidden"
      title="Toggle dark mode"
      aria-label="Toggle dark mode"
      onClick$={toggle}
    >
      <MoonIcon class="dark:hidden" />
      <SunIcon class="hidden dark:block" />
    </button>
  );
});
