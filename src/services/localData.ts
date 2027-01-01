import {Capacitor} from '@capacitor/core';

// Header: "RRD1" followed by 4-byte per-file salt and obfuscated UTF-8 JSON payload.
// Must match the packer in scripts/setup-android-adzan.mjs byte-for-byte.
const MAGIC_0 = 0x52; // R
const MAGIC_1 = 0x52; // R
const MAGIC_2 = 0x44; // D
const MAGIC_3 = 0x31; // 1

const SEED_A = [0x41, 0x45, 0x44, 0x52, 0x4d, 0x44, 0x4e, 0x32];
const SEED_B = [0x30, 0x32, 0x37, 0x21, 0x7e, 0x53, 0x39, 0x6b];
const SEED = [...SEED_A, ...SEED_B];

function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

function keyByte(index: number, salt: Uint8Array): number {
  const k = SEED[index & 15];
  const s = salt[index & 3];
  return (k ^ ((s * 31 + index * 17) & 0xff) ^ ((index >>> 3) & 0xff)) & 0xff;
}

function decodeProtectedPayload(buffer: ArrayBuffer): string | null {
  const bytes = new Uint8Array(buffer);
  if (
    bytes.length < 8 ||
    bytes[0] !== MAGIC_0 ||
    bytes[1] !== MAGIC_1 ||
    bytes[2] !== MAGIC_2 ||
    bytes[3] !== MAGIC_3
  ) {
    return null;
  }

  const salt = bytes.subarray(4, 8);
  const payloadLen = bytes.length - 8;
  const out = new Uint8Array(payloadLen);

  for (let i = 0; i < payloadLen; i++) {
    let b = bytes[8 + i] ^ keyByte(i, salt);
    b = ((b & 0x0f) << 4) | ((b & 0xf0) >>> 4);
    out[i] = (b - ((i * 13 + salt[i & 3]) & 0xff)) & 0xff;
  }

  return new TextDecoder('utf-8').decode(out);
}

/**
 * Loads a bundled dataset from public/data/.
 * In hardened Android APK builds, plaintext *.json files are replaced with
 * binary *.rrdat bundles during setup-android-adzan.mjs. On web/PWA/dev,
 * standard *.json files are fetched directly.
 */
export async function fetchLocalJson<T = unknown>(name: string): Promise<T> {
  const cleanName = name.replace(/\.json$/i, '').replace(/\.rrdat$/i, '');
  const base = import.meta.env.BASE_URL;

  if (isNativeAndroid()) {
    try {
      const binRes = await fetch(`${base}data/${cleanName}.rrdat`);
      if (binRes.ok) {
        const buf = await binRes.arrayBuffer();
        const decoded = decodeProtectedPayload(buf);
        if (decoded !== null) {
          return JSON.parse(decoded) as T;
        }
      }
    } catch {
      // Fallback to plaintext .json below if running unhardened dev build
    }
  }

  const res = await fetch(`${base}data/${cleanName}.json`);
  if (!res.ok) {
    throw new Error(`Gagal memuat data lokal (${cleanName}).`);
  }
  return (await res.json()) as T;
}
