/**
 * Service worker for offline use (PLAN.md §6, Phase 4). The build fills in
 * __PRECACHE__ (every built file and public file) and __VERSION__ (a hash of
 * them); see vite.config.ts.
 *
 * - Built files and the city list: cache first. Their names change when their
 *   content does, so a cached copy is never stale.
 * - Pages: network first, falling back to the cached app shell, so the app
 *   opens in airplane mode and is up to date when online.
 * - A new version installs in the background and takes over the next time the
 *   app is opened: the page never changes under the person using it.
 */
const CACHE = `zwds-${__VERSION__}`;
const PRECACHE = __PRECACHE__;
const SHELL = './index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith('zwds-') && k !== CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) {
            const cache = await caches.open(CACHE);
            await cache.put(SHELL, fresh.clone());
          }
          return fresh;
        } catch {
          const cached =
            (await caches.match(SHELL, { cacheName: CACHE, ignoreVary: true })) ??
            (await caches.match('./', { cacheName: CACHE, ignoreVary: true }));
          return cached ?? Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      // ignoreVary: servers often send "Vary: Origin", and module scripts are requested
      // with an Origin header that the install-time requests did not have.
      const cached = await caches.match(request, {
        cacheName: CACHE,
        ignoreSearch: true,
        ignoreVary: true,
      });
      if (cached) return cached;
      return fetch(request);
    })(),
  );
});
