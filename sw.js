const CACHE = 'calcresp-v16';
const NUCLEO = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './formulas.js',
  './referencias.js',
  './escaner.js',
  './parser.js',
  './motor.js',
  './ocr.js',
  './vision.js',
  './preprocesar.js',
  './manifest.webmanifest',
  './iconos/icon-32.png',
  './iconos/icon-192.png',
  './iconos/icon-512.png',
  './iconos/icon-maskable-512.png',
  './iconos/icon-mono-512.png',
];
// El motor OCR pesa ~6,8 MB. Se cachea como mejor esfuerzo: si falla una
// descarga, la app y el resto del modo offline deben instalarse igualmente.
const OCR = [
  './vendor/tesseract/tesseract.esm.min.js',
  './vendor/tesseract/worker.min.js',
  './vendor/tesseract/tesseract-core-simd-lstm.wasm.js',
  './vendor/tesseract/lang/eng.traineddata.gz',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then(async (cache) => {
        await cache.addAll(NUCLEO);
        await Promise.allSettled(OCR.map((archivo) => cache.add(archivo)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navegación: red primero, caché como respaldo (así los cambios se ven al recargar).
  if (request.mode === 'navigate') {
    evento.respondWith(
      fetch(request)
        .then((respuesta) => {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copia));
          return respuesta;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Recursos: sirve la copia y actualízala en segundo plano.
  evento.respondWith(
    caches.match(request).then((guardado) => {
      const red = fetch(request)
        .then((respuesta) => {
          if (respuesta && respuesta.ok) {
            const copia = respuesta.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copia));
          }
          return respuesta;
        })
        .catch(() => guardado);
      return guardado || red;
    })
  );
});
