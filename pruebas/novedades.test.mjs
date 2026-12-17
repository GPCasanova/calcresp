import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (rel) => readFileSync(join(raiz, rel), 'utf8');

test('novedades curadas: JSON completo y coherente con la selección revisada', () => {
  const datos = JSON.parse(leer('datos/novedades.json'));
  const seleccion = JSON.parse(leer('datos/novedades-seleccion.json'));
  assert.match(datos.actualizado, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(datos.items.length >= 3);
  assert.equal(datos.items.length, seleccion.items.length);
  const pmidsSeleccion = new Set(seleccion.items.map((x) => String(x.pmid)));
  const pmids = new Set();
  for (const item of datos.items) {
    assert.ok(item.pmid && pmidsSeleccion.has(String(item.pmid)));
    assert.ok(!pmids.has(item.pmid), `PMID duplicado: ${item.pmid}`);
    pmids.add(item.pmid);
    assert.ok(item.doi && !item.doi.startsWith('http'), `DOI limpio requerido en ${item.pmid}`);
    assert.ok(item.titulo && item.revista && item.fecha);
    assert.match(item.fecha, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(item.resumen && item.relevancia, `falta resumen/relevancia en ${item.pmid}`);
    assert.ok(Array.isArray(item.temas) && item.temas.length > 0);
  }
});

test('el script de curación consulta PubMed y no publica candidatas sin revisión', () => {
  const ruta = join(raiz, 'scripts', 'novedades.py');
  assert.ok(existsSync(ruta));
  const script = leer('scripts/novedades.py');
  assert.match(script, /esummary\.fcgi/);
  assert.match(script, /novedades-seleccion\.json/);
  assert.match(script, /--candidatas/);
  assert.match(script, /novedades-candidatas\.md/);
});

test('favoritos y recientes solo guardan identificadores y preferencias locales', async () => {
  const memoria = new Map();
  globalThis.localStorage = {
    getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
    setItem: (k, v) => { memoria.set(k, String(v)); },
    removeItem: (k) => { memoria.delete(k); },
  };
  const A = await import('../almacenamiento.js');
  assert.deepEqual(A.obtenerFavoritos(), []);
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) A.alternarFavorito(id);
  assert.deepEqual(A.obtenerFavoritos(), ['b', 'c', 'd', 'e', 'f', 'g']);
  assert.equal(A.esFavorito('g'), true);
  assert.equal(A.alternarFavorito('g'), false);
  assert.equal(A.esFavorito('g'), false);

  A.registrarReciente('io');
  A.registrarReciente('dp');
  A.registrarReciente('io');
  assert.deepEqual(A.obtenerRecientes().map((r) => r.id), ['io', 'dp']);
  A.guardarUltimo('io');
  assert.equal(A.obtenerUltimo(), 'io');

  const guardado = Object.fromEntries(memoria.entries());
  for (const [clave, valor] of Object.entries(guardado)) {
    assert.ok(clave.startsWith('calcresp.'));
    assert.doesNotMatch(valor, /PaO2|PaCO2|paciente|diagnóstico/i);
  }

  A.limpiarActividad();
  assert.deepEqual(A.obtenerFavoritos(), []);
  assert.deepEqual(A.obtenerRecientes(), []);
  assert.equal(A.obtenerUltimo(), '');
});

test('cargarNovedades descarga, cachea y sirve la copia local sin conexión', async () => {
  const memoria = new Map();
  globalThis.localStorage = {
    getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
    setItem: (k, v) => { memoria.set(k, String(v)); },
    removeItem: (k) => { memoria.delete(k); },
  };
  const datos = {
    actualizado: '2026-12-17',
    items: [{ pmid: '43089704', titulo: 'Prueba', doi: '10.3390/children13111572', temas: ['Oxigenación'] }],
  };
  let llamadas = 0;
  globalThis.fetch = async () => {
    llamadas += 1;
    return { ok: true, status: 200, json: async () => datos };
  };
  const N = await import('../novedades.js');
  const primero = await N.cargarNovedades({ forzar: true });
  assert.equal(llamadas, 1);
  assert.equal(primero.items.length, 1);
  assert.deepEqual(JSON.parse(memoria.get('calcresp.novedades.cache')).items, datos.items);

  // Sin red y forzando la carga, debe recuperar la copia guardada.
  globalThis.fetch = async () => { throw new Error('sin conexión'); };
  const offline = await N.cargarNovedades({ forzar: true });
  assert.equal(offline.items[0].pmid, '43089704');
  delete globalThis.fetch;
});
