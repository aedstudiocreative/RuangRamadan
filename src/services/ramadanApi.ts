import {DoaItem, QuranIndexData, SurahDetail, SurahSummary} from '../types/ramadan';

const cache = new Map<string, any>();

export async function fetchLocalDoaCatalog(type: 'harian' | 'dzikir' | 'asmaul-husna'): Promise<DoaItem[]> {
  const key = `local-doa-${type}`;
  if (cache.has(key)) return cache.get(key);
  const res = await fetch(`/data/${type}.json`);
  if (!res.ok) throw new Error('Gagal memuat katalog lokal.');
  const json = await res.json();
  const items: DoaItem[] = Array.isArray(json?.items) ? json.items : [];
  cache.set(key, items);
  return items;
}

export async function fetchRemoteDoaCatalog(): Promise<DoaItem[]> {
  const key = 'remote-doa-all';
  if (cache.has(key)) return cache.get(key);
  const res = await fetch('https://equran.id/api/doa');
  if (!res.ok) throw new Error('Gagal memuat katalog Doa EQuran.id.');
  const json = await res.json();
  const rawList: any[] = Array.isArray(json?.data) ? json.data : [];
  const items: DoaItem[] = rawList.map((d) => ({
    id: `equran-${d.id}`,
    title: d.nama || d.title || 'Doa',
    arabic: d.ar || d.arab || '',
    latin: d.tr || d.latin || '',
    translation: d.idn || d.terjemah || '',
    reference: d.tentang || '',
    group: d.grup || 'Umum',
    sourceUrl: 'https://equran.id/api/doa',
  }));
  cache.set(key, items);
  return items;
}

export async function fetchQuranIndex(): Promise<QuranIndexData> {
  const key = 'quran-index';
  if (cache.has(key)) return cache.get(key);
  const res = await fetch('/data/quran-index.json');
  if (!res.ok) throw new Error('Gagal memuat indeks Al-Qur’an 30 juz.');
  const data = (await res.json()) as QuranIndexData;
  cache.set(key, data);
  return data;
}

export async function fetchSurahList(): Promise<SurahSummary[]> {
  const key = 'surah-list';
  if (cache.has(key)) return cache.get(key);
  const storageKey = 'ruang-ramadan-surah-list-v1';
  try {
    const res = await fetch('https://equran.id/api/v2/surat');
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data) && json.data.length === 114) {
        cache.set(key, json.data);
        try {
          localStorage.setItem(storageKey, JSON.stringify(json.data));
        } catch {
          // ignore
        }
        return json.data;
      }
    }
  } catch {
    // fallback to cache
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as SurahSummary[];
      cache.set(key, parsed);
      return parsed;
    }
  } catch {
    // ignore
  }
  throw new Error('Gagal memuat daftar 114 surah. Periksa koneksi internet Anda.');
}

export async function fetchSurahDetail(nomor: number): Promise<SurahDetail> {
  const key = `surah-detail-${nomor}`;
  if (cache.has(key)) return cache.get(key);
  const storageKey = `ruang-ramadan-surah-${nomor}`;
  try {
    const res = await fetch(`https://equran.id/api/v2/surat/${nomor}`);
    if (res.ok) {
      const json = await res.json();
      if (json?.data?.ayat) {
        cache.set(key, json.data);
        try {
          localStorage.setItem(storageKey, JSON.stringify(json.data));
        } catch {
          // ignore
        }
        return json.data;
      }
    }
  } catch {
    // fallback
  }
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as SurahDetail;
      cache.set(key, parsed);
      return parsed;
    }
  } catch {
    // ignore
  }
  throw new Error(`Gagal memuat surah ke-${nomor}. Periksa koneksi internet Anda.`);
}
