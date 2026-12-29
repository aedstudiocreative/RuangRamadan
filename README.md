# Ruang Ramadan v2.0.0

Aplikasi pendamping ibadah harian dan Ramadan berbasis web (**PWA**) serta **Android APK (Capacitor 9)** dengan nuansa kaca bening bersih tanpa blur, tipografi kaligrafi Ramadan yang tegas dan terbaca jelas, tema **Siang/Malam**, jadwal sholat & imsakiyah resmi Kemenag RI, **adzan offline 4 muadzin** tahan tombol volume, **pemutar latar belakang Murotal 30 Juz & Ruqyah Syar’iyyah dengan pemutar mini di panel notifikasi**, **Al-Qur’an 114 surah, 36.313+ Hadits Sahih, 8.589 Kitab Kuning + terjemahan Indonesia KBBI & 667 Kitab Ilmu Hikmah**, ribuan doa/dzikir/shalawat terverifikasi, Pull-to-Refresh, menu 3 garis terpadu, Kompas Kiblat, dan widget hitung mundur real-time.

## Fitur Utama

- **Jadwal Sholat & Imsakiyah Akurat**
  - Lokasi awal **Malangbong, Kab. Garut**, mendukung deteksi **GPS akurat** maupun pilihan manual **517 kabupaten/kota** di Indonesia.
  - Sumber data berlapis resmi **Bimas Islam Kemenag RI**: `MyQuran v3 → EQuran.id v2 → MyQuran v2`, dengan cadangan `Aladhan API` (metode Kemenag RI + ihtiyat `+2` menit) dan cache offline.
  - Tabel jadwal Imsakiyah bulanan lengkap dengan sorotan hari ini.
- **Hitung Mundur Real-Time & Kutipan Otomatis**
  - Widget hitung mundur melingkar (ring progress) untuk waktu berbuka (Maghrib) atau Imsak/Sahur beserta jam digital sesuai zona waktu (`WIB` / `WITA` / `WIT`).
  - **1.110 Mutiara Islami** dan **501 Ayat Pilihan Al-Qur’an** (terjemahan Kemenag RI) yang berganti otomatis setiap 10 detik secara tenang tanpa label keterangan yang mengganggu.
- **Notifikasi Pengingat & Adzan Offline Multi-Muadzin**
  - Pilihan mode **Suara Adzan Penuh** dengan 4 rekaman berbeda (**Masjidil Haram / Makkah**, **Masjid Nabawi / Madinah**, **Mishary Rashid Alafasy**, dan bacaan khusus **Subuh**) atau **Nada Lembut**, lengkap dengan tombol uji putar instan.
  - Pengingat tepat waktu atau `5 / 10 / 15` menit sebelumnya, lengkap dengan bilah kendali mengambang bertombol **Hentikan** di aplikasi dan Service Worker.
  - Pada **APK Android**, ke-4 rekaman adzan tertanam **offline** di `res/raw/` (`adzan_makkah.mp3`, `adzan_madinah.mp3`, `adzan_mishary.mp3`, `adzan_subuh.mp3`), disinkronkan langsung ke `SharedPreferences`, dan diputar melalui **`AdzanPlaybackService`** (`MediaPlayer` jalur `USAGE_ALARM`, channel hening prioritas tinggi `ruang_ramadan_adzan_v2` & `ruang_ramadan_adzan_subuh_v2`). Suara adzan selalu sesuai muadzin pilihan, **tidak berhenti** saat tombol volume ditekan atau bilah notifikasi diusap, dan hanya berhenti ketika pengguna menekan **Hentikan** atau **menggeser notifikasi ke kiri/kanan**.
- **Do’a & Hikmah, Dzikir, Shalawat & Asmaul Husna**
  - Seluruh katalog tersusun rapi dalam satu baris tab yang mudah dinavigasi, lengkap dengan pencarian, teks Arab, transliterasi latin tebal, terjemahan Indonesia, penghitung tasbih, sitasi sumber, dan tombol salin:
    - **384 Doa & Hikmah** terverifikasi (Al-Qur’an/Para Nabi, Hisnul Muslim, & 99 munajat Asmaul Husna)
    - **204 Dzikir & Hikmah** terverifikasi
    - **37 Shalawat Nabi ﷺ** terverifikasi
    - **219 Doa Harian**
    - **99 Asmaul Husna**
    - **227 Doa EQuran.id**
- **Al-Qur’an 114 Surah, Hadits Sahih, Kitab Kuning & Ilmu Hikmah**
  - **3 tab Pustaka Islam terpadu** di menu **Qur’an** dengan susunan kategori rapi setara menu **Do’a**:
    - **Al-Qur’an (114 Surah)** dengan font Arab (`Amiri`), latin tegas, terjemahan Indonesia, pengaturan ukuran huruf, audio per surah, dan penanda terakhir dibaca.
    - **Hadits Sahih (36.313+ Hadits)** dari 7 kitab mu’tabar (*Shahih al-Bukhari, Shahih Muslim, Sunan Abu Dawud, Jami’ at-Tirmidzi, Sunan an-Nasa’i, Sunan Ibnu Majah,* dan *Muwaththa’ Imam Malik*) dengan **396 judul bab berbahasa Indonesia**, teks Arab & terjemahan Indonesia, penanda, dan cache offline.
    - **Kitab Kuning (8.589 Kitab Klasik)** dari *al-Maktaba al-Shamela v4* lengkap **teks Arab & terjemahan Bahasa Indonesia** (judul kartu, ringkasan, daftar isi, isi halaman, dan catatan kaki terstruktur), dikelompokkan rapi termasuk kategori khusus **Ilmu Hikmah (667 kitab syar’i)** dalam 5 sub-kategori (*Hikmah & Tasawuf, Do’a, Wirid & Dzikir, Tibbun Nabawi & Pengobatan, Ruqyah & Perlindungan,* & *Firasat, Ta’bir & Wasiat*).
    - **Mesin Terjemahan Native & KBBI**: di APK Android memakai `CapacitorHttp` (`POST` untuk teks panjang tanpa batas URL), antrean prioritas halaman aktif, fallback multi-penyedia (`clients5.google.com` → `translate.googleapis.com` → `MyMemory`), perlindungan istilah Islami & singkatan bertitik, serta perapian ejaan **KBBI VI & EYD V**.
- **Pemutar Latar Belakang Murotal 30 Juz & Ruqyah Syar’iyyah**
  - **2 tab pemutar Murotal terpadu**:
    - **Murotal 30 Juz** streaming ayat demi ayat dengan fitur lanjut otomatis dan ulangi ayat.
    - **Ruqyah Syar’iyyah** memuat **224 ayat shahih & unik** dalam 5 kategori (*Perlindungan Utama, Penolak Sihir, Ayat Syifa’, Ketenangan Hati, Gangguan & ‘Ain*) dengan kolom pencarian dan daftar nomor ayat interaktif.
  - Mendukung pilihan **8 qari dunia terverifikasi** (`Alafasy, As-Sudais, Al-Muaiqly, Al-Husary, Al-Minshawi, Abdul Basit, Al-Hudhaify, Ash-Shatri`) — total **1.792 rekaman audio Ruqyah Syar’iyyah**.
  - Audio tetap berputar di **latar belakang** saat berpindah tab maupun ketika layar terkunci (`MurotalPlaybackService` di Android & `Media Session API` di Web/PWA), lengkap dengan **bilah mini mengambang** di dalam aplikasi serta **pemutar mini di panel notifikasi Android** (**Sebelumnya | Jeda/Putar | Berikutnya** dan tombol **Hentikan** di baris bawah).
- **Pull-to-Refresh, Menu 3 Garis Terpadu & Splash Screen Tunggal**
  - Fitur **tarik layar untuk muat ulang (Pull-to-Refresh)** dengan ikon loading di aplikasi serta pengguliran layar sentuh mulus di Android WebView & browser mobile.
  - Menu pojok kanan atas berisi **Pengaturan Notifikasi**, **Cara Penggunaan**, **Tentang Aplikasi**, **Syarat & Ketentuan**, **Kebijakan & Privasi**, serta **Info Kontak** (`Email, Facebook, X / Twitter, Telegram`).
  - Satu **native full-screen splash screen** yang selaras dengan tema Siang/Malam pada Android 10–16.
- **Sebuah Dedikasi**
  - Halaman popup dedikasi untuk **almarhum Ayah dan almarhumah Ibu** yang muncul otomatis saat membuka Beranda, dilengkapi doa untuk kedua orang tua, **QS. Al-Fatihah (1–7)** beserta terjemahan Kemenag RI, dan doa bagi para pembaca/pengguna aplikasi.
- **Kompas Kiblat, Widget & Tampilan**
  - Kompas Kiblat berbasis perhitungan bearing great-circle dan jarak menuju Ka’bah.
  - Pratinjau 3 gaya widget real-time (`Ringkas 2×1`, `Lengkap 4×2`, `Fokus Berbuka`), mode **Widget Mengambang**, dukungan **Document Picture-in-Picture**, dan instalasi **PWA**.
  - Tipografi kaligrafi Ramadan/Idul Fitri (`Reem Kufi`, `El Messiri`, `Amiri`, `JetBrains Mono`) dengan ketebalan `600–700` dan kontras tinggi di seluruh halaman.
  - **Status bar & navigation bar APK Android** transparan edge-to-edge tanpa bayangan abu-abu, otomatis selaras dengan tema **Siang** (`#F2FAF6`, ikon gelap) maupun **Malam** (`#071718`, ikon putih), serta jarak aman (safe-area) otomatis dan dialog konfirmasi keluar saat menekan tombol Kembali.

## Catatan Pembaruan v2.0.0

- **Jadwal Khusus Sahur & 5 Suara Tradisional Indonesia**: Pengaturan jam sahur manual (dengan preset cepat & indikator selisih ke Imsak) di tab khusus **Jadwal Sahur** dalam Pengaturan Notifikasi, lengkap dengan 5 suara bangun sahur lucu & unik offline (*Ronda Kentongan & Bedug Kampung, Emak-Emak Panci & Tutup Wajan, Toa Masjid & Bedug Kocak, Bocil Keliling Kampung,* dan *Bapak Ronda Santai*) beserta tombol pratinjau langsung.
- **Adzan Offline Multi-Muadzin**: 4 rekaman adzan penuh berbeda tertanam offline di APK dan otomatis sinkron dengan muadzin pilihan pengguna (termasuk uji putar langsung).
- **Pemutar Latar Belakang Murotal & Ruqyah**: Audio tetap aktif lintas tab/layar mati dengan bilah mini aplikasi dan pemutar mini notifikasi Android (`Sebelumnya`, `Jeda/Putar`, `Berikutnya`, dan `Hentikan` di bawahnya).
- **Perbaikan Terjemahan Kitab Kuning & KBBI**: Request native `CapacitorHttp` (`POST`), fallback multi-penyedia dengan cooldown independen, antrean prioritas halaman aktif, catatan kaki terstruktur rapi, serta perapian istilah & ejaan sesuai KBBI VI dan EYD V.
- **Pull-to-Refresh & Perbaikan Scroll**: Tarik layar untuk memuat ulang konten/terjemahan dengan indikator loading serta pengguliran layar sentuh yang mulus.
- **Kerapian UI & Kode**: Pembersihan tag HTML mentah pada isi kitab dan penyelarasan susunan kategori Hadits Sahih & Kitab Kuning agar rapi seperti menu Do’a.
- **Perbaikan Build Android (Kotlin)**: Perbaikan kompatibilitas tipe plugin `@capacitor/local-notifications` Capacitor 9 pada proses kompilasi APK.
- **Update APK Tanpa Uninstall (In-Place Upgrade)**: Kenaikan `versionCode` otomatis di setiap build dan dukungan penandatanganan terpadu untuk Debug & Release APK.

## Teknologi

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **PWA:** `vite-plugin-pwa`, Workbox offline caching, `sw-adzan-handler.js`, Web App Manifest
- **Android APK:** Capacitor 9 (`@capacitor/core`, `@capacitor/android`, `@capacitor/app`, `@capacitor/local-notifications`, `@capacitor/geolocation`, `@capacitor/splash-screen`, `@capacitor/status-bar`)
- **Sumber Data, Terjemahan & Audio:**
  - MyQuran v3 & v2 (Bimas Islam Kemenag RI)
  - EQuran.id v2 (114 Surah, Jadwal Sholat, & Katalog Doa)
  - Aladhan API (cadangan metode Kemenag RI + ihtiyat) & Adhan CDN (4 rekaman adzan offline)
  - Al Quran Cloud CDN (Murotal 30 Juz & Ruqyah Syar’iyyah dari 8 qari)
  - `fawazahmed0/hadith-api` via jsDelivr CDN (36.313+ hadits Arab & Indonesia)
  - `AuthenticIlm/Shamela4_Full_DB` (8.589 Kitab Kuning & 667 kitab Ilmu Hikmah)
  - Terjemahan Kitab Kuning: `clients5.google.com`, `translate.googleapis.com`, & `MyMemory` (dirapikan ke KBBI VI / EYD V)
  - NU Online (99 Asmaul Husna) & Kemenag RI (Al-Fatihah & 501 Ayat Pilihan)

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi (Web + PWA):

```bash
npm run build
```

## Deploy Otomatis ke GitHub Pages

Proyek ini sudah dilengkapi workflow `.github/workflows/deploy-pages.yml` yang otomatis mem-build dan men-deploy aplikasi web (**PWA**) ke GitHub Pages setiap kali Anda melakukan push ke branch `main`.

1. Buka repositori GitHub → **Settings → Pages**.
2. Pada bagian **Build and deployment → Source**, pilih **GitHub Actions**.
3. Lakukan push ke branch `main` (atau jalankan manual dari tab **Actions → Deploy ke GitHub Pages → Run workflow**).
4. Setelah selesai, aplikasi otomatis aktif di `https://<username>.github.io/<nama-repo>/` (misalnya `https://aedstudiocreative.github.io/RuangRamadan/`).

> Path aset, data JSON, ikon, CSS background, dan Service Worker otomatis mengikuti base path GitHub Pages (`VITE_BASE_PATH`), sementara build untuk **Vercel**, **AI Studio**, dan **APK Android** tetap menggunakan root path `/`.

## Build APK Android & Update Tanpa Uninstall (In-Place Upgrade)

Proyek ini dilengkapi workflow otomatis `.github/workflows/build-apk.yml` serta skrip `scripts/setup-android-adzan.mjs` (mengonfigurasi `AdzanPlaybackService`, `MurotalPlaybackService`, `MurotalStopReceiver`, channel hening `v2`, 4 audio adzan offline, patch Capacitor 9 Kotlin plugin, status/navigation bar edge-to-edge, ikon & splash screen).

### 1. Buat / Siapkan Keystore Permanen (Jangan Di-Commit)

File `signing.keystore` dan `keystore.properties` sudah dimasukkan ke `.gitignore` agar **tidak pernah terunggah ke GitHub**.

```bash
keytool -genkeypair -v -keystore signing.keystore \
  -alias AED \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID"
```

### 2. Tambahkan 4 GitHub Secrets

Masuk ke **Settings → Secrets and variables → Actions → New repository secret** di repositori GitHub Anda, lalu tambahkan:

- `SIGNING_KEYSTORE_BASE64` — hasil encode Base64 dari `signing.keystore` *(kunci agar setiap update selalu bisa dipasang langsung tanpa menghapus versi lama)*
- `SIGNING_KEYSTORE_PASSWORD` — password keystore
- `SIGNING_KEY_ALIAS` — `AED` (menghasilkan `META-INF/AED.RSA`)
- `SIGNING_KEY_PASSWORD` — password key alias

> **Tanpa `SIGNING_KEYSTORE_BASE64`:** Debug APK menyimpan `debug.keystore` di cache GitHub Actions (`ruang-ramadan-debug-keystore-v1`) selama masih aktif (kedaluwarsa bila tidak ada build 7 hari), sedangkan Release APK akan memakai sertifikat sementara. Untuk **jaminan update tanpa uninstall permanen** pada Debug maupun Release APK, pastikan `SIGNING_KEYSTORE_BASE64` selalu terisi.

Lihat panduan lengkap langkah demi langkah di [`PANDUAN_BUILD_APK.md`](./PANDUAN_BUILD_APK.md).

### 3. Mekanisme `versionCode` Otomatis & Rilis

Setiap push ke branch `main`, eksekusi manual (**Actions → Build Ruang Ramadan APK → Run workflow**, biarkan `version_code` kosong), atau push tag versi:

```bash
git tag v2.0.0
git push origin v2.0.0
```

akan otomatis:
- Menghitung `versionCode` **monoton naik tiap build** (`MAJ*10000000 + MIN*100000 + PAT*1000 + GITHUB_RUN_NUMBER`, contoh `v2.0.0` run `#1` → `20000001`).
- Menandatangani **Debug APK dan Release APK** dengan sertifikat `signing.keystore` yang sama (saat `SIGNING_KEYSTORE_BASE64` diset) sehingga pengguna dapat langsung menimpa versi lama tanpa kehilangan data.
- Menampilkan `versionName`, `versionCode`, mode signing, dan sidik jari `SHA-256` sertifikat di ringkasan run GitHub Actions.
- Menghasilkan artifact:
  - `Ruang-Ramadan-v2.0.0-Debug-APK` (`Ruang-Ramadan-v2.0.0-debug.apk`)
  - `Ruang-Ramadan-v2.0.0-Signed-Release-APK` (`Ruang-Ramadan-v2.0.0-release-signed.apk`, terverifikasi memuat `META-INF/AED.RSA` dan `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`)
- Saat memakai tag `v2.0.0`, kedua APK otomatis dipublikasikan ke **GitHub Releases** lengkap dengan catatan pembaruan.

> **Catatan transisi sekali saja:** Jika APK yang sedang terpasang sebelumnya berasal dari sertifikat sementara yang berbeda, hapus aplikasi lama **sekali saja** saat beralih ke APK bersertifikat permanen — setelah itu semua update berikutnya langsung menimpa versi lama tanpa uninstall.

## Keamanan & Privasi

- Koordinat lokasi diproses secara lokal untuk perhitungan jadwal sholat dan arah kiblat.
- Password keystore dan private key **tidak** pernah disimpan atau ditampilkan di dalam repositori.
- File keystore sementara pada runner GitHub Actions dihapus otomatis di akhir proses build.

## Lisensi & Hak Cipta

@ 2026 | Aed Studio Creative
