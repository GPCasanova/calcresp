const CACHE = 'calcresp-v3';
const ARCHIVOS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './formulas.js',
  './referencias.js',
  './manifest.webmanifest',
  './iconos/icon-32.png',
  './iconos/icon-192.png',
  './iconos/icon-512.png',
  './iconos/icon-maskable-512.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return;
  evento.respondWith(
    caches.match(request).then((guardado) => {
      if (guardado) return guardado;
      return fetch(request).then((respuesta) => {
        if (respuesta && respuesta.ok && new URL(request.url).origin === self.location.origin) {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copia));
        }
        return respuesta;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
