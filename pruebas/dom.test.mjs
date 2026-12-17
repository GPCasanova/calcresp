// Prueba de humo del renderizado. Necesita jsdom:
//   npm install --no-save jsdom   (o NODE_PATH apuntando a un node_modules que lo tenga)
// Si jsdom no está disponible, la prueba se omite sin fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

let JSDOM = null;
try {
  ({ JSDOM } = await import('jsdom'));
} catch {
  JSDOM = null;
}

test('la app renderiza una calculadora a la vez desde el menú lateral', { skip: JSDOM ? false : 'jsdom no instalado' }, async () => {
  const html = readFileSync(join(raiz, 'index.html'), 'utf8').replace(/<script[^>]*><\/script>/, '');
  const dom = new JSDOM(html, { url: 'https://example.test/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
  globalThis.location = dom.window.location;
  globalThis.history = dom.window.history;
  Object.defineProperty(globalThis, 'localStorage', { value: dom.window.localStorage, configurable: true });
  dom.window.scrollTo = () => {};

  const errores = [];
  const antes = process.listeners('unhandledRejection');
  process.on('unhandledRejection', (e) => errores.push(String(e)));

  try {
    await import(join(raiz, 'app.js'));
    document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));

    const items = [...document.querySelectorAll('.menu-item')];
    assert.equal(items.length, 32, 'el menú debe listar las 32 calculadoras');
    assert.equal(document.querySelectorAll('.menu-seccion').length, 8, '7 secciones + Fuentes');

    // Al arrancar hay exactamente una tarjeta visible
    assert.equal(document.querySelectorAll('.tarjeta').length, 1);

    // El drawer empieza cerrado y se abre con el botón
    const drawer = document.getElementById('drawer');
    assert.ok(!drawer.classList.contains('abierto'));
    document.getElementById('abrir').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(drawer.classList.contains('abierto'));
    document.getElementById('overlay').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(!drawer.classList.contains('abierto'));

    // Cada calculadora se muestra sola: recorre las 32 y comprueba que hay 1 tarjeta
    for (const b of items) {
      b.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
      assert.equal(document.querySelectorAll('.tarjeta').length, 1, `debe haber 1 tarjeta para ${b.dataset.item}`);
    }

    // La entrada del escáner abre la vista de escaneo (sin tarjetas de calculadora)
    const bEscaner = document.querySelector('.menu-escaner');
    assert.ok(bEscaner, 'debe existir la entrada Escanear en el menú');
    bEscaner.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.tarjeta').length, 0);
    assert.ok(document.querySelector('.escaner'), 'debe montarse la vista de escaneo');
    assert.ok(document.querySelector('.escaner input[type="file"]'));
    assert.equal(document.querySelectorAll('.escaner .campos input').length, 0, 'sin imagen no hay campos todavía');

    // Configuración local de Gemini: guardar y borrar la clave sin exponerla.
    const configVision = document.querySelector('.config-vision');
    assert.ok(configVision && !configVision.hidden, 'debe verse la configuración de Gemini');
    const inputClave = configVision.querySelector('#clave-gemini');
    assert.ok(inputClave && inputClave.type === 'password');
    inputClave.value = 'clave-dom-de-prueba';
    configVision.querySelector('#guardar-clave-gemini').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(localStorage.getItem('calcresp-gemini-key'), 'clave-dom-de-prueba');
    assert.equal(inputClave.value, '');
    assert.match(configVision.querySelector('summary').textContent, /activada/);
    assert.match(configVision.textContent, /Clave guardada en este navegador/);
    configVision.querySelector('#borrar-clave-gemini').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(localStorage.getItem('calcresp-gemini-key'), null);
    assert.match(configVision.querySelector('summary').textContent, /opcional/);

    // Fuentes no pinta tarjetas
    document.querySelector('.menu-grupo-fuentes .menu-seccion').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.tarjeta').length, 0);
    assert.equal(document.querySelectorAll('.lista-fuentes li').length, 26);

    // Cálculo real: IO con 15 / 60 / 70 => 12,9 moderado
    document.querySelector('.menu-item[data-item="io"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const card = document.querySelector('.tarjeta');
    const inputs = card.querySelectorAll('input');
    inputs[0].value = '15';
    inputs[1].value = '60';
    inputs[2].value = '70';
    inputs[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(card.querySelector('.resultado').textContent, /12,9/);
    assert.match(card.querySelector('.resultado').className, /moderado/);

    assert.equal(errores.length, 0, `errores no controlados: ${errores.join('; ')}`);
  } finally {
    process.removeAllListeners('unhandledRejection');
    antes.forEach((l) => process.on('unhandledRejection', l));
  }
});
