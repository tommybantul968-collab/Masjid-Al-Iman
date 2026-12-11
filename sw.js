const CACHE_NAME = 'masjid-al-iman-cache-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// Tahap instalasi: simpan aset inti ke cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CORE_ASSETS);
    })
  );
  self.skipWaiting();
});

// Tahap aktivasi: bersihkan cache versi lama jika ada pembaruan
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Tahap fetch: ambil dari jaringan dulu, jika gagal/offline pakai cache
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Jangan intersep permintaan API jadwal sholat eksternal agar tetap mengikuti status jaringan
  const url = new URL(event.request.url);
  if (url.hostname.includes('api.aladhan.com')) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && url.origin === self.location.origin) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cached) => {
          return cached || caches.match('./index.html');
        });
      })
  );
});
