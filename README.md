# Ruang Ramadan

Aplikasi pendamping ibadah harian dan Ramadan berbasis web (**PWA**) serta **Android APK (Capacitor)** dengan tema emerald-emas, mode siang/malam, jadwal sholat & imsakiyah otomatis berbasis lokasi, notifikasi suara adzan penuh, Al-Qur’an 114 surah, Do’a & Asmaul Husna, Murotal 30 juz, Kompas Kiblat, dan widget hitung mundur real-time.

## Fitur Utama

- **Jadwal Sholat & Imsakiyah Akurat**
  - Deteksi lokasi otomatis via GPS (Aladhan API, metode Kemenag RI).
  - Pilihan manual 500+ kabupaten/kota Indonesia dari **MyQuran v3 (Bimas Islam Kemenag)**.
  - Tabel jadwal Imsakiyah bulanan lengkap dengan sorotan hari ini & cache offline.
- **Hitung Mundur Waktu Berbuka & Imsak Real-Time**
  - Widget utama dengan progres melingkar (ring progress) untuk waktu berbuka (Maghrib) atau Imsak/Sahur.
  - Jam digital real-time sesuai zona waktu lokasi (`WIB` / `WITA` / `WIT`).
- **Notifikasi Pengingat & Suara Adzan Penuh**
  - Pilihan mode **Suara Adzan Penuh** (Masjidil Haram, Masjid Nabawi, Mishary Rashid Alafasy, dan bacaan khusus Subuh) atau **Nada Lembut**.
  - Pengingat tepat waktu atau `5 / 10 / 15` menit sebelumnya dengan tombol uji suara & hentikan adzan.
  - Pada APK Android, rekaman adzan penuh tertanam **offline** di `res/raw/` dan dijadwalkan otomatis 7 hari ke depan melalui channel alarm prioritas tinggi (`ruang_ramadan_adzan` & `ruang_ramadan_adzan_subuh`).
- **Widget Layar Utama & Mode Mengambang**
  - Pratinjau 3 gaya widget real-time (`Ringkas 2×1`, `Lengkap 4×2`, `Fokus Berbuka`).
  - Mode **Widget Mengambang** di dalam aplikasi serta dukungan **Document Picture-in-Picture** (desktop Chromium).
  - Dukungan instalasi **PWA** ke layar utama Android & iOS Safari lengkap dengan pintasan cepat.
- **Do’a, Dzikir & 99 Asmaul Husna**
  - Katalog kurasi lokal (offline) dan pencarian langsung ke 227 doa dari **EQuran.id**.
  - Dilengkapi teks Arab, transliterasi latin, arti Indonesia, dan tombol salin.
- **Al-Qur’an 114 Surah & Murotal 30 Juz**
  - Bacaan Al-Qur’an lengkap dengan teks Arab (`Amiri`), latin, terjemahan Indonesia, pengaturan ukuran huruf, audio per surah, dan penanda terakhir dibaca.
  - Pemutar **Murotal 30 Juz** streaming oleh Mishary Rashid Alafasy (Al Quran Cloud CDN) dengan mode lanjut otomatis antar ayat.
- **Kompas Kiblat**
  - Perhitungan bearing great-circle dan jarak menuju Ka’bah dari koordinat lokasi pengguna beserta dial sensor kompas perangkat.
- **Checklist Ibadah & Rencana Sahur/Berbuka**
  - Checklist harian tersimpan otomatis per tanggal serta catatan menu sahur dan berbuka di perangkat.
- **Mode Siang & Gelap + Navigasi APK**
  - Pengalihan tema `Siang` / `Malam` yang selaras di seluruh halaman, dialog, status bar Android, dan PWA.
  - Tombol **Kembali** di APK Android otomatis menutup dialog/kembali ke Beranda dan menampilkan **dialog konfirmasi keluar** sebelum menutup aplikasi.

## Teknologi

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **PWA:** `vite-plugin-pwa`, Workbox offline caching, Web App Manifest
- **Android APK:** Capacitor 7+ (`@capacitor/core`, `@capacitor/app`, `@capacitor/local-notifications`, `@capacitor/geolocation`, `@capacitor/splash-screen`, `@capacitor/status-bar`)
- **Sumber Data & Audio:**
  - MyQuran v3 (Bimas Islam Kemenag RI)
  - Aladhan API (metode Kemenag RI) & Adhan CDN
  - EQuran.id v2 (114 Surah & katalog Doa)
  - Al Quran Cloud CDN (Murotal 30 juz)
  - NU Online (99 Asmaul Husna)

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi (Web + PWA):

```bash
npm run build
```

## Build APK Android via GitHub Actions

Proyek ini sudah dilengkapi workflow otomatis `.github/workflows/build-apk.yml`, skrip `scripts/setup-android-adzan.mjs`, serta aset icon dan splash screen (`resources/`) yang selaras dengan PWA.

### 1. Buat / Siapkan Keystore Secara Lokal (Jangan Di-Commit)

File `signing.keystore` dan `keystore.properties` sudah dimasukkan ke `.gitignore` agar **tidak pernah terunggah ke GitHub**.

```bash
keytool -genkeypair -v -keystore signing.keystore \
  -alias AED \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID"
```

### 2. Tambahkan GitHub Secrets

Masuk ke **Settings → Secrets and variables → Actions → New repository secret** di repositori GitHub Anda, lalu tambahkan:

- `SIGNING_KEYSTORE_PASSWORD` — password keystore (disimpan aman di Secrets, **tidak** ditulis di kode)
- `SIGNING_KEY_ALIAS` — `AED` (menghasilkan `META-INF/AED.RSA` di dalam APK release)
- `SIGNING_KEY_PASSWORD` — password key alias (disimpan aman di Secrets, **tidak** ditulis di kode)
- `SIGNING_KEYSTORE_BASE64` *(opsional)* — hasil encode Base64 dari `signing.keystore`. Jika dikosongkan (misalnya saat hanya memakai HP), GitHub Actions otomatis membuat keystore sementara dengan DN `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID` untuk menandatangani APK.

Lihat panduan lengkap langkah demi langkah di [`PANDUAN_BUILD_APK.md`](./PANDUAN_BUILD_APK.md).

### 3. Unduh & Verifikasi APK

Setiap push ke branch `main` atau eksekusi manual di tab **Actions → Build Ruang Ramadan APK** akan menghasilkan artifact:
- `Ruang-Ramadan-Debug-APK` (`Ruang-Ramadan-debug.apk`)
- `Ruang-Ramadan-Signed-APK` (`Ruang-Ramadan-signed.apk`, saat GitHub Secrets lengkap dan terverifikasi otomatis memuat `META-INF/AED.RSA` dengan `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`)

## Keamanan & Privasi

- Koordinat lokasi diproses secara lokal untuk perhitungan jadwal sholat dan arah kiblat.
- Password keystore dan private key **tidak** pernah disimpan atau ditampilkan di dalam repositori.
- File keystore sementara pada runner GitHub Actions dihapus otomatis di akhir proses build.

## Lisensi & Hak Cipta

@ 2026 | Aed Studio Creative
