import {HabitItem, MealPlans, NotifiablePrayerKey, NotificationSettings} from '../types/ramadan';

export const DAILY_TITLES: [string, string][] = [
  ['Tenangkan hati', 'Hidupkan Ramadan'],
  ['Mulai dengan syukur', 'Jalani dengan sadar'],
  ['Pelan-pelan pulang', 'Pada niat yang baik'],
  ['Beri ruang hening', 'Dengar yang penting'],
  ['Sederhanakan langkah', 'Perjelas tujuan'],
  ['Jaga kata-kata', 'Rawat suasana'],
  ['Temukan cukup', 'Dalam yang sederhana'],
  ['Datang sepenuhnya', 'Pada hari ini'],
  ['Lembut pada diri', 'Teguh pada niat'],
  ['Sisihkan waktu', 'Untuk hadir dan peduli'],
  ['Terang dari dalam', 'Tumbuh lewat kebiasaan'],
  ['Berhenti sejenak', 'Sebelum melangkah'],
  ['Rawat yang kecil', 'Agar berarti besar'],
  ['Buka pintu maaf', 'Untuk hati yang lega'],
  ['Pilih yang menenangkan', 'Tinggalkan yang melelahkan'],
  ['Jadikan jeda', 'Sebagai kesempatan'],
  ['Hargai proses', 'Yang sedang berjalan'],
  ['Dekat tanpa banyak', 'Hadir tanpa bising'],
  ['Terima hari ini', 'Dengan lapang'],
  ['Niatkan kebaikan', 'Lalu mulai perlahan'],
  ['Belajar mendengar', 'Sebelum menjawab'],
  ['Tumbuhkan sabar', 'Lewat langkah nyata'],
  ['Bersih-bersih batin', 'Dari yang tak perlu'],
  ['Pulang ke tenang', 'Setiap kali tersesat'],
  ['Jaga keseimbangan', 'Antara usaha dan jeda'],
  ['Berbagi secukupnya', 'Agar hangat merata'],
  ['Rayakan kemajuan', 'Meski kecil'],
  ['Hening bukan kosong', 'Ia memberi arah'],
  ['Bawa terang', 'Ke percakapan hari ini'],
  ['Tutup hari dengan', 'Hati yang lebih ringan'],
];

export const DAILY_QUOTES: {text: string; source: string}[] = [
  {text: 'Sedikit demi sedikit, jadikan kebaikan kebiasaan.', source: 'Pengingat harian'},
  {text: 'Amalan yang paling dicintai Allah adalah yang kontinu walaupun sedikit.', source: 'HR. Bukhari & Muslim'},
  {text: 'Sesungguhnya bersama kesulitan ada kemudahan.', source: 'QS. Al-Insyirah: 6'},
  {text: 'Beri ruang bagi hati untuk tenang; doa yang tulus tak pernah sia-sia.', source: 'Renungan Ramadan'},
  {text: 'Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia lainnya.', source: 'HR. Ahmad'},
  {text: 'Cukuplah Allah menjadi penolong bagi kami, dan Dia sebaik-baik pelindung.', source: 'QS. Ali Imran: 173'},
  {text: 'Jangan remehkan kebaikan sekecil apa pun, meski hanya senyuman tulus.', source: 'HR. Muslim'},
];

export const DEFAULT_HABITS: HabitItem[] = [
  {id: 'salat', title: 'Salat lima waktu', subtitle: 'Jaga yang wajib, satu waktu demi satu waktu.', done: false},
  {id: 'tilawah', title: 'Tilawah Al-Qur’an', subtitle: 'Target harian: minimal 2 halaman atau 1 ruku’.', done: false},
  {id: 'dzikir', title: 'Zikir & doa pagi petang', subtitle: 'Luangkan waktu sejenak untuk mengingat-Nya.', done: false},
  {id: 'sedekah', title: 'Sedekah', subtitle: 'Kebaikan kecil yang rutin sangat berarti.', done: false},
  {id: 'tarawih', title: 'Salat malam / tarawih', subtitle: 'Isi malam dengan ketenangan dan ibadah.', done: false},
  {id: 'refleksi', title: 'Refleksi harian', subtitle: 'Satu hal yang ingin kamu syukuri atau perbaiki.', done: false},
];

export const DEFAULT_MEALS: MealPlans = {
  sahur: ['Nasi hangat, telur & sayur bening', 'Air putih 2 gelas dan kurma'],
  buka: ['Air putih & 3 butir kurma', 'Sup ayam hangat dan buah segar'],
};

export const PRAYER_LABELS: Record<NotifiablePrayerKey, string> = {
  imsak: 'Imsak',
  subuh: 'Subuh',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib (Berbuka)',
  isya: 'Isya',
};

export const ADZAN_TRACKS: {id: 'makkah' | 'madinah' | 'mishary'; label: string; url: string; fajrUrl: string}[] = [
  {
    id: 'makkah',
    label: 'Masjidil Haram (Makkah)',
    url: 'https://cdn.aladhan.com/audio/adhans/a7.mp3',
    fajrUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'madinah',
    label: 'Masjid Nabawi (Madinah)',
    url: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
    fajrUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'mishary',
    label: 'Mishary Rashid Alafasy',
    url: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    fajrUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
];

export const SAHUR_TRACKS: {
  id: 'kentongan' | 'panci' | 'toa' | 'bocil' | 'sunda';
  label: string;
  shortLabel: string;
  desc: string;
  file: string;
}[] = [
  {
    id: 'kentongan',
    label: 'Ronda Kentongan & Bedug Kampung',
    shortLabel: 'Kentongan Ronda',
    desc: 'Teriakan bapak ronda lantang disertai kentongan bambu asli & bedug',
    file: 'audio/sahur_kentongan.m4a',
  },
  {
    id: 'panci',
    label: 'Emak-Emak Panci & Tutup Wajan',
    shortLabel: 'Emak Panci',
    desc: 'Teriakan emak heboh bangunin sahur sambil memukul panci & tutup wajan',
    file: 'audio/sahur_panci.m4a',
  },
  {
    id: 'toa',
    label: 'Toa Masjid & Bedug Kocak',
    shortLabel: 'Toa Masjid',
    desc: 'Teriakan bergema khas toa masjid & bedug lengkap dengan candaan selimut',
    file: 'audio/sahur_toa.m4a',
  },
  {
    id: 'bocil',
    label: 'Bocil Keliling Kampung (Ceria)',
    shortLabel: 'Bocil Keliling',
    desc: 'Dua bocil teriak heboh “Tung tung tung sahur!” dengan galon & kaleng',
    file: 'audio/sahur_bocil.m4a',
  },
  {
    id: 'sunda',
    label: 'Bapak Ronda Santai (Sunda-Jawa)',
    shortLabel: 'Bapak Ronda',
    desc: 'Teriakan ceria “Wilujeng sahur, dulur-dulur!” ditemani kolotok & kentongan',
    file: 'audio/sahur_sunda.m4a',
  },
];

export const IMSAK_TRACKS: {
  id: 'sirine' | 'bedug' | 'lembut';
  label: string;
  shortLabel: string;
  desc: string;
  file: string;
}[] = [
  {
    id: 'sirine',
    label: 'Sirine Imsak & Pengumuman Masjid',
    shortLabel: 'Sirine Imsak',
    desc: 'Sirine khas Ramadan & suara bergema toa masjid penanda waktu imsak',
    file: 'audio/imsak_sirine.m4a',
  },
  {
    id: 'bedug',
    label: 'Bedug & Kentongan Imsak',
    shortLabel: 'Bedug Imsak',
    desc: 'Tabuhan bedug, kentongan, & seruan lantang selesaikan santap sahur',
    file: 'audio/imsak_bedug.m4a',
  },
  {
    id: 'lembut',
    label: 'Pengingat Lembut & Niat Puasa',
    shortLabel: 'Imsak Lembut',
    desc: 'Nada lonceng masjid lembut dengan sapaan tenang & pengingat niat puasa',
    file: 'audio/imsak_lembut.m4a',
  },
];

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: false,
  leadMinutes: 0,
  soundEnabled: true,
  adzanMode: 'full',
  adzanTrack: 'makkah',
  imsakTrack: 'sirine',
  volume: 0.85,
  prayers: {
    imsak: true,
    subuh: true,
    dzuhur: true,
    ashar: true,
    maghrib: true,
    isya: true,
  },
  sahur: {
    enabled: false,
    time: '03:30',
    track: 'kentongan',
    volume: 0.9,
  },
};

const HIJRI_MONTHS = [
  'Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir',
  'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban',
  'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah',
];

const WEEKDAYS_ID: Record<string, string> = {
  Sunday: 'Ahad',
  Monday: 'Senin',
  Tuesday: 'Selasa',
  Wednesday: 'Rabu',
  Thursday: 'Kamis',
  Friday: 'Jumat',
  Saturday: 'Sabtu',
};

const GREGORIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function getCalendarInfo(date: Date, timeZone = 'Asia/Jakarta') {
  try {
    const weekdayEn = new Intl.DateTimeFormat('en-US', {weekday: 'long', timeZone}).format(date);
    const weekday = WEEKDAYS_ID[weekdayEn] || weekdayEn;

    const gParts = new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone,
    }).formatToParts(date);
    const gDay = Number(gParts.find((p) => p.type === 'day')?.value || date.getDate());
    const gMonth = Number(gParts.find((p) => p.type === 'month')?.value || date.getMonth() + 1);
    const gYear = Number(gParts.find((p) => p.type === 'year')?.value || date.getFullYear());
    const gregorianText = `${gDay} ${GREGORIAN_MONTHS[gMonth - 1]} ${gYear}`;

    const hParts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone,
    }).formatToParts(date);
    const hDay = Number(hParts.find((p) => p.type === 'day')?.value || 1);
    const hMonth = Number(hParts.find((p) => p.type === 'month')?.value || 1);
    const hYear = Number(hParts.find((p) => p.type === 'year')?.value || 1448);
    const hijriText = `${hDay} ${HIJRI_MONTHS[Math.max(0, Math.min(11, hMonth - 1))]} ${hYear} H`;

    const dayIndex = Math.floor((date.getTime() / 86400000)) % DAILY_TITLES.length;
    const titlePair = DAILY_TITLES[(dayIndex + DAILY_TITLES.length) % DAILY_TITLES.length];
    const quote = DAILY_QUOTES[(dayIndex + DAILY_QUOTES.length) % DAILY_QUOTES.length];

    const tzLabel =
      timeZone.includes('Makassar') || timeZone.includes('Ujung_Pandang')
        ? 'WITA'
        : timeZone.includes('Jayapura')
          ? 'WIT'
          : timeZone === 'Asia/Jakarta' || timeZone === 'Asia/Pontianak'
            ? 'WIB'
            : timeZone.split('/').pop()?.replace(/_/g, ' ') || 'Lokal';

    return {
      weekday,
      gregorianText,
      hijriText,
      titleTop: titlePair[0],
      titleBottom: titlePair[1],
      quote,
      isRamadan: hMonth === 9,
      ramadanDay: hMonth === 9 ? hDay : null,
      tzLabel,
      isoDate: `${gYear}-${String(gMonth).padStart(2, '0')}-${String(gDay).padStart(2, '0')}`,
    };
  } catch {
    return {
      weekday: 'Hari ini',
      gregorianText: date.toLocaleDateString('id-ID'),
      hijriText: 'Kalender Hijriah',
      titleTop: DAILY_TITLES[0][0],
      titleBottom: DAILY_TITLES[0][1],
      quote: DAILY_QUOTES[0],
      isRamadan: false,
      ramadanDay: null,
      tzLabel: 'Lokal',
      isoDate: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
    };
  }
}

export function getLocalISODate(date: Date, timeZone?: string): string {
  try {
    const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: tz,
    }).formatToParts(date);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // ignore
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
