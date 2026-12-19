import {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Loader2, Search} from 'lucide-react';
import {DoaItem} from '../types/ramadan';
import {fetchLocalDoaCatalog, fetchRemoteDoaCatalog} from '../services/ramadanApi';

type DoaTab = 'harian' | 'dzikir' | 'hikmah' | 'asma' | 'semua';

interface DoaViewProps {
  onToast: (msg: string) => void;
}

export function DoaView({onToast}: DoaViewProps) {
  const [tab, setTab] = useState<DoaTab>('harian');
  const [selectedGroup, setSelectedGroup] = useState<string>('Semua');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<DoaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | number | null>(null);
  const [limit, setLimit] = useState(24);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSelectedGroup('Semua');
    setLimit(24);

    const load = async () => {
      try {
        let data: DoaItem[] = [];
        if (tab === 'harian') data = await fetchLocalDoaCatalog('harian');
        else if (tab === 'dzikir') data = await fetchLocalDoaCatalog('dzikir');
        else if (tab === 'hikmah') data = await fetchLocalDoaCatalog('doa-hikmah');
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
    const counts = new Map<string, number>();
    for (const item of items) {
      const g = (item.group || 'Umum').trim();
      counts.set(g, (counts.get(g) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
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
        (d.latin && d.latin.toLowerCase().includes(q))
      );
    });
  }, [items, query, selectedGroup]);

  const copyDoa = async (item: DoaItem) => {
    const text = `${item.title}\n\n${item.arabic}\n${item.latin ? `\n${item.latin}\n` : ''}\nArtinya: ${item.translation}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      onToast(`"${item.title}" disalin.`);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast('Tidak dapat menyalin teks di browser ini.');
    }
  };

  return (
    <div className="space-y-6 view-enter">
      <div>
        <p className="text-[12px] font-medium text-[var(--mint)]">Doa, dzikir &amp; doa hikmah</p>
        <h1 className="mt-1 font-display text-[32px] sm:text-[40px] leading-[1.12] text-[var(--text)]">
          Langitkan doa.
          <br />
          <em className="italic font-normal text-[var(--mint)]">Tenangkan jiwa.</em>
        </h1>
        <p className="mt-2.5 text-[14px] text-[var(--muted)] max-w-2xl">
          Pustaka lengkap offline berisi 1.050+ dzikir, 1.512+ doa hikmah per kategori, 219 doa
          harian, 99 Asmaul Husna, dan 227 katalog doa dari EQuran.id.
        </p>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl border border-[var(--line)] bg-[var(--panel)] w-fit max-w-full">
        {([
          {id: 'harian', label: 'Doa Harian'},
          {id: 'dzikir', label: 'Dzikir'},
          {id: 'hikmah', label: 'Doa Hikmah'},
          {id: 'asma', label: 'Asmaul Husna'},
          {id: 'semua', label: 'Semua Doa'},
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-[var(--active-bg)] text-[var(--mint)]'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(24);
          }}
          placeholder="Cari doa makan, rezeki, istighfar, shalawat, ketenangan hati, atau Asmaul Husna..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] text-[14px] text-[var(--text)] placeholder:text-[var(--muted)]/60 focus:border-[var(--mint)] focus:outline-none"
        />
      </div>

      {/* Category filter row (shown when tab has multiple groups) */}
      {!loading && !error && groupStats.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup('Semua');
              setLimit(24);
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium border transition-colors whitespace-nowrap ${
              selectedGroup === 'Semua'
                ? 'bg-[var(--mint)] text-white dark:text-[#071718] border-[var(--mint)]'
                : 'bg-[var(--panel)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--text)] hover:border-[var(--line-strong)]'
            }`}
          >
            Semua ({items.length.toLocaleString('id-ID')})
          </button>
          {groupStats.map(([groupName, count]) => {
            const active = selectedGroup === groupName;
            return (
              <button
                key={groupName}
                type="button"
                onClick={() => {
                  setSelectedGroup(groupName);
                  setLimit(24);
                }}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--active-bg)] text-[var(--mint)] border-[var(--line-strong)]'
                    : 'bg-[var(--panel)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--text)] hover:border-[var(--line-strong)]'
                }`}
              >
                {groupName} ({count.toLocaleString('id-ID')})
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[var(--muted)] text-[14px]">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--mint)]" />
          <span>Memuat bacaan...</span>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-amber-600/35 bg-amber-500/10 p-4 text-[13px] text-amber-900 dark:text-amber-200">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-[14px] text-[var(--muted)]">
          Tidak ditemukan bacaan yang cocok dengan kata kunci “{query}”.
        </div>
      ) : tab === 'asma' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.slice(0, limit === 24 ? 99 : limit).map((item) => (
            <article key={item.id} className="ramadan-panel rounded-2xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-3">
                <span className="font-mono-num text-[12px] text-[var(--gold)]">{item.id}.</span>
                <p className="font-arabic text-[26px] text-[var(--text)] leading-relaxed text-right">
                  {item.arabic}
                </p>
              </div>
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--mint)]">{item.title}</h2>
                <p className="text-[13px] text-[var(--muted)] mt-0.5">{item.translation}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-[12px] text-[var(--muted)]">
            Menampilkan {Math.min(limit, filtered.length).toLocaleString('id-ID')} dari{' '}
            {filtered.length.toLocaleString('id-ID')} bacaan
            {selectedGroup !== 'Semua' ? ` · Kategori ${selectedGroup}` : ''}
          </p>

          {filtered.slice(0, limit).map((item) => (
            <article key={item.id} className="ramadan-panel rounded-3xl p-5 sm:p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {item.group && (
                    <p className="text-[11px] text-[var(--gold)] font-medium mb-1">{item.group}</p>
                  )}
                  <h2 className="text-[16px] sm:text-[17px] font-semibold text-[var(--text)]">
                    {item.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => copyDoa(item)}
                  aria-label={`Salin ${item.title}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] text-[12px] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--line-strong)] transition-colors shrink-0"
                >
                  {copiedId === item.id ? (
                    <Check className="w-3.5 h-3.5 text-[var(--mint)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === item.id ? 'Disalin' : 'Salin'}</span>
                </button>
              </div>

              <p className="font-arabic text-[25px] sm:text-[28px] text-[var(--text)] text-right leading-[2.15] pt-1">
                {item.arabic}
              </p>

              {item.latin && (
                <p className="text-[13px] italic text-[var(--mint)]/90 leading-relaxed">
                  {item.latin}
                </p>
              )}

              <p className="text-[14px] text-[var(--muted)] leading-relaxed border-t border-[var(--line)] pt-3">
                {item.translation}
              </p>
            </article>
          ))}

          {filtered.length > limit && (
            <button
              type="button"
              onClick={() => setLimit((l) => l + 24)}
              className="w-full py-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] text-[13px] font-medium text-[var(--mint)] hover:bg-[var(--panel-hover)] transition-colors"
            >
              Muat lebih banyak ({(filtered.length - limit).toLocaleString('id-ID')} tersisa)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
