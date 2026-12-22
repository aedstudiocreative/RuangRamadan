import {LogOut, X} from 'lucide-react';

interface ExitConfirmDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirmExit: () => void;
}

export function ExitConfirmDialog({open, onCancel, onConfirmExit}: ExitConfirmDialogProps) {
  if (!open) return null;

  const year = new Date().getFullYear();

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-sm rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] p-6 text-center relative shadow-2xl overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: `url("${import.meta.env.BASE_URL}assets/islamic-pattern.svg")`,
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Batal keluar"
            className="absolute -top-2 -right-2 p-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mx-auto w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold)] grid place-items-center">
            <LogOut className="w-5 h-5" />
          </div>

          <h2
            id="exit-confirm-title"
            className="mt-4 font-display text-[24px] leading-snug text-[var(--text)]"
          >
            Keluar dari aplikasi?
          </h2>
          <p className="mt-2 text-[13px] text-[var(--muted)] leading-relaxed">
            Alarm pengingat adzan yang sudah aktif akan tetap berjalan di latar belakang Android.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="py-2.5 px-4 rounded-xl border border-[var(--line-strong)] bg-[var(--panel)] text-[var(--text)] text-[14px] font-medium hover:bg-[var(--panel-hover)] transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirmExit}
              className="py-2.5 px-4 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] text-[14px] font-semibold hover:opacity-90 transition-opacity"
            >
              Keluar
            </button>
          </div>

          <p className="mt-5 pt-3 border-t border-[var(--line)] text-[11px] text-[var(--muted)]">
            @ {year} | Aed Studio Creative
          </p>
        </div>
      </div>
    </div>
  );
}
