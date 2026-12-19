# Ruang Ramadan

Ruang Ramadan adalah aplikasi pendamping ibadah berbasis web yang dapat dibungkus menjadi APK Android. Aplikasi menyediakan jadwal salat, hitung mundur Magrib, Al-Qur’an dengan terjemahan Indonesia, doa dan dzikir, Asmaul Husna, murotal streaming, kiblat, tema tampilan, dan checklist kebiasaan.

## Fitur utama

- Jadwal imsak, salat, dan Magrib berdasarkan kota/kabupaten yang dipilih.
- Data Al-Qur’an lokal sehingga teks dan terjemahan tetap tersedia di dalam APK.
- Doa, dzikir, Asmaul Husna, pencarian bacaan, dan bookmark bacaan.
- Murotal streaming yang dimuat saat pengguna menekan tombol putar.
- Kompas kiblat yang meminta lokasi dan sensor hanya ketika fitur dibuka.
- Tema siang/malam dan penyimpanan preferensi di perangkat.
- Notifikasi waktu salat Android yang bersifat **opt-in**.
- Alarm dijadwalkan ulang setelah perangkat reboot atau aplikasi diperbarui.
- Tombol kembali Android menampilkan dialog konfirmasi sebelum aplikasi ditutup.

## Notifikasi waktu salat Android

Notifikasi tidak aktif secara otomatis. Pada APK Android, buka bagian **Notifikasi Android** lalu tekan **Aktifkan** dan izinkan notifikasi jika Android memintanya. Setelah jadwal kota tersedia, tekan **Sinkronkan** bila ingin memaksa penyegaran.

Implementasinya terdiri dari:

- `AlarmManager` untuk menjadwalkan alarm yang tetap bekerja ketika aplikasi ditutup.
- `RamadanAlarmReceiver` untuk menerima alarm.
- `RamadanAlarmService` untuk membuat notifikasi Android.
- `RamadanBootReceiver` untuk menjadwalkan ulang alarm setelah `BOOT_COMPLETED` atau pembaruan aplikasi.
- `SharedPreferences` untuk menyimpan pilihan aktif dan jadwal terakhir di perangkat.

Jika izin notifikasi dinonaktifkan dari pengaturan Android, alarm tetap tersimpan tetapi notifikasi tidak akan terlihat sampai izin diberikan kembali. Android juga dapat membatasi alarm karena penghemat baterai atau kebijakan vendor perangkat. Untuk jadwal sangat presisi, izinkan **Alarm & pengingat** bila Android menampilkannya.

## Alur data jadwal

1. Pengguna memilih kota/kabupaten.
2. Aplikasi mengambil dan memvalidasi jadwal dari MyQuran v3.
3. Jadwal valid disimpan di memori aplikasi dan dikirim ke bridge Android hanya jika notifikasi sudah diaktifkan.
4. Android menyimpan jadwal lokal dan membuat alarm untuk waktu yang belum lewat.
5. Ketika alarm berbunyi, receiver menjalankan service singkat untuk menampilkan notifikasi.
6. Setelah reboot, receiver boot membaca jadwal terakhir lalu membuat ulang alarm.

Jadwal salat dan audio murotal membutuhkan koneksi internet. Data Al-Qur’an, doa, Asmaul Husna, serta aset tampilan dibundel ke APK.

## Build APK dengan GitHub Actions

1. Buat repository GitHub lalu push seluruh isi proyek.
2. Buka tab **Actions**.
3. Pilih workflow **Build Android APK**.
4. Jalankan dengan **Run workflow**, atau push ke branch `main`/`master`.
5. Setelah selesai, unduh artifact `ruang-ramadan-debug-apk`.

Workflow memakai Node.js 20, Java 17, Capacitor Android, dan Gradle. Source Android dibuat otomatis pada runner; folder `android/` tidak perlu disimpan di repository.

## Build lokal

```bash
npm install
npx cap add android
npm run android:debug
```

APK debug berada di:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Untuk Play Store atau distribusi publik, gunakan release build dengan signing key yang disimpan sebagai GitHub Secrets. APK debug ditujukan untuk pengujian dan instalasi manual.

## Struktur penting

- `index.html`, `*.js`, `*.css`, `assets/`: aplikasi web dan data lokal.
- `native-alarms.js`: kontrol notifikasi dari antarmuka web.
- `scripts/prepare-web.mjs`: menyiapkan aset web untuk Capacitor.
- `scripts/prepare-android.mjs`: membuat source Java, manifest, service, receiver, dan bridge Android.
- `capacitor.config.json`: identitas dan konfigurasi aplikasi Android.
- `.github/workflows/android-apk.yml`: workflow build APK.

## Privasi dan izin

Pilihan kota, tema, bookmark, dan status notifikasi disimpan di perangkat. Jadwal diambil dari MyQuran v3. Fitur kiblat meminta lokasi hanya saat dibuka. Aplikasi tidak memerlukan akun pengguna.

## Lisensi data dan aset

Periksa atribusi dan lisensi pada file sumber masing-masing, termasuk `assets/quran-font-OFL.txt` dan dokumentasi penyedia data. Jangan menggunakan build debug sebagai rilis produksi tanpa meninjau lisensi, signing, ikon, dan kebijakan privasi.
