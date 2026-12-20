import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as F from '../formulas.js';
import { REFERENCIAS } from '../referencias.js';
import { FARMACOS } from '../farmacos.js';
import { CHECKLISTS } from '../checklists.js';
import { FLUJOGRAMAS } from '../flujogramas.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(raiz, 'app.js'), 'utf8');

test('cada referencia tiene identificador verificable y un nivel válido', () => {
  const niveles = new Set(['pediatrico', 'adultos', 'fisiologico', 'sin-validar', 'libro']);
  const ids = new Set();
  for (const r of REFERENCIAS) {
    assert.ok(!ids.has(r.id), `id duplicado: ${r.id}`);
    ids.add(r.id);
    if (r.tipo === 'libro' || r.nivel === 'libro') {
      assert.ok(r.isbn, `libro sin ISBN: ${r.id}`);
    } else {
      assert.ok(r.pmid || r.doi, `sin PMID ni DOI: ${r.id}`);
    }
    assert.ok(niveles.has(r.nivel), `nivel inválido en ${r.id}: ${r.nivel}`);
    assert.ok(Array.isArray(r.usada), `usada debe ser una lista en ${r.id}`);
  }
});

test('las funciones citadas por cada referencia existen en formulas.js', () => {
  for (const r of REFERENCIAS) {
    for (const fn of r.usada) {
      assert.equal(typeof F[fn], 'function', `referencia ${r.id} apunta a ${fn}, que no existe`);
    }
  }
});

test('todos los ids de refs usados en app.js y módulos clínicos existen', () => {
  const ids = new Set(REFERENCIAS.map((r) => r.id));
  const usadosApp = [...app.matchAll(/refs:\s*\[([^\]]*)\]/g)]
    .flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  const usadosModulos = [...FARMACOS, ...CHECKLISTS, ...FLUJOGRAMAS]
    .flatMap((x) => x.refs || []);
  const usados = [...usadosApp, ...usadosModulos];
  assert.ok(usadosApp.length > 15, `se esperaban más referencias enlazadas en app.js, hay ${usadosApp.length}`);
  assert.ok(usadosModulos.length > 50, `se esperaban referencias en módulos clínicos, hay ${usadosModulos.length}`);
  for (const id of usados) {
    assert.ok(ids.has(id), `id inexistente: ${id}`);
  }
});
