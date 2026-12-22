import {Download, Menu, Moon, MoonStar, Sun} from 'lucide-react';
import {ThemeMode} from '../types/ramadan';

interface TopBarProps {
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onOpenMenu: () => void;
  onBrandClick: () => void;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
}

export function TopBar({
  theme,
  onChangeTheme,
  onOpenMenu,
  onBrandClick,
  canInstallPWA,
  onInstallPWA,
}: TopBarProps) {
  return (
    <header className="relative z-20 flex items-center justify-between gap-4 py-4 md:py-5 border-b border-[var(--line)]">
      {/* Zone 1: Brand wordmark on mobile / Theme switch on desktop matching Ruang Ramadan */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBrandClick}
          className="lg:hidden flex items-center gap-2 font-brand text-[18px] font-semibold text-[var(--text)] whitespace-nowrap shrink-0"
        >
          <MoonStar className="w-5 h-5 text-[var(--mint)]" />
          <span>
            Ruang <span className="text-[var(--mint)]">Ramadan</span>
          </span>
          <span className="text-[var(--gold)] text-[12px] leading-none" aria-hidden="true">✦</span>
        </button>

        <div
          className="hidden lg:inline-flex items-center p-1 rounded-xl border border-[var(--line)] bg-[var(--panel)]"
          role="group"
          aria-label="Mode tampilan"
        >
          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            aria-pressed={theme === 'light'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              theme === 'light'
                ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Siang</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            aria-pressed={theme === 'dark'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              theme === 'dark'
                ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Malam</span>
          </button>
        </div>
      </div>

      {/* Zone 2: Quiet caption on desktop */}
      <span className="hidden md:block text-[13px] text-[var(--muted)] whitespace-nowrap shrink-0">
        Satu ruang untuk Ramadanmu.
      </span>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={theme === 'dark' ? 'Beralih ke mode siang' : 'Beralih ke mode malam'}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-[var(--gold)]" /> : <Moon className="w-4 h-4 text-[var(--mint)]" />}
        </button>

        {canInstallPWA && (
          <button
            type="button"
            onClick={onInstallPWA}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-medium bg-[var(--active-bg)] text-[var(--mint)] border border-[var(--line-strong)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pasang</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Buka menu"
          aria-haspopup="dialog"
          className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--mint)] hover:border-[var(--line-strong)] transition-colors shrink-0"
        >
          <Menu className="w-[18px] h-[18px]" strokeWidth={2.2} />
        </button>
      </div>
    </header>
  );
}
