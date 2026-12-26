export const THEME_STORAGE_KEY = 'theme';

/**
 * Sets data-theme on <html>: the saved choice, else the system setting.
 * It runs in the head to avoid a flash of the wrong theme.
 *
 * A custom.css can force one of the two themes with
 * `:root { --custom-theme: light; }` or `:root { --custom-theme: dark; }`.
 */
export const themeScript = `(() => {
  const root = document.documentElement;
  const forced = getComputedStyle(root).getPropertyValue('--custom-theme').trim();
  if (forced === 'light' || forced === 'dark') {
    root.dataset.theme = forced;
    root.dataset.themeLocked = '';
    return;
  }
  const media = matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    let saved;
    try {
      saved = localStorage.getItem('${THEME_STORAGE_KEY}');
    } catch {}
    root.dataset.theme = saved || (media.matches ? 'dark' : 'light');
  };
  media.addEventListener('change', apply);
  apply();
})();`;
