# Panduan Build APK Ruang Ramadan di GitHub

Konfigurasi **Capacitor Android + GitHub Actions** sudah siap digunakan untuk mengubah aplikasi ini menjadi APK Android dengan **icon & splash screen seperti PWA**, **dialog konfirmasi keluar saat menekan tombol Kembali**, **notifikasi adzan penuh otomatis**, serta **penandatanganan APK aman menggunakan GitHub Secrets** tanpa menyimpan password di repositori.

## 1. Informasi Sertifikat Keystore (Non-Rahasia)
- **File keystore:** `signing.keystore` (diabaikan oleh `.gitignore`, **jangan** di-commit ke GitHub)
- **Key alias:** `AED` (otomatis menghasilkan tanda tangan `META-INF/AED.RSA` di dalam APK release)
- **Signer DN:** `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`

Jika belum membuat file `signing.keystore`, jalankan perintah berikut secara lokal di komputer Anda (password akan diminta secara tersembunyi di terminal):

```bash
keytool -genkeypair -v -keystore signing.keystore \
  -alias AED \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID"
```

## 2. Simpan Kredensial di GitHub Secrets (Aman)
Jangan pernah menuliskan password keystore atau password key di file proyek atau GitHub. Simpan melalui:
**GitHub Repository → Settings → Secrets and variables → Actions → New repository secret**

Tambahkan 3 secret wajib berikut (secret ke-4 bersifat opsional):

| Nama Secret | Nilai |
| --- | --- |
| `SIGNING_KEYSTORE_PASSWORD` | Password keystore Anda |
| `SIGNING_KEY_ALIAS` | `AED` |
| `SIGNING_KEY_PASSWORD` | Password key alias Anda |
| `SIGNING_KEYSTORE_BASE64` *(opsional)* | Hasil encode Base64 dari `signing.keystore` (jika kosong, workflow otomatis membuat keystore baru dengan DN `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`) |

> **Catatan pengguna HP:** Tanpa `SIGNING_KEYSTORE_BASE64`, APK release tetap bertanda tangan `META-INF/AED.RSA` secara valid. Namun jika nanti Anda membuat versi baru di build berikutnya, hapus dulu aplikasi versi lama sebelum menginstal versi baru karena sertifikat sementaranya berbeda.

Cara membuat nilai Base64 dari `signing.keystore`:
- **Linux / macOS:** `base64 -w 0 signing.keystore` (macOS: `base64 -i signing.keystore | tr -d '\n'`)
- **Windows (PowerShell):** `[Convert]::ToBase64String([IO.File]::ReadAllBytes("signing.keystore"))`

## 3. Rilis & Build APK v2.0.0
1. Push kode ke branch `main`, jalankan manual lewat **Actions → Build Ruang Ramadan APK → Run workflow**, atau buat tag rilis resmi:
   ```bash
   git tag v2.0.0
   git push origin v2.0.0
   ```
2. Workflow otomatis mengisi `versionName="2.0.0"` dan `versionCode=2` di `android/app/build.gradle`.
3. Setelah selesai:
   - Unduh **Ruang-Ramadan-v2.0.0-Debug-APK** (`Ruang-Ramadan-v2.0.0-debug.apk`).
   - Unduh **Ruang-Ramadan-v2.0.0-Signed-Release-APK** (`Ruang-Ramadan-v2.0.0-release-signed.apk`, tersedia otomatis jika GitHub Secrets lengkap dan terverifikasi memuat `META-INF/AED.RSA` serta DN `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`).
   - Saat memakai tag `v2.0.0`, APK otomatis terunggah ke **GitHub Releases** beserta catatan pembaruan.
4. File sementara `android/app/signing.keystore` otomatis dihapus setelah proses build selesai.

## 4. Pengaturan Izin di Ponsel Android
1. Buka **menu tiga garis (≡)** di pojok kanan atas → pilih **Pengaturan Notifikasi** → aktifkan **Notifikasi pengingat waktu sholat** (mode **Suara adzan penuh**).
2. Beri izin **Notifikasi** dan **Lokasi**.
3. Izinkan **Alarm & Pengingat (Alarms & Reminders)** di *Pengaturan Android → Aplikasi → Ruang Ramadan*.
4. Setel **Baterai** ke **Tidak Dibatasi (Unrestricted)** agar adzan penuh selalu berbunyi tepat waktu meski aplikasi ditutup atau layar terkunci.

---
@ 2026 | Aed Studio Creative
