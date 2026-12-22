import {QuranIndexData} from '../types/ramadan';

export type RuqyahCategoryId = 'semua' | 'utama' | 'sihir' | 'syifa' | 'tenang' | 'gangguan';

export interface RuqyahReciter {
  id: string;
  name: string;
  shortName: string;
  bitrate: 128 | 192 | 64;
  origin: string;
}

export interface RuqyahPassage {
  id: string;
  category: Exclude<RuqyahCategoryId, 'semua'>;
  title: string;
  surahNumber: number;
  surahName: string;
  startAyah: number;
  endAyah: number;
  benefit: string;
}

export interface RuqyahTrack {
  id: string;
  passageId: string;
  category: Exclude<RuqyahCategoryId, 'semua'>;
  passageTitle: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  globalAyah: number;
  benefit: string;
}

/**
 * 8 Qari resmi dengan ketersediaan HTTP 200 terverifikasi di cdn.islamic.network (Al Quran Cloud).
 */
export const RUQYAH_RECITERS: RuqyahReciter[] = [
  {id: 'ar.alafasy', name: 'Syaikh Mishary Rashid Alafasy', shortName: 'Alafasy', bitrate: 128, origin: 'Kuwait'},
  {id: 'ar.abdurrahmaansudais', name: 'Syaikh Abdurrahman As-Sudais', shortName: 'As-Sudais', bitrate: 192, origin: 'Makkah'},
  {id: 'ar.mahermuaiqly', name: 'Syaikh Maher Al-Muaiqly', shortName: 'Al-Muaiqly', bitrate: 128, origin: 'Makkah'},
  {id: 'ar.husary', name: 'Syaikh Mahmoud Khalil Al-Husary', shortName: 'Al-Husary', bitrate: 128, origin: 'Mesir'},
  {id: 'ar.minshawi', name: 'Syaikh Muhammad Siddiq Al-Minshawi', shortName: 'Al-Minshawi', bitrate: 128, origin: 'Mesir'},
  {id: 'ar.abdulbasitmurattal', name: 'Syaikh Abdul Basit Abdus Samad', shortName: 'Abdul Basit', bitrate: 192, origin: 'Mesir'},
  {id: 'ar.hudhaify', name: 'Syaikh Ali Al-Hudhaify', shortName: 'Al-Hudhaify', bitrate: 128, origin: 'Madinah'},
  {id: 'ar.shaatree', name: 'Syaikh Abu Bakr Ash-Shatri', shortName: 'Ash-Shatri', bitrate: 128, origin: 'Arab Saudi'},
];

export const RUQYAH_CATEGORIES: {id: RuqyahCategoryId; label: string; description: string}[] = [
  {id: 'semua', label: 'Semua', description: 'Seluruh bacaan Ruqyah Syar’iyyah pilihan'},
  {id: 'utama', label: 'Perlindungan Utama', description: 'Al-Fatihah, Ayat Kursi, Penutup Al-Baqarah & Al-Mu’awwidzat'},
  {id: 'sihir', label: 'Penolak Sihir', description: 'Ayat-ayat pembatal sihir & tipu daya'},
  {id: 'syifa', label: 'Ayat Syifa’', description: 'Ayat penyembuhan & kesehatan lahir batin'},
  {id: 'tenang', label: 'Ketenangan Hati', description: 'Ayat sakinah, lapang dada & penenang jiwa'},
  {id: 'gangguan', label: 'Gangguan & ‘Ain', description: 'Benteng dari hasad, ‘ain & gangguan jin'},
];

/**
 * Rangkaian ayat Ruqyah Syar'iyyah yang shahih & lazim dirujuk oleh para ulama
 * (Ash-Sharimul Battar, Wiqayatul Insan, dan kumpulan Ruqyah Syar'iyyah Ahlus Sunnah).
 * Total: 224 ayat unik × 8 qari = 1.792 audio murotal ayat Ruqyah Syar'iyyah.
 */
export const RUQYAH_PASSAGES: RuqyahPassage[] = [
  // 1. Perlindungan Utama (35 ayat)
  {id: 'fatihah', category: 'utama', title: 'QS. Al-Fatihah (1–7)', surahNumber: 1, surahName: 'Al-Fatihah', startAyah: 1, endAyah: 7, benefit: 'Ummul Kitab & induk ayat Ruqyah Syar’iyyah.'},
  {id: 'baqarah-awal', category: 'utama', title: 'QS. Al-Baqarah (1–5)', surahNumber: 2, surahName: 'Al-Baqarah', startAyah: 1, endAyah: 5, benefit: 'Pembuka petunjuk dan peneguh keimanan.'},
  {id: 'baqarah-163', category: 'utama', title: 'QS. Al-Baqarah (163–164)', surahNumber: 2, surahName: 'Al-Baqarah', startAyah: 163, endAyah: 164, benefit: 'Penegasan tauhid & kekuasaan Allah SWT.'},
  {id: 'ayat-kursi', category: 'utama', title: 'Ayat Kursi — Al-Baqarah (255–257)', surahNumber: 2, surahName: 'Al-Baqarah', startAyah: 255, endAyah: 257, benefit: 'Ayat paling agung sebagai benteng perlindungan dari setan.'},
  {id: 'baqarah-akhir', category: 'utama', title: 'Penutup Al-Baqarah (284–286)', surahNumber: 2, surahName: 'Al-Baqarah', startAyah: 284, endAyah: 286, benefit: 'Kecukupan perlindungan & keringanan beban jiwa.'},
  {id: 'ikhlas', category: 'utama', title: 'QS. Al-Ikhlas (1–4)', surahNumber: 112, surahName: 'Al-Ikhlas', startAyah: 1, endAyah: 4, benefit: 'Pemurnian tauhid, bagian dari Al-Mu’awwidzat.'},
  {id: 'falaq', category: 'utama', title: 'QS. Al-Falaq (1–5)', surahNumber: 113, surahName: 'Al-Falaq', startAyah: 1, endAyah: 5, benefit: 'Berlindung dari kejahatan sihir, malam & hasad.'},
  {id: 'nas', category: 'utama', title: 'QS. An-Nas (1–6)', surahNumber: 114, surahName: 'An-Nas', startAyah: 1, endAyah: 6, benefit: 'Berlindung dari bisikan setan dari jin & manusia.'},

  // 2. Penolak Sihir (39 ayat)
  {id: 'baqarah-102', category: 'sihir', title: 'QS. Al-Baqarah (102)', surahNumber: 2, surahName: 'Al-Baqarah', startAyah: 102, endAyah: 102, benefit: 'Ayat utama yang menerangkan batilnya sihir.'},
  {id: 'araf-54', category: 'sihir', title: 'QS. Al-A’raf (54–56)', surahNumber: 7, surahName: 'Al-A’raf', startAyah: 54, endAyah: 56, benefit: 'Permohonan rahmat & perlindungan kepada Pencipta semesta.'},
  {id: 'araf-117', category: 'sihir', title: 'QS. Al-A’raf (117–122)', surahNumber: 7, surahName: 'Al-A’raf', startAyah: 117, endAyah: 122, benefit: 'Ayat pembatal sihir kisah Nabi Musa AS.'},
  {id: 'yunus-79', category: 'sihir', title: 'QS. Yunus (79–82)', surahNumber: 10, surahName: 'Yunus', startAyah: 79, endAyah: 82, benefit: 'Penegasan bahwa Allah membatalkan segala perbuatan sihir.'},
  {id: 'thaha-65', category: 'sihir', title: 'QS. Thaha (65–70)', surahNumber: 20, surahName: 'Thaha', startAyah: 65, endAyah: 70, benefit: 'Kemenangan kebenaran atas tipu daya penyihir.'},
  {id: 'anbiya-70', category: 'sihir', title: 'QS. Al-Anbiya’ (70)', surahNumber: 21, surahName: 'Al-Anbiya’', startAyah: 70, endAyah: 70, benefit: 'Kegagalan tipu daya musuh & makar jahat.'},
  {id: 'furqan-23', category: 'sihir', title: 'QS. Al-Furqan (23)', surahNumber: 25, surahName: 'Al-Furqan', startAyah: 23, endAyah: 23, benefit: 'Amal jahat & sihir dibinasakan seperti debu beterbangan.'},
  {id: 'syuara-43', category: 'sihir', title: 'QS. Asy-Syu’ara’ (43–48)', surahNumber: 26, surahName: 'Asy-Syu’ara’', startAyah: 43, endAyah: 48, benefit: 'Runtuhnya tipu daya penyihir di hadapan kekuasaan Allah.'},
  {id: 'kafirun', category: 'sihir', title: 'QS. Al-Kafirun (1–6)', surahNumber: 109, surahName: 'Al-Kafirun', startAyah: 1, endAyah: 6, benefit: 'Pembebasan diri dari syirik & praktik tercela.'},
  {id: 'masad', category: 'sihir', title: 'QS. Al-Masad (1–5)', surahNumber: 111, surahName: 'Al-Masad', startAyah: 1, endAyah: 5, benefit: 'Pemutus buhul kejahatan & kebinasaan pelaku zalim.'},

  // 3. Ayat Syifa' (10 ayat)
  {id: 'taubah-14', category: 'syifa', title: 'QS. At-Taubah (14)', surahNumber: 9, surahName: 'At-Taubah', startAyah: 14, endAyah: 14, benefit: 'Ayat Syifa’ pertama: melegakan & menyembuhkan hati.'},
  {id: 'yunus-57', category: 'syifa', title: 'QS. Yunus (57)', surahNumber: 10, surahName: 'Yunus', startAyah: 57, endAyah: 57, benefit: 'Ayat Syifa’ kedua: Al-Qur’an sebagai penyembuh penyakit dada.'},
  {id: 'nahl-69', category: 'syifa', title: 'QS. An-Nahl (69)', surahNumber: 16, surahName: 'An-Nahl', startAyah: 69, endAyah: 69, benefit: 'Ayat Syifa’ ketiga: keberkahan kesembuhan bagi manusia.'},
  {id: 'isra-82', category: 'syifa', title: 'QS. Al-Isra’ (82)', surahNumber: 17, surahName: 'Al-Isra’', startAyah: 82, endAyah: 82, benefit: 'Ayat Syifa’ keempat: Al-Qur’an penawar & rahmat.'},
  {id: 'syuara-80', category: 'syifa', title: 'QS. Asy-Syu’ara’ (80)', surahNumber: 26, surahName: 'Asy-Syu’ara’', startAyah: 80, endAyah: 80, benefit: 'Ayat Syifa’ kelima: Allah yang menyembuhkan hamba sakit.'},
  {id: 'fussilat-44', category: 'syifa', title: 'QS. Fussilat (44)', surahNumber: 41, surahName: 'Fussilat', startAyah: 44, endAyah: 44, benefit: 'Ayat Syifa’ keenam: petunjuk dan penyembuh bagi mukmin.'},
  {id: 'anbiya-83', category: 'syifa', title: 'QS. Al-Anbiya’ (83–84)', surahNumber: 21, surahName: 'Al-Anbiya’', startAyah: 83, endAyah: 84, benefit: 'Doa Nabi Ayyub AS memohon kesembuhan & rahmat.'},
  {id: 'anbiya-87', category: 'syifa', title: 'QS. Al-Anbiya’ (87–88)', surahNumber: 21, surahName: 'Al-Anbiya’', startAyah: 87, endAyah: 88, benefit: 'Doa Nabi Yunus AS saat dalam kesulitan berat.'},

  // 4. Ketenangan & Hati (20 ayat)
  {id: 'baqarah-248', category: 'tenang', title: 'QS. Al-Baqarah (248)', surahNumber: 2, surahName: 'Al-Baqarah', startAyah: 248, endAyah: 248, benefit: 'Ayat Sakinah: menghadirkan ketenangan dari Tuhan.'},
  {id: 'taubah-26', category: 'tenang', title: 'QS. At-Taubah (26)', surahNumber: 9, surahName: 'At-Taubah', startAyah: 26, endAyah: 26, benefit: 'Turunnya sakinah & ketenteraman di kala cemas.'},
  {id: 'taubah-40', category: 'tenang', title: 'QS. At-Taubah (40)', surahNumber: 9, surahName: 'At-Taubah', startAyah: 40, endAyah: 40, benefit: 'Penguat hati: jangan bersedih, sesungguhnya Allah bersama kita.'},
  {id: 'rad-28', category: 'tenang', title: 'QS. Ar-Ra’d (28)', surahNumber: 13, surahName: 'Ar-Ra’d', startAyah: 28, endAyah: 28, benefit: 'Hati menjadi tenteram dengan mengingat Allah.'},
  {id: 'fath-1', category: 'tenang', title: 'QS. Al-Fath (1–4)', surahNumber: 48, surahName: 'Al-Fath', startAyah: 1, endAyah: 4, benefit: 'Kemenangan yang nyata & turunnya ketenangan iman.'},
  {id: 'fath-18', category: 'tenang', title: 'QS. Al-Fath (18)', surahNumber: 48, surahName: 'Al-Fath', startAyah: 18, endAyah: 18, benefit: 'Ketenangan yang diturunkan ke dalam hati orang beriman.'},
  {id: 'fath-26', category: 'tenang', title: 'QS. Al-Fath (26)', surahNumber: 48, surahName: 'Al-Fath', startAyah: 26, endAyah: 26, benefit: 'Penetapan kalimah takwa dan keteduhan jiwa.'},
  {id: 'insyirah', category: 'tenang', title: 'QS. Al-Insyirah (1–8)', surahNumber: 94, surahName: 'Al-Insyirah', startAyah: 1, endAyah: 8, benefit: 'Pelepas sesak dada & pengingat kemudahan bersama kesulitan.'},
  {id: 'thalaq-2', category: 'tenang', title: 'QS. Ath-Thalaq (2–3)', surahNumber: 65, surahName: 'Ath-Thalaq', startAyah: 2, endAyah: 3, benefit: 'Jalan keluar dari kesulitan & tawakal penuh kepada Allah.'},

  // 5. Gangguan & 'Ain (120 ayat)
  {id: 'imran-173', category: 'gangguan', title: 'QS. Ali ‘Imran (173–174)', surahNumber: 3, surahName: 'Ali ‘Imran', startAyah: 173, endAyah: 174, benefit: 'Hasbunallahu wa ni’mal wakil: cukup Allah penolong kita.'},
  {id: 'nisa-54', category: 'gangguan', title: 'QS. An-Nisa’ (54)', surahNumber: 4, surahName: 'An-Nisa’', startAyah: 54, endAyah: 54, benefit: 'Ayat penawar terhadap penyakit dengki (hasad) & ‘ain.'},
  {id: 'anfal-17', category: 'gangguan', title: 'QS. Al-Anfal (17)', surahNumber: 8, surahName: 'Al-Anfal', startAyah: 17, endAyah: 17, benefit: 'Menyadarkan seluruh kekuatan & pertolongan milik Allah.'},
  {id: 'taubah-128', category: 'gangguan', title: 'QS. At-Taubah (128–129)', surahNumber: 9, surahName: 'At-Taubah', startAyah: 128, endAyah: 129, benefit: 'Benteng tawakal: Hasbiyallahu la ilaha illa Huwa.'},
  {id: 'yusuf-64', category: 'gangguan', title: 'QS. Yusuf (64)', surahNumber: 12, surahName: 'Yusuf', startAyah: 64, endAyah: 64, benefit: 'Allah adalah sebaik-baik Penjaga dan Maha Penyayang.'},
  {id: 'hijr-16', category: 'gangguan', title: 'QS. Al-Hijr (16–18)', surahNumber: 15, surahName: 'Al-Hijr', startAyah: 16, endAyah: 18, benefit: 'Penjagaan langit dari setiap setan yang terkutuk.'},
  {id: 'nahl-98', category: 'gangguan', title: 'QS. An-Nahl (98–100)', surahNumber: 16, surahName: 'An-Nahl', startAyah: 98, endAyah: 100, benefit: 'Ta’awwudz & tidak adanya kuasa setan atas orang bertawakal.'},
  {id: 'isra-45', category: 'gangguan', title: 'QS. Al-Isra’ (45–46)', surahNumber: 17, surahName: 'Al-Isra’', startAyah: 45, endAyah: 46, benefit: 'Dinding pelindung saat membaca Al-Qur’an.'},
  {id: 'isra-81', category: 'gangguan', title: 'QS. Al-Isra’ (81)', surahNumber: 17, surahName: 'Al-Isra’', startAyah: 81, endAyah: 81, benefit: 'Kebenaran datang dan kebatilan pasti lenyap.'},
  {id: 'kahfi-39', category: 'gangguan', title: 'QS. Al-Kahfi (39)', surahNumber: 18, surahName: 'Al-Kahfi', startAyah: 39, endAyah: 39, benefit: 'Doa ‘Masya Allah la quwwata illa billah’ penolak ‘ain.'},
  {id: 'muminun-97', category: 'gangguan', title: 'QS. Al-Mu’minun (97–98)', surahNumber: 23, surahName: 'Al-Mu’minun', startAyah: 97, endAyah: 98, benefit: 'Doa berlindung dari bisikan & kehadiran setan.'},
  {id: 'muminun-115', category: 'gangguan', title: 'QS. Al-Mu’minun (115–118)', surahNumber: 23, surahName: 'Al-Mu’minun', startAyah: 115, endAyah: 118, benefit: 'Penutup Al-Mu’minun, ayat masyhur dalam ruqyah.'},
  {id: 'yasin-1', category: 'gangguan', title: 'QS. Yasin (1–9)', surahNumber: 36, surahName: 'Yasin', startAyah: 1, endAyah: 9, benefit: 'Penghalang & perlindungan dari niat buruk.'},
  {id: 'shaffat-1', category: 'gangguan', title: 'QS. Ash-Shaffat (1–10)', surahNumber: 37, surahName: 'Ash-Shaffat', startAyah: 1, endAyah: 10, benefit: 'Ayat penjagaan dari setiap setan yang durhaka.'},
  {id: 'ghafir-44', category: 'gangguan', title: 'QS. Ghafir (44)', surahNumber: 40, surahName: 'Ghafir', startAyah: 44, endAyah: 44, benefit: 'Menyerahkan seluruh urusan hanya kepada Allah.'},
  {id: 'zukhruf-36', category: 'gangguan', title: 'QS. Az-Zukhruf (36–39)', surahNumber: 43, surahName: 'Az-Zukhruf', startAyah: 36, endAyah: 39, benefit: 'Pengingat bahaya lalai dari dzikir & gangguan qarin.'},
  {id: 'dukhan-43', category: 'gangguan', title: 'QS. Ad-Dukhan (43–50)', surahNumber: 44, surahName: 'Ad-Dukhan', startAyah: 43, endAyah: 50, benefit: 'Ayat peringatan keras dalam bacaan Ruqyah Syar’iyyah.'},
  {id: 'ahqaf-29', category: 'gangguan', title: 'QS. Al-Ahqaf (29–32)', surahNumber: 46, surahName: 'Al-Ahqaf', startAyah: 29, endAyah: 32, benefit: 'Kisah sekelompok jin yang tunduk mendengar Al-Qur’an.'},
  {id: 'qaf-19', category: 'gangguan', title: 'QS. Qaf (19–22)', surahNumber: 50, surahName: 'Qaf', startAyah: 19, endAyah: 22, benefit: 'Membuka tabir kesadaran & melemahkan gangguan batin.'},
  {id: 'rahman-33', category: 'gangguan', title: 'QS. Ar-Rahman (33–36)', surahNumber: 55, surahName: 'Ar-Rahman', startAyah: 33, endAyah: 36, benefit: 'Penegas keterbatasan jin dan manusia di hadapan Allah.'},
  {id: 'hasyr-21', category: 'gangguan', title: 'QS. Al-Hasyr (21–24)', surahNumber: 59, surahName: 'Al-Hasyr', startAyah: 21, endAyah: 24, benefit: 'Asmaul Husna & dahsyatnya pengaruh Al-Qur’an.'},
  {id: 'mulk-1', category: 'gangguan', title: 'QS. Al-Mulk (1–4)', surahNumber: 67, surahName: 'Al-Mulk', startAyah: 1, endAyah: 4, benefit: 'Menolak pandangan buruk & mengagungkan ciptaan Allah.'},
  {id: 'qalam-51', category: 'gangguan', title: 'QS. Al-Qalam (51–52)', surahNumber: 68, surahName: 'Al-Qalam', startAyah: 51, endAyah: 52, benefit: 'Ayat utama pelindung dari pandangan mata jahat (‘ain).'},
  {id: 'jinn-1', category: 'gangguan', title: 'QS. Al-Jinn (1–9)', surahNumber: 72, surahName: 'Al-Jinn', startAyah: 1, endAyah: 9, benefit: 'Persaksian jin atas keagungan Al-Qur’an & penjagaan langit.'},
  {id: 'thariq', category: 'gangguan', title: 'QS. Ath-Thariq (1–17)', surahNumber: 86, surahName: 'Ath-Thariq', startAyah: 1, endAyah: 17, benefit: 'Setiap jiwa memiliki penjaga dari Allah SWT.'},
  {id: 'zalzalah', category: 'gangguan', title: 'QS. Az-Zalzalah (1–8)', surahNumber: 99, surahName: 'Az-Zalzalah', startAyah: 1, endAyah: 8, benefit: 'Ayat penggetar & pengingat balasan setiap amal.'},
  {id: 'fil', category: 'gangguan', title: 'QS. Al-Fil (1–5)', surahNumber: 105, surahName: 'Al-Fil', startAyah: 1, endAyah: 5, benefit: 'Allah menggagalkan segala tipu daya kekuatan zalim.'},
  {id: 'quraisy', category: 'gangguan', title: 'QS. Quraisy (1–4)', surahNumber: 106, surahName: 'Quraisy', startAyah: 1, endAyah: 4, benefit: 'Permohonan rasa aman dari segala ketakutan.'},
];

export function buildAyahAudioUrl(reciter: RuqyahReciter, globalAyah: number): string {
  return `https://cdn.islamic.network/quran/audio/${reciter.bitrate}/${reciter.id}/${globalAyah}.mp3`;
}

export function expandRuqyahTracks(index: QuranIndexData | null): RuqyahTrack[] {
  if (!index) return [];
  const tracks: RuqyahTrack[] = [];
  for (const passage of RUQYAH_PASSAGES) {
    const surah = index.surahs.find((s) => s.number === passage.surahNumber);
    if (!surah) continue;
    for (let ayah = passage.startAyah; ayah <= passage.endAyah; ayah++) {
      if (ayah < 1 || ayah > surah.count) continue;
      const globalAyah = surah.start + ayah - 1;
      tracks.push({
        id: `${passage.id}-${ayah}`,
        passageId: passage.id,
        category: passage.category,
        passageTitle: passage.title,
        surahNumber: passage.surahNumber,
        surahName: passage.surahName,
        ayahNumber: ayah,
        globalAyah,
        benefit: passage.benefit,
      });
    }
  }
  return tracks;
}

export function countRuqyahAyahs(): number {
  return RUQYAH_PASSAGES.reduce((sum, p) => sum + (p.endAyah - p.startAyah + 1), 0);
}
