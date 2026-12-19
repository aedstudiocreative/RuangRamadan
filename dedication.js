(() => {
  'use strict';
  const dialog = document.getElementById('dedication-dialog');
  const title = document.getElementById('dedication-title');
  const reopen = document.getElementById('dedication-reopen');
  const KEY = 'ruang-ramadan-dedication-seen-v1';
  let returnFocus = null;
  let openedInMemory = false;
  let cleanupDone = true;
  const originalAtmosphere = document.querySelector('body > .ramadan-atmosphere');
  const scenery = document.createElement('div');
  scenery.id = 'dedication-scenery';
  scenery.hidden = true;
  scenery.setAttribute('aria-hidden', 'true');
  const sceneryBase = document.createElement('div');
  sceneryBase.className = 'dedication-site-base';
  sceneryBase.style.position = 'absolute';
  scenery.appendChild(sceneryBase);
  if (originalAtmosphere) scenery.appendChild(originalAtmosphere.cloneNode(true));
  document.body.appendChild(scenery);
  function syncScenery() {
    if (scenery.hidden) return;
    // Gunakan nilai final dari cascade CSS web yang sama, bukan menebak warna.
    const bodyStyle = getComputedStyle(document.body);
    const rootStyle = getComputedStyle(document.documentElement);
    const rootIsTransparent = rootStyle.backgroundImage === 'none' && rootStyle.backgroundColor === 'rgba(0, 0, 0, 0)';
    const area = (rootIsTransparent ? document.documentElement : document.body).getBoundingClientRect();
    scenery.style.background = bodyStyle.backgroundColor;
    sceneryBase.style.background = bodyStyle.background;
    sceneryBase.style.left = `${area.left}px`;
    sceneryBase.style.top = `${area.top}px`;
    sceneryBase.style.width = `${area.width}px`;
    sceneryBase.style.height = `${area.height}px`;
  }
  new MutationObserver(syncScenery).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', syncScenery, { passive: true });
  if (typeof ResizeObserver === 'function') {
    const sizeObserver = new ResizeObserver(syncScenery);
    sizeObserver.observe(document.documentElement);
    sizeObserver.observe(document.body);
  }

  function seen() {
    try { return sessionStorage.getItem(KEY) === '1'; }
    catch (_) { return openedInMemory; }
  }
  function remember() {
    openedInMemory = true;
    try { sessionStorage.setItem(KEY, '1'); } catch (_) {}
  }
  function show(opener) {
    if (!dialog || dialog.open || typeof dialog.showModal !== 'function') return;
    returnFocus = opener && typeof opener.focus === 'function' ? opener : document.activeElement;
    cleanupDone = false;
    dialog.showModal();
    document.documentElement.classList.add('dedication-is-open');
    scenery.hidden = false;
    syncScenery();
    remember();
    title.focus({ preventScroll: true });
  }
  function finishClose() {
    if (dialog.open || cleanupDone) return;
    cleanupDone = true;
    document.documentElement.classList.remove('dedication-is-open');
    scenery.hidden = true;
    const other = document.querySelector('dialog[open]');
    const fallback = other ? other.querySelector('button,[href],[tabindex]') : document.getElementById('main');
    const target = returnFocus && returnFocus !== document.body && returnFocus.isConnected && returnFocus.getClientRects().length ? returnFocus : fallback;
    if (target) target.focus({ preventScroll: true });
  }
  function close() { if (dialog.open) dialog.close(); finishClose(); }
  dialog.querySelectorAll('[data-dedication-close]').forEach(button => button.addEventListener('click', close));
  dialog.addEventListener('close', finishClose);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  });
  if (reopen) reopen.addEventListener('click', () => show(reopen));
  requestAnimationFrame(() => {
    if (!seen() && !document.querySelector('dialog[open]')) show();
  });
})();
