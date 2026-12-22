import {DailyPrayerTimes, LocationState, PrayerCity} from '../types/ramadan';
import {getLocalISODate} from '../data/dailyContent';

const LOCATION_KEY = 'ruang-ramadan-location-v3';
const CACHE_PREFIX = 'ruang-ramadan-schedule-cache-v2-';
const MYQURAN_V3_API = 'https://api.myquran.com/v3/sholat/jadwal';
const MYQURAN_V2_API = 'https://api.myquran.com/v2/sholat/jadwal';
const EQURAN_SHALAT_API = 'https://equran.id/api/v2/shalat';
const ALADHAN_API = 'https://api.aladhan.com/v1/calendar';

export const MALANGBONG_GARUT_CITY_ID = '149e9677a5989fd342ae44213df68868';
export const MALANGBONG_COORDS = {lat: -7.056113, lon: 108.087776};

// Official Kemenag RI +2m ihtiyat safety margin in Aladhan tune order:
// Imsak,Fajr,Sunrise,Dhuhr,Asr,Maghrib,Sunset,Isha,Midnight
const ALADHAN_KEMENAG_TUNE = '2,2,0,2,2,2,0,2,0';

export const DEFAULT_LOCATION: LocationState = {
  mode: 'city',
  label: 'Malangbong, Kab. Garut',
  sublabel: 'Jawa Barat · Bimas Islam Kemenag RI · WIB',
  timezone: 'Asia/Jakarta',
  cityId: MALANGBONG_GARUT_CITY_ID,
  lat: MALANGBONG_COORDS.lat,
  lon: MALANGBONG_COORDS.lon,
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

function withPinnedMalangbong(list: PrayerCity[]): PrayerCity[] {
  const garut = list.find((c) => c.lokasi === 'KAB. GARUT') || list.find((c) => c.lokasi.includes('GARUT'));
  const garutId = garut?.id || MALANGBONG_GARUT_CITY_ID;
  const pinned: PrayerCity = {id: garutId, lokasi: 'MALANGBONG, KAB. GARUT'};
  const filtered = list.filter((c) => c.lokasi.toUpperCase() !== 'MALANGBONG, KAB. GARUT');
  return [pinned, ...filtered];
}

export async function loadCities(): Promise<PrayerCity[]> {
  if (cachedCities) return cachedCities;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/prayer-cities.json`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.cities) && data.cities.length > 0) {
        cachedCities = withPinnedMalangbong(data.cities);
        return cachedCities;
      }
    }
  } catch {
    // fallback below
  }
  try {
    const res = await fetch('https://api.myquran.com/v3/sholat/kabkota/semua');
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data) && json.data.length > 0) {
        cachedCities = withPinnedMalangbong(json.data);
        return cachedCities;
      }
    }
  } catch {
    // ignore
  }
  return [{id: MALANGBONG_GARUT_CITY_ID, lokasi: 'MALANGBONG, KAB. GARUT'}];
}

export function findDefaultMalangbongCity(cities: PrayerCity[]): PrayerCity | undefined {
  return (
    cities.find((c) => c.lokasi.toUpperCase().includes('MALANGBONG')) ||
    cities.find((c) => c.lokasi === 'KAB. GARUT') ||
    cities.find((c) => c.lokasi.includes('GARUT')) ||
    cities[0]
  );
}

function normalizeCityName(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b(kabupaten|kab\.?|kota|regency|city|of)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function matchIndonesianCity(
  cities: PrayerCity[],
  candidates: (string | undefined)[]
): PrayerCity | undefined {
  const cleaned = candidates
    .filter((x): x is string => Boolean(x && x.trim()))
    .map((x) => normalizeCityName(x))
    .filter(Boolean);

  for (const term of cleaned) {
    if (term.includes('malangbong')) {
      return findDefaultMalangbongCity(cities);
    }
    const exact = cities.find((c) => normalizeCityName(c.lokasi) === term);
    if (exact) return exact;
  }
  for (const term of cleaned) {
    const partial = cities.find((c) => {
      const loc = normalizeCityName(c.lokasi);
      return loc.length >= 4 && (loc.includes(term) || term.includes(loc));
    });
    if (partial) return partial;
  }
  return undefined;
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
  return {...DEFAULT_LOCATION};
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

export async function reverseGeocodeLabel(
  lat: number,
  lon: number
): Promise<{label: string; sublabel: string; cityCandidates: string[]}> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14&accept-language=id`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const district = addr.village || addr.suburb || addr.town || addr.municipality;
      const regency = addr.city || addr.county || addr.state_district;
      const state = addr.state || addr.country || '';
      const label =
        district && regency && normalizeCityName(district) !== normalizeCityName(regency)
          ? `${district}, ${regency}`
          : district || regency || state;

      if (label) {
        return {
          label: String(label),
          sublabel: state && state !== label ? `${state} · GPS` : 'Lokasi GPS Akurat',
          cityCandidates: [district, regency, addr.city, addr.county, addr.state_district],
        };
      }
    }
  } catch {
    // fallback to coordinates
  }
  return {
    label: `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`,
    sublabel: 'Koordinat GPS Akurat',
    cityCandidates: [],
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

  // Match GPS coordinates inside Indonesia to official Bimas Islam Kemenag city ID for exact local accuracy
  let matchedCityId: string | undefined;
  const isInsideIndonesia = lat >= -11.5 && lat <= 6.5 && lon >= 94.5 && lon <= 141.5;
  if (isInsideIndonesia && geo.cityCandidates.length > 0) {
    const cities = await loadCities();
    const matched = matchIndonesianCity(cities, geo.cityCandidates);
    if (matched) matchedCityId = matched.id;
  }

  const loc: LocationState = {
    mode: 'gps',
    label: geo.label,
    sublabel: matchedCityId
      ? `${geo.sublabel} · Bimas Islam Kemenag RI · ${tzAbbr}`
      : `${geo.sublabel} · ${tzAbbr}`,
    timezone,
    lat,
    lon,
    cityId: matchedCityId,
  };
  saveLocation(loc);
  return loc;
}

export interface MonthlyScheduleResult {
  monthKey: string; // YYYY-MM
  source:
    | 'Bimas Islam Kemenag RI (MyQuran v3)'
    | 'Bimas Islam Kemenag RI (EQuran.id)'
    | 'Bimas Islam Kemenag RI (MyQuran v2)'
    | 'Aladhan API (Kemenag RI + Ihtiyat)';
  days: DailyPrayerTimes[];
  locationLabel: string;
  fetchedAt: number;
}

function parseMyQuranSchedule(
  jadwalObj: Record<string, any>,
  monthKey: string,
  locationLabel: string,
  source: 'Bimas Islam Kemenag RI (MyQuran v3)' | 'Bimas Islam Kemenag RI (MyQuran v2)'
): MonthlyScheduleResult {
  const days: DailyPrayerTimes[] = Object.entries(jadwalObj)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateISO, raw]: [string, any]) => ({
      dateISO: raw?.date || dateISO,
      label: raw?.tanggal || formatIndonesianDateLabel(raw?.date || dateISO),
      imsak: cleanTime(raw?.imsak),
      subuh: cleanTime(raw?.subuh),
      terbit: cleanTime(raw?.terbit),
      dhuha: cleanTime(raw?.dhuha),
      dzuhur: cleanTime(raw?.dzuhur),
      ashar: cleanTime(raw?.ashar),
      maghrib: cleanTime(raw?.maghrib),
      isya: cleanTime(raw?.isya),
    }));
  return {
    monthKey,
    source,
    days,
    locationLabel,
    fetchedAt: Date.now(),
  };
}

function parseAladhanCalendar(
  entries: any[],
  isoToday: string,
  monthKey: string,
  locationLabel: string
): MonthlyScheduleResult {
  const days: DailyPrayerTimes[] = entries.map((entry: any) => {
    const gDate: string = entry?.date?.gregorian?.date || '';
    const [dd, mm, yyyy] = gDate.split('-');
    const dateISO = yyyy && mm && dd ? `${yyyy}-${mm}-${dd}` : isoToday;
    const t = entry.timings || {};
    const subuh = cleanTime(t.Fajr);
    const terbit = cleanTime(t.Sunrise);
    const imsak = t.Imsak ? cleanTime(t.Imsak) : addMinutes(subuh, -10);
    const dhuha = terbit !== '--:--' ? addMinutes(terbit, 28) : '--:--';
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
  return {
    monthKey,
    source: 'Aladhan API (Kemenag RI + Ihtiyat)',
    days,
    locationLabel,
    fetchedAt: Date.now(),
  };
}

function isGarutOrMalangbong(loc: LocationState): boolean {
  const txt = `${loc.label} ${loc.sublabel}`.toLowerCase();
  return txt.includes('malangbong') || txt.includes('garut') || loc.cityId === MALANGBONG_GARUT_CITY_ID;
}

export async function fetchMonthlySchedule(
  loc: LocationState,
  targetDate: Date = new Date()
): Promise<MonthlyScheduleResult> {
  const isoToday = getLocalISODate(targetDate, loc.timezone);
  const [yearStr, monthStr] = isoToday.split('-');
  const monthKey = `${yearStr}-${monthStr}`;
  const cacheId =
    loc.cityId
      ? `kemenag_${loc.cityId}_${monthKey}`
      : loc.mode === 'gps' && loc.lat !== undefined && loc.lon !== undefined
        ? `gps_${loc.lat.toFixed(2)}_${loc.lon.toFixed(2)}_${monthKey}`
        : `city_${loc.label}_${monthKey}`;

  // Resolve official Bimas Islam Kemenag city ID when available
  let cityId = loc.cityId;
  if (loc.mode === 'city' && (!cityId || cityId.length < 10)) {
    const cities = await loadCities();
    const match =
      matchIndonesianCity(cities, [loc.label]) || findDefaultMalangbongCity(cities);
    cityId = match?.id;
  }

  // Provider 1: MyQuran v3 (official Bimas Islam Kemenag RI / SIHAT mirror)
  if (cityId) {
    try {
      const res = await fetch(`${MYQURAN_V3_API}/${cityId}/${monthKey}`);
      if (res.ok) {
        const json = await res.json();
        const jadwalObj = json?.data?.jadwal;
        if (jadwalObj && typeof jadwalObj === 'object' && Object.keys(jadwalObj).length > 0) {
          const result = parseMyQuranSchedule(
            jadwalObj,
            monthKey,
            loc.label,
            'Bimas Islam Kemenag RI (MyQuran v3)'
          );
          saveScheduleCache(cacheId, result);
          return result;
        }
      }
    } catch {
      // fall through to Provider 2
    }
  }

  // Provider 2: EQuran.id v2 Shalat API (official Bimas Islam Kemenag RI mirror for Garut/Malangbong)
  if (isGarutOrMalangbong(loc)) {
    try {
      const res = await fetch(EQURAN_SHALAT_API, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          provinsi: 'Jawa Barat',
          kabkota: 'Kab. Garut',
          bulan: Number(monthStr),
          tahun: Number(yearStr),
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const list = json?.data?.jadwal;
        if (Array.isArray(list) && list.length > 0) {
          const days: DailyPrayerTimes[] = list.map((raw: any) => {
            const dateISO =
              raw?.tanggal_lengkap ||
              `${yearStr}-${monthStr}-${String(raw?.tanggal || 1).padStart(2, '0')}`;
            return {
              dateISO,
              label: formatIndonesianDateLabel(dateISO),
              imsak: cleanTime(raw?.imsak),
              subuh: cleanTime(raw?.subuh),
              terbit: cleanTime(raw?.terbit),
              dhuha: cleanTime(raw?.dhuha),
              dzuhur: cleanTime(raw?.dzuhur),
              ashar: cleanTime(raw?.ashar),
              maghrib: cleanTime(raw?.maghrib),
              isya: cleanTime(raw?.isya),
            };
          });
          const result: MonthlyScheduleResult = {
            monthKey,
            source: 'Bimas Islam Kemenag RI (EQuran.id)',
            days,
            locationLabel: loc.label,
            fetchedAt: Date.now(),
          };
          saveScheduleCache(cacheId, result);
          return result;
        }
      }
    } catch {
      // fall through to Provider 3
    }

    // Provider 3: MyQuran v2 legacy endpoint for Kab. Garut (code 1208)
    try {
      const res = await fetch(`${MYQURAN_V2_API}/1208/${yearStr}/${monthStr}`);
      if (res.ok) {
        const json = await res.json();
        const list = json?.data?.jadwal;
        if (Array.isArray(list) && list.length > 0) {
          const mapped: Record<string, any> = {};
          for (const item of list) {
            if (item?.date) mapped[item.date] = item;
          }
          const result = parseMyQuranSchedule(
            mapped,
            monthKey,
            loc.label,
            'Bimas Islam Kemenag RI (MyQuran v2)'
          );
          saveScheduleCache(cacheId, result);
          return result;
        }
      }
    } catch {
      // fall through to Provider 4
    }
  }

  // Provider 4: Aladhan API (method=20 Kemenag RI + official +2m ihtiyat & exact timezone)
  const fallbackLat = loc.lat ?? MALANGBONG_COORDS.lat;
  const fallbackLon = loc.lon ?? MALANGBONG_COORDS.lon;
  try {
    const url = `${ALADHAN_API}/${Number(yearStr)}/${Number(monthStr)}?latitude=${fallbackLat}&longitude=${fallbackLon}&method=20&timezonestring=${encodeURIComponent(loc.timezone)}&tune=${ALADHAN_KEMENAG_TUNE}`;
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data) && json.data.length > 0) {
        const result = parseAladhanCalendar(json.data, isoToday, monthKey, loc.label);
        saveScheduleCache(cacheId, result);
        return result;
      }
    }
  } catch {
    // fall through to offline cache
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
