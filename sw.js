// Lets the installed game open without a connection. The newest files always win: the saved copy is only used when the network fails.
const NAME = 'dead-sector';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname); if (r.method !== 'GET' || (u.origin !== location.origin && !font)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), key = r.mode === 'navigate' ? './' : r; if (u.hostname === 'fonts.gstatic.com') { const h = await c.match(r); if (h) return h; }
    try { const a = await fetch(r.mode === 'navigate' ? r.url : r, font ? {} : { cache: 'no-cache' }); if (a.ok || a.type === 'opaque') c.put(key, a.clone()).catch(() => { }); return a; } catch (x) { const h = await c.match(key); if (h) return h; throw x; }
  })());
});
