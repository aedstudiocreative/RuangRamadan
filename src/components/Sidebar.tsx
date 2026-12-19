import {
  BookOpen,
  CalendarClock,
  Compass,
  HandHeart,
  Headphones,
  Home,
  LayoutGrid,
  MoonStar,
} from 'lucide-react';
import {NavTab} from '../types/ramadan';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenQibla: () => void;
  locationLabel: string;
}

const NAV_ITEMS: {id: NavTab; label: string; icon: typeof Home}[] = [
  {id: 'beranda', label: 'Beranda', icon: Home},
  {id: 'jadwal', label: 'Jadwal', icon: CalendarClock},
  {id: 'doa', label: 'Do’a', icon: HandHeart},
  {id: 'quran', label: 'Qur’an', icon: BookOpen},
  {id: 'murotal', label: 'Murotal', icon: Headphones},
  {id: 'widget', label: 'Widget', icon: LayoutGrid},
];

export function Sidebar({activeTab, onSelectTab, onOpenQibla, locationLabel}: SidebarProps) {
  return (
    <aside className="hidden lg:flex w-[264px] shrink-0 flex-col sticky top-0 h-screen px-6 py-9 border-r border-[var(--line)] bg-[var(--panel)] z-20">
      <button
        type="button"
        onClick={() => onSelectTab('beranda')}
        className="flex items-center gap-3 text-left group"
      >
        <span className="grid place-items-center w-11 h-11 rounded-2xl border border-[var(--line-strong)] bg-gradient-to-br from-[#2a6f64] to-[#0f2e2c] dark:from-[#2a6f64] dark:to-[#0f2e2c] text-[#93e5ce] shadow-md transition-transform group-hover:scale-[1.03]">
          <MoonStar className="w-5 h-5" />
        </span>
        <span className="leading-tight">
          <span className="flex items-center gap-1.5 font-brand text-[18px] font-semibold text-[var(--text)]">
            <span>
              Ruang <span className="text-[var(--mint)]">Ramadan</span>
            </span>
            <span className="text-[var(--gold)] text-[13px] leading-none" aria-hidden="true">✦</span>
          </span>
          <span className="block text-[11px] text-[var(--muted)] mt-0.5">
            Lebih dekat. Lebih bermakna.
          </span>
        </span>
      </button>

      <div className="mt-12 mb-3 px-2 text-[11px] font-medium text-[var(--muted)]/85">
        Ruang harianmu
      </div>

      <nav className="flex flex-col gap-1.5" aria-label="Navigasi utama desktop">
        {NAV_ITEMS.map(({id, label, icon: Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                isActive
                  ? 'bg-[var(--active-bg)] text-[var(--mint)] border border-[var(--line-strong)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--panel-hover)]/60 border border-transparent'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenQibla}
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--panel-hover)]/60 border border-transparent transition-colors whitespace-nowrap shrink-0 text-left mt-1"
        >
          <Compass className="w-[18px] h-[18px] shrink-0 text-[var(--gold)]" />
          <span>Kompas Kiblat</span>
        </button>
      </nav>

      <div className="mt-auto pt-6 border-t border-[var(--line)]">
        <p className="font-display italic text-[20px] leading-snug text-[var(--mint)]">
          Pelan-pelan,
          <br />
          jadi lebih baik.
        </p>
        <p className="mt-2.5 text-[11px] text-[var(--muted)] leading-relaxed truncate" title={locationLabel}>
          {locationLabel}
        </p>
      </div>
    </aside>
  );
}
