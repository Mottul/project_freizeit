// Version bei jeder Änderung an App-Dateien erhöhen, sonst bleibt der alte Stand im Cache.
// Alle Apps unter <name>.github.io teilen sich den Cache-Speicher: nur eigene alte Versionen löschen.
const PRAEFIX = 'freizeitbilanz-';
const CACHE = PRAEFIX + 'v4';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './orte.js',
  './data.js',
  './bilanz.js',
  './app.js',
  './manifest.json',
  './icon.svg',
  './icon-maskable.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PRAEFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Seite: erst Netz (frische Version), offline aus dem Cache
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }

  // Dateien: aus dem Cache, im Hintergrund aktualisieren
  event.respondWith(
    caches.match(req).then((cached) => {
      const netz = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || netz;
    }),
  );
});
