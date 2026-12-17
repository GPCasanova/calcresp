// OCR local con Tesseract.js (WASM) servido desde vendor/.
// La imagen no sale del dispositivo. El worker se reutiliza entre lecturas.

let worker = null;
let cargando = null;
let progresoActual = () => {};

function baseUrl() {
  return new URL('./vendor/tesseract/', import.meta.url).href;
}

async function obtenerWorker() {
  if (worker) return worker;
  if (cargando) return cargando;

  cargando = (async () => {
    const modulo = await import('./vendor/tesseract/tesseract.esm.min.js?v=18');
    const Tesseract = modulo.default || modulo;
    const base = baseUrl();

    const w = await Tesseract.createWorker('eng', 1, {
      workerPath: new URL('worker.min.js', base).href,
      // Build SIMD+LSTM concreta: Android 16 / Chrome reciente la soporta y
      // así precacheamos un único núcleo WASM para uso sin conexión.
      corePath: new URL('tesseract-core-simd-lstm.wasm.js', base).href,
      langPath: new URL('lang', base).href.replace(/\/$/, ''),
      workerBlobURL: false,
      logger: (m) => {
        try { progresoActual(m); } catch (e) { /* callback del usuario */ }
      },
      errorHandler: () => {},
    });
    await w.setParameters({
      tessedit_pageseg_mode: '6',
      preserve_interword_spaces: '1',
      user_defined_dpi: '300',
    });
    worker = w;
    return w;
  })();

  try {
    return await cargando;
  } catch (e) {
    cargando = null;
    worker = null;
    throw e;
  }
}

// imagen: File, Blob, dataURL, HTMLCanvasElement o ImageBitmap aceptado por Tesseract.
// opciones.psm: modo de segmentación (6 bloque uniforme, 11 texto disperso/tablas).
// Devuelve { texto, confianza } donde confianza es 0–100 (o null).
export async function reconocer(imagen, onProgreso, opciones = {}) {
  progresoActual = (m) => {
    if (typeof onProgreso === 'function') onProgreso(m);
  };
  try {
    onProgreso?.({ status: 'cargando motor OCR', progress: 0 });
    const w = await obtenerWorker();
    await w.setParameters({
      tessedit_pageseg_mode: String(opciones.psm || '6'),
      preserve_interword_spaces: '1',
      user_defined_dpi: '300',
    });
    const { data } = await w.recognize(imagen);
    return {
      texto: data?.text || '',
      confianza: Number.isFinite(data?.confidence) ? data.confidence : null,
    };
  } finally {
    progresoActual = () => {};
  }
}

export async function terminarOcr() {
  if (!worker) return;
  try {
    await worker.terminate();
  } catch (e) {
    /* nada */
  }
  worker = null;
  cargando = null;
}

// Fuerza la descarga del motor y del modelo de inglés para uso offline posterior.
export async function precalentarOcr() {
  await obtenerWorker();
}
