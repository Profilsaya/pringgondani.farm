/**
 * PRINGGONDANI FARM — Service Worker (PWA)
 * HANYA menyimpan app shell statis — tidak menyimpan respons transaksi API ke cache.
 */
const CACHE_NAME = 'pf-shell-v10';
const APP_SHELL = [
  './',
  './index.html',
  './product.html',
  './checkout.html',
  './track.html',
  './account.html',
  './admin.html',
  './driver.html',
  './offline.html',
  './manifest.json',
  './css/tokens.css',
  './css/base.css',
  './css/marketplace.css',
  './css/admin.css',
  './css/driver.css',
  './css/invoice-print.css',
  './js/config.js',
  './js/core/format.js',
  './js/core/auth.js',
  './js/core/api.js',
  './js/core/ui.js',
  './js/core/image-compress.js',
  './js/core/barcode.js',
  './js/core/qrcode.js',
  './js/core/invoice-view.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/favicon-64.png',
  './assets/img/hero-banner.jpg',
  './assets/img/kohe-glondongan.jpg',
  './assets/img/kohe-halus.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Jangan pernah meng-cache request ke Google Apps Script API
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    return;
  }

  // Untuk navigasi halaman: network-first, fallback offline.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match(req).then((r) => r || caches.match('./offline.html')))
    );
    return;
  }

  // Untuk aset statis lokal: stale-while-revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
