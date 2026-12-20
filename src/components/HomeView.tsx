import {useEffect, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  HandHeart,
  Headphones,
  LayoutGrid,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {CountdownSummary} from '../hooks/useClockAndCountdown';
import {
  DailyPrayerTimes,
  HabitItem,
  LocationState,
  MealPlans,
  NavTab,
  NotifiablePrayerKey,
} from '../types/ramadan';
import {
  fetchAyatPilihan,
  fetchMutiaraIslami,
  RotatingQuoteItem,
} from '../services/ramadanApi';
import {IftarCountdownWidget} from './IftarCountdownWidget';

interface HomeViewProps {
  titleTop: string;
  titleBottom: string;
  quote: {text: string; source: string};
  tzLabel: string;
  countdown: CountdownSummary;
  todaySchedule: DailyPrayerTimes | null;
  location: LocationState;
  scheduleLoading: boolean;
  notificationsEnabled: boolean;
  habits: HabitItem[];
  meals: MealPlans;
  onToggleHabit: (id: string) => void;
  onResetHabits: () => void;
  onAddMeal: (type: 'sahur' | 'buka', text: string) => void;
  onRemoveMeal: (type: 'sahur' | 'buka', index: number) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenQibla: () => void;
  onToggleMiniWidget: () => void;
  miniWidgetOpen: boolean;
}

const SHORT_PRAYERS: {key: NotifiablePrayerKey; label: string}[] = [
  {key: 'imsak', label: 'Imsak'},
  {key: 'subuh', label: 'Subuh'},
  {key: 'dzuhur', label: 'Dzuhur'},
  {key: 'ashar', label: 'Ashar'},
  {key: 'maghrib', label: 'Maghrib'},
  {key: 'isya', label: 'Isya'},
];

export function HomeView({
  titleTop,
  titleBottom,
  quote,
  tzLabel,
  countdown,
  todaySchedule,
  location,
  scheduleLoading,
  notificationsEnabled,
  habits,
  meals,
  onToggleHabit,
  onResetHabits,
  onAddMeal,
  onRemoveMeal,
  onNavigate,
  onOpenQibla,
  onToggleMiniWidget,
  miniWidgetOpen,
}: HomeViewProps) {
  const [mealTab, setMealTab] = useState<'sahur' | 'buka'>('sahur');
  const [mealInput, setMealInput] = useState('');
  const [pearls, setPearls] = useState<RotatingQuoteItem[]>([]);
  const [pearlIdx, setPearlIdx] = useState(0);
  const [ayatList, setAyatList] = useState<RotatingQuoteItem[]>([]);
  const [ayatIdx, setAyatIdx] = useState(0);

  useEffect(() => {
    let active = true;
    fetchMutiaraIslami()
      .then((list) => {
        if (active && list.length > 0) setPearls(list);
      })
      .catch(() => {});
    fetchAyatPilihan()
      .then((list) => {
        if (active && list.length > 0) setAyatList(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (pearls.length <= 1 && ayatList.length <= 1) return;
    const timer = window.setInterval(() => {
      if (pearls.length > 1) {
        setPearlIdx((prev) => (prev + 1) % pearls.length);
      }
      if (ayatList.length > 1) {
        setAyatIdx((prev) => (prev + 1) % ayatList.length);
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [pearls.length, ayatList.length]);

  const currentPearl = pearls[pearlIdx] || {
    text: 'Temani harimu dengan niat baik dan langkah kecil; setiap amal tulus akan menemukan jalannya menuju berkah.',
    source: 'Mutiara Harian',
  };
  const currentAyat: RotatingQuoteItem = ayatList[ayatIdx] || {
    text: quote.text,
    source: quote.source,
  };

  const completedCount = habits.filter((h) => h.done).length;
  const habitPct = Math.round((completedCount / Math.max(1, habits.length)) * 100);

  const handleMealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = mealInput.trim();
    if (!clean) return;
    onAddMeal(mealTab, clean);
    setMealInput('');
  };

  return (
    <div className="space-y-6 sm:space-y-8 view-enter">
      {/* Daily changing editorial intro matching Ruang Ramadan */}
      <div className="pt-1">
        <h1 className="font-display text-[32px] sm:text-[42px] leading-[1.12] tracking-tight text-[var(--text)] [text-wrap:balance]">
          {titleTop}
          <br />
          <em className="italic font-normal text-[var(--mint)]">{titleBottom}</em>
        </h1>
        <div key={`pearl-${pearlIdx}`} className="quote-fade mt-3 max-w-xl">
          <p className="text-[15px] text-[var(--muted)] leading-relaxed">
            {currentPearl.text}
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--muted)]/80">
            Mutiara Islami · Berganti otomatis tiap 10 detik · {tzLabel}
          </p>
        </div>
      </div>

      {/* Featured real-time Iftar / Imsak countdown widget */}
      <IftarCountdownWidget
        countdown={countdown}
        location={location}
        tzLabel={tzLabel}
        notificationsEnabled={notificationsEnabled}
        loading={scheduleLoading}
        onOpenSchedule={() => onNavigate('jadwal')}
        onToggleMiniWidget={onToggleMiniWidget}
        miniWidgetOpen={miniWidgetOpen}
      />

      {/* Compact today's 6 prayer times strip */}
      <section aria-label="Jadwal salat hari ini">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-[16px] font-semibold text-[var(--text)]">Jadwal hari ini</h2>
          <button
            type="button"
            onClick={() => onNavigate('jadwal')}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--mint)] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Lihat Imsakiyah</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {SHORT_PRAYERS.map(({key, label}) => {
            const isNext = countdown.nextPrayerKey === key;
            const timeVal = todaySchedule ? todaySchedule[key] : '--:--';
            return (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate('jadwal')}
                className={`rounded-2xl px-3 py-3 text-left border transition-colors ${
                  isNext
                    ? 'bg-[var(--active-bg)] border-[var(--line-strong)]'
                    : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--line-strong)]'
                }`}
              >
                <span
                  className={`block text-[11px] font-medium ${
                    isNext ? 'text-[var(--mint)]' : 'text-[var(--muted)]'
                  }`}
                >
                  {label}
                </span>
                <span className="mt-1 block font-mono-num text-[17px] font-semibold text-[var(--text)]">
                  {timeVal}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Kiblat & Widget Layar Utama teaser pair */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onOpenQibla}
          className="ramadan-panel-interactive rounded-2xl p-4 sm:p-5 flex items-center gap-4 text-left w-full"
        >
          <span className="grid place-items-center w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold)] shrink-0">
            <Compass className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-[var(--text)]">Arah Kiblat</span>
            <span className="block text-[12px] text-[var(--muted)] mt-0.5 leading-snug">
              Hitung bearing akurat dari lokasimu ke Ka’bah beserta kompas.
            </span>
          </span>
          <span className="text-[12px] font-medium text-[var(--mint)] shrink-0">Buka</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('widget')}
          className="ramadan-panel-interactive rounded-2xl p-4 sm:p-5 flex items-center gap-4 text-left w-full"
        >
          <span className="grid place-items-center w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-semibold text-[var(--text)]">
              Widget layar utama
            </span>
            <span className="block text-[12px] text-[var(--muted)] mt-0.5 leading-snug">
              Pasang PWA, mode mengambang &amp; pratinjau widget real-time.
            </span>
          </span>
          <span className="text-[12px] font-medium text-[var(--mint)] shrink-0">Buka</span>
        </button>
      </div>

      {/* Quick spaces matching Ruang Ramadan: Do'a, Qur'an, Murotal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">Ruang untuk berdoa</h2>
            <button
              type="button"
              onClick={() => onNavigate('doa')}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--mint)] hover:underline whitespace-nowrap"
            >
              <span>Buka Do’a</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('doa')}
            className="ramadan-panel-interactive rounded-2xl p-4 flex items-center gap-3.5 text-left w-full"
          >
            <span className="grid place-items-center w-11 h-11 rounded-xl border border-[var(--line)] bg-[var(--active-bg)]/60 text-[var(--mint)] shrink-0">
              <HandHeart className="w-5 h-5" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-semibold text-[var(--text)]">
                Doa, dzikir &amp; shalawat Nabi
              </span>
              <span className="block text-[12px] text-[var(--muted)] truncate mt-0.5">
                384 doa &amp; hikmah · 204 dzikir · 37 shalawat terverifikasi
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
          </button>
        </section>

        <section>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-[15px] font-semibold text-[var(--text)]">Baca &amp; simak</h2>
            <button
              type="button"
              onClick={() => onNavigate('quran')}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--mint)] hover:underline whitespace-nowrap"
            >
              <span>Buka Qur’an</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('quran')}
            className="ramadan-panel-interactive rounded-2xl p-4 flex items-center gap-3.5 text-left w-full"
          >
            <span className="grid place-items-center w-11 h-11 rounded-xl border border-[var(--line)] bg-[var(--active-bg)]/60 text-[var(--mint)] shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-semibold text-[var(--text)]">
                Al-Qur’an 114 surah &amp; 30 juz
              </span>
              <span className="block text-[12px] text-[var(--muted)] truncate mt-0.5">
                Terjemahan Indonesia &amp; penanda bacaan
              </span>
            </span>
            <ArrowRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
          </button>
        </section>
      </div>

      {/* Murotal teaser */}
      <button
        type="button"
        onClick={() => onNavigate('murotal')}
        className="ramadan-panel-interactive rounded-2xl p-4 flex items-center gap-4 text-left w-full"
      >
        <span className="grid place-items-center w-11 h-11 rounded-xl border border-[var(--line)] bg-[var(--gold-soft)] text-[var(--gold)] shrink-0">
          <Headphones className="w-5 h-5" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[14px] font-semibold text-[var(--text)]">
            Murotal lengkap 30 juz
          </span>
          <span className="block text-[12px] text-[var(--muted)] mt-0.5">
            Mishary Rashid Alafasy · Streaming audio per ayat
          </span>
        </span>
        <ArrowRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
      </button>

      {/* Interactive worship checklist + Sahur/Buka planner */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="ramadan-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-[17px] font-semibold text-[var(--text)]">Checklist ibadah</h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {completedCount} dari {habits.length} ditandai · {habitPct}% hari ini
              </p>
            </div>
            <button
              type="button"
              onClick={onResetHabits}
              className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)] hover:text-[var(--text)] px-2.5 py-1.5 rounded-lg border border-[var(--line)] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Ulangi</span>
            </button>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[var(--line)] overflow-hidden mb-4">
            <div
              className="h-full rounded-full bg-[var(--mint)] transition-all duration-300"
              style={{width: `${habitPct}%`}}
            />
          </div>

          <div className="divide-y divide-[var(--line)]">
            {habits.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onToggleHabit(h.id)}
                className="w-full py-3 flex items-start gap-3 text-left group"
              >
                <span
                  className={`mt-0.5 grid place-items-center w-5 h-5 rounded-md border transition-colors shrink-0 ${
                    h.done
                      ? 'bg-[var(--mint)] border-[var(--mint)] text-white dark:text-[#071718]'
                      : 'border-[var(--line-strong)] bg-transparent group-hover:border-[var(--mint)]'
                  }`}
                >
                  {h.done && <Check className="w-3.5 h-3.5" strokeWidth={2.8} />}
                </span>
                <span className="flex-1 min-w-0">
                  <span
                    className={`block text-[14px] font-medium transition-colors ${
                      h.done ? 'line-through text-[var(--muted)]' : 'text-[var(--text)]'
                    }`}
                  >
                    {h.title}
                  </span>
                  <span className="block text-[12px] text-[var(--muted)]/85 mt-0.5">
                    {h.subtitle}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="ramadan-panel rounded-3xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-[17px] font-semibold text-[var(--text)]">
                Rencana sahur &amp; buka
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                Tersimpan otomatis di perangkat ini
              </p>
            </div>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] self-start mb-4">
            <button
              type="button"
              onClick={() => setMealTab('sahur')}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                mealTab === 'sahur'
                  ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Sahur
            </button>
            <button
              type="button"
              onClick={() => setMealTab('buka')}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                mealTab === 'buka'
                  ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Buka puasa
            </button>
          </div>

          <ul className="divide-y divide-[var(--line)] flex-1">
            {meals[mealTab].length === 0 ? (
              <li className="py-5 text-[13px] text-[var(--muted)]">
                Belum ada menu {mealTab}. Tambahkan ide di bawah.
              </li>
            ) : (
              meals[mealTab].map((item, idx) => (
                <li key={`${mealTab}-${idx}`} className="py-3 flex items-center justify-between gap-3">
                  <span className="text-[14px] text-[var(--text)]">{item}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveMeal(mealTab, idx)}
                    aria-label={`Hapus ${item}`}
                    className="p-1.5 rounded-lg text-[var(--muted)] hover:text-rose-600 dark:hover:text-rose-400 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))
            )}
          </ul>

          <form onSubmit={handleMealSubmit} className="mt-4 flex items-center gap-2">
            <input
              type="text"
              value={mealInput}
              onChange={(e) => setMealInput(e.target.value)}
              maxLength={80}
              placeholder={mealTab === 'sahur' ? 'Misalnya: sup sayur' : 'Misalnya: kolak pisang'}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[13px] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah</span>
            </button>
          </form>
        </section>
      </div>

      {/* Auto-rotating verified Qur'an verse */}
      <blockquote className="pt-6 pb-2 border-t border-[var(--line)] text-center max-w-2xl mx-auto">
        <div key={`ayat-${ayatIdx}`} className="quote-fade">
          {currentAyat.arabic && (
            <p className="font-arabic text-[22px] sm:text-[26px] leading-[2] text-[var(--mint)] mb-2">
              {currentAyat.arabic}
            </p>
          )}
          <p className="font-display italic text-[19px] sm:text-[22px] leading-relaxed text-[var(--text)]">
            “{currentAyat.text}”
          </p>
          <footer className="mt-2 text-[12px] text-[var(--muted)]">
            {currentAyat.source} · Berganti otomatis tiap 10 detik
          </footer>
        </div>
      </blockquote>
    </div>
  );
}
