import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Schreibt `sw.js`, der beim ersten Besuch alles für den Betrieb ohne Netz ablegt. */
function offline(): Plugin {
  const publicDir = fileURLToPath(new URL('./public', import.meta.url));
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const hash = createHash('sha256');
      const publicFiles = readdirSync(publicDir, { recursive: true, encoding: 'utf8' })
        .filter((name) => statSync(join(publicDir, name)).isFile())
        .sort();
      for (const name of publicFiles) hash.update(name).update(readFileSync(join(publicDir, name)));
      for (const file of Object.values(bundle)) {
        hash.update(file.fileName).update(file.type === 'chunk' ? file.code : file.source);
      }
      const files = ['./', ...Object.keys(bundle), ...publicFiles.map((name) => name.replaceAll('\\', '/'))];
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'taktwerk-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith('taktwerk-') && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(event.request)));
});
`,
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './', // läuft so unter jeder Adresse und in der APK
  plugins: [
    react(),
    // Nur für „npm run handy“: Ton braucht https, sobald es nicht localhost ist.
    mode === 'handy' && basicSsl(),
    // In der APK liegen die Dateien schon auf dem Gerät. Ein Service Worker würde dort
    // nach einem Update nur veraltete Dateien festhalten.
    mode !== 'android' && offline(),
  ],
  test: { include: ['src/**/*.test.ts'] },
}));
