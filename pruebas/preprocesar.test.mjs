import test from 'node:test';
import assert from 'node:assert/strict';
import { esFondoOscuro, aGris, binarizar, procesarImagen } from '../preprocesar.js';

function imagen(width, height, rellenar) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = rellenar(x, y);
      const i = (y * width + x) * 4;
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    }
  }
  return { width, height, data };
}

test('detecta fondo oscuro de pantallas de monitor', () => {
  const monitor = imagen(30, 30, (x, y) => (x === 15 && y === 15 ? [0, 255, 0] : [5, 8, 10]));
  const papel = imagen(30, 30, (x, y) => (x === 15 && y === 15 ? [0, 0, 0] : [245, 243, 238]));
  assert.equal(esFondoOscuro(monitor), true);
  assert.equal(esFondoOscuro(papel), false);
});

test('aGris devuelve gris con contraste estirado e invierte si se pide', () => {
  const img = imagen(20, 20, (x) => (x < 10 ? [110, 110, 110] : [160, 160, 160]));
  const normal = aGris(img);
  assert.equal(normal.data[0], 0);
  assert.equal(normal.data[(15 * 4)], 255);
  assert.equal(normal.data[0], normal.data[1]);
  const invertida = aGris(img, { invertir: true });
  assert.equal(invertida.data[0], 255);
  assert.equal(invertida.data[15 * 4], 0);
});

test('binariza papel con texto oscuro y monitor con fondo negro', () => {
  const papel = imagen(60, 40, (x, y) => (x >= 20 && x < 40 && y >= 10 && y < 30 ? [20, 20, 20] : [250, 250, 250]));
  const bin = binarizar(papel, { radio: 12, C: 10 });
  const pix = (im, x, y) => im.data[(y * im.width + x) * 4];
  assert.equal(pix(bin, 30, 20), 0);
  assert.equal(pix(bin, 2, 2), 255);

  const monitor = imagen(60, 40, (x, y) => (x >= 20 && x < 40 && y >= 10 && y < 30 ? [240, 240, 240] : [4, 4, 4]));
  const binInv = binarizar(monitor, { radio: 12, C: 10 });
  assert.equal(binInv.data[(20 * 60 + 30) * 4], 0);
  assert.equal(binInv.data[(2 * 60 + 2) * 4], 255);
});

test('procesarImagen elige modo gris o binarizado', () => {
  const img = imagen(10, 10, () => [200, 200, 200]);
  assert.equal(procesarImagen(img, 'gris').width, 10);
  assert.equal(procesarImagen(img, 'bw').height, 10);
  assert.equal(procesarImagen(img).width, 10);
});
