import {useMemo, useState} from 'react';
import {Check, Drum, Loader2, LocateFixed, RefreshCw, Search, Settings2} from 'lucide-react';
import {CountdownSummary} from '../hooks/useClockAndCountdown';
import {DailyPrayerTimes, LocationState, PrayerCity, SahurAlarmSettings} from '../types/ramadan';
import {SAHUR_TRACKS} from '../data/dailyContent';
import {MonthlyScheduleResult} from '../services/prayerService';

interface ScheduleViewProps {
  countdown: CountdownSummary;
  location: LocationState;
  cities: PrayerCity[];
  scheduleResult: MonthlyScheduleResult | null;
  todaySchedule: DailyPrayerTimes | null;
  loading: boolean;
  error: string;
  gpsLoading: boolean;
  tzLabel: string;
  sahurAlarm?: SahurAlarmSettings;
  onOpenSahurSettings?: () => void;
  onDetectGPS: () => void;
  onSelectCity: (city: PrayerCity) => void;
  onRefresh: () => void;
}

const ALL_SLOTS: {key: keyof Omit<DailyPrayerTimes, 'dateISO' | 'label'>; label: string}[] = [
  {key: 'imsak', label: 'Imsak'},
  {key: 'subuh', label: 'Subuh'},
  {key: 'terbit', label: 'Terbit'},
  {key: 'dhuha', label: 'Dhuha'},
  {key: 'dzuhur', label: 'Dzuhur'},
  {key: 'ashar', label: 'Ashar'},
  {key: 'maghrib', label: 'Maghrib'},
  {key: 'isya', label: 'Isya'},
];

export function ScheduleView({
  countdown,
  location,
  cities,
  scheduleResult,
  todaySchedule,
  loading,
  error,
  gpsLoading,
  tzLabel,
  sahurAlarm,
  onOpenSahurSettings,
  onDetectGPS,
  onSelectCity,
  onRefresh,
}: ScheduleViewProps) {
  const [cityQuery, setCityQuery] = useState('');
  const [showCityList, setShowCityList] = useState(false);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return cities.slice(0, 40);
    return cities.filter((c) => c.lokasi.toLowerCase().includes(q)).slice(0, 50);
  }, [cities, cityQuery]);

  return (
    <div className="space-y-6 sm:space-y-8 view-enter">
      <div>
        <p className="text-[12px] font-medium text-[var(--mint)]">Jadwal &amp; Imsakiyah</p>
        <h1 className="mt-1 font-display text-[32px] sm:text-[40px] leading-[1.12] text-[var(--text)]">
          Waktu untuk
          <br />
          <em className="italic font-normal text-[var(--mint)]">mendekat.</em>
        </h1>
        <p className="mt-2.5 text-[14px] text-[var(--muted)] max-w-xl">
          Otomatis menyesuaikan koordinat GPS akurat atau pilih kabupaten/kota resmi Kemenag RI.
        </p>
      </div>

      {/* Location selector card */}
      <section className="ramadan-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] text-[var(--muted)]">Lokasi aktif saat ini</p>
            <h2 className="text-[20px] font-semibold text-[var(--text)] mt-0.5 truncate">
              {location.label}
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {location.sublabel} · {scheduleResult?.source || 'Menunggu data'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDetectGPS}
              disabled={gpsLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[13px] hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap"
            >
              {gpsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>Deteksi GPS Akurat</span>
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Muat ulang jadwal"
              className="inline-flex items-center justify-center p-2.5 rounded-xl border border-[var(--line)] text-[var(--text)] hover:bg-[var(--panel-hover)] transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Manual Indonesian city search */}
        <div className="pt-3 border-t border-[var(--line)] relative">
          <label htmlFor="city-search" className="block text-[12px] text-[var(--muted)] mb-2">
            Atau pilih kabupaten / kota secara manual ({cities.length || 500}+ wilayah)
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="city-search"
              type="text"
              value={cityQuery}
              onFocus={() => setShowCityList(true)}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setShowCityList(true);
              }}
              placeholder="Cari kota: Malangbong, Garut, Bandung, Tasikmalaya, Surabaya..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
            />
          </div>

          {showCityList && (
            <div className="mt-2 rounded-2xl border border-[var(--line-strong)] bg-[var(--panel-solid)] max-h-60 overflow-y-auto divide-y divide-[var(--line)] shadow-xl z-20 relative">
              <div className="flex items-center justify-between px-3.5 py-2 text-[11px] text-[var(--muted)] sticky top-0 bg-[var(--panel-solid)] border-b border-[var(--line)]">
                <span>Menampilkan {filteredCities.length} hasil</span>
                <button
                  type="button"
                  onClick={() => setShowCityList(false)}
                  className="text-[var(--mint)] font-medium hover:underline"
                >
                  Tutup
                </button>
              </div>
              {filteredCities.length === 0 ? (
                <div className="px-4 py-4 text-[13px] text-[var(--muted)]">
                  Kota tidak ditemukan. Coba kata kunci lain.
                </div>
              ) : (
                filteredCities.map((c) => {
                  const selected = location.mode === 'city' && location.cityId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onSelectCity(c);
                        setShowCityList(false);
                        setCityQuery('');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-[13px] flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-[var(--active-bg)] text-[var(--mint)] font-semibold'
                          : 'text-[var(--text)] hover:bg-[var(--panel-hover)]'
                      }`}
                    >
                      <span>{c.lokasi}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 px-4 py-3 text-[13px] text-amber-900 dark:text-amber-200">
          {error}
        </div>
      )}

      {/* Today's full 8-slot prayer grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-semibold text-[var(--text)]">Jadwal hari ini</h2>
            <p className="text-[12px] text-[var(--muted)]">
              {todaySchedule?.label || 'Memuat tanggal...'} · {tzLabel}
            </p>
          </div>
          <div className="text-right">
            <span className="block text-[11px] text-[var(--gold)] font-medium">
              {countdown.isFastingHours ? 'Berbuka dalam' : 'Imsak dalam'}
            </span>
            <span className="font-mono-num text-[22px] font-semibold text-[var(--text)]">
              {countdown.fastRemainingFormatted}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ALL_SLOTS.map(({key, label}) => {
            const isNext = countdown.nextPrayerKey === key;
            const isMaghrib = key === 'maghrib';
            return (
              <div
                key={key}
                className={`rounded-2xl p-4 border transition-colors ${
                  isNext
                    ? 'bg-[var(--active-bg)] border-[var(--line-strong)]'
                    : isMaghrib
                      ? 'bg-[var(--gold-soft)] border-[var(--gold)]/35'
                      : 'bg-[var(--panel)] border-[var(--line)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[12px] font-medium ${
                      isNext
                        ? 'text-[var(--mint)]'
                        : isMaghrib
                          ? 'text-[var(--gold)]'
                          : 'text-[var(--muted)]'
                    }`}
                  >
                    {label}
                  </span>
                  {isNext && (
                    <span className="text-[10px] font-medium text-[var(--mint)]">Berikutnya</span>
                  )}
                  {!isNext && isMaghrib && (
                    <span className="text-[10px] font-medium text-[var(--gold)]">Berbuka</span>
                  )}
                </div>
                <div className="mt-2 font-mono-num text-[24px] font-semibold text-[var(--text)]">
                  {loading ? '--:--' : todaySchedule?.[key] || '--:--'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom manual Sahur wake-up schedule row */}
        {sahurAlarm && (
          <div className="rounded-2xl border border-[var(--gold)]/35 bg-[var(--gold-soft)]/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl border border-[var(--gold)]/40 bg-[var(--panel-solid)] text-[var(--gold)] grid place-items-center shrink-0">
                <Drum className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold text-[var(--text)]">
                    Jadwal Khusus Sahur
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-[var(--gold)]/35 bg-[var(--panel-solid)] text-[var(--gold)]">
                    {sahurAlarm.enabled ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="text-[11.5px] font-semibold text-[var(--muted)] truncate mt-0.5">
                  <span className="font-mono-num text-[var(--text)] font-bold">
                    {sahurAlarm.time} {tzLabel}
                  </span>{' '}
                  · {(SAHUR_TRACKS.find((t) => t.id === sahurAlarm.track) || SAHUR_TRACKS[0]).label}
                </p>
              </div>
            </div>
            {onOpenSahurSettings && (
              <button
                type="button"
                onClick={onOpenSahurSettings}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--gold)]/45 bg-[var(--panel-solid)] text-[12px] font-bold text-[var(--gold)] hover:bg-[var(--gold-soft)] transition-colors whitespace-nowrap shrink-0"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Atur Sahur</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Full monthly Imsakiyah table */}
      <section className="ramadan-panel rounded-3xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-semibold text-[var(--text)]">
              Tabel Imsakiyah bulanan
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              Periode {scheduleResult?.monthKey || 'bulan ini'} · {location.label}
            </p>
          </div>
          <span className="text-[11px] text-[var(--muted)]">
            Geser ke samping pada layar kecil
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[var(--line)] text-[12px] text-[var(--muted)] bg-[var(--bg-elevated)]/60">
                <th className="py-3 px-4 font-medium">Tanggal</th>
                <th className="py-3 px-3 font-medium">Imsak</th>
                <th className="py-3 px-3 font-medium">Subuh</th>
                <th className="py-3 px-3 font-medium">Terbit</th>
                <th className="py-3 px-3 font-medium">Dzuhur</th>
                <th className="py-3 px-3 font-medium">Ashar</th>
                <th className="py-3 px-3 font-medium text-[var(--gold)]">Maghrib</th>
                <th className="py-3 px-3 font-medium">Isya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[13px]">
              {!scheduleResult || scheduleResult.days.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[var(--muted)]">
                    {loading ? 'Memuat jadwal Imsakiyah...' : 'Jadwal belum tersedia.'}
                  </td>
                </tr>
              ) : (
                scheduleResult.days.map((row) => {
                  const isToday = todaySchedule?.dateISO === row.dateISO;
                  return (
                    <tr
                      key={row.dateISO}
                      className={
                        isToday
                          ? 'bg-[var(--active-bg)] text-[var(--mint)] font-semibold'
                          : 'text-[var(--text)] hover:bg-[var(--panel-hover)]/45'
                      }
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {row.label}
                        {isToday && (
                          <span className="ml-2 text-[10px] font-medium text-[var(--gold)]">
                            Hari ini
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num">{row.imsak}</td>
                      <td className="py-2.5 px-3 font-mono-num">{row.subuh}</td>
                      <td className="py-2.5 px-3 font-mono-num text-[var(--muted)]">{row.terbit}</td>
                      <td className="py-2.5 px-3 font-mono-num">{row.dzuhur}</td>
                      <td className="py-2.5 px-3 font-mono-num">{row.ashar}</td>
                      <td className="py-2.5 px-3 font-mono-num text-[var(--gold)] font-semibold">
                        {row.maghrib}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num">{row.isya}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
