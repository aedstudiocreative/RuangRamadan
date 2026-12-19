# Build APK Ruang Ramadan di GitHub

Proyek ini adalah aplikasi web statis yang dibungkus dengan Capacitor. Source web tetap bisa dijalankan sebagai website, sedangkan GitHub Actions membuat proyek Android sementara lalu menghasilkan APK debug.

## Alur build

1. Push repository ke GitHub pada branch `main` atau `master`, atau jalankan workflow secara manual dari tab **Actions**.
2. Workflow memasang Node.js 20 dan Java 17.
3. `npm ci` memasang Capacitor.
4. `npx cap add android` membuat proyek Android dari nol pada runner.
5. `npm run cap:sync` menyalin source aplikasi ke `www/`, membuat source Java service/receiver Android, lalu menyinkronkannya ke WebView Android.
6. Gradle membangun `app-debug.apk`.
7. APK tersedia pada bagian **Artifacts** sebagai `ruang-ramadan-debug-apk`.

APK debug cocok untuk pengujian dan instalasi manual. Untuk distribusi Play Store atau rilis publik, tambahkan signing key Android secara aman melalui GitHub Secrets dan ubah workflow ke signed release build.

## Pengujian lokal

```bash
npm install
npx cap add android
npm run android:debug
```

Hasil lokal berada di `android/app/build/outputs/apk/debug/app-debug.apk`.

## Catatan alur aplikasi

- Data Al-Qur’an, doa, Asmaul Husna, dan pola visual dibundel ke APK.
- Jadwal salat dan audio murotal tetap membutuhkan internet sesuai keterangan di aplikasi.
- Fitur kiblat meminta lokasi dan sensor hanya ketika dibuka.
- Penyimpanan penanda bacaan dan preferensi tema menggunakan `localStorage` perangkat.
- Notifikasi waktu salat Android bersifat opt-in dari panel **Notifikasi Android**.
- `AlarmManager` menjadwalkan waktu salat, `RamadanAlarmService` menampilkan notifikasi, dan `RamadanBootReceiver` menjadwalkan ulang setelah reboot atau update aplikasi.
- Tombol kembali Android menampilkan dialog konfirmasi keluar.
- Browser biasa tetap aman: kontrol native tidak aktif jika `window.NativeRamadan` tidak tersedia.
