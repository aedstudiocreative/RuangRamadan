import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Languages,
  Library,
  List,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  fetchKitabCatalog,
  fetchKitabMetadata,
  fetchKitabPagesChunk,
  fetchKitabToc,
  getCachedTitleId,
  KitabBookEntry,
  KitabCatalog,
  KitabMetadata,
  KitabPage,
  KitabTocItem,
  translateArabicToIndonesian,
  translateTitlesBatch,
} from '../services/libraryApi';

const KITAB_BOOKMARK_KEY = 'ruang-ramadan-kitab-bookmark-v1';
const PAGE_SIZE = 30;

const DISCIPLINE_ORDER: Array<{id: string; label: string}> = [
  {id: 'all', label: 'Semua'},
  {id: 'hikmah', label: 'Ilmu Hikmah'},
  {id: 'tauhid', label: 'Tauhid & Aqidah'},
  {id: 'fikih', label: 'Fikih'},
  {id: 'ushul-fikih', label: 'Ushul Fikih'},
  {id: 'tafsir', label: 'Tafsir & Al-Qur’an'},
  {id: 'hadits', label: 'Hadits & Ilmu Hadits'},
  {id: 'nahwu', label: 'Nahwu & Sharaf'},
  {id: 'bahasa', label: 'Bahasa & Kamus'},
  {id: 'sastra', label: 'Balaghah & Sastra'},
  {id: 'tasawuf', label: 'Tasawuf & Akhlak'},
  {id: 'sejarah', label: 'Sirah & Sejarah'},
  {id: 'mantiq', label: 'Mantiq & Ilmu Lain'},
  {id: 'umum', label: 'Ensiklopedia & Umum'},
];

interface KitabBookmark {
  id: number;
  title: string;
  titleId?: string;
  groupLabel: string;
  subLabel: string;
}

interface KitabKuningViewProps {
  onToast: (msg: string) => void;
}

export function KitabKuningView({onToast}: KitabKuningViewProps) {
  const [catalog, setCatalog] = useState<KitabCatalog | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [activeGroup, setActiveGroup] = useState('all');
  const [activeSubIdx, setActiveSubIdx] = useState<number | null>(null);
  const [activeHikmahCat, setActiveHikmahCat] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [translatedTitles, setTranslatedTitles] = useState<Record<string, string>>({});

  // Reader state
  const [selectedBook, setSelectedBook] = useState<KitabBookEntry | null>(null);
  const [bookMeta, setBookMeta] = useState<KitabMetadata | null>(null);
  const [metaId, setMetaId] = useState<{title?: string; author?: string; betaka?: string}>({});
  const [toc, setToc] = useState<KitabTocItem[]>([]);
  const [tocIdMap, setTocIdMap] = useState<Record<number, string>>({});
  const [loadingTocId, setLoadingTocId] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [pages, setPages] = useState<KitabPage[]>([]);
  const [pageTransMap, setPageTransMap] = useState<
    Record<number, {body?: string; footnotes?: string; loading?: boolean; error?: boolean}>
  >({});
  const [nextByte, setNextByte] = useState(0);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [loadingBook, setLoadingBook] = useState(false);
  const [loadingMorePages, setLoadingMorePages] = useState(false);
  const [bookError, setBookError] = useState('');
  const [arabicSize, setArabicSize] = useState<'md' | 'lg' | 'xl'>('lg');
  const [showArabic, setShowArabic] = useState(true);
  const [showIdTrans, setShowIdTrans] = useState(true);
  const [copiedPageId, setCopiedPageId] = useState<number | null>(null);

  const activeBookIdRef = useRef<number | null>(null);

  const [bookmark, setBookmark] = useState<KitabBookmark | null>(() => {
    try {
      const raw = localStorage.getItem(KITAB_BOOKMARK_KEY);
      return raw ? (JSON.parse(raw) as KitabBookmark) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let active = true;
    fetchKitabCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch((err) => {
        if (active) setCatalogError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const groupCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: catalog?.totalBooks || 0,
      hikmah: catalog?.hikmahCount || 0,
    };
    for (const sub of catalog?.subcategories || []) {
      map[sub.group] = (map[sub.group] || 0) + sub.count;
    }
    return map;
  }, [catalog]);

  const hikmahCatLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const cat of catalog?.hikmahCategories || []) {
      map[cat.id] = cat.label;
    }
    return map;
  }, [catalog]);

  const groupSubcats = useMemo(() => {
    if (!catalog || activeGroup === 'all' || activeGroup === 'hikmah') return [];
    return catalog.subcategories
      .map((s, idx) => ({...s, idx}))
      .filter((s) => s.group === activeGroup);
  }, [catalog, activeGroup]);

  const filteredBooks = useMemo(() => {
    if (!catalog) return [];
    const q = query.trim().toLowerCase();
    const list = catalog.books.filter((b) => {
      if (activeGroup === 'hikmah') {
        if (!b.hikmahCat) return false;
        if (activeHikmahCat && b.hikmahCat !== activeHikmahCat) return false;
      } else {
        if (activeSubIdx !== null && b.subIdx !== activeSubIdx) return false;
        if (activeGroup !== 'all' && b.group !== activeGroup) return false;
      }
      if (!q) return true;
      const liveIdTitle = (translatedTitles[b.title] || getCachedTitleId(b.title) || '').toLowerCase();
      return (
        b.title.toLowerCase().includes(q) ||
        (b.titleId && b.titleId.toLowerCase().includes(q)) ||
        (b.descId && b.descId.toLowerCase().includes(q)) ||
        liveIdTitle.includes(q) ||
        b.subLabel.toLowerCase().includes(q) ||
        b.groupLabel.toLowerCase().includes(q) ||
        (b.hikmahCat && (hikmahCatLabels[b.hikmahCat] || '').toLowerCase().includes(q)) ||
        String(b.id) === q
      );
    });

    if (activeGroup === 'hikmah') {
      return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return list;
  }, [catalog, activeGroup, activeSubIdx, activeHikmahCat, query, translatedTitles, hikmahCatLabels]);

  const shownBooks = useMemo(
    () => filteredBooks.slice(0, visibleCount),
    [filteredBooks, visibleCount]
  );

  // Lazy-translate visible catalog book titles into Bahasa Indonesia (cached in localStorage)
  useEffect(() => {
    if (selectedBook || shownBooks.length === 0) return;
    const toTranslate = shownBooks
      .filter((b) => !b.titleId && !translatedTitles[b.title] && !getCachedTitleId(b.title))
      .map((b) => b.title);

    if (toTranslate.length === 0) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      translateTitlesBatch(toTranslate).then((newlyTranslated) => {
        if (!cancelled && Object.keys(newlyTranslated).length > 0) {
          setTranslatedTitles((prev) => ({...prev, ...newlyTranslated}));
        }
      });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [shownBooks, selectedBook, translatedTitles]);

  // Translate reader metadata when bookMeta loads and Bahasa Indonesia mode is active
  useEffect(() => {
    if (!selectedBook || !showIdTrans || !bookMeta) return;
    const currentId = selectedBook.id;
    let cancelled = false;

    const run = async () => {
      const updates: {title?: string; author?: string; betaka?: string} = {};
      if (!selectedBook.titleId && bookMeta.title_ar) {
        try {
          updates.title = await translateArabicToIndonesian(bookMeta.title_ar);
        } catch {
          // ignore
        }
      }
      if (bookMeta.main_author_name_ar) {
        try {
          updates.author = await translateArabicToIndonesian(bookMeta.main_author_name_ar);
        } catch {
          // ignore
        }
      }
      if (bookMeta.betaka_text && bookMeta.betaka_text.trim().length > 0) {
        try {
          updates.betaka = await translateArabicToIndonesian(bookMeta.betaka_text.slice(0, 1800));
        } catch {
          // ignore
        }
      }
      if (!cancelled && activeBookIdRef.current === currentId && Object.keys(updates).length > 0) {
        setMetaId((prev) => ({...prev, ...updates}));
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [selectedBook, bookMeta, showIdTrans]);

  // Translate TOC items when Daftar Isi is opened
  useEffect(() => {
    if (!showToc || !showIdTrans || toc.length === 0 || Object.keys(tocIdMap).length > 0) return;
    let cancelled = false;
    setLoadingTocId(true);
    const items = toc.slice(0, 40);
    translateTitlesBatch(items.map((i) => i.title_text))
      .then((res) => {
        if (cancelled) return;
        const map: Record<number, string> = {};
        for (const it of items) {
          const val = res[it.title_text.trim()] || getCachedTitleId(it.title_text.trim());
          if (val) map[it.title_id] = val;
        }
        setTocIdMap(map);
      })
      .finally(() => {
        if (!cancelled) setLoadingTocId(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showToc, showIdTrans, toc, tocIdMap]);

  const translatePage = async (page: KitabPage) => {
    if (!selectedBook) return;
    const bookIdAtStart = selectedBook.id;
    const existing = pageTransMap[page.page_id];
    if (existing?.loading || existing?.body) return;

    setPageTransMap((prev) => ({
      ...prev,
      [page.page_id]: {...prev[page.page_id], loading: true, error: false},
    }));

    try {
      const [bodyId, footId] = await Promise.all([
        translateArabicToIndonesian(page.body),
        page.footnotes && page.footnotes.trim().length > 0
          ? translateArabicToIndonesian(page.footnotes).catch(() => '')
          : Promise.resolve(''),
      ]);
      if (activeBookIdRef.current !== bookIdAtStart) return;
      setPageTransMap((prev) => ({
        ...prev,
        [page.page_id]: {
          body: bodyId,
          footnotes: footId || undefined,
          loading: false,
          error: false,
        },
      }));
    } catch {
      if (activeBookIdRef.current !== bookIdAtStart) return;
      setPageTransMap((prev) => ({
        ...prev,
        [page.page_id]: {loading: false, error: true},
      }));
    }
  };

  // Auto-translate the first 4 loaded pages when Bahasa Indonesia translation is enabled
  useEffect(() => {
    if (!selectedBook || !showIdTrans || pages.length === 0) return;
    let cancelled = false;
    const targets = pages
      .slice(0, 4)
      .filter((p) => !pageTransMap[p.page_id]?.body && !pageTransMap[p.page_id]?.loading && !pageTransMap[p.page_id]?.error);
    if (targets.length === 0) return;

    const runSeq = async () => {
      for (const p of targets) {
        if (cancelled) break;
        await translatePage(p);
      }
    };
    runSeq();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBook?.id, pages.length, showIdTrans]);

  const openBook = async (book: KitabBookEntry) => {
    activeBookIdRef.current = book.id;
    setSelectedBook(book);
    setBookMeta(null);
    setMetaId({});
    setToc([]);
    setTocIdMap({});
    setShowToc(false);
    setPages([]);
    setPageTransMap({});
    setNextByte(0);
    setHasMorePages(false);
    setBookError('');
    setLoadingBook(true);
    window.scrollTo({top: 0, behavior: 'smooth'});

    try {
      const [metaRes, tocRes, chunkRes] = await Promise.allSettled([
        fetchKitabMetadata(book),
        fetchKitabToc(book),
        fetchKitabPagesChunk(book, 0, 120000),
      ]);
      if (activeBookIdRef.current !== book.id) return;
      if (metaRes.status === 'fulfilled') setBookMeta(metaRes.value);
      if (tocRes.status === 'fulfilled') setToc(tocRes.value);
      if (chunkRes.status === 'fulfilled') {
        setPages(chunkRes.value.pages);
        setNextByte(chunkRes.value.nextByte);
        setHasMorePages(chunkRes.value.hasMore);
      } else {
        setBookError(
          'Gagal memuat halaman kitab. Anda dapat membuka kitab langsung melalui Maktabah Syamilah.'
        );
      }
    } catch (err) {
      setBookError((err as Error).message);
    } finally {
      setLoadingBook(false);
    }
  };

  const loadMorePages = async () => {
    if (!selectedBook || !hasMorePages || loadingMorePages) return;
    setLoadingMorePages(true);
    try {
      const chunk = await fetchKitabPagesChunk(selectedBook, nextByte, 120000);
      setPages((prev) => {
        const seen = new Set(prev.map((p) => p.page_id));
        return [...prev, ...chunk.pages.filter((p) => !seen.has(p.page_id))];
      });
      setNextByte(chunk.nextByte);
      setHasMorePages(chunk.hasMore);
    } catch {
      onToast('Gagal memuat halaman berikutnya.');
    } finally {
      setLoadingMorePages(false);
    }
  };

  const saveBookmark = (book: KitabBookEntry) => {
    const resolvedTitleId = book.titleId || translatedTitles[book.title] || getCachedTitleId(book.title);
    const next: KitabBookmark = {
      id: book.id,
      title: book.title,
      titleId: resolvedTitleId,
      groupLabel: book.hikmahCat ? `Ilmu Hikmah · ${hikmahCatLabels[book.hikmahCat] || ''}` : book.groupLabel,
      subLabel: book.subLabel,
    };
    setBookmark(next);
    try {
      localStorage.setItem(KITAB_BOOKMARK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onToast(`Kitab ditandai: ${resolvedTitleId || book.title}`);
  };

  const copyPage = async (page: KitabPage) => {
    const tr = pageTransMap[page.page_id]?.body;
    const titleLabel =
      selectedBook?.titleId ||
      (selectedBook ? translatedTitles[selectedBook.title] || getCachedTitleId(selectedBook.title) : '') ||
      selectedBook?.title ||
      '';
    const content = tr
      ? `${page.body}\n\nTerjemahan Bahasa Indonesia:\n${tr}\n\n— ${titleLabel} (Hlm. ${page.page_num})`
      : `${page.body}\n\n— ${titleLabel} (Hlm. ${page.page_num})`;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedPageId(page.page_id);
      onToast(`Halaman ${page.page_num} disalin.`);
      window.setTimeout(() => setCopiedPageId(null), 1800);
    } catch {
      onToast('Tidak dapat menyalin teks.');
    }
  };

  if (selectedBook) {
    const isBookmarked = bookmark?.id === selectedBook.id;
    const arabicClass =
      arabicSize === 'xl'
        ? 'text-[27px] sm:text-[31px]'
        : arabicSize === 'lg'
          ? 'text-[23px] sm:text-[26px]'
          : 'text-[19px] sm:text-[21px]';
    const shamelaUrl = bookMeta?.shamela_id
      ? `https://shamela.ws/book/${bookMeta.shamela_id}`
      : null;
    const displayTitleId =
      selectedBook.titleId ||
      metaId.title ||
      translatedTitles[selectedBook.title] ||
      getCachedTitleId(selectedBook.title);

    return (
      <div className="space-y-5 view-enter">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              activeBookIdRef.current = null;
              setSelectedBook(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[13px] font-bold text-[var(--text)] hover:border-[var(--line-strong)]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Katalog Kitab</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => saveBookmark(selectedBook)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-bold transition-colors ${
                isBookmarked
                  ? 'border-[var(--gold)]/60 bg-[var(--gold-soft)] text-[var(--gold)]'
                  : 'border-[var(--line)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--line-strong)]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isBookmarked ? 'Ditandai' : 'Tandai'}</span>
            </button>
            {shamelaUrl && (
              <a
                href={shamelaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[12px] font-bold text-[var(--mint)]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Shamela</span>
              </a>
            )}
          </div>
        </div>

        <section className="ramadan-panel rounded-3xl p-5 sm:p-6 text-center space-y-2.5">
          <p className="text-[12px] font-bold text-[var(--gold)]">
            {selectedBook.hikmahCat
              ? `Ilmu Hikmah · ${hikmahCatLabels[selectedBook.hikmahCat] || selectedBook.subLabel}`
              : `${selectedBook.groupLabel} · ${selectedBook.subLabel}`}
          </p>
          {displayTitleId && (
            <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-[var(--text)] leading-snug">
              {displayTitleId}
            </h2>
          )}
          <h3
            dir="rtl"
            className="font-arabic text-[24px] sm:text-[30px] font-bold text-[var(--mint)] leading-[1.6]"
          >
            {bookMeta?.title_ar || selectedBook.title}
          </h3>
          {(bookMeta?.main_author_name_ar || metaId.author) && (
            <div className="space-y-0.5">
              {showIdTrans && metaId.author && (
                <p className="text-[13px] font-bold text-[var(--text)]">
                  Karya: {metaId.author}
                  {bookMeta?.main_author_death_hijri && bookMeta.main_author_death_hijri < 9000
                    ? ` (w. ${bookMeta.main_author_death_hijri} H)`
                    : ''}
                </p>
              )}
              {bookMeta?.main_author_name_ar && (
                <p dir="rtl" className="font-arabic text-[17px] font-bold text-[var(--muted)]">
                  {bookMeta.main_author_name_ar}
                  {bookMeta.main_author_death_hijri && bookMeta.main_author_death_hijri < 9000
                    ? ` (ت ${bookMeta.main_author_death_hijri} هـ)`
                    : ''}
                </p>
              )}
            </div>
          )}

          {selectedBook.descId && (
            <p className="text-[13px] font-semibold text-[var(--text)]/90 leading-relaxed max-w-2xl mx-auto pt-1">
              {selectedBook.descId}
            </p>
          )}

          {showIdTrans && metaId.betaka && !selectedBook.descId && (
            <p className="text-[12.5px] font-semibold text-[var(--text)]/90 leading-relaxed max-w-2xl mx-auto pt-1 whitespace-pre-line">
              {metaId.betaka}
            </p>
          )}

          {showArabic && bookMeta?.betaka_text && (
            <p
              dir="rtl"
              className="text-[12.5px] font-semibold text-[var(--muted)] leading-relaxed max-w-2xl mx-auto pt-1 whitespace-pre-line"
            >
              {bookMeta.betaka_text}
            </p>
          )}

          <div className="pt-4 mt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (showArabic && !showIdTrans) return;
                setShowArabic((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                showArabic
                  ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                  : 'border-[var(--line)] text-[var(--muted)]'
              }`}
            >
              Teks Arab
            </button>
            <button
              type="button"
              onClick={() => {
                if (showIdTrans && !showArabic) return;
                setShowIdTrans((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                showIdTrans
                  ? 'bg-[var(--gold-soft)] border-[var(--gold)]/55 text-[var(--gold)]'
                  : 'border-[var(--line)] text-[var(--muted)]'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>Terjemahan ID</span>
            </button>

            {toc.length > 0 && (
              <button
                type="button"
                onClick={() => setShowToc((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                  showToc
                    ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                    : 'border-[var(--line)] text-[var(--muted)]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Daftar Isi ({toc.length})</span>
              </button>
            )}
            <div className="inline-flex items-center p-0.5 rounded-lg border border-[var(--line)] bg-[var(--bg-elevated)]">
              {(['md', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setArabicSize(sz)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                    arabicSize === sz
                      ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  {sz === 'md' ? 'A-' : sz === 'lg' ? 'A' : 'A+'}
                </button>
              ))}
            </div>
          </div>
        </section>

        {showToc && toc.length > 0 && (
          <section className="ramadan-panel rounded-3xl p-4 sm:p-5 space-y-2 max-h-80 overflow-y-auto">
            <div className="flex items-center justify-between px-1">
              <p className="text-[12px] font-bold text-[var(--gold)]">Daftar Isi Kitab</p>
              {loadingTocId && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--muted)]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Menerjemahkan...</span>
                </span>
              )}
            </div>
            <div className="divide-y divide-[var(--line)]">
              {toc.slice(0, 60).map((item) => (
                <div key={item.title_id} className="py-2 px-1 space-y-0.5">
                  {showIdTrans && tocIdMap[item.title_id] && (
                    <p className="text-[13px] font-bold text-[var(--text)]">
                      {tocIdMap[item.title_id]}
                    </p>
                  )}
                  <p
                    dir="rtl"
                    className="font-arabic text-[16px] font-bold text-[var(--muted)] text-right leading-relaxed"
                  >
                    {item.title_text}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {loadingBook ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--mint)]" />
            <span className="text-[14px] font-semibold">Membuka halaman kitab kuning...</span>
          </div>
        ) : bookError ? (
          <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] font-semibold text-amber-900 dark:text-amber-200 space-y-2">
            <p>{bookError}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pages.map((page) => {
              const tr = pageTransMap[page.page_id];
              return (
                <article
                  key={page.page_id}
                  className="ramadan-panel rounded-3xl p-5 sm:p-6 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
                    <span className="font-mono-num text-[12px] font-bold text-[var(--mint)]">
                      {page.part ? `Jilid ${page.part} · ` : ''}Halaman {page.page_num}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {showIdTrans && !tr?.body && !tr?.loading && (
                        <button
                          type="button"
                          onClick={() => translatePage(page)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--gold)]/45 bg-[var(--gold-soft)] text-[11px] font-bold text-[var(--gold)] hover:opacity-90"
                        >
                          <Languages className="w-3.5 h-3.5" />
                          <span>Terjemahkan</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyPage(page)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--line)] text-[11px] font-bold text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        {copiedPageId === page.page_id ? (
                          <Check className="w-3.5 h-3.5 text-[var(--mint)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Salin</span>
                      </button>
                    </div>
                  </div>

                  {showArabic && (
                    <p
                      dir="rtl"
                      className={`font-arabic ${arabicClass} text-right text-[var(--text)] leading-[2.1] whitespace-pre-line`}
                    >
                      {page.body}
                    </p>
                  )}

                  {showIdTrans && (
                    <div className={showArabic ? 'pt-3 border-t border-[var(--line)] space-y-2' : 'space-y-2'}>
                      <p className="text-[11px] font-bold text-[var(--gold)] inline-flex items-center gap-1">
                        <Languages className="w-3 h-3" />
                        <span>Terjemahan Bahasa Indonesia</span>
                      </p>
                      {tr?.loading ? (
                        <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--muted)]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--gold)]" />
                          <span>Menerjemahkan halaman ke Bahasa Indonesia...</span>
                        </p>
                      ) : tr?.body ? (
                        <p className="text-[14.5px] font-semibold text-[var(--text)] leading-[1.8] whitespace-pre-line">
                          {tr.body}
                        </p>
                      ) : tr?.error ? (
                        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--muted)]">
                          <span>Terjemahan gagal dimuat.</span>
                          <button
                            type="button"
                            onClick={() => translatePage(page)}
                            className="text-[var(--mint)] underline"
                          >
                            Coba lagi
                          </button>
                        </div>
                      ) : (
                        <p className="text-[12.5px] font-semibold text-[var(--muted)]">
                          Ketuk tombol “Terjemahkan” di atas untuk menampilkan terjemahan halaman ini.
                        </p>
                      )}
                    </div>
                  )}

                  {showArabic && page.footnotes && page.footnotes.trim().length > 0 && (
                    <p
                      dir="rtl"
                      className="font-arabic text-[16px] font-semibold text-[var(--muted)] text-right leading-[1.9] pt-3 border-t border-[var(--line)] whitespace-pre-line"
                    >
                      {page.footnotes}
                    </p>
                  )}

                  {showIdTrans && tr?.footnotes && (
                    <p className="text-[12.5px] font-semibold text-[var(--muted)] leading-relaxed pt-2 border-t border-dashed border-[var(--line)] whitespace-pre-line">
                      Catatan kaki: {tr.footnotes}
                    </p>
                  )}
                </article>
              );
            })}

            {hasMorePages && (
              <button
                type="button"
                disabled={loadingMorePages}
                onClick={loadMorePages}
                className="w-full py-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] font-bold text-[13.5px] inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-60"
              >
                {loadingMorePages && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Muat halaman berikutnya</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="ramadan-panel rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold text-[var(--gold)]">
            Teks Arab &amp; Terjemahan Bahasa Indonesia · Termasuk Ilmu Hikmah
          </p>
          <h2 className="font-display text-[24px] font-bold text-[var(--text)] mt-0.5">
            {catalog ? `${catalog.totalBooks.toLocaleString('id-ID')} Kitab Kuning` : 'Kumpulan Kitab Kuning'}
          </h2>
          <p className="text-[12.5px] font-semibold text-[var(--muted)] mt-1">
            Tersusun rapi dalam kategori Ilmu Hikmah (Tasawuf, Do’a &amp; Wirid, Tibbun Nabawi, Ruqyah Syar’iyyah, Firasat &amp; Ta’bir), Tauhid, Fikih, Nahwu, Tafsir, Hadits, dan Sejarah.
          </p>
        </div>
        <span className="grid place-items-center w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] shrink-0">
          <Library className="w-6 h-6" />
        </span>
      </div>

      {bookmark && catalog && (
        <button
          type="button"
          onClick={() => {
            const found = catalog.books.find((b) => b.id === bookmark.id);
            if (found) openBook(found);
          }}
          className="ramadan-panel-interactive w-full rounded-2xl p-4 flex items-center justify-between gap-4 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--gold-soft)] border border-[var(--gold)]/35 text-[var(--gold)] shrink-0">
              <Bookmark className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[var(--gold)]">Terakhir dibuka</p>
              <p className="text-[14px] font-bold text-[var(--text)] truncate">
                {bookmark.titleId || translatedTitles[bookmark.title] || getCachedTitleId(bookmark.title) || bookmark.title}
              </p>
              <p dir="rtl" className="font-arabic text-[14px] font-semibold text-[var(--muted)] truncate text-left">
                {bookmark.title}
              </p>
            </div>
          </div>
          <span className="text-[12px] font-bold text-[var(--mint)] shrink-0">Baca</span>
        </button>
      )}

      {loadingCatalog ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[var(--muted)] text-[14px] font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--mint)]" />
          <span>Memuat katalog 8.589 Kitab Kuning &amp; Ilmu Hikmah...</span>
        </div>
      ) : catalogError ? (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] font-semibold text-amber-900 dark:text-amber-200">
          {catalogError}
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {DISCIPLINE_ORDER.map(({id, label}) => {
                const count = groupCounts[id] || 0;
                const active = activeGroup === id;
                const isHikmah = id === 'hikmah';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveGroup(id);
                      setActiveSubIdx(null);
                      setActiveHikmahCat(null);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-[12px] font-bold transition-colors whitespace-nowrap ${
                      active
                        ? isHikmah
                          ? 'bg-[var(--gold-soft)] border-[var(--gold)]/60 text-[var(--gold)]'
                          : 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                        : isHikmah
                          ? 'bg-[var(--panel)] border-[var(--gold)]/40 text-[var(--gold)] hover:bg-[var(--gold-soft)]/60'
                          : 'bg-[var(--panel)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--line-strong)]'
                    }`}
                  >
                    {isHikmah && <Sparkles className="w-3.5 h-3.5" />}
                    <span>{label}</span>
                    <span className="font-mono-num text-[10.5px] opacity-80">
                      ({count.toLocaleString('id-ID')})
                    </span>
                  </button>
                );
              })}
            </div>

            {activeGroup === 'hikmah' && catalog && catalog.hikmahCategories.length > 0 && (
              <div className="rounded-2xl border border-[var(--gold)]/30 bg-[var(--gold-soft)]/45 p-3.5 space-y-2.5">
                <p className="text-[12px] font-bold text-[var(--gold)]">
                  Kategori Ilmu Hikmah Klasik (Syar’i &amp; Pesantren)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveHikmahCat(null);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-bold transition-colors ${
                      activeHikmahCat === null
                        ? 'bg-[var(--gold)] text-white border-[var(--gold)]'
                        : 'border-[var(--gold)]/35 bg-[var(--panel)] text-[var(--text)] hover:border-[var(--gold)]'
                    }`}
                  >
                    Semua Hikmah ({catalog.hikmahCount})
                  </button>
                  {catalog.hikmahCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveHikmahCat(cat.id);
                        setVisibleCount(PAGE_SIZE);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-bold transition-colors ${
                        activeHikmahCat === cat.id
                          ? 'bg-[var(--gold)] text-white border-[var(--gold)]'
                          : 'border-[var(--gold)]/35 bg-[var(--panel)] text-[var(--text)] hover:border-[var(--gold)]'
                      }`}
                    >
                      {cat.label} ({cat.count})
                    </button>
                  ))}
                </div>
                {activeHikmahCat && (
                  <p className="text-[12px] font-semibold text-[var(--muted)]">
                    {catalog.hikmahCategories.find((c) => c.id === activeHikmahCat)?.desc}
                  </p>
                )}
              </div>
            )}

            {groupSubcats.length > 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubIdx(null);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-bold transition-colors ${
                    activeSubIdx === null
                      ? 'bg-[var(--gold-soft)] border-[var(--gold)]/45 text-[var(--gold)]'
                      : 'border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Semua Sub-Bidang
                </button>
                {groupSubcats.map((sub) => (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() => {
                      setActiveSubIdx(sub.idx);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11.5px] font-bold transition-colors ${
                      activeSubIdx === sub.idx
                        ? 'bg-[var(--gold-soft)] border-[var(--gold)]/45 text-[var(--gold)]'
                        : 'border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {sub.label} ({sub.count})
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Cari judul kitab (Indonesia / Arab), bidang, atau Ilmu Hikmah (mis. Ihya, Adzkar, Ruqyah, Pengobatan, Ta’bir)..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] text-[14px] font-semibold text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
            />
          </div>

          <p className="text-[12px] font-semibold text-[var(--muted)] px-1">
            Menampilkan {shownBooks.length.toLocaleString('id-ID')} dari{' '}
            {filteredBooks.length.toLocaleString('id-ID')} kitab
          </p>

          {filteredBooks.length === 0 ? (
            <div className="ramadan-panel rounded-2xl p-6 text-center text-[13.5px] font-semibold text-[var(--muted)]">
              Tidak ada kitab yang cocok dengan kata kunci atau kategori ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {shownBooks.map((book) => {
                const labelBadge = book.hikmahCat
                  ? hikmahCatLabels[book.hikmahCat] || book.subLabel
                  : book.subLabel;
                const idTitle =
                  book.titleId || translatedTitles[book.title] || getCachedTitleId(book.title);
                return (
                  <button
                    key={`${book.subIdx}-${book.id}`}
                    type="button"
                    onClick={() => openBook(book)}
                    className="ramadan-panel-interactive rounded-2xl p-4 text-left flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded-lg border truncate ${
                          book.hikmahCat
                            ? 'border-[var(--gold)]/45 bg-[var(--gold-soft)] text-[var(--gold)]'
                            : 'border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)]'
                        }`}
                      >
                        {labelBadge}
                      </span>
                      <span className="font-mono-num text-[10.5px] font-semibold text-[var(--muted)] shrink-0">
                        #{book.id}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {idTitle ? (
                        <p className="text-[14px] font-bold text-[var(--text)] leading-snug line-clamp-2">
                          {idTitle}
                        </p>
                      ) : (
                        <p className="text-[11.5px] font-semibold text-[var(--muted)] italic">
                          Menerjemahkan judul...
                        </p>
                      )}
                      <p
                        dir="rtl"
                        className="font-arabic text-[17px] font-bold text-[var(--mint)] text-right leading-[1.6] line-clamp-2"
                      >
                        {book.title}
                      </p>
                      {book.descId && (
                        <p className="text-[11.5px] font-semibold text-[var(--muted)] leading-snug line-clamp-2 pt-0.5">
                          {book.descId}
                        </p>
                      )}
                    </div>

                    <p className="text-[11px] font-semibold text-[var(--muted)] flex items-center justify-between gap-2">
                      <span>{book.hikmahCat ? 'Ilmu Hikmah' : book.groupLabel}</span>
                      <span className="text-[var(--gold)] font-bold">Arab + ID</span>
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {filteredBooks.length > visibleCount && (
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
              className="w-full py-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] font-bold text-[13.5px] hover:opacity-90 transition-opacity"
            >
              Tampilkan lebih banyak ({(filteredBooks.length - visibleCount).toLocaleString('id-ID')} tersisa)
            </button>
          )}
        </>
      )}
    </div>
  );
}
