import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const webDir = join(root, 'www');
const entries = [
  'index.html',
  'app.js',
  'compact.css',
  'daily.js',
  'dedication.css',
  'dedication.js',
  'doa.css',
  'doa.js',
  'murotal.js',
  'newnative-bridge.js',
  'native-alarms.js',
  'prayer.css',
  'prayer.js',
  'qibla.css',
  'qibla.js',
  'quran.css',
  'quran.js',
  'readability.css',
  'style.css',
  'theme-controls.css',
  'theme-controls.js',
  'theme-init.js',
  'theme-light.css',
  'assets'
];

await rm(webDir, { recursive: true, force: true });
await mkdir(webDir, { recursive: true });
for (const entry of entries) {
  await cp(join(root, entry), join(webDir, entry), { recursive: true });
}
console.log(`Prepared ${entries.length} web entries in ${webDir}`);
