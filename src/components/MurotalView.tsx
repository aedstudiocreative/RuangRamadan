import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Headphones,
  Loader2,
  Pause,
  Play,
  Repeat1,
  Search,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import {QuranIndexData} from '../types/ramadan';
import {fetchQuranIndex} from '../services/ramadanApi';
import {
  RUQYAH_CATEGORIES,
  RUQYAH_PASSAGES,
  RUQYAH_RECITERS,
  RuqyahCategoryId,
  RuqyahPassage,
  buildAyahAudioUrl,
  countRuqyahAyahs,
  expandRuqyahTracks,
} from '../data/ruqyah';

interface MurotalViewProps {
  onToast: (msg: string) => void;
}

type MurotalMode = 'juz' | 'ruqyah';

const CATEGORY_LABEL_MAP = Object.fromEntries(
  RUQYAH_CATEGORIES.map((c) => [c.id, c.label])
) as Record<RuqyahCategoryId, string>;

const TOTAL_RUQYAH_AYAHS = countRuqyahAyahs();
const TOTAL_RUQYAH_STREAMS = TOTAL_RUQYAH_AYAHS * RUQYAH_RECITERS.length;

export function MurotalView({onToast}: MurotalViewProps) {
  const [index, setIndex] = useState<QuranIndexData | null>(null);
  const [mode, setMode] = useState<MurotalMode>('juz');
  const [reciterId, setReciterId] = useState<string>(RUQYAH_RECITERS[0].id);

  // 30 Juz state
  const [selectedJuz, setSelectedJuz] = useState(1);
  const [currentAyah, setCurrentAyah] = useState(1);

  // Ruqyah Syar'iyyah state
  const [ruqyahCategory, setRuqyahCategory] = useState<RuqyahCategoryId>('semua');
  const [ruqyahQuery, setRuqyahQuery] = useState('');
  const [activeRuqyahIndex, setActiveRuqyahIndex] = useState(0);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [continuous, setContinuous] = useState(true);
  const [repeatOne, setRepeatOne] = useState(false);
  const [error, setError] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeUrlRef = useRef<string>('');
  const stateRef = useRef({continuous, repeatOne});
  stateRef.current = {continuous, repeatOne};

  const reciter = useMemo(
    () => RUQYAH_RECITERS.find((r) => r.id === reciterId) || RUQYAH_RECITERS[0],
    [reciterId]
  );

  useEffect(() => {
    let active = true;
    fetchQuranIndex()
      .then((data) => {
        if (active) setIndex(data);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      });
    return () => {
      active = false;
      audioRef.current?.pause();
    };
  }, []);

  const allRuqyahTracks = useMemo(() => expandRuqyahTracks(index), [index]);

  const categoryCounts = useMemo(() => {
    const counts: Record<RuqyahCategoryId, number> = {
      semua: allRuqyahTracks.length || TOTAL_RUQYAH_AYAHS,
      utama: 0,
      sihir: 0,
      syifa: 0,
      tenang: 0,
      gangguan: 0,
    };
    if (allRuqyahTracks.length > 0) {
      for (const t of allRuqyahTracks) counts[t.category] += 1;
    } else {
      for (const p of RUQYAH_PASSAGES) counts[p.category] += p.endAyah - p.startAyah + 1;
    }
    return counts;
  }, [allRuqyahTracks]);

  const filteredRuqyahTracks = useMemo(() => {
    const q = ruqyahQuery.trim().toLowerCase();
    return allRuqyahTracks.filter((t) => {
      if (ruqyahCategory !== 'semua' && t.category !== ruqyahCategory) return false;
      if (!q) return true;
      return (
        t.passageTitle.toLowerCase().includes(q) ||
        t.surahName.toLowerCase().includes(q) ||
        t.benefit.toLowerCase().includes(q) ||
        CATEGORY_LABEL_MAP[t.category].toLowerCase().includes(q)
      );
    });
  }, [allRuqyahTracks, ruqyahCategory, ruqyahQuery]);

  const filteredPassages = useMemo(() => {
    const q = ruqyahQuery.trim().toLowerCase();
    return RUQYAH_PASSAGES.filter((p) => {
      if (ruqyahCategory !== 'semua' && p.category !== ruqyahCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.surahName.toLowerCase().includes(q) ||
        p.benefit.toLowerCase().includes(q) ||
        CATEGORY_LABEL_MAP[p.category].toLowerCase().includes(q)
      );
    });
  }, [ruqyahCategory, ruqyahQuery]);

  useEffect(() => {
    if (activeRuqyahIndex >= filteredRuqyahTracks.length && filteredRuqyahTracks.length > 0) {
      setActiveRuqyahIndex(0);
    }
  }, [filteredRuqyahTracks.length, activeRuqyahIndex]);

  const juzInfo = index?.juz[selectedJuz - 1];
  const currentRuqyahTrack = filteredRuqyahTracks[activeRuqyahIndex] || null;

  const getAyahReference = (globalAyah: number) => {
    if (!index) return `Ayat ${globalAyah}`;
    const surah = [...index.surahs].reverse().find((s) => s.start <= globalAyah);
    if (!surah) return `Ayat ${globalAyah}`;
    return `${surah.name} · Ayat ${globalAyah - surah.start + 1}`;
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setLoadingAudio(false);
  };

  const startStream = (
    globalAyah: number,
    onAdvanceNext: () => void,
    chosenReciter = reciter
  ) => {
    const url = buildAyahAudioUrl(chosenReciter, globalAyah);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const el = new Audio(url);
    audioRef.current = el;
    activeUrlRef.current = url;
    setLoadingAudio(true);

    el.oncanplay = () => setLoadingAudio(false);
    el.onplaying = () => {
      setLoadingAudio(false);
      setIsPlaying(true);
    };
    el.onpause = () => setIsPlaying(false);
    el.onerror = () => {
      setLoadingAudio(false);
      setIsPlaying(false);
      onToast('Audio ayat gagal dimuat. Periksa koneksi internet Anda.');
    };
    el.onended = () => {
      setIsPlaying(false);
      if (stateRef.current.repeatOne) {
        el.currentTime = 0;
        el.play().catch(() => {});
        return;
      }
      if (stateRef.current.continuous) {
        onAdvanceNext();
      }
    };

    el.play().catch(() => {
      setLoadingAudio(false);
      setIsPlaying(false);
    });
  };

  const playJuzAyah = (
    ayahNum: number,
    juzBounds?: {start: number; end: number},
    chosenReciter = reciter
  ) => {
    setCurrentAyah(ayahNum);
    startStream(
      ayahNum,
      () => {
        const bounds = juzBounds || index?.juz[selectedJuz - 1];
        if (bounds && ayahNum < bounds.end) {
          playJuzAyah(ayahNum + 1, bounds, chosenReciter);
        }
      },
      chosenReciter
    );
  };

  const playRuqyahAtIndex = (trackIdx: number, list = filteredRuqyahTracks, chosenReciter = reciter) => {
    const track = list[trackIdx];
    if (!track) return;
    setActiveRuqyahIndex(trackIdx);
    startStream(
      track.globalAyah,
      () => {
        if (trackIdx + 1 < list.length) {
          playRuqyahAtIndex(trackIdx + 1, list, chosenReciter);
        }
      },
      chosenReciter
    );
  };

  const handleTogglePlay = () => {
    if (!index) return;
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      return;
    }
    const targetGlobal = mode === 'juz' ? currentAyah : currentRuqyahTrack?.globalAyah;
    if (!targetGlobal) return;

    const targetUrl = buildAyahAudioUrl(reciter, targetGlobal);
    if (audioRef.current && activeUrlRef.current === targetUrl) {
      audioRef.current.play().catch(() => {});
      return;
    }
    if (mode === 'juz') {
      playJuzAyah(currentAyah);
    } else {
      playRuqyahAtIndex(activeRuqyahIndex);
    }
  };

  const handleSwitchMode = (nextMode: MurotalMode) => {
    if (nextMode === mode) return;
    stopAudio();
    setMode(nextMode);
  };

  const handleChangeReciter = (nextId: string) => {
    const nextReciter = RUQYAH_RECITERS.find((r) => r.id === nextId) || RUQYAH_RECITERS[0];
    setReciterId(nextReciter.id);
    if (isPlaying && index) {
      if (mode === 'juz') {
        playJuzAyah(currentAyah, undefined, nextReciter);
      } else {
        playRuqyahAtIndex(activeRuqyahIndex, filteredRuqyahTracks, nextReciter);
      }
    } else {
      activeUrlRef.current = '';
    }
  };

  const handleSelectJuz = (num: number) => {
    if (!index) return;
    setSelectedJuz(num);
    const bounds = index.juz[num - 1];
    setCurrentAyah(bounds.start);
    if (isPlaying) {
      playJuzAyah(bounds.start, bounds);
    } else {
      stopAudio();
      activeUrlRef.current = '';
    }
  };

  const handleStep = (delta: number) => {
    if (mode === 'juz') {
      if (!juzInfo) return;
      const target = Math.max(juzInfo.start, Math.min(juzInfo.end, currentAyah + delta));
      if (isPlaying) {
        playJuzAyah(target);
      } else {
        setCurrentAyah(target);
        activeUrlRef.current = '';
      }
    } else {
      if (filteredRuqyahTracks.length === 0) return;
      const target = Math.max(
        0,
        Math.min(filteredRuqyahTracks.length - 1, activeRuqyahIndex + delta)
      );
      if (isPlaying) {
        playRuqyahAtIndex(target);
      } else {
        setActiveRuqyahIndex(target);
        activeUrlRef.current = '';
      }
    }
  };

  const handlePlayPassageAyah = (passage: RuqyahPassage, ayahNum: number) => {
    const idx = filteredRuqyahTracks.findIndex(
      (t) => t.passageId === passage.id && t.ayahNumber === ayahNum
    );
    if (idx === -1) return;
    if (
      currentRuqyahTrack &&
      currentRuqyahTrack.passageId === passage.id &&
      currentRuqyahTrack.ayahNumber === ayahNum &&
      isPlaying
    ) {
      stopAudio();
      return;
    }
    playRuqyahAtIndex(idx);
  };

  const progress =
    mode === 'juz'
      ? juzInfo
        ? ((currentAyah - juzInfo.start) / Math.max(1, juzInfo.end - juzInfo.start)) * 100
        : 0
      : filteredRuqyahTracks.length > 0
        ? ((activeRuqyahIndex + 1) / filteredRuqyahTracks.length) * 100
        : 0;

  return (
    <div className="space-y-6 view-enter">
      {/* Header */}
      <div>
        <p className="text-[12px] font-medium text-[var(--mint)]">Al-Qur’an &amp; Ruqyah Syar’iyyah</p>
        <h1 className="mt-1 font-display text-[32px] sm:text-[40px] leading-[1.12] text-[var(--text)]">
          Dengarkan ayat.
          <br />
          <em className="italic font-normal text-[var(--mint)]">Teduhkan hati.</em>
        </h1>
        <p className="mt-2.5 text-[14px] text-[var(--muted)] max-w-xl">
          Murotal lengkap 30 juz serta {TOTAL_RUQYAH_AYAHS} ayat Ruqyah Syar’iyyah pilihan dari{' '}
          {RUQYAH_RECITERS.length} qari dunia ({TOTAL_RUQYAH_STREAMS.toLocaleString('id-ID')} rekaman
          audio).
        </p>
      </div>

      {/* Mode Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Mode Murotal"
        className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)] max-w-md"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'juz'}
          onClick={() => handleSwitchMode('juz')}
          className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-[13px] font-bold transition-colors whitespace-nowrap ${
            mode === 'juz'
              ? 'bg-[var(--mint)] text-white dark:text-[#071718] shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          <Headphones className="w-4 h-4 shrink-0" />
          <span>Murotal 30 Juz</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'ruqyah'}
          onClick={() => handleSwitchMode('ruqyah')}
          className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-[13px] font-bold transition-colors whitespace-nowrap ${
            mode === 'ruqyah'
              ? 'bg-[var(--mint)] text-white dark:text-[#071718] shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Ruqyah Syar’iyyah</span>
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] text-amber-900 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* Unified Player Card */}
      <section className="ramadan-panel rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="grid place-items-center w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold)] shrink-0 mt-0.5">
              {mode === 'ruqyah' ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Headphones className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[var(--gold)] uppercase tracking-wide">
                {mode === 'juz'
                  ? `Murotal · Juz ${selectedJuz}`
                  : currentRuqyahTrack
                    ? `Ruqyah · ${CATEGORY_LABEL_MAP[currentRuqyahTrack.category]}`
                    : 'Ruqyah Syar’iyyah'}
              </p>
              <h2 className="font-display text-[22px] sm:text-[26px] text-[var(--text)] leading-tight truncate mt-0.5">
                {mode === 'juz'
                  ? getAyahReference(currentAyah)
                  : currentRuqyahTrack
                    ? `${currentRuqyahTrack.surahName} · Ayat ${currentRuqyahTrack.ayahNumber}`
                    : 'Pilih ayat Ruqyah'}
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {reciter.name} · {reciter.bitrate} kbps MP3
              </p>
              {mode === 'ruqyah' && currentRuqyahTrack && (
                <p className="text-[12px] text-[var(--mint)] mt-1 leading-snug">
                  {currentRuqyahTrack.benefit}
                </p>
              )}
            </div>
          </div>

          {/* Qari selector */}
          <label className="flex flex-col gap-1 shrink-0 sm:min-w-[205px]">
            <span className="text-[11px] text-[var(--muted)] inline-flex items-center gap-1">
              <Volume2 className="w-3 h-3" />
              Pilih Qari
            </span>
            <select
              value={reciterId}
              onChange={(e) => handleChangeReciter(e.target.value)}
              aria-label="Pilih Qari Murotal"
              className="rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--text)] px-3 py-2 text-[12px] font-semibold focus:border-[var(--line-strong)] focus:outline-none"
            >
              {RUQYAH_RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.shortName} ({r.origin})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-2">
          <div className="h-1.5 w-full rounded-full bg-[var(--line)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--mint)] transition-all duration-300"
              style={{width: `${progress}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)] font-mono-num">
            {mode === 'juz' ? (
              <span>
                Ayat {juzInfo ? currentAyah - juzInfo.start + 1 : 0} dari{' '}
                {juzInfo ? juzInfo.end - juzInfo.start + 1 : 0}
              </span>
            ) : (
              <span>
                Bacaan {filteredRuqyahTracks.length > 0 ? activeRuqyahIndex + 1 : 0} dari{' '}
                {filteredRuqyahTracks.length} ayat
              </span>
            )}
            <span>{Math.round(progress)}% selesai</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Ayat sebelumnya"
              className="w-11 h-11 rounded-xl border border-[var(--line)] text-[var(--text)] grid place-items-center hover:bg-[var(--panel-hover)]"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={!index || (mode === 'ruqyah' && filteredRuqyahTracks.length === 0)}
              className="inline-flex items-center justify-center gap-2 min-w-[146px] h-11 px-5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[14px] hover:opacity-90 disabled:opacity-60"
            >
              {loadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{loadingAudio ? 'Memuat...' : isPlaying ? 'Jeda' : 'Putar'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Ayat berikutnya"
              className="w-11 h-11 rounded-xl border border-[var(--line)] text-[var(--text)] grid place-items-center hover:bg-[var(--panel-hover)]"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRepeatOne((v) => !v)}
              aria-pressed={repeatOne}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors ${
                repeatOne
                  ? 'border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)]'
                  : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Repeat1 className="w-3.5 h-3.5" />
              <span>Ulangi ayat</span>
            </button>

            <label className="inline-flex items-center gap-2 text-[12px] text-[var(--muted)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={continuous}
                onChange={(e) => setContinuous(e.target.checked)}
                className="w-4 h-4 accent-[var(--mint)] rounded"
              />
              <span>Lanjut otomatis</span>
            </label>
          </div>
        </div>
      </section>

      {/* Mode Content */}
      {mode === 'juz' ? (
        <section>
          <h2 className="text-[16px] font-semibold text-[var(--text)] mb-3">Pilih Juz (1–30)</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
            {Array.from({length: 30}, (_, i) => i + 1).map((num) => {
              const active = selectedJuz === num;
              const info = index?.juz[num - 1];
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleSelectJuz(num)}
                  className={`rounded-2xl p-3 text-left border transition-colors ${
                    active
                      ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                      : 'bg-[var(--panel)] border-[var(--line)] text-[var(--text)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <span className="block text-[10px] text-[var(--muted)]">Juz</span>
                  <span className="font-mono-num text-[20px] font-semibold leading-tight">{num}</span>
                  {info && (
                    <span className="block text-[10px] text-[var(--muted)] mt-0.5 font-mono-num">
                      {info.end - info.start + 1} ayat
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          {/* Category row + Search */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {RUQYAH_CATEGORIES.map((cat) => {
                const active = ruqyahCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setRuqyahCategory(cat.id);
                      setActiveRuqyahIndex(0);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                        : 'bg-[var(--panel)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    <span className="font-mono-num text-[11px] opacity-80">
                      ({categoryCounts[cat.id]})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={ruqyahQuery}
                onChange={(e) => {
                  setRuqyahQuery(e.target.value);
                  setActiveRuqyahIndex(0);
                }}
                placeholder="Cari ayat ruqyah, surah, atau manfaat (mis. Kursi, Sihir, Syifa, ‘Ain)..."
                aria-label="Cari ayat Ruqyah Syar'iyyah"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)] text-[13px] text-[var(--text)] placeholder:text-[var(--muted)]/75 focus:border-[var(--line-strong)] focus:outline-none"
              />
            </div>
          </div>

          {/* Ruqyah Passages List */}
          {filteredPassages.length === 0 ? (
            <div className="ramadan-panel rounded-2xl p-6 text-center text-[13px] text-[var(--muted)]">
              Tidak ada ayat Ruqyah yang cocok dengan pencarian Anda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredPassages.map((passage) => {
                const count = passage.endAyah - passage.startAyah + 1;
                const isPassageActive = currentRuqyahTrack?.passageId === passage.id;
                const ayahNumbers = Array.from({length: count}, (_, i) => passage.startAyah + i);

                return (
                  <article
                    key={passage.id}
                    className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                      isPassageActive
                        ? 'bg-[var(--active-bg)] border-[var(--line-strong)]'
                        : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--line-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[var(--gold)]">
                          {CATEGORY_LABEL_MAP[passage.category]} · {count} ayat
                        </p>
                        <h3 className="font-display text-[18px] leading-snug text-[var(--text)] mt-0.5">
                          {passage.title}
                        </h3>
                        <p className="text-[12px] text-[var(--muted)] mt-1 leading-relaxed">
                          {passage.benefit}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePlayPassageAyah(passage, passage.startAyah)}
                        disabled={!index}
                        aria-label={`Putar ${passage.title}`}
                        className={`shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-colors ${
                          isPassageActive && isPlaying
                            ? 'bg-[var(--mint)] border-[var(--mint)] text-white dark:text-[#071718]'
                            : 'border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--mint)] hover:bg-[var(--mint)] hover:text-white dark:hover:text-[#071718]'
                        }`}
                      >
                        {isPassageActive && isPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Individual clickable ayah buttons */}
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--line)]">
                      {ayahNumbers.map((num) => {
                        const isAyahActive = isPassageActive && currentRuqyahTrack?.ayahNumber === num;
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => handlePlayPassageAyah(passage, num)}
                            disabled={!index}
                            aria-label={`Putar ${passage.surahName} ayat ${num}`}
                            className={`min-w-[34px] h-7 px-2 rounded-lg text-[11px] font-mono-num border transition-colors ${
                              isAyahActive
                                ? 'bg-[var(--mint)] border-[var(--mint)] text-white dark:text-[#071718]'
                                : 'bg-[var(--bg-elevated)] border-[var(--line)] text-[var(--text)] hover:border-[var(--line-strong)]'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <p className="text-center text-[11px] text-[var(--muted)] pt-2">
            Audio ayat asli via Al Quran Cloud CDN ({reciter.name}). Disediakan sebagai ikhtiar doa
            &amp; pendampingan ibadah Ruqyah Syar’iyyah.
          </p>
        </section>
      )}
    </div>
  );
}
