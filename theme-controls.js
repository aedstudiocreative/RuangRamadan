(() => {
  'use strict';
  const PUBLIC_URL = new URL('/downloads/Ruang-Ramadan.apk', window.location.origin).href;
  const KEY = 'ruang-ramadan-theme-v1';
  const doc = document.documentElement;
  const copyDialog = document.getElementById('share-link-dialog');
  const toastEl = document.getElementById('toast');
  const releaseInput = document.getElementById('release-copy-input');
  if (releaseInput) releaseInput.value = PUBLIC_URL;
  let toastTimer;
  function notify(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4200);
  }
  function updateControls() {
    const mode = doc.dataset.theme === 'light' ? 'light' : 'dark';
    document.querySelectorAll('[data-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === mode));
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = mode === 'light' ? '#f7faf9' : '#071c1c';
  }
  document.querySelectorAll('[data-theme-choice]').forEach(button => {
    button.addEventListener('click', () => {
      doc.dataset.theme = button.dataset.themeChoice;
      updateControls();
      try { localStorage.setItem(KEY, doc.dataset.theme); }
      catch (_) { notify('Mode berubah untuk sesi ini. Penyimpanan browser tidak tersedia.'); }
    });
  });
  function open(dialog) {
    const copyright = document.getElementById('ramadan-copyright').textContent;
    dialog.querySelector('.dialog-copyright').textContent = copyright;
    dialog.showModal();
  }
  document.getElementById('apk-shortcut').addEventListener('click', () => {
    const target = document.getElementById('app-actions');
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
    target.querySelector('[data-apk-download]').focus({ preventScroll: true });
  });
  async function copyPublicLink() {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('clipboard unavailable');
    await navigator.clipboard.writeText(PUBLIC_URL);
  }
  async function shareAPK() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Ruang Ramadan 1.3.6', text: 'Ruang Ramadan 1.3.6 untuk Android. Memerlukan koneksi internet.', url: PUBLIC_URL });
        return;
      } catch (error) { if (error.name === 'AbortError') return; }
    }
    try { await copyPublicLink(); notify('Tautan unduhan APK disalin.'); }
    catch (_) {
      open(copyDialog);
      const input = document.getElementById('release-copy-input');
      input.focus(); input.select();
    }
  }
  document.querySelectorAll('[data-apk-share]').forEach(button => button.addEventListener('click', shareAPK));
  document.getElementById('copy-public-link').addEventListener('click', async () => {
    try { await copyPublicLink(); copyDialog.close(); notify('Tautan unduhan APK disalin.'); }
    catch (_) {
      const input = document.getElementById('release-copy-input'); input.focus(); input.select();
      document.getElementById('manual-copy-hint').textContent = 'Tekan lama atau salin teks terpilih secara manual.';
    }
  });
  [copyDialog].forEach(dialog => {
    dialog.querySelectorAll('[data-close-preview-dialog]').forEach(button => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  });
  updateControls();
})();
