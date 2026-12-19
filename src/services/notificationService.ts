import {Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
import {StatusBar, Style} from '@capacitor/status-bar';
import {
  AdzanTrackId,
  DailyPrayerTimes,
  NotifiablePrayerKey,
  NotificationSettings,
  ThemeMode,
} from '../types/ramadan';
import {ADZAN_TRACKS, DEFAULT_NOTIFICATION_SETTINGS, PRAYER_LABELS} from '../data/dailyContent';

const NOTIF_SETTINGS_KEY = 'ruang-ramadan-notif-settings-v1';
const LAST_FIRED_KEY = 'ruang-ramadan-notif-last-fired';

let activeAdzanAudio: HTMLAudioElement | null = null;
let adzanListeners: Set<(playing: boolean) => void> = new Set();

export function isNativeAndroidApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function subscribeAdzanState(fn: (playing: boolean) => void): () => void {
  adzanListeners.add(fn);
  return () => {
    adzanListeners.delete(fn);
  };
}

function emitAdzanState(playing: boolean) {
  adzanListeners.forEach((fn) => fn(playing));
}

export function stopAdzanAudio() {
  if (activeAdzanAudio) {
    activeAdzanAudio.pause();
    activeAdzanAudio.currentTime = 0;
    activeAdzanAudio = null;
  }
  emitAdzanState(false);
}

export function isAdzanPlaying(): boolean {
  return Boolean(activeAdzanAudio && !activeAdzanAudio.paused);
}

export function getNotificationSettings(): NotificationSettings {
  try {
    const raw = localStorage.getItem(NOTIF_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotificationSettings>;
      return {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...parsed,
        prayers: {
          ...DEFAULT_NOTIFICATION_SETTINGS.prayers,
          ...(parsed.prayers || {}),
        },
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_NOTIFICATION_SETTINGS;
}

export function saveNotificationSettings(settings: NotificationSettings) {
  try {
    localStorage.setItem(NOTIF_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (isNativeAndroidApp()) return 'granted';
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (isNativeAndroidApp()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function syncNativeStatusBar(theme: ThemeMode) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({style: theme === 'dark' ? Style.Dark : Style.Light});
    await StatusBar.setBackgroundColor({color: theme === 'dark' ? '#071718' : '#ffffff'});
  } catch {
    // ignore on unsupported environments
  }
}

/**
 * Play full authentic Adzan audio via HTMLAudioElement.
 * Falls back to harmonic chime if network fails or playback is blocked.
 */
export async function playFullAdzan(
  trackId: AdzanTrackId = 'makkah',
  volume = 0.85,
  prayerKey: NotifiablePrayerKey = 'maghrib'
): Promise<boolean> {
  stopAdzanAudio();
  const track = ADZAN_TRACKS.find((t) => t.id === trackId) || ADZAN_TRACKS[0];
  const src = prayerKey === 'subuh' ? track.fajrUrl : track.url;

  try {
    const audio = new Audio(src);
    audio.volume = Math.max(0.05, Math.min(1, volume));
    audio.preload = 'auto';
    audio.onended = () => {
      activeAdzanAudio = null;
      emitAdzanState(false);
    };
    audio.onerror = () => {
      activeAdzanAudio = null;
      emitAdzanState(false);
      playReminderChime(volume);
    };
    activeAdzanAudio = audio;
    await audio.play();
    emitAdzanState(true);
    return true;
  } catch {
    activeAdzanAudio = null;
    emitAdzanState(false);
    playReminderChime(volume);
    return false;
  }
}

/**
 * Play a gentle harmonic chime inspired by a mosque bell cadence (Web Audio API).
 */
export function playReminderChime(volume = 0.7) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      {freq: 293.66, time: 0.0, dur: 0.85},
      {freq: 311.13, time: 0.35, dur: 0.85},
      {freq: 369.99, time: 0.72, dur: 1.0},
      {freq: 392.0, time: 1.15, dur: 1.4},
      {freq: 440.0, time: 1.65, dur: 1.9},
    ];

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)) * 0.28, now);
    masterGain.connect(ctx.destination);

    notes.forEach(({freq, time, dur}) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + time);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now + time);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.14, now + time);

      gain.gain.setValueAtTime(0.0001, now + time);
      gain.gain.exponentialRampToValueAtTime(0.85, now + time + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(masterGain);

      osc.start(now + time);
      overtone.start(now + time);
      osc.stop(now + time + dur + 0.05);
      overtone.stop(now + time + dur + 0.05);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 4500);
  } catch {
    // Web Audio unavailable
  }
}

/**
 * Schedule exact native Android notifications with full bundled Adzan sound
 * for the next 7 days when running inside the Capacitor Android APK.
 */
export async function syncNativeAdzanAlarms(
  scheduleDays: DailyPrayerTimes[],
  settings: NotificationSettings,
  locationLabel: string
): Promise<number> {
  if (!isNativeAndroidApp()) return 0;

  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({notifications: pending.notifications});
    }

    if (!settings.enabled) return 0;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return 0;
    }

    const nowMs = Date.now();
    const prayerOrder: NotifiablePrayerKey[] = ['imsak', 'subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];
    const upcomingDays = scheduleDays
      .filter((d) => {
        const endOfDay = new Date(`${d.dateISO}T23:59:59`).getTime();
        return endOfDay >= nowMs;
      })
      .slice(0, 7);

    const notifications: Array<{
      id: number;
      title: string;
      body: string;
      channelId: string;
      sound: string;
      smallIcon: string;
      iconColor: string;
      schedule: {at: Date; allowWhileIdle: boolean};
      extra: Record<string, string>;
    }> = [];

    let idCounter = 1001;
    for (const day of upcomingDays) {
      for (const prayer of prayerOrder) {
        if (!settings.prayers[prayer]) continue;
        const timeStr = day[prayer];
        const m = timeStr.match(/^(\d{2}):(\d{2})$/);
        if (!m) continue;
        const alarmDate = new Date(`${day.dateISO}T${m[1]}:${m[2]}:00`);
        alarmDate.setMinutes(alarmDate.getMinutes() - settings.leadMinutes);
        if (alarmDate.getTime() <= nowMs + 5000) continue;

        const isSubuh = prayer === 'subuh';
        const label = PRAYER_LABELS[prayer];
        const isNow = settings.leadMinutes === 0;
        const title = isNow
          ? `Waktu ${label} telah tiba (${timeStr})`
          : `${settings.leadMinutes} menit menuju ${label} (${timeStr})`;
        const body =
          prayer === 'maghrib'
            ? `Selamat berbuka puasa untuk wilayah ${locationLabel}.`
            : prayer === 'imsak'
              ? `Waktu imsak untuk wilayah ${locationLabel}. Segera selesaikan sahur.`
              : `Waktunya menunaikan salat ${label} untuk wilayah ${locationLabel}.`;

        notifications.push({
          id: idCounter++,
          title,
          body,
          channelId: isSubuh ? 'ruang_ramadan_adzan_subuh' : 'ruang_ramadan_adzan',
          sound: isSubuh ? 'adzan_subuh.mp3' : 'adzan.mp3',
          smallIcon: 'ic_stat_ramadan',
          iconColor: '#93e5ce',
          schedule: {
            at: alarmDate,
            allowWhileIdle: true,
          },
          extra: {prayer, timeStr, locationLabel},
        });
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({notifications});
    }
    return notifications.length;
  } catch {
    return 0;
  }
}

export async function dispatchPrayerNotification(
  prayer: NotifiablePrayerKey,
  prayerTime: string,
  leadMinutes: number,
  locationLabel: string,
  playSound: boolean,
  volume: number,
  adzanMode: 'full' | 'chime' = 'full',
  adzanTrack: AdzanTrackId = 'makkah',
  dedupeKey?: string
): Promise<boolean> {
  if (dedupeKey) {
    try {
      if (localStorage.getItem(LAST_FIRED_KEY) === dedupeKey) return false;
      localStorage.setItem(LAST_FIRED_KEY, dedupeKey);
    } catch {
      // ignore
    }
  }

  if (playSound) {
    if (adzanMode === 'full') {
      playFullAdzan(adzanTrack, volume, prayer);
    } else {
      playReminderChime(volume);
    }
  }

  const label = PRAYER_LABELS[prayer];
  const isNow = leadMinutes === 0;
  const title = isNow
    ? `Waktu ${label} telah tiba (${prayerTime})`
    : `${leadMinutes} menit menuju ${label} (${prayerTime})`;
  const body =
    prayer === 'maghrib'
      ? isNow
        ? `Selamat berbuka puasa untuk wilayah ${locationLabel}. Jangan lupa berdoa.`
        : `Persiapkan berbuka puasa untuk wilayah ${locationLabel}.`
      : prayer === 'imsak'
        ? isNow
          ? `Waktu imsak untuk wilayah ${locationLabel}. Segera selesaikan santap sahur.`
          : `Pengingat waktu imsak untuk wilayah ${locationLabel}.`
        : `Pengingat salat ${label} untuk wilayah ${locationLabel}.`;

  if (isNativeAndroidApp()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 1000000),
            title,
            body,
            channelId: prayer === 'subuh' ? 'ruang_ramadan_adzan_subuh' : 'ruang_ramadan_adzan',
            sound: prayer === 'subuh' ? 'adzan_subuh.mp3' : 'adzan.mp3',
            smallIcon: 'ic_stat_ramadan',
            iconColor: '#93e5ce',
            schedule: {at: new Date(Date.now() + 800), allowWhileIdle: true},
          },
        ],
      });
      return true;
    } catch {
      // fall through
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready.catch(() => null);
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: `ramadan-${prayer}-${leadMinutes}`,
            renotify: true,
          } as NotificationOptions);
          return true;
        }
      }
      new Notification(title, {
        body,
        icon: '/pwa-192x192.png',
        tag: `ramadan-${prayer}-${leadMinutes}`,
      });
      return true;
    } catch {
      // fall through
    }
  }
  return false;
}
