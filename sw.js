// FanoTools is online-only: this service worker keeps NO copy of the app.
// Its single job is to show offline.html instead of the browser's error screen
// when someone opens FanoTools with no connection. Everything else — scripts,
// styles, files, downloads such as the Android app (.apk) — goes straight to the
// network, untouched. Bump CACHE_VERSION if offline.html changes.
const CACHE_VERSION = 'fanotools-offline-v1';
const OFFLINE_PAGE = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    for (const url of [OFFLINE_PAGE, '/logo.png']) {
      try { await cache.add(url); } catch (e) { /* logo.png is optional */ }
    }
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Clears every cache from earlier versions, including the old offline copy of the app.
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return; // not a page visit: leave it alone
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname !== '/' && url.pathname !== '/index.html') return; // downloads, other files: leave alone

  event.respondWith((async () => {
    try {
      return await fetch(req);
    } catch (e) {
      const cache = await caches.open(CACHE_VERSION);
      return (await cache.match(OFFLINE_PAGE)) || Response.error();
    }
  })());
});
