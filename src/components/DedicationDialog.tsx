import {ArrowRight, Heart, X} from 'lucide-react';

interface DedicationDialogProps {
  open: boolean;
  onClose: () => void;
}

export function DedicationDialog({open, onClose}: DedicationDialogProps) {
  if (!open) return null;
  const year = new Date().getFullYear();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dedication-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] p-7 text-center relative shadow-2xl overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: 'url("/assets/islamic-pattern.svg")',
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />
        <div className="relative z-10">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup persembahan"
            className="absolute -top-3 -right-3 p-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mx-auto w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold)] grid place-items-center">
            <Heart className="w-5 h-5" />
          </div>

          <p className="mt-5 text-[11px] font-medium text-[var(--muted)]">Sebuah persembahan</p>
          <h2
            id="dedication-modal-title"
            className="mt-2 font-display text-[30px] leading-tight text-[var(--text)]"
          >
            Untuk Ayah dan Ibu,
            <br />
            <em className="italic font-normal text-[var(--mint)]">dengan cinta.</em>
          </h2>

          <div className="mt-4 space-y-3 text-[14px] text-[var(--muted)] leading-relaxed">
            <p>
              Ruang Ramadan ini dipersembahkan untuk kedua orang tua, dengan cinta, terima kasih, dan
              doa.
            </p>
            <p className="text-[var(--text)] italic">
              “Ya Allah, ampunilah kedua orang tua kami, limpahkan rahmat-Mu, dan muliakan mereka
              dalam kasih sayang-Mu.”
            </p>
            <p className="text-[13px]">
              Semoga setiap pengunjung dianugerahi kesehatan, ketenangan hati, dan keberkahan dalam
              menjalankan ibadah.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[14px] hover:opacity-90 transition-opacity"
          >
            <span>Lanjut ke Ruang Ramadan</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="mt-5 pt-3 border-t border-[var(--line)] text-[11px] text-[var(--muted)]">
            @ {year} | Aed Studio Creative
          </p>
        </div>
      </div>
    </div>
  );
}
