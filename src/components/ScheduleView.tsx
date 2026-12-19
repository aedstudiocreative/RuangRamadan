import {useMemo, useState} from 'react';
import {
  Bell,
  BellOff,
  Check,
  Loader2,
  LocateFixed,
  RefreshCw,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import {CountdownSummary} from '../hooks/useClockAndCountdown';
import {
  AdzanTrackId,
  DailyPrayerTimes,
  LocationState,
  NotifiablePrayerKey,
  NotificationSettings,
  PrayerCity,
} from '../types/ramadan';
import {ADZAN_TRACKS, PRAYER_LABELS} from '../data/dailyContent';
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
  notifSettings: NotificationSettings;
  notifPermission: NotificationPermission | 'unsupported';
  adzanPlaying: boolean;
  nativeAlarmCount: number;
  isNativeAndroid: boolean;
  onDetectGPS: () => void;
  onSelectCity: (city: PrayerCity) => void;
  onRefresh: () => void;
  onUpdateNotifSettings: (next: NotificationSettings) => void;
  onRequestNotifPermission: () => void;
  onTestSound: () => void;
  onStopSound: () => void;
  onTestNotification: () => void;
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

const NOTIFIABLE_KEYS: NotifiablePrayerKey[] = ['imsak', 'subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];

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
  notifSettings,
  notifPermission,
  adzanPlaying,
  nativeAlarmCount,
  isNativeAndroid,
  onDetectGPS,
  onSelectCity,
  onRefresh,
  onUpdateNotifSettings,
  onRequestNotifPermission,
  onTestSound,
  onStopSound,
  onTestNotification,
}: ScheduleViewProps) {
  const [cityQuery, setCityQuery] = useState('');
  const [showCityList, setShowCityList] = useState(false);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return cities.slice(0, 40);
    return cities.filter((c) => c.lokasi.toLowerCase().includes(q)).slice(0, 50);
  }, [cities, cityQuery]);

  const toggleMasterNotif = () => {
    if (!notifSettings.enabled && notifPermission !== 'granted' && notifPermission !== 'unsupported') {
      onRequestNotifPermission();
    }
    onUpdateNotifSettings({...notifSettings, enabled: !notifSettings.enabled});
  };

  const togglePrayerNotif = (key: NotifiablePrayerKey) => {
    onUpdateNotifSettings({
      ...notifSettings,
      prayers: {
        ...notifSettings.prayers,
        [key]: !notifSettings.prayers[key],
      },
    });
  };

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
      </section>

      {/* Prayer time notification settings */}
      <section className="ramadan-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid place-items-center w-11 h-11 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] shrink-0">
              {notifSettings.enabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
            </span>
            <div>
              <h2 className="text-[17px] font-semibold text-[var(--text)]">
                Notifikasi pengingat waktu sholat
              </h2>
              <p className="text-[13px] text-[var(--muted)] mt-0.5 leading-snug">
                {isNativeAndroid
                  ? notifSettings.enabled
                    ? `Mode APK Android aktif · ${nativeAlarmCount} alarm adzan penuh terjadwal otomatis untuk 7 hari ke depan.`
                    : 'Aktifkan untuk menjadwalkan alarm adzan penuh otomatis di latar belakang Android.'
                  : notifPermission === 'granted'
                    ? 'Izin notifikasi browser aktif. Suara adzan penuh diputar saat waktu sholat tiba.'
                    : notifPermission === 'denied'
                      ? 'Izin notifikasi ditolak di browser. Suara adzan tetap diputar saat aplikasi terbuka.'
                      : notifPermission === 'unsupported'
                        ? 'Browser ini tidak mendukung notifikasi sistem; suara adzan aktif di dalam aplikasi.'
                        : 'Aktifkan untuk menerima notifikasi & suara adzan penuh saat Imsak, Subuh, Dzuhur, Ashar, Maghrib & Isya.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={notifSettings.enabled}
            onClick={toggleMasterNotif}
            className={`relative w-12 h-7 rounded-full border transition-colors shrink-0 ${
              notifSettings.enabled
                ? 'bg-[var(--mint)] border-[var(--mint)]'
                : 'bg-[var(--bg-elevated)] border-[var(--line-strong)]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full transition-transform ${
                notifSettings.enabled
                  ? 'translate-x-6 bg-white dark:bg-[#071718]'
                  : 'translate-x-1 bg-[var(--muted)]'
              }`}
            />
          </button>
        </div>

        {/* Lead-time selector & audio test */}
        <div className="pt-4 border-t border-[var(--line)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium text-[var(--muted)] mb-2">Waktu pengingat</p>
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)]">
              {([0, 5, 10, 15] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdateNotifSettings({...notifSettings, leadMinutes: min})}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                    notifSettings.leadMinutes === min
                      ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {min === 0 ? 'Tepat waktu' : `${min} mnt sebelum`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {adzanPlaying ? (
              <button
                type="button"
                onClick={onStopSound}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/40 bg-rose-500/12 text-[12px] font-medium text-rose-700 dark:text-rose-300 hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Hentikan adzan</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onTestSound}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--line)] text-[12px] font-medium text-[var(--text)] hover:bg-[var(--panel-hover)] transition-colors whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4 text-[var(--gold)]" />
                <span>{notifSettings.adzanMode === 'full' ? 'Uji adzan penuh' : 'Uji nada'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTestNotification}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[12px] font-medium text-[var(--mint)] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Bell className="w-4 h-4" />
              <span>Kirim tes notifikasi</span>
            </button>
          </div>
        </div>

        {/* Full Adzan mode & muadzin selection */}
        <div className="pt-4 border-t border-[var(--line)] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] self-start">
              <button
                type="button"
                onClick={() => onUpdateNotifSettings({...notifSettings, adzanMode: 'full'})}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  notifSettings.adzanMode === 'full'
                    ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Suara adzan penuh
              </button>
              <button
                type="button"
                onClick={() => onUpdateNotifSettings({...notifSettings, adzanMode: 'chime'})}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  notifSettings.adzanMode === 'chime'
                    ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Nada lembut
              </button>
            </div>

            {notifSettings.adzanMode === 'full' && (
              <div className="flex items-center gap-2">
                <label htmlFor="adzan-track" className="text-[12px] text-[var(--muted)] whitespace-nowrap">
                  Muadzin:
                </label>
                <select
                  id="adzan-track"
                  value={notifSettings.adzanTrack}
                  onChange={(e) =>
                    onUpdateNotifSettings({
                      ...notifSettings,
                      adzanTrack: e.target.value as AdzanTrackId,
                    })
                  }
                  className="px-3 py-1.5 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] text-[12px] text-[var(--text)] focus:border-[var(--mint)] focus:outline-none"
                >
                  {ADZAN_TRACKS.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <p className="text-[11px] text-[var(--muted)] leading-relaxed">
            {isNativeAndroid
              ? 'Pada APK Android, rekaman adzan penuh sudah tertanam di dalam aplikasi (offline) dan diputar otomatis lewat channel alarm prioritas tinggi.'
              : 'Saat waktu Subuh tiba otomatis menggunakan bacaan adzan Subuh khusus. Pada build APK Android, adzan tersimpan offline di dalam aplikasi.'}
          </p>
        </div>

        {/* Sound toggle & volume */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-3 border-t border-[var(--line)]">
          <label className="inline-flex items-center gap-2.5 text-[13px] text-[var(--text)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={notifSettings.soundEnabled}
              onChange={(e) =>
                onUpdateNotifSettings({...notifSettings, soundEnabled: e.target.checked})
              }
              className="w-4 h-4 rounded accent-[var(--mint)]"
            />
            <span>Bunyikan suara saat notifikasi tiba</span>
          </label>
          <div className="flex items-center gap-3 flex-1 max-w-xs">
            <span className="text-[12px] text-[var(--muted)] whitespace-nowrap">Volume</span>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              value={notifSettings.volume}
              onChange={(e) =>
                onUpdateNotifSettings({...notifSettings, volume: Number(e.target.value)})
              }
              className="flex-1 accent-[var(--mint)]"
            />
            <span className="font-mono-num text-[12px] text-[var(--muted)] w-9 text-right">
              {Math.round(notifSettings.volume * 100)}%
            </span>
          </div>
        </div>

        {/* Per-prayer checkboxes */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-[var(--line)]">
          {NOTIFIABLE_KEYS.map((key) => {
            const active = notifSettings.prayers[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => togglePrayerNotif(key)}
                className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-[13px] transition-colors ${
                  active
                    ? 'bg-[var(--active-bg)]/70 border-[var(--line-strong)] text-[var(--text)]'
                    : 'bg-transparent border-[var(--line)] text-[var(--muted)]'
                }`}
              >
                <span className="truncate">{PRAYER_LABELS[key]}</span>
                <span
                  className={`w-4 h-4 rounded border grid place-items-center shrink-0 ${
                    active
                      ? 'bg-[var(--mint)] border-[var(--mint)] text-white dark:text-[#071718]'
                      : 'border-[var(--line-strong)]'
                  }`}
                >
                  {active && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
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
