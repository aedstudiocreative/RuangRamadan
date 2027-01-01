import {App as CapApp} from '@capacitor/app';
import {Capacitor, CapacitorHttp} from '@capacitor/core';

export const APP_VERSION_NAME = '2.0.0';
export const GITHUB_REPO = 'aedstudiocreative/RuangRamadan';

export const LATEST_MANIFEST_URL = `https://github.com/${GITHUB_REPO}/releases/download/latest/update-info.json`;
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export const RELEASES_LIST_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=5`;
export const ACTIONS_RUNS_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/actions/runs?per_page=6&branch=main`;
export const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases`;
export const ACTIONS_PAGE_URL = `https://github.com/${GITHUB_REPO}/actions`;

export function isAllowedUpdateUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'github.com') {
      return parsed.pathname.toLowerCase().startsWith(`/${GITHUB_REPO.toLowerCase()}/`);
    }
    return (
      host === 'objects.githubusercontent.com' ||
      host === 'release-assets.githubusercontent.com'
    );
  } catch {
    return false;
  }
}

const LAST_CHECK_KEY = 'ruang-ramadan-update-last-check-v1';
const DISMISSED_BUILD_KEY = 'ruang-ramadan-update-dismissed-v1';
const AUTO_CHECK_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes

export interface InstalledAppInfo {
  versionName: string;
  versionCode: number;
  isNativeAndroid: boolean;
}

export interface LatestBuildInfo {
  source: 'manifest' | 'release' | 'actions';
  versionName: string;
  versionCode: number;
  runNumber: number;
  channel: 'release' | 'debug' | 'build';
  signingMode?: string;
  builtAt: string;
  commitSha?: string;
  commitMessage?: string;
  apkFileName?: string;
  apkSizeBytes?: number;
  sha256?: string;
  downloadUrl: string;
  debugDownloadUrl?: string;
  releaseUrl: string;
  runUrl?: string;
  notes?: string;
}

export interface UpdateCheckResult {
  installed: InstalledAppInfo;
  latest: LatestBuildInfo | null;
  hasUpdate: boolean;
  checkedAt: number;
  error?: string;
}

interface NativeVersionBridge {
  getAppVersionInfo?: () => string;
  openExternalUrl?: (url: string) => void;
}

function getNativeBridge(): NativeVersionBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as {RuangRamadanAdzan?: NativeVersionBridge}).RuangRamadanAdzan;
}

function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function getInstalledAppInfo(): Promise<InstalledAppInfo> {
  if (!isNativeAndroid()) {
    return {versionName: APP_VERSION_NAME, versionCode: 0, isNativeAndroid: false};
  }

  try {
    const info = await CapApp.getInfo();
    const versionName = (info.version || APP_VERSION_NAME).replace(/^v/i, '');
    const versionCode = Number.parseInt(String(info.build || '0'), 10);
    if (Number.isFinite(versionCode) && versionCode > 0) {
      return {versionName, versionCode, isNativeAndroid: true};
    }
  } catch {
    // fall through to native Java bridge
  }

  try {
    const raw = getNativeBridge()?.getAppVersionInfo?.();
    if (raw) {
      const parsed = JSON.parse(raw) as {versionName?: string; versionCode?: number};
      return {
        versionName: (parsed.versionName || APP_VERSION_NAME).replace(/^v/i, ''),
        versionCode: Number(parsed.versionCode || 0),
        isNativeAndroid: true,
      };
    }
  } catch {
    // ignore
  }

  return {versionName: APP_VERSION_NAME, versionCode: 0, isNativeAndroid: true};
}

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const av = pa[i] || 0;
    const bv = pb[i] || 0;
    if (av !== bv) return av > bv ? 1 : -1;
  }
  return 0;
}

export function getBuildIdentity(build: LatestBuildInfo): string {
  if (build.versionCode > 0) return `code-${build.versionCode}`;
  if (build.runNumber > 0) return `run-${build.runNumber}`;
  return `ver-${build.versionName}-${build.commitSha || build.builtAt}`;
}

export function isBuildDismissed(build: LatestBuildInfo): boolean {
  try {
    return localStorage.getItem(DISMISSED_BUILD_KEY) === getBuildIdentity(build);
  } catch {
    return false;
  }
}

export function dismissBuildUpdate(build: LatestBuildInfo) {
  try {
    localStorage.setItem(DISMISSED_BUILD_KEY, getBuildIdentity(build));
  } catch {
    // ignore
  }
}

function loadCachedResult(): UpdateCheckResult | null {
  try {
    const raw = localStorage.getItem(LAST_CHECK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UpdateCheckResult;
    if (!parsed || typeof parsed.checkedAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveCachedResult(res: UpdateCheckResult) {
  try {
    localStorage.setItem(LAST_CHECK_KEY, JSON.stringify(res));
  } catch {
    // ignore
  }
}

async function fetchJson<T>(url: string, timeoutMs = 8000): Promise<T | null> {
  if (isNativeAndroid()) {
    try {
      const res = await CapacitorHttp.get({
        url,
        headers: {Accept: 'application/json'},
        connectTimeout: timeoutMs,
        readTimeout: timeoutMs,
      });
      if (res.status >= 200 && res.status < 300 && res.data) {
        if (typeof res.data === 'string') {
          return JSON.parse(res.data) as T;
        }
        return res.data as T;
      }
      return null;
    } catch {
      return null;
    }
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: {Accept: 'application/json'},
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function parseVersionCodeFromText(text: string): number {
  const m = text.match(/(?:build|versionCode)[^\d]{0,12}(\d{4,10})/i);
  if (m) {
    const n = Number.parseInt(m[1], 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

function parseVersionNameFromText(text: string): string {
  const m = text.match(/v?(\d+\.\d+\.\d+)/i);
  return m ? m[1] : APP_VERSION_NAME;
}

function computeIsNewer(installed: InstalledAppInfo, latest: LatestBuildInfo): boolean {
  if (installed.isNativeAndroid) {
    if (installed.versionCode > 0 && latest.versionCode > 0) {
      return latest.versionCode > installed.versionCode;
    }
    return compareSemver(latest.versionName, installed.versionName) > 0;
  }
  // On web/PWA, flag an APK update if versionName is higher or a newer manifest build exists
  const semCmp = compareSemver(latest.versionName, installed.versionName);
  if (semCmp !== 0) return semCmp > 0;
  return latest.source !== 'actions' && latest.versionCode > 0;
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubRelease {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  created_at?: string;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
}

interface GitHubWorkflowRun {
  run_number?: number;
  status?: string;
  conclusion?: string;
  head_sha?: string;
  display_title?: string;
  name?: string;
  updated_at?: string;
  created_at?: string;
  html_url?: string;
}

function parseGitHubRelease(rel: GitHubRelease): LatestBuildInfo | null {
  const assets = Array.isArray(rel.assets) ? rel.assets : [];
  const apks = assets.filter((a) => (a.name || '').toLowerCase().endsWith('.apk'));
  const releaseApk = apks.find((a) => (a.name || '').toLowerCase().includes('release-signed'));
  const debugApk = apks.find((a) => (a.name || '').toLowerCase().includes('debug'));
  const primary = releaseApk || debugApk || apks[0];
  const combinedText = `${rel.name || ''} ${rel.tag_name || ''} ${rel.body || ''}`;
  const versionName =
    rel.tag_name && rel.tag_name !== 'latest'
      ? rel.tag_name.replace(/^v/i, '')
      : parseVersionNameFromText(primary?.name || combinedText);
  const versionCode = parseVersionCodeFromText(combinedText);

  return {
    source: 'release',
    versionName,
    versionCode,
    runNumber: 0,
    channel: releaseApk ? 'release' : 'debug',
    builtAt: rel.published_at || rel.created_at || new Date().toISOString(),
    apkFileName: primary?.name,
    apkSizeBytes: primary?.size,
    downloadUrl: primary?.browser_download_url || rel.html_url || RELEASES_PAGE_URL,
    debugDownloadUrl: debugApk?.browser_download_url,
    releaseUrl: rel.html_url || RELEASES_PAGE_URL,
    notes: (rel.body || '').replace(/^#+\s*/gm, '').trim().slice(0, 400),
  };
}

export async function checkForLatestUpdate(options?: {force?: boolean}): Promise<UpdateCheckResult> {
  const installed = await getInstalledAppInfo();
  const force = Boolean(options?.force);

  if (!force) {
    const cached = loadCachedResult();
    if (
      cached &&
      Date.now() - cached.checkedAt < AUTO_CHECK_COOLDOWN_MS &&
      cached.latest
    ) {
      return {
        ...cached,
        installed,
        hasUpdate: computeIsNewer(installed, cached.latest),
      };
    }
  }

  const cacheBust = `t=${Date.now()}`;

  // Tier 1: Direct rolling update-info.json manifest from latest GitHub Release (no API rate limit)
  const manifestRaw = await fetchJson<Partial<LatestBuildInfo>>(
    `${LATEST_MANIFEST_URL}?${cacheBust}`,
    7500
  );
  if (
    manifestRaw &&
    manifestRaw.versionName &&
    manifestRaw.downloadUrl &&
    isAllowedUpdateUrl(manifestRaw.downloadUrl)
  ) {
    const latest: LatestBuildInfo = {
      source: 'manifest',
      versionName: String(manifestRaw.versionName).replace(/^v/i, ''),
      versionCode: Number(manifestRaw.versionCode || 0),
      runNumber: Number(manifestRaw.runNumber || 0),
      channel:
        manifestRaw.channel === 'release' || manifestRaw.channel === 'debug'
          ? manifestRaw.channel
          : 'build',
      signingMode: manifestRaw.signingMode,
      builtAt: manifestRaw.builtAt || new Date().toISOString(),
      commitSha: manifestRaw.commitSha,
      commitMessage: manifestRaw.commitMessage,
      apkFileName: manifestRaw.apkFileName,
      apkSizeBytes: manifestRaw.apkSizeBytes,
      sha256: manifestRaw.sha256,
      downloadUrl: manifestRaw.downloadUrl,
      debugDownloadUrl: isAllowedUpdateUrl(manifestRaw.debugDownloadUrl)
        ? manifestRaw.debugDownloadUrl
        : undefined,
      releaseUrl: isAllowedUpdateUrl(manifestRaw.releaseUrl)
        ? manifestRaw.releaseUrl!
        : RELEASES_PAGE_URL,
      runUrl: isAllowedUpdateUrl(manifestRaw.runUrl) ? manifestRaw.runUrl : undefined,
      notes: manifestRaw.notes,
    };
    const result: UpdateCheckResult = {
      installed,
      latest,
      hasUpdate: computeIsNewer(installed, latest),
      checkedAt: Date.now(),
    };
    saveCachedResult(result);
    return result;
  }

  // Tier 2: Public GitHub Releases API (supports both /releases/latest and prerelease/tagged builds)
  const latestRel = await fetchJson<GitHubRelease>(`${LATEST_RELEASE_API_URL}?${cacheBust}`, 7500);
  if (latestRel && latestRel.tag_name) {
    const parsed = parseGitHubRelease(latestRel);
    if (parsed) {
      const result: UpdateCheckResult = {
        installed,
        latest: parsed,
        hasUpdate: computeIsNewer(installed, parsed),
        checkedAt: Date.now(),
      };
      saveCachedResult(result);
      return result;
    }
  }

  const relList = await fetchJson<GitHubRelease[]>(`${RELEASES_LIST_API_URL}&${cacheBust}`, 7500);
  if (Array.isArray(relList) && relList.length > 0) {
    const parsed = parseGitHubRelease(relList[0]);
    if (parsed) {
      const result: UpdateCheckResult = {
        installed,
        latest: parsed,
        hasUpdate: computeIsNewer(installed, parsed),
        checkedAt: Date.now(),
      };
      saveCachedResult(result);
      return result;
    }
  }

  // Tier 3: Fallback to latest successful GitHub Actions build run on main branch
  const runsResp = await fetchJson<{workflow_runs?: GitHubWorkflowRun[]}>(
    `${ACTIONS_RUNS_API_URL}&${cacheBust}`,
    7500
  );
  const runs = Array.isArray(runsResp?.workflow_runs) ? runsResp!.workflow_runs! : [];
  const latestOk = runs.find(
    (r) =>
      r.status === 'completed' &&
      r.conclusion === 'success' &&
      (r.name || '').toLowerCase().includes('apk')
  ) || runs.find((r) => r.status === 'completed' && r.conclusion === 'success');

  if (latestOk && latestOk.run_number) {
    const approxCode = 20000000 + Number(latestOk.run_number);
    const latest: LatestBuildInfo = {
      source: 'actions',
      versionName: APP_VERSION_NAME,
      versionCode: approxCode,
      runNumber: Number(latestOk.run_number),
      channel: 'build',
      builtAt: latestOk.updated_at || latestOk.created_at || new Date().toISOString(),
      commitSha: (latestOk.head_sha || '').slice(0, 7),
      commitMessage: latestOk.display_title || 'Build APK terbaru selesai',
      downloadUrl: latestOk.html_url || ACTIONS_PAGE_URL,
      releaseUrl: latestOk.html_url || ACTIONS_PAGE_URL,
      runUrl: latestOk.html_url || ACTIONS_PAGE_URL,
      notes: 'Rilis publik otomatis aktif setelah build berikutnya selesai. Sementara ini unduhan dapat dibuka dari halaman build GitHub Actions.',
    };
    const result: UpdateCheckResult = {
      installed,
      latest,
      hasUpdate: computeIsNewer(installed, latest),
      checkedAt: Date.now(),
    };
    saveCachedResult(result);
    return result;
  }

  return {
    installed,
    latest: null,
    hasUpdate: false,
    checkedAt: Date.now(),
    error: 'Tidak dapat memeriksa pembaruan. Pastikan koneksi internet aktif.',
  };
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatBuildDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function openExternalUpdateUrl(url: string) {
  if (!url || !isAllowedUpdateUrl(url)) return;
  if (isNativeAndroid()) {
    try {
      const bridge = getNativeBridge();
      if (bridge?.openExternalUrl) {
        bridge.openExternalUrl(url);
        return;
      }
    } catch {
      // fall through
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function triggerPwaServiceWorkerUpdate(): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || isNativeAndroid()) {
    return false;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    await reg.update();
    if (reg.waiting) {
      reg.waiting.postMessage({type: 'SKIP_WAITING'});
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
