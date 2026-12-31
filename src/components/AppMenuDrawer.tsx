import {
  Bell,
  BellOff,
  BookOpen,
  ChevronRight,
  ExternalLink,
  FileText,
  Info,
  Mail,
  MoonStar,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

export type InfoPageType = 'guide' | 'terms' | 'privacy';

interface AppMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  notifEnabled: boolean;
  activeNotifCount: number;
  sahurEnabled?: boolean;
  sahurTime?: string;
  hasUpdate?: boolean;
  pwaUpdateReady?: boolean;
  installedVersionLabel?: string;
  onOpenNotifSettings: () => void;
  onOpenAbout: () => void;
  onOpenInfoPage: (page: InfoPageType) => void;
  onOpenUpdateCheck: () => void;
}

function FacebookIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M17 2h-3a5 5 0 0 0-5 5v3H6v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function XTwitterIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 4h4.5L20 20h-4.5L4 4z" />
      <path d="M19.5 4L13.3 11.1" />
      <path d="M10.7 13.1L4.5 20" />
    </svg>
  );
}

function TelegramIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21.5 3.5L2.5 10.7l7.2 2.6 2.7 7.2 9.1-17z" />
      <path d="M9.7 13.3l11.8-9.8" />
    </svg>
  );
}

const SOCIAL_ITEMS = [
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://facebook.com/aedkacrut',
    Icon: FacebookIcon,
  },
  {
    id: 'x',
    label: 'X / Twitter',
    href: 'https://x.com/AedKacrut',
    Icon: XTwitterIcon,
  },
  {
    id: 'telegram',
    label: 'Telegram',
    href: 'https://t.me/aedkacrut',
    Icon: TelegramIcon,
  },
];

interface MenuRowProps {
  label: string;
  desc: string;
  Icon: typeof Info;
  badge?: string;
  onClick: () => void;
}

function MenuRow({label, desc, Icon, badge, onClick}: MenuRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)] hover:border-[var(--line-strong)] hover:bg-[var(--bg-elevated)] text-left transition-colors"
    >
      <span className="w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--active-bg)] text-[var(--mint)] grid place-items-center shrink-0">
        <Icon className="w-[17px] h-[17px]" strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-[13.5px] font-bold text-[var(--text)] leading-snug truncate">
            {label}
          </span>
          {badge && (
            <span className="text-[10px] font-bold text-[var(--mint)] bg-[var(--active-bg)] px-1.5 py-0.5 rounded-md border border-[var(--line)] shrink-0">
              {badge}
            </span>
          )}
        </span>
        <span className="block text-[11px] font-semibold text-[var(--muted)] leading-snug mt-0.5 truncate">
          {desc}
        </span>
      </span>
      <ChevronRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
    </button>
  );
}

export function AppMenuDrawer({
  open,
  onClose,
  notifEnabled,
  activeNotifCount,
  sahurEnabled = false,
  sahurTime = '03:30',
  hasUpdate = false,
  pwaUpdateReady = false,
  installedVersionLabel = 'v2.0.0',
  onOpenNotifSettings,
  onOpenAbout,
  onOpenInfoPage,
  onOpenUpdateCheck,
}: AppMenuDrawerProps) {
  if (!open) return null;

  const year = new Date().getFullYear();

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-white/70 dark:bg-[#071718]/75"
      role="dialog"
      aria-modal="true"
      aria-label="Menu aplikasi"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="relative w-full max-w-[344px] h-full border-l border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] shadow-2xl flex flex-col overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: `url("${import.meta.env.BASE_URL}assets/islamic-pattern.svg")`,
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute top-0 right-0 w-56 h-56 pointer-events-none opacity-25"
          style={{
            background: 'radial-gradient(circle at top right, var(--active-bg) 0%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col h-full pt-safe pb-safe">
          {/* Header */}
          <div className="px-5 pt-5 pb-4 border-b border-[var(--line)]">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--gold)]">
              Menu
            </p>
            <h2 className="mt-1 font-brand text-[24px] font-bold text-[var(--text)] flex items-center gap-2 leading-tight">
              <MoonStar className="w-5 h-5 text-[var(--mint)] shrink-0" />
              <span>
                Ruang <span className="text-[var(--mint)]">Ramadan</span>
              </span>
              <span className="text-[var(--gold)] text-[14px] leading-none" aria-hidden="true">
                ✦
              </span>
            </h2>
          </div>

          {/* Scrollable grouped sections */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {/* 1. Pengaturan */}
            <section aria-labelledby="menu-settings-heading" className="space-y-2">
              <h3
                id="menu-settings-heading"
                className="px-1 text-[11px] font-bold uppercase tracking-wide text-[var(--gold)]"
              >
                Pengaturan
              </h3>
              <MenuRow
                label="Pengaturan Notifikasi"
                desc={
                  notifEnabled && sahurEnabled
                    ? `${activeNotifCount} sholat aktif · Sahur ${sahurTime}`
                    : notifEnabled
                      ? `Adzan & pengingat · ${activeNotifCount} waktu sholat aktif`
                      : sahurEnabled
                        ? `Alarm Sahur aktif · pukul ${sahurTime}`
                        : 'Adzan sholat & alarm bangun sahur'
                }
                badge={notifEnabled || sahurEnabled ? 'Aktif' : undefined}
                Icon={notifEnabled || sahurEnabled ? Bell : BellOff}
                onClick={() => {
                  onClose();
                  onOpenNotifSettings();
                }}
              />
            </section>

            {/* 2. Panduan & Informasi */}
            <section aria-labelledby="menu-info-heading" className="space-y-2">
              <h3
                id="menu-info-heading"
                className="px-1 text-[11px] font-bold uppercase tracking-wide text-[var(--gold)]"
              >
                Panduan &amp; Informasi
              </h3>
              <div className="space-y-2">
                <MenuRow
                  label="Cara Penggunaan"
                  desc="Panduan singkat seluruh fitur aplikasi"
                  Icon={BookOpen}
                  onClick={() => {
                    onClose();
                    onOpenInfoPage('guide');
                  }}
                />
                <MenuRow
                  label="Cek Update"
                  desc={
                    pwaUpdateReady
                      ? 'Versi web baru siap dimuat ulang'
                      : hasUpdate
                        ? 'Hasil build terbaru tersedia untuk diunduh'
                        : `Versi ${installedVersionLabel} · cek hasil build terakhir`
                  }
                  badge={pwaUpdateReady || hasUpdate ? 'Baru' : undefined}
                  Icon={RefreshCw}
                  onClick={() => {
                    onClose();
                    onOpenUpdateCheck();
                  }}
                />
                <MenuRow
                  label="Tentang Aplikasi"
                  desc="Sumber data, fitur & dedikasi"
                  Icon={Info}
                  onClick={() => {
                    onClose();
                    onOpenAbout();
                  }}
                />
              </div>
            </section>

            {/* 3. Legal */}
            <section aria-labelledby="menu-legal-heading" className="space-y-2">
              <h3
                id="menu-legal-heading"
                className="px-1 text-[11px] font-bold uppercase tracking-wide text-[var(--gold)]"
              >
                Legal
              </h3>
              <div className="space-y-2">
                <MenuRow
                  label="Syarat & Ketentuan"
                  desc="Ketentuan penggunaan & atribusi sumber"
                  Icon={FileText}
                  onClick={() => {
                    onClose();
                    onOpenInfoPage('terms');
                  }}
                />
                <MenuRow
                  label="Kebijakan & Privasi"
                  desc="Pengelolaan lokasi, izin & data lokal"
                  Icon={ShieldCheck}
                  onClick={() => {
                    onClose();
                    onOpenInfoPage('privacy');
                  }}
                />
              </div>
            </section>

            {/* 4. Info Kontak */}
            <section aria-labelledby="menu-contact-heading" className="space-y-2">
              <h3
                id="menu-contact-heading"
                className="px-1 text-[11px] font-bold uppercase tracking-wide text-[var(--gold)]"
              >
                Info Kontak
              </h3>

              <a
                href="mailto:aedstudiocreative@gmail.com"
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] hover:border-[var(--line-strong)] transition-colors"
              >
                <span className="w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--gold-soft)] text-[var(--gold)] grid place-items-center shrink-0">
                  <Mail className="w-4 h-4" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-bold text-[var(--text)] leading-tight">
                    Email
                  </span>
                  <span className="block text-[11.5px] font-semibold text-[var(--muted)] truncate mt-0.5">
                    aedstudiocreative@gmail.com
                  </span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
              </a>

              <div className="grid grid-cols-3 gap-2">
                {SOCIAL_ITEMS.map(({id, label, href, Icon}) => (
                  <a
                    key={id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center gap-1.5 px-2 py-3 rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] hover:border-[var(--line-strong)] transition-colors text-center"
                  >
                    <span className="w-8 h-8 rounded-xl border border-[var(--line)] bg-[var(--gold-soft)] text-[var(--gold)] grid place-items-center">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-bold text-[var(--text)] leading-tight">
                      {label}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="px-4 pt-3 pb-4 border-t border-[var(--line)] space-y-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-bold text-[14px] hover:opacity-90 transition-opacity"
            >
              Tutup
            </button>
            <p className="text-center text-[11px] font-semibold text-[var(--muted)]">
              Ruang Ramadan v2.0.0 · @ {year} | Aed Studio Creative
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
