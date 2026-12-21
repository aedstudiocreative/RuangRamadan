import {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Loader2, RotateCcw, Search, X} from 'lucide-react';
import {DoaItem} from '../types/ramadan';
import {fetchLocalDoaCatalog, fetchRemoteDoaCatalog} from '../services/ramadanApi';

type DoaTab = 'harian' | 'hikmah' | 'dzikir' | 'shalawat' | 'asma' | 'semua';

interface DoaViewProps {
  onToast: (msg: string) => void;
}

const TAB_CONFIG: {id: DoaTab; label: string; desc: string}[] = [
  {
    id: 'harian',
    label: 'Doa Harian',
    desc: '219 doa harian & adab sehari-hari dari Al-Qur’an, hadits shahih, dan Hisnul Muslim.',
  },
  {
    id: 'hikmah',
    label: 'Doa & Hikmah',
    desc: '384 doa & hikmah terverifikasi: Doa Al-Qur’an (Rabbana), Doa Para Nabi, Hisnul Muslim & 99 Asmaul Husna.',
  },
  {
    id: 'dzikir',
    label: 'Dzikir & Hikmah',
    desc: '204 dzikir & ayat hikmah terverifikasi: pagi & petang, ba’da shalat, istighfar, tasbih, Ramadan, Idul Fitri & 99 Asmaul Husna.',
  },
  {
    id: 'shalawat',
    label: 'Shalawat Nabi',
    desc: '37 shalawat Nabi ﷺ ma’tsur & populer Nusantara lengkap dengan teks Arab, latin, arti, dan sumbernya.',
  },
  {
    id: 'asma',
    label: 'Asmaul Husna',
    desc: '99 nama Allah yang agung lengkap dengan teks Arab, bacaan latin, dan artinya.',
  },
  {
    id: 'semua',
    label: 'Semua Doa',
    desc: '227 katalog doa lengkap EQuran.id yang tetap bisa dibuka secara offline.',
  },
];

export function DoaView({onToast}: DoaViewProps) {
  const [tab, setTab] = useState<DoaTab>('harian');
  const [selectedGroup, setSelectedGroup] = useState<string>('Semua');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<DoaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | number | null>(null);
  const [limit, setLimit] = useState(20);
  const [counts, setCounts] = useState<Record<string, number>>({});

  const activeTabMeta = TAB_CONFIG.find((t) => t.id === tab) || TAB_CONFIG[0];
  const supportsTasbih = tab === 'dzikir' || tab === 'shalawat';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSelectedGroup('Semua');
    setQuery('');
    setLimit(20);

    const load = async () => {
      try {
        let data: DoaItem[] = [];
        if (tab === 'harian') data = await fetchLocalDoaCatalog('harian');
        else if (tab === 'hikmah') data = await fetchLocalDoaCatalog('doa-hikmah');
        else if (tab === 'dzikir') data = await fetchLocalDoaCatalog('dzikir');
        else if (tab === 'shalawat') data = await fetchLocalDoaCatalog('shalawat');
        else if (tab === 'asma') data = await fetchLocalDoaCatalog('asmaul-husna');
        else data = await fetchRemoteDoaCatalog();
        if (active) setItems(data);
      } catch (err) {
        if (active) setError((err as Error).message || 'Gagal memuat bacaan.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [tab]);

  const groupStats = useMemo(() => {
    if (tab === 'asma') return [];
    const map = new Map<string, number>();
    for (const item of items) {
      const g = (item.group || 'Umum').trim();
      map.set(g, (map.get(g) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [items, tab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((d) => {
      if (selectedGroup !== 'Semua' && (d.group || 'Umum').trim() !== selectedGroup) {
        return false;
      }
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        (d.group && d.group.toLowerCase().includes(q)) ||
        (d.latin && d.latin.toLowerCase().includes(q)) ||
        (d.reference && d.reference.toLowerCase().includes(q))
      );
    });
  }, [items, query, selectedGroup]);

  const copyDoa = async (item: DoaItem) => {
    const text = [
      item.title,
      '',
      item.arabic,
      item.latin ? `\n${item.latin}` : '',
      `\nArtinya: ${item.translation}`,
      item.reference ? `\nSumber: ${item.reference}` : '',
    ]
      .filter((part, idx) => part !== '' || idx === 1)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      onToast(`"${item.title}" disalin.`);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast('Tidak dapat menyalin teks di browser ini.');
    }
  };

  const incrementCount = (id: string | number) => {
    const key = String(id);
    setCounts((prev) => ({...prev, [key]: (prev[key] || 0) + 1}));
  };

  const resetCount = (id: string | number) => {
    const key = String(id);
    setCounts((prev) => {
      const next = {...prev};
      delete next[key];
      return next;
    });
  };

  const hasActiveFilter = selectedGroup !== 'Semua' || query.trim() !== '';

  return (
    <div className="space-y-5 view-enter">
      {/* Header */}
      <header className="space-y-1.5">
        <p className="text-[12px] font-medium text-[var(--mint)]">
          Pustaka Ibadah Terverifikasi
        </p>
        <h1 className="font-display text-[30px] sm:text-[38px] leading-[1.12] text-[var(--text)]">
          Langitkan doa.{' '}
          <em className="italic font-normal text-[var(--mint)]">Tenangkan jiwa.</em>
        </h1>
        <p className="text-[13px] sm:text-[14px] text-[var(--muted)] max-w-2xl leading-relaxed">
          {activeTabMeta.desc}
        </p>
      </header>

      {/* Tidy single-row horizontal scrollable tab bar */}
      <nav
        aria-label="Kategori pustaka doa"
        className="flex items-center gap-1.5 p-1.5 rounded-2xl border border-[var(--line)] bg-[var(--panel)] overflow-x-auto"
      >
        {TAB_CONFIG.map((t) => {
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-pressed={isActive}
              className={`px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[var(--mint)] text-white dark:text-[#071718] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--panel-hover)]/60'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Unified compact search & category filter panel */}
      <section className="ramadan-panel rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(20);
            }}
            placeholder={
              tab === 'shalawat'
                ? 'Cari Ibrahimiyah, Nariyah, Munjiyat, Tibbil Qulub, Badriyah...'
                : tab === 'dzikir'
                  ? 'Cari istighfar, pagi petang, tasbih, Lailatul Qadar...'
                  : tab === 'asma'
                    ? 'Cari nama atau arti Asmaul Husna...'
                    : 'Cari doa, terjemahan, kategori, atau sumber dalil...'
            }
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setLimit(20);
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Single-row scrollable category chips (no messy multi-line wall) */}
        {!loading && !error && groupStats.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => {
                setSelectedGroup('Semua');
                setLimit(20);
              }}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                selectedGroup === 'Semua'
                  ? 'bg-[var(--active-bg)] text-[var(--mint)] border-[var(--line-strong)]'
                  : 'bg-transparent text-[var(--muted)] border-[var(--line)] hover:text-[var(--text)] hover:border-[var(--line-strong)]'
              }`}
            >
              Semua ({items.length})
            </button>
            {groupStats.map(([groupName, count]) => {
              const active = selectedGroup === groupName;
              return (
                <button
                  key={groupName}
                  type="button"
                  onClick={() => {
                    setSelectedGroup(groupName);
                    setLimit(20);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--active-bg)] text-[var(--mint)] border-[var(--line-strong)]'
                      : 'bg-transparent text-[var(--muted)] border-[var(--line)] hover:text-[var(--text)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  {groupName} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Quiet status & reset bar */}
        {!loading && !error && (
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--line)] text-[12px] text-[var(--muted)]">
            <span className="truncate">
              {tab === 'asma'
                ? `${filtered.length} dari ${items.length} nama Asmaul Husna`
                : `Menampilkan ${Math.min(limit, filtered.length)} dari ${filtered.length} bacaan${
                    selectedGroup !== 'Semua' ? ` · ${selectedGroup}` : ''
                  }`}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedGroup('Semua');
                  setQuery('');
                  setLimit(20);
                }}
                className="text-[var(--mint)] font-medium hover:underline whitespace-nowrap shrink-0"
              >
                Reset filter
              </button>
            )}
          </div>
        )}
      </section>

      {/* Content area */}
      {loading ? (
        <div className="py-14 flex items-center justify-center gap-2 text-[var(--muted)] text-[14px]">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--mint)]" />
          <span>Memuat {activeTabMeta.label}...</span>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] text-amber-900 dark:text-amber-200">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="ramadan-panel rounded-2xl py-12 px-4 text-center space-y-2">
          <p className="text-[14px] text-[var(--text)] font-medium">
            Tidak ditemukan bacaan yang cocok.
          </p>
          <p className="text-[12px] text-[var(--muted)]">
            Coba kata kunci lain atau tekan “Reset filter”.
          </p>
        </div>
      ) : tab === 'asma' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="ramadan-panel rounded-2xl p-4 flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono-num text-[12px] font-medium text-[var(--gold)]">
                  #{item.id}
                </span>
                <p className="font-arabic text-[26px] text-[var(--text)] leading-relaxed text-right">
                  {item.arabic}
                </p>
              </div>
              <div className="border-t border-[var(--line)] pt-2">
                <h2 className="text-[15px] font-semibold text-[var(--mint)]">{item.title}</h2>
                <p className="text-[13px] text-[var(--muted)] mt-0.5">{item.translation}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.slice(0, limit).map((item, idx) => {
            const tapCount = counts[String(item.id)] || 0;
            return (
              <article
                key={item.id}
                className="ramadan-panel rounded-2xl sm:rounded-3xl p-5 sm:p-6 space-y-3.5"
              >
                {/* Clean card header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-mono-num text-[var(--muted)]">#{idx + 1}</span>
                      {item.group && (
                        <span className="text-[var(--gold)] font-medium truncate">
                          {item.group}
                        </span>
                      )}
                    </div>
                    <h2 className="text-[16px] sm:text-[17px] font-semibold text-[var(--text)] leading-snug">
                      {item.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {supportsTasbih && (
                      <div className="inline-flex items-center rounded-lg border border-[var(--line-strong)] bg-[var(--active-bg)] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => incrementCount(item.id)}
                          aria-label={`Hitung bacaan ${item.title}`}
                          className="px-2.5 py-1.5 text-[12px] font-mono-num font-semibold text-[var(--mint)] hover:opacity-80 transition-opacity"
                        >
                          {tapCount}×
                        </button>
                        {tapCount > 0 && (
                          <button
                            type="button"
                            onClick={() => resetCount(item.id)}
                            aria-label={`Ulang hitungan ${item.title}`}
                            className="pr-2 py-1.5 text-[var(--muted)] hover:text-[var(--text)]"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => copyDoa(item)}
                      aria-label={`Salin ${item.title}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-[12px] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--line-strong)] transition-colors"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-[var(--mint)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden sm:inline">
                        {copiedId === item.id ? 'Disalin' : 'Salin'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Arabic text */}
                <p className="font-arabic text-[24px] sm:text-[27px] text-[var(--text)] text-right leading-[2.15] pt-0.5">
                  {item.arabic}
                </p>

                {/* Latin transliteration */}
                {item.latin && (
                  <p className="text-[14px] font-bold text-[var(--mint)] leading-relaxed">
                    {item.latin}
                  </p>
                )}

                {/* Translation & clean source */}
                <div className="border-t border-[var(--line)] pt-3 space-y-1.5">
                  <p className="text-[15px] font-semibold text-[var(--text)] leading-relaxed">
                    {item.translation}
                  </p>
                  {item.reference && (
                    <p className="text-[12px] font-semibold text-[var(--muted)] leading-relaxed">
                      Sumber: {item.reference}
                    </p>
                  )}
                </div>
              </article>
            );
          })}

          {filtered.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((l) => l + 20)}
              className="w-full py-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] text-[13px] font-medium text-[var(--mint)] hover:bg-[var(--panel-hover)] transition-colors"
            >
              Muat lebih banyak ({filtered.length - limit} tersisa)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
