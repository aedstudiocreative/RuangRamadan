import {Heart, X} from 'lucide-react';

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenDedication: () => void;
}

export function AboutDialog({open, onClose, onOpenDedication}: AboutDialogProps) {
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
            backgroundImage: 'url("/assets/islamic-pattern.svg")',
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tentang aplikasi"
            className="absolute top-5 right-5 p-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10">
            <p className="text-[12px] font-medium text-[var(--mint)]">Tentang aplikasi</p>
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

          <div className="space-y-3.5 text-[13px] text-[var(--muted)] leading-relaxed">
            <p>
              <strong className="text-[var(--text)]">Jadwal Sholat &amp; Imsakiyah Akurat:</strong>{' '}
              Berlokasi awal di Malangbong, Kab. Garut dan mendukung deteksi GPS otomatis atau
              pilihan 500+ kabupaten/kota Indonesia. Data diambil berlapis dari sumber resmi Bimas
              Islam Kemenag RI (MyQuran v3, EQuran.id v2, dan MyQuran v2) dengan cadangan Aladhan
              API metode Kemenag RI + ihtiyat +2 menit serta penyimpanan offline.
            </p>
            <p>
              <strong className="text-[var(--text)]">Notifikasi &amp; Adzan Penuh:</strong>{' '}
              Mendukung notifikasi pengingat waktu sholat dengan suara adzan penuh (Makkah, Madinah,
              Mishary Rashid Alafasy, dan bacaan khusus Subuh). Pada versi APK Android, rekaman
              adzan penuh tertanam offline dan terjadwal otomatis lewat channel alarm prioritas
              tinggi.
            </p>
            <p>
              <strong className="text-[var(--text)]">Al-Qur’an, Do’a &amp; Murotal:</strong> Memuat
              114 surah dan terjemahan Indonesia dari EQuran.id, 384 doa &amp; hikmah, 204 dzikir &amp;
              hikmah, 37 shalawat Nabi ﷺ, 219 doa harian, 99 Asmaul Husna, 227 doa EQuran.id
              (seluruhnya terverifikasi &amp; offline), serta murotal streaming 30 juz oleh Mishary
              Rashid Alafasy.
            </p>
            <p>
              <strong className="text-[var(--text)]">Kompas Kiblat &amp; Widget:</strong> Menghitung
              bearing great-circle dari lokasi Anda menuju Ka’bah di Makkah, dilengkapi mode widget
              mengambang real-time, jendela Picture-in-Picture, dan dukungan PWA untuk layar utama.
            </p>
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
            @ {year} | Aed Studio Creative
          </p>
        </div>
      </div>
    </div>
  );
}
