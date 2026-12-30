import {useState} from 'react';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Drum,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import {
  AdzanTrackId,
  ImsakTrackId,
  NotifiablePrayerKey,
  NotificationSettings,
  SahurTrackId,
} from '../types/ramadan';
import {ADZAN_TRACKS, IMSAK_TRACKS, PRAYER_LABELS, SAHUR_TRACKS} from '../data/dailyContent';
import {ActiveAlarmKind} from '../services/notificationService';

const NOTIFIABLE_KEYS: NotifiablePrayerKey[] = [
  'imsak',
  'subuh',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
];

const SAHUR_PRESET_TIMES = ['03:00', '03:15', '03:30', '03:45', '04:00'];

type SettingsTab = 'prayer' | 'sahur';

interface NotificationSettingsDialogProps {
  open: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
  notifSettings: NotificationSettings;
  notifPermission: NotificationPermission | 'unsupported';
  adzanPlaying: boolean;
  alarmKind: ActiveAlarmKind;
  playingSahurTrack: SahurTrackId | null;
  playingImsakTrack: ImsakTrackId | null;
  nativeAlarmCount: number;
  isNativeAndroid: boolean;
  todayImsak?: string;
  tzLabel?: string;
  onUpdateNotifSettings: (next: NotificationSettings) => void;
  onRequestNotifPermission: () => void;
  onTestSound: () => void;
  onStopSound: () => void;
  onTestNotification: () => void;
  onTestImsakSound: (trackId?: ImsakTrackId) => void;
  onTestImsakNotification: () => void;
  onTestSahurSound: (trackId?: SahurTrackId) => void;
  onTestSahurNotification: () => void;
}

function getMinutesBeforeImsak(sahurTime: string, imsakTime?: string): number | null {
  if (!imsakTime) return null;
  const sm = sahurTime.match(/^(\d{2}):(\d{2})$/);
  const im = imsakTime.match(/^(\d{2}):(\d{2})$/);
  if (!sm || !im) return null;
  const sMin = Number(sm[1]) * 60 + Number(sm[2]);
  const iMin = Number(im[1]) * 60 + Number(im[2]);
  let diff = iMin - sMin;
  if (diff < -720) diff += 1440;
  return diff;
}

export function NotificationSettingsDialog({
  open,
  initialTab = 'prayer',
  onClose,
  notifSettings,
  notifPermission,
  adzanPlaying,
  alarmKind,
  playingSahurTrack,
  playingImsakTrack,
  nativeAlarmCount,
  isNativeAndroid,
  todayImsak,
  tzLabel = 'WIB',
  onUpdateNotifSettings,
  onRequestNotifPermission,
  onTestSound,
  onStopSound,
  onTestNotification,
  onTestImsakSound,
  onTestImsakNotification,
  onTestSahurSound,
  onTestSahurNotification,
}: NotificationSettingsDialogProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);

  if (!open) return null;

  const sahur = notifSettings.sahur;
  const selectedSahurMeta =
    SAHUR_TRACKS.find((t) => t.id === sahur.track) || SAHUR_TRACKS[0];
  const minBeforeImsak = getMinutesBeforeImsak(sahur.time, todayImsak);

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

  const toggleSahurEnabled = () => {
    if (
      !sahur.enabled &&
      notifPermission !== 'granted' &&
      notifPermission !== 'unsupported'
    ) {
      onRequestNotifPermission();
    }
    onUpdateNotifSettings({
      ...notifSettings,
      sahur: {...sahur, enabled: !sahur.enabled},
    });
  };

  const updateSahur = (patch: Partial<NotificationSettings['sahur']>) => {
    onUpdateNotifSettings({
      ...notifSettings,
      sahur: {...sahur, ...patch},
    });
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
    ? notifSettings.enabled || sahur.enabled
      ? `Mode APK Android aktif · ${nativeAlarmCount} alarm (adzan & sahur) terjadwal otomatis untuk 7 hari ke depan.`
      : 'Aktifkan untuk menjadwalkan alarm adzan penuh atau bangun sahur otomatis di latar belakang Android.'
    : notifPermission === 'granted'
      ? 'Izin notifikasi browser aktif. Suara adzan & sahur diputar sesuai jadwal.'
      : notifPermission === 'denied'
        ? 'Izin notifikasi ditolak di browser. Suara pengingat tetap diputar saat aplikasi terbuka.'
        : notifPermission === 'unsupported'
          ? 'Browser ini tidak mendukung notifikasi sistem; suara pengingat aktif di dalam aplikasi.'
          : 'Aktifkan untuk menerima notifikasi & suara adzan penuh saat Imsak, Subuh, Dzuhur, Ashar, Maghrib & Isya.';

  const sahurStatusText = sahur.enabled
    ? `Jadwal khusus Sahur aktif pukul ${sahur.time} ${tzLabel} · ${selectedSahurMeta.shortLabel}.`
    : 'Nonaktif · aktifkan untuk membangunkan sahur dengan suara tradisional Indonesia yang lucu & unik.';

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
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className={`grid place-items-center w-11 h-11 rounded-2xl border shrink-0 ${
                  tab === 'sahur'
                    ? 'border-[var(--gold)]/45 bg-[var(--gold-soft)] text-[var(--gold)]'
                    : 'border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)]'
                }`}
              >
                {tab === 'sahur' ? (
                  <Drum className="w-5 h-5" />
                ) : notifSettings.enabled ? (
                  <Bell className="w-5 h-5" />
                ) : (
                  <BellOff className="w-5 h-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--mint)]">
                  {tab === 'sahur' ? 'Alarm Tradisional Indonesia' : 'Adzan & Pengingat'}
                </p>
                <h2
                  id="notif-settings-title"
                  className="font-display text-[24px] sm:text-[26px] font-bold leading-tight text-[var(--text)] mt-0.5"
                >
                  Pengaturan Notifikasi
                </h2>
              </div>
            </div>

            {tab === 'prayer' ? (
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
            ) : (
              <button
                type="button"
                role="switch"
                aria-checked={sahur.enabled}
                aria-label="Aktifkan jadwal khusus Sahur"
                onClick={toggleSahurEnabled}
                className={`relative w-12 h-7 rounded-full border transition-colors shrink-0 mt-1 ${
                  sahur.enabled
                    ? 'bg-[var(--gold)] border-[var(--gold)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--line-strong)]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full transition-transform ${
                    sahur.enabled
                      ? 'translate-x-6 bg-white dark:bg-[#071718]'
                      : 'translate-x-1 bg-[var(--muted)]'
                  }`}
                />
              </button>
            )}
          </div>

          {/* 2-tab switcher */}
          <div
            className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)]"
            role="tablist"
            aria-label="Kategori pengaturan notifikasi"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'prayer'}
              onClick={() => setTab('prayer')}
              className={`px-3 py-2 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'prayer'
                  ? 'bg-[var(--panel-solid)] border border-[var(--line-strong)] text-[var(--mint)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span>Adzan &amp; Sholat</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'sahur'}
              onClick={() => setTab('sahur')}
              className={`px-3 py-2 rounded-xl text-[12.5px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'sahur'
                  ? 'bg-[var(--panel-solid)] border border-[var(--gold)]/45 text-[var(--gold)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <Drum className="w-3.5 h-3.5 shrink-0" />
              <span>Jadwal Sahur</span>
              {sahur.enabled && (
                <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--gold-soft)] text-[var(--gold)] border border-[var(--gold)]/30">
                  {sahur.time}
                </span>
              )}
            </button>
          </div>

          {tab === 'prayer' ? (
            <>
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
                    ? 'Rekaman adzan penuh tertanam offline di dalam APK dan diputar lewat jalur alarm prioritas tinggi hingga Anda menekan Hentikan atau menggeser notifikasi. Khusus Imsak memakai suara pengingat Imsak tersendiri.'
                    : 'Saat waktu Subuh tiba otomatis memakai adzan Subuh khusus, dan saat waktu Imsak memakai suara pengingat Imsak tersendiri.'}
                </p>
              </div>

              {/* Suara khusus Imsak */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-bold text-[var(--text)]">
                    Suara khusus waktu Imsak
                  </p>
                  <button
                    type="button"
                    onClick={onTestImsakNotification}
                    className="text-[11px] font-bold text-[var(--mint)] hover:underline"
                  >
                    Tes notif Imsak
                  </button>
                </div>

                <div className="space-y-2">
                  {IMSAK_TRACKS.map((track) => {
                    const selected = notifSettings.imsakTrack === track.id;
                    const isThisPlaying =
                      adzanPlaying && alarmKind === 'imsak' && playingImsakTrack === track.id;
                    return (
                      <div
                        key={track.id}
                        className={`rounded-2xl border p-2.5 flex items-center gap-2.5 transition-colors ${
                          selected
                            ? 'bg-[var(--active-bg)] border-[var(--line-strong)]'
                            : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateNotifSettings({...notifSettings, imsakTrack: track.id})
                          }
                          className="flex-1 min-w-0 flex items-start gap-2.5 text-left"
                        >
                          <span
                            className={`w-4.5 h-4.5 mt-0.5 rounded-full border grid place-items-center shrink-0 ${
                              selected
                                ? 'bg-[var(--mint)] border-[var(--mint)] text-white dark:text-[#071718]'
                                : 'border-[var(--line-strong)]'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-bold text-[var(--text)] leading-snug">
                              {track.label}
                            </span>
                            <span className="block text-[11px] font-semibold text-[var(--muted)] leading-snug mt-0.5">
                              {track.desc}
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isThisPlaying ? onStopSound() : onTestImsakSound(track.id)
                          }
                          aria-label={
                            isThisPlaying ? `Hentikan ${track.label}` : `Dengarkan ${track.label}`
                          }
                          className={`w-9 h-9 rounded-xl border grid place-items-center shrink-0 transition-colors ${
                            isThisPlaying
                              ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--mint)] hover:bg-[var(--active-bg)]'
                          }`}
                        >
                          {isThisPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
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
                {adzanPlaying && alarmKind === 'adzan' ? (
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
            </>
          ) : (
            <>
              <p className="text-[12.5px] font-semibold text-[var(--muted)] leading-relaxed rounded-2xl border border-[var(--gold)]/30 bg-[var(--gold-soft)]/50 px-3.5 py-2.5">
                {sahurStatusText}
              </p>

              {/* Penyetelan jam Sahur manual */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="sahur-manual-time"
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--text)]"
                  >
                    <Clock className="w-4 h-4 text-[var(--gold)]" />
                    <span>Waktu bangun sahur (manual)</span>
                  </label>
                  <span className="text-[11px] font-semibold text-[var(--muted)]">{tzLabel}</span>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    id="sahur-manual-time"
                    type="time"
                    value={sahur.time}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^\d{2}:\d{2}$/.test(v)) updateSahur({time: v});
                    }}
                    className="font-mono-num text-[22px] font-bold px-3.5 py-2 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] text-[var(--text)] focus:border-[var(--gold)] focus:outline-none w-36 text-center"
                  />
                  <div className="text-[11.5px] font-semibold text-[var(--muted)] leading-relaxed min-w-0">
                    {todayImsak && minBeforeImsak !== null ? (
                      minBeforeImsak > 0 ? (
                        <span>
                          Sekitar{' '}
                          <strong className="text-[var(--gold)]">{minBeforeImsak} menit</strong>{' '}
                          sebelum Imsak hari ini ({todayImsak}).
                        </span>
                      ) : minBeforeImsak === 0 ? (
                        <span className="text-rose-600 dark:text-rose-400">
                          Sama persis dengan waktu Imsak ({todayImsak}). Sebaiknya majukan 30–60 menit.
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400">
                          Melewati waktu Imsak ({todayImsak}). Atur jam lebih awal agar sempat sahur.
                        </span>
                      )
                    ) : (
                      <span>Atur jam sesuai kebiasaan sahur di rumah Anda.</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {SAHUR_PRESET_TIMES.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateSahur({time: preset})}
                      className={`font-mono-num px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold border transition-colors ${
                        sahur.time === preset
                          ? 'bg-[var(--gold-soft)] border-[var(--gold)]/55 text-[var(--gold)]'
                          : 'bg-[var(--panel)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pilihan suara bangun sahur khas Indonesia */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-bold text-[var(--text)]">
                    Pilih suara bangunin sahur (khas Indonesia)
                  </p>
                  <span className="text-[11px] font-semibold text-[var(--muted)]">Offline</span>
                </div>

                <div className="space-y-2">
                  {SAHUR_TRACKS.map((track) => {
                    const selected = sahur.track === track.id;
                    const isThisPlaying =
                      adzanPlaying && alarmKind === 'sahur' && playingSahurTrack === track.id;
                    return (
                      <div
                        key={track.id}
                        className={`rounded-2xl border p-2.5 flex items-center gap-2.5 transition-colors ${
                          selected
                            ? 'bg-[var(--gold-soft)]/70 border-[var(--gold)]/50'
                            : 'bg-[var(--panel)] border-[var(--line)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateSahur({track: track.id})}
                          className="flex-1 min-w-0 flex items-start gap-2.5 text-left"
                        >
                          <span
                            className={`w-4.5 h-4.5 mt-0.5 rounded-full border grid place-items-center shrink-0 ${
                              selected
                                ? 'bg-[var(--gold)] border-[var(--gold)] text-white dark:text-[#071718]'
                                : 'border-[var(--line-strong)]'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-bold text-[var(--text)] leading-snug">
                              {track.label}
                            </span>
                            <span className="block text-[11px] font-semibold text-[var(--muted)] leading-snug mt-0.5">
                              {track.desc}
                            </span>
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            isThisPlaying ? onStopSound() : onTestSahurSound(track.id)
                          }
                          aria-label={
                            isThisPlaying ? `Hentikan ${track.label}` : `Dengarkan ${track.label}`
                          }
                          className={`w-9 h-9 rounded-xl border grid place-items-center shrink-0 transition-colors ${
                            isThisPlaying
                              ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--gold)] hover:bg-[var(--gold-soft)]'
                          }`}
                        >
                          {isThisPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Volume Sahur */}
                <div className="flex items-center gap-3 pt-2">
                  <span className="text-[12px] font-semibold text-[var(--muted)] whitespace-nowrap">
                    Volume
                  </span>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={sahur.volume}
                    onChange={(e) => updateSahur({volume: Number(e.target.value)})}
                    className="flex-1 accent-[var(--gold)]"
                  />
                  <span className="font-mono-num text-[12px] font-bold text-[var(--text)] w-9 text-right">
                    {Math.round(sahur.volume * 100)}%
                  </span>
                </div>

                <p className="text-[11px] font-semibold text-[var(--muted)] leading-relaxed">
                  Kelima suara bangun sahur tersimpan offline di dalam web &amp; APK Android, serta
                  berbunyi berulang lewat jalur alarm hingga Anda menekan <strong>Hentikan</strong>{' '}
                  atau menggeser notifikasi.
                </p>
              </div>

              {/* Tombol uji Sahur */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {adzanPlaying && alarmKind === 'sahur' ? (
                  <button
                    type="button"
                    onClick={onStopSound}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/12 text-[12.5px] font-bold text-rose-700 dark:text-rose-300 hover:opacity-90 transition-opacity"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Hentikan suara sahur</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onTestSahurSound(sahur.track)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12.5px] font-bold text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
                  >
                    <Volume2 className="w-4 h-4 text-[var(--gold)]" />
                    <span>Uji suara sahur</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTestSahurNotification}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--gold)]/45 bg-[var(--gold-soft)] text-[12.5px] font-bold text-[var(--gold)] hover:opacity-90 transition-opacity"
                >
                  <Drum className="w-4 h-4" />
                  <span>Tes notifikasi sahur</span>
                </button>
              </div>
            </>
          )}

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
