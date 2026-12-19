'use strict';
window.RamadanDoa = (() => {
  const catalogs = {
    harian: { label: 'Doa harian', file: 'harian', icon: 'doa-hands' },
    dzikir: { label: 'Dzikir harian', file: 'dzikir', icon: 'tasbih' },
    asma: { label: 'Asmaul Husna', file: 'asmaul-husna', icon: 'spark' }
  };
  const API_URL = 'https://equran.id/api/doa';
  const API_DOC_URL = 'https://equran.id/apidev/doa';
  const cache = new Map();
  let category = 'harian';
  let serial = 0;
  let searchSerial = 0;
  let remotePromise = null;
  let lastResults = [];
  let resultLimit = 20;
  let lastSearchState = { apiAvailable: true, apiTotal: 0, localPrayerCount: 0, asmaCount: 0 };

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const safeUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? esc(url.href) : '#';
    } catch (_) { return '#'; }
  };
  const normal = value => String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[’'`\-]/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  const host = () => document.getElementById('doa-content');

  function dataFor(key) {
    if (!cache.has(key)) {
      const pending = fetch(`assets/doa/${catalogs[key].file}.json`, { cache: 'default' })
        .then(response => {
          if (!response.ok) throw new Error(`Konten lokal gagal dimuat (${response.status}).`);
          return response.json();
        })
        .then(data => {
          if (!data || !Array.isArray(data.items)) throw new Error('Format koleksi lokal tidak sesuai.');
          return data;
        })
        .catch(error => { cache.delete(key); throw error; });
      cache.set(key, pending);
    }
    return cache.get(key);
  }

  function remoteCatalog() {
    if (!remotePromise) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      remotePromise = fetch(API_URL, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        cache: 'default',
        signal: controller.signal
      }).then(response => {
        if (!response.ok) throw new Error(`Katalog eQuran.id merespons ${response.status}.`);
        return response.json();
      }).then(payload => {
        if (payload?.status !== 'success' || !Array.isArray(payload.data)) {
          throw new Error('Format katalog eQuran.id tidak sesuai.');
        }
        return payload;
      }).finally(() => clearTimeout(timeout)).catch(error => {
        remotePromise = null;
        throw error;
      });
    }
    return remotePromise;
  }

  function view() {
    return `<div class="intro"><span class="eyebrow">BISIKKAN HARAPAN BAIK</span><h1>Tenangkan hati.<br><em>Dekatkan diri.</em></h1><p>Doa harian, dzikir, dan nama-nama indah Allah.<br>Teks Arab &amp; terjemahan bahasa Indonesia.</p></div><div class="d-tabs" role="group" aria-label="Kategori Do’a">${Object.entries(catalogs).map(([key, item]) => `<button type="button" class="d-tab ${category === key ? 'selected' : ''}" data-doa-category="${key}" aria-pressed="${category === key}">${icon(item.icon)}<span>${item.label}</span></button>`).join('')}</div><div id="doa-content" aria-live="polite" aria-busy="true"><p class="d-caption">Menyiapkan bacaan…</p></div>`;
  }

  async function mount() {
    document.querySelectorAll('[data-doa-category]').forEach(button => {
      button.onclick = () => {
        category = button.dataset.doaCategory;
        document.querySelectorAll('[data-doa-category]').forEach(tab => {
          const selected = tab === button;
          tab.classList.toggle('selected', selected);
          tab.setAttribute('aria-pressed', String(selected));
        });
        load();
      };
    });
    await load();
  }

  async function load() {
    const token = ++serial;
    searchSerial++;
    const key = category;
    const section = host();
    if (!section) return;
    section.setAttribute('aria-busy', 'true');
    section.innerHTML = '<p class="d-caption">Memuat bacaan…</p>';
    try {
      const data = await dataFor(key);
      if (token !== serial || !host()) return;
      draw(data);
    } catch (_) {
      if (token !== serial || !host()) return;
      section.setAttribute('aria-busy', 'false');
      section.innerHTML = '<div class="d-surface d-empty"><h2>Bacaan belum dapat dimuat.</h2><p>Coba muat ulang halaman. Teks atau rujukan pengganti tidak dibuat.</p><button class="d-action" id="doa-retry" type="button">Coba lagi</button></div>';
      document.getElementById('doa-retry').onclick = load;
    }
  }

  function draw(data) {
    const section = host();
    const asma = category === 'asma';
    section.setAttribute('aria-busy', 'false');
    section.innerHTML = `<div class="d-note"><b>${asma ? '99 Asmaul Husna' : `Pilihan kurasi · ${data.items.length} bacaan`}</b><p>${asma ? 'Daftar 99 nama mengikuti NU Online, lengkap dengan teks Arab dan artinya. Urutan dan padanan arti mengikuti sumber.' : 'Daftar ini adalah pilihan untuk keseharian. Gunakan pencarian di bawah untuk menelusuri katalog Doa & Dzikir eQuran.id, tidak hanya daftar kategori yang sedang terbuka.'}</p></div><label class="field-label" for="doa-search">Cari di semua bacaan</label><input id="doa-search" type="search" autocomplete="off" aria-describedby="doa-search-hint doa-count" placeholder="Masukkan kata, tema, atau frasa…"><p id="doa-search-hint" class="d-search-note">Pencarian menelusuri katalog Doa &amp; Dzikir eQuran.id serta Asmaul Husna. Katalog daring dimuat saat Anda mencari dan memerlukan koneksi internet.</p><p id="doa-count" class="d-caption"></p><div id="doa-items" class="${asma ? 'd-asma-grid' : 'd-reading-list'}"></div><p id="doa-source" class="d-source"></p><div id="doa-more-wrap"></div>`;
    const input = document.getElementById('doa-search');
    input.oninput = () => {
      resultLimit = 20;
      if (!input.value.trim()) {
        searchSerial++;
        renderLocalList(data);
      } else {
        runGlobalSearch(input);
      }
    };
    renderLocalList(data);
  }

  function localPrayerCard(item, index, data, asma) {
    if (asma) {
      return `<article class="d-surface d-asma"><div class="d-card-head"><span class="d-number">${esc(item.id)}</span><h2>${esc(item.title)}</h2></div><p class="d-arabic" dir="rtl" lang="ar">${esc(item.arabic)}</p><p class="d-translation">${esc(item.translation)}</p></article>`;
    }
    return `<details class="d-surface d-reading" ${index === 0 ? 'open' : ''}><summary><span class="d-summary-icon">${icon(catalogs[category].icon)}</span><span>${esc(item.title)}</span><span class="d-chevron" aria-hidden="true">⌄</span></summary><div class="d-reading-content"><p class="d-arabic" dir="rtl" lang="ar">${esc(item.arabic)}</p><div class="d-meaning-label">TERJEMAHAN</div><p class="d-translation" lang="id">${esc(item.translation)}</p><p class="d-reference"><b>Rujukan:</b> ${esc(item.reference)}<br><a href="${safeUrl(item.sourceUrl || data.source.url)}" target="_blank" rel="noopener noreferrer">Lihat sumber bacaan ↗</a></p></div></details>`;
  }

  function renderLocalList(data) {
    const section = host();
    const items = document.getElementById('doa-items');
    const count = document.getElementById('doa-count');
    const source = document.getElementById('doa-source');
    const more = document.getElementById('doa-more-wrap');
    if (!section || !items || !count || !source) return;
    const asma = category === 'asma';
    items.className = asma ? 'd-asma-grid' : 'd-reading-list';
    count.textContent = `${data.items.length} ${asma ? 'nama' : 'bacaan'} tersedia pada kategori ini`;
    items.innerHTML = data.items.map((item, index) => localPrayerCard(item, index, data, asma)).join('') || '<p class="d-caption">Belum ada bacaan pada kategori ini.</p>';
    source.innerHTML = `Sumber: <a href="${safeUrl(data.source.url)}" target="_blank" rel="noopener noreferrer">${esc(data.source.name)}</a>. ${asma ? '99 entri diperiksa lengkap.' : 'Rujukan tiap bacaan ditampilkan di bawah terjemahan; tidak ada klaim tambahan tentang keutamaan atau jumlah pengulangan.'}`;
    if (more) more.innerHTML = '';
    section.setAttribute('aria-busy', 'false');
  }

  function apiRecord(item) {
    const id = String(item?.id ?? '');
    return {
      kind: 'api',
      id,
      category: String(item?.grup || 'Doa & Dzikir'),
      title: String(item?.nama || ''),
      arabic: String(item?.ar || ''),
      transliteration: String(item?.tr || ''),
      translation: String(item?.idn || ''),
      reference: String(item?.tentang || ''),
      tags: Array.isArray(item?.tag) ? item.tag.map(String) : [],
      sourceUrl: /^\d+$/.test(id) ? `https://equran.id/api/doa/${encodeURIComponent(id)}` : API_DOC_URL
    };
  }

  function localRecord(item, key) {
    return {
      kind: key === 'asma' ? 'asma' : 'local',
      id: String(item?.id ?? ''),
      category: catalogs[key].label,
      title: String(item?.title || ''),
      arabic: String(item?.arabic || ''),
      transliteration: String(item?.transliteration || ''),
      translation: String(item?.translation || ''),
      reference: String(item?.reference || ''),
      tags: [],
      sourceUrl: String(item?.sourceUrl || '')
    };
  }

  function localNumericId(id) {
    const match = String(id ?? '').match(/(\d+)\s*$/);
    return match ? String(Number(match[1])) : '';
  }

  function score(record, query, tokens) {
    const title = normal(record.title);
    const group = normal(record.category);
    const tags = normal((record.tags || []).join(' '));
    const transliteration = normal(record.transliteration);
    const translation = normal(record.translation);
    const arabic = normal(record.arabic);
    const reference = normal(record.reference);
    let value = 0;
    if (title === query) value += 100;
    else if (title.includes(query)) value += 50;
    else if (tokens.every(token => title.includes(token))) value += 30;
    if (tags.includes(query) || tokens.every(token => tags.includes(token))) value += 20;
    if (group.includes(query) || tokens.every(token => group.includes(token))) value += 12;
    if (transliteration.includes(query) || tokens.every(token => transliteration.includes(token))) value += 8;
    if (translation.includes(query) || tokens.every(token => translation.includes(token))) value += 5;
    if (arabic.includes(query) || tokens.every(token => arabic.includes(token))) value += 4;
    if (reference.includes(query) || tokens.every(token => reference.includes(token))) value += 1;
    return value;
  }

  function matches(record, tokens) {
    const haystack = normal([
      record.id, record.category, record.title, record.arabic,
      record.transliteration, record.translation, record.reference,
      ...(record.tags || [])
    ].join(' '));
    return tokens.every(token => haystack.includes(token));
  }

  function searchCard(record, index) {
    const iconName = record.kind === 'asma' ? 'spark' : /dzikir/i.test(record.category) ? 'tasbih' : 'doa-hands';
    const reference = record.reference || 'Katalog tidak mencantumkan keterangan rujukan untuk entri ini.';
    return `<details class="d-surface d-reading d-search-result" data-source-id="${esc(record.id)}" data-result-kind="${esc(record.kind)}" ${lastResults.length === 1 && index === 0 ? 'open' : ''}><summary><span class="d-summary-icon">${icon(iconName)}</span><span class="d-result-title"><small>${esc(record.category)}</small>${esc(record.title)}</span><span class="d-chevron" aria-hidden="true">⌄</span></summary><div class="d-reading-content"><p class="d-arabic" dir="rtl" lang="ar">${esc(record.arabic)}</p>${record.transliteration ? `<p class="d-transliteration" lang="id"><b>Latin:</b> ${esc(record.transliteration)}</p>` : ''}<div class="d-meaning-label">TERJEMAHAN</div><p class="d-translation" lang="id">${esc(record.translation)}</p><p class="d-reference"><b>Rujukan/keterangan:</b> ${esc(reference)}<br><a href="${safeUrl(record.sourceUrl || API_DOC_URL)}" target="_blank" rel="noopener noreferrer">Lihat sumber bacaan ↗</a></p></div></details>`;
  }

  function renderSearchResults() {
    const section = host();
    const items = document.getElementById('doa-items');
    const count = document.getElementById('doa-count');
    const source = document.getElementById('doa-source');
    const more = document.getElementById('doa-more-wrap');
    if (!section || !items || !count || !source || !more) return;
    const shown = lastResults.slice(0, resultLimit);
    items.className = 'd-search-results';
    const state = lastSearchState;
    const coverage = state.apiAvailable
      ? `${state.apiTotal} doa &amp; dzikir eQuran.id`
      : `${state.localPrayerCount} doa/dzikir offline (katalog eQuran.id belum dapat dimuat)`;
    count.innerHTML = `${lastResults.length} hasil · cakupan ${coverage} dan ${state.asmaCount} Asmaul Husna lokal${lastResults.length > shown.length ? ` · menampilkan ${shown.length} dulu` : ''}`;
    if (lastResults.length) {
      items.innerHTML = shown.map(searchCard).join('');
    } else if (state.apiAvailable) {
      items.innerHTML = '<div class="d-surface d-empty"><h2>Belum ditemukan</h2><p>Tidak ada kecocokan dalam koleksi yang tersedia. Coba kata lain. Katalog eQuran.id bukan daftar seluruh doa yang ada.</p></div>';
    } else {
      items.innerHTML = '<div class="d-surface d-empty"><h2>Katalog luas belum tersedia</h2><p>Tidak ditemukan kecocokan pada konten offline. Hubungkan internet lalu coba lagi; teks atau rujukan baru tidak dibuat.</p><button class="d-action" id="doa-retry-search" type="button">Coba muat katalog lagi</button></div>';
      document.getElementById('doa-retry-search').onclick = () => {
        remotePromise = null;
        const input = document.getElementById('doa-search');
        if (input) runGlobalSearch(input);
      };
    }
    if (lastResults.length > shown.length) {
      more.innerHTML = '<button class="d-action d-load-more" id="doa-load-more" type="button">Tampilkan 20 hasil berikutnya</button>';
      document.getElementById('doa-load-more').onclick = () => {
        resultLimit += 20;
        renderSearchResults();
      };
    } else {
      more.innerHTML = '';
    }
    source.innerHTML = `Doa &amp; dzikir: <a href="${safeUrl(API_DOC_URL)}" target="_blank" rel="noopener noreferrer">dokumentasi katalog eQuran.id</a>; teks dan keterangan mengikuti data sumber. Asmaul Husna: <a href="${safeUrl('https://nu.or.id/syariah/99-asmaul-husna-dan-artinya-1T8jl')}" target="_blank" rel="noopener noreferrer">NU Online</a>.`;
    section.setAttribute('aria-busy', 'false');
  }

  async function runGlobalSearch(input) {
    const queryText = input.value.trim();
    const query = normal(queryText);
    const tokens = query.split(/\s+/).filter(Boolean);
    const section = host();
    const count = document.getElementById('doa-count');
    const items = document.getElementById('doa-items');
    if (!section || !count || !items) return;
    if (!tokens.length) {
      searchSerial++;
      count.textContent = 'Masukkan kata atau frasa untuk mencari.';
      items.className = 'd-search-results';
      items.innerHTML = '<p class="d-caption">Ketik kata pencarian yang ingin ditemukan.</p>';
      document.getElementById('doa-source').textContent = '';
      document.getElementById('doa-more-wrap').innerHTML = '';
      section.setAttribute('aria-busy', 'false');
      return;
    }
    const token = ++searchSerial;
    const categoryToken = serial;
    section.setAttribute('aria-busy', 'true');
    count.textContent = 'Memuat koleksi untuk pencarian…';
    items.className = 'd-search-results';
    items.innerHTML = '<p class="d-caption">Mencari di katalog Doa &amp; Dzikir eQuran.id…</p>';
    document.getElementById('doa-source').textContent = '';
    document.getElementById('doa-more-wrap').innerHTML = '';

    let api = null;
    try { api = await remoteCatalog(); }
    catch (_) { api = null; }
    const localData = await Promise.all(Object.keys(catalogs).map(async key => {
      try { return [key, await dataFor(key)]; }
      catch (_) { return [key, null]; }
    }));
    if (token !== searchSerial || categoryToken !== serial || input !== document.getElementById('doa-search') || input.value.trim() !== queryText) return;

    const local = Object.fromEntries(localData);
    const results = [];
    const apiIds = new Set();
    if (api) {
      for (const item of api.data) {
        const record = apiRecord(item);
        if (!record.title && !record.arabic && !record.translation) continue;
        apiIds.add(record.id);
        results.push(record);
      }
    }

    let localPrayerCount = 0;
    for (const key of ['harian', 'dzikir']) {
      const data = local[key];
      if (!data) continue;
      localPrayerCount += data.items.length;
      for (const item of data.items) {
        const id = localNumericId(item.id);
        if (api && id && apiIds.has(id)) continue;
        results.push(localRecord(item, key));
      }
    }
    const asmaItems = local.asma?.items || [];
    for (const item of asmaItems) results.push(localRecord(item, 'asma'));

    const found = results.filter(record => matches(record, tokens));
    found.sort((a, b) => score(b, query, tokens) - score(a, query, tokens));
    lastResults = found;
    resultLimit = 20;
    lastSearchState = {
      apiAvailable: Boolean(api),
      apiTotal: api ? (Number(api.total) || api.data.length) : 0,
      localPrayerCount,
      asmaCount: asmaItems.length
    };
    renderSearchResults();
  }

  function leave() {
    serial++;
    searchSerial++;
  }

  return { view, mount, leave };
})();
