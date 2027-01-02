// Saves the whole game on the phone, so it opens and plays without internet. Private data (/api) is never stored.
const C = 'v2';
const LANDS = ['home', 'market', 'village', 'farm', 'forest', 'kili', 'desert', 'dunes', 'coast', 'islands', 'avenue', 'dubai', 'marina', 'newyork', 'toronto', 'bridge', 'london', 'paris', 'rome', 'amsterdam'];
const FILES = ['/', '/style.css', '/boot.js', '/engine.js', '/bodies.js', '/shops.js', '/world.js', '/game.js', '/places.js', '/lands.js', '/tunes.js', '/life.js', '/app.js',
  '/lib/three.module.js', '/lib/three.core.js', '/lib/BufferGeometryUtils.js', '/manifest.webmanifest', '/icon-192.png?v=3', '/icon-512.png?v=3', ...LANDS.map(n => `/pics/lands/${n}.webp`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // newest files when online, the saved copy when not
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { cacheName: C }).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
