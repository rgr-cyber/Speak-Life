const CACHE_NAME = 'speaklife-cache-v6.4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './devotions.json',
  './manifest.json',
  './art1.jpg',
  './art2.jpg',
  './art3.jpg',
  './art4.jpg',
  './art5.jpg'
];

/* Install Event: Pre-cache App Shell, Devotions, and Art Assets */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

/* Activate Event: Clean up older cache versions immediately */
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

/* Fetch Event: Network-First for HTML/Navigations, Cache-First for static assets */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // Let external requests (GoatCounter, Etsy, Google Forms) bypass cache
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  const isHtmlNavigation = event.request.mode === 'navigate' || 
    (event.request.headers.get('accept') && event.request.headers.get('accept').includes('text/html'));

  if (isHtmlNavigation) {
    // Network-First strategy: Always fetch fresh HTML from the server when online
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // If offline, serve cached index.html
          return caches.match('./index.html');
        })
    );
  } else {
    // Cache-First strategy for static assets (devotions.json, images, manifest)
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        });
      })
    );
  }
});