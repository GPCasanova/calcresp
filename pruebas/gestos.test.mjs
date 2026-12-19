import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UMBRAL_DESLIZAMIENTO,
  esGestoHorizontal,
  debeCancelarPorVertical,
  decidirGesto,
} from '../gestos.js';

test('detector de gestos horizontales', () => {
  assert.equal(esGestoHorizontal(UMBRAL_DESLIZAMIENTO, 10), true);
  assert.equal(esGestoHorizontal(40, 0), false);
  assert.equal(esGestoHorizontal(80, 70), false, 'un gesto diagonal no es horizontal');
  assert.equal(debeCancelarPorVertical(5, 30), true);
  assert.equal(debeCancelarPorVertical(30, 5), false);
});

test('abrir y cerrar el menú según el sentido', () => {
  assert.equal(decidirGesto({ dx: 90, dy: 10, abierto: false }), 'abrir');
  assert.equal(decidirGesto({ dx: -90, dy: 10, abierto: false }), null);
  assert.equal(decidirGesto({ dx: 90, dy: 10, abierto: false, permitirAbrir: false }), null);
  assert.equal(decidirGesto({ dx: -90, dy: 10, abierto: true }), 'cerrar');
  assert.equal(decidirGesto({ dx: 90, dy: 10, abierto: true }), null);
  assert.equal(decidirGesto({ dx: 20, dy: 5, abierto: true }), null);
});
