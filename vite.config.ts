import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

/** The files in public/ the app needs offline. */
const PUBLIC = ['/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/privacy.html'];

/** Writes sw.js at build time, listing every file the app needs, so it opens without internet after the first visit.
 *  The app and its files come from the installed version; the rest (privacy page, icons) is refreshed on every visit online. */
function offline(): Plugin {
  return {
    name: 'orcanizer-offline',
    apply: 'build',
    enforce: 'post',   // after the page itself (index.html) is written, so it can be part of the version
    generateBundle(_, bundle) {
      const files = ['/', ...PUBLIC, ...Object.keys(bundle).filter(f => f !== 'index.html').map(f => `/${f}`)].filter(f => !f.endsWith('.map'));
      const page = bundle['index.html'];
      const html = page?.type === 'asset' ? String(page.source) : '';
      // A fingerprint of the file names (app files are renamed whenever their contents change), of the page, and of
      // this worker's own code, so any change is a new version with its own storage, never touching the one in use.
      let h = 5381;
      for (const ch of files.join() + html + sw('', files)) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
      const version = h.toString(36);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw(version, files) });
    },
  };
}

const sw = (version: string, files: string[]) => `// Orcanizer works offline: everything it needs is kept on the device. Nothing is sent anywhere.
const CACHE = 'orcanizer-${version}';
const FILES = ${JSON.stringify(files)};

self.addEventListener('install', e => {
  // No skipWaiting: a new version takes over once the app is closed and opened again, so a page still open
  // never loses the files it loads later (the 3D Orca).
  // Straight from the server, never the browser's own cache: a page from the last release must not be saved with this one's files.
  // (App files have their version in the name, so any copy of them is right.)
  // If a newer release went live mid-install, the page could point to files this install doesn't have: then the
  // install fails and the phone simply tries again on its next visit, so the saved app always matches its files.
  // Some hosts redirect (Cloudflare Pages sends /privacy.html to /privacy): keep the final page under the name asked for,
  // as a plain response, because browsers won't show a saved redirect.
  e.waitUntil(caches.open(CACHE).then(async c => {
    await Promise.all(FILES.map(async f => {
      const res = await fetch(f.startsWith('/assets/') ? f : new Request(f, { cache: 'reload' }));
      if (!res.ok) throw new Error('missing ' + f);
      await c.put(f, res.redirected ? new Response(await res.blob(), { headers: res.headers }) : res);
    }));
    const page = await c.match('/');
    const html = page ? await page.text() : '';
    const needs = html.split('="/assets/').slice(1).map(x => '/assets/' + x.slice(0, x.indexOf('"')));
    if (!page || needs.some(f => !FILES.includes(f))) { await caches.delete(CACHE); throw new Error('mixed release'); }
  }));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('orcanizer-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  /** Keep a copy for offline; if the device can't store it, the app still gets its answer. */
  const keep = res => {
    if (res.ok && !res.redirected) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {})); }
    return res;
  };
  // App files have their version in the name, so a saved copy is always right.
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => hit || fetch(req).then(keep)));
    return;
  }
  // The app itself: always the page saved with this version's files, online or not, so the page and its files match.
  // A new version brings its own page and takes over on the next launch.
  if (req.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) {
    e.respondWith(caches.match('/', { cacheName: CACHE }).then(hit => hit || fetch(req)));
    return;
  }
  // Everything else (the privacy page, icons): the newest when online, kept for offline; the saved one when not.
  e.respondWith(fetch(req)
    .then(keep)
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
