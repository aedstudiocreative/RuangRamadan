import {Bell, BellOff, MapPin, PictureInPicture2} from 'lucide-react';
import {CountdownSummary} from '../hooks/useClockAndCountdown';
import {LocationState} from '../types/ramadan';

interface IftarCountdownWidgetProps {
  countdown: CountdownSummary;
  location: LocationState;
  tzLabel: string;
  notificationsEnabled: boolean;
  loading: boolean;
  onOpenSchedule: () => void;
  onToggleMiniWidget: () => void;
  miniWidgetOpen: boolean;
}

export function IftarCountdownWidget({
  countdown,
  location,
  tzLabel,
  notificationsEnabled,
  loading,
  onOpenSchedule,
  onToggleMiniWidget,
  miniWidgetOpen,
}: IftarCountdownWidgetProps) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - countdown.fastProgressPct / 100);

  return (
    <section
      className="ramadan-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden"
      aria-label="Hitung mundur waktu berbuka dan sholat"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5 text-[var(--mint)] font-medium">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-[200px]">{location.label}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{tzLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[var(--text)]">{countdown.clockText}</span>
          </div>

          <p className="mt-4 text-[13px] font-medium text-[var(--gold)]">
            {countdown.isFastingHours
              ? 'Menuju waktu berbuka puasa (Maghrib)'
              : 'Menuju waktu imsak & sahur'}
          </p>

          <div
            className="mt-1.5 font-mono-num text-[42px] sm:text-[54px] font-semibold tracking-tight leading-none text-[var(--text)]"
            aria-live="polite"
          >
            {loading ? '--:--:--' : countdown.fastRemainingFormatted}
          </div>

          <p className="mt-3 text-[13px] text-[var(--muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              {countdown.isFastingHours ? 'Maghrib hari ini' : 'Imsak berikutnya'}{' '}
              <strong className="font-mono-num text-[var(--text)] font-semibold">
                {countdown.fastTargetTime}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Salat berikutnya:{' '}
              <strong className="text-[var(--mint)] font-medium">
                {countdown.nextPrayerLabel}
              </strong>{' '}
              <span className="font-mono-num">{countdown.nextPrayerTime}</span>
            </span>
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenSchedule}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-medium bg-[var(--active-bg)] text-[var(--mint)] border border-[var(--line-strong)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {notificationsEnabled ? (
                <Bell className="w-4 h-4" />
              ) : (
                <BellOff className="w-4 h-4" />
              )}
              <span>{notificationsEnabled ? 'Pengingat aktif' : 'Atur lokasi & adzan'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMiniWidget}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] font-medium border border-[var(--line)] text-[var(--text)] hover:bg-[var(--panel-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              <PictureInPicture2 className="w-4 h-4 text-[var(--gold)]" />
              <span>{miniWidgetOpen ? 'Tutup widget mini' : 'Widget mengambang'}</span>
            </button>
          </div>
        </div>

        {/* Circular fasting / night progress ring */}
        <div className="flex sm:flex-col items-center justify-center gap-3 shrink-0">
          <div className="relative w-[136px] h-[136px]">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 136 136" aria-hidden="true">
              <circle
                cx="68"
                cy="68"
                r={radius}
                stroke="var(--line-strong)"
                strokeOpacity="0.45"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="68"
                cy="68"
                r={radius}
                stroke={countdown.isFastingHours ? 'var(--gold)' : 'var(--mint)'}
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)'}}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
              <span className="font-mono-num text-[24px] font-semibold text-[var(--text)] leading-none">
                {Math.round(countdown.fastProgressPct)}%
              </span>
              <span className="mt-1.5 text-[11px] text-[var(--muted)] leading-tight">
                {countdown.isFastingHours ? 'Progres puasa' : 'Progres malam'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
