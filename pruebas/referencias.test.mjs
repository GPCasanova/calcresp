import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as F from '../formulas.js';
import { REFERENCIAS } from '../referencias.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(raiz, 'app.js'), 'utf8');

test('cada referencia tiene PMID o DOI y un nivel válido', () => {
  const niveles = new Set(['pediatrico', 'adultos', 'fisiologico', 'sin-validar']);
  for (const r of REFERENCIAS) {
    assert.ok(r.pmid || r.doi, `sin identificador: ${r.id}`);
    assert.ok(niveles.has(r.nivel), `nivel inválido en ${r.id}: ${r.nivel}`);
  }
});

test('las funciones citadas por cada referencia existen en formulas.js', () => {
  for (const r of REFERENCIAS) {
    for (const fn of r.usada) {
      assert.equal(typeof F[fn], 'function', `referencia ${r.id} apunta a ${fn}, que no existe`);
    }
  }
});

test('todos los ids de refs usados en app.js existen en referencias.js', () => {
  const ids = new Set(REFERENCIAS.map((r) => r.id));
  const usados = [...app.matchAll(/refs:\s*\[([^\]]*)\]/g)]
    .flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  assert.ok(usados.length > 15, `se esperaban más referencias enlazadas, hay ${usados.length}`);
  for (const id of usados) {
    assert.ok(ids.has(id), `id inexistente en app.js: ${id}`);
  }
});
