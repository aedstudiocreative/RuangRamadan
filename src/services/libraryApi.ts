export interface HadithSectionMeta {
  id: number | string;
  title: string;
  from: number;
  to: number;
}

export interface HadithBookMeta {
  id: string;
  name: string;
  author: string;
  sahihBook: boolean;
  totalEstimate: number;
  sectionCount: number;
  sections: HadithSectionMeta[];
}

export interface HadithMetaIndex {
  source: string;
  totalHadiths: number;
  books: HadithBookMeta[];
}

export interface HadithEntry {
  hadithNumber: number;
  arabicNumber?: number | string;
  arabic: string;
  indonesian: string;
  grade?: string;
}

export interface KitabSubcategory {
  code: string;
  group: string;
  groupLabel: string;
  label: string;
  arabic: string;
  folder: string;
  count: number;
}

export interface HikmahCategoryMeta {
  id: string;
  label: string;
  desc: string;
  count: number;
}

export interface KitabBookEntry {
  id: number;
  subIdx: number;
  slug: string;
  title: string;
  group: string;
  groupLabel: string;
  subLabel: string;
  folder: string;
  hikmahCat?: string;
  titleId?: string;
  descId?: string;
  featured?: boolean;
}

export interface KitabCatalog {
  source: string;
  totalBooks: number;
  subcategories: KitabSubcategory[];
  books: KitabBookEntry[];
  hikmahCategories: HikmahCategoryMeta[];
  hikmahCount: number;
}

export interface KitabMetadata {
  book_id: number;
  shamela_id?: number;
  title_ar: string;
  category_name_ar?: string;
  main_author_name_ar?: string;
  main_author_death_hijri?: number;
  betaka_text?: string;
  book_type_label?: string;
}

export interface KitabBlock {
  type: 'heading' | 'text';
  content: string;
}

export interface KitabPage {
  page_id: number;
  page_num: number;
  part?: number | string | null;
  body: string;
  blocks?: KitabBlock[];
  footnotes?: string | null;
}

export interface KitabTocItem {
  title_id: number;
  page_id: number;
  title_text: string;
}

const HADITH_CDN = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';
const SHAMELA_RAW = 'https://huggingface.co/datasets/AuthenticIlm/Shamela4_Full_DB/raw/main';
const TRANSLATE_API = 'https://translate.googleapis.com/translate_a/single';
const TITLE_CACHE_KEY = 'ruang-ramadan-kitab-title-id-cache-v1';

const memCache = new Map<string, unknown>();
const textTransCache = new Map<string, string>();
let titleCache: Record<string, string> | null = null;

function getTitleCache(): Record<string, string> {
  if (titleCache) return titleCache;
  try {
    const raw = localStorage.getItem(TITLE_CACHE_KEY);
    titleCache = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    titleCache = {};
  }
  return titleCache;
}

function persistTitleCache() {
  if (!titleCache) return;
  try {
    const keys = Object.keys(titleCache);
    if (keys.length > 1500) {
      const trimmed: Record<string, string> = {};
      for (const k of keys.slice(keys.length - 1200)) {
        trimmed[k] = titleCache[k];
      }
      titleCache = trimmed;
    }
    localStorage.setItem(TITLE_CACHE_KEY, JSON.stringify(titleCache));
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedTitleId(arTitle: string): string | undefined {
  return getTitleCache()[arTitle];
}

function chunkTextForTranslate(text: string, maxLen = 1350): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  const paragraphs = cleaned.split(/\n+/);
  let buf = '';

  const flush = () => {
    if (buf.trim()) {
      chunks.push(buf.trim());
      buf = '';
    }
  };

  for (const para of paragraphs) {
    if (!para.trim()) continue;
    if (para.length > maxLen) {
      flush();
      let start = 0;
      while (start < para.length) {
        let end = Math.min(start + maxLen, para.length);
        if (end < para.length) {
          const splitAt = Math.max(
            para.lastIndexOf('۔', end),
            para.lastIndexOf('.', end),
            para.lastIndexOf('،', end),
            para.lastIndexOf(' ', end)
          );
          if (splitAt > start + Math.floor(maxLen * 0.45)) {
            end = splitAt + 1;
          }
        }
        chunks.push(para.slice(start, end).trim());
        start = end;
      }
    } else if ((buf + '\n' + para).length > maxLen) {
      flush();
      buf = para;
    } else {
      buf = buf ? `${buf}\n${para}` : para;
    }
  }
  flush();
  return chunks;
}

async function fetchSingleTranslation(text: string): Promise<string> {
  const url = `${TRANSLATE_API}?client=gtx&sl=ar&tl=id&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Gagal menerjemahkan teks.');
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) return text;
  const parts = data[0] as Array<unknown>;
  return parts
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&amp;/gi, '&')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const n = Number.parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : '';
    });
}

export interface FootnoteItem {
  marker: string;
  text: string;
}

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const EXTENDED_HONORIFIC_MAP: Array<[RegExp, string]> = [
  [/\uFD40/g, 'رحمه الله'],
  [/\uFD41/g, 'رضي الله عنه'],
  [/\uFD42/g, 'رضي الله عنهم'],
  [/\uFD43/g, 'رضي الله عنها'],
  [/\uFD44/g, 'رضي الله عنهما'],
  [/\uFD45/g, 'رحمهم الله'],
  [/\uFD46/g, 'صلى الله عليه وآله'],
  [/\uFD47/g, 'عليه السلام'],
  [/\uFD48/g, 'عليهم السلام'],
  [/\uFD49/g, 'عليها السلام'],
  [/\uFD4A/g, 'عليهما السلام'],
  [/\uFD4B/g, 'قدس الله سره'],
  [/\uFD4C/g, 'صلى الله عليه وآله وسلم'],
  [/\uFD4D/g, 'رضي الله عنهن'],
  [/\uFD4E/g, 'تبارك وتعالى'],
  [/\uFD4F/g, 'رحمهم الله تعالى'],
];

const HONORIFIC_MAP: Array<[RegExp, string]> = [
  ...EXTENDED_HONORIFIC_MAP,
  [/\uFDFA/g, 'صلى الله عليه وسلم'],
  [/\uFDFB/g, 'جل جلاله'],
];

export function normalizeArabicDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (ch) => {
    const idx = ARABIC_INDIC_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

function expandArabicHonorifics(input: string): string {
  let s = input;
  for (const [pattern, replacement] of HONORIFIC_MAP) {
    s = s.replace(pattern, ` ${replacement} `);
  }
  return s.replace(/[ \t]{2,}/g, ' ').trim();
}

function cleanNoiseCharacters(input: string): string {
  let s = input;
  for (const [pattern, replacement] of EXTENDED_HONORIFIC_MAP) {
    s = s.replace(pattern, ` ${replacement} `);
  }
  return s
    // Remove Shamela logical-NOT footnote prefix & zero-width/directional marks
    .replace(/\u00AC/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF\u00AD]/g, '')
    // Collapse spaced ellipses ". . ." -> "…"
    .replace(/(?:\.\s+){2,}\./g, '…')
    // Remove horizontal rule / divider artifacts
    .replace(/^[_\-=~*•·\s]{3,}$/gm, '')
    // Remove space directly before punctuation
    .replace(/[ \t]+([.,،؛:!?])/g, '$1');
}

export function stripShamelaMarkup(raw: string): string {
  if (!raw) return '';
  let s = String(raw).replace(/\r\n?/g, '\n');
  // Turn title spans into isolated lines before removing remaining tags
  s = s.replace(/<span[^>]*data-type\s*=\s*['"]?title['"]?[^>]*>([\s\S]*?)<\/span>/gi, '\n$1\n');
  // Turn block separators into line breaks
  s = s.replace(/<\s*(?:br|hr)\s*\/?\s*>/gi, '\n');
  s = s.replace(/<\/\s*(?:p|div|h[1-6]|li|tr|blockquote)\s*>/gi, '\n');
  // Remove all HTML/XML tags (including Shamela custom tags like <s0>)
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, '');
  // Remove any truncated trailing tag fragment (e.g. "<span data-type=..." at end of chunk)
  s = s.replace(/<[a-zA-Z!][^>\n]{0,120}$/gm, '');
  // Remove any stray unclosed closing tag fragment
  s = s.replace(/\bspan\s+data-type\s*=\s*['"]?title['"]?[^>\n]*>?/gi, '');
  s = decodeHtmlEntities(s);
  s = cleanNoiseCharacters(s);
  // Tidy line whitespace
  return s
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function cleanFootnotesRaw(raw: string): string {
  if (!raw) return '';
  let s = String(raw).replace(/\r\n?/g, '\n');
  // Split inline Shamela markers like " ... (¬٢)" or " ... [¬*]" onto new lines BEFORE removing ¬
  s = s.replace(/([^\n])\s+(?=(?:\(|\[)\s*\u00AC\s*(?:[0-9٠-٩]+|\*+)\s*(?:\)|\]))/g, '$1\n');
  s = stripShamelaMarkup(s);
  // Also normalize lone "=" divider lines sometimes used in Shamela footnotes
  s = s
    .split('\n')
    .map((line) => line.replace(/^[=\s_-]+$/, '').trim())
    .filter((line) => line.length > 0)
    .join('\n');
  return s.trim();
}

export function parseFootnoteItems(raw: string): FootnoteItem[] {
  const cleaned = cleanFootnotesRaw(raw);
  if (!cleaned) return [];

  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  const items: FootnoteItem[] = [];

  const pushOrContinue = (marker: string, text: string, forceNew = false) => {
    const cleanText = text
      .replace(/^[-–—:=]+\s*/, '')
      .replace(/\s*[=]+$/, '')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
    if (!cleanText) return;
    if (marker || forceNew || items.length === 0) {
      items.push({marker, text: cleanText});
    } else {
      items[items.length - 1] = {
        ...items[items.length - 1],
        text: `${items[items.length - 1].text}\n${cleanText}`,
      };
    }
  };

  for (const line of lines) {
    // Pattern 1: [*] or (*)
    let m = line.match(/^[[(]\s*(\*+)\s*[\])]\s*(.*)$/);
    if (m) {
      pushOrContinue('*', m[2], true);
      continue;
    }

    // Pattern 2: (1) / (١) / [1] / [١]
    m = line.match(/^[[(]\s*([0-9٠-٩]{1,3})\s*[\])]\s*(.*)$/);
    if (m) {
      pushOrContinue(normalizeArabicDigits(m[1]), m[2], true);
      continue;
    }

    // Pattern 3: leading 1 - / ١ - / 1. / ١: / 1)
    m = line.match(/^([0-9٠-٩]{1,3})\s*[-–—:.،)]\s*(.+)$/);
    if (m) {
      pushOrContinue(normalizeArabicDigits(m[1]), m[2], true);
      continue;
    }

    // Pattern 4: bare leading number followed by text (e.g. "١ آل عمران / آية: ١٠٢")
    m = line.match(/^([0-9٠-٩]{1,3})\s+(\S.*)$/);
    if (m) {
      pushOrContinue(normalizeArabicDigits(m[1]), m[2], true);
      continue;
    }

    // Pattern 5: leading asterisk "* ..."
    m = line.match(/^(\*+)\s*[-–—:.]?\s*(.+)$/);
    if (m) {
      pushOrContinue('*', m[2], true);
      continue;
    }

    // Unnumbered editorial header (e.g. "(تعليق الشاملة): ...") starts a new note
    if (/^\(\s*تعليق/.test(line)) {
      pushOrContinue('', line, true);
      continue;
    }

    pushOrContinue('', line, false);
  }

  return items;
}

export function cleanTranslatedIndonesian(raw: string): string {
  if (!raw) return '';
  let s = raw
    .replace(/\u00AC/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF\u00AD]/g, '')
    .replace(/،/g, ', ')
    .replace(/؛/g, '; ')
    .replace(/(?:\.\s+){2,}\./g, '…')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\[\s+/g, '[')
    .replace(/\s+\]/g, ']')
    .replace(/[ \t]+([.,;:!?])/g, '$1')
    .replace(/([.,;:])(?=[^\s0-9.,;:!?)\]"'»”])/g, '$1 ')
    .replace(/[ \t]{2,}/g, ' ');
  s = normalizeArabicDigits(s);
  return s
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseShamelaBlocks(raw: string): KitabBlock[] {
  if (!raw) return [];
  const normalized = String(raw).replace(/\r\n?/g, '\n');
  const titleRegex = /<span[^>]*data-type\s*=\s*['"]?title['"]?[^>]*>([\s\S]*?)<\/span>/gi;
  const blocks: KitabBlock[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = titleRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      const before = stripShamelaMarkup(normalized.slice(lastIndex, match.index));
      if (before) blocks.push({type: 'text', content: before});
    }
    const heading = stripShamelaMarkup(match[1]);
    if (heading) blocks.push({type: 'heading', content: heading});
    lastIndex = titleRegex.lastIndex;
  }

  if (lastIndex < normalized.length) {
    const tail = stripShamelaMarkup(normalized.slice(lastIndex));
    if (tail) blocks.push({type: 'text', content: tail});
  }

  return blocks;
}

export async function translateArabicToIndonesian(text: string): Promise<string> {
  const prepared = expandArabicHonorifics(stripShamelaMarkup(text));
  if (!prepared) return '';
  const cached = textTransCache.get(prepared);
  if (cached) return cached;

  const chunks = chunkTextForTranslate(prepared, 1350);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    const chunkCached = textTransCache.get(chunk);
    if (chunkCached) {
      translatedChunks.push(chunkCached);
    } else {
      const out = cleanTranslatedIndonesian(await fetchSingleTranslation(chunk));
      textTransCache.set(chunk, out);
      translatedChunks.push(out);
    }
  }
  const combined = cleanTranslatedIndonesian(translatedChunks.join('\n\n'));
  textTransCache.set(prepared, combined);
  return combined;
}

export async function translateFootnoteItems(rawFootnotes: string): Promise<FootnoteItem[]> {
  const items = parseFootnoteItems(rawFootnotes);
  if (items.length === 0) return [];

  const preparedTexts = items.map((item) => expandArabicHonorifics(item.text));

  // Translate single-line batch together when possible for speed & consistency
  const canBatch =
    items.length > 1 &&
    items.length <= 12 &&
    preparedTexts.every((t) => !t.includes('\n')) &&
    preparedTexts.join('\n').length <= 1350;

  if (canBatch) {
    const batchKey = `fn-batch:${preparedTexts.join('\n')}`;
    let joinedOut = textTransCache.get(batchKey);
    if (!joinedOut) {
      joinedOut = await fetchSingleTranslation(preparedTexts.join('\n'));
      textTransCache.set(batchKey, joinedOut);
    }
    const lines = joinedOut.split(/\r?\n/).map((l) => l.trim());
    if (lines.length === items.length && lines.every((l) => l.length > 0)) {
      return items.map((item, idx) => ({
        marker: item.marker,
        text: cleanTranslatedIndonesian(lines[idx]).replace(/^[-–—:=]+\s*/, ''),
      }));
    }
  }

  // Fallback: translate item-by-item (small concurrency) so markers stay aligned 1:1
  const results: FootnoteItem[] = new Array(items.length);
  const concurrency = 3;
  for (let i = 0; i < items.length; i += concurrency) {
    const slice = items.slice(i, i + concurrency);
    const translated = await Promise.all(
      slice.map(async (item) => {
        const out = await translateArabicToIndonesian(item.text);
        return {
          marker: item.marker,
          text: out.replace(/^[-–—:=]+\s*/, '').trim(),
        };
      })
    );
    for (let j = 0; j < translated.length; j++) {
      results[i + j] = translated[j];
    }
  }
  return results.filter((it) => it && it.text.length > 0);
}

export async function translateTitlesBatch(titles: string[]): Promise<Record<string, string>> {
  const cache = getTitleCache();
  const uniqueMissing = Array.from(
    new Set(titles.map((t) => t.trim()).filter((t) => t.length > 0 && !cache[t]))
  );
  if (uniqueMissing.length === 0) return {};

  const result: Record<string, string> = {};
  const batchSize = 15;
  for (let i = 0; i < uniqueMissing.length; i += batchSize) {
    const batch = uniqueMissing.slice(i, i + batchSize);
    const joined = batch.join('\n');
    try {
      const translated = await fetchSingleTranslation(joined);
      const lines = translated.split(/\r?\n/).map((l) => l.trim());
      if (lines.length === batch.length) {
        for (let j = 0; j < batch.length; j++) {
          if (lines[j]) {
            cache[batch[j]] = lines[j];
            result[batch[j]] = lines[j];
          }
        }
      } else {
        await Promise.allSettled(
          batch.map(async (item) => {
            const one = await fetchSingleTranslation(item);
            if (one) {
              cache[item] = one;
              result[item] = one;
            }
          })
        );
      }
    } catch {
      // leave uncached so it can retry later
    }
  }
  persistTitleCache();
  return result;
}

export async function fetchHadithMeta(): Promise<HadithMetaIndex> {
  const key = 'hadith-meta';
  if (memCache.has(key)) return memCache.get(key) as HadithMetaIndex;
  const res = await fetch(`${import.meta.env.BASE_URL}data/hadith-meta.json`);
  if (!res.ok) throw new Error('Gagal memuat indeks kitab hadits.');
  const data = (await res.json()) as HadithMetaIndex;
  memCache.set(key, data);
  return data;
}

export async function fetchHadithSection(
  bookId: string,
  sectionId: number | string,
  isSahihBook: boolean
): Promise<HadithEntry[]> {
  const key = `hadith-sec-${bookId}-${sectionId}`;
  if (memCache.has(key)) return memCache.get(key) as HadithEntry[];

  const [indRes, araRes] = await Promise.all([
    fetch(`${HADITH_CDN}/ind-${bookId}/sections/${sectionId}.min.json`),
    fetch(`${HADITH_CDN}/ara-${bookId}/sections/${sectionId}.min.json`),
  ]);

  if (!indRes.ok) {
    throw new Error('Gagal memuat hadits. Periksa koneksi internet lalu coba lagi.');
  }

  const indJson = (await indRes.json()) as {
    hadiths?: Array<{
      hadithnumber: number;
      arabicnumber?: number | string;
      text?: string;
      grades?: Array<{name?: string; grade?: string}>;
    }>;
  };
  const araJson = araRes.ok
    ? ((await araRes.json()) as {
        hadiths?: Array<{
          hadithnumber: number;
          text?: string;
        }>;
      })
    : {hadiths: []};

  const araMap = new Map<number, string>();
  for (const h of araJson.hadiths || []) {
    if (typeof h.hadithnumber === 'number' && h.text) {
      araMap.set(h.hadithnumber, h.text.trim());
    }
  }

  const entries: HadithEntry[] = (indJson.hadiths || []).map((h) => {
    const firstGrade = h.grades?.find((g) => g?.grade)?.grade;
    return {
      hadithNumber: h.hadithnumber,
      arabicNumber: h.arabicnumber,
      arabic: araMap.get(h.hadithnumber) || '',
      indonesian: (h.text || '').trim(),
      grade: firstGrade || (isSahihBook ? 'Shahih' : undefined),
    };
  });

  memCache.set(key, entries);
  return entries;
}

export async function fetchKitabCatalog(): Promise<KitabCatalog> {
  const key = 'kitab-catalog';
  if (memCache.has(key)) return memCache.get(key) as KitabCatalog;

  const [indexRes, hikmahRes] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/kitab-kuning-index.json`),
    fetch(`${import.meta.env.BASE_URL}data/kitab-hikmah.json`).catch(() => null),
  ]);
  if (!indexRes.ok) throw new Error('Gagal memuat katalog Kitab Kuning.');

  const raw = (await indexRes.json()) as {
    source: string;
    totalBooks: number;
    subcategories: KitabSubcategory[];
    books: Array<[number, number, string]>;
  };

  interface RawHikmah {
    categories: Array<{id: string; label: string; desc: string}>;
    books: Array<{
      id: number;
      hikmahCat: string;
      titleId?: string;
      descId?: string;
      featured?: boolean;
    }>;
  }

  const hikmahRaw =
    hikmahRes && hikmahRes.ok ? ((await hikmahRes.json()) as RawHikmah) : {categories: [], books: []};
  const hikmahById = new Map<number, RawHikmah['books'][number]>();
  const hikmahCatCounts: Record<string, number> = {};
  for (const h of hikmahRaw.books || []) {
    hikmahById.set(h.id, h);
    hikmahCatCounts[h.hikmahCat] = (hikmahCatCounts[h.hikmahCat] || 0) + 1;
  }

  const books: KitabBookEntry[] = raw.books.map(([id, subIdx, slug]) => {
    const sub = raw.subcategories[subIdx];
    const titlePart = slug.includes('__') ? slug.split('__').slice(1).join('__') : slug;
    const h = hikmahById.get(id);
    return {
      id,
      subIdx,
      slug,
      title: titlePart.replace(/-/g, ' ').trim(),
      group: sub?.group || 'umum',
      groupLabel: sub?.groupLabel || 'Umum',
      subLabel: sub?.label || 'Umum',
      folder: sub?.folder || '',
      hikmahCat: h?.hikmahCat,
      titleId: h?.titleId,
      descId: h?.descId,
      featured: h?.featured,
    };
  });

  const hikmahCategories: HikmahCategoryMeta[] = (hikmahRaw.categories || []).map((cat) => ({
    ...cat,
    count: hikmahCatCounts[cat.id] || 0,
  }));

  const catalog: KitabCatalog = {
    source: raw.source,
    totalBooks: raw.totalBooks,
    subcategories: raw.subcategories,
    books,
    hikmahCategories,
    hikmahCount: hikmahById.size,
  };
  memCache.set(key, catalog);
  return catalog;
}

function buildBookBaseUrl(book: KitabBookEntry): string {
  return `${SHAMELA_RAW}/${encodeURIComponent(book.folder)}/${encodeURIComponent(book.slug)}`;
}

export async function fetchKitabMetadata(book: KitabBookEntry): Promise<KitabMetadata> {
  const key = `kitab-meta-${book.id}`;
  if (memCache.has(key)) return memCache.get(key) as KitabMetadata;
  const res = await fetch(`${buildBookBaseUrl(book)}/book_metadata.json`);
  if (!res.ok) throw new Error('Gagal memuat detail kitab.');
  const rawMeta = (await res.json()) as KitabMetadata;
  const meta: KitabMetadata = {
    ...rawMeta,
    title_ar: stripShamelaMarkup(rawMeta.title_ar || ''),
    main_author_name_ar: rawMeta.main_author_name_ar
      ? stripShamelaMarkup(rawMeta.main_author_name_ar)
      : undefined,
    betaka_text: rawMeta.betaka_text ? stripShamelaMarkup(rawMeta.betaka_text) : undefined,
  };
  memCache.set(key, meta);
  return meta;
}

export async function fetchKitabToc(book: KitabBookEntry): Promise<KitabTocItem[]> {
  const key = `kitab-toc-${book.id}`;
  if (memCache.has(key)) return memCache.get(key) as KitabTocItem[];
  try {
    const res = await fetch(`${buildBookBaseUrl(book)}/toc.jsonl`, {
      headers: {Range: 'bytes=0-32767'},
    });
    if (!res.ok) return [];
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    // Drop possibly truncated trailing line on partial response
    const safeLines = res.status === 206 && lines.length > 1 ? lines.slice(0, -1) : lines;
    const items: KitabTocItem[] = [];
    for (const line of safeLines) {
      try {
        const parsed = JSON.parse(line) as KitabTocItem;
        const cleanTitle = stripShamelaMarkup(parsed?.title_text || '');
        if (cleanTitle) items.push({...parsed, title_text: cleanTitle});
      } catch {
        // skip partial/invalid line
      }
    }
    memCache.set(key, items);
    return items;
  } catch {
    return [];
  }
}

export async function fetchKitabPagesChunk(
  book: KitabBookEntry,
  startByte = 0,
  chunkBytes = 120000
): Promise<{pages: KitabPage[]; nextByte: number; hasMore: boolean}> {
  const endByte = startByte + chunkBytes - 1;
  const res = await fetch(`${buildBookBaseUrl(book)}/pages.jsonl`, {
    headers: {Range: `bytes=${startByte}-${endByte}`},
  });
  if (!res.ok && res.status !== 206) {
    throw new Error('Gagal memuat isi halaman kitab. Periksa koneksi internet.');
  }

  const contentRange = res.headers.get('content-range') || '';
  const totalMatch = contentRange.match(/\/(\d+)$/);
  const totalSize = totalMatch ? Number(totalMatch[1]) : 0;

  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const decoder = new TextDecoder('utf-8', {fatal: false});
  const text = decoder.decode(bytes);

  const isPartial = res.status === 206 && (totalSize === 0 || endByte < totalSize - 1);
  let consumedBytes = bytes.byteLength;
  const rawLines = text.split('\n');
  let validLines = rawLines;

  if (isPartial && rawLines.length > 1) {
    const lastLine = rawLines[rawLines.length - 1];
    validLines = rawLines.slice(0, -1);
    const trailingBytes = new TextEncoder().encode(lastLine).byteLength;
    consumedBytes = Math.max(0, bytes.byteLength - trailingBytes);
  }

  const pages: KitabPage[] = [];
  for (const line of validLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const obj = JSON.parse(trimmed) as Partial<KitabPage>;
      if (typeof obj.body === 'string') {
        const blocks = parseShamelaBlocks(obj.body);
        const cleanBody = blocks.length > 0
          ? blocks.map((b) => b.content).join('\n\n')
          : stripShamelaMarkup(obj.body);
        const cleanFootnotes = obj.footnotes ? cleanFootnotesRaw(String(obj.footnotes)) : null;
        pages.push({
          page_id: obj.page_id ?? pages.length,
          page_num: obj.page_num ?? pages.length + 1,
          part: obj.part ?? null,
          body: cleanBody,
          blocks: blocks.length > 0 ? blocks : undefined,
          footnotes: cleanFootnotes && cleanFootnotes.length > 0 ? cleanFootnotes : null,
        });
      }
    } catch {
      // ignore truncated line
    }
  }

  const nextByte = startByte + consumedBytes;
  const hasMore = isPartial && (totalSize === 0 ? consumedBytes > 0 : nextByte < totalSize);
  return {pages, nextByte, hasMore};
}
