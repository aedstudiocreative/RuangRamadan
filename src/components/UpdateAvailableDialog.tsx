import {useState} from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  formatBuildDate,
  formatBytes,
  isAllowedUpdateUrl,
  openExternalUpdateUrl,
  UpdateCheckResult,
} from '../services/updateService';

interface UpdateAvailableDialogProps {
  open: boolean;
  result: UpdateCheckResult | null;
  checking: boolean;
  pwaUpdateReady: boolean;
  onClose: () => void;
  onDismissBuild: () => void;
  onRecheck: () => void;
  onReloadPwa: () => void;
}

export function UpdateAvailableDialog({
  open,
  result,
  checking,
  pwaUpdateReady,
  onClose,
  onDismissBuild,
  onRecheck,
  onReloadPwa,
}: UpdateAvailableDialogProps) {
  const [copiedSha, setCopiedSha] = useState(false);

  if (!open) return null;

  const latest = result?.latest || null;
  const installed = result?.installed;
  const isOfficialDownload = Boolean(latest && isAllowedUpdateUrl(latest.downloadUrl));
  const isDirectApk =
    Boolean(isOfficialDownload && latest && latest.source !== 'actions' && /\.apk(\?|$)/i.test(latest.downloadUrl));
  const sizeLabel = formatBytes(latest?.apkSizeBytes);
  const dateLabel = formatBuildDate(latest?.builtAt);

  const handleCopySha = async () => {
    if (!latest?.sha256) return;
    try {
      await navigator.clipboard.writeText(latest.sha256);
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-white/75 dark:bg-[#071718]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] shadow-2xl relative max-h-[90vh] overflow-hidden flex flex-col">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.07]"
          style={{
            backgroundImage: `url("${import.meta.env.BASE_URL}assets/islamic-pattern.svg")`,
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-0 right-0 w-52 h-52 pointer-events-none opacity-25"
          style={{
            background: 'radial-gradient(circle at top right, var(--active-bg) 0%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 p-5 sm:p-6 overflow-y-auto space-y-4">
          {/* Header */}
          <div className="flex items-start gap-3">
            <span className="grid place-items-center w-11 h-11 rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] text-[var(--mint)] shrink-0">
              {result?.hasUpdate || pwaUpdateReady ? (
                <Sparkles className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[var(--mint)]">
                {pwaUpdateReady
                  ? 'Versi Web Baru Siap'
                  : result?.hasUpdate
                    ? 'Build Terbaru Tersedia'
                    : 'Status Pembaruan Aplikasi'}
              </p>
              <h2
                id="update-dialog-title"
                className="font-display text-[24px] font-bold leading-tight text-[var(--text)] mt-0.5"
              >
                {pwaUpdateReady
                  ? 'Perbarui Tampilan Web'
                  : result?.hasUpdate
                    ? 'Pembaruan Ruang Ramadan'
                    : 'Cek Update Build Terakhir'}
              </h2>
            </div>
          </div>

          {pwaUpdateReady && (
            <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--active-bg)] p-3.5 space-y-2.5">
              <p className="text-[12.5px] font-semibold text-[var(--text)] leading-relaxed">
                Versi terbaru aplikasi web/PWA sudah selesai diunduh di latar belakang. Muat ulang
                untuk langsung memakai pembaruan terbaru.
              </p>
              <button
                type="button"
                onClick={onReloadPwa}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-bold text-[13px] hover:opacity-90 transition-opacity"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Muat Ulang Sekarang</span>
              </button>
            </div>
          )}

          {/* Error state */}
          {result?.error && !latest && (
            <p className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-amber-800 dark:text-amber-300 leading-relaxed">
              {result.error}
            </p>
          )}

          {/* Version comparison */}
          {latest && installed && (
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[var(--muted)]">Terpasang</p>
                  <p className="font-mono-num text-[14px] font-bold text-[var(--text)] truncate">
                    v{installed.versionName}
                    {installed.versionCode > 0 ? ` (#${installed.versionCode})` : ''}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--gold)] shrink-0" />
                <div className="min-w-0 text-right">
                  <p className="text-[11px] font-semibold text-[var(--mint)]">Build Terbaru</p>
                  <p className="font-mono-num text-[14px] font-bold text-[var(--mint)] truncate">
                    v{latest.versionName}
                    {latest.versionCode > 0 ? ` (#${latest.versionCode})` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold text-[var(--muted)] pt-2 border-t border-[var(--line)]">
                {dateLabel && <span>{dateLabel}</span>}
                {sizeLabel && <span>Ukuran: {sizeLabel}</span>}
                {latest.commitSha && <span className="font-mono-num">Commit {latest.commitSha}</span>}
              </div>

              {(latest.commitMessage || latest.notes) && (
                <p className="text-[12px] font-medium text-[var(--text)]/90 leading-relaxed whitespace-pre-line">
                  {latest.commitMessage || latest.notes}
                </p>
              )}

              {latest.signingMode === 'secret' && (
                <p className="inline-flex items-start gap-1.5 text-[11.5px] font-semibold text-[var(--mint)] leading-snug">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Bertanda tangan permanen — bisa dipasang langsung menimpa versi lama tanpa
                    uninstall.
                  </span>
                </p>
              )}

              {latest.sha256 && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2.5 py-2">
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-semibold text-[var(--muted)]">
                      Verifikasi SHA-256
                    </p>
                    <p className="font-mono-num text-[11px] font-bold text-[var(--text)] truncate">
                      {latest.sha256.slice(0, 16)}…{latest.sha256.slice(-8)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySha}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
                  >
                    {copiedSha ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--mint)]" />
                        <span>Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {!result?.hasUpdate && latest && !pwaUpdateReady && (
            <p className="text-[12.5px] font-semibold text-[var(--muted)] leading-relaxed text-center">
              {installed?.isNativeAndroid
                ? 'Aplikasi APK Anda sudah menggunakan hasil build terakhir.'
                : 'Anda juga dapat mengunduh APK hasil build terakhir dari tautan di bawah.'}
            </p>
          )}

          {/* Action buttons */}
          <div className="space-y-2">
            {latest && isOfficialDownload && (
              <button
                type="button"
                onClick={() => openExternalUpdateUrl(latest.downloadUrl)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-bold text-[13.5px] hover:opacity-90 transition-opacity"
              >
                {isDirectApk ? (
                  <Download className="w-4 h-4" />
                ) : (
                  <ExternalLink className="w-4 h-4" />
                )}
                <span>
                  {isDirectApk ? 'Unduh APK Build Terbaru' : 'Buka Hasil Build Terbaru'}
                </span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onRecheck}
                disabled={checking}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12.5px] font-bold text-[var(--text)] hover:border-[var(--line-strong)] disabled:opacity-60 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Memeriksa...' : 'Cek Ulang'}</span>
              </button>

              {result?.hasUpdate ? (
                <button
                  type="button"
                  onClick={onDismissBuild}
                  className="py-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12.5px] font-bold text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
                >
                  Nanti
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[12.5px] font-bold text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
                >
                  Tutup
                </button>
              )}
            </div>

            {latest && latest.releaseUrl !== latest.downloadUrl && (
              <button
                type="button"
                onClick={() => openExternalUpdateUrl(latest.releaseUrl)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[11.5px] font-semibold text-[var(--muted)] hover:text-[var(--mint)] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Lihat halaman rilis GitHub</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
