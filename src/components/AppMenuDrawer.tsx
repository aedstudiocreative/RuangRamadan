import {
  BookOpen,
  ChevronRight,
  ExternalLink,
  FileText,
  Info,
  Mail,
  MoonStar,
  ShieldCheck,
} from 'lucide-react';

export type InfoPageType = 'guide' | 'terms' | 'privacy';

interface AppMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenAbout: () => void;
  onOpenInfoPage: (page: InfoPageType) => void;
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

const CONTACT_ITEMS = [
  {
    id: 'email',
    label: 'Email',
    value: 'aedstudiocreative@gmail.com',
    href: 'mailto:aedstudiocreative@gmail.com',
    external: false,
    Icon: Mail,
  },
  {
    id: 'facebook',
    label: 'Facebook',
    value: 'facebook.com/aedkacrut',
    href: 'https://facebook.com/aedkacrut',
    external: true,
    Icon: FacebookIcon,
  },
  {
    id: 'x',
    label: 'Twitter / X',
    value: '@AedKacrut',
    href: 'https://x.com/AedKacrut',
    external: true,
    Icon: XTwitterIcon,
  },
  {
    id: 'telegram',
    label: 'Telegram',
    value: 't.me/aedkacrut',
    href: 'https://t.me/aedkacrut',
    external: true,
    Icon: TelegramIcon,
  },
];

export function AppMenuDrawer({
  open,
  onClose,
  onOpenAbout,
  onOpenInfoPage,
}: AppMenuDrawerProps) {
  if (!open) return null;

  const year = new Date().getFullYear();

  const menuItems: Array<{
    id: string;
    label: string;
    desc: string;
    Icon: typeof Info;
    onClick: () => void;
  }> = [
    {
      id: 'about',
      label: 'Tentang Aplikasi',
      desc: 'Informasi fitur, sumber data & dedikasi',
      Icon: Info,
      onClick: () => {
        onClose();
        onOpenAbout();
      },
    },
    {
      id: 'guide',
      label: 'Cara Penggunaan',
      desc: 'Panduan singkat jadwal, adzan, Al-Qur’an & murotal',
      Icon: BookOpen,
      onClick: () => {
        onClose();
        onOpenInfoPage('guide');
      },
    },
    {
      id: 'terms',
      label: 'Syarat & Ketentuan',
      desc: 'Ketentuan penggunaan layanan & atribusi data',
      Icon: FileText,
      onClick: () => {
        onClose();
        onOpenInfoPage('terms');
      },
    },
    {
      id: 'privacy',
      label: 'Kebijakan & Privasi',
      desc: 'Pengelolaan lokasi, izin perangkat & data lokal',
      Icon: ShieldCheck,
      onClick: () => {
        onClose();
        onOpenInfoPage('privacy');
      },
    },
  ];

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
      <aside className="relative w-full max-w-[340px] h-full border-l border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] shadow-2xl flex flex-col overflow-hidden">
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
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--gold)]">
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

          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {/* Informasi & Panduan */}
            <nav aria-label="Informasi aplikasi" className="space-y-2">
              {menuItems.map(({id, label, desc, Icon, onClick}) => (
                <button
                  key={id}
                  type="button"
                  onClick={onClick}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] hover:border-[var(--line-strong)] hover:bg-[var(--bg-elevated)] text-left transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl border border-[var(--line)] bg-[var(--active-bg)] text-[var(--mint)] grid place-items-center shrink-0">
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-bold text-[var(--text)] leading-snug">
                      {label}
                    </span>
                    <span className="block text-[11.5px] font-semibold text-[var(--muted)] leading-snug mt-0.5">
                      {desc}
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
                </button>
              ))}
            </nav>

            {/* Info Kontak */}
            <section aria-labelledby="menu-contact-heading" className="space-y-2.5">
              <h3
                id="menu-contact-heading"
                className="px-1 text-[11.5px] font-bold uppercase tracking-wide text-[var(--gold)]"
              >
                Info Kontak
              </h3>

              <div className="space-y-2">
                {CONTACT_ITEMS.map(({id, label, value, href, external, Icon}) => (
                  <a
                    key={id}
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] hover:border-[var(--line-strong)] transition-colors"
                  >
                    <span className="w-9 h-9 rounded-xl border border-[var(--line)] bg-[var(--gold-soft)] text-[var(--gold)] grid place-items-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] font-bold text-[var(--text)] leading-tight">
                        {label}
                      </span>
                      <span className="block text-[11.5px] font-semibold text-[var(--muted)] truncate mt-0.5">
                        {value}
                      </span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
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
              @ {year} | Aed Studio Creative
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
