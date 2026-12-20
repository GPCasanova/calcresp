import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UMBRAL_DESLIZAMIENTO,
  esGestoHorizontal,
  debeCancelarPorVertical,
  decidirGesto,
  enZonaPanelDerecho,
  decidirGestoPanelDer,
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

test('zona interior derecha abre la consulta rápida y el gesto inverso la cierra', () => {
  const ancho = 400;
  assert.equal(enZonaPanelDerecho(200, ancho), false, 'fuera de 55–90 %');
  assert.equal(enZonaPanelDerecho(260, ancho), true);
  assert.equal(enZonaPanelDerecho(360, ancho), true);
  assert.equal(enZonaPanelDerecho(380, ancho), false, 'el borde reserva el gesto de volver de Android');
  assert.equal(enZonaPanelDerecho(NaN, ancho), false);
  assert.equal(enZonaPanelDerecho(100, 0), false);

  assert.equal(decidirGestoPanelDer({ dx: -90, dy: 10, abierto: false, x0: 280, ancho }), 'abrir');
  assert.equal(decidirGestoPanelDer({ dx: -90, dy: 10, abierto: false, x0: 100, ancho }), null, 'solo desde la zona derecha');
  assert.equal(decidirGestoPanelDer({ dx: 90, dy: 10, abierto: false, x0: 280, ancho }), null);
  assert.equal(decidirGestoPanelDer({ dx: -90, dy: 10, abierto: false, x0: 280, ancho, permitirAbrir: false }), null);
  assert.equal(decidirGestoPanelDer({ dx: 90, dy: 10, abierto: true, x0: 100, ancho }), 'cerrar');
  assert.equal(decidirGestoPanelDer({ dx: -90, dy: 10, abierto: true, x0: 280, ancho }), null);
  assert.equal(decidirGestoPanelDer({ dx: 90, dy: 80, abierto: true, x0: 100, ancho }), null, 'un gesto diagonal no cuenta');
});
