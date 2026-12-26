const e="theme",t=`(() => {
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
      saved = localStorage.getItem('${e}');
    } catch {}
    root.dataset.theme = saved || (media.matches ? 'dark' : 'light');
  };
  media.addEventListener('change', apply);
  apply();
})();`;export{e as T,t};
