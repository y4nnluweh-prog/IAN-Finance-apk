const CACHE_NAME = 'ian-finance-v2.0.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './style.css',
  './db.js',
  './security.js',
  './utils.js',
  './ai.js',
  './app.js',
  './logo.webp',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        ASSETS.map((url) =>
          cache.add(url).catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url || '';

  // Jangan cache request non-GET, API Worker AI, atau halaman demo
  if (
    event.request.method !== 'GET' ||
    url.includes('workers.dev') ||
    /demo\.html/i.test(url)
  ) {
    return;
  }

  // Untuk navigasi HTML & manifest.json, utamakan network agar update terbaru langsung terbaca
  if (event.request.mode === 'navigate' || url.includes('manifest.json')) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  // Untuk aset statis lain: cache-first dengan fallback network
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request)
          .then((res) => {
            if (res && res.status === 200 && res.type === 'basic') {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
            }
            return res;
          })
          .catch(() => caches.match('./index.html'))
      );
    })
  );
});
