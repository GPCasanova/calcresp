const CACHE = 'calcresp-v33';
const V = '33';
const NUCLEO = [
  './',
  './index.html',
  `./styles.css?v=${V}`,
  `./app.js?v=${V}`,
  `./formulas.js?v=${V}`,
  `./referencias.js?v=${V}`,
  `./gestos.js?v=${V}`,
  `./valores.js?v=${V}`,
  `./sidebar.js?v=${V}`,
  `./farmacos.js?v=${V}`,
  `./checklists.js?v=${V}`,
  `./flujogramas.js?v=${V}`,
  `./farmacos-datos.js?v=${V}`,
  `./datos/nutricion.js?v=${V}`,
  `./datos/farmacos/vasoactivos.js?v=${V}`,
  `./datos/farmacos/reanimacion.js?v=${V}`,
  `./datos/farmacos/sedacion.js?v=${V}`,
  `./datos/farmacos/respiratorio.js?v=${V}`,
  `./datos/farmacos/antimicrobianos.js?v=${V}`,
  `./datos/farmacos/metabolico.js?v=${V}`,
  `./datos/farmacos/ampliacion.js?v=${V}`,
  `./datos/farmacos/ampliacion2.js?v=${V}`,
  `./datos/farmacos/preparacion.js?v=${V}`,
  `./datos/flujogramas-a.js?v=${V}`,
  `./datos/flujogramas-b.js?v=${V}`,
  `./escaner.js?v=${V}`,
  `./parser.js?v=${V}`,
  `./motor.js?v=${V}`,
  `./ocr.js?v=${V}`,
  `./vision.js?v=${V}`,
  `./preprocesar.js?v=${V}`,
  `./manifest.webmanifest?v=${V}`,
  `./almacenamiento.js?v=${V}`,
  `./novedades.js?v=${V}`,
  `./inicio.js?v=${V}`,
  `./iconos.js?v=${V}`,
  './datos/novedades.json',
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

const precachear = async (cache, archivos, estricto) => {
  const tareas = archivos.map(async (archivo) => {
    const url = new URL(archivo, self.location.href).href;
    // reload evita que la caché HTTP del navegador guarde una versión antigua
    // justo después de publicar una actualización.
    const respuesta = await fetch(new Request(url, { cache: 'reload' }));
    if (!respuesta.ok) throw new Error(`No se pudo cachear ${url} (${respuesta.status})`);
    await cache.put(url, respuesta);
  });
  if (estricto) await Promise.all(tareas);
  else await Promise.allSettled(tareas);
};

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then(async (cache) => {
        await precachear(cache, NUCLEO, true);
        await precachear(cache, OCR, false);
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

  // Navegación: red primero sin caché HTTP, caché como respaldo offline.
  if (request.mode === 'navigate') {
    evento.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((respuesta) => {
          if (respuesta && respuesta.ok) {
            const copia = respuesta.clone();
            caches.open(CACHE)
              .then((cache) => cache.put('./index.html', copia))
              .catch(() => {});
          }
          return respuesta;
        })
        .catch(async () => (await caches.match('./index.html')) || caches.match('./') || Response.error())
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
            caches.open(CACHE)
              .then((cache) => cache.put(request, copia))
              .catch(() => {});
          }
          return respuesta;
        })
        .catch(() => guardado);
      return guardado || red;
    })
  );
});
