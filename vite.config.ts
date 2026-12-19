import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

/** The files in public/ the app needs offline. */
const PUBLIC = ['/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/privacy.html'];

/** Writes sw.js at build time, listing every file the app needs, so it opens without internet after the first visit.
 *  Its version changes whenever a file does, so phones pick up a new version on their next visit online. */
function offline(): Plugin {
  return {
    name: 'orcanizer-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = ['/', ...PUBLIC, ...Object.keys(bundle).map(f => `/${f}`)].filter(f => !f.endsWith('.map'));
      let h = 5381;   // a short fingerprint of the file names (they change whenever the files do)
      for (const ch of files.join()) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
      const version = h.toString(36);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw(version, files) });
    },
  };
}

const sw = (version: string, files: string[]) => `// Orcanizer works offline: everything it needs is kept on the device. Nothing is sent anywhere.
const CACHE = 'orcanizer-${version}';
const FILES = ${JSON.stringify(files)};

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('orcanizer-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // The page: the newest one when online, the saved one when not.
    e.respondWith(fetch(req).catch(() => caches.match('/', { cacheName: CACHE })));
    return;
  }
  // App files have their version in the name, so a saved copy is always right.
  e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => hit || fetch(req)));
});
`;

export default defineConfig({
  plugins: [react(), offline()],
  // A fixed zone with daylight saving, so date tests are deterministic and cover clock changes.
  test: { environment: 'node', env: { TZ: 'Europe/London' } },
});
