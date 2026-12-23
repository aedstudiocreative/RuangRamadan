import {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  BookText,
  Check,
  Copy,
  Library,
  Loader2,
  Pause,
  Play,
  Search,
} from 'lucide-react';
import {QuranBookmark, SurahDetail, SurahSummary} from '../types/ramadan';
import {fetchSurahDetail, fetchSurahList} from '../services/ramadanApi';
import {HadithView} from './HadithView';
import {KitabKuningView} from './KitabKuningView';

const BOOKMARK_KEY = 'ruang-ramadan-quran-bookmark-v1';

type LibraryTab = 'quran' | 'hadits' | 'kitab';

interface QuranViewProps {
  onToast: (msg: string) => void;
}

export function QuranView({onToast}: QuranViewProps) {
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('quran');
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');
  const [query, setQuery] = useState('');

  const [selectedSurah, setSelectedSurah] = useState<SurahDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [showLatin, setShowLatin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicSize, setArabicSize] = useState<'md' | 'lg' | 'xl'>('lg');
  const [copiedAyah, setCopiedAyah] = useState<number | null>(null);

  const [isPlayingSurah, setIsPlayingSurah] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [bookmark, setBookmark] = useState<QuranBookmark | null>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      return raw ? (JSON.parse(raw) as QuranBookmark) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let active = true;
    fetchSurahList()
      .then((data) => {
        if (active) setSurahs(data);
      })
      .catch((err) => {
        if (active) setListError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
      audioRef.current?.pause();
    };
  }, []);

  const openSurah = async (nomor: number) => {
    audioRef.current?.pause();
    setIsPlayingSurah(false);
    setLoadingDetail(true);
    setDetailError('');
    try {
      const detail = await fetchSurahDetail(nomor);
      setSelectedSurah(detail);
      window.scrollTo({top: 0, behavior: 'smooth'});
    } catch (err) {
      setDetailError((err as Error).message);
    } finally {
      setLoadingDetail(false);
    }
  };

  const toggleSurahAudio = () => {
    if (!selectedSurah) return;
    const url =
      selectedSurah.audioFull?.['05'] ||
      selectedSurah.audioFull?.['01'] ||
      Object.values(selectedSurah.audioFull || {})[0];
    if (!url) {
      onToast('Audio surah belum tersedia.');
      return;
    }
    if (isPlayingSurah && audioRef.current) {
      audioRef.current.pause();
      setIsPlayingSurah(false);
      return;
    }
    if (!audioRef.current || audioRef.current.src !== url) {
      audioRef.current?.pause();
      const el = new Audio(url);
      el.onended = () => setIsPlayingSurah(false);
      el.onerror = () => {
        setIsPlayingSurah(false);
        onToast('Gagal memutar audio surah.');
      };
      audioRef.current = el;
    }
    audioRef.current.play().then(() => setIsPlayingSurah(true)).catch(() => {
      setIsPlayingSurah(false);
      onToast('Klik sekali lagi untuk memutar audio.');
    });
  };

  const saveBookmark = (surahNumber: number, surahName: string, ayahNumber: number) => {
    const next: QuranBookmark = {surahNumber, surahName, ayahNumber, updatedAt: Date.now()};
    setBookmark(next);
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onToast(`Ditandai: QS. ${surahName} ayat ${ayahNumber}`);
  };

  const copyAyah = async (surahName: string, nomorAyat: number, arab: string, indo: string) => {
    try {
      await navigator.clipboard.writeText(`${arab}\n\n"${indo}"\n— QS. ${surahName}: ${nomorAyat}`);
      setCopiedAyah(nomorAyat);
      onToast(`Ayat ${nomorAyat} disalin.`);
      window.setTimeout(() => setCopiedAyah(null), 1800);
    } catch {
      onToast('Tidak dapat menyalin teks.');
    }
  };

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        String(s.nomor) === q
    );
  }, [surahs, query]);

  const switchLibraryTab = (tab: LibraryTab) => {
    if (tab !== 'quran') {
      audioRef.current?.pause();
      setIsPlayingSurah(false);
    }
    setLibraryTab(tab);
  };

  if (libraryTab === 'quran' && loadingDetail) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 text-[var(--muted)]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--mint)]" />
        <span className="text-[14px]">Membuka surah...</span>
      </div>
    );
  }

  if (libraryTab === 'quran' && selectedSurah) {
    const arabicClass =
      arabicSize === 'xl'
        ? 'text-[34px] sm:text-[38px]'
        : arabicSize === 'lg'
          ? 'text-[28px] sm:text-[32px]'
          : 'text-[23px] sm:text-[26px]';

    return (
      <div className="space-y-6 view-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              audioRef.current?.pause();
              setIsPlayingSurah(false);
              setSelectedSurah(null);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--line-strong)]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Daftar surah</span>
          </button>

          <button
            type="button"
            onClick={toggleSurahAudio}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--active-bg)] border border-[var(--line-strong)] text-[13px] font-medium text-[var(--mint)]"
          >
            {isPlayingSurah ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlayingSurah ? 'Jeda audio' : 'Putar surah'}</span>
          </button>
        </div>

        <section className="ramadan-panel rounded-3xl p-6 text-center">
          <p className="text-[12px] text-[var(--gold)] font-medium">
            Surah ke-{selectedSurah.nomor} · {selectedSurah.tempatTurun} · {selectedSurah.jumlahAyat} ayat
          </p>
          <h1 className="font-arabic text-[36px] text-[var(--text)] mt-1">{selectedSurah.nama}</h1>
          <p className="font-display text-[26px] text-[var(--mint)]">{selectedSurah.namaLatin}</p>
          <p className="text-[13px] text-[var(--muted)] mt-1">{selectedSurah.arti}</p>

          {/* Reader controls */}
          <div className="mt-5 pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowLatin((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                showLatin
                  ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                  : 'border-[var(--line)] text-[var(--muted)]'
              }`}
            >
              Latin
            </button>
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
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
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                    arabicSize === sz ? 'bg-[var(--active-bg)] text-[var(--mint)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {sz === 'md' ? 'A-' : sz === 'lg' ? 'A' : 'A+'}
                </button>
              ))}
            </div>
          </div>
        </section>

        {detailError && (
          <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] text-amber-900 dark:text-amber-200">
            {detailError}
          </div>
        )}

        <div className="space-y-4">
          {selectedSurah.ayat.map((ayah) => {
            const isBookmarked =
              bookmark?.surahNumber === selectedSurah.nomor &&
              bookmark?.ayahNumber === ayah.nomorAyat;
            return (
              <article
                key={ayah.nomorAyat}
                className={`ramadan-panel rounded-3xl p-5 sm:p-6 space-y-3 ${
                  isBookmarked ? 'border-[var(--gold)]/60' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[12px] font-semibold text-[var(--mint)]">
                    Ayat {ayah.nomorAyat}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        saveBookmark(selectedSurah.nomor, selectedSurah.namaLatin, ayah.nomorAyat)
                      }
                      aria-label={`Tandai ayat ${ayah.nomorAyat}`}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] transition-colors ${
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
                      onClick={() =>
                        copyAyah(
                          selectedSurah.namaLatin,
                          ayah.nomorAyat,
                          ayah.teksArab,
                          ayah.teksIndonesia
                        )
                      }
                      aria-label={`Salin ayat ${ayah.nomorAyat}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--line)] text-[11px] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
                    >
                      {copiedAyah === ayah.nomorAyat ? (
                        <Check className="w-3.5 h-3.5 text-[var(--mint)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Salin</span>
                    </button>
                  </div>
                </div>

                <p className={`font-arabic ${arabicClass} text-right text-[var(--text)] leading-[2.2]`}>
                  {ayah.teksArab}
                </p>

                {showLatin && (
                  <p className="text-[14px] font-bold text-[var(--mint)] leading-relaxed">
                    {ayah.teksLatin}
                  </p>
                )}

                {showTranslation && (
                  <p className="text-[15px] font-semibold text-[var(--text)] leading-relaxed border-t border-[var(--line)] pt-3">
                    {ayah.teksIndonesia}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  const headerMeta: Record<LibraryTab, {eyebrow: string; titleTop: string; titleBottom: string; desc: string}> = {
    quran: {
      eyebrow: 'Al-Qur’an 114 surah',
      titleTop: 'Baca perlahan.',
      titleBottom: 'Pahami maknanya.',
      desc: 'Teks Arab, latin, terjemahan bahasa Indonesia, audio per surah, dan penanda bacaan tersimpan otomatis.',
    },
    hadits: {
      eyebrow: 'Kumpulan Hadits Sahih',
      titleTop: 'Sunnah Nabi.',
      titleBottom: 'Pedoman hidup.',
      desc: 'Ribuan hadits asli berbahasa Arab dan terjemahan Indonesia dari Shahihain (Bukhari & Muslim) serta 5 kitab hadits mu’tabar.',
    },
    kitab: {
      eyebrow: 'Khazanah Kitab Kuning & Ilmu Hikmah',
      titleTop: 'Warisan ulama.',
      titleBottom: 'Tersusun rapi.',
      desc: '8.589 kitab klasik lengkap teks Arab & terjemahan Bahasa Indonesia, termasuk kategori khusus Ilmu Hikmah, Tauhid, Fikih, Nahwu, Tafsir, Hadits, dan Sejarah.',
    },
  };
  const h = headerMeta[libraryTab];

  return (
    <div className="space-y-6 view-enter">
      <div>
        <p className="text-[12px] font-bold text-[var(--mint)]">{h.eyebrow}</p>
        <h1 className="mt-1 font-display text-[32px] sm:text-[40px] leading-[1.12] text-[var(--text)]">
          {h.titleTop}
          <br />
          <em className="italic font-normal text-[var(--mint)]">{h.titleBottom}</em>
        </h1>
        <p className="mt-2.5 text-[14px] font-semibold text-[var(--muted)] max-w-xl">
          {h.desc}
        </p>
      </div>

      {/* 3-tab library navigation */}
      <div
        className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)]"
        role="tablist"
        aria-label="Pustaka Islam"
      >
        {(
          [
            {id: 'quran', label: 'Al-Qur’an', sub: '114 Surah', Icon: BookOpen},
            {id: 'hadits', label: 'Hadits Sahih', sub: '36.313+', Icon: BookText},
            {id: 'kitab', label: 'Kitab Kuning', sub: '8.589', Icon: Library},
          ] as const
        ).map(({id, label, sub, Icon}) => {
          const active = libraryTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchLibraryTab(id)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-xl text-center transition-colors border ${
                active
                  ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="leading-tight">
                <span className="block text-[12px] sm:text-[13px] font-bold whitespace-nowrap">
                  {label}
                </span>
                <span className="block text-[10px] font-semibold opacity-80">{sub}</span>
              </span>
            </button>
          );
        })}
      </div>

      {libraryTab === 'hadits' && <HadithView onToast={onToast} />}

      {libraryTab === 'kitab' && <KitabKuningView onToast={onToast} />}

      {libraryTab === 'quran' && (
        <>
      {bookmark && (
        <button
          type="button"
          onClick={() => openSurah(bookmark.surahNumber)}
          className="ramadan-panel-interactive w-full rounded-2xl p-4 flex items-center justify-between gap-4 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--gold-soft)] border border-[var(--gold)]/35 text-[var(--gold)] shrink-0">
              <Bookmark className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-[var(--gold)] font-medium">Terakhir dibaca</p>
              <p className="text-[14px] font-semibold text-[var(--text)] truncate">
                QS. {bookmark.surahName} · Ayat {bookmark.ayahNumber}
              </p>
            </div>
          </div>
          <span className="text-[12px] font-medium text-[var(--mint)] shrink-0">Lanjutkan</span>
        </button>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama surah, nomor, atau arti (mis. Al-Kahfi, Yasin, Pembukaan)..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
        />
      </div>

      {loadingList ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[var(--muted)] text-[14px]">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--mint)]" />
          <span>Memuat 114 surah...</span>
        </div>
      ) : listError ? (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] text-amber-900 dark:text-amber-200">
          {listError}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSurahs.map((surah) => (
            <button
              key={surah.nomor}
              type="button"
              onClick={() => openSurah(surah.nomor)}
              className="ramadan-panel-interactive rounded-2xl p-4 text-left flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--line)] font-mono-num text-[12px] font-semibold text-[var(--mint)] shrink-0">
                  {surah.nomor}
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[var(--text)] truncate">
                    {surah.namaLatin}
                  </p>
                  <p className="text-[11px] text-[var(--muted)] truncate">
                    {surah.arti} · {surah.jumlahAyat} ayat
                  </p>
                </div>
              </div>
              <span className="font-arabic text-[20px] text-[var(--gold)] shrink-0 leading-none">
                {surah.nama}
              </span>
            </button>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
