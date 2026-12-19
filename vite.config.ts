import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

/** The files in public/ the app needs offline. */
const PUBLIC = ['/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/privacy.html'];

/** Writes sw.js at build time, listing every file the app needs, so it opens without internet after the first visit.
 *  App files are cached for good (their names change with their contents); the rest is refreshed on every visit online. */
function offline(): Plugin {
  return {
    name: 'orcanizer-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = ['/', ...PUBLIC, ...Object.keys(bundle).map(f => `/${f}`)].filter(f => !f.endsWith('.map'));
      let h = 5381;   // a fingerprint of the file names: app files are renamed whenever their contents change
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
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // App files have their version in the name, so a saved copy is always right.
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => hit || fetch(req)));
    return;
  }
  // Everything else (the page, the privacy page, icons): the newest when online, kept for offline; the saved one when not.
  e.respondWith(fetch(req)
    .then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; })
    .catch(() => caches.match(req, { cacheName: CACHE })
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('/', { cacheName: CACHE }) : undefined))
      .then(hit => hit || Response.error())));
});
`;

export default defineConfig({
  plugins: [react(), offline()],
  // A fixed zone with daylight saving, so date tests are deterministic and cover clock changes.
  test: { environment: 'node', env: { TZ: 'Europe/London' } },
});
