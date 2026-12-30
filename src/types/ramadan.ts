export type NavTab = 'beranda' | 'jadwal' | 'doa' | 'quran' | 'murotal' | 'widget';

export type ThemeMode = 'dark' | 'light';

export type PrayerKey = 'imsak' | 'subuh' | 'terbit' | 'dhuha' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export type NotifiablePrayerKey = 'imsak' | 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export interface PrayerCity {
  id: string;
  lokasi: string;
}

export interface DailyPrayerTimes {
  dateISO: string; // YYYY-MM-DD
  label: string;   // e.g. "Sabtu, 19/12/2026"
  imsak: string;
  subuh: string;
  terbit: string;
  dhuha: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
}

export interface LocationState {
  mode: 'gps' | 'city';
  label: string;
  sublabel: string;
  timezone: string;
  lat?: number;
  lon?: number;
  cityId?: string;
}

export type AdzanTrackId = 'makkah' | 'madinah' | 'mishary';

export type ImsakTrackId = 'sirine' | 'bedug' | 'lembut';

export type SahurTrackId = 'kentongan' | 'panci' | 'toa' | 'bocil' | 'sunda';

export interface SahurAlarmSettings {
  enabled: boolean;
  time: string; // HH:MM (manual 24-hour format)
  track: SahurTrackId;
  volume: number; // 0.1 to 1
}

export interface NotificationSettings {
  enabled: boolean;
  leadMinutes: 0 | 5 | 10 | 15;
  soundEnabled: boolean;
  adzanMode: 'full' | 'chime';
  adzanTrack: AdzanTrackId;
  imsakTrack: ImsakTrackId;
  volume: number; // 0 to 1
  prayers: Record<NotifiablePrayerKey, boolean>;
  sahur: SahurAlarmSettings;
}

export interface DoaItem {
  id: string | number;
  title: string;
  arabic: string;
  latin?: string;
  translation: string;
  reference?: string;
  group?: string;
  sourceUrl?: string;
}

export interface QuranIndexSurah {
  number: number;
  name: string;
  start: number;
  count: number;
}

export interface QuranIndexJuz {
  number: number;
  start: number;
  end: number;
}

export interface QuranIndexData {
  reciter: string;
  totalAyahs: number;
  juz: QuranIndexJuz[];
  surahs: QuranIndexSurah[];
}

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
  deskripsi: string;
  audioFull?: Record<string, string>;
}

export interface AyahDetail {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio?: Record<string, string>;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyahDetail[];
}

export interface QuranBookmark {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  updatedAt: number;
}

export interface HabitItem {
  id: string;
  title: string;
  subtitle: string;
  done: boolean;
}

export interface MealPlans {
  sahur: string[];
  buka: string[];
}
