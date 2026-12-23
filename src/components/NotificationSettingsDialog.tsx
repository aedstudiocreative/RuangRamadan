import {Bell, BellOff, Check, Square, Volume2} from 'lucide-react';
import {
  AdzanTrackId,
  NotifiablePrayerKey,
  NotificationSettings,
} from '../types/ramadan';
import {ADZAN_TRACKS, PRAYER_LABELS} from '../data/dailyContent';

const NOTIFIABLE_KEYS: NotifiablePrayerKey[] = [
  'imsak',
  'subuh',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
];

interface NotificationSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  notifSettings: NotificationSettings;
  notifPermission: NotificationPermission | 'unsupported';
  adzanPlaying: boolean;
  nativeAlarmCount: number;
  isNativeAndroid: boolean;
  onUpdateNotifSettings: (next: NotificationSettings) => void;
  onRequestNotifPermission: () => void;
  onTestSound: () => void;
  onStopSound: () => void;
  onTestNotification: () => void;
}

export function NotificationSettingsDialog({
  open,
  onClose,
  notifSettings,
  notifPermission,
  adzanPlaying,
  nativeAlarmCount,
  isNativeAndroid,
  onUpdateNotifSettings,
  onRequestNotifPermission,
  onTestSound,
  onStopSound,
  onTestNotification,
}: NotificationSettingsDialogProps) {
  if (!open) return null;

  const toggleMasterNotif = () => {
    if (
      !notifSettings.enabled &&
      notifPermission !== 'granted' &&
      notifPermission !== 'unsupported'
    ) {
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

  const statusText = isNativeAndroid
    ? notifSettings.enabled
      ? `Mode APK Android aktif · ${nativeAlarmCount} alarm adzan penuh terjadwal otomatis untuk 7 hari ke depan.`
      : 'Aktifkan untuk menjadwalkan alarm adzan penuh otomatis di latar belakang Android.'
    : notifPermission === 'granted'
      ? 'Izin notifikasi browser aktif. Suara adzan penuh diputar saat waktu sholat tiba.'
      : notifPermission === 'denied'
        ? 'Izin notifikasi ditolak di browser. Suara adzan tetap diputar saat aplikasi terbuka.'
        : notifPermission === 'unsupported'
          ? 'Browser ini tidak mendukung notifikasi sistem; suara adzan aktif di dalam aplikasi.'
          : 'Aktifkan untuk menerima notifikasi & suara adzan penuh saat Imsak, Subuh, Dzuhur, Ashar, Maghrib & Isya.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] shadow-2xl relative max-h-[90vh] overflow-hidden flex flex-col">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.07]"
          style={{
            backgroundImage: `url("${import.meta.env.BASE_URL}assets/islamic-pattern.svg")`,
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-0 right-0 w-56 h-56 pointer-events-none opacity-25"
          style={{
            background: 'radial-gradient(circle at top right, var(--active-bg) 0%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 p-5 sm:p-6 overflow-y-auto space-y-4">
          {/* Header & master switch */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="grid place-items-center w-11 h-11 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] shrink-0">
                {notifSettings.enabled ? (
                  <Bell className="w-5 h-5" />
                ) : (
                  <BellOff className="w-5 h-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--mint)]">Adzan &amp; Pengingat</p>
                <h2
                  id="notif-settings-title"
                  className="font-display text-[24px] sm:text-[26px] font-bold leading-tight text-[var(--text)] mt-0.5"
                >
                  Pengaturan Notifikasi
                </h2>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={notifSettings.enabled}
              aria-label="Aktifkan notifikasi waktu sholat"
              onClick={toggleMasterNotif}
              className={`relative w-12 h-7 rounded-full border transition-colors shrink-0 mt-1 ${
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

          <p className="text-[12.5px] font-semibold text-[var(--muted)] leading-relaxed rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
            {statusText}
          </p>

          {/* Waktu pengingat */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
            <p className="text-[12.5px] font-bold text-[var(--text)]">Waktu pengingat</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {([0, 5, 10, 15] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdateNotifSettings({...notifSettings, leadMinutes: min})}
                  className={`px-2.5 py-2 rounded-xl text-[12px] font-bold border transition-colors whitespace-nowrap ${
                    notifSettings.leadMinutes === min
                      ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                      : 'bg-[var(--panel)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {min === 0 ? 'Tepat waktu' : `${min} mnt awal`}
                </button>
              ))}
            </div>
          </div>

          {/* Mode suara & muadzin */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
            <p className="text-[12.5px] font-bold text-[var(--text)]">Mode &amp; suara adzan</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateNotifSettings({...notifSettings, adzanMode: 'full'})}
                className={`px-3 py-2 rounded-xl text-[12px] font-bold border transition-colors ${
                  notifSettings.adzanMode === 'full'
                    ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                    : 'bg-[var(--panel)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Suara adzan penuh
              </button>
              <button
                type="button"
                onClick={() => onUpdateNotifSettings({...notifSettings, adzanMode: 'chime'})}
                className={`px-3 py-2 rounded-xl text-[12px] font-bold border transition-colors ${
                  notifSettings.adzanMode === 'chime'
                    ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--mint)]'
                    : 'bg-[var(--panel)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Nada lembut
              </button>
            </div>

            {notifSettings.adzanMode === 'full' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="notif-adzan-track"
                  className="block text-[11.5px] font-semibold text-[var(--muted)]"
                >
                  Pilih muadzin
                </label>
                <select
                  id="notif-adzan-track"
                  value={notifSettings.adzanTrack}
                  onChange={(e) =>
                    onUpdateNotifSettings({
                      ...notifSettings,
                      adzanTrack: e.target.value as AdzanTrackId,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12.5px] font-semibold text-[var(--text)] focus:border-[var(--mint)] focus:outline-none"
                >
                  {ADZAN_TRACKS.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <label className="inline-flex items-center gap-2.5 text-[12.5px] font-semibold text-[var(--text)] cursor-pointer select-none pt-1">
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

            <div className="flex items-center gap-3">
              <span className="text-[12px] font-semibold text-[var(--muted)] whitespace-nowrap">
                Volume
              </span>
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
              <span className="font-mono-num text-[12px] font-bold text-[var(--text)] w-9 text-right">
                {Math.round(notifSettings.volume * 100)}%
              </span>
            </div>

            <p className="text-[11px] font-semibold text-[var(--muted)] leading-relaxed">
              {isNativeAndroid
                ? 'Rekaman adzan penuh tertanam offline di dalam APK dan diputar lewat jalur alarm prioritas tinggi hingga Anda menekan Hentikan atau menggeser notifikasi.'
                : 'Saat waktu Subuh tiba otomatis menggunakan bacaan adzan Subuh khusus.'}
            </p>
          </div>

          {/* Waktu sholat yang diaktifkan */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
            <p className="text-[12.5px] font-bold text-[var(--text)]">Waktu sholat aktif</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {NOTIFIABLE_KEYS.map((key) => {
                const active = notifSettings.prayers[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => togglePrayerNotif(key)}
                    className={`px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 text-[12.5px] font-bold transition-colors ${
                      active
                        ? 'bg-[var(--active-bg)] border-[var(--line-strong)] text-[var(--text)]'
                        : 'bg-[var(--panel)] border-[var(--line)] text-[var(--muted)]'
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
          </div>

          {/* Tombol uji */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {adzanPlaying ? (
              <button
                type="button"
                onClick={onStopSound}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/12 text-[12.5px] font-bold text-rose-700 dark:text-rose-300 hover:opacity-90 transition-opacity"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Hentikan adzan</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onTestSound}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12.5px] font-bold text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
              >
                <Volume2 className="w-4 h-4 text-[var(--gold)]" />
                <span>{notifSettings.adzanMode === 'full' ? 'Uji adzan penuh' : 'Uji nada'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onTestNotification}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[12.5px] font-bold text-[var(--mint)] hover:opacity-90 transition-opacity"
            >
              <Bell className="w-4 h-4" />
              <span>Kirim tes notifikasi</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-bold text-[14px] hover:opacity-90 transition-opacity"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
