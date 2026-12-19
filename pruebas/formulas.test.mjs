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

test('nuevos cálculos de ventilación y mecánica', () => {
  assert.equal(F.ventilacionMinuto({ vt: 300, fr: 24 }).valor, 7.2);
  assert.equal(F.ventilacionMinuto({ vt: 0, fr: 24 }), null);
  assert.equal(F.complianceDinamica({ vt: 300, ppico: 28, peep: 8 }).valor, 15);
  assert.equal(F.complianceDinamica({ vt: 300, ppico: 8, peep: 8 }), null);
  const tau = F.constanteTiempo({ cst: 30, raw: 12 });
  assert.equal(tau.valor, 0.36);
  assert.match(tau.texto, /3τ = 1,08|3τ = 1\.08/);
  assert.equal(F.constanteTiempo({ cst: 0, raw: 12 }), null);
  assert.equal(F.potenciaMecanicaPorPeso({ vt: 300, fr: 24, ppico: 28, pplat: 22, peep: 8, peso: 30 }).valor, 0.49);
  assert.equal(F.potenciaMecanicaPorPeso({ vt: 300, fr: 24, ppico: 28, pplat: 22, peep: 8, peso: 0 }), null);
  assert.equal(F.presionTranspulmonar({ paw: 15, pes: 5 }).valor, 10);
  assert.equal(F.presionTranspulmonar({ paw: '', pes: 5 }), null);
});

test('nuevos cálculos de gasometría: albúmina, sodio, osmolar y urinaria', () => {
  const ag = F.anionGapCorregido({ na: 140, cl: 104, hco3: 24, albumina: 2 });
  assert.equal(ag.valor, 17);
  assert.equal(ag.nivel, 'moderado');
  assert.equal(F.anionGapCorregido({ na: 140, cl: 104, hco3: 24, albumina: 4 }).nivel, 'ok');
  assert.equal(F.anionGapCorregido({ na: 140, cl: 104, hco3: 24, albumina: 0 }), null);

  assert.equal(F.sodioCorregidoGlucosa({ na: 130, glucosa: 400 }).valor, 134.8);
  assert.equal(F.sodioCorregidoGlucosa({ na: 140, glucosa: 100 }).valor, 140);
  assert.equal(F.sodioCorregidoGlucosa({ na: 140, glucosa: '' }), null);

  const osm = F.brechaOsmolar({ na: 140, glucosa: 90, bun: 14, osmMedida: 325 });
  assert.equal(osm.valor, 35);
  assert.equal(osm.nivel, 'moderado');
  assert.equal(F.brechaOsmolar({ na: 140, glucosa: 90, bun: 14, osmMedida: 290 }).nivel, 'ok');

  const uag = F.brechaAnionUrinaria({ naU: 80, kU: 20, clU: 40 });
  assert.equal(uag.valor, 60);
  assert.equal(uag.nivel, 'moderado');
  assert.equal(F.brechaAnionUrinaria({ naU: 40, kU: 20, clU: 80 }).nivel, 'ok');
});

test('nuevos cálculos de oxigenación: CaO2, DO2, O2ER y shunt', () => {
  const cao2 = F.contenidoArterialO2({ hb: 12, sao2: 95, pao2: 80 });
  assert.equal(cao2.valor, 15.5);
  assert.equal(F.contenidoArterialO2({ hb: 12, sao2: 0, pao2: 80 }), null);
  assert.equal(F.transporteO2({ co: 4, hb: 12, sao2: 95, pao2: 80 }).valor, 620);
  const er = F.extraccionO2({ hb: 12, sao2: 95, pao2: 80, svo2: 70, pvo2: 40 });
  assert.equal(er.valor, 26.7);
  assert.equal(er.nivel, 'ok');
  const sh = F.shuntPulmonar({ fio2: 0.6, paco2: 40, pao2: 80, sao2: 95, hb: 12, svo2: 70, pvo2: 40 });
  assert.equal(sh.valor, 29.4);
  assert.equal(sh.nivel, 'severo');
  assert.equal(F.shuntPulmonar({ fio2: 0.6, paco2: 40, pao2: 80, sao2: 95, hb: 0, svo2: 70, pvo2: 40 }), null);
});

test('CROP y PRAM con cortes y entradas inválidas', () => {
  const crop = F.indiceCrop({ vt: 300, ppico: 28, peep: 8, pimax: 60, pao2: 80, fio2: 0.4, paco2: 40, fr: 20 });
  assert.equal(crop.valor, 15.31);
  assert.equal(crop.nivel, 'ok');
  const cropBajo = F.indiceCrop({ vt: 300, ppico: 28, peep: 8, pimax: 40, pao2: 80, fio2: 0.4, paco2: 40, fr: 20 });
  assert.equal(cropBajo.nivel, 'moderado');
  assert.equal(F.indiceCrop({ vt: 300, ppico: 8, peep: 8, pimax: 60, pao2: 80, fio2: 0.4, paco2: 40, fr: 20 }), null);

  assert.equal(F.pram({ retraccionSupra: 2, escalenos: 2, entradaAire: 1, sibilancias: 1, spo2: 0 }).nivel, 'moderado');
  assert.equal(F.pram({ retraccionSupra: 0, escalenos: 0, entradaAire: 0, sibilancias: 0, spo2: 0 }).nivel, 'leve');
  assert.equal(F.pram({ retraccionSupra: 2, escalenos: 2, entradaAire: 2, sibilancias: 2, spo2: 1 }).nivel, 'severo');
  assert.equal(F.pram({ retraccionSupra: '', escalenos: 0, entradaAire: 0, sibilancias: 0, spo2: 0 }), null);
});

test('nuevas escalas y fórmulas pediátricas', () => {
  assert.equal(F.gcsPediatrica({ ocular: 4, verbal: 5, motora: 6 }).valor, 15);
  assert.equal(F.gcsPediatrica({ ocular: 1, verbal: 1, motora: 1 }).nivel, 'severo');
  assert.equal(F.pelod2({ gcs: 0, pupilas: 0, lactato: 0, pam: 0, creatinina: 0, pf: 0, paco2: 0, ventilacion: 0, leucocitos: 0, plaquetas: 0 }).valor, 0);
  assert.equal(F.phoenix({ respiratorio: 0, vasoactivos: 0, lactato: 0, pam: 0, coagulacion: 0, neurologico: 0 }).nivel, 'ok');
  assert.match(F.phoenix({ respiratorio: 1, vasoactivos: 1, lactato: 0, pam: 0, coagulacion: 0, neurologico: 0 }).texto, /shock séptico: sí/);
  assert.equal(F.psofa({ respiratorio: 1, coagulacion: 1, higado: 0, cardiovascular: 0, snc: 0, renal: 0 }).valor, 2);
  assert.equal(F.sipa({ fc: 140, pas: 90, edad: 8 }).nivel, 'severo');
  assert.equal(F.sipa({ fc: 100, pas: 110, edad: 3 }).nivel, 'sin-validar');
  cerca(F.qtc({ qt: 360, fc: 120 }).valor, 509.1, 1);
  assert.equal(F.vis({ dopamina: 5, dobutamina: 5, epinefrina: 0, norepinefrina: 0.1, milrinona: 0.5, vasopresina: 0 }).valor, 25);
  cerca(F.schwartz({ talla: 110, creatinina: 0.4 }).valor, 113.6, 0.2);
  assert.equal(F.diuresis({ volumen: 100, peso: 10, horas: 4 }).valor, 2.5);
  assert.equal(F.diuresis({ volumen: 10, peso: 10, horas: 4 }).nivel, 'severo');
  assert.equal(F.gir({ dextrosa: 10, volumen: 6 }).valor, 10);
  assert.equal(F.mantenimiento421({ peso: 25 }).valor, 65);
  assert.equal(F.deficitAguaLibre({ peso: 10, na: 150, factor: 0.6 }).valor, 0.43);
  assert.equal(F.calcioCorregido({ calcio: 8, albumina: 2 }).valor, 9.6);
  assert.equal(F.osmolalidad({ na: 140, glucosa: 180, bun: 28 }).valor, 300);
  assert.equal(F.flacc({ cara: 2, piernas: 1, actividad: 2, llanto: 1, consuelo: 2 }).valor, 8);
  assert.equal(F.capd({ contacto: 0, proposito: 0, entorno: 0, comunica: 0, inquieto: 4, inconsolable: 4, hipoactivo: 4, lento: 4 }).valor, 32);
  assert.equal(F.wat1({ heces: 1, vomitos: 1, fiebre: 0, sudoracion: 0, agitacion: 0, sobresalto: 0, temblor: 0, descoordinado: 0, tono: 0, sudorObs: 0, recuperacion: 2 }).nivel, 'moderado');
  assert.equal(F.bradenQ({ movilidad: 1, actividad: 1, sensorial: 1, humedad: 1, friccion: 1, nutricion: 1, perfusion: 1 }).nivel, 'severo');
});
