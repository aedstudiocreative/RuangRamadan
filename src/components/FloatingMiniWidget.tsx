import {useState} from 'react';
import {Maximize2, Minimize2, X} from 'lucide-react';
import {CountdownSummary} from '../hooks/useClockAndCountdown';
import {LocationState} from '../types/ramadan';

interface FloatingMiniWidgetProps {
  countdown: CountdownSummary;
  location: LocationState;
  onClose: () => void;
  onExpandToWidgetTab: () => void;
}

export function FloatingMiniWidget({
  countdown,
  location,
  onClose,
  onExpandToWidgetTab,
}: FloatingMiniWidgetProps) {
  const [compact, setCompact] = useState(false);

  return (
    <div
      className="fixed bottom-[70px] lg:bottom-5 right-3 sm:right-5 z-50 ramadan-panel rounded-2xl border border-[var(--line-strong)] shadow-2xl overflow-hidden w-[264px] max-w-[calc(100vw-24px)]"
      role="complementary"
      aria-label="Widget hitung mundur real-time"
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[var(--line)] bg-[var(--active-bg)]/65">
        <span className="text-[11px] font-medium text-[var(--mint)] truncate">
          {location.label}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCompact((v) => !v)}
            aria-label={compact ? 'Perbesar widget' : 'Perkecil widget'}
            className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--text)]"
          >
            {compact ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup widget mini"
            className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-3.5 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] text-[var(--gold)] font-medium">
            {countdown.isFastingHours ? 'Berbuka dalam' : 'Imsak dalam'}
          </span>
          <span className="font-mono-num text-[11px] text-[var(--muted)]">
            {countdown.clockText}
          </span>
        </div>
        <div className="mt-0.5 font-mono-num text-[26px] font-semibold leading-tight text-[var(--text)]">
          {countdown.fastRemainingFormatted}
        </div>

        {!compact && (
          <div className="mt-2.5 pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2 text-[11px]">
            <span className="text-[var(--muted)] truncate">
              {countdown.nextPrayerLabel}{' '}
              <strong className="font-mono-num text-[var(--text)]">
                {countdown.nextPrayerTime}
              </strong>
            </span>
            <button
              type="button"
              onClick={onExpandToWidgetTab}
              className="text-[var(--mint)] font-medium hover:underline whitespace-nowrap shrink-0"
            >
              Atur widget
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
