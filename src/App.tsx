import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {App as CapApp} from '@capacitor/app';
import {Square, Volume2, WifiOff} from 'lucide-react';
import {
  HabitItem,
  ImsakTrackId,
  LocationState,
  MealPlans,
  NavTab,
  NotifiablePrayerKey,
  NotificationSettings,
  PrayerCity,
  SahurTrackId,
  ThemeMode,
} from './types/ramadan';
import {
  ADZAN_TRACKS,
  DEFAULT_HABITS,
  DEFAULT_MEALS,
  getCalendarInfo,
  getLocalISODate,
  IMSAK_TRACKS,
  SAHUR_TRACKS,
} from './data/dailyContent';
import {
  detectGPSLocation,
  fetchMonthlySchedule,
  findDefaultMalangbongCity,
  MALANGBONG_COORDS,
  getSavedLocation,
  getTimezoneAbbr,
  loadCities,
  MonthlyScheduleResult,
  saveLocation,
} from './services/prayerService';
import {
  ActiveAlarmKind,
  dispatchPrayerNotification,
  dispatchSahurNotification,
  getNotificationPermission,
  getNotificationSettings,
  hideNativeSplash,
  isNativeAndroidApp,
  playFullAdzan,
  playImsakAlarm,
  playReminderChime,
  playSahurAlarm,
  preloadAdzanAudio,
  preloadImsakAudio,
  preloadSahurAudio,
  previewNativeAdzan,
  previewNativeImsak,
  previewNativeSahur,
  requestNotificationPermission,
  saveNotificationSettings,
  setupAdzanNotificationListeners,
  stopAdzanAudio,
  subscribeAdzanState,
  subscribeAlarmKind,
  syncNativeAdzanAlarms,
  syncNativeAdzanSettings,
  syncNativeStatusBar,
} from './services/notificationService';
import {
  getMurotalState,
  MurotalState,
  subscribeMurotal,
} from './services/murotalService';
import {useClockAndCountdown} from './hooks/useClockAndCountdown';
import {usePWAInstall} from './hooks/usePWAInstall';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {resetTranslationCooldowns} from './services/libraryApi';
import {
  APP_VERSION_NAME,
  checkForLatestUpdate,
  dismissBuildUpdate,
  isBuildDismissed,
  triggerPwaServiceWorkerUpdate,
  UpdateCheckResult,
} from './services/updateService';
import {PullToRefresh} from './components/PullToRefresh';
import {Atmosphere} from './components/Atmosphere';
import {Sidebar} from './components/Sidebar';
import {BottomNav} from './components/BottomNav';
import {TopBar} from './components/TopBar';
import {HomeView} from './components/HomeView';
import {ScheduleView} from './components/ScheduleView';
import {DoaView} from './components/DoaView';
import {QuranView} from './components/QuranView';
import {MurotalView} from './components/MurotalView';
import {MurotalMiniBar} from './components/MurotalMiniBar';
import {WidgetView} from './components/WidgetView';
import {FloatingMiniWidget} from './components/FloatingMiniWidget';
import {QiblaDialog} from './components/QiblaDialog';
import {AboutDialog} from './components/AboutDialog';
import {AppMenuDrawer, InfoPageType} from './components/AppMenuDrawer';
import {InfoPageDialog} from './components/InfoPageDialog';
import {NotificationSettingsDialog} from './components/NotificationSettingsDialog';
import {DedicationDialog} from './components/DedicationDialog';
import {ExitConfirmDialog} from './components/ExitConfirmDialog';
import {UpdateAvailableDialog} from './components/UpdateAvailableDialog';

const THEME_KEY = 'ruang-ramadan-theme-v2';
const HABITS_KEY = 'ruang-ramadan-habits-v1';
const MEALS_KEY = 'ruang-ramadan-meals-v1';
const VALID_TABS: NavTab[] = ['beranda', 'jadwal', 'doa', 'quran', 'murotal', 'widget'];

function readInitialTab(): NavTab {
  const hash = window.location.hash.replace(/^#/, '') as NavTab;
  return VALID_TABS.includes(hash) ? hash : 'beranda';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [activeTab, setActiveTab] = useState<NavTab>(readInitialTab);
  const [qiblaOpen, setQiblaOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifDialogOpen, setNotifDialogOpen] = useState(false);
  const [infoPage, setInfoPage] = useState<InfoPageType | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [dedicationOpen, setDedicationOpen] = useState(() => readInitialTab() === 'beranda');
  const [miniWidgetOpen, setMiniWidgetOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [pwaUpdateReady, setPwaUpdateReady] = useState(false);

  const [location, setLocation] = useState<LocationState>(() => getSavedLocation());
  const [cities, setCities] = useState<PrayerCity[]>([]);
  const [scheduleResult, setScheduleResult] = useState<MonthlyScheduleResult | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);

  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(() =>
    getNotificationSettings()
  );
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    () => getNotificationPermission()
  );
  const [notifDialogTab, setNotifDialogTab] = useState<'prayer' | 'sahur'>('prayer');
  const [adzanPlaying, setAdzanPlaying] = useState(false);
  const [alarmKind, setAlarmKind] = useState<ActiveAlarmKind>(null);
  const [playingSahurTrack, setPlayingSahurTrack] = useState<SahurTrackId | null>(null);
  const [playingImsakTrack, setPlayingImsakTrack] = useState<ImsakTrackId | null>(null);
  const [murotalState, setMurotalState] = useState<MurotalState>(() => getMurotalState());
  const [nativeAlarmCount, setNativeAlarmCount] = useState(0);
  const isNativeAndroid = useMemo(() => isNativeAndroidApp(), []);
  const currentYear = new Date().getFullYear();

  useEffect(() => subscribeAdzanState(setAdzanPlaying), []);
  useEffect(
    () =>
      subscribeAlarmKind((kind, sahurTrack, imsakTrack) => {
        setAlarmKind(kind);
        setPlayingSahurTrack(sahurTrack);
        setPlayingImsakTrack(imsakTrack);
      }),
    []
  );
  useEffect(() => subscribeMurotal(setMurotalState), []);

  // Register notification "Hentikan" listeners (Android native + Web SW)
  useEffect(() => {
    setupAdzanNotificationListeners(() => {
      showToast('Suara pengingat dihentikan.');
    });
  }, []);

  // Keep native Android Adzan, Imsak & Sahur settings synced with SharedPreferences
  useEffect(() => {
    syncNativeAdzanSettings(notifSettings);
    if (notifSettings.enabled && notifSettings.soundEnabled && notifSettings.adzanMode === 'full') {
      preloadAdzanAudio(notifSettings.adzanTrack);
    }
    if (notifSettings.enabled && notifSettings.soundEnabled && notifSettings.prayers.imsak) {
      preloadImsakAudio(notifSettings.imsakTrack);
    }
    if (notifSettings.sahur.enabled) {
      preloadSahurAudio(notifSettings.sahur.track);
    }
  }, [notifSettings]);

  // Keep latest UI state accessible to the native Android backButton listener
  const navStateRef = useRef({
    activeTab,
    qiblaOpen,
    menuOpen,
    notifDialogOpen,
    infoPage,
    aboutOpen,
    dedicationOpen,
    iosGuideOpen,
    exitConfirmOpen,
    miniWidgetOpen,
    updateDialogOpen,
  });
  useEffect(() => {
    navStateRef.current = {
      activeTab,
      qiblaOpen,
      menuOpen,
      notifDialogOpen,
      infoPage,
      aboutOpen,
      dedicationOpen,
      iosGuideOpen,
      exitConfirmOpen,
      miniWidgetOpen,
      updateDialogOpen,
    };
  }, [activeTab, qiblaOpen, menuOpen, notifDialogOpen, infoPage, aboutOpen, dedicationOpen, iosGuideOpen, exitConfirmOpen, miniWidgetOpen, updateDialogOpen]);

  // Android hardware / gesture back button handler
  useEffect(() => {
    if (!isNativeAndroid) return;
    let listenerHandle: {remove: () => Promise<void>} | null = null;
    CapApp.addListener('backButton', () => {
      const s = navStateRef.current;
      if (s.exitConfirmOpen) {
        setExitConfirmOpen(false);
        return;
      }
      if (s.updateDialogOpen) {
        setUpdateDialogOpen(false);
        return;
      }
      if (s.menuOpen) {
        setMenuOpen(false);
        return;
      }
      if (s.notifDialogOpen) {
        setNotifDialogOpen(false);
        return;
      }
      if (s.infoPage) {
        setInfoPage(null);
        return;
      }
      if (s.aboutOpen) {
        setAboutOpen(false);
        return;
      }
      if (s.qiblaOpen) {
        setQiblaOpen(false);
        return;
      }
      if (s.dedicationOpen) {
        setDedicationOpen(false);
        return;
      }
      if (s.iosGuideOpen) {
        setIosGuideOpen(false);
        return;
      }
      if (s.miniWidgetOpen) {
        setMiniWidgetOpen(false);
        return;
      }
      if (s.activeTab !== 'beranda') {
        setActiveTab('beranda');
        window.history.replaceState(null, '', '#beranda');
        window.scrollTo({top: 0, behavior: 'smooth'});
        return;
      }
      setExitConfirmOpen(true);
    })
      .then((handle) => {
        listenerHandle = handle;
      })
      .catch(() => {});

    return () => {
      listenerHandle?.remove().catch(() => {});
    };
  }, [isNativeAndroid]);

  // Escape key closes open dialogs on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (exitConfirmOpen) setExitConfirmOpen(false);
      else if (menuOpen) setMenuOpen(false);
      else if (notifDialogOpen) setNotifDialogOpen(false);
      else if (infoPage) setInfoPage(null);
      else if (aboutOpen) setAboutOpen(false);
      else if (qiblaOpen) setQiblaOpen(false);
      else if (dedicationOpen) setDedicationOpen(false);
      else if (iosGuideOpen) setIosGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitConfirmOpen, menuOpen, notifDialogOpen, infoPage, aboutOpen, qiblaOpen, dedicationOpen, iosGuideOpen]);

  const [habits, setHabits] = useState<HabitItem[]>(() => {
    try {
      const todayKey = getLocalISODate(new Date());
      const raw = localStorage.getItem(HABITS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.date === todayKey && Array.isArray(parsed.items)) {
          return parsed.items;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_HABITS;
  });

  const [meals, setMeals] = useState<MealPlans>(() => {
    try {
      const raw = localStorage.getItem(MEALS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MealPlans;
        if (Array.isArray(parsed?.sahur) && Array.isArray(parsed?.buka)) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_MEALS;
  });

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const isOnline = useOnlineStatus();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 3200);
  }, []);

  const handleConfirmExit = useCallback(() => {
    setExitConfirmOpen(false);
    if (isNativeAndroid) {
      CapApp.exitApp().catch(() => {});
    } else {
      showToast('Di APK Android, tombol ini akan menutup aplikasi.');
    }
  }, [isNativeAndroid, showToast]);

  // Sync theme to DOM root for both semantic CSS vars and Tailwind v4 dark: variant
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#f2faf6' : '#071718');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
    syncNativeStatusBar(theme);
  }, [theme]);

  // Single native splash is handled directly by Android; ensure Capacitor splash stays hidden
  useEffect(() => {
    if (!isNativeAndroid) return;
    hideNativeSplash();
  }, [isNativeAndroid]);

  // Sync hash navigation
  useEffect(() => {
    const onHash = () => setActiveTab(readInitialTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.history.replaceState(null, '', `#${tab}`);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  // Persist habits & meals
  useEffect(() => {
    try {
      localStorage.setItem(
        HABITS_KEY,
        JSON.stringify({date: getLocalISODate(new Date()), items: habits})
      );
    } catch {
      // ignore
    }
  }, [habits]);

  useEffect(() => {
    try {
      localStorage.setItem(MEALS_KEY, JSON.stringify(meals));
    } catch {
      // ignore
    }
  }, [meals]);

  // Load city list & resolve default Malangbong, Kab. Garut ID accurately
  useEffect(() => {
    let active = true;
    loadCities().then((list) => {
      if (!active) return;
      setCities(list);
      if (location.mode === 'city' && (!location.cityId || !list.some((c) => c.id === location.cityId))) {
        const def = findDefaultMalangbongCity(list);
        if (def) {
          const updated: LocationState = {
            mode: 'city',
            label: def.lokasi.includes('MALANGBONG') ? 'Malangbong, Kab. Garut' : def.lokasi,
            sublabel: 'Jawa Barat · Bimas Islam Kemenag RI · WIB',
            timezone: 'Asia/Jakarta',
            cityId: def.id,
            lat: MALANGBONG_COORDS.lat,
            lon: MALANGBONG_COORDS.lon,
          };
          setLocation(updated);
          saveLocation(updated);
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Fetch monthly prayer schedule whenever location changes
  const refreshSchedule = useCallback(async (targetLoc: LocationState = location) => {
    setScheduleLoading(true);
    setScheduleError('');
    try {
      const result = await fetchMonthlySchedule(targetLoc, new Date());
      setScheduleResult(result);
    } catch (err) {
      setScheduleError((err as Error).message || 'Gagal memuat jadwal sholat.');
    } finally {
      setScheduleLoading(false);
    }
  }, [location]);

  useEffect(() => {
    refreshSchedule(location);
  }, [location, refreshSchedule]);

  const runUpdateCheck = useCallback(
    async (opts?: {force?: boolean; autoPopup?: boolean}) => {
      setCheckingUpdate(true);
      try {
        const res = await checkForLatestUpdate({force: Boolean(opts?.force)});
        setUpdateResult(res);
        if (opts?.autoPopup && res.hasUpdate && res.latest && !isBuildDismissed(res.latest)) {
          setUpdateDialogOpen(true);
        }
        return res;
      } finally {
        setCheckingUpdate(false);
      }
    },
    []
  );

  // Automatic update check against latest GitHub build shortly after app opens
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (navigator.onLine !== false) {
        runUpdateCheck({force: false, autoPopup: isNativeAndroid}).catch(() => {});
      }
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [isNativeAndroid, runUpdateCheck]);

  // Monitor Web/PWA Service Worker for newer web builds
  useEffect(() => {
    if (isNativeAndroid || !('serviceWorker' in navigator)) return;
    let active = true;
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (!active || !reg) return;
        if (reg.waiting) setPwaUpdateReady(true);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (active && worker.state === 'installed' && navigator.serviceWorker.controller) {
              setPwaUpdateReady(true);
            }
          });
        });
        reg.update().catch(() => {});
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isNativeAndroid]);

  const handleOpenUpdateCheck = useCallback(() => {
    setUpdateDialogOpen(true);
    runUpdateCheck({force: true, autoPopup: false}).catch(() => {});
  }, [runUpdateCheck]);

  const handleDismissUpdateBuild = useCallback(() => {
    if (updateResult?.latest) {
      dismissBuildUpdate(updateResult.latest);
    }
    setUpdateDialogOpen(false);
  }, [updateResult]);

  const handleReloadPwa = useCallback(async () => {
    const triggered = await triggerPwaServiceWorkerUpdate();
    if (triggered) {
      window.setTimeout(() => window.location.reload(), 250);
    } else {
      window.location.reload();
    }
  }, []);

  const handlePullToRefresh = useCallback(async () => {
    resetTranslationCooldowns();
    window.dispatchEvent(new CustomEvent('ruang-ramadan:refresh'));
    const [res] = await Promise.all([
      runUpdateCheck({force: true, autoPopup: false}).catch(() => null),
      refreshSchedule(location),
    ]);
    if (res?.hasUpdate && res.latest) {
      showToast(`Pembaruan baru v${res.latest.versionName} tersedia! Buka Menu → Cek Update.`);
    } else {
      showToast('Data berhasil diperbarui.');
    }
  }, [location, refreshSchedule, runUpdateCheck, showToast]);

  const calendarInfo = useMemo(() => getCalendarInfo(new Date(), location.timezone), [location.timezone]);

  const todaySchedule = useMemo(() => {
    if (!scheduleResult || scheduleResult.days.length === 0) return null;
    const todayISO = getLocalISODate(new Date(), location.timezone);
    return scheduleResult.days.find((d) => d.dateISO === todayISO) || scheduleResult.days[0];
  }, [scheduleResult, location.timezone]);

  const countdown = useClockAndCountdown(todaySchedule, location.timezone);

  // Sync native Android exact background Adzan alarms whenever schedule or settings change
  useEffect(() => {
    if (!isNativeAndroid || !scheduleResult) return;
    syncNativeAdzanAlarms(scheduleResult.days, notifSettings, location.label).then(setNativeAlarmCount);
  }, [isNativeAndroid, scheduleResult, notifSettings, location.label]);

  // Real-time prayer & custom Sahur notification scheduler (Web / foreground)
  useEffect(() => {
    if (!todaySchedule || isNativeAndroid) return;

    if (notifSettings.enabled) {
      const keys: NotifiablePrayerKey[] = ['imsak', 'subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];

      for (const key of keys) {
        if (!notifSettings.prayers[key]) continue;
        const t = todaySchedule[key];
        const match = t.match(/^(\d{2}):(\d{2})$/);
        if (!match) continue;
        const targetSec = Number(match[1]) * 3600 + Number(match[2]) * 60;
        const triggerSec = targetSec - notifSettings.leadMinutes * 60;
        const diff = countdown.currentSeconds - triggerSec;
        if (diff >= 0 && diff < 3) {
          const dedupeKey = `${todaySchedule.dateISO}-${key}-${notifSettings.leadMinutes}`;
          dispatchPrayerNotification(
            key,
            t,
            notifSettings.leadMinutes,
            location.label,
            notifSettings.soundEnabled,
            notifSettings.volume,
            notifSettings.adzanMode,
            notifSettings.adzanTrack,
            dedupeKey,
            notifSettings.imsakTrack
          ).then((sent) => {
            if (sent) {
              showToast(
                notifSettings.leadMinutes === 0
                  ? `Waktu ${key} telah tiba (${t})`
                  : `${notifSettings.leadMinutes} menit menuju ${key} (${t})`
              );
            }
          });
        }
      }
    }

    if (notifSettings.sahur.enabled) {
      const match = notifSettings.sahur.time.match(/^(\d{2}):(\d{2})$/);
      if (match) {
        const triggerSec = Number(match[1]) * 3600 + Number(match[2]) * 60;
        const diff = countdown.currentSeconds - triggerSec;
        if (diff >= 0 && diff < 3) {
          const dedupeKey = `${todaySchedule.dateISO}-sahur-${notifSettings.sahur.time}`;
          dispatchSahurNotification(notifSettings.sahur, location.label, dedupeKey).then((sent) => {
            if (sent) {
              const meta =
                SAHUR_TRACKS.find((s) => s.id === notifSettings.sahur.track) || SAHUR_TRACKS[0];
              showToast(`Waktunya Sahur! (${notifSettings.sahur.time}) · ${meta.shortLabel}`);
            }
          });
        }
      }
    }
  }, [countdown.currentSeconds, notifSettings, todaySchedule, location.label, isNativeAndroid, showToast]);

  const handleDetectGPS = async () => {
    setGpsLoading(true);
    try {
      const gpsLoc = await detectGPSLocation();
      setLocation(gpsLoc);
      showToast(`Lokasi terdeteksi: ${gpsLoc.label}`);
    } catch (err) {
      showToast((err as Error).message || 'Gagal mendeteksi lokasi GPS.');
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSelectCity = (city: PrayerCity) => {
    const label = city.lokasi;
    // Basic Indonesia timezone inference from province keywords or city names
    let tz = 'Asia/Jakarta';
    if (/BALI|MAKASSAR|DENPASAR|MATARAM|KUPANG|BANJARMASIN|BALIKPAPAN|SAMARINDA|MANADO|PALU|KENDARI|GORONTALO|TARAKAN|MAMUJU/.test(label)) {
      tz = 'Asia/Makassar';
    } else if (/AMBON|JAYAPURA|SORONG|TERNATE|TIDORE|MANOKWARI|TIMIKA|MERAUKE|MALUKU|PAPUA/.test(label)) {
      tz = 'Asia/Jayapura';
    }
    const isMalangbong = label.toUpperCase().includes('MALANGBONG');
    const next: LocationState = {
      mode: 'city',
      label: isMalangbong ? 'Malangbong, Kab. Garut' : label,
      sublabel: isMalangbong
        ? `Jawa Barat · Bimas Islam Kemenag RI · ${getTimezoneAbbr(tz)}`
        : `Bimas Islam Kemenag RI · ${getTimezoneAbbr(tz)}`,
      timezone: tz,
      cityId: city.id,
      ...(isMalangbong ? MALANGBONG_COORDS : {}),
    };
    setLocation(next);
    saveLocation(next);
    showToast(`Jadwal diperbarui ke ${label}`);
  };

  const handleUpdateNotifSettings = (next: NotificationSettings) => {
    setNotifSettings(next);
    saveNotificationSettings(next);
  };

  const handleRequestNotifPermission = async () => {
    const res = await requestNotificationPermission();
    setNotifPermission(res);
    if (res === 'granted') {
      showToast('Izin notifikasi sholat diaktifkan.');
    } else if (res === 'denied') {
      showToast('Izin notifikasi ditolak browser. Nada pengingat tetap berfungsi.');
    }
  };

  const handleTestSound = () => {
    const selectedLabel =
      ADZAN_TRACKS.find((t) => t.id === notifSettings.adzanTrack)?.label || 'Masjidil Haram (Makkah)';
    if (notifSettings.adzanMode === 'full') {
      const handledByNative = previewNativeAdzan(
        notifSettings.adzanTrack,
        notifSettings.volume,
        false
      );
      if (!handledByNative) {
        playFullAdzan(notifSettings.adzanTrack, notifSettings.volume, 'maghrib', true);
      }
      showToast(`Memutar adzan ${selectedLabel} (berulang sampai Anda klik Hentikan).`);
    } else {
      playReminderChime(notifSettings.volume);
      showToast('Memutar nada pengingat waktu sholat.');
    }
  };

  const handleStopSound = () => {
    const prevKind = alarmKind;
    stopAdzanAudio(true);
    showToast(
      prevKind === 'sahur'
        ? 'Suara alarm sahur dihentikan.'
        : prevKind === 'imsak'
          ? 'Suara pengingat imsak dihentikan.'
          : 'Suara adzan dihentikan.'
    );
  };

  const handleTestImsakSound = (trackId?: ImsakTrackId) => {
    const chosenId = trackId || notifSettings.imsakTrack;
    const meta = IMSAK_TRACKS.find((t) => t.id === chosenId) || IMSAK_TRACKS[0];
    const handledByNative = previewNativeImsak(chosenId, notifSettings.volume);
    if (!handledByNative) {
      playImsakAlarm(chosenId, notifSettings.volume, true);
    }
    showToast(`Memutar "${meta.shortLabel}" (ketuk Hentikan untuk mematikan).`);
  };

  const handleTestImsakNotification = async () => {
    const meta =
      IMSAK_TRACKS.find((t) => t.id === notifSettings.imsakTrack) || IMSAK_TRACKS[0];
    let perm = notifPermission;
    if (perm === 'default') {
      perm = await requestNotificationPermission();
      setNotifPermission(perm);
    }
    await dispatchPrayerNotification(
      'imsak',
      todaySchedule?.imsak || '04:20',
      0,
      location.label,
      true,
      notifSettings.volume,
      notifSettings.adzanMode,
      notifSettings.adzanTrack,
      undefined,
      notifSettings.imsakTrack
    );
    showToast(`Tes notifikasi imsak (${meta.shortLabel}) dikirim.`);
  };

  const handleTestSahurSound = (trackId?: SahurTrackId) => {
    const chosenId = trackId || notifSettings.sahur.track;
    const meta = SAHUR_TRACKS.find((t) => t.id === chosenId) || SAHUR_TRACKS[0];
    const handledByNative = previewNativeSahur(chosenId, notifSettings.sahur.volume);
    if (!handledByNative) {
      playSahurAlarm(chosenId, notifSettings.sahur.volume, true);
    }
    showToast(`Memutar "${meta.shortLabel}" (ketuk Hentikan untuk mematikan).`);
  };

  const handleTestSahurNotification = async () => {
    const meta =
      SAHUR_TRACKS.find((t) => t.id === notifSettings.sahur.track) || SAHUR_TRACKS[0];
    let perm = notifPermission;
    if (perm === 'default') {
      perm = await requestNotificationPermission();
      setNotifPermission(perm);
    }
    await dispatchSahurNotification(notifSettings.sahur, location.label);
    showToast(`Tes notifikasi sahur (${meta.shortLabel}) dikirim.`);
  };

  const handleTestNotification = async () => {
    const selectedLabel =
      ADZAN_TRACKS.find((t) => t.id === notifSettings.adzanTrack)?.label || 'Masjidil Haram (Makkah)';
    let perm = notifPermission;
    if (perm === 'default') {
      perm = await requestNotificationPermission();
      setNotifPermission(perm);
    }
    await dispatchPrayerNotification(
      'maghrib',
      todaySchedule?.maghrib || '18:00',
      0,
      location.label,
      notifSettings.soundEnabled,
      notifSettings.volume,
      notifSettings.adzanMode,
      notifSettings.adzanTrack
    );
    showToast(
      notifSettings.adzanMode === 'full'
        ? `Tes notifikasi & adzan ${selectedLabel} dikirim.`
        : 'Tes notifikasi waktu berbuka (Maghrib) dikirim.'
    );
  };

  const handleInstallPWA = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) showToast('Ruang Ramadan berhasil dipasang ke layar utama.');
    } else if (isIOS) {
      setIosGuideOpen(true);
    } else {
      navigate('widget');
      showToast('Lihat panduan pemasangan ke layar utama di halaman Widget.');
    }
  };

  const handleToggleHabit = (id: string) => {
    setHabits((prev) => prev.map((h) => (h.id === id ? {...h, done: !h.done} : h)));
  };

  const handleResetHabits = () => {
    setHabits(DEFAULT_HABITS.map((h) => ({...h, done: false})));
    showToast('Checklist ibadah hari ini diulang.');
  };

  const handleAddMeal = (type: 'sahur' | 'buka', text: string) => {
    setMeals((prev) => ({
      ...prev,
      [type]: [...prev[type].slice(0, 11), text],
    }));
    showToast(`Ditambahkan ke menu ${type}.`);
  };

  const handleRemoveMeal = (type: 'sahur' | 'buka', index: number) => {
    setMeals((prev) => ({
      ...prev,
      [type]: prev[type].filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="min-h-screen relative flex">
      <Atmosphere />

      <Sidebar
        activeTab={activeTab}
        onSelectTab={navigate}
        onOpenQibla={() => setQiblaOpen(true)}
        locationLabel={location.label}
      />

      <div className="flex-1 min-w-0 relative z-10 flex flex-col pt-safe">
        <PullToRefresh
          onRefresh={handlePullToRefresh}
          disabled={
            qiblaOpen ||
            menuOpen ||
            notifDialogOpen ||
            Boolean(infoPage) ||
            aboutOpen ||
            dedicationOpen ||
            iosGuideOpen ||
            exitConfirmOpen ||
            updateDialogOpen
          }
        >
        <div className="w-full max-w-[1060px] mx-auto px-4 sm:px-8 lg:px-12 flex-1 flex flex-col">
          <TopBar
            theme={theme}
            onChangeTheme={setTheme}
            onOpenMenu={() => setMenuOpen(true)}
            onBrandClick={() => navigate('beranda')}
            canInstallPWA={!isInstalled && (isInstallable || isIOS)}
            onInstallPWA={handleInstallPWA}
          />

          {/* Context & Hijri calendar row faithful to Ruang Ramadan */}
          <div className="flex items-center justify-between gap-4 py-4">
            <span className="text-[11px] font-medium text-[var(--muted)]">
              {calendarInfo.isRamadan && calendarInfo.ramadanDay
                ? `Ramadan hari ke-${calendarInfo.ramadanDay}`
                : 'Ramadan, lebih bermakna'}
            </span>
            <div className="text-right leading-tight">
              <p className="text-[12px] font-medium text-[var(--gold)]">
                {calendarInfo.hijriText}
              </p>
              <p className="text-[11px] text-[var(--muted)] mt-0.5">
                {calendarInfo.weekday}, {calendarInfo.gregorianText}
              </p>
            </div>
          </div>

          <main className="flex-1 pb-4 lg:pb-6">
            {activeTab === 'beranda' && (
              <HomeView
                titleTop={calendarInfo.titleTop}
                titleBottom={calendarInfo.titleBottom}
                quote={calendarInfo.quote}
                tzLabel={calendarInfo.tzLabel}
                countdown={countdown}
                todaySchedule={todaySchedule}
                location={location}
                scheduleLoading={scheduleLoading}
                notificationsEnabled={notifSettings.enabled}
                habits={habits}
                meals={meals}
                onToggleHabit={handleToggleHabit}
                onResetHabits={handleResetHabits}
                onAddMeal={handleAddMeal}
                onRemoveMeal={handleRemoveMeal}
                onNavigate={navigate}
                onOpenQibla={() => setQiblaOpen(true)}
                onToggleMiniWidget={() => setMiniWidgetOpen((v) => !v)}
                miniWidgetOpen={miniWidgetOpen}
              />
            )}

            {activeTab === 'jadwal' && (
              <ScheduleView
                countdown={countdown}
                location={location}
                cities={cities}
                scheduleResult={scheduleResult}
                todaySchedule={todaySchedule}
                loading={scheduleLoading}
                error={scheduleError}
                gpsLoading={gpsLoading}
                tzLabel={calendarInfo.tzLabel}
                sahurAlarm={notifSettings.sahur}
                onOpenSahurSettings={() => {
                  setNotifDialogTab('sahur');
                  setNotifDialogOpen(true);
                }}
                onDetectGPS={handleDetectGPS}
                onSelectCity={handleSelectCity}
                onRefresh={() => refreshSchedule(location)}
              />
            )}

            {activeTab === 'doa' && <DoaView onToast={showToast} />}

            {activeTab === 'quran' && <QuranView onToast={showToast} />}

            {activeTab === 'murotal' && <MurotalView onToast={showToast} />}

            {activeTab === 'widget' && (
              <WidgetView
                countdown={countdown}
                todaySchedule={todaySchedule}
                location={location}
                tzLabel={calendarInfo.tzLabel}
                hijriText={calendarInfo.hijriText}
                gregorianText={calendarInfo.gregorianText}
                miniWidgetOpen={miniWidgetOpen}
                onToggleMiniWidget={() => setMiniWidgetOpen((v) => !v)}
                canInstallPWA={isInstallable || isIOS}
                isInstalledPWA={isInstalled}
                isIOS={isIOS}
                onInstallPWA={handleInstallPWA}
                onToast={showToast}
              />
            )}
          </main>

          <footer className="flex items-center justify-center pt-4 pb-[calc(72px+max(env(safe-area-inset-bottom,0px),var(--native-inset-bottom,0px)))] lg:pb-4 border-t border-[var(--line)] text-[12px] text-[var(--muted)]">
            <span>@ {currentYear} | Aed Studio Creative</span>
          </footer>
        </div>
        </PullToRefresh>
      </div>

      <BottomNav activeTab={activeTab} onSelectTab={navigate} />

      <MurotalMiniBar
        visible={murotalState.active && activeTab !== 'murotal'}
        state={murotalState}
        onOpenMurotal={() => navigate('murotal')}
      />

      {miniWidgetOpen && (
        <FloatingMiniWidget
          countdown={countdown}
          location={location}
          onClose={() => setMiniWidgetOpen(false)}
          onExpandToWidgetTab={() => {
            navigate('widget');
            setMiniWidgetOpen(false);
          }}
        />
      )}

      <QiblaDialog open={qiblaOpen} onClose={() => setQiblaOpen(false)} location={location} />
      <AppMenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        notifEnabled={notifSettings.enabled}
        activeNotifCount={Object.values(notifSettings.prayers).filter(Boolean).length}
        sahurEnabled={notifSettings.sahur.enabled}
        sahurTime={notifSettings.sahur.time}
        hasUpdate={Boolean(updateResult?.hasUpdate)}
        pwaUpdateReady={pwaUpdateReady}
        installedVersionLabel={
          updateResult?.installed.isNativeAndroid && updateResult.installed.versionCode > 0
            ? `v${updateResult.installed.versionName} (#${updateResult.installed.versionCode})`
            : `v${APP_VERSION_NAME}`
        }
        onOpenNotifSettings={() => {
          setNotifDialogTab('prayer');
          setNotifDialogOpen(true);
        }}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenInfoPage={(page) => setInfoPage(page)}
        onOpenUpdateCheck={handleOpenUpdateCheck}
      />
      <NotificationSettingsDialog
        key={`${notifDialogOpen ? 'open' : 'closed'}-${notifDialogTab}`}
        open={notifDialogOpen}
        initialTab={notifDialogTab}
        onClose={() => setNotifDialogOpen(false)}
        notifSettings={notifSettings}
        notifPermission={notifPermission}
        adzanPlaying={adzanPlaying}
        alarmKind={alarmKind}
        playingSahurTrack={playingSahurTrack}
        playingImsakTrack={playingImsakTrack}
        nativeAlarmCount={nativeAlarmCount}
        isNativeAndroid={isNativeAndroid}
        todayImsak={todaySchedule?.imsak}
        tzLabel={calendarInfo.tzLabel}
        onUpdateNotifSettings={handleUpdateNotifSettings}
        onRequestNotifPermission={handleRequestNotifPermission}
        onTestSound={handleTestSound}
        onStopSound={handleStopSound}
        onTestNotification={handleTestNotification}
        onTestImsakSound={handleTestImsakSound}
        onTestImsakNotification={handleTestImsakNotification}
        onTestSahurSound={handleTestSahurSound}
        onTestSahurNotification={handleTestSahurNotification}
      />
      <InfoPageDialog page={infoPage} onClose={() => setInfoPage(null)} />
      <AboutDialog
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        onOpenDedication={() => setDedicationOpen(true)}
        updateResult={updateResult}
        checkingUpdate={checkingUpdate}
        onCheckUpdate={handleOpenUpdateCheck}
      />
      <UpdateAvailableDialog
        open={updateDialogOpen}
        result={updateResult}
        checking={checkingUpdate}
        pwaUpdateReady={pwaUpdateReady}
        onClose={() => setUpdateDialogOpen(false)}
        onDismissBuild={handleDismissUpdateBuild}
        onRecheck={() => runUpdateCheck({force: true, autoPopup: false})}
        onReloadPwa={handleReloadPwa}
      />
      <DedicationDialog open={dedicationOpen} onClose={() => setDedicationOpen(false)} />
      <ExitConfirmDialog
        open={exitConfirmOpen}
        onCancel={() => setExitConfirmOpen(false)}
        onConfirmExit={handleConfirmExit}
      />

      {/* iOS Safari Add to Home Screen Guide */}
      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIosGuideOpen(false);
          }}
        >
          <div className="ramadan-panel w-full max-w-sm rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-[24px] text-[var(--text)]">Pasang di iPhone / iPad</h2>
            <p className="text-[13px] text-[var(--muted)] leading-relaxed">
              1. Ketuk tombol <strong className="text-[var(--text)]">Bagikan (Share)</strong> di Safari.
              <br />
              2. Gulir ke bawah lalu pilih <strong className="text-[var(--text)]">Tambahkan ke Layar Utama</strong>.
            </p>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[13px]"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Persistent floating Adzan control bar with prominent Hentikan button */}
      {adzanPlaying && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-[calc(1rem+max(env(safe-area-inset-top,0px),var(--native-inset-top,0px)))] left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 pl-4 pr-2 py-2 rounded-2xl border border-rose-500/50 bg-[var(--panel-solid)] shadow-2xl max-w-[92vw]"
        >
          <span className="inline-flex items-center gap-2 text-[13px] font-bold text-[var(--text)] whitespace-nowrap">
            <Volume2 className="w-4 h-4 text-rose-600 dark:text-rose-400 animate-pulse shrink-0" />
            <span>
              {alarmKind === 'sahur'
                ? 'Alarm sahur sedang berbunyi'
                : alarmKind === 'imsak'
                  ? 'Pengingat imsak sedang berbunyi'
                  : 'Adzan sedang berkumandang'}
            </span>
          </span>
          <button
            type="button"
            onClick={handleStopSound}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-[12px] transition-colors whitespace-nowrap shrink-0"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Hentikan</span>
          </button>
        </div>
      )}

      {/* Offline status indicator */}
      {!isOnline && (
        <div className="fixed bottom-[70px] lg:bottom-5 left-4 z-50 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-[12px] font-semibold shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Mode offline — menampilkan jadwal tersimpan</span>
        </div>
      )}

      {/* Toast notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[76px] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] text-[13px] font-semibold shadow-xl max-w-[90vw] text-center"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
