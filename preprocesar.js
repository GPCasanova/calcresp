// Preprocesado de imagen para el OCR local. Funciones puras sobre datos RGBA
// (compatibles con ImageData) para poder probarlas sin navegador.
// Objetivo: resaltar texto de impresiones térmicas/gasometrías y de pantallas
// de monitor (fondo oscuro) antes de pasarlo a Tesseract.

const luminancia = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export function esFondoOscuro(img) {
  const { width, height, data } = img;
  const total = Math.max(1, width * height);
  const paso = Math.max(1, Math.floor(Math.sqrt(total / 4000)));
  let suma = 0;
  let n = 0;
  for (let y = 0; y < height; y += paso) {
    for (let x = 0; x < width; x += paso) {
      const i = (y * width + x) * 4;
      suma += luminancia(data[i], data[i + 1], data[i + 2]);
      n++;
    }
  }
  const media = n ? suma / n : 255;
  return media < 95;
}

// Escala de grises con estirado de contraste por percentiles (2–98) y
// inversión opcional para pantallas con fondo oscuro.
export function grisArmonizado(img, invertir = false) {
  const { width, height, data } = img;
  const n = width * height;
  const gris = new Uint8ClampedArray(n);
  const hist = new Uint32Array(256);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const v = Math.round(luminancia(data[p], data[p + 1], data[p + 2]));
    gris[i] = v;
    hist[v]++;
  }

  const limite = Math.max(1, Math.floor(n * 0.02));
  let bajo = 0;
  let alto = 255;
  let acum = 0;
  for (let v = 0; v < 256; v++) {
    acum += hist[v];
    if (acum >= limite) { bajo = v; break; }
  }
  acum = 0;
  for (let v = 255; v >= 0; v--) {
    acum += hist[v];
    if (acum >= limite) { alto = v; break; }
  }
  if (alto - bajo < 12) { bajo = 0; alto = 255; }

  const rango = alto - bajo;
  for (let i = 0; i < n; i++) {
    let v = ((gris[i] - bajo) * 255) / rango;
    v = Math.max(0, Math.min(255, Math.round(v)));
    gris[i] = invertir ? 255 - v : v;
  }
  return gris;
}

function aRGBA(gris, width, height) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0, p = 0; i < gris.length; i++, p += 4) {
    data[p] = gris[i];
    data[p + 1] = gris[i];
    data[p + 2] = gris[i];
    data[p + 3] = 255;
  }
  return { width, height, data };
}

export function aGris(img, opciones = {}) {
  const invertir = opciones.invertir ?? esFondoOscuro(img);
  const gris = grisArmonizado(img, invertir);
  return aRGBA(gris, img.width, img.height);
}

// Binarización adaptativa tipo Bradley: compara cada píxel con la media de su
// vecindad (imagen integral). Tolera sombras y papel térmico desigual.
export function binarizar(img, opciones = {}) {
  const { width, height } = img;
  const invertir = opciones.invertir ?? esFondoOscuro(img);
  const gris = grisArmonizado(img, invertir);
  const minimo = Math.min(width, height);
  const radio = Math.max(2, Math.round(opciones.radio ?? Math.max(12, minimo / 28)));
  const C = opciones.C ?? 12;
  const w1 = width + 1;
  const integral = new Uint32Array(w1 * (height + 1));

  for (let y = 0; y < height; y++) {
    let fila = 0;
    for (let x = 0; x < width; x++) {
      fila += gris[y * width + x];
      integral[(y + 1) * w1 + x + 1] = integral[y * w1 + x + 1] + fila;
    }
  }

  const salida = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    const y1 = Math.max(0, y - radio);
    const y2 = Math.min(height, y + radio + 1);
    for (let x = 0; x < width; x++) {
      const x1 = Math.max(0, x - radio);
      const x2 = Math.min(width, x + radio + 1);
      const suma = integral[y2 * w1 + x2] - integral[y1 * w1 + x2]
        - integral[y2 * w1 + x1] + integral[y1 * w1 + x1];
      const area = (x2 - x1) * (y2 - y1);
      const media = suma / area;
      salida[y * width + x] = gris[y * width + x] < media - C ? 0 : 255;
    }
  }
  return aRGBA(salida, width, height);
}

export function procesarImagen(img, modo = 'gris', opciones = {}) {
  if (modo === 'bw') return binarizar(img, opciones);
  return aGris(img, opciones);
}

// Crea un canvas fuera de pantalla con la variante procesada. Solo navegador.
export function canvasVariante(canvasFuente, modo = 'gris', opciones = {}) {
  const w = canvasFuente.width;
  const h = canvasFuente.height;
  const ctxOrigen = canvasFuente.getContext('2d', { willReadFrequently: true });
  const origen = ctxOrigen.getImageData(0, 0, w, h);
  const procesada = procesarImagen(origen, modo, opciones);
  const lienzo = document.createElement('canvas');
  lienzo.width = w;
  lienzo.height = h;
  const ctx = lienzo.getContext('2d');
  ctx.putImageData(new ImageData(procesada.data, w, h), 0, 0);
  return lienzo;
}
