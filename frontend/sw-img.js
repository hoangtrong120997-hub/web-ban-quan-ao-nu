const CACHE_NAME = 'n2s-img-cache-v1';
const MAX_ITEMS = 160;
const IMG_HOSTS = new Set(['wsrv.nl', 'pos.nvncdn.com']);

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (!IMG_HOSTS.has(url.hostname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;

      try {
        const res = await fetch(req);
        if (res && (res.ok || res.type === 'opaque')) {
          cache.put(req, res.clone()).then(async () => {
            const keys = await cache.keys();
            if (keys.length > MAX_ITEMS) {
              await cache.delete(keys[0]);
            }
          });
        }
        return res;
      } catch (err) {
        return cached || Response.error();
      }
    })
  );
});