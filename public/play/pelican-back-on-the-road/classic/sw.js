// Classic 2D offline shell — scoped strictly to /play/pelican-back-on-the-road/classic/
const C = 'pelican-road-classic-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.startsWith('pelican-road-') && k !== C).map((k) => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (!url.pathname.startsWith('/play/pelican-back-on-the-road/classic/')) return;
  e.respondWith(caches.open(C).then(async (c) => {
    const hit = await c.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok && url.origin === location.origin) c.put(e.request, res.clone());
    return res;
  }).catch(() => fetch(e.request)));
});
