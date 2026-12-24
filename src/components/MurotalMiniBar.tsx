import {Headphones, Loader2, Pause, Play, ShieldCheck, SkipBack, SkipForward, Square} from 'lucide-react';
import {
  MurotalState,
  stepMurotal,
  stopMurotal,
  toggleMurotal,
} from '../services/murotalService';

interface MurotalMiniBarProps {
  visible: boolean;
  state: MurotalState;
  onOpenMurotal: () => void;
}

export function MurotalMiniBar({visible, state, onOpenMurotal}: MurotalMiniBarProps) {
  if (!visible || !state.active) return null;

  return (
    <div
      role="region"
      aria-label="Pemutar mini Murotal dan Ruqyah"
      className="fixed bottom-[calc(68px+max(env(safe-area-inset-bottom,0px),var(--native-inset-bottom,0px)))] lg:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(94vw,460px)] rounded-2xl border border-[var(--line-strong)] bg-[var(--panel-solid)]/95 backdrop-blur-md shadow-2xl px-3 py-2.5"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMurotal}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
          aria-label="Buka halaman Murotal"
        >
          <span className="grid place-items-center w-9 h-9 rounded-xl border border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold)] shrink-0">
            {state.mode === 'ruqyah' ? (
              <ShieldCheck className="w-4 h-4" />
            ) : (
              <Headphones className="w-4 h-4" />
            )}
          </span>
          <span className="min-w-0 block">
            <span className="block text-[12px] font-bold text-[var(--text)] truncate leading-tight">
              {state.title}
            </span>
            <span className="block text-[11px] text-[var(--muted)] truncate mt-0.5 leading-tight">
              {state.badge} · {state.reciterName}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => stepMurotal(-1)}
            aria-label="Ayat sebelumnya"
            className="w-8 h-8 rounded-lg border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--text)] grid place-items-center hover:border-[var(--line-strong)]"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleMurotal}
            aria-label={state.playing ? 'Jeda' : 'Putar'}
            className="w-9 h-8 rounded-lg bg-[var(--mint)] text-white dark:text-[#071718] grid place-items-center hover:opacity-90"
          >
            {state.loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : state.playing ? (
              <Pause className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => stepMurotal(1)}
            aria-label="Ayat berikutnya"
            className="w-8 h-8 rounded-lg border border-[var(--line)] bg-[var(--bg-elevated)] text-[var(--text)] grid place-items-center hover:border-[var(--line-strong)]"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={stopMurotal}
            aria-label="Hentikan murotal"
            title="Hentikan"
            className="w-8 h-8 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400 grid place-items-center hover:bg-rose-500/20"
          >
            <Square className="w-3 h-3 fill-current" />
          </button>
        </div>
      </div>
    </div>
  );
}
