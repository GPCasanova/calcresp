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

test('la app renderiza las 7 pestañas y calcula sin errores', { skip: JSDOM ? false : 'jsdom no instalado' }, async () => {
  const html = readFileSync(join(raiz, 'index.html'), 'utf8').replace(/<script[^>]*><\/script>/, '');
  const dom = new JSDOM(html, { url: 'https://example.test/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
  globalThis.location = dom.window.location;
  globalThis.history = dom.window.history;
  dom.window.scrollTo = () => {};

  const errores = [];
  const antes = process.listeners('unhandledRejection');
  process.on('unhandledRejection', (e) => errores.push(String(e)));

  try {
    await import(join(raiz, 'app.js'));
    document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));

    const botones = [...document.querySelectorAll('#tabs button')];
    assert.equal(botones.length, 8, 'deben existir 7 grupos + Fuentes');

    let total = 0;
    for (const b of botones) {
      b.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
      total += document.querySelectorAll('.tarjeta').length;
    }
    assert.equal(total, 32, 'deben renderizarse 32 calculadoras');

    document.querySelector('#tabs button[data-id="oxigenacion"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const card = document.querySelector('.tarjeta');
    const inputs = card.querySelectorAll('input');
    inputs[0].value = '15';
    inputs[1].value = '60';
    inputs[2].value = '70';
    inputs[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(card.querySelector('.resultado').textContent, /12,9/);
    assert.equal(errores.length, 0);
  } finally {
    process.removeAllListeners('unhandledRejection');
    antes.forEach((l) => process.on('unhandledRejection', l));
  }
});
