import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (rel) => readFileSync(join(raiz, rel), 'utf8');

test('PWA preparada para Android 17: edge-to-edge, safe-area y gesto de volver', () => {
  const html = leer('index.html');
  const css = leer('styles.css');
  const app = leer('app.js');
  const sw = leer('sw.js');
  const manifest = JSON.parse(leer('manifest.webmanifest'));

  // Viewport edge-to-edge y teclado que redimensiona el contenido.
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /interactive-widget=resizes-content/);
  assert.match(html, /mobile-web-app-capable/);

  // Manifest instalable con icono temático y accesos directos de Android.
  assert.equal(manifest.id, './');
  assert.ok(manifest.display_override.includes('standalone'));
  assert.ok(manifest.shortcuts.some((s) => s.url.endsWith('#/escaner')));
  const mono = manifest.icons.find((i) => i.purpose === 'monochrome');
  assert.ok(mono, 'falta el icono monocromo para iconos temáticos de Android');
  for (const icono of manifest.icons) {
    assert.ok(existsSync(join(raiz, icono.src)), `no existe ${icono.src}`);
  }
  assert.match(sw, /iconos\/icon-mono-512\.png/);

  // Safe-area en los cuatro bordes y sin rebote de pull-to-refresh.
  assert.match(css, /overscroll-behavior-y:\s*none/);
  // El body no debe convertirse en contenedor de scroll: en Chrome Android
  // eso bloquea el desplazamiento vertical de la página.
  assert.match(css, /overflow-x:\s*clip/);
  assert.doesNotMatch(css.slice(css.indexOf('html, body'), css.indexOf('html {')), /overscroll-behavior-y/);
  assert.match(css, /env\(safe-area-inset-left\)/);
  assert.match(css, /env\(safe-area-inset-right\)/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);

  // El service worker debe saltar la caché HTTP al navegar y al actualizarse.
  assert.match(sw, /fetch\(request, \{ cache: 'no-store' \}\)/);
  assert.match(sw, /cache: 'reload'/);
  assert.match(app, /updateViaCache: 'none'/);
  assert.match(app, /controllerchange/);

  // El menú lateral usa el historial para que el gesto de volver lo cierre.
  assert.match(app, /history\.pushState\(base, '', location\.href\)/);
  assert.match(app, /guardarEntradaHistorial\(\{ calcrespDrawer: true/);
  assert.match(app, /guardarEntradaHistorial\(\{ calcrespDrawer: false, calcrespPanelDer: true \}/);
  assert.match(app, /addEventListener\('popstate'/);
  assert.match(app, /cerrarDrawer\(\{ conservarEntrada: true \}\)/);
  assert.match(app, /cerrarPanelDer\(\{ conservarEntrada: true \}\)/);

  // Inicio por defecto, versión y precache de los módulos nuevos.
  assert.match(manifest.start_url, /#\/inicio$/);
  assert.match(html, /v1\.27/);
  assert.match(sw, /const CACHE = 'calcresp-v32'/);
  assert.match(sw, /const V = '32'/);

  // Los módulos que cambian con la app deben llevar la misma versión que app.js.
  // Si formulas.js queda sin ?v=, un service worker antiguo puede servir la copia
  // previa y la app nueva ve funciones inexistentes ("Completa los datos").
  assert.match(leer('app.js'), /from '\.\/formulas\.js\?v=32'/);
  assert.match(leer('app.js'), /from '\.\/referencias\.js\?v=32'/);
  assert.match(leer('motor.js'), /from '\.\/formulas\.js\?v=32'/);
  assert.match(leer('sidebar.js'), /from '\.\/referencias\.js\?v=32'/);
  assert.match(leer('formulas.js'), /from '\.\/datos\/nutricion\.js\?v=32'/);
  assert.ok(sw.includes('`./formulas.js?v=${V}`'));
  assert.ok(sw.includes('`./datos/nutricion.js?v=${V}`'));
  assert.ok(sw.includes('`./farmacos-datos.js?v=${V}`'));
  assert.ok(!sw.includes("'./formulas.js'"));

  // Los valores de referencia deben contrastar visualmente con la tarjeta.
  assert.match(css, /\.valores-referencia \{[^}]*border-left: 4px solid var\(--marca\)/s);
  assert.match(css, /\.valores-referencia summary \{[^}]*color: var\(--marca\)/s);
  for (const archivo of ['./inicio.js', './novedades.js', './almacenamiento.js', './iconos.js', './gestos.js', './valores.js', './sidebar.js', './farmacos.js', './farmacos-datos.js', './datos/nutricion.js', './checklists.js', './flujogramas.js', './datos/farmacos/vasoactivos.js', './datos/farmacos/reanimacion.js', './datos/farmacos/sedacion.js', './datos/farmacos/respiratorio.js', './datos/farmacos/antimicrobianos.js', './datos/farmacos/metabolico.js', './datos/farmacos/ampliacion.js', './datos/farmacos/ampliacion2.js', './datos/farmacos/preparacion.js', './datos/flujogramas-a.js', './datos/flujogramas-b.js', './datos/novedades.json']) {
    assert.ok(sw.includes(archivo), `falta ${archivo} en el precache del service worker`);
  }
  assert.match(app, /id === 'inicio'/);
  assert.match(app, /montarInicio/);
});
