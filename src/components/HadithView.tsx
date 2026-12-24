import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import {
  fetchHadithMeta,
  fetchHadithSection,
  HadithBookMeta,
  HadithEntry,
  HadithMetaIndex,
  HadithSectionMeta,
} from '../services/libraryApi';

const HADITH_BOOKMARK_KEY = 'ruang-ramadan-hadith-bookmark-v1';

interface HadithBookmark {
  bookId: string;
  bookName: string;
  sectionId: number | string;
  sectionTitle: string;
  hadithNumber: number;
}

interface HadithViewProps {
  onToast: (msg: string) => void;
}

export function HadithView({onToast}: HadithViewProps) {
  const [meta, setMeta] = useState<HadithMetaIndex | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState('');

  const [selectedBookId, setSelectedBookId] = useState('bukhari');
  const [sectionQuery, setSectionQuery] = useState('');

  const [activeSection, setActiveSection] = useState<{
    book: HadithBookMeta;
    section: HadithSectionMeta;
    index: number;
  } | null>(null);
  const [entries, setEntries] = useState<HadithEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [entriesError, setEntriesError] = useState('');
  const [entryQuery, setEntryQuery] = useState('');

  const [showArabic, setShowArabic] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicSize, setArabicSize] = useState<'md' | 'lg' | 'xl'>('lg');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const [bookmark, setBookmark] = useState<HadithBookmark | null>(() => {
    try {
      const raw = localStorage.getItem(HADITH_BOOKMARK_KEY);
      return raw ? (JSON.parse(raw) as HadithBookmark) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let active = true;
    fetchHadithMeta()
      .then((data) => {
        if (active) setMeta(data);
      })
      .catch((err) => {
        if (active) setMetaError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentBook = useMemo(
    () => meta?.books.find((b) => b.id === selectedBookId) || meta?.books[0] || null,
    [meta, selectedBookId]
  );

  const filteredSections = useMemo(() => {
    if (!currentBook) return [];
    const q = sectionQuery.trim().toLowerCase();
    if (!q) return currentBook.sections;
    return currentBook.sections.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        String(s.id) === q ||
        `${s.from}-${s.to}`.includes(q)
    );
  }, [currentBook, sectionQuery]);

  const openSection = async (book: HadithBookMeta, section: HadithSectionMeta, index: number) => {
    setActiveSection({book, section, index});
    setEntries([]);
    setEntryQuery('');
    setEntriesError('');
    setLoadingEntries(true);
    window.scrollTo({top: 0, behavior: 'smooth'});
    try {
      const data = await fetchHadithSection(book.id, section.id, book.sahihBook);
      setEntries(data);
    } catch (err) {
      setEntriesError((err as Error).message);
    } finally {
      setLoadingEntries(false);
    }
  };

  const filteredEntries = useMemo(() => {
    const q = entryQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (h) =>
        h.indonesian.toLowerCase().includes(q) ||
        h.arabic.includes(q) ||
        String(h.hadithNumber) === q
    );
  }, [entries, entryQuery]);

  const saveBookmark = (entry: HadithEntry) => {
    if (!activeSection) return;
    const next: HadithBookmark = {
      bookId: activeSection.book.id,
      bookName: activeSection.book.name,
      sectionId: activeSection.section.id,
      sectionTitle: activeSection.section.title,
      hadithNumber: entry.hadithNumber,
    };
    setBookmark(next);
    try {
      localStorage.setItem(HADITH_BOOKMARK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onToast(`Ditandai: ${activeSection.book.name} No. ${entry.hadithNumber}`);
  };

  const copyHadith = async (entry: HadithEntry) => {
    if (!activeSection) return;
    try {
      const parts = [
        entry.arabic,
        entry.indonesian ? `"${entry.indonesian}"` : '',
        `— HR. ${activeSection.book.name} No. ${entry.hadithNumber}${entry.grade ? ` (${entry.grade})` : ''}`,
      ].filter(Boolean);
      await navigator.clipboard.writeText(parts.join('\n\n'));
      setCopiedId(entry.hadithNumber);
      onToast(`Hadits No. ${entry.hadithNumber} disalin.`);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast('Tidak dapat menyalin teks.');
    }
  };

  // Reader View
  if (activeSection) {
    const {book, section, index} = activeSection;
    const prevSec = index > 0 ? book.sections[index - 1] : null;
    const nextSec = index < book.sections.length - 1 ? book.sections[index + 1] : null;
    const arabicClass =
      arabicSize === 'xl'
        ? 'text-[30px] sm:text-[34px]'
        : arabicSize === 'lg'
          ? 'text-[25px] sm:text-[28px]'
          : 'text-[21px] sm:text-[23px]';

    return (
      <div className="space-y-5 view-enter">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveSection(null)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[13px] font-bold text-[var(--text)] hover:border-[var(--line-strong)]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Daftar Bab</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!prevSec}
              onClick={() => prevSec && openSection(book, prevSec, index - 1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12px] font-bold text-[var(--text)] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Bab Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={!nextSec}
              onClick={() => nextSec && openSection(book, nextSec, index + 1)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12px] font-bold text-[var(--text)] disabled:opacity-40"
            >
              <span className="hidden sm:inline">Bab Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <section className="ramadan-panel rounded-3xl p-5 sm:p-6 text-center space-y-2">
          <p className="text-[12px] font-bold text-[var(--gold)]">
            {book.name} · Bab {section.id}
            {book.sahihBook ? ' · Shahih' : ''}
          </p>
          <h2 className="font-display text-[24px] sm:text-[28px] font-bold text-[var(--text)] leading-snug">
            {section.title}
          </h2>
          <p className="text-[12.5px] font-semibold text-[var(--muted)]">
            Hadits No. {section.from} – {section.to} · {book.author}
          </p>

          <div className="pt-4 mt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowArabic((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                showArabic
                  ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                  : 'border-[var(--line)] text-[var(--muted)]'
              }`}
            >
              Arab
            </button>
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors ${
                showTranslation
                  ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                  : 'border-[var(--line)] text-[var(--muted)]'
              }`}
            >
              Terjemahan
            </button>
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

        <div className="relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={entryQuery}
            onChange={(e) => setEntryQuery(e.target.value)}
            placeholder="Cari kata atau nomor hadits di bab ini..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[13.5px] font-semibold text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
          />
          {entryQuery && (
            <button
              type="button"
              onClick={() => setEntryQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {loadingEntries ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--muted)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--mint)]" />
            <span className="text-[14px] font-semibold">Memuat teks hadits Arab &amp; Indonesia...</span>
          </div>
        ) : entriesError ? (
          <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] font-semibold text-amber-900 dark:text-amber-200">
            {entriesError}
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="ramadan-panel rounded-2xl p-6 text-center text-[13.5px] font-semibold text-[var(--muted)]">
            Tidak ada hadits yang cocok dengan pencarian Anda di bab ini.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEntries.map((entry) => {
              const isBookmarked =
                bookmark?.bookId === book.id && bookmark?.hadithNumber === entry.hadithNumber;
              return (
                <article
                  key={entry.hadithNumber}
                  className={`ramadan-panel rounded-3xl p-5 sm:p-6 space-y-3.5 ${
                    isBookmarked ? 'border-[var(--gold)]/60' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-[12px] font-bold text-[var(--mint)]">
                        No. {entry.hadithNumber}
                      </span>
                      {entry.grade && (
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-lg border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)]">
                          {entry.grade}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => saveBookmark(entry)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                          isBookmarked
                            ? 'border-[var(--gold)]/60 bg-[var(--gold-soft)] text-[var(--gold)]'
                            : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{isBookmarked ? 'Ditandai' : 'Tandai'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyHadith(entry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--line)] text-[11px] font-bold text-[var(--muted)] hover:text-[var(--text)] transition-colors"
                      >
                        {copiedId === entry.hadithNumber ? (
                          <Check className="w-3.5 h-3.5 text-[var(--mint)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Salin</span>
                      </button>
                    </div>
                  </div>

                  {showArabic && entry.arabic && (
                    <p
                      dir="rtl"
                      className={`font-arabic ${arabicClass} text-right text-[var(--text)] leading-[2.15]`}
                    >
                      {entry.arabic}
                    </p>
                  )}

                  {showTranslation && entry.indonesian && (
                    <p
                      className={`text-[14.5px] font-semibold text-[var(--text)] leading-relaxed ${
                        showArabic && entry.arabic ? 'border-t border-[var(--line)] pt-3' : ''
                      }`}
                    >
                      {entry.indonesian}
                    </p>
                  )}
                </article>
              );
            })}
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
            Kutubus Sittah &amp; Muwaththa’ · Arab &amp; Indonesia
          </p>
          <h2 className="font-display text-[24px] font-bold text-[var(--text)] mt-0.5">
            {meta ? `${meta.totalHadiths.toLocaleString('id-ID')} Hadits Shahih & Pilihan` : 'Kumpulan Hadits Sahih'}
          </h2>
          <p className="text-[12.5px] font-semibold text-[var(--muted)] mt-1">
            Utamanya Shahih al-Bukhari &amp; Shahih Muslim (Shahihain) beserta 5 kitab hadits mu’tabar lainnya.
          </p>
        </div>
        <span className="grid place-items-center w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] shrink-0">
          <BookOpen className="w-6 h-6" />
        </span>
      </div>

      {bookmark && meta && (
        <button
          type="button"
          onClick={() => {
            const b = meta.books.find((x) => x.id === bookmark.bookId);
            if (!b) return;
            const sIdx = b.sections.findIndex((s) => String(s.id) === String(bookmark.sectionId));
            if (sIdx >= 0) openSection(b, b.sections[sIdx], sIdx);
          }}
          className="ramadan-panel-interactive w-full rounded-2xl p-4 flex items-center justify-between gap-4 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--gold-soft)] border border-[var(--gold)]/35 text-[var(--gold)] shrink-0">
              <Bookmark className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[var(--gold)]">Terakhir dibaca</p>
              <p className="text-[13.5px] font-bold text-[var(--text)] truncate">
                {bookmark.bookName} · No. {bookmark.hadithNumber} ({bookmark.sectionTitle})
              </p>
            </div>
          </div>
          <span className="text-[12px] font-bold text-[var(--mint)] shrink-0">Lanjutkan</span>
        </button>
      )}

      {loadingMeta ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[var(--muted)] text-[14px] font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--mint)]" />
          <span>Memuat indeks hadits...</span>
        </div>
      ) : metaError ? (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] font-semibold text-amber-900 dark:text-amber-200">
          {metaError}
        </div>
      ) : (
        <>
          {/* Tidy single-row horizontal scrollable book tabs (matching Do'a menu) */}
          <nav
            aria-label="Kitab Hadits"
            className="flex items-center gap-1.5 p-1.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)] overflow-x-auto"
          >
            {meta?.books.map((book) => {
              const active = currentBook?.id === book.id;
              return (
                <button
                  key={book.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedBookId(book.id);
                    setSectionQuery('');
                  }}
                  className={`px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--mint)] text-white dark:text-[#071718] shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--panel-hover)]/60'
                  }`}
                >
                  {book.name}
                </button>
              );
            })}
          </nav>

          {/* Unified compact search & info panel (matching Do'a menu) */}
          <section className="ramadan-panel rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={sectionQuery}
                onChange={(e) => setSectionQuery(e.target.value)}
                placeholder={`Cari kitab/bab di ${currentBook?.name || 'koleksi hadits'}...`}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
              />
              {sectionQuery && (
                <button
                  type="button"
                  onClick={() => setSectionQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {currentBook && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--line)] text-[12px] text-[var(--muted)]">
                <span className="truncate">
                  Menampilkan {filteredSections.length} dari {currentBook.sectionCount} bab ·{' '}
                  {currentBook.name} (~{currentBook.totalEstimate.toLocaleString('id-ID')} hadits)
                </span>
                {sectionQuery.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setSectionQuery('')}
                    className="text-[var(--mint)] font-medium hover:underline whitespace-nowrap shrink-0"
                  >
                    Reset filter
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Sections list */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredSections.map((sec) => {
              const originalIndex = currentBook?.sections.findIndex((s) => s.id === sec.id) ?? 0;
              return (
                <button
                  key={String(sec.id)}
                  type="button"
                  onClick={() => currentBook && openSection(currentBook, sec, originalIndex)}
                  className="ramadan-panel-interactive rounded-2xl p-4 text-left flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid place-items-center w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--line)] font-mono-num text-[12px] font-bold text-[var(--mint)] shrink-0">
                      {sec.id}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold text-[var(--text)] truncate">
                        {sec.title}
                      </p>
                      <p className="text-[11px] font-semibold text-[var(--muted)] mt-0.5">
                        Hadits #{sec.from} – #{sec.to}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
