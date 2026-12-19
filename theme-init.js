(() => {
  'use strict';
  let theme = 'dark';
  try {
    const saved = localStorage.getItem('ruang-ramadan-theme-v1');
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch (_) {}
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'light' ? '#f7faf9' : '#071c1c';
})();
