import {Download, Heart, RefreshCw} from 'lucide-react';
import {
  formatBuildDate,
  openExternalUpdateUrl,
  UpdateCheckResult,
} from '../services/updateService';

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenDedication: () => void;
  updateResult?: UpdateCheckResult | null;
  checkingUpdate?: boolean;
  onCheckUpdate?: () => void;
}

export function AboutDialog({
  open,
  onClose,
  onOpenDedication,
  updateResult,
  checkingUpdate = false,
  onCheckUpdate,
}: AboutDialogProps) {
  if (!open) return null;

  const year = new Date().getFullYear();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] shadow-2xl relative max-h-[90vh] overflow-hidden flex flex-col">
        {/* Subtle atmospheric header accent matching main pages */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.07]"
          style={{
            backgroundImage: `url("${import.meta.env.BASE_URL}assets/islamic-pattern.svg")`,
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-0 right-0 w-64 h-64 pointer-events-none opacity-25"
          style={{
            background: 'radial-gradient(circle at top right, var(--active-bg) 0%, transparent 70%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 overflow-y-auto space-y-5">
          <div>
            <p className="text-[12px] font-medium text-[var(--mint)]">Tentang aplikasi · Versi 2.0.0</p>
            <h2
              id="about-modal-title"
              className="font-brand text-[30px] leading-tight text-[var(--text)] mt-1 flex items-center gap-2"
            >
              <span>
                Ruang <span className="text-[var(--mint)]">Ramadan</span>
              </span>
              <span className="text-[var(--gold)] text-[18px] leading-none" aria-hidden="true">✦</span>
            </h2>
          </div>

          {onCheckUpdate && (
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-bold text-[var(--text)]">
                    Auto Cek Update Build Terbaru
                  </p>
                  <p className="text-[11px] font-semibold text-[var(--muted)] mt-0.5 truncate">
                    {updateResult?.latest
                      ? `Build terakhir: v${updateResult.latest.versionName}${
                          updateResult.latest.versionCode > 0
                            ? ` (#${updateResult.latest.versionCode})`
                            : ''
                        }${
                          updateResult.latest.builtAt
                            ? ` · ${formatBuildDate(updateResult.latest.builtAt)}`
                            : ''
                        }`
                      : updateResult?.error
                        ? updateResult.error
                        : 'Tekan untuk memeriksa hasil build APK terakhir.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCheckUpdate}
                  disabled={checkingUpdate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[11.5px] font-bold text-[var(--mint)] hover:bg-[var(--active-bg)] disabled:opacity-60 shrink-0 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                  <span>{checkingUpdate ? 'Cek...' : 'Cek'}</span>
                </button>
              </div>
              {updateResult?.hasUpdate && updateResult.latest && (
                <button
                  type="button"
                  onClick={() => openExternalUpdateUrl(updateResult.latest!.downloadUrl)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] text-[12px] font-bold hover:opacity-90 transition-opacity"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Build Terbaru</span>
                </button>
              )}
            </div>
          )}

          <div className="space-y-3.5 text-[13px] text-[var(--muted)] leading-relaxed">
            <p>
              <strong className="text-[var(--text)]">Jadwal Sholat &amp; Imsakiyah Akurat:</strong>{' '}
              Berlokasi awal di Malangbong, Kab. Garut dan mendukung deteksi GPS otomatis atau
              pilihan 517 kabupaten/kota Indonesia. Data diambil berlapis dari sumber resmi Bimas
              Islam Kemenag RI (MyQuran v3, EQuran.id v2, dan MyQuran v2) dengan cadangan Aladhan
              API metode Kemenag RI + ihtiyat +2 menit serta penyimpanan offline.
            </p>
            <p>
              <strong className="text-[var(--text)]">Notifikasi &amp; Adzan Offline Multi-Muadzin:</strong>{' '}
              Mendukung notifikasi pengingat waktu sholat dengan 4 pilihan suara adzan penuh yang
              tertanam offline di APK (Makkah / Masjidil Haram, Madinah / Masjid Nabawi, Mishary
              Rashid Alafasy, dan bacaan khusus Subuh) lengkap dengan uji putar instan. Pada APK
              Android, adzan diputar melalui layanan audio alarm khusus sehingga tetap berkumandang
              sesuai muadzin pilihan meski tombol volume ditekan atau bilah notifikasi diusap, dan
              hanya berhenti saat Anda menekan <strong className="text-[var(--text)]">Hentikan</strong>{' '}
              atau menggeser notifikasi ke kiri/kanan.
            </p>
            <p>
              <strong className="text-[var(--text)]">Murotal &amp; Ruqyah Latar Belakang:</strong>{' '}
              Memuat murotal streaming 30 juz serta 224 ayat Ruqyah Syar’iyyah pilihan dari 8 qari
              dunia (1.792 rekaman audio) yang tetap berputar di latar belakang lintas tab maupun
              saat layar terkunci. Dilengkapi bilah mini mengambang di dalam aplikasi serta{' '}
              <strong className="text-[var(--text)]">pemutar mini di panel notifikasi Android</strong>{' '}
              dengan tombol <strong className="text-[var(--text)]">Sebelumnya, Jeda/Putar, Berikutnya</strong>,
              dan tombol <strong className="text-[var(--text)]">Hentikan</strong> di bawahnya.
            </p>
            <p>
              <strong className="text-[var(--text)]">Al-Qur’an, Hadits, Kitab Kuning &amp; Do’a:</strong>{' '}
              Memuat 114 surah dan terjemahan Indonesia (EQuran.id),{' '}
              <strong className="text-[var(--text)]">36.313+ Hadits Sahih &amp; Pilihan</strong>{' '}
              dari 7 kitab mu’tabar dengan 396 judul bab berbahasa Indonesia,{' '}
              <strong className="text-[var(--text)]">8.589 Kitab Kuning klasik</strong> lengkap teks
              Arab &amp; terjemahan Bahasa Indonesia (termasuk catatan kaki terstruktur &amp;
              kategori khusus <strong className="text-[var(--text)]">Ilmu Hikmah</strong> 667 kitab
              dalam 5 sub-kategori syar’i), 384 Doa &amp; Hikmah, 204 Dzikir &amp; Hikmah, 37
              Shalawat Nabi ﷺ, 219 doa harian, 99 Asmaul Husna, 227 doa EQuran.id, serta 1.110
              Mutiara Islami &amp; 501 Ayat Pilihan (berganti otomatis tiap 10 detik).
            </p>
            <p>
              <strong className="text-[var(--text)]">Tampilan, Menu, Kiblat &amp; Widget:</strong>{' '}
              Mengusung tipografi kaligrafi Ramadan yang tegas dan jernih, satu splash screen native
              full-screen, status bar &amp; bilah navigasi APK transparan selaras tema Siang/Malam,
              tarik layar untuk muat ulang (<strong className="text-[var(--text)]">Pull-to-Refresh</strong>),
              menu 3 garis terpadu (Pengaturan Notifikasi, Panduan, Legal &amp; Kontak), Kompas
              Kiblat great-circle menuju Ka’bah, mode widget mengambang real-time, Picture-in-Picture,
              dan dukungan PWA offline.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4 space-y-2">
            <h3 className="text-[13px] font-bold text-[var(--text)]">Pembaruan Terbaru (v2.0.0)</h3>
            <ul className="space-y-1.5 text-[12.5px] text-[var(--muted)] leading-relaxed list-disc pl-4">
              <li>Fitur <strong>Auto Cek Update</strong> langsung ke hasil build terakhir GitHub (manifest publik <code>update-info.json</code>, rilis terbaru, &amp; unduhan APK tanpa login) serta pembaruan otomatis PWA.</li>
              <li>Jadwal khusus <strong>Sahur</strong> (jam manual, preset cepat, 5 suara teriakan tradisional Indonesia) &amp; 3 suara khusus waktu <strong>Imsak</strong> (Sirine Imsak Masjid, Bedug &amp; Kentongan, Pengingat Lembut) dalam format ringkas <code>.m4a</code> yang dimuat saat dibutuhkan di web/PWA dan tertanam offline di APK.</li>
              <li>Perbaikan suara adzan APK agar selalu mengikuti muadzin pilihan (4 rekaman offline + uji putar langsung).</li>
              <li>Pemutar Murotal 30 Juz &amp; Ruqyah latar belakang dengan bilah mini aplikasi dan panel notifikasi (Sebelumnya, Jeda/Putar, Berikutnya, dan Hentikan).</li>
              <li>Perbaikan mesin terjemahan Kitab Kuning via HTTP native Android (POST), fallback multi-penyedia, perapian ejaan KBBI VI &amp; EYD V, serta catatan kaki rapi.</li>
              <li>Fitur tarik layar untuk muat ulang (Pull-to-Refresh) dengan ikon loading dan perbaikan pengguliran layar sentuh.</li>
              <li>Susunan kategori Hadits Sahih &amp; Kitab Kuning diselaraskan rapi seperti menu Do’a tanpa kode HTML mentah.</li>
              <li>Konfigurasi update APK tanpa uninstall melalui kenaikan <em>versionCode</em> otomatis dan sertifikat tanda tangan terpadu.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4">
            <p className="text-[13px] text-[var(--text)] flex items-start gap-2.5 leading-relaxed">
              <Heart className="w-4 h-4 text-[var(--gold)] shrink-0 mt-0.5" />
              <span>
                Ruang Ramadan didedikasikan untuk kedua almarhum dan almarhumah orang tua tercinta,
                dengan cinta, terima kasih, dan doa.
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDedication();
              }}
              className="mt-3 text-[12px] font-medium text-[var(--mint)] hover:underline"
            >
              Baca dedikasi lengkap
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[14px] hover:opacity-90 transition-opacity"
          >
            Mengerti
          </button>

          <p className="pt-2 border-t border-[var(--line)] text-center text-[11px] text-[var(--muted)]">
            Ruang Ramadan v2.0.0 · @ {year} | Aed Studio Creative
          </p>
        </div>
      </div>
    </div>
  );
}
