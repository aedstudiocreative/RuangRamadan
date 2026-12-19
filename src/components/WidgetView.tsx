import {useState} from 'react';
import {
  Check,
  Download,
  ExternalLink,
  PictureInPicture2,
  Share2,
  Smartphone,
} from 'lucide-react';
import {CountdownSummary} from '../hooks/useClockAndCountdown';
import {DailyPrayerTimes, LocationState} from '../types/ramadan';

interface WidgetViewProps {
  countdown: CountdownSummary;
  todaySchedule: DailyPrayerTimes | null;
  location: LocationState;
  tzLabel: string;
  hijriText: string;
  gregorianText: string;
  miniWidgetOpen: boolean;
  onToggleMiniWidget: () => void;
  canInstallPWA: boolean;
  isInstalledPWA: boolean;
  isIOS: boolean;
  onInstallPWA: () => void;
  onToast: (msg: string) => void;
}

type WidgetLayout = 'ringkas' | 'lengkap' | 'fokus';

export function WidgetView({
  countdown,
  todaySchedule,
  location,
  tzLabel,
  hijriText,
  gregorianText,
  miniWidgetOpen,
  onToggleMiniWidget,
  canInstallPWA,
  isInstalledPWA,
  isIOS,
  onInstallPWA,
  onToast,
}: WidgetViewProps) {
  const [layout, setLayout] = useState<WidgetLayout>('lengkap');
  const [copied, setCopied] = useState(false);

  const openDocumentPiP = async () => {
    const pipApi = (window as unknown as {
      documentPictureInPicture?: {
        requestWindow: (opts: {width: number; height: number}) => Promise<Window>;
      };
    }).documentPictureInPicture;

    if (!pipApi) {
      if (!miniWidgetOpen) onToggleMiniWidget();
      onToast('Widget mengambang di dalam aplikasi diaktifkan (PiP jendela hanya didukung Chrome/Edge desktop).');
      return;
    }

    try {
      const pipWin = await pipApi.requestWindow({width: 310, height: 170});
      pipWin.document.head.innerHTML = `
        <title>Widget Ruang Ramadan</title>
        <style>
          body { margin:0; font-family: system-ui, sans-serif; background:#071718; color:#f0f7f5; display:flex; align-items:center; justify-content:center; height:100vh; padding:12px; box-sizing:border-box; }
          .card { width:100%; border:1px solid rgba(147,229,206,.28); border-radius:18px; padding:14px 16px; background:linear-gradient(145deg,#133534,#08191a); }
          .top { display:flex; justify-content:space-between; font-size:11px; color:#93e5ce; margin-bottom:6px; }
          .label { font-size:11px; color:#ddc68e; margin-bottom:2px; }
          .time { font-size:32px; font-weight:700; font-variant-numeric:tabular-nums; letter-spacing:-0.02em; }
          .foot { margin-top:8px; padding-top:8px; border-top:1px solid rgba(147,229,206,.15); font-size:11px; color:#9db5b4; display:flex; justify-content:space-between; }
        </style>
      `;
      pipWin.document.body.innerHTML = `
        <div class="card">
          <div class="top"><span>${location.label}</span><span id="clk">${countdown.clockText}</span></div>
          <div class="label">${countdown.isFastingHours ? 'Berbuka dalam' : 'Imsak dalam'}</div>
          <div class="time" id="cd">${countdown.fastRemainingFormatted}</div>
          <div class="foot"><span>${countdown.nextPrayerLabel}</span><span>${countdown.nextPrayerTime} ${tzLabel}</span></div>
        </div>
      `;
      const updateTimer = pipWin.setInterval(() => {
        const clkEl = pipWin.document.getElementById('clk');
        const cdEl = pipWin.document.getElementById('cd');
        const now = new Date();
        if (clkEl) clkEl.textContent = now.toLocaleTimeString('id-ID', {hour12: false});
        if (cdEl && todaySchedule) {
          const targetStr = countdown.isFastingHours ? todaySchedule.maghrib : todaySchedule.imsak;
          const m = targetStr.match(/^(\d{2}):(\d{2})$/);
          if (m) {
            const targetSec = Number(m[1]) * 3600 + Number(m[2]) * 60;
            const curSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
            let diff = targetSec - curSec;
            if (diff < 0) diff += 86400;
            const hh = String(Math.floor(diff / 3600)).padStart(2, '0');
            const mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
            const ss = String(diff % 60).padStart(2, '0');
            cdEl.textContent = `${hh}:${mm}:${ss}`;
          }
        }
      }, 1000);
      pipWin.addEventListener('pagehide', () => pipWin.clearInterval(updateTimer));
      onToast('Widget Picture-in-Picture dibuka.');
    } catch {
      if (!miniWidgetOpen) onToggleMiniWidget();
    }
  };

  const shareTodaySchedule = async () => {
    const summary = [
      `Jadwal Imsakiyah & Sholat — ${location.label} (${tzLabel})`,
      `${gregorianText} · ${hijriText}`,
      todaySchedule
        ? `Imsak ${todaySchedule.imsak} · Subuh ${todaySchedule.subuh} · Dzuhur ${todaySchedule.dzuhur} · Ashar ${todaySchedule.ashar} · Maghrib ${todaySchedule.maghrib} · Isya ${todaySchedule.isya}`
        : '',
      `${countdown.isFastingHours ? 'Berbuka' : 'Imsak'} dalam: ${countdown.fastRemainingFormatted}`,
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.share) {
      try {
        await navigator.share({title: 'Ruang Ramadan', text: summary});
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      onToast('Ringkasan jadwal hari ini disalin.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast('Tidak dapat menyalin ringkasan.');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 view-enter">
      <div>
        <p className="text-[12px] font-medium text-[var(--mint)]">Widget real-time &amp; layar utama</p>
        <h1 className="mt-1 font-display text-[32px] sm:text-[40px] leading-[1.12] text-[var(--text)]">
          Selalu terlihat.
          <br />
          <em className="italic font-normal text-[var(--mint)]">Setiap detik.</em>
        </h1>
        <p className="mt-2.5 text-[14px] text-[var(--muted)] max-w-xl">
          Pilih gaya widget real-time, aktifkan mode mengambang, atau pasang Ruang Ramadan langsung ke layar utama ponsel Anda.
        </p>
      </div>

      {/* Layout switcher */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--line)] bg-[var(--panel)]">
        {([
          {id: 'ringkas', label: 'Ringkas 2×1'},
          {id: 'lengkap', label: 'Lengkap 4×2'},
          {id: 'fokus', label: 'Fokus Berbuka'},
        ] as const).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLayout(opt.id)}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
              layout === opt.id
                ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Live real-time widget preview */}
      <section className="rounded-3xl border border-dashed border-[var(--line-strong)] bg-[var(--bg-elevated)] p-5 sm:p-8 flex items-center justify-center">
        {layout === 'ringkas' && (
          <div className="w-full max-w-[330px] rounded-3xl border border-[var(--line-strong)] bg-white/25 dark:bg-gradient-to-br dark:from-[#123836]/80 dark:to-[#071718]/80 text-[var(--text)] dark:text-[#f0f7f5] p-5 shadow-xl">
            <div className="flex items-center justify-between text-[11px] text-[var(--mint)] dark:text-[#93e5ce]">
              <span className="truncate">{location.label}</span>
              <span className="font-mono-num">{countdown.clockText}</span>
            </div>
            <p className="mt-3 text-[11px] text-[var(--gold)] dark:text-[#ddc68e]">
              {countdown.isFastingHours ? 'Berbuka dalam' : 'Imsak dalam'}
            </p>
            <div className="font-mono-num text-[34px] font-semibold leading-tight">
              {countdown.fastRemainingFormatted}
            </div>
            <p className="mt-2 text-[11px] text-[var(--muted)] dark:text-[#9db5b4]">
              {countdown.nextPrayerLabel} · <strong className="font-mono-num text-[var(--text)] dark:text-[#f0f7f5]">{countdown.nextPrayerTime}</strong> {tzLabel}
            </p>
          </div>
        )}

        {layout === 'lengkap' && (
          <div className="w-full max-w-[460px] rounded-3xl border border-[var(--line-strong)] bg-white/25 dark:bg-gradient-to-br dark:from-[#123836]/80 dark:via-[#0c2627]/80 dark:to-[#071718]/80 text-[var(--text)] dark:text-[#f0f7f5] p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-semibold text-[var(--mint)] dark:text-[#93e5ce]">{location.label}</p>
                <p className="text-[11px] text-[var(--muted)] dark:text-[#9db5b4] mt-0.5">{hijriText} · {tzLabel}</p>
              </div>
              <span className="font-mono-num text-[14px] text-[var(--text)] dark:text-[#f0f7f5]">{countdown.clockText}</span>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] text-[var(--gold)] dark:text-[#ddc68e]">
                  {countdown.isFastingHours ? 'Menuju Berbuka (Maghrib)' : 'Menuju Imsak'}
                </p>
                <div className="font-mono-num text-[36px] font-semibold leading-none mt-1">
                  {countdown.fastRemainingFormatted}
                </div>
              </div>
              <span className="font-mono-num text-[12px] text-[var(--mint)] dark:text-[#93e5ce]">
                {Math.round(countdown.fastProgressPct)}%
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 pt-3 border-t border-[var(--line)] dark:border-white/10 text-center">
              {[
                {label: 'Subuh', time: todaySchedule?.subuh},
                {label: 'Dzuhur', time: todaySchedule?.dzuhur},
                {label: 'Ashar', time: todaySchedule?.ashar},
                {label: 'Maghrib', time: todaySchedule?.maghrib},
                {label: 'Isya', time: todaySchedule?.isya},
              ].map((p) => (
                <div key={p.label}>
                  <span className="block text-[10px] text-[var(--muted)] dark:text-[#9db5b4]">{p.label}</span>
                  <span className="block font-mono-num text-[12px] font-semibold text-[var(--text)] dark:text-[#f0f7f5] mt-0.5">
                    {p.time || '--:--'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {layout === 'fokus' && (
          <div className="w-full max-w-[300px] aspect-square rounded-full border-2 border-[var(--gold)]/45 bg-white/25 dark:bg-gradient-to-b dark:from-[#133b37]/80 dark:to-[#071718]/80 text-[var(--text)] dark:text-[#f0f7f5] shadow-xl flex flex-col items-center justify-center text-center p-6">
            <p className="text-[11px] text-[var(--mint)] dark:text-[#93e5ce]">{location.label}</p>
            <p className="mt-3 text-[12px] text-[var(--gold)] dark:text-[#ddc68e]">
              {countdown.isFastingHours ? 'Berbuka Puasa' : 'Waktu Imsak'}
            </p>
            <div className="mt-1 font-mono-num text-[38px] font-semibold leading-none">
              {countdown.fastRemainingFormatted}
            </div>
            <p className="mt-3 font-mono-num text-[12px] text-[var(--muted)] dark:text-[#9db5b4]">
              Target {countdown.fastTargetTime} {tzLabel}
            </p>
          </div>
        )}
      </section>

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onToggleMiniWidget}
          className="ramadan-panel-interactive rounded-2xl p-4 text-left flex items-center gap-3"
        >
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--active-bg)] text-[var(--mint)] shrink-0">
            <PictureInPicture2 className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[var(--text)]">
              {miniWidgetOpen ? 'Matikan mengambang' : 'Widget mengambang'}
            </span>
            <span className="block text-[11px] text-[var(--muted)]">Selalu tampil di sudut</span>
          </span>
        </button>

        <button
          type="button"
          onClick={openDocumentPiP}
          className="ramadan-panel-interactive rounded-2xl p-4 text-left flex items-center gap-3"
        >
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--gold-soft)] text-[var(--gold)] shrink-0">
            <ExternalLink className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[var(--text)]">
              Jendela melayang (PiP)
            </span>
            <span className="block text-[11px] text-[var(--muted)]">Di atas tab &amp; jendela lain</span>
          </span>
        </button>

        <button
          type="button"
          onClick={shareTodaySchedule}
          className="ramadan-panel-interactive rounded-2xl p-4 text-left flex items-center gap-3"
        >
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--line)] text-[var(--text)] shrink-0">
            {copied ? <Check className="w-5 h-5 text-[var(--mint)]" /> : <Share2 className="w-5 h-5" />}
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-[var(--text)]">
              {copied ? 'Jadwal disalin' : 'Bagikan jadwal'}
            </span>
            <span className="block text-[11px] text-[var(--muted)]">Kirim ringkasan hari ini</span>
          </span>
        </button>
      </div>

      {/* Add to Home Screen (PWA) Guide */}
      <section className="ramadan-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="grid place-items-center w-11 h-11 rounded-2xl bg-[var(--active-bg)] border border-[var(--line-strong)] text-[var(--mint)] shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-semibold text-[var(--text)]">
                Pasang ke layar utama ponsel
              </h2>
              <p className="text-[13px] text-[var(--muted)] mt-0.5 leading-snug">
                {isInstalledPWA
                  ? 'Ruang Ramadan sudah terpasang di layar utama perangkat ini.'
                  : 'Buka sekali ketuk dari layar utama seperti aplikasi native dengan mode offline & pintasan Jadwal / Widget.'}
              </p>
            </div>
          </div>

          {canInstallPWA && !isInstalledPWA && (
            <button
              type="button"
              onClick={onInstallPWA}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[13px] hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Pasang sekarang</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)] text-[13px] text-[var(--muted)] leading-relaxed">
          <div>
            <p className="font-semibold text-[var(--text)] mb-1">Android (Chrome / Edge)</p>
            <p>
              Ketuk menu titik tiga di pojok kanan atas browser lalu pilih{' '}
              <strong className="text-[var(--text)]">Tambahkan ke layar utama / Instal aplikasi</strong>.
              Tekan lama ikon aplikasi untuk akses cepat ke Jadwal &amp; Widget.
            </p>
          </div>
          <div>
            <p className="font-semibold text-[var(--text)] mb-1">
              iPhone / iPad (Safari){isIOS ? ' — Perangkat Anda' : ''}
            </p>
            <p>
              Ketuk tombol <strong className="text-[var(--text)]">Bagikan (Share)</strong> di bilah bawah
              Safari, gulir ke bawah, lalu pilih{' '}
              <strong className="text-[var(--text)]">Tambahkan ke Layar Utama</strong>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
