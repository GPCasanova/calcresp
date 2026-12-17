import test from 'node:test';
import assert from 'node:assert/strict';
import { analizar, CAMPOS_POR_TIPO, camposConfirmacion } from '../motor.js';
import { REFERENCIAS } from '../referencias.js';

const ids = (r) => r.resultados.map((x) => x.id);
const porId = (r, id) => r.resultados.find((x) => x.id === id);

test('gasometría + monitor dispara todos los cálculos disponibles', () => {
  const r = analizar(
    {
      ph: 7.28, pao2: 65, paco2: 55, hco3: 18, sao2: 91,
      na: 140, cl: 98, fio2: 40,
      peep: 8, pmedia: 15, pplat: 22, ppico: 28,
      vt: 300, fr: 24, flujo: 30, etco2: 35, spo2: 94,
    },
    { peso: 30, edad: 8 },
  );
  const presentes = ids(r);
  for (const esperado of [
    'ph', 'pf', 'sf', 'pao2-alveolar', 'aa', 'winter', 'ag', 'dd',
    'hco3-aguda', 'hco3-cronica', 'io', 'iso', 'pao2-ideal', 'fio2-ideal',
    'cst', 'dp', 'dp-vt', 'raw', 'mp', 'rsbi', 'cst-peso', 'vt-kg', 'vr', 'vdt',
  ]) {
    assert.ok(presentes.includes(esperado), `falta el resultado ${esperado}`);
  }
  assert.equal(porId(r, 'io').valor, 9.2);
  assert.equal(porId(r, 'io').nivel, 'moderado');
  assert.equal(porId(r, 'ag').valor, 24);
  assert.equal(porId(r, 'ag').nivel, 'moderado');
  assert.equal(porId(r, 'dd').valor, 2);
  assert.equal(porId(r, 'dd').nivel, 'ok');
  assert.equal(porId(r, 'pf').valor, 163);
  assert.equal(porId(r, 'cst').valor, 21.4);
  assert.equal(porId(r, 'dp').valor, 14);
  assert.equal(porId(r, 'raw').valor, 12);
  assert.equal(porId(r, 'rsbi').valor, 80);
  assert.equal(porId(r, 'vdt').valor, 0.36);
  assert.deepEqual(r.faltantes, []);
});

test('calcula PAO₂ alveolar sin PaO₂ medida y explica por qué no aplica Δ/Δ con HCO₃ = 24', () => {
  const r = analizar({
    ph: 7.449, paco2: 35.3, hco3: 24, be: 0.4, sao2: 96.1,
    hb: 13.24, hct: 47.9, na: 129.1, k: 3.62, cl: 90.3, ca: 0.992, fio2: 60,
  });
  const presentes = ids(r);
  assert.ok(presentes.includes('pao2-alveolar'), 'PAO₂ alveolar no requiere PaO₂ medida');
  assert.ok(presentes.includes('sf'));
  assert.ok(presentes.includes('ag'));
  assert.ok(!presentes.includes('dd'), 'HCO₃ = 24 hace indefinido el cociente Δ/Δ');
  assert.ok(Math.abs(porId(r, 'pao2-alveolar').valor - 383.7) <= 0.1);
  assert.ok(Math.abs(porId(r, 'ag').valor - 14.8) <= 0.05);
  assert.equal(r.aclaraciones.length, 1);
  assert.match(r.aclaraciones[0], /HCO₃⁻ = 24/);
});

test('encadena cálculos derivados: Cst → ΔP por Vt y Cst/kg; PaO₂ ideal → FiO₂ ideal', () => {
  const mecanica = analizar(
    { vt: 300, pplat: 22, peep: 8 },
    { peso: 30 },
  );
  for (const esperado of ['cst', 'dp', 'dp-vt', 'cst-peso', 'vt-kg']) {
    assert.ok(ids(mecanica).includes(esperado), `falta ${esperado}`);
  }
  const oxigenacion = analizar({ pao2: 70, fio2: 60, edad: 8 });
  for (const esperado of ['pao2-ideal', 'fio2-ideal']) {
    assert.ok(ids(oxigenacion).includes(esperado), `falta ${esperado}`);
  }
});

test('la confirmación incluye también los campos escaneados de otro tipo', () => {
  const gas = camposConfirmacion('gasometria', {
    ph: 7.3, spo2: 94, peep: 6, pmedia: 15,
  });
  assert.deepEqual(gas.slice(0, CAMPOS_POR_TIPO.gasometria.length), CAMPOS_POR_TIPO.gasometria);
  assert.ok(gas.includes('spo2'), 'SpO₂ escaneada en gasometría debe ser editable');
  assert.ok(gas.includes('peep'));
  assert.ok(gas.includes('pmedia'));

  const monitor = camposConfirmacion('monitor', {
    peep: 6, pao2: 70, paco2: 45, ph: 7.3,
  });
  assert.deepEqual(monitor.slice(0, CAMPOS_POR_TIPO.monitor.length), CAMPOS_POR_TIPO.monitor);
  assert.ok(monitor.includes('pao2'), 'PaO₂ escaneada en monitor debe ser editable');
  assert.ok(monitor.includes('paco2'));
  assert.ok(monitor.includes('ph'));

  assert.deepEqual(camposConfirmacion('desconocido', { ph: 7.3 }), CAMPOS_POR_TIPO.gasometria);
});

test('ácido-base contextual: alcalosis metabólica y sin hipercapnia no añade bicarbonato esperado', () => {
  const alcalosis = analizar({ ph: 7.48, pao2: 80, paco2: 45, hco3: 32, na: 140, cl: 98 });
  assert.ok(ids(alcalosis).includes('alcalosis'));
  assert.ok(!ids(alcalosis).includes('winter'), 'con HCO₃ alto no aplica Winter');
  assert.ok(!ids(alcalosis).includes('hco3-aguda'), 'PaCO₂ 45 no es hipercapnia');
  assert.ok(!ids(alcalosis).includes('dd'), 'sin anion gap elevado no aplica delta-delta');

  const acidosisNormal = analizar({ ph: 7.38, pao2: 90, paco2: 38, hco3: 23, na: 140, cl: 108 });
  assert.ok(!ids(acidosisNormal).includes('winter'));
  assert.ok(!ids(acidosisNormal).includes('alcalosis'));
  assert.ok(!ids(acidosisNormal).includes('dd'));
});

test('solo gasometría sugiere FiO₂, peso y edad sin inventar cálculos', () => {
  const r = analizar({ ph: 7.3, pao2: 70, paco2: 60, hco3: 18, na: 140, cl: 100 });
  assert.ok(ids(r).includes('ph'));
  assert.ok(ids(r).includes('winter'));
  assert.ok(ids(r).includes('ag'));
  assert.ok(!ids(r).includes('io'));
  assert.ok(!ids(r).includes('cst'));
  const claves = r.faltantes.map((f) => f.clave);
  assert.ok(claves.includes('fio2'));
  assert.ok(claves.includes('edad'));
  assert.ok(!claves.includes('peso'));
});

test('monitor solo sugiere Pplat, flujo y peso', () => {
  const r = analizar({ fio2: 40, peep: 8, pmedia: 15, ppico: 28, vt: 300, fr: 24, spo2: 94 });
  assert.ok(ids(r).includes('iso'));
  assert.ok(ids(r).includes('rsbi'));
  assert.ok(!ids(r).includes('dp'));
  const claves = r.faltantes.map((f) => f.clave);
  assert.ok(claves.includes('peso'));
  assert.ok(claves.includes('pplat'));
  assert.ok(!claves.includes('flujo'), 'sin Pplat no se pide flujo todavía');
});

test('los datos manuales extra completan los cálculos y pueden sobrescribir', () => {
  const base = { pao2: 60, paco2: 55 };
  const sinFio2 = analizar(base);
  assert.ok(sinFio2.faltantes.some((f) => f.clave === 'fio2'));
  const conFio2 = analizar(base, { fio2: 50 });
  assert.ok(ids(conFio2).includes('pf'));
  assert.equal(porId(conFio2, 'pf').valor, 120);
  const conExtra = analizar({ fio2: 30 }, { fio2: 50, pao2: 60 });
  assert.equal(porId(conExtra, 'pf').valor, 120);
});

test('respeta Patm personalizada y calcula gradiente A-a', () => {
  const r = analizar({ fio2: 40, paco2: 40, pao2: 80 }, { patm: 760 });
  assert.ok(Math.abs(porId(r, 'aa').valor - 155.2) <= 0.1);
  const altura = analizar({ fio2: 40, paco2: 40, pao2: 80 }, { patm: 700 });
  assert.ok(porId(altura, 'aa').valor < porId(r, 'aa').valor);
});

test('cada resultado cita referencias existentes y los campos por tipo son válidos', () => {
  const refs = new Set(REFERENCIAS.map((r) => r.id));
  const r = analizar(
    { ph: 7.28, pao2: 65, paco2: 55, hco3: 24, fio2: 40, peep: 8, pmedia: 15, pplat: 22, ppico: 28, vt: 300, fr: 24, flujo: 30, spo2: 94 },
    { peso: 30, edad: 8 },
  );
  for (const item of r.resultados) {
    for (const ref of item.refs || []) assert.ok(refs.has(ref), `referencia inexistente: ${ref}`);
  }
  for (const lista of Object.values(CAMPOS_POR_TIPO)) {
    assert.ok(lista.length >= 10);
  }
});
