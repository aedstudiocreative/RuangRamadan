import {isNativeAndroidApp, stopAdzanAudio} from './notificationService';
import {buildAyahAudioUrl, RuqyahReciter} from '../data/ruqyah';

export type MurotalMode = 'juz' | 'ruqyah';

export interface MurotalSurahBound {
  start: number;
  name: string;
}

export interface MurotalTrackItem {
  globalAyah: number;
  title: string;
  badge: string;
}

export interface MurotalState {
  active: boolean;
  playing: boolean;
  loading: boolean;
  mode: MurotalMode;
  reciterId: string;
  reciterName: string;
  selectedJuz: number;
  index: number;
  globalAyah: number;
  total: number;
  title: string;
  badge: string;
  continuous: boolean;
  repeatOne: boolean;
}

interface NativeMurotalBridge {
  startMurotalPlaylist?: (payloadJson: string) => void;
  controlMurotal?: (action: 'prev' | 'next' | 'pause' | 'play' | 'toggle' | 'stop') => void;
  getMurotalState?: () => string;
}

interface NativeMurotalPayload {
  mode: MurotalMode;
  reciterId: string;
  reciterName: string;
  urlTemplate: string;
  selectedJuz: number;
  startAyah: number;
  endAyah: number;
  index: number;
  continuous: boolean;
  repeatOne: boolean;
  surahs: MurotalSurahBound[];
  tracks: MurotalTrackItem[];
}

export interface PlayJuzParams {
  reciter: RuqyahReciter;
  selectedJuz: number;
  startAyah: number;
  endAyah: number;
  currentAyah: number;
  surahs: MurotalSurahBound[];
  continuous: boolean;
  repeatOne: boolean;
}

export interface PlayRuqyahParams {
  reciter: RuqyahReciter;
  tracks: MurotalTrackItem[];
  index: number;
  continuous: boolean;
  repeatOne: boolean;
}

const DEFAULT_STATE: MurotalState = {
  active: false,
  playing: false,
  loading: false,
  mode: 'juz',
  reciterId: 'ar.alafasy',
  reciterName: 'Syaikh Mishary Rashid Alafasy',
  selectedJuz: 1,
  index: 0,
  globalAyah: 1,
  total: 1,
  title: 'Al-Fatihah · Ayat 1',
  badge: 'Murotal · Juz 1',
  continuous: true,
  repeatOne: false,
};

let state: MurotalState = {...DEFAULT_STATE};
const listeners = new Set<(s: MurotalState) => void>();
let errorHandler: ((msg: string) => void) | null = null;
let initialized = false;

// Web / PWA singleton audio state (persists across tab switches)
let webAudio: HTMLAudioElement | null = null;
let webSurahs: MurotalSurahBound[] = [];
let webTracks: MurotalTrackItem[] = [];
let webStartAyah = 1;
let webEndAyah = 1;
let webReciter: RuqyahReciter | null = null;

function getNativeBridge(): NativeMurotalBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as {RuangRamadanAdzan?: NativeMurotalBridge}).RuangRamadanAdzan;
}

function hasNativeMurotal(): boolean {
  return isNativeAndroidApp() && Boolean(getNativeBridge()?.startMurotalPlaylist);
}

function emit() {
  const snapshot = {...state};
  listeners.forEach((fn) => fn(snapshot));
}

function patchState(partial: Partial<MurotalState>) {
  state = {...state, ...partial};
  emit();
}

function formatSurahAyah(globalAyah: number, surahs: MurotalSurahBound[]): string {
  for (let i = surahs.length - 1; i >= 0; i--) {
    const s = surahs[i];
    if (s.start <= globalAyah) {
      return `${s.name} · Ayat ${globalAyah - s.start + 1}`;
    }
  }
  return `Ayat ${globalAyah}`;
}

function buildUrlTemplate(reciter: RuqyahReciter): string {
  return `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.id}/{ayah}.mp3`;
}

function parseNativeState(raw: unknown): Partial<MurotalState> | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const mode: MurotalMode = obj.mode === 'ruqyah' ? 'ruqyah' : 'juz';
  const active = Boolean(obj.active);
  const playing = Boolean(obj.playing);
  const loading = Boolean(obj.loading);
  const selectedJuz = typeof obj.selectedJuz === 'number' ? obj.selectedJuz : state.selectedJuz;
  const index = typeof obj.index === 'number' ? obj.index : state.index;
  const globalAyah = typeof obj.globalAyah === 'number' ? obj.globalAyah : state.globalAyah;
  const total = typeof obj.total === 'number' ? obj.total : state.total;
  const reciterId = typeof obj.reciterId === 'string' && obj.reciterId ? obj.reciterId : state.reciterId;
  const reciterName =
    typeof obj.reciterName === 'string' && obj.reciterName ? obj.reciterName : state.reciterName;
  const title = typeof obj.title === 'string' && obj.title ? obj.title : state.title;
  const badge = typeof obj.badge === 'string' && obj.badge ? obj.badge : state.badge;
  const continuous = typeof obj.continuous === 'boolean' ? obj.continuous : state.continuous;
  const repeatOne = typeof obj.repeatOne === 'boolean' ? obj.repeatOne : state.repeatOne;

  return {
    active,
    playing,
    loading,
    mode,
    reciterId,
    reciterName,
    selectedJuz,
    index,
    globalAyah,
    total,
    title,
    badge,
    continuous,
    repeatOne,
  };
}

function updateWebMediaSession() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    if (!state.active) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      return;
    }
    const base = import.meta.env.BASE_URL || '/';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: state.title,
      artist: state.reciterName,
      album: state.badge,
      artwork: [
        {src: `${base}pwa-192x192.png`, sizes: '192x192', type: 'image/png'},
        {src: `${base}pwa-512x512.png`, sizes: '512x512', type: 'image/png'},
      ],
    });
    navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused';
  } catch {
    // ignore unsupported browsers
  }
}

function bindWebMediaSessionActions() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.setActionHandler('play', () => {
      if (state.active && !state.playing) toggleMurotal();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      if (state.playing) toggleMurotal();
    });
    navigator.mediaSession.setActionHandler('previoustrack', () => stepMurotal(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => stepMurotal(1));
    navigator.mediaSession.setActionHandler('stop', () => stopMurotal());
  } catch {
    // ignore unsupported action handlers
  }
}

export function initMurotalService() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (hasNativeMurotal()) {
    (window as unknown as {__onMurotalNativeState?: (s: unknown) => void}).__onMurotalNativeState = (
      raw
    ) => {
      const parsed = parseNativeState(raw);
      if (parsed) patchState(parsed);
    };
    try {
      const rawJson = getNativeBridge()?.getMurotalState?.();
      if (rawJson) {
        const parsed = parseNativeState(JSON.parse(rawJson));
        if (parsed) patchState(parsed);
      }
    } catch {
      // ignore invalid JSON
    }
  } else {
    bindWebMediaSessionActions();
  }
}

export function getMurotalState(): MurotalState {
  initMurotalService();
  return {...state};
}

export function subscribeMurotal(fn: (s: MurotalState) => void): () => void {
  initMurotalService();
  listeners.add(fn);
  fn({...state});
  return () => {
    listeners.delete(fn);
  };
}

export function setMurotalErrorHandler(fn: ((msg: string) => void) | null) {
  errorHandler = fn;
}

function playWebCurrent() {
  if (!webReciter) return;
  let globalAyah = state.globalAyah;
  let title = state.title;
  let badge = state.badge;
  let total = state.total;

  if (state.mode === 'juz') {
    globalAyah = Math.max(webStartAyah, Math.min(webEndAyah, webStartAyah + state.index));
    title = formatSurahAyah(globalAyah, webSurahs);
    badge = `Murotal · Juz ${state.selectedJuz}`;
    total = Math.max(1, webEndAyah - webStartAyah + 1);
  } else {
    const item = webTracks[state.index];
    if (!item) return;
    globalAyah = item.globalAyah;
    title = item.title;
    badge = item.badge;
    total = Math.max(1, webTracks.length);
  }

  const url = buildAyahAudioUrl(webReciter, globalAyah);
  if (webAudio) {
    webAudio.onended = null;
    webAudio.onerror = null;
    webAudio.oncanplay = null;
    webAudio.onplaying = null;
    webAudio.onpause = null;
    webAudio.pause();
  }

  const el = new Audio(url);
  webAudio = el;

  patchState({
    active: true,
    loading: true,
    playing: false,
    globalAyah,
    title,
    badge,
    total,
    reciterId: webReciter.id,
    reciterName: webReciter.name,
  });
  updateWebMediaSession();

  el.oncanplay = () => patchState({loading: false});
  el.onplaying = () => {
    patchState({loading: false, playing: true, active: true});
    updateWebMediaSession();
  };
  el.onpause = () => {
    patchState({playing: false});
    updateWebMediaSession();
  };
  el.onerror = () => {
    patchState({loading: false, playing: false});
    updateWebMediaSession();
    errorHandler?.('Audio ayat gagal dimuat. Periksa koneksi internet Anda.');
  };
  el.onended = () => {
    if (state.repeatOne) {
      el.currentTime = 0;
      el.play().catch(() => {});
      return;
    }
    if (state.continuous && state.index + 1 < state.total) {
      patchState({index: state.index + 1});
      playWebCurrent();
      return;
    }
    patchState({playing: false});
    updateWebMediaSession();
  };

  el.play().catch(() => {
    patchState({loading: false, playing: false});
    updateWebMediaSession();
  });
}

export function playJuz(params: PlayJuzParams) {
  initMurotalService();
  stopAdzanAudio(false);

  const total = Math.max(1, params.endAyah - params.startAyah + 1);
  const clampedAyah = Math.max(params.startAyah, Math.min(params.endAyah, params.currentAyah));
  const index = Math.max(0, clampedAyah - params.startAyah);

  if (hasNativeMurotal()) {
    const payload: NativeMurotalPayload = {
      mode: 'juz',
      reciterId: params.reciter.id,
      reciterName: params.reciter.name,
      urlTemplate: buildUrlTemplate(params.reciter),
      selectedJuz: params.selectedJuz,
      startAyah: params.startAyah,
      endAyah: params.endAyah,
      index,
      continuous: params.continuous,
      repeatOne: params.repeatOne,
      surahs: params.surahs,
      tracks: [],
    };
    patchState({
      active: true,
      loading: true,
      playing: false,
      mode: 'juz',
      reciterId: params.reciter.id,
      reciterName: params.reciter.name,
      selectedJuz: params.selectedJuz,
      index,
      globalAyah: clampedAyah,
      total,
      title: formatSurahAyah(clampedAyah, params.surahs),
      badge: `Murotal · Juz ${params.selectedJuz}`,
      continuous: params.continuous,
      repeatOne: params.repeatOne,
    });
    getNativeBridge()?.startMurotalPlaylist?.(JSON.stringify(payload));
    return;
  }

  webReciter = params.reciter;
  webSurahs = params.surahs;
  webStartAyah = params.startAyah;
  webEndAyah = params.endAyah;
  webTracks = [];
  patchState({
    mode: 'juz',
    selectedJuz: params.selectedJuz,
    index,
    globalAyah: clampedAyah,
    total,
    continuous: params.continuous,
    repeatOne: params.repeatOne,
  });
  playWebCurrent();
}

export function playRuqyah(params: PlayRuqyahParams) {
  initMurotalService();
  if (params.tracks.length === 0) return;
  stopAdzanAudio(false);

  const safeIndex = Math.max(0, Math.min(params.tracks.length - 1, params.index));
  const item = params.tracks[safeIndex];

  if (hasNativeMurotal()) {
    const payload: NativeMurotalPayload = {
      mode: 'ruqyah',
      reciterId: params.reciter.id,
      reciterName: params.reciter.name,
      urlTemplate: buildUrlTemplate(params.reciter),
      selectedJuz: state.selectedJuz,
      startAyah: 1,
      endAyah: params.tracks.length,
      index: safeIndex,
      continuous: params.continuous,
      repeatOne: params.repeatOne,
      surahs: [],
      tracks: params.tracks,
    };
    patchState({
      active: true,
      loading: true,
      playing: false,
      mode: 'ruqyah',
      reciterId: params.reciter.id,
      reciterName: params.reciter.name,
      index: safeIndex,
      globalAyah: item.globalAyah,
      total: params.tracks.length,
      title: item.title,
      badge: item.badge,
      continuous: params.continuous,
      repeatOne: params.repeatOne,
    });
    getNativeBridge()?.startMurotalPlaylist?.(JSON.stringify(payload));
    return;
  }

  webReciter = params.reciter;
  webTracks = params.tracks;
  webSurahs = [];
  patchState({
    mode: 'ruqyah',
    index: safeIndex,
    globalAyah: item.globalAyah,
    total: params.tracks.length,
    continuous: params.continuous,
    repeatOne: params.repeatOne,
  });
  playWebCurrent();
}

export function toggleMurotal() {
  initMurotalService();
  if (!state.active) return;

  if (hasNativeMurotal()) {
    getNativeBridge()?.controlMurotal?.('toggle');
    return;
  }
  if (!webAudio) {
    playWebCurrent();
    return;
  }
  if (state.playing) {
    webAudio.pause();
  } else {
    stopAdzanAudio(false);
    webAudio.play().catch(() => {
      patchState({playing: false, loading: false});
    });
  }
}

export function stepMurotal(delta: -1 | 1) {
  initMurotalService();
  if (!state.active) return;

  if (hasNativeMurotal()) {
    getNativeBridge()?.controlMurotal?.(delta < 0 ? 'prev' : 'next');
    return;
  }
  const nextIndex = Math.max(0, Math.min(state.total - 1, state.index + delta));
  if (nextIndex === state.index && state.playing) return;
  patchState({index: nextIndex});
  playWebCurrent();
}

export function stopMurotal() {
  initMurotalService();
  if (hasNativeMurotal()) {
    patchState({active: false, playing: false, loading: false});
    getNativeBridge()?.controlMurotal?.('stop');
    return;
  }
  if (webAudio) {
    webAudio.onended = null;
    webAudio.pause();
    webAudio.currentTime = 0;
    webAudio = null;
  }
  patchState({active: false, playing: false, loading: false});
  updateWebMediaSession();
}

export function setMurotalContinuous(value: boolean) {
  patchState({continuous: value});
}

export function setMurotalRepeatOne(value: boolean) {
  patchState({repeatOne: value});
}
