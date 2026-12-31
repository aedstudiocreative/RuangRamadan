import {BookOpen, FileText, ShieldCheck} from 'lucide-react';
import {InfoPageType} from './AppMenuDrawer';

interface InfoPageDialogProps {
  page: InfoPageType | null;
  onClose: () => void;
}

const PAGE_CONTENT: Record<
  InfoPageType,
  {
    eyebrow: string;
    title: string;
    Icon: typeof BookOpen;
    sections: Array<{heading: string; body: string}>;
  }
> = {
  guide: {
    eyebrow: 'Panduan Pengguna',
    title: 'Cara Penggunaan',
    Icon: BookOpen,
    sections: [
      {
        heading: '1. Mengatur Lokasi & Jadwal Sholat',
        body: 'Buka tab Jadwal lalu tekan Deteksi GPS Akurat atau cari salah satu dari 517 kabupaten/kota Indonesia. Jadwal imsakiyah dan waktu sholat otomatis tersimpan agar tetap bisa dilihat saat offline.',
      },
      {
        heading: '2. Adzan Multi-Muadzin & Jadwal Khusus Sahur',
        body: 'Buka menu tiga garis di pojok kanan atas lalu pilih Pengaturan Notifikasi. Pada tab Adzan & Sholat, pilih mode Suara Adzan Penuh (Makkah, Madinah, Alafasy, atau Subuh) atau Nada Lembut, serta pilih 1 dari 3 suara khusus waktu Imsak (Sirine Imsak Masjid, Bedug & Kentongan, atau Pengingat Lembut). Pada tab Jadwal Sahur, atur jam bangun sahur secara manual dan pilih 1 dari 5 suara teriakan bangun sahur khas tradisional Indonesia (Ronda Kentongan, Emak-Emak Panci, Toa Masjid, Bocil Keliling, atau Bapak Ronda). Semua audio memakai format ringkas .m4a yang hemat ruang: otomatis di-cache saat pertama diputar di web/PWA, dan tertanam offline di APK Android hingga Anda menekan Hentikan atau menggeser notifikasi.',
      },
      {
        heading: '3. Al-Qur’an, Hadits Sahih, Kitab Kuning & Do’a',
        body: 'Gunakan tab Qur’an untuk berpindah antara 114 Surah Al-Qur’an, 36.313+ Hadits Sahih & Pilihan (396 judul bab Indonesia), dan 8.589 Kitab Kuning lengkap terjemahan Bahasa Indonesia sesuai KBBI, catatan kaki terstruktur, serta 667 kitab Ilmu Hikmah (5 sub-kategori). Tab Do’a memuat ratusan doa, dzikir, shalawat, 99 Asmaul Husna, dan penghitung tasbih.',
      },
      {
        heading: '4. Murotal 30 Juz & Ruqyah Latar Belakang',
        body: 'Buka tab Murotal lalu pilih Murotal 30 Juz atau Ruqyah Syar’iyyah (224 ayat shahih dalam 5 kategori). Pilih qari favorit dari 8 qari dunia dan aktifkan putar otomatis atau ulangi ayat. Audio tetap berputar saat berpindah tab maupun ketika layar terkunci, dilengkapi bilah mini di aplikasi dan pemutar mini di panel notifikasi (Sebelumnya, Jeda/Putar, Berikutnya, dan tombol Hentikan di bawahnya).',
      },
      {
        heading: '5. Refresh, Kiblat, Widget & Auto Cek Update',
        body: 'Tarik halaman dari atas ke bawah (Pull-to-Refresh) kapan saja untuk memuat ulang data dan memeriksa pembaruan. Aplikasi otomatis mengecek hasil build terakhir di GitHub (atau lewat Menu → Cek Update) dan menyediakan tautan unduhan APK terbaru tanpa login. Gunakan tombol Kiblat untuk arah serta jarak menuju Ka’bah, tab Widget untuk mode mengambang/PWA, dan ikon Bulan/Matahari untuk tema Siang/Malam. Pembaruan APK bersertifikat sama dapat dipasang langsung menimpa versi lama tanpa menghapus data tersimpan.',
      },
    ],
  },
  terms: {
    eyebrow: 'Ketentuan Layanan',
    title: 'Syarat & Ketentuan',
    Icon: FileText,
    sections: [
      {
        heading: '1. Tujuan Penggunaan',
        body: 'Ruang Ramadan disediakan secara gratis sebagai pendamping ibadah harian dan Ramadan bagi umat Islam. Aplikasi dapat digunakan secara pribadi dan non-komersial.',
      },
      {
        heading: '2. Sumber & Akurasi Jadwal Sholat',
        body: 'Jadwal sholat dan imsakiyah bersumber dari layanan publik Bimas Islam Kemenag RI (MyQuran v3/v2, EQuran.id v2) dengan cadangan Aladhan API. Tetap sesuaikan dengan jadwal resmi masjid atau Kemenag setempat apabila terdapat perbedaan menit.',
      },
      {
        heading: '3. Konten Keagamaan, Terjemahan & Audio Streaming',
        body: 'Teks Al-Qur’an, hadits, kitab klasik, terjemahan, doa, dan rekaman audio murotal/Ruqyah Syar’iyyah dialirkan dari penyedia terpercaya (EQuran.id, fawazahmed0/hadith-api, Al-Maktaba al-Shamela v4, Al Quran Cloud CDN, dan Adhan CDN). Terjemahan otomatis Kitab Kuning menggunakan fallback clients5.google.com, translate.googleapis.com, dan MyMemory yang dirapikan sesuai ejaan KBBI VI & EYD V. Streaming audio dan terjemahan kitab memerlukan koneksi internet aktif.',
      },
      {
        heading: '4. Ketersediaan & Pembaruan',
        body: 'Pengembang berupaya menjaga layanan tetap stabil, namun tidak menjamin ketersediaan tanpa gangguan dari API pihak ketiga. Pembaruan APK dirancang untuk dapat dipasang menimpa versi sebelumnya tanpa menghilangkan data lokal selama memakai sertifikat penandatanganan resmi yang sama.',
      },
      {
        heading: '5. Hak Cipta',
        body: 'Desain antarmuka, kode aplikasi, serta identitas visual Ruang Ramadan dikelola oleh Aed Studio Creative. Seluruh teks ayat suci Al-Qur’an dan doa merupakan khazanah Islam milik umat.',
      },
    ],
  },
  privacy: {
    eyebrow: 'Privasi Data',
    title: 'Kebijakan & Privasi',
    Icon: ShieldCheck,
    sections: [
      {
        heading: '1. Tanpa Akun & Tanpa Pelacakan',
        body: 'Ruang Ramadan tidak mewajibkan pendaftaran akun, tidak menampilkan iklan, dan tidak menjual atau membagikan data pribadi pengguna kepada pihak ketiga.',
      },
      {
        heading: '2. Penggunaan Lokasi',
        body: 'Akses GPS/lokasi hanya digunakan secara lokal untuk menghitung koordinat jadwal sholat, imsakiyah, dan arah Kompas Kiblat. Koordinat tersimpan hanya di perangkat Anda dan dapat diubah kapan saja secara manual.',
      },
      {
        heading: '3. Penyimpanan Lokal Perangkat',
        body: 'Preferensi tema Siang/Malam, daftar kota pilihan, checklist ibadah, catatan menu sahur/berbuka, pengaturan adzan & muadzin, cache terjemahan kitab, serta penanda terakhir baca Al-Qur’an disimpan secara lokal di penyimpanan perangkat (localStorage).',
      },
      {
        heading: '4. Izin Aplikasi Android',
        body: 'Pada APK Android, izin Notifikasi, Alarm Tepat Waktu, Lokasi, dan Foreground Service Media Playback hanya dipakai untuk menjalankan jadwal sholat, Kompas Kiblat, pemutaran suara adzan penuh tepat waktu, serta pemutaran Murotal & Ruqyah di latar belakang lengkap dengan kontrol di panel notifikasi.',
      },
      {
        heading: '5. Koneksi Pihak Ketiga & Kontak',
        body: 'Saat online, aplikasi menghubungi server publik Kemenag/MyQuran, EQuran.id, Aladhan, Al Quran Cloud, jsDelivr (hadits), Hugging Face (kitab klasik), serta penyedia terjemahan (clients5.google.com, translate.googleapis.com, dan MyMemory) untuk menampilkan teks Arab & terjemahan Bahasa Indonesia. Pertanyaan privasi dapat dikirim ke aedstudiocreative@gmail.com.',
      },
    ],
  },
};

export function InfoPageDialog({page, onClose}: InfoPageDialogProps) {
  if (!page) return null;

  const content = PAGE_CONTENT[page];
  const {Icon} = content;
  const year = new Date().getFullYear();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-page-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] shadow-2xl relative max-h-[90vh] overflow-hidden flex flex-col">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.07]"
          style={{
            backgroundImage: `url("${import.meta.env.BASE_URL}assets/islamic-pattern.svg")`,
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-0 right-0 w-56 h-56 pointer-events-none opacity-25"
          style={{
            background: 'radial-gradient(circle at top right, var(--active-bg) 0%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 overflow-y-auto space-y-5">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] grid place-items-center shrink-0">
              <Icon className="w-5 h-5" strokeWidth={1.9} />
            </span>
            <div>
              <p className="text-[12px] font-semibold text-[var(--mint)]">{content.eyebrow}</p>
              <h2
                id="info-page-title"
                className="font-display text-[26px] font-bold leading-tight text-[var(--text)] mt-0.5"
              >
                {content.title}
              </h2>
            </div>
          </div>

          <div className="space-y-3">
            {content.sections.map((section) => (
              <div
                key={section.heading}
                className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-1"
              >
                <h3 className="text-[13.5px] font-bold text-[var(--text)]">{section.heading}</h3>
                <p className="text-[13px] font-semibold text-[var(--muted)] leading-relaxed">
                  {section.body}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-bold text-[14px] hover:opacity-90 transition-opacity"
          >
            Mengerti
          </button>

          <p className="pt-2 border-t border-[var(--line)] text-center text-[11px] font-semibold text-[var(--muted)]">
            Ruang Ramadan v2.0.0 · @ {year} | Aed Studio Creative
          </p>
        </div>
      </div>
    </div>
  );
}
