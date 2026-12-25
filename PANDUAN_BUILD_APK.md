# Panduan Build APK Ruang Ramadan di GitHub

Konfigurasi **Capacitor Android + GitHub Actions** sudah siap digunakan untuk membangun APK Android Ruang Ramadan dengan **icon & splash screen native tunggal**, **adzan offline 4 muadzin**, **pemutar latar belakang Murotal 30 Juz & Ruqyah Syar’iyyah dengan pemutar mini di panel notifikasi**, **terjemahan Kitab Kuning native (`CapacitorHttp`) sesuai KBBI**, **Pull-to-Refresh**, **penandatanganan APK aman via GitHub Secrets**, serta **konfigurasi update tanpa uninstall (in-place upgrade)**.

## 1. Informasi Sertifikat Keystore (Non-Rahasia)
- **Application ID:** `com.aedstudiocreative.ruangramadan` *(jangan pernah diubah agar update selalu menimpa versi lama)*
- **File keystore:** `signing.keystore` (diabaikan oleh `.gitignore`, **jangan** di-commit ke GitHub)
- **Key alias:** `AED` (otomatis menghasilkan tanda tangan `META-INF/AED.RSA`)
- **Signer DN:** `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`

Jika belum membuat file `signing.keystore`, jalankan perintah berikut secara lokal di komputer Anda (password akan diminta secara tersembunyi di terminal):

```bash
keytool -genkeypair -v -keystore signing.keystore \
  -alias AED \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID"
```

## 2. Simpan Kredensial di GitHub Secrets (Wajib untuk Update Tanpa Uninstall Permanen)
Jangan pernah menuliskan password keystore atau password key di file proyek atau GitHub. Simpan melalui:
**GitHub Repository → Settings → Secrets and variables → Actions → New repository secret**

Tambahkan **ke-4 secret** berikut agar **Debug APK maupun Release APK** selalu memakai sertifikat yang sama persis:

| Nama Secret | Nilai |
| --- | --- |
| `SIGNING_KEYSTORE_BASE64` | Hasil encode Base64 dari `signing.keystore` *(wajib agar sertifikat tidak berubah di tiap build)* |
| `SIGNING_KEYSTORE_PASSWORD` | Password keystore Anda |
| `SIGNING_KEY_ALIAS` | `AED` |
| `SIGNING_KEY_PASSWORD` | Password key alias Anda |

Cara membuat nilai Base64 dari `signing.keystore`:
- **Linux / macOS:** `base64 -w 0 signing.keystore` (macOS: `base64 -i signing.keystore | tr -d '\n'`)
- **Windows (PowerShell):** `[Convert]::ToBase64String([IO.File]::ReadAllBytes("signing.keystore"))`

## 3. Cara Kerja Update APK Tanpa Uninstall (In-Place Upgrade)
Android mengizinkan pemasangan APK baru langsung menimpa versi lama (semua data tersimpan, bookmark, lokasi, & pengaturan adzan **tetap utuh**) apabila 3 syarat terpenuhi:
1. **Application ID sama:** selalu `com.aedstudiocreative.ruangramadan`.
2. **`versionCode` selalu naik otomatis:** workflow menghitung `versionCode = MAJ*10000000 + MIN*100000 + PAT*1000 + GITHUB_RUN_NUMBER` (contoh `v2.0.0` run `#1` → `20000001`, lebih besar dari `2` lama sehingga langsung terdeteksi sebagai update).
3. **Sertifikat penandatanganan identik:**
   - Saat ke-4 secret (termasuk `SIGNING_KEYSTORE_BASE64`) terisi, **Debug APK dan Release APK keduanya ditandatangani dengan `signing.keystore` yang sama**. Anda bebas menimpa Debug → Release, Release → Release, maupun Debug → Debug tanpa hapus aplikasi lama.
   - Bila `SIGNING_KEYSTORE_BASE64` belum diatur, **Debug APK** menyimpan `debug.keystore` di cache GitHub Actions (`ruang-ramadan-debug-keystore-v1`) agar tetap konsisten selama cache masih aktif, namun cache akan kedaluwarsa bila tidak ada build selama 7 hari. Untuk jaminan permanen seumur hidup, selalu atur `SIGNING_KEYSTORE_BASE64`.

> **Catatan transisi sekali saja:** Jika APK yang sedang terpasang di HP sebelumnya berasal dari sertifikat sementara/berbeda, hapus aplikasi lama **satu kali saja** ketika pertama kali beralih ke APK bersertifikat permanen. Untuk seluruh update berikutnya, cukup instal langsung menimpa versi sebelumnya.

## 4. Rilis & Build APK v2.0.0
1. Push kode ke branch `main`, jalankan manual lewat **Actions → Build Ruang Ramadan APK → Run workflow** *(biarkan kolom `version_code` kosong agar naik otomatis)*, atau buat tag rilis resmi:
   ```bash
   git tag v2.0.0
   git push origin v2.0.0
   ```
2. Setelah selesai, periksa **Summary** di halaman run GitHub Actions untuk melihat `versionName`, `versionCode`, mode signing, dan sidik jari `SHA-256` sertifikat.
3. Unduh hasil build:
   - **Ruang-Ramadan-v2.0.0-Debug-APK** (`Ruang-Ramadan-v2.0.0-debug.apk`).
   - **Ruang-Ramadan-v2.0.0-Signed-Release-APK** (`Ruang-Ramadan-v2.0.0-release-signed.apk`, tersedia otomatis saat secret signing lengkap dan terverifikasi memuat `META-INF/AED.RSA` serta DN `CN=AED STUDIO CREATIVE, OU=MALANGBONG, O=GARUT, C=ID`).
   - Saat memakai tag `v2.0.0`, APK otomatis terunggah ke **GitHub Releases** beserta catatan pembaruan.
4. File sementara `android/app/signing.keystore` otomatis dihapus setelah proses build selesai.

## 5. Pengaturan Izin di Ponsel Android
1. Buka **menu tiga garis (≡)** di pojok kanan atas → pilih **Pengaturan Notifikasi** → aktifkan **Notifikasi pengingat waktu sholat** (mode **Suara adzan penuh**) dan pilih muadzin (**Makkah, Madinah, Alafasy, atau Subuh**). Gunakan tombol uji suara untuk memastikan rekaman offline sesuai pilihan.
2. Beri izin **Notifikasi** dan **Lokasi**.
3. Izinkan **Alarm & Pengingat (Alarms & Reminders)** di *Pengaturan Android → Aplikasi → Ruang Ramadan*.
4. Setel **Baterai** ke **Tidak Dibatasi (Unrestricted)** agar adzan penuh tepat waktu dan pemutar latar belakang **Murotal / Ruqyah** (dengan kontrol **Sebelumnya, Jeda/Putar, Berikutnya, dan Hentikan** di panel notifikasi) tidak dihentikan sistem.

---
@ 2026 | Aed Studio Creative
