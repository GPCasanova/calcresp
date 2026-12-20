import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHECKLISTS, buscarChecklists, obtenerChecklist } from '../checklists.js';
import { FLUJOGRAMAS, buscarFlujogramas, obtenerFlujograma, nodoPorId, validarFlujograma } from '../flujogramas.js';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

test('checklists: 10 protocolos originales con pasos, fuente, fecha y enlaces', () => {
  assert.equal(CHECKLISTS.length, 10);
  const ids = new Set();
  for (const c of CHECKLISTS) {
    assert.ok(!ids.has(c.id), `id duplicado: ${c.id}`);
    ids.add(c.id);
    assert.ok(c.titulo && c.categoria && c.resumen && c.fuente && /^\d{4}$/.test(c.fecha), `metadatos incompletos: ${c.id}`);
    assert.ok(c.items?.length >= 6, `checklist corta: ${c.id}`);
    assert.ok(c.items.every((i) => i.texto && i.nota), `paso sin texto/nota: ${c.id}`);
    assert.ok(c.refs?.includes('harriet-lane-2026'), `sin Harriet Lane: ${c.id}`);
    assert.ok(c.enlaces?.length, `sin calculadoras relacionadas: ${c.id}`);
  }
  assert.equal(buscarChecklists('shock').length > 0, true);
  assert.ok(buscarChecklists('estatus').some((c) => c.id === 'estatus-epileptico'));
  assert.equal(obtenerChecklist('no-existe'), null);
});

test('flujogramas: 18 algoritmos originales, estructura válida y referencias', () => {
  assert.equal(FLUJOGRAMAS.length, 18);
  const ids = new Set();
  for (const f of FLUJOGRAMAS) {
    assert.ok(!ids.has(f.id), `id duplicado: ${f.id}`);
    ids.add(f.id);
    assert.ok(f.titulo && f.categoria && f.resumen && f.fuente && /^\d{4}$/.test(f.fecha), `metadatos incompletos: ${f.id}`);
    assert.ok(f.nodos?.length >= 7, `flujograma corto: ${f.id}`);
    assert.deepEqual(validarFlujograma(f), [], `estructura inválida en ${f.id}`);
    assert.ok(f.refs?.includes('harriet-lane-2026'), `sin Harriet Lane: ${f.id}`);
    assert.ok(f.enlaces?.length, `sin calculadoras relacionadas: ${f.id}`);
    const inicio = f.nodos.find((n) => n.tipo === 'inicio');
    assert.equal(nodoPorId(f, inicio.id)?.id, inicio.id);
  }
  assert.ok(buscarFlujogramas('paro').some((f) => f.id === 'paro-pediatrico'));
  assert.equal(buscarFlujogramas('zzzz').length, 0);
  assert.equal(obtenerFlujograma('no-existe'), null);
});

test('todas las calculadoras enlazadas desde checklists y flujogramas existen en la app', () => {
  const existentes = new Set([...app.matchAll(/\bid:\s*'([^']+)'/g)].map((m) => m[1]));
  for (const x of [...CHECKLISTS, ...FLUJOGRAMAS]) {
    for (const e of x.enlaces || []) {
      assert.ok(existentes.has(e.calculadora), `${x.id} enlaza a calculadora inexistente: ${e.calculadora}`);
    }
  }
});
