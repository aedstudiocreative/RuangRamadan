import {useEffect, useRef, useState} from 'react';
import {Headphones, Loader2, Pause, Play, SkipBack, SkipForward} from 'lucide-react';
import {QuranIndexData} from '../types/ramadan';
import {fetchQuranIndex} from '../services/ramadanApi';

interface MurotalViewProps {
  onToast: (msg: string) => void;
}

export function MurotalView({onToast}: MurotalViewProps) {
  const [index, setIndex] = useState<QuranIndexData | null>(null);
  const [selectedJuz, setSelectedJuz] = useState(1);
  const [currentAyah, setCurrentAyah] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [continuous, setContinuous] = useState(true);
  const [error, setError] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  const juzInfo = index?.juz[selectedJuz - 1];

  const getAyahReference = (globalAyah: number) => {
    if (!index) return `Ayat ${globalAyah}`;
    const surah = [...index.surahs].reverse().find((s) => s.start <= globalAyah);
    if (!surah) return `Ayat ${globalAyah}`;
    return `${surah.name} · Ayat ${globalAyah - surah.start + 1}`;
  };

  const playAyahNumber = (ayahNum: number, juzBounds?: {start: number; end: number}) => {
    const url = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${ayahNum}.mp3`;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const el = new Audio(url);
    audioRef.current = el;
    setCurrentAyah(ayahNum);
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
      const bounds = juzBounds || index?.juz[selectedJuz - 1];
      if (continuous && bounds && ayahNum < bounds.end) {
        playAyahNumber(ayahNum + 1, bounds);
      }
    };

    el.play().catch(() => {
      setLoadingAudio(false);
      setIsPlaying(false);
    });
  };

  const handleTogglePlay = () => {
    if (!index) return;
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      return;
    }
    if (audioRef.current && audioRef.current.src.includes(`/${currentAyah}.mp3`)) {
      audioRef.current.play().catch(() => {});
      return;
    }
    playAyahNumber(currentAyah);
  };

  const handleSelectJuz = (num: number) => {
    if (!index) return;
    setSelectedJuz(num);
    const bounds = index.juz[num - 1];
    setCurrentAyah(bounds.start);
    if (isPlaying) {
      playAyahNumber(bounds.start, bounds);
    } else if (audioRef.current) {
      audioRef.current.pause();
    }
  };

  const handleStep = (delta: number) => {
    if (!juzInfo) return;
    const target = Math.max(juzInfo.start, Math.min(juzInfo.end, currentAyah + delta));
    if (isPlaying) {
      playAyahNumber(target);
    } else {
      setCurrentAyah(target);
    }
  };

  const progress = juzInfo
    ? ((currentAyah - juzInfo.start) / Math.max(1, juzInfo.end - juzInfo.start)) * 100
    : 0;

  return (
    <div className="space-y-6 view-enter">
      <div>
        <p className="text-[12px] font-medium text-[var(--mint)]">Al-Qur’an, menemani harimu</p>
        <h1 className="mt-1 font-display text-[32px] sm:text-[40px] leading-[1.12] text-[var(--text)]">
          Dengarkan ayat.
          <br />
          <em className="italic font-normal text-[var(--mint)]">Teduhkan hati.</em>
        </h1>
        <p className="mt-2.5 text-[14px] text-[var(--muted)] max-w-xl">
          Murotal lengkap 30 juz oleh Syaikh Mishary Rashid Alafasy via Al Quran Cloud CDN.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] text-amber-900 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* Player Card */}
      <section className="ramadan-panel rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="grid place-items-center w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold)] shrink-0">
              <Headphones className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[var(--gold)]">Sedang dipilih · Juz {selectedJuz}</p>
              <h2 className="font-display text-[22px] sm:text-[26px] text-[var(--text)] leading-tight truncate">
                {getAyahReference(currentAyah)}
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                Mishary Rashid Alafasy · 128 kbps MP3
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-1.5 w-full rounded-full bg-[var(--line)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--mint)] transition-all duration-300"
              style={{width: `${progress}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)] font-mono-num">
            <span>
              Ayat {juzInfo ? currentAyah - juzInfo.start + 1 : 0} dari{' '}
              {juzInfo ? juzInfo.end - juzInfo.start + 1 : 0}
            </span>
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
              disabled={!index}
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

          <label className="inline-flex items-center gap-2 text-[12px] text-[var(--muted)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={continuous}
              onChange={(e) => setContinuous(e.target.checked)}
              className="w-4 h-4 accent-[var(--mint)] rounded"
            />
            <span>Lanjut otomatis ke ayat berikutnya</span>
          </label>
        </div>
      </section>

      {/* 30 Juz Selector Grid */}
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
    </div>
  );
}
