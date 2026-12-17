import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../formulas.js';

const cerca = (a, b, tol = 0.05) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

test('fraccionFio2 acepta porcentaje y fracción', () => {
  cerca(F.fraccionFio2('60'), 0.6);
  cerca(F.fraccionFio2('0.6'), 0.6);
  assert.equal(F.fraccionFio2('0'), null);
  assert.equal(F.fraccionFio2('120'), null);
  assert.equal(F.fraccionFio2(''), null);
});

test('IO clasifica según PALICC-2', () => {
  const r = F.indiceOxigenacion({ pmedia: '15', fio2: '60', pao2: '70' });
  cerca(r.valor, 12.9);
  assert.equal(r.nivel, 'moderado');
  assert.equal(F.indiceOxigenacion({ pmedia: 20, fio2: 100, pao2: 60 }).nivel, 'severo');
  assert.equal(F.indiceOxigenacion({ pmedia: 10, fio2: 0.3, pao2: 90 }).nivel, 'ok');
});

test('ISO y Kirby y saturación', () => {
  const iso = F.indiceOxigenacionSaturada({ pmedia: 15, fio2: 0.6, spo2: 92 });
  cerca(iso.valor, 9.8);
  assert.equal(iso.nivel, 'moderado');

  const k = F.indiceKirby({ pao2: 80, fio2: 0.4 });
  assert.equal(k.valor, 200);
  assert.equal(k.nivel, 'moderado');
  assert.equal(F.indiceKirby({ pao2: 60, fio2: 0.5 }).nivel, 'moderado');
  assert.equal(F.indiceKirby({ pao2: 100, fio2: 0.3 }).nivel, 'ok');

  const s = F.indiceSaturacion({ spo2: 95, fio2: 0.4 });
  assert.equal(s.valor, 238);
  assert.equal(s.nivel, 'leve');
});

test('gas alveolar y gradiente A-a', () => {
  const pao2 = F.presionAlveolar({ fio2: 0.4, patm: 760, paco2: 40 });
  cerca(pao2.valor, 235.2);
  const aa = F.gradienteAa({ fio2: 0.4, patm: 760, paco2: 40, pao2: 80 });
  cerca(aa.valor, 155.2);
  assert.equal(aa.nivel, 'severo');
});

test('ventilación: FR ideal, PaO2 ideal, FiO2 ideal', () => {
  assert.equal(F.frecuenciaIdeal({ frActual: 24, paco2Actual: 60, paco2Deseada: 45 }).valor, 32);
  cerca(F.pao2Ideal({ edad: 40 }).valor, 91.8);
  cerca(F.fio2Ideal({ pao2Objetivo: 90, fio2Actual: 60, pao2Medida: 70 }).valor, 77.1);
});

test('mecánica: compliance, driving pressure, resistencia, potencia', () => {
  const c = F.complianceEstatica({ vt: 300, pplat: 22, peep: 8 });
  cerca(c.valor, 21.4);
  assert.equal(c.nivel, 'moderado');

  cerca(F.compliancePorPeso({ cst: 30, peso: 20 }).valor, 1.5);
  assert.equal(F.drivingPressure({ pplat: 22, peep: 8 }).nivel, 'ok');
  assert.equal(F.drivingPressure({ pplat: 28, peep: 6 }).nivel, 'severo');
  assert.equal(F.drivingPressurePorVt({ vt: 300, cst: 30 }).valor, 10);
  assert.equal(F.resistenciaViaAerea({ ppico: 28, pplat: 22, flujo: 0.5 }).valor, 12);
  cerca(F.potenciaMecanica({ vt: 300, fr: 24, ppico: 28, pplat: 22, peep: 8 }).valor, 14.82);
});

test('ventilatory ratio y espacio muerto', () => {
  // Adulto 70 kg, VE 7 L/min, PaCO2 40 mmHg ≈ 5,33 kPa, VE predicha 7 L/min.
  const vrNormal = F.ventilatoryRatio({ vt: 500, fr: 14, peso: 70, paco2: 40 });
  cerca(vrNormal.valor, 1.05, 0.03);
  assert.equal(vrNormal.nivel, 'ok');
  const vrAlto = F.ventilatoryRatio({ vt: 300, fr: 24, peso: 30, paco2: 55 });
  assert.ok(vrAlto.valor > 2);
  assert.equal(vrAlto.nivel, 'severo');
  assert.equal(F.ventilatoryRatio({ vt: 300, fr: 24, peso: 0, paco2: 55 }), null);

  const normal = F.fraccionEspacioMuerto({ paco2: 40, etco2: 35 });
  cerca(normal.valor, 0.13);
  assert.equal(normal.nivel, 'ok');
  assert.equal(F.fraccionEspacioMuerto({ paco2: 50, etco2: 20 }).nivel, 'severo');
  assert.equal(F.fraccionEspacioMuerto({ paco2: 40, etco2: 45 }), null);
});

test('destete: Yang/Tobin y presiones máximas', () => {
  assert.equal(F.indiceYangTobin({ fr: 28, vt: 300 }).valor, 93);
  assert.equal(F.indiceYangTobin({ fr: 40, vt: 0.3 }).valor, 133);
  assert.equal(F.interpretarPimax({ valor: 70, sexo: 'F' }).nivel, 'ok');
  assert.equal(F.interpretarPimax({ valor: 50, sexo: 'M' }).nivel, 'severo');
  assert.equal(F.interpretarPemax({ valor: 90, sexo: 'F' }).nivel, 'ok');
  assert.equal(F.interpretarPemax({ valor: 90, sexo: 'M' }).nivel, 'severo');
});

test('gasometría', () => {
  const w = F.winter({ hco3: 12 });
  assert.equal(w.valor, 26);
  assert.equal(F.anionGap({ na: 140, cl: 104, hco3: 24 }).nivel, 'ok');
  assert.equal(F.anionGap({ na: 140, cl: 96, hco3: 18 }).nivel, 'moderado');
  cerca(F.deltaDelta({ ag: 24, hco3: 18 }).valor, 2);
  cerca(F.compensacionAlcalosis({ hco3: 32 }).valor, 43.4);
  assert.equal(F.bicarbonatoEsperado({ paco2: 70, cronico: false }).valor, 27);
  assert.equal(F.bicarbonatoEsperado({ paco2: 70, cronico: true }).valor, 34.5);
});

test('pediatría: peso, SC, Vt, TET', () => {
  assert.equal(F.pesoApls({ anios: 0, meses: 8 }).valor, 8.5);
  assert.equal(F.pesoApls({ anios: 4 }).valor, 16);
  assert.equal(F.pesoApls({ anios: 10 }).valor, 32.5);
  assert.equal(F.pesoApls({ anios: 14 }).valor, null);
  cerca(F.pesoIdealAdulto({ sexo: 'M', talla: 165 }).valor, 61.5);
  cerca(F.pesoIdealAdulto({ sexo: 'F', talla: 165 }).valor, 57);
  cerca(F.superficieCorporal({ peso: 18, talla: 110 }).valor, 0.74);
  assert.equal(F.volumenCorriente({ peso: 20, factor: 6 }).valor, 120);
  assert.equal(F.diametroTet({ edad: 4, conBalon: false }).valor, 5);
  assert.equal(F.diametroTet({ edad: 4, conBalon: true }).valor, 4.5);
  assert.equal(F.profundidadTet({ diametro: 5 }).valor, 15);
});

test('escalas', () => {
  assert.equal(F.talModificada({ fr: 0, sibilancias: 1, retracciones: 1, spo2: 0 }).nivel, 'leve');
  assert.equal(F.talModificada({ fr: 3, sibilancias: 3, retracciones: 3, spo2: 3 }).nivel, 'severo');
  assert.equal(F.westley({ conciencia: 5, cianosis: 4, estridor: 2, entradaAire: 1, retracciones: 3 }).valor, 15);
  assert.equal(F.silvermanAndersen({ tirajeSupra: 2, tirajeIntercostal: 2, retraccionXifoidea: 2, aleteoNasal: 2, quejido: 2 }).valor, 10);
});

test('todas las entradas inválidas devuelven null', () => {
  assert.equal(F.indiceOxigenacion({ pmedia: 15, fio2: 60, pao2: 0 }), null);
  assert.equal(F.complianceEstatica({ vt: 300, pplat: 8, peep: 8 }), null);
  assert.equal(F.drivingPressure({ pplat: 6, peep: 8 }), null);
  assert.equal(F.resistenciaViaAerea({ ppico: 28, pplat: 22, flujo: 0 }), null);
  assert.equal(F.indiceYangTobin({ fr: 28, vt: 0 }), null);
  assert.equal(F.winter({ hco3: 0 }), null);
  assert.equal(F.deltaDelta({ ag: 20, hco3: 24 }), null);
  assert.equal(F.indiceOxigenacionSaturada({ pmedia: 15, fio2: 60, spo2: 0 }), null);
  assert.equal(F.potenciaMecanica({ vt: 300, fr: 24, ppico: 28, pplat: 22, peep: '' }), null);
});
