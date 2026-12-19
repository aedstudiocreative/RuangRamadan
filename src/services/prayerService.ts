import {DailyPrayerTimes, LocationState, PrayerCity} from '../types/ramadan';
import {getLocalISODate} from '../data/dailyContent';

const LOCATION_KEY = 'ruang-ramadan-location-v2';
const CACHE_PREFIX = 'ruang-ramadan-schedule-cache-';
const MYQURAN_API = 'https://api.myquran.com/v3/sholat/jadwal';
const ALADHAN_API = 'https://api.aladhan.com/v1/calendar';

export const DEFAULT_LOCATION: LocationState = {
  mode: 'city',
  label: 'KOTA JAKARTA',
  sublabel: 'DKI Jakarta · WIB',
  timezone: 'Asia/Jakarta',
  cityId: '1301', // fallback handled via matching cities list
};

function cleanTime(val?: string): string {
  if (!val) return '--:--';
  const m = String(val).match(/(\d{1,2}:\d{2})/);
  return m ? m[1].padStart(5, '0') : '--:--';
}

function addMinutes(timeStr: string, mins: number): string {
  const m = timeStr.match(/^(\d{2}):(\d{2})$/);
  if (!m) return '--:--';
  const total = Number(m[1]) * 60 + Number(m[2]) + mins;
  const normalized = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatIndonesianDateLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekdays = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return `${weekdays[dt.getUTCDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

let cachedCities: PrayerCity[] | null = null;

export async function loadCities(): Promise<PrayerCity[]> {
  if (cachedCities) return cachedCities;
  try {
    const res = await fetch('/data/prayer-cities.json');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.cities)) {
        cachedCities = data.cities;
        return cachedCities!;
      }
    }
  } catch {
    // fallback below
  }
  try {
    const res = await fetch('https://api.myquran.com/v3/sholat/kabkota/semua');
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        cachedCities = json.data;
        return cachedCities!;
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function findDefaultJakartaCity(cities: PrayerCity[]): PrayerCity | undefined {
  return (
    cities.find((c) => c.lokasi === 'KOTA JAKARTA') ||
    cities.find((c) => c.lokasi.includes('JAKARTA PUSAT')) ||
    cities.find((c) => c.lokasi.includes('JAKARTA')) ||
    cities[0]
  );
}

export function getSavedLocation(): LocationState {
  try {
    const raw = localStorage.getItem(LOCATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocationState;
      if (parsed && parsed.label && parsed.timezone) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return {
    mode: 'city',
    label: 'KOTA JAKARTA',
    sublabel: 'Kemenag RI · WIB',
    timezone: 'Asia/Jakarta',
    cityId: '58a2fc6ed39fd083f55d4182bf88826d', // common Jakarta hash resolved on boot
  };
}

export function saveLocation(loc: LocationState) {
  try {
    localStorage.setItem(LOCATION_KEY, JSON.stringify(loc));
  } catch {
    // ignore
  }
}

export function detectBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
  } catch {
    return 'Asia/Jakarta';
  }
}

export function inferTimezoneFromLon(lon: number, fallback: string): string {
  // Accurate Indonesia timezone bands if inside Indonesia bounds
  if (lon >= 95 && lon <= 141.5) {
    if (lon < 115.5) return 'Asia/Jakarta';
    if (lon < 127.5) return 'Asia/Makassar';
    return 'Asia/Jayapura';
  }
  return fallback;
}

export function getTimezoneAbbr(tz: string): string {
  if (tz === 'Asia/Jakarta' || tz === 'Asia/Pontianak') return 'WIB';
  if (tz === 'Asia/Makassar' || tz === 'Asia/Ujung_Pandang') return 'WITA';
  if (tz === 'Asia/Jayapura') return 'WIT';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value || tz;
  } catch {
    return 'Lokal';
  }
}

export async function reverseGeocodeLabel(lat: number, lon: number): Promise<{label: string; sublabel: string}> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=10&accept-language=id`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const city = addr.city || addr.town || addr.county || addr.municipality || addr.state_district || addr.state;
      const state = addr.state || addr.country || '';
      if (city) {
        return {
          label: String(city),
          sublabel: state && state !== city ? `${state} · GPS` : 'Lokasi GPS Akurat',
        };
      }
    }
  } catch {
    // fallback to coordinates
  }
  return {
    label: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
    sublabel: 'Koordinat GPS Akurat',
  };
}

export async function detectGPSLocation(): Promise<LocationState> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('Perangkat ini tidak mendukung deteksi lokasi GPS.');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 60000,
    });
  });

  const lat = pos.coords.latitude;
  const lon = pos.coords.longitude;
  const browserTz = detectBrowserTimezone();
  const timezone = inferTimezoneFromLon(lon, browserTz);
  const geo = await reverseGeocodeLabel(lat, lon);
  const tzAbbr = getTimezoneAbbr(timezone);

  const loc: LocationState = {
    mode: 'gps',
    label: geo.label,
    sublabel: `${geo.sublabel} · ${tzAbbr}`,
    timezone,
    lat,
    lon,
  };
  saveLocation(loc);
  return loc;
}

export interface MonthlyScheduleResult {
  monthKey: string; // YYYY-MM
  source: 'MyQuran v3 (Kemenag RI)' | 'Aladhan API (Kemenag RI)';
  days: DailyPrayerTimes[];
  locationLabel: string;
  fetchedAt: number;
}

export async function fetchMonthlySchedule(
  loc: LocationState,
  targetDate: Date = new Date()
): Promise<MonthlyScheduleResult> {
  const isoToday = getLocalISODate(targetDate, loc.timezone);
  const [yearStr, monthStr] = isoToday.split('-');
  const monthKey = `${yearStr}-${monthStr}`;
  const cacheId =
    loc.mode === 'gps' && loc.lat !== undefined && loc.lon !== undefined
      ? `gps_${loc.lat.toFixed(2)}_${loc.lon.toFixed(2)}_${monthKey}`
      : `city_${loc.cityId || loc.label}_${monthKey}`;

  // Try Aladhan first for GPS coordinates
  if (loc.mode === 'gps' && loc.lat !== undefined && loc.lon !== undefined) {
    try {
      const url = `${ALADHAN_API}/${Number(yearStr)}/${Number(monthStr)}?latitude=${loc.lat}&longitude=${loc.lon}&method=20`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.data) && json.data.length > 0) {
          const days: DailyPrayerTimes[] = json.data.map((entry: any) => {
            const gDate: string = entry?.date?.gregorian?.date || ''; // DD-MM-YYYY
            const [dd, mm, yyyy] = gDate.split('-');
            const dateISO = yyyy && mm && dd ? `${yyyy}-${mm}-${dd}` : isoToday;
            const t = entry.timings || {};
            const subuh = cleanTime(t.Fajr);
            const terbit = cleanTime(t.Sunrise);
            const imsak = t.Imsak ? cleanTime(t.Imsak) : addMinutes(subuh, -10);
            const dhuha = terbit !== '--:--' ? addMinutes(terbit, 25) : '--:--';
            return {
              dateISO,
              label: formatIndonesianDateLabel(dateISO),
              imsak,
              subuh,
              terbit,
              dhuha,
              dzuhur: cleanTime(t.Dhuhr),
              ashar: cleanTime(t.Asr),
              maghrib: cleanTime(t.Maghrib),
              isya: cleanTime(t.Isha),
            };
          });
          const result: MonthlyScheduleResult = {
            monthKey,
            source: 'Aladhan API (Kemenag RI)',
            days,
            locationLabel: loc.label,
            fetchedAt: Date.now(),
          };
          saveScheduleCache(cacheId, result);
          return result;
        }
      }
    } catch {
      // fall through to cache
    }
  } else {
    // Manual city via MyQuran v3
    let cityId = loc.cityId;
    if (!cityId || cityId.length < 10) {
      const cities = await loadCities();
      const match =
        cities.find((c) => c.lokasi.toLowerCase() === loc.label.toLowerCase()) ||
        findDefaultJakartaCity(cities);
      cityId = match?.id;
    }

    if (cityId) {
      try {
        const res = await fetch(`${MYQURAN_API}/${cityId}/${monthKey}`);
        if (res.ok) {
          const json = await res.json();
          const jadwalObj = json?.data?.jadwal;
          if (jadwalObj && typeof jadwalObj === 'object') {
            const days: DailyPrayerTimes[] = Object.entries(jadwalObj)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([dateISO, raw]: [string, any]) => ({
                dateISO,
                label: raw?.tanggal || formatIndonesianDateLabel(dateISO),
                imsak: cleanTime(raw?.imsak),
                subuh: cleanTime(raw?.subuh),
                terbit: cleanTime(raw?.terbit),
                dhuha: cleanTime(raw?.dhuha),
                dzuhur: cleanTime(raw?.dzuhur),
                ashar: cleanTime(raw?.ashar),
                maghrib: cleanTime(raw?.maghrib),
                isya: cleanTime(raw?.isya),
              }));
            const result: MonthlyScheduleResult = {
              monthKey,
              source: 'MyQuran v3 (Kemenag RI)',
              days,
              locationLabel: json?.data?.kabko || loc.label,
              fetchedAt: Date.now(),
            };
            saveScheduleCache(cacheId, result);
            return result;
          }
        }
      } catch {
        // fall through to Aladhan Jakarta / cache
      }
    }

    // Fallback to Aladhan API using Jakarta coordinates if MyQuran unreachable
    try {
      const url = `${ALADHAN_API}/${Number(yearStr)}/${Number(monthStr)}?latitude=-6.2088&longitude=106.8456&method=20`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json?.data) && json.data.length > 0) {
          const days: DailyPrayerTimes[] = json.data.map((entry: any) => {
            const gDate: string = entry?.date?.gregorian?.date || '';
            const [dd, mm, yyyy] = gDate.split('-');
            const dateISO = yyyy && mm && dd ? `${yyyy}-${mm}-${dd}` : isoToday;
            const t = entry.timings || {};
            const subuh = cleanTime(t.Fajr);
            const terbit = cleanTime(t.Sunrise);
            return {
              dateISO,
              label: formatIndonesianDateLabel(dateISO),
              imsak: t.Imsak ? cleanTime(t.Imsak) : addMinutes(subuh, -10),
              subuh,
              terbit,
              dhuha: terbit !== '--:--' ? addMinutes(terbit, 25) : '--:--',
              dzuhur: cleanTime(t.Dhuhr),
              ashar: cleanTime(t.Asr),
              maghrib: cleanTime(t.Maghrib),
              isya: cleanTime(t.Isha),
            };
          });
          const result: MonthlyScheduleResult = {
            monthKey,
            source: 'Aladhan API (Kemenag RI)',
            days,
            locationLabel: loc.label,
            fetchedAt: Date.now(),
          };
          saveScheduleCache(cacheId, result);
          return result;
        }
      }
    } catch {
      // ignore
    }
  }

  const cached = loadScheduleCache(cacheId);
  if (cached) return cached;

  throw new Error('Tidak dapat memuat jadwal sholat. Periksa koneksi internet dan coba lagi.');
}

function saveScheduleCache(key: string, data: MonthlyScheduleResult) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function loadScheduleCache(key: string): MonthlyScheduleResult | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (raw) return JSON.parse(raw) as MonthlyScheduleResult;
  } catch {
    // ignore
  }
  return null;
}
