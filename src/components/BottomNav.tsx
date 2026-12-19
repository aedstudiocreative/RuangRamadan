import {
  BookOpen,
  CalendarClock,
  HandHeart,
  Headphones,
  Home,
  LayoutGrid,
} from 'lucide-react';
import {NavTab} from '../types/ramadan';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

const ITEMS: {id: NavTab; label: string; icon: typeof Home}[] = [
  {id: 'beranda', label: 'Beranda', icon: Home},
  {id: 'jadwal', label: 'Jadwal', icon: CalendarClock},
  {id: 'doa', label: 'Do’a', icon: HandHeart},
  {id: 'quran', label: 'Qur’an', icon: BookOpen},
  {id: 'murotal', label: 'Murotal', icon: Headphones},
  {id: 'widget', label: 'Widget', icon: LayoutGrid},
];

export function BottomNav({activeTab, onSelectTab}: BottomNavProps) {
  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--line)] bg-[var(--panel-solid)]/92 backdrop-blur-lg pb-safe"
      aria-label="Navigasi utama"
    >
      <div className="grid grid-cols-6 items-center h-[58px] px-1">
        {ITEMS.map(({id, label, icon: Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 h-12 rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-[var(--mint)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--text)] font-medium'
              }`}
            >
              <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className="text-[10px] leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
