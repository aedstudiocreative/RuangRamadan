import {Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
import {SplashScreen} from '@capacitor/splash-screen';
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
export const ADZAN_ACTION_TYPE_ID = 'ADZAN_ALERT';
export const STOP_ADZAN_ACTION_ID = 'stop-adzan';

let activeAdzanAudio: HTMLAudioElement | null = null;
let activeAdzanNotificationIds: number[] = [];
let adzanListeners: Set<(playing: boolean) => void> = new Set();
let preloadedAudioMap = new Map<string, HTMLAudioElement>();
let listenersInitialized = false;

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

function getAdzanAudioUrl(trackId: AdzanTrackId, prayerKey: NotifiablePrayerKey): string {
  const track = ADZAN_TRACKS.find((t) => t.id === trackId) || ADZAN_TRACKS[0];
  return prayerKey === 'subuh' ? track.fajrUrl : track.url;
}

/**
 * Preload selected Adzan MP3 so playback starts instantaneously with zero buffering lag.
 */
export function preloadAdzanAudio(trackId: AdzanTrackId = 'makkah') {
  if (typeof window === 'undefined' || isNativeAndroidApp()) return;
  const urls = new Set([
    getAdzanAudioUrl(trackId, 'maghrib'),
    getAdzanAudioUrl(trackId, 'subuh'),
  ]);
  urls.forEach((url) => {
    if (preloadedAudioMap.has(url)) return;
    try {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;
      audio.load();
      preloadedAudioMap.set(url, audio);
    } catch {
      // ignore preload failures
    }
  });
}

async function dismissActiveAdzanNotifications() {
  if (isNativeAndroidApp()) {
    try {
      const bridge = (window as unknown as {RuangRamadanAdzan?: {stopAdzan?: () => void}})
        .RuangRamadanAdzan;
      bridge?.stopAdzan?.();
    } catch {
      // ignore
    }
    try {
      if (activeAdzanNotificationIds.length > 0) {
        await LocalNotifications.cancel({
          notifications: activeAdzanNotificationIds.map((id) => ({id})),
        });
        activeAdzanNotificationIds = [];
      }
      await LocalNotifications.removeAllDeliveredNotifications();
    } catch {
      // ignore
    }
    return;
  }
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready.catch(() => null);
      if (reg && reg.getNotifications) {
        const list = await reg.getNotifications();
        list.forEach((n) => {
          if (n.tag && n.tag.startsWith('ramadan-')) {
            n.close();
          }
        });
      }
    } catch {
      // ignore
    }
  }
}

export function stopAdzanAudio(dismissNotif = true) {
  if (activeAdzanAudio) {
    activeAdzanAudio.loop = false;
    activeAdzanAudio.pause();
    activeAdzanAudio.currentTime = 0;
    activeAdzanAudio = null;
  }
  emitAdzanState(false);
  if (dismissNotif) {
    dismissActiveAdzanNotifications().catch(() => {});
  }
}

export function isAdzanPlaying(): boolean {
  return Boolean(activeAdzanAudio && !activeAdzanAudio.paused);
}

/**
 * Register native Android "Hentikan" notification action button and
 * Web Service Worker STOP_ADZAN message listeners.
 */
export async function setupAdzanNotificationListeners(onStopped?: () => void) {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  if (isNativeAndroidApp()) {
    try {
      await LocalNotifications.registerActionTypes({
        types: [
          {
            id: ADZAN_ACTION_TYPE_ID,
            actions: [
              {
                id: STOP_ADZAN_ACTION_ID,
                title: 'Hentikan',
                destructive: true,
                foreground: false,
              },
            ],
          },
        ],
      });

      await LocalNotifications.addListener('localNotificationActionPerformed', async (event) => {
        const actionId = event.actionId;
        const notifId = event.notification?.id;
        if (actionId === STOP_ADZAN_ACTION_ID || actionId === 'tap') {
          if (typeof notifId === 'number') {
            await LocalNotifications.cancel({notifications: [{id: notifId}]}).catch(() => {});
          }
          await LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
          stopAdzanAudio(false);
          onStopped?.();
        }
      });

      await LocalNotifications.addListener('localNotificationReceived', (notification) => {
        if (typeof notification?.id === 'number') {
          activeAdzanNotificationIds.push(notification.id);
        }
      });
    } catch {
      // ignore if plugin unavailable
    }
  } else if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'STOP_ADZAN') {
        stopAdzanAudio(false);
        onStopped?.();
      }
    });
  }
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
  const isDark = theme === 'dark';
  try {
    const bridge = (
      window as unknown as {
        RuangRamadanAdzan?: {setSystemBarsTheme?: (dark: boolean) => void};
      }
    ).RuangRamadanAdzan;
    bridge?.setSystemBarsTheme?.(isDark);
  } catch {
    // ignore if bridge not attached
  }
  try {
    await StatusBar.setOverlaysWebView({overlay: true});
    await StatusBar.setStyle({style: isDark ? Style.Dark : Style.Light});
    await StatusBar.setBackgroundColor({color: isDark ? '#071718' : '#f2faf6'});
  } catch {
    // ignore on unsupported environments
  }
}

export async function hideNativeSplash() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const bridge = (
      window as unknown as {
        RuangRamadanAdzan?: {hideSplash?: () => void};
      }
    ).RuangRamadanAdzan;
    bridge?.hideSplash?.();
  } catch {
    // ignore if bridge unavailable
  }
  try {
    await SplashScreen.hide({fadeOutDuration: 200});
  } catch {
    // ignore
  }
}

interface NativeAdzanBridge {
  setAdzanSettings?: (trackId: string, mode: string, volume: number) => void;
  previewAdzan?: (trackId: string, volume: number, isSubuh: boolean) => void;
  stopAdzan?: () => void;
}

function getNativeAdzanBridge(): NativeAdzanBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as {RuangRamadanAdzan?: NativeAdzanBridge}).RuangRamadanAdzan;
}

export function syncNativeAdzanSettings(settings: NotificationSettings) {
  if (!isNativeAndroidApp()) return;
  try {
    getNativeAdzanBridge()?.setAdzanSettings?.(
      settings.adzanTrack,
      settings.adzanMode,
      settings.volume
    );
  } catch {
    // ignore if bridge unavailable
  }
}

export function previewNativeAdzan(
  trackId: AdzanTrackId,
  volume: number,
  isSubuh = false
): boolean {
  if (!isNativeAndroidApp()) return false;
  try {
    const bridge = getNativeAdzanBridge();
    if (!bridge?.previewAdzan) return false;
    bridge.setAdzanSettings?.(trackId, 'full', volume);
    bridge.previewAdzan(trackId, volume, isSubuh);
    emitAdzanState(true);
    return true;
  } catch {
    return false;
  }
}

/**
 * Play full authentic Adzan audio instantly using preloaded buffer when available.
 * When loopUntilStopped is true, playback loops continuously until user clicks "Hentikan".
 */
export async function playFullAdzan(
  trackId: AdzanTrackId = 'makkah',
  volume = 0.85,
  prayerKey: NotifiablePrayerKey = 'maghrib',
  loopUntilStopped = false
): Promise<boolean> {
  stopAdzanAudio(false);
  const src = getAdzanAudioUrl(trackId, prayerKey);

  try {
    const cached = preloadedAudioMap.get(src);
    const audio = cached || new Audio(src);
    if (!cached) {
      audio.preload = 'auto';
      preloadedAudioMap.set(src, audio);
    } else {
      audio.currentTime = 0;
    }
    audio.volume = Math.max(0.05, Math.min(1, volume));
    audio.loop = loopUntilStopped;
    audio.onended = () => {
      if (!audio.loop) {
        activeAdzanAudio = null;
        emitAdzanState(false);
      }
    };
    audio.onerror = () => {
      activeAdzanAudio = null;
      emitAdzanState(false);
      playReminderChime(volume);
    };
    activeAdzanAudio = audio;
    emitAdzanState(true);
    await audio.play();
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
 * Schedule exact native Android notifications with full bundled Adzan sound,
 * instant high-priority delivery, insistent looping until stopped, and "Hentikan" button.
 */
export async function syncNativeAdzanAlarms(
  scheduleDays: DailyPrayerTimes[],
  settings: NotificationSettings,
  locationLabel: string
): Promise<number> {
  if (!isNativeAndroidApp()) return 0;

  syncNativeAdzanSettings(settings);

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

    await LocalNotifications.registerActionTypes({
      types: [
        {
          id: ADZAN_ACTION_TYPE_ID,
          actions: [
            {
              id: STOP_ADZAN_ACTION_ID,
              title: 'Hentikan',
              destructive: true,
              foreground: false,
            },
          ],
        },
      ],
    }).catch(() => {});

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
      actionTypeId: string;
      ongoing: boolean;
      autoCancel: boolean;
      foreground: boolean;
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
        if (alarmDate.getTime() <= nowMs + 1000) continue;

        const isSubuh = prayer === 'subuh';
        const label = PRAYER_LABELS[prayer];
        const isNow = settings.leadMinutes === 0;
        const title = isNow
          ? `Waktu ${label} telah tiba (${timeStr})`
          : `${settings.leadMinutes} menit menuju ${label} (${timeStr})`;
        const body =
          prayer === 'maghrib'
            ? `Selamat berbuka puasa untuk wilayah ${locationLabel}. Ketuk Hentikan atau geser notifikasi untuk mematikan adzan.`
            : prayer === 'imsak'
              ? `Waktu imsak untuk wilayah ${locationLabel}. Segera selesaikan sahur.`
              : `Waktunya menunaikan salat ${label} untuk wilayah ${locationLabel}. Ketuk Hentikan atau geser notifikasi untuk mematikan adzan.`;

        notifications.push({
          id: idCounter++,
          title,
          body,
          channelId: isSubuh ? 'ruang_ramadan_adzan_subuh_v2' : 'ruang_ramadan_adzan_v2',
          sound: isSubuh ? 'adzan_subuh.mp3' : `adzan_${settings.adzanTrack}.mp3`,
          smallIcon: 'ic_stat_ramadan',
          iconColor: '#045946',
          actionTypeId: ADZAN_ACTION_TYPE_ID,
          ongoing: false,
          autoCancel: false,
          foreground: true,
          schedule: {
            at: alarmDate,
            allowWhileIdle: true,
          },
          extra: {prayer, timeStr, locationLabel, adzanTrack: settings.adzanTrack},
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

  const label = PRAYER_LABELS[prayer];
  const isNow = leadMinutes === 0;
  const title = isNow
    ? `Waktu ${label} telah tiba (${prayerTime})`
    : `${leadMinutes} menit menuju ${label} (${prayerTime})`;
  const body =
    prayer === 'maghrib'
      ? isNow
        ? `Selamat berbuka puasa untuk wilayah ${locationLabel}. Tekan Hentikan atau geser notifikasi untuk menghentikan adzan.`
        : `Persiapkan berbuka puasa untuk wilayah ${locationLabel}.`
      : prayer === 'imsak'
        ? isNow
          ? `Waktu imsak untuk wilayah ${locationLabel}. Segera selesaikan santap sahur.`
          : `Pengingat waktu imsak untuk wilayah ${locationLabel}.`
        : `Pengingat salat ${label} untuk wilayah ${locationLabel}. Tekan Hentikan atau geser notifikasi untuk menghentikan adzan.`;

  if (isNativeAndroidApp()) {
    try {
      getNativeAdzanBridge()?.setAdzanSettings?.(adzanTrack, adzanMode, volume);
      const notifId = Math.floor(Date.now() % 1000000);
      activeAdzanNotificationIds.push(notifId);
      // Launch native MediaPlayer AdzanPlaybackService + notification instantaneously
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notifId,
            title,
            body,
            channelId: prayer === 'subuh' ? 'ruang_ramadan_adzan_subuh_v2' : 'ruang_ramadan_adzan_v2',
            sound: prayer === 'subuh' ? 'adzan_subuh.mp3' : `adzan_${adzanTrack}.mp3`,
            smallIcon: 'ic_stat_ramadan',
            iconColor: '#045946',
            actionTypeId: ADZAN_ACTION_TYPE_ID,
            ongoing: false,
            autoCancel: false,
            foreground: true,
            schedule: {at: new Date(Date.now()), allowWhileIdle: true},
            extra: {prayer, timeStr: prayerTime, locationLabel, adzanTrack},
          },
        ],
      });
      return true;
    } catch {
      // fall through
    }
  }

  // Trigger audio and notification simultaneously (zero sequential delay!)
  const soundPromise = playSound
    ? adzanMode === 'full'
      ? playFullAdzan(adzanTrack, volume, prayer, true)
      : Promise.resolve().then(() => playReminderChime(volume))
    : Promise.resolve();

  const notifPromise = (async () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready.catch(() => null);
          if (reg && reg.showNotification) {
            await reg.showNotification(title, {
              body,
              icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
              badge: `${import.meta.env.BASE_URL}pwa-192x192.png`,
              tag: `ramadan-${prayer}-${leadMinutes}`,
              renotify: true,
              requireInteraction: true,
              data: {isAdzan: true, prayer, prayerTime},
              actions: [{action: STOP_ADZAN_ACTION_ID, title: 'Hentikan'}],
            } as NotificationOptions);
            return true;
          }
        }
        const n = new Notification(title, {
          body,
          icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
          tag: `ramadan-${prayer}-${leadMinutes}`,
          requireInteraction: true,
        });
        n.onclick = () => {
          stopAdzanAudio(false);
          n.close();
        };
        n.onclose = () => {
          stopAdzanAudio(false);
        };
        return true;
      } catch {
        return false;
      }
    }
    return false;
  })();

  const [, notifShown] = await Promise.all([soundPromise, notifPromise]);
  return Boolean(notifShown || playSound);
}
