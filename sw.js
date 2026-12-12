const CACHE_NAME = 'speaklife-cache-v5.4.1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './devotions.json',
  './art1.jpg',
  './art2.jpg'
];

/* Install Event: Pre-cache App Shell and Devotions */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

/* Activate Event: Clean up older cache versions without touching localStorage */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

/* Fetch Event: Serve cached files when offline, bypass external domains */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Let external scripts (like GoatCounter or affiliate links) bypass the offline cache
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        return networkResponse;
      }).catch(() => {
        // Fallback for offline HTML page navigation requests
        if (event.request.headers.get('accept') && event.request.headers.get('accept').includes('text/html')) {
          return caches.match('./index.html');
        }
      });
    })
  );
});