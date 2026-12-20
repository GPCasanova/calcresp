import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FARMACOS,
  CATEGORIAS_FARMACOS,
  UNIDADES_INFUSION,
  buscarFarmacos,
  convertirUnidad,
  dosisBolo,
  concentracionMezcla,
  volumenDeDosis,
  velocidadInfusion,
  dosisDesdeVelocidad,
  concentracionPersonalizada,
} from '../farmacos.js';

test('catálogo de fármacos: 151 fichas únicas con dosis, mezcla, preparación y referencias', () => {
  assert.equal(FARMACOS.length, 151);
  assert.equal(CATEGORIAS_FARMACOS.length, 8);
  const ids = new Set();
  const categorias = new Set(CATEGORIAS_FARMACOS.map((c) => c.id));
  for (const f of FARMACOS) {
    assert.ok(!ids.has(f.id), `id duplicado: ${f.id}`);
    ids.add(f.id);
    assert.ok(f.nombre && f.categoria && categorias.has(f.categoria), `ficha inválida: ${f.id}`);
    assert.ok(f.indicaciones?.length, `sin indicaciones: ${f.id}`);
    assert.ok(f.bolos?.length || f.perfusiones?.length, `sin dosis: ${f.id}`);
    assert.ok(f.concentracion?.cantidad > 0 && f.concentracion?.volumen > 0, `sin concentración: ${f.id}`);
    assert.ok(f.refs?.includes('harriet-lane-2026'), `sin Harriet Lane: ${f.id}`);
    assert.ok(f.preparacion && f.preparacion.diluyentes && f.preparacion.dilucion, `sin preparación: ${f.id}`);
    assert.ok(f.preparacion.administracion && f.preparacion.estable && f.preparacion.incompatible, `preparación incompleta: ${f.id}`);
    for (const b of f.bolos || []) {
      assert.ok(b.dosis > 0 && b.indicacion && b.unidad, `bolo inválido en ${f.id}`);
      assert.ok(b.maximo === null || b.maximo === undefined || b.maximo > 0, `máximo inválido en ${f.id}`);
    }
    for (const p of f.perfusiones || []) {
      assert.ok(p.dosis > 0 && p.dosisMax >= p.dosis && p.nombre, `perfusión inválida en ${f.id}`);
      assert.ok(UNIDADES_INFUSION[p.unidad], `unidad de perfusión no soportada en ${f.id}: ${p.unidad}`);
      assert.ok(p.mezcla?.cantidad > 0 && p.mezcla?.volumen > 0, `mezcla inválida en ${f.id}`);
    }
  }
});

test('catálogo ordenado alfabéticamente en español', () => {
  for (let i = 1; i < FARMACOS.length; i++) {
    const anterior = FARMACOS[i - 1].nombre;
    const actual = FARMACOS[i].nombre;
    assert.ok(anterior.localeCompare(actual, 'es', { sensitivity: 'base' }) <= 0, `${anterior} debe ir antes que ${actual}`);
  }
  assert.equal(FARMACOS[0].id, 'acetazolamida');
});

test('fármacos añadidos y su preparación', () => {
  for (const id of ['isoproterenol', 'propranolol', 'cloruro-potasio', 'succinilcolina', 'clonazepam', 'poractant-alfa', 'cefazolina', 'caspofungina', 'manitol', 'difenhidramina', 'alteplasa', 'dantroleno', 'fomepizol', 'fosfato-sodio', 'hidroclorotiazida', 'desmopresina', 'inmunoglobulina-iv', 'ampicilina-sulbactam', 'ciprofloxacino', 'micafungina', 'foscarnet', 'beractant', 'famotidina', 'clobazam']) {
    const f = FARMACOS.find((x) => x.id === id);
    assert.ok(f, `falta ${id}`);
    assert.ok(f.preparacion, `sin preparación ${id}`);
  }
  assert.ok(buscarFarmacos('surfactante').some((f) => f.id === 'poractant-alfa'));
  assert.ok(buscarFarmacos('TMP-SMX').some((f) => f.id === 'trimetoprim-sulfametoxazol'));
  assert.ok(buscarFarmacos('alteplasa').some((f) => f.id === 'alteplasa'));
  assert.ok(buscarFarmacos('Gammagard').some((f) => f.id === 'inmunoglobulina-iv'));
});

test('buscarFarmacos ignora tildes y busca por nombre, alias o indicación', () => {
  assert.equal(buscarFarmacos('').length, 151);
  assert.ok(buscarFarmacos('adrenalina').some((f) => f.id === 'epinefrina'));
  assert.ok(buscarFarmacos('EPINEFRINA').some((f) => f.id === 'epinefrina'));
  assert.ok(buscarFarmacos('anafilaxia').some((f) => f.id === 'epinefrina'));
  const amio = buscarFarmacos('fibrilacion ventricular');
  assert.ok(amio.some((f) => f.id === 'amiodarona'));
  assert.ok(amio.find((f) => f.id === 'amiodarona').bolos.length > 0);
  assert.equal(buscarFarmacos('zzzz-no-existe').length, 0);
});

test('conversión de unidades compatibles e incompatibles', () => {
  assert.equal(convertirUnidad(1, 'g', 'mg'), 1000);
  assert.equal(convertirUnidad(1, 'mg', 'mcg'), 1000);
  assert.equal(convertirUnidad(2.5, 'mg', 'mg'), 2.5);
  assert.equal(convertirUnidad(1, 'mEq', 'Eq'), 0.001);
  assert.equal(convertirUnidad(1000, 'mL', 'L'), 1);
  assert.equal(convertirUnidad('1,5', 'g', 'mg'), 1500);
  assert.equal(convertirUnidad(1, 'mg', 'mL'), null);
  assert.equal(convertirUnidad('', 'mg', 'g'), null);
});

test('dosis en bolo por peso con tope máximo', () => {
  const r = dosisBolo({ peso: 12, dosis: 0.01 });
  assert.ok(Math.abs(r.valor - 0.12) < 1e-9);
  assert.equal(r.limitada, false);
  const tope = dosisBolo({ peso: 150, dosis: 5, maximo: 300 });
  assert.equal(tope.valor, 300);
  assert.equal(tope.limitada, true);
  const fija = dosisBolo({ dosis: 100, maximo: 300, porPeso: false });
  assert.equal(fija.valor, 100);
  assert.equal(dosisBolo({ peso: 0, dosis: 5 }), null);
  assert.equal(dosisBolo({ peso: 'abc', dosis: 5 }), null);
  assert.equal(dosisBolo({ peso: 10, dosis: -1 }), null);
  assert.equal(dosisBolo({ peso: 10, dosis: '' }), null);
});

test('volumen a administrar desde la concentración de la mezcla', () => {
  const v = volumenDeDosis({ dosis: 50, unidadDosis: 'mg', cantidad: 500, unidadCantidad: 'mg', volumen: 100 });
  assert.ok(v && Math.abs(v.valor - 10) < 1e-9);
  assert.equal(v.concentracion, 5);
  const mcg = volumenDeDosis({ dosis: 100, unidadDosis: 'mcg', cantidad: 1, unidadCantidad: 'mg', volumen: 10 });
  assert.ok(mcg && Math.abs(mcg.valor - 1) < 1e-9);
  assert.equal(volumenDeDosis({ dosis: 10, unidadDosis: 'mg', cantidad: 0, volumen: 10 }), null);
  assert.equal(volumenDeDosis({ dosis: 10, unidadDosis: 'mg', cantidad: 10, unidadCantidad: 'mEq', volumen: 10 }), null);
});

test('velocidad de infusión y cálculo inverso de dosis', () => {
  // Dopamina 5 mcg/kg/min en 20 kg con 40 mg en 100 mL (400 mcg/mL) => 15 mL/h.
  const entrada = { peso: 20, dosis: 5, unidadDosis: 'mcg/kg/min', cantidad: 40, unidadCantidad: 'mg', volumen: 100 };
  const vel = velocidadInfusion(entrada);
  assert.ok(vel && Math.abs(vel.valor - 15) < 1e-9);
  const vuelta = dosisDesdeVelocidad({ ...entrada, velocidad: 15 });
  assert.ok(vuelta && Math.abs(vuelta.valor - 5) < 1e-9);
  // Sin peso en dosis absolutas: 10 mg/h con 100 mg en 50 mL => 5 mL/h.
  const abs = velocidadInfusion({ dosis: 10, unidadDosis: 'mg/h', cantidad: 100, volumen: 50 });
  assert.ok(abs && Math.abs(abs.valor - 5) < 1e-9);
  assert.equal(velocidadInfusion({ ...entrada, peso: 0 }), null);
  assert.equal(velocidadInfusion({ ...entrada, volumen: 0 }), null);
  assert.equal(velocidadInfusion({ ...entrada, cantidad: 0 }), null);
  assert.equal(velocidadInfusion({ ...entrada, unidadDosis: 'mEq/kg/h' }), null);
  assert.equal(dosisDesdeVelocidad({ ...entrada, velocidad: '' }), null);
});

test('concentración personalizada en mL o L y concentración simple', () => {
  const c = concentracionPersonalizada({ cantidad: 4, unidad: 'mg', volumen: 250, unidadVolumen: 'mL' });
  assert.ok(c && Math.abs(c.valor - 0.016) < 1e-9);
  assert.equal(c.unidad, 'mg/mL');
  assert.ok(Math.abs(c.mgMl - 0.016) < 1e-9);
  const litros = concentracionPersonalizada({ cantidad: 1, unidad: 'g', volumen: 1, unidadVolumen: 'L' });
  assert.ok(litros && Math.abs(litros.valor - 0.001) < 1e-9);
  assert.ok(Math.abs(litros.mgMl - 1) < 1e-9);
  assert.equal(concentracionPersonalizada({ cantidad: 4, volumen: 0 }), null);
  assert.equal(concentracionPersonalizada({ cantidad: 4, unidad: 'mg', volumen: 1, unidadVolumen: 'dL' }), null);
  const simple = concentracionMezcla({ cantidad: 300, unidad: 'mg', volumen: 250 });
  assert.ok(simple && Math.abs(simple.valor - 1.2) < 1e-9);
  assert.ok(Math.abs(simple.mgMl - 1.2) < 1e-9);
  assert.equal(concentracionMezcla({ cantidad: 300, volumen: -1 }), null);
});
