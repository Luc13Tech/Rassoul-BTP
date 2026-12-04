/* Service worker RASSOUL BTP Services
 * Incrémenter CACHE_VERSION à chaque livraison pour forcer la mise à jour. */
const CACHE_VERSION = 'rbtp-v2.2.0';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const PRECACHE = [
  '/',
  '/manifest.webmanifest',
  '/brand/logo-rassoul-btp.png',
  '/brand/logo-rassoul-btp-light.png',
  '/brand/logo-mark.png',
  '/icons/icon-192.png',
  '/icons/favicon.png',
  '/videos/hero-poster.jpg',
  '/videos/hero-poster-landscape.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(CACHE_VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // API, administration, vidéos (requêtes partielles) et domaines tiers : toujours le réseau
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/secret') ||
    url.pathname.startsWith('/videos/') ||
    request.headers.has('range')
  ) return;

  // Pages : réseau d'abord, page d'accueil en cache si hors connexion
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(RUNTIME_CACHE).then((c) => c.put('/', copy));
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Fichiers statiques (JS, CSS, images) : cache d'abord, mis à jour en arrière-plan
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
