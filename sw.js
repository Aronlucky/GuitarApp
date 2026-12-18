// Офлайн-кэш приложения: сначала сеть для index.html (чтобы приходили обновления), иначе кэш.
const CACHE = 'guitar-app-v26';
const SAMPLE_CACHE = 'guitar-app-samples-v1';
const ASSETS = ['./', './index.html', './studio.js?v=26', './melody.js?v=23', './studio.css?v=25', './course.js?v=20', './course.css?v=12', './sample-bank.js?v=26', './samples/manifest.js?v=20', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('guitar-app-') && k !== CACHE && k !== SAMPLE_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Keep recordings actually used by the player available offline without delaying PWA installation.
  if (/\/samples\/(steel|nylon|electric|rhythm)\/[^/]+\.(ogg|wav|flac)$/.test(new URL(req.url).pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(SAMPLE_CACHE), hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) { try { await c.put(req, res.clone()); } catch {} }
      return res;
    })());
    return;
  }
  const isPage = req.mode === 'navigate';
  if (isPage) {
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
