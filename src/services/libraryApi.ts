import {Capacitor, CapacitorHttp} from '@capacitor/core';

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
const TITLE_CACHE_KEY = 'ruang-ramadan-kitab-title-id-cache-v2';
const TEXT_CACHE_KEY = 'ruang-ramadan-kitab-text-id-cache-v3';
const MYMEMORY_CONTACT = 'aedstudiocreative@gmail.com';
const PROVIDER_COOLDOWN_MS = 45_000;
const MIN_TRANSLATE_INTERVAL_MS = 100;

type TranslateProviderId = 'clients5' | 'google-single' | 'mymemory';
type TranslatePriority = 'high' | 'low';

interface QueuedTranslateTask {
  priority: TranslatePriority;
  run: () => void;
}

const memCache = new Map<string, unknown>();
const textTransCache = new Map<string, string>();
let titleCache: Record<string, string> | null = null;
let textCacheLoaded = false;
let textCachePersistTimer: number | null = null;
const pendingHighQueue: QueuedTranslateTask[] = [];
const pendingLowQueue: QueuedTranslateTask[] = [];
let queueActive = false;
let lastTranslateAt = 0;
const providerCooldownUntil: Record<TranslateProviderId, number> = {
  clients5: 0,
  'google-single': 0,
  mymemory: 0,
};

export function resetTranslationCooldowns() {
  providerCooldownUntil.clients5 = 0;
  providerCooldownUntil['google-single'] = 0;
  providerCooldownUntil.mymemory = 0;
}

function loadTextCache() {
  if (textCacheLoaded) return;
  textCacheLoaded = true;
  try {
    const raw = localStorage.getItem(TEXT_CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, string>;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string' && v.trim()) {
        textTransCache.set(k, v);
      }
    }
  } catch {
    // ignore storage read errors
  }
}

function setCachedTranslation(key: string, value: string) {
  loadTextCache();
  if (!value.trim()) return;
  textTransCache.set(key, value);
  if (textCachePersistTimer !== null) return;
  textCachePersistTimer = window.setTimeout(() => {
    textCachePersistTimer = null;
    try {
      const entries = Array.from(textTransCache.entries());
      // Keep bounded LRU slice to avoid filling localStorage on Android WebView
      const kept = entries.length > 260 ? entries.slice(entries.length - 220) : entries;
      const obj: Record<string, string> = {};
      for (const [k, v] of kept) {
        if (k.length <= 1600 && v.length <= 4500) {
          obj[k] = v;
        }
      }
      localStorage.setItem(TEXT_CACHE_KEY, JSON.stringify(obj));
    } catch {
      // ignore storage quota errors
    }
  }, 450);
}

function getCachedTranslation(key: string): string | undefined {
  loadTextCache();
  return textTransCache.get(key);
}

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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function parseGoogleTranslateJson(data: unknown): string | null {
  if (!Array.isArray(data) || data.length === 0) return null;

  // Format A (clients5 /translate_a/t): ["translated"] or [["translated", "src"]]
  if (typeof data[0] === 'string') {
    const joined = (data as unknown[])
      .filter((x): x is string => typeof x === 'string')
      .join(' ')
      .trim();
    return joined || null;
  }

  // Format B (translate_a/single): [[["translated", "src", ...], ...], ...]
  if (Array.isArray(data[0])) {
    const first = data[0] as unknown[];
    if (typeof first[0] === 'string' && first.length <= 2 && data.length <= 3) {
      const joined = (data as unknown[])
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join(' ')
        .trim();
      if (joined) return joined;
    }
    const out = first
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    return out || null;
  }

  return null;
}

function safeParseJsonText(raw: unknown): unknown {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return null;
  }
}

function countArabicLetters(text: string): number {
  const m = text.match(/[\u0600-\u06FF]/g);
  return m ? m.length : 0;
}

function isUsableTranslation(source: string, candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  if (/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID TARGET LANGUAGE/i.test(trimmed)) return false;

  const srcArabic = countArabicLetters(source);
  if (srcArabic >= 8) {
    // Reject verbatim echoed Arabic or mostly-untranslated Arabic output
    if (trimmed === source.trim()) return false;
    const outArabic = countArabicLetters(trimmed);
    if (outArabic > 0 && outArabic / srcArabic >= 0.65) {
      return false;
    }
  }
  return true;
}

async function httpRequestJson(
  url: string,
  options?: {method?: 'GET' | 'POST'; formBody?: Record<string, string>}
): Promise<{status: number; data: unknown}> {
  const method = options?.method || 'GET';
  const encodedBody = options?.formBody
    ? Object.entries(options.formBody)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&')
    : undefined;

  const headers: Record<string, string> = {
    Accept: 'application/json, text/plain, */*',
  };
  if (method === 'POST' && encodedBody) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
  }

  // On native Android APK, use CapacitorHttp FIRST to bypass WebView CORS/origin blocks
  if (Capacitor.isNativePlatform()) {
    try {
      const nativeRes = await CapacitorHttp.request({
        url,
        method,
        headers: {
          ...headers,
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
        },
        data: encodedBody,
        responseType: 'text',
        connectTimeout: 9_000,
        readTimeout: 12_000,
      });
      return {status: nativeRes.status, data: safeParseJsonText(nativeRes.data)};
    } catch {
      // Fall through to standard fetch as secondary attempt
    }
  }

  if (typeof fetch === 'function') {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 9000) : null;
    try {
      const res = await fetch(url, {
        method,
        headers,
        body: method === 'POST' ? encodedBody : undefined,
        signal: controller?.signal,
      });
      if (timer !== null) window.clearTimeout(timer);
      const rawText = await res.text().catch(() => '');
      return {status: res.status, data: safeParseJsonText(rawText)};
    } catch {
      if (timer !== null) window.clearTimeout(timer);
      throw new Error('Koneksi terjemahan gagal.');
    }
  }

  throw new Error('Koneksi terjemahan gagal.');
}

async function callClients5Provider(text: string): Promise<string> {
  if (Date.now() < providerCooldownUntil.clients5) {
    throw new Error('clients5 cooldown');
  }
  const usePost = text.length > 260;
  const baseUrl = 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ar&tl=id';
  const {status, data} = usePost
    ? await httpRequestJson(baseUrl, {method: 'POST', formBody: {q: text}})
    : await httpRequestJson(`${baseUrl}&q=${encodeURIComponent(text)}`);

  if (status === 429 || status === 403 || status >= 500) {
    providerCooldownUntil.clients5 = Date.now() + PROVIDER_COOLDOWN_MS;
    throw new Error(`clients5 HTTP ${status}`);
  }
  if (status < 200 || status >= 300) {
    throw new Error(`clients5 HTTP ${status}`);
  }
  const parsed = parseGoogleTranslateJson(data);
  if (!parsed) throw new Error('clients5 respons tidak valid');
  const decoded = decodeHtmlEntities(parsed).trim();
  if (!isUsableTranslation(text, decoded)) throw new Error('clients5 hasil tidak sesuai');
  return decoded;
}

async function callGoogleSingleProvider(text: string): Promise<string> {
  if (Date.now() < providerCooldownUntil['google-single']) {
    throw new Error('google-single cooldown');
  }
  const usePost = text.length > 260;
  const baseUrl = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=ar&tl=id&dt=t';
  const {status, data} = usePost
    ? await httpRequestJson(baseUrl, {method: 'POST', formBody: {q: text}})
    : await httpRequestJson(`${baseUrl}&q=${encodeURIComponent(text)}`);

  if (status === 429 || status === 403 || status >= 500) {
    providerCooldownUntil['google-single'] = Date.now() + PROVIDER_COOLDOWN_MS;
    throw new Error(`google-single HTTP ${status}`);
  }
  if (status < 200 || status >= 300) {
    throw new Error(`google-single HTTP ${status}`);
  }
  const parsed = parseGoogleTranslateJson(data);
  if (!parsed) throw new Error('google-single respons tidak valid');
  const decoded = decodeHtmlEntities(parsed).trim();
  if (!isUsableTranslation(text, decoded)) throw new Error('google-single hasil tidak sesuai');
  return decoded;
}

async function callMyMemoryProvider(text: string): Promise<string> {
  if (Date.now() < providerCooldownUntil.mymemory) {
    throw new Error('mymemory cooldown');
  }
  const subChunks = chunkTextForTranslate(text, 360);
  const translatedParts: string[] = [];

  for (const part of subChunks) {
    if (!part.trim()) continue;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(part)}&langpair=ar|id&de=${encodeURIComponent(MYMEMORY_CONTACT)}`;
    const {status, data} = await httpRequestJson(url);
    if (status === 429 || status === 403 || status >= 500) {
      providerCooldownUntil.mymemory = Date.now() + PROVIDER_COOLDOWN_MS;
      throw new Error(`mymemory HTTP ${status}`);
    }
    const obj = data as {
      responseStatus?: number | string;
      quotaFinished?: boolean;
      responseData?: {translatedText?: string};
    } | null;
    if (obj?.quotaFinished) {
      providerCooldownUntil.mymemory = Date.now() + PROVIDER_COOLDOWN_MS * 5;
      throw new Error('mymemory kuota habis');
    }
    const rawText = obj?.responseData?.translatedText || '';
    const decoded = decodeHtmlEntities(rawText).trim();
    if (Number(obj?.responseStatus) !== 200 || !isUsableTranslation(part, decoded)) {
      throw new Error('mymemory gagal');
    }
    translatedParts.push(decoded);
    if (subChunks.length > 1) {
      await sleep(110);
    }
  }

  const combined = translatedParts.join('\n').trim();
  if (!combined) throw new Error('mymemory kosong');
  return combined;
}

function drainTranslateQueue() {
  if (queueActive) return;
  const next = pendingHighQueue.shift() || pendingLowQueue.shift();
  if (!next) return;
  queueActive = true;
  next.run();
}

function enqueueTranslate<T>(fn: () => Promise<T>, priority: TranslatePriority = 'high'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const task: QueuedTranslateTask = {
      priority,
      run: () => {
        (async () => {
          try {
            const elapsed = Date.now() - lastTranslateAt;
            if (elapsed < MIN_TRANSLATE_INTERVAL_MS) {
              await sleep(MIN_TRANSLATE_INTERVAL_MS - elapsed);
            }
            lastTranslateAt = Date.now();
            resolve(await fn());
          } catch (err) {
            reject(err);
          } finally {
            queueActive = false;
            drainTranslateQueue();
          }
        })();
      },
    };
    if (priority === 'high') {
      pendingHighQueue.push(task);
    } else {
      pendingLowQueue.push(task);
    }
    drainTranslateQueue();
  });
}

async function fetchSingleTranslation(
  text: string,
  priority: TranslatePriority = 'high'
): Promise<string> {
  const cleaned = text.trim();
  if (!cleaned) return '';

  return enqueueTranslate(async () => {
    const attempts: Array<() => Promise<string>> = [
      () => callClients5Provider(cleaned),
      () => callGoogleSingleProvider(cleaned),
      () => callMyMemoryProvider(cleaned),
    ];

    let lastErr: unknown;
    for (const attempt of attempts) {
      try {
        const result = await attempt();
        if (result && result.trim()) {
          return result.trim();
        }
      } catch (err) {
        lastErr = err;
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error('Gagal menerjemahkan teks.');
  }, priority);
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

const KBBI_WORD_REPLACEMENTS: Array<[RegExp, string]> = [
  // Istilah keislaman baku sesuai KBBI VI
  [/\bshol+a+t\b|\bshal+a+t\b|\bsolat\b/gi, 'salat'],
  [/\bsholawat\b|\bshalawat\b|\bsolawat\b/gi, 'selawat'],
  [/\bhadist\b|\bhadits\b|\bhadeeth\b/gi, 'hadis'],
  [/\bdzikir\b|\bdzkr\b/gi, 'zikir'],
  [/\badzan\b/gi, 'azan'],
  [/\bmuadzin\b/gi, 'muazin'],
  [/\bwudhu['’]?\b/gi, 'wudu'],
  [/\bmadzhab\b/gi, 'mazhab'],
  [/\bdzolim\b|\bdzalim\b|\bzhalim\b|\bdhalim\b/gi, 'zalim'],
  [/\bkezholiman\b|\bkezhaliman\b|\bkezdaliman\b|\bkedzaliman\b/gi, 'kezaliman'],
  [/\bmenzhalimi\b|\bmendzolimi\b|\bmendzalimi\b/gi, 'menzalimi'],
  [/\bustadz\b|\bustad\b/gi, 'ustaz'],
  [/\bshohih\b|\bshahih\b|\bsaheeh\b/gi, 'sahih'],
  [/\bdho['’]?if\b|\bdha['’]?if\b|\bda['’]if\b/gi, 'daif'],
  [/\bshodaqoh\b|\bshadaqah\b|\bsodakoh\b|\bshodakoh\b/gi, 'sedekah'],
  [/\bsyaithon\b|\bsyaithan\b|\bsyetan\b/gi, 'setan'],
  [/\bakhlaq\b/gi, 'akhlak'],
  [/\baqidah\b/gi, 'akidah'],
  [/\btaqwa\b/gi, 'takwa'],
  [/\bbertaqwa\b/gi, 'bertakwa'],
  [/\bketakwaan\b|\bketaqwaan\b/gi, 'ketakwaan'],
  [/\bfiqih\b|\bfiqh\b/gi, 'fikih'],
  [/\bmu['’]min\b/gi, 'mukmin'],
  [/\bmu['’]jizat\b/gi, 'mukjizat'],
  [/\bdo['’]a\b/gi, 'doa'],
  [/\bberdo['’]a\b/gi, 'berdoa'],
  [/\bsunnah\b/gi, 'sunah'],
  [/\bummat\b/gi, 'umat'],
  [/\brohmat\b/gi, 'rahmat'],
  [/\brizqi\b|\brejeki\b|\brizki\b/gi, 'rezeki'],
  [/\bhakekat\b/gi, 'hakikat'],
  [/\bnasehat\b/gi, 'nasihat'],
  [/\bmenasehati\b/gi, 'menasihati'],
  [/\bsyafa['’]at\b/gi, 'syafaat'],
  [/\btaubat\b/gi, 'tobat'],
  [/\bbertaubat\b/gi, 'bertobat'],
  [/\bkhutbah\b/gi, 'khotbah'],
  [/\bqurban\b/gi, 'kurban'],
  [/\bjama['’]?ah\b/gi, 'jemaah'],
  [/\bfardhu\b/gi, 'fardu'],
  [/\bidzin\b|\bijin\b/gi, 'izin'],
  [/\bdhuhur\b|\bdzuhur\b/gi, 'zuhur'],
  [/\bashar\b/gi, 'asar'],
  [/\bmaghrib\b/gi, 'magrib'],
  [/\bisya['’](?=$|[\s.,;:!?)\]])/gi, 'isya'],
  [/\b(?:ramadhan|ramadlan)\b/gi, 'Ramadan'],
  [/\b(?:jum['’]at|jumaat)\b/gi, 'Jumat'],
  [/\bsyari['’]at\b/gi, 'syariat'],
  [/\bma['’]ruf\b/gi, 'makruf'],
  [/\bni['’]mat\b/gi, 'nikmat'],
  [/\bta['’]at\b/gi, 'taat'],
  [/\btahajjud\b/gi, 'tahajud'],
  [/\bruku['’](?=$|[\s.,;:!?)\]])/gi, 'rukuk'],
  [/\braka['’]at\b/gi, 'rakaat'],
  [/\bijma['’](?=$|[\s.,;:!?)\]])/gi, 'ijmak'],
  [/\bqiyas\b/gi, 'kias'],
  [/\bqadha['’]?(?=$|[\s.,;:!?)\]])/gi, 'qada'],
  [/\bsyuhada['’](?=$|[\s.,;:!?)\]])/gi, 'syuhada'],
  [/\bulama['’](?=$|[\s.,;:!?)\]])/gi, 'ulama'],
  [/\bfuqaha['’](?=$|[\s.,;:!?)\]])/gi, 'fuqaha'],
  [/\bridho\b/gi, 'rida'],
  [/\bmeridhoi\b|\bmeridhai\b/gi, 'meridai'],
  [/\bkabah\b/gi, "Ka'bah"],
  [/\bmu['’]amalah\b/gi, 'muamalah'],
  [/\bsyaikh\b|\bsyeikh\b/gi, 'syekh'],
  // Kata serapan / ejaan umum nonbaku sesuai KBBI & EYD V
  [/\baktifitas\b/gi, 'aktivitas'],
  [/\bkwalitas\b/gi, 'kualitas'],
  [/\bsistim\b/gi, 'sistem'],
  [/\bpraktek\b/gi, 'praktik'],
  [/\bresiko\b/gi, 'risiko'],
  [/\banalisa\b/gi, 'analisis'],
  [/\bobyek\b/gi, 'objek'],
  [/\bsubyek\b/gi, 'subjek'],
  [/\bjadual\b/gi, 'jadwal'],
  [/\bfaham\b/gi, 'paham'],
  [/\bfikir\b/gi, 'pikir'],
  [/\bberfikir\b/gi, 'berpikir'],
  [/\bsekedar\b/gi, 'sekadar'],
  [/\bsilahkan\b/gi, 'silakan'],
  [/\bterimakasih\b/gi, 'terima kasih'],
  [/\bmerubah\b/gi, 'mengubah'],
  [/\bdidalam\b/gi, 'di dalam'],
  [/\bdiatas\b/gi, 'di atas'],
  [/\bdibawah\b/gi, 'di bawah'],
  [/\bdibulan\b/gi, 'di bulan'],
  [/\bdisini\b/gi, 'di sini'],
  [/\bdisana\b/gi, 'di sana'],
  [/\bdiantara\b/gi, 'di antara'],
];

function applySourceCase(source: string, replacement: string): string {
  if (source.length > 1 && source === source.toUpperCase()) {
    return replacement.toUpperCase();
  }
  if (source[0] && source[0] === source[0].toUpperCase() && source[0] !== source[0].toLowerCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

export function normalizeToKBBI(input: string): string {
  if (!input) return '';
  let s = input;

  // Harmonize Al-Qur'an spelling consistently
  s = s.replace(/\b(?:al[\s-]?qur['’]?an|alquran)\b/gi, "Al-Qur'an");

  // Fix frequent machine-translation religious phrasing ("Tuhan" -> "Allah" in explicit Islamic formulas)
  s = s.replace(/\bDengan menyebut nama Tuhan Yang Maha\b/gi, 'Dengan menyebut nama Allah Yang Maha');
  s = s.replace(/\bSegala puji bagi Tuhan\b/gi, 'Segala puji bagi Allah');
  s = s.replace(/\b(atas izin|demi|insya|masya)\s+Tuhan\b/gi, (m, p: string) => {
    const pl = p.toLowerCase();
    if (pl === 'insya') return applySourceCase(m, 'insyaallah');
    if (pl === 'masya') return applySourceCase(m, 'masyaallah');
    return `${p} Allah`;
  });
  s = s.replace(/\bhamba-hamba Tuhan\b/gi, 'hamba-hamba Allah');
  s = s.replace(/\b(?:Al-)?Shamila(?:h)?\b/g, 'Asy-Syamilah');

  // Clean MyMemory inline parenthetical dashes: "-semoga Allah merahmati beliau-" -> " (semoga Allah merahmati beliau) "
  s = s.replace(/\s*-\s*(semoga Allah[^-\n]{3,45})\s*-\s*/gi, ' ($1) ');

  // Apply KBBI lexical replacements preserving case
  for (const [pattern, replacement] of KBBI_WORD_REPLACEMENTS) {
    s = s.replace(pattern, (match) => applySourceCase(match, replacement));
  }

  // Standardize EYD V suffix -Nya for divine/prophetic references
  s = s.replace(/\b(Allah|Tuhan|Rasul|Nabi|kitab|rahmat|nikmat|hamba|firman|ciptaan|takdir|izin|rida)\s+nya\b/gi, '$1-Nya');
  s = s.replace(/\b(hamba|rasul|nabi|kitab|rahmat|nikmat|izin|ridha|rida|takdir|firman|ciptaan)-nya\b/gi, '$1-Nya');

  // Tidy spaces & punctuation
  s = s.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([.,;:!?])/g, '$1');

  // Capitalize first letter of each paragraph/sentence (EYD V), skipping common abbreviations
  s = s.replace(/(^|\n\s*|[.!?]\s+)([a-zà-öø-ÿ])/g, (match, prefix: string, ch: string, offset: number, whole: string) => {
    if (prefix.includes('.')) {
      const before = whole.slice(Math.max(0, offset - 10), offset + prefix.length).toLowerCase();
      if (/\b(?:hlm|hal|no|dkk|dsb|dll|dst|mis|cet|vol|juz|h|s\.a\.w|a\.s|r\.a)\.\s+$/.test(before)) {
        return match;
      }
    }
    return `${prefix}${ch.toUpperCase()}`;
  });

  return s.trim();
}

export function cleanTranslatedIndonesian(raw: string): string {
  if (!raw) return '';
  const protectedTokens: string[] = [];
  const stash = (value: string) => {
    const idx = protectedTokens.push(value) - 1;
    return `\uE000${idx}\uE001`;
  };

  let s = decodeHtmlEntities(raw)
    .replace(/\u00AC/g, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF\u00AD]/g, '')
    .replace(/،/g, ', ')
    .replace(/؛/g, '; ')
    .replace(/(?:\.\s+){2,}\./g, '…');

  // Protect URLs and dotted Islamic/Indonesian abbreviations so punctuation spacing never splits them
  s = s.replace(/https?:\/\/\S+|www\.\S+/gi, (m) => stash(m));
  s = s.replace(/\b(?:s\.a\.w|a\.s|r\.a|w\.t|q\.s|h\.r)\.(?=\s|[.,;:!?)\]"'»”]|$)/gi, (m) => stash(m));
  s = s.replace(/\b(?:s\.a\.w|a\.s|r\.a|w\.t|q\.s|h\.r)\.(?=[A-Za-zÀ-öø-ÿ])/gi, (m) => `${stash(m)} `);

  s = s
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\[\s+/g, '[')
    .replace(/\s+\]/g, ']')
    .replace(/[ \t]+([.,;:!?])/g, '$1')
    .replace(/([.,;:])(?=[^\s0-9.,;:!?)\]"'»”\uE000])/g, '$1 ')
    .replace(/[ \t]{2,}/g, ' ');

  // Restore protected tokens
  s = s.replace(/\uE000(\d+)\uE001/g, (_m, i: string) => protectedTokens[Number(i)] || '');

  s = normalizeArabicDigits(s);
  s = s
    .split('\n')
    .map((line) => line.replace(/[ \t]{2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return normalizeToKBBI(s);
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

export async function translateArabicToIndonesian(
  text: string,
  priority: TranslatePriority = 'high'
): Promise<string> {
  const prepared = expandArabicHonorifics(stripShamelaMarkup(text));
  if (!prepared) return '';
  const cached = getCachedTranslation(prepared);
  if (cached && isUsableTranslation(prepared, cached)) {
    return cleanTranslatedIndonesian(cached);
  }

  const chunks = chunkTextForTranslate(prepared, 900);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    const chunkCached = getCachedTranslation(chunk);
    if (chunkCached && isUsableTranslation(chunk, chunkCached)) {
      translatedChunks.push(cleanTranslatedIndonesian(chunkCached));
    } else {
      const out = cleanTranslatedIndonesian(await fetchSingleTranslation(chunk, priority));
      if (out && isUsableTranslation(chunk, out)) {
        setCachedTranslation(chunk, out);
      }
      translatedChunks.push(out);
    }
  }
  const combined = cleanTranslatedIndonesian(translatedChunks.join('\n\n'));
  if (combined && isUsableTranslation(prepared, combined)) {
    setCachedTranslation(prepared, combined);
  }
  return combined;
}

export async function translateFootnoteItems(rawFootnotes: string): Promise<FootnoteItem[]> {
  const items = parseFootnoteItems(rawFootnotes);
  if (items.length === 0) return [];

  const preparedTexts = items.map((item) => expandArabicHonorifics(item.text));

  // Translate single-line batch together when possible for speed & consistency
  const canBatch =
    items.length > 1 &&
    items.length <= 10 &&
    preparedTexts.every((t) => !t.includes('\n')) &&
    preparedTexts.join('\n').length <= 850;

  if (canBatch) {
    const batchKey = `fn-batch:${preparedTexts.join('\n')}`;
    let joinedOut = getCachedTranslation(batchKey);
    if (!joinedOut) {
      joinedOut = await fetchSingleTranslation(preparedTexts.join('\n'), 'high');
      setCachedTranslation(batchKey, joinedOut);
    }
    const lines = joinedOut.split(/\r?\n/).map((l) => l.trim());
    if (lines.length === items.length && lines.every((l) => l.length > 0)) {
      return items.map((item, idx) => ({
        marker: item.marker,
        text: cleanTranslatedIndonesian(lines[idx].replace(/^[-–—:=]+\s*/, '')),
      }));
    }
  }

  // Fallback: translate sequentially so markers stay aligned 1:1 without bursting 429s
  const results: FootnoteItem[] = [];
  for (const item of items) {
    const out = await translateArabicToIndonesian(item.text, 'high');
    const cleaned = out.replace(/^[-–—:=]+\s*/, '').trim();
    if (cleaned) {
      results.push({marker: item.marker, text: cleaned});
    }
  }
  return results;
}

export async function translateTitlesBatch(
  titles: string[],
  priority: TranslatePriority = 'low'
): Promise<Record<string, string>> {
  const cache = getTitleCache();
  const uniqueMissing = Array.from(
    new Set(titles.map((t) => t.trim()).filter((t) => t.length > 0 && !cache[t]))
  );
  if (uniqueMissing.length === 0) return {};

  const result: Record<string, string> = {};
  const batchSize = 8;
  for (let i = 0; i < uniqueMissing.length; i += batchSize) {
    const batch = uniqueMissing.slice(i, i + batchSize);
    const joined = batch.join('\n');
    try {
      const translated = await fetchSingleTranslation(joined, priority);
      const lines = translated.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length === batch.length) {
        for (let j = 0; j < batch.length; j++) {
          const cleanLine = cleanTranslatedIndonesian(lines[j]);
          if (cleanLine && isUsableTranslation(batch[j], cleanLine)) {
            cache[batch[j]] = cleanLine;
            result[batch[j]] = cleanLine;
          }
        }
      } else {
        for (const item of batch) {
          try {
            const one = cleanTranslatedIndonesian(await fetchSingleTranslation(item, priority));
            if (one && isUsableTranslation(item, one)) {
              cache[item] = one;
              result[item] = one;
            }
          } catch {
            break;
          }
        }
      }
    } catch {
      // Stop further batches on failure so we don't spam rate-limited endpoints
      break;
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
