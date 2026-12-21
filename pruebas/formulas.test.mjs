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

test('Fase 1: PAM, PPC, VAFO, tiempos ventilatorios, Paw y volumen sanguíneo', () => {
  const pam = F.presionArterialMedia({ sistolica: 120, diastolica: 60 });
  assert.equal(pam.valor, 80);
  assert.equal(pam.nivel, 'info');
  assert.equal(F.presionArterialMedia({ sistolica: 60, diastolica: 80 }), null);

  assert.equal(F.presionPerfusionCerebral({ sistolica: 100, diastolica: 60, grupo: 'lactante' }).valor, 58.3);
  assert.equal(F.presionPerfusionCerebral({ sistolica: 100, diastolica: 60, grupo: 'lactante' }).nivel, 'ok');
  assert.equal(F.presionPerfusionCerebral({ sistolica: 80, diastolica: 40, grupo: 'lactante' }).nivel, 'moderado');
  assert.equal(F.presionPerfusionCerebral({ sistolica: 70, diastolica: 30, grupo: 'lactante' }).nivel, 'severo');
  assert.equal(F.presionPerfusionCerebral({ sistolica: 100, diastolica: 60, grupo: 'lactante', pic: 20 }).valor, 53.3);
  assert.equal(F.presionPerfusionCerebral({ sistolica: 100, diastolica: 60, grupo: 'desconocido' }), null);

  assert.equal(F.hfovInicial({ peso: 10 }).valor, 10);
  assert.equal(F.hfovInicial({ peso: 15 }).valor, 8);
  assert.equal(F.hfovInicial({ peso: 25 }).valor, 6.5);
  assert.equal(F.hfovInicial({ peso: 40 }).valor, 5);
  assert.equal(F.hfovInicial({ peso: 0 }), null);

  const tiempos = F.tiemposVentatorios({ fr: 24, relacion: '1:2', grupo: 'pediatrico' });
  assert.equal(tiempos.valor, 0.83);
  assert.equal(tiempos.nivel, 'ok');
  assert.match(tiempos.texto, /Te 1\.67 s/);
  assert.equal(F.tiemposVentatorios({ fr: 12, relacion: '1:2', grupo: 'pediatrico' }).nivel, 'moderado');
  assert.equal(F.tiemposVentatorios({ fr: 24, relacion: '1:2,5', grupo: 'pediatrico' }), null);

  assert.equal(F.presionMediaViaAerea({ ti: 0.8, te: 1.6, pip: 24, peep: 6 }).valor, 12);
  assert.equal(F.presionMediaViaAerea({ ti: 0.8, te: 1.6, pip: 6, peep: 10 }), null);

  assert.equal(F.volumenSanguineo({ peso: 10, grupo: 'prematuro' }).valor, 900);
  assert.equal(F.volumenSanguineo({ peso: 10, grupo: 'termino' }).valor, 850);
  assert.equal(F.volumenSanguineo({ peso: 10, grupo: 'lactante' }).valor, 750);
  assert.equal(F.volumenSanguineo({ peso: 10, grupo: 'mayor1' }).valor, 700);
  assert.equal(F.volumenSanguineo({ peso: 10, grupo: 'otro' }), null);

  assert.equal(F.EQUIPO_REANIMACION.length, 9);
  assert.equal(F.grupoEquipoReanimacion(10).grupo.id, 'morado');
  assert.equal(F.grupoEquipoReanimacion(10).fuera, false);
  assert.equal(F.grupoEquipoReanimacion(2).fuera, true);
  assert.equal(F.grupoEquipoReanimacion(40).grupo.id, 'verde');
  assert.equal(F.equipoReanimacion({ peso: 18 }).texto.includes('Blanco'), true);
  assert.equal(F.equipoReanimacion({ peso: 0 }), null);
  assert.ok(F.EQUIPO_COMUN.grosorCateter.includes('1/3'));
});

test('Fase 2: renal, electrolitos, orina, capacidad vesical, quemaduras y Lund-Browder', () => {
  const fenaBaja = F.fena({ naU: 16, naS: 140, crU: 100, crS: 1 });
  assert.equal(fenaBaja.valor, 0.11);
  assert.equal(fenaBaja.nivel, 'info');
  assert.equal(F.fena({ naU: 200, naS: 140, crU: 100, crS: 1 }).valor, 1.43);
  assert.equal(F.fena({ naU: 0, naS: 0, crU: 100, crS: 1 }), null);

  assert.equal(F.fek({ kU: 2, kS: 4, crU: 100, crS: 1 }).valor, 0.5);
  assert.equal(F.fek({ kU: 2, kS: 4, crU: 100, crS: 1 }).nivel, 'moderado');
  assert.equal(F.fek({ kU: 20, kS: 4, crU: 100, crS: 1 }).nivel, 'ok');
  assert.equal(F.fek({ kU: 80, kS: 4, crU: 100, crS: 1 }).nivel, 'moderado');
  assert.equal(F.fek({ kU: 20, kS: 0, crU: 100, crS: 1 }), null);

  const efp = F.excrecionFraccionalFosforo({ pU: 40, pS: 4, crU: 100, crS: 1 });
  assert.equal(efp.valor, 10);
  assert.equal(efp.nivel, 'info');
  assert.equal(F.excrecionFraccionalFosforo({ pU: 40, pS: 0, crU: 100, crS: 1 }), null);

  assert.equal(F.indiceProteinuriaCreatinuria({ proteinuria: 10, creatinina: 50 }).nivel, 'ok');
  assert.equal(F.indiceProteinuriaCreatinuria({ proteinuria: 50, creatinina: 50 }).nivel, 'moderado');
  assert.equal(F.indiceProteinuriaCreatinuria({ proteinuria: 100, creatinina: 50 }).nivel, 'severo');
  assert.equal(F.indiceProteinuriaCreatinuria({ proteinuria: 100, creatinina: 0 }), null);

  assert.equal(F.proteinuriaSuperficie({ proteinas: 60, superficie: 0.8, horas: 24 }).nivel, 'ok');
  assert.equal(F.proteinuriaSuperficie({ proteinas: 400, superficie: 0.8, horas: 24 }).nivel, 'moderado');
  assert.equal(F.proteinuriaSuperficie({ proteinas: 800, superficie: 0.8, horas: 24 }).valor, 41.67);
  assert.equal(F.proteinuriaSuperficie({ proteinas: 800, superficie: 0.8, horas: 0 }), null);

  assert.equal(F.capacidadVesical({ edad: 6, unidad: 'anios' }).valor, 240);
  assert.equal(F.capacidadVesical({ edad: 18, unidad: 'meses' }).valor, 105);
  assert.equal(F.capacidadVesical({ edad: 6, unidad: 'meses' }).valor, 53);
  assert.equal(F.capacidadVesical({ edad: 12, unidad: 'meses' }).valor, 90);
  assert.equal(F.capacidadVesical({ edad: 6, unidad: 'semanas' }), null);

  const parkland = F.parklandPediatrico({ peso: 20, scq: 30, edad: 5 });
  assert.equal(parkland.valor, 1800);
  assert.match(parkland.texto, /Día 2: 1350 mL/);
  assert.match(parkland.texto, /Mantenimiento Holliday-Segar 1500 mL\/día/);
  assert.equal(F.parklandPediatrico({ peso: 10, scq: 15, edad: 1 }).valor, 1000);
  assert.match(F.parklandPediatrico({ peso: 20, scq: 60, edad: 5 }).texto, /limitada al 50 %/);
  assert.equal(F.parklandPediatrico({ peso: 20, scq: 0, edad: 5 }), null);

  assert.equal(F.lundBrowder({ edad: 'adulto', regiones: { cabeza: 100 } }).valor, 7);
  assert.equal(F.lundBrowder({ edad: '0-1', regiones: { cabeza: 50, troncoAnterior: 100 } }).valor, 22.5);
  const todas = Object.fromEntries(F.LUND_REGIONES.map((r) => [r.id, 100]));
  assert.equal(F.lundBrowder({ edad: '5-9', regiones: todas }).valor, 101);
  assert.equal(F.lundBrowder({ edad: 'adulto', regiones: { cabeza: 101 } }), null);
  assert.equal(F.lundBrowder({ edad: 'inexistente', regiones: {} }), null);
});

test('Fase 3: nutrición y ratios de insulina', () => {
  assert.equal(F.gastoEnergeticoBasal({ sexo: 'M', edad: 8, peso: 25 }).valor, 1072);
  assert.equal(F.gastoEnergeticoBasal({ sexo: 'F', edad: 15, peso: 50 }).valor, 1542.5);
  assert.equal(F.gastoEnergeticoBasal({ sexo: 'M', edad: 2, peso: 12 }).valor, 683.8);
  assert.equal(F.gastoEnergeticoBasal({ sexo: 'M', edad: 19, peso: 60 }), null);
  assert.equal(F.gastoEnergeticoBasal({ sexo: 'X', edad: 8, peso: 25 }), null);

  const npt = F.distribucionNpt({ calorias: 1000, peso: 20 });
  assert.equal(npt.valor, 161.8);
  assert.match(npt.texto, /141\.7/);
  assert.match(npt.texto, /22\.7/);
  assert.match(npt.texto, /8\.1 g CHO\/kg\/día/);
  assert.equal(F.distribucionNpt({ calorias: 0, peso: 20 }), null);
  assert.equal(F.distribucionNpt({ calorias: 1000, peso: 0 }), null);

  assert.equal(F.rgi({ dosisTotal: 39 }).valor, 11.5);
  assert.equal(F.rgi({ dosisTotal: 0 }), null);
  assert.equal(F.factorCorreccion({ dosisTotal: 39, resistencia: 0 }).valor, 46.2);
  assert.equal(F.factorCorreccion({ dosisTotal: 39, resistencia: 1 }).valor, 38.5);
  assert.equal(F.factorCorreccion({ dosisTotal: 39, resistencia: 'true' }).valor, 38.5);

  assert.equal(F.boloInsulinaPrandial({ gramosHc: 42, rgi: 11.5 }).valor, 3.65);
  assert.equal(F.boloInsulinaPrandial({ gramosHc: 42, rgi: 0 }), null);

  assert.equal(F.boloInsulinaCorrector({ glucosaActual: 187, glucosaMeta: 120, factorCorreccion: 48.7 }).valor, 1.38);
  assert.match(F.boloInsulinaCorrector({ glucosaActual: 187, glucosaMeta: 120, factorCorreccion: 48.7, boloPrandial: 3.6 }).texto, /4\.98 UI totales/);
  assert.equal(F.boloInsulinaCorrector({ glucosaActual: 110, glucosaMeta: 120, factorCorreccion: 48.7 }).valor, 0);
  assert.equal(F.boloInsulinaCorrector({ glucosaActual: 187, glucosaMeta: 120, factorCorreccion: 0 }), null);
});

test('Fase 3b: requerimientos, electrolitos y mezcla de nutrición parenteral', () => {
  const req = F.requerimientosNp({ peso: 10, edad: 1, fase: 'aguda' });
  assert.equal(req.valor, 425);
  assert.equal(req.nivel, 'info');
  assert.match(req.texto, /400–450 kcal\/día/);
  assert.match(req.texto, /aminoácidos 1–2\.5 g\/kg\/día/);
  assert.match(req.texto, /10–25 g\/día/);
  assert.match(req.texto, /lípidos 2–3 g\/kg\/día/);
  assert.match(req.texto, /glucosa 3–6 g\/kg\/día/);
  assert.match(req.texto, /GIR 2–4 mg\/kg\/min/);
  assert.match(F.requerimientosNp({ peso: 3, edad: 0, fase: 'aguda' }).texto, /Recién nacido a término/);
  const reqAlerta = F.requerimientosNp({ peso: 60, edad: 15, fase: 'recuperacion' });
  assert.equal(reqAlerta.valor, 2550);
  assert.equal(reqAlerta.nivel, 'alerta');
  assert.match(reqAlerta.texto, /energía > 2250 kcal\/día/);
  assert.match(reqAlerta.texto, /aminoácidos > 110 g\/día/);
  assert.match(reqAlerta.texto, /lípidos > 80 g\/día/);
  assert.match(reqAlerta.texto, /glucosa > 250 g\/día/);
  assert.equal(F.requerimientosNp({ peso: 0, edad: 1, fase: 'aguda' }), null);
  assert.equal(F.requerimientosNp({ peso: 10, edad: 19, fase: 'aguda' }), null);
  assert.equal(F.requerimientosNp({ peso: 10, edad: 1, fase: 'otra' }), null);

  const elec = F.electrolitosNp({ peso: 10, grupoEdad: '6-12m' });
  assert.equal(elec.valor, 25);
  assert.match(elec.texto, /Ca 1 mEq\/kg\/día \(0\.5 mmol\/kg\/día\)/);
  assert.match(elec.texto, /P 0\.5 mmol\/kg\/día → 5 mmol\/día/);
  assert.match(elec.texto, /Mg 0\.3 mEq\/kg\/día/);
  const elecLactante = F.electrolitosNp({ peso: 5, grupoEdad: '0-6m' });
  assert.equal(elecLactante.valor, 12.5);
  assert.match(elecLactante.texto, /Ca 1\.6–3 mEq\/kg\/día/);
  assert.equal(F.electrolitosNp({ peso: 5, grupoEdad: 'otro' }), null);
  assert.equal(F.electrolitosNp({ peso: 0, grupoEdad: '0-6m' }), null);

  // Ejemplo de la nota corregido: 10 kg, 1100 mL, 400 kcal y 15 g de aminoácidos.
  const sep = F.mezclaNp({ peso: 10, liquidos: 1100, calorias: 400, proteinas: 15, concAmino: 10, lipidos: 5, modalidad: 'separada' });
  assert.equal(sep.valor, 100);
  assert.equal(sep.nivel, 'info');
  assert.match(sep.texto, /N 2\.4 g/);
  assert.match(sep.texto, /solución 10 %: 150 mL/);
  assert.match(sep.texto, /kcal proteicas 60 kcal/);
  assert.match(sep.texto, /dextrosa 10\.5 % en 950 mL restantes \(9\.1 % en la mezcla total\)/);
  assert.match(sep.texto, /504\.5 mOsm\/L/);
  assert.match(sep.texto, /GIR 6\.94 mg\/kg\/min/);
  assert.match(sep.texto, /Relación kcal no proteicas\/g N: 162\.5/);
  assert.match(sep.texto, /vía separada/);
  assert.match(sep.texto, /Sin avisos de límites/);

  const tern = F.mezclaNp({ peso: 10, liquidos: 1100, calorias: 400, proteinas: 15, concAmino: 10, lipidos: 5, modalidad: 'ternaria' });
  assert.equal(tern.valor, 85.3);
  assert.match(tern.texto, /290 kcal/);
  assert.match(tern.texto, /925 mL restantes/);
  assert.match(tern.texto, /7\.8 % en la mezcla total/);
  assert.match(tern.texto, /141\.7/);
  assert.match(tern.texto, /mezcla ternaria/);

  const osmAlta = F.mezclaNp({ peso: 5, liquidos: 500, calorias: 500, proteinas: 5, concAmino: 10, lipidos: 0, modalidad: 'separada' });
  assert.equal(osmAlta.valor, 141.2);
  assert.equal(osmAlta.nivel, 'alerta');
  assert.match(osmAlta.texto, /osmolaridad estimada por glucosa 1567\.1 mOsm\/L/);
  assert.match(osmAlta.texto, /valorar vía central/);

  const sinLipidos = F.mezclaNp({ peso: 10, liquidos: 1100, calorias: 400, proteinas: 15, concAmino: 10, lipidos: '', modalidad: 'separada' });
  assert.equal(sinLipidos.valor, 100);
  assert.match(sinLipidos.texto, /Sin lípidos indicados/);

  // Volumen insuficiente o energía que no cubre las proteínas: aviso, no resultado.
  const pocoVolumen = F.mezclaNp({ peso: 10, liquidos: 100, calorias: 400, proteinas: 15, concAmino: 10 });
  assert.equal(pocoVolumen.valor, null);
  assert.equal(pocoVolumen.nivel, 'alerta');
  assert.match(pocoVolumen.texto, /no deja volumen/);
  const pocaEnergia = F.mezclaNp({ peso: 10, liquidos: 1100, calorias: 50, proteinas: 15, concAmino: 10 });
  assert.equal(pocaEnergia.valor, null);
  assert.equal(pocaEnergia.nivel, 'alerta');
  assert.equal(F.mezclaNp({ peso: 0, liquidos: 1100, calorias: 400, proteinas: 15, concAmino: 10 }), null);
  assert.equal(F.mezclaNp({ peso: 10, liquidos: 1100, calorias: 400, proteinas: 15, concAmino: 0 }), null);
  assert.equal(F.mezclaNp({ peso: 10, liquidos: 1100, calorias: 400, proteinas: 15, concAmino: 10, modalidad: 'otra' }), null);
});

test('Fase 4: proteínas, lípidos y carbohidratos individuales con velocidad de infusión', () => {
  // Proteínas: 10 kg × 2 g/kg/día = 20 g; solución al 10 % = 200 mL; 4 kcal/g = 80 kcal.
  const prot = F.proteinasNp({ peso: 10, dosis: 2, concentracion: 10 });
  assert.equal(prot.valor, 20);
  assert.equal(prot.unidad, 'g/día');
  assert.equal(prot.nivel, 'info');
  assert.equal(prot.filas.length, 6);
  assert.equal(prot.pasos.length, 5);
  assert.equal(prot.avisos.length, 0);
  assert.equal(prot.filas.find((f) => /10 %/.test(f.etiqueta)).valor, 200);
  assert.equal(prot.filas.find((f) => /Energía/.test(f.etiqueta)).valor, 80);
  assert.equal(prot.filas.find((f) => /Velocidad/.test(f.etiqueta)).valor, 8.3);
  assert.equal(prot.filas.find((f) => /Dosis por hora/.test(f.etiqueta)).valor, '0.083 g/kg/h');
  assert.match(prot.filas.find((f) => /Dosis por hora/.test(f.etiqueta)).unidad, /83\.3 mg\/kg\/h/);
  assert.equal(prot.filas.find((f) => /Dosis por minuto/.test(f.etiqueta)).valor, 1.39);
  assert.equal(prot.filas.find((f) => /Dosis por minuto/.test(f.etiqueta)).unidad, 'mg/kg/min');
  assert.match(prot.texto, /200 mL\/día/);
  assert.match(prot.texto, /8\.3 mL\/h · 0\.083 g\/kg\/h \(83\.3 mg\/kg\/h · 1\.39 mg\/kg\/min\) en 24 h/);
  assert.match(prot.texto, /Sin avisos de límites/);
  assert.ok(prot.pasos.some((p) => /Dosis por hora: 2 g\/kg\/día \/ 24 h = 0\.083 g\/kg\/h/.test(p)));
  assert.ok(prot.pasos.some((p) => /horas = dosis diaria \/ dosis por hora/.test(p)));

  const prot12 = F.proteinasNp({ peso: 10, dosis: 2, concentracion: 10, horas: 12 });
  assert.equal(prot12.filas.find((f) => /Velocidad/.test(f.etiqueta)).valor, 16.7);
  assert.equal(prot12.filas.find((f) => /Dosis por hora/.test(f.etiqueta)).valor, '0.167 g/kg/h');
  assert.equal(prot12.filas.find((f) => /Dosis por minuto/.test(f.etiqueta)).valor, 2.78);
  assert.match(prot12.texto, /16\.7 mL\/h · 0\.167 g\/kg\/h \(166\.7 mg\/kg\/h · 2\.78 mg\/kg\/min\) en 12 h/);

  const protAlerta = F.proteinasNp({ peso: 40, dosis: 3, concentracion: 10 });
  assert.equal(protAlerta.valor, 120);
  assert.equal(protAlerta.nivel, 'alerta');
  assert.match(protAlerta.avisos[0], /aminoácidos > 110 g\/día/);
  assert.equal(F.proteinasNp({ peso: 10, dosis: 0, concentracion: 10 }), null);
  assert.equal(F.proteinasNp({ peso: 10, dosis: 2, concentracion: 60 }), null);
  assert.equal(F.proteinasNp({ peso: 10, dosis: 2, concentracion: 10, horas: -1 }), null);

  // Lípidos: 10 kg × 3 g/kg/día = 30 g; emulsión al 20 % = 150 mL; 300 kcal; 0,125 g/kg/h.
  const lip = F.lipidosNp({ peso: 10, dosis: 3, concentracion: 20 });
  assert.equal(lip.valor, 30);
  assert.equal(lip.unidad, 'g/día');
  assert.equal(lip.nivel, 'info');
  assert.equal(lip.filas.find((f) => /Emulsión 20 %/.test(f.etiqueta)).valor, 150);
  assert.equal(lip.filas.find((f) => /Energía/.test(f.etiqueta)).valor, 300);
  assert.equal(lip.filas.find((f) => /Velocidad/.test(f.etiqueta)).valor, 6.3);
  assert.equal(lip.filas.find((f) => /Dosis por hora/.test(f.etiqueta)).valor, '0.125 g/kg/h');
  assert.match(lip.filas.find((f) => /Dosis por hora/.test(f.etiqueta)).unidad, /125 mg\/kg\/h/);
  assert.equal(lip.filas.find((f) => /Dosis por minuto/.test(f.etiqueta)).valor, 2.08);
  assert.match(lip.texto, /6\.3 mL\/h · 0\.125 g\/kg\/h \(125 mg\/kg\/h · 2\.08 mg\/kg\/min\) en 24 h/);
  assert.ok(lip.pasos.some((p) => /Dosis por hora: 3 g\/kg\/día \/ 24 h = 0\.125 g\/kg\/h/.test(p)));

  const lip10 = F.lipidosNp({ peso: 10, dosis: 3, concentracion: 10 });
  assert.equal(lip10.filas.find((f) => /Emulsión 10 %/.test(f.etiqueta)).valor, 300);
  assert.equal(lip10.filas.find((f) => /Velocidad/.test(f.etiqueta)).valor, 12.5);

  const lipAlerta = F.lipidosNp({ peso: 30, dosis: 3, concentracion: 20 });
  assert.equal(lipAlerta.valor, 90);
  assert.equal(lipAlerta.nivel, 'alerta');
  assert.match(lipAlerta.avisos[0], /lípidos > 80 g\/día/);
  assert.equal(F.lipidosNp({ peso: 10, dosis: 0, concentracion: 20 }), null);
  assert.equal(F.lipidosNp({ peso: 10, dosis: 3, concentracion: 0 }), null);
  assert.equal(F.lipidosNp({ peso: 10, dosis: 3, concentracion: 20, horas: 0 }), null);

  // Carbohidratos: 10 kg × 8 g/kg/día = 80 g; dextrosa 10 % = 800 mL; 272 kcal; GIR 5,56.
  const cho = F.carbohidratosNp({ peso: 10, dosis: 8, concentracion: 10 });
  assert.equal(cho.valor, 80);
  assert.equal(cho.unidad, 'g/día');
  assert.equal(cho.nivel, 'info');
  assert.equal(cho.filas.find((f) => /Dextrosa 10 %/.test(f.etiqueta)).valor, 800);
  assert.equal(cho.filas.find((f) => /Energía/.test(f.etiqueta)).valor, 272);
  assert.equal(cho.filas.find((f) => /GIR/.test(f.etiqueta)).valor, 5.56);
  assert.equal(cho.filas.find((f) => /Velocidad/.test(f.etiqueta)).valor, 33.3);
  assert.equal(cho.filas.find((f) => /Dosis por hora/.test(f.etiqueta)).valor, '0.333 g/kg/h');
  assert.match(cho.filas.find((f) => /Dosis por hora/.test(f.etiqueta)).unidad, /333\.3 mg\/kg\/h/);
  assert.match(cho.texto, /GIR 5\.56 mg\/kg\/min/);
  assert.match(cho.texto, /33\.3 mL\/h · 0\.333 g\/kg\/h \(333\.3 mg\/kg\/h · 5\.56 mg\/kg\/min\) en 24 h/);
  assert.match(cho.texto, /osmolaridad glucídica estimada 555/);
  assert.match(cho.texto, /Sin avisos de límites/);
  assert.ok(cho.pasos.some((p) => /Dosis por hora: 8 g\/kg\/día \/ 24 h = 0\.333 g\/kg\/h/.test(p)));
  assert.ok(cho.pasos.some((p) => /horas = dosis diaria \/ dosis por hora/.test(p)));

  const choGir = F.carbohidratosNp({ peso: 10, dosis: 15, concentracion: 10 });
  assert.equal(choGir.nivel, 'alerta');
  assert.ok(choGir.avisos.some((a) => /GIR > 10 mg\/kg\/min/.test(a)));

  const choOsm = F.carbohidratosNp({ peso: 10, dosis: 8, concentracion: 20 });
  assert.equal(choOsm.nivel, 'alerta');
  assert.ok(choOsm.avisos.some((a) => /osmolaridad glucídica > 900/.test(a)));
  assert.ok(choOsm.avisos.some((a) => /valorar vía central/.test(a)));

  const choTecho = F.carbohidratosNp({ peso: 30, dosis: 10, concentracion: 10 });
  assert.equal(choTecho.valor, 300);
  assert.ok(choTecho.avisos.some((a) => /glucosa > 250 g\/día/.test(a)));
  assert.equal(F.carbohidratosNp({ peso: 10, dosis: 0, concentracion: 10 }), null);
  assert.equal(F.carbohidratosNp({ peso: 10, dosis: 8, concentracion: 60 }), null);
  assert.equal(F.carbohidratosNp({ peso: 10, dosis: 8, concentracion: 10, horas: -2 }), null);
});

test('Fase 4: resultados estructurados en nutrición (filas, pasos y avisos)', () => {
  const req = F.requerimientosNp({ peso: 10, edad: 1, fase: 'aguda' });
  assert.equal(req.filas.length, 6);
  assert.equal(req.pasos.length, 4);
  assert.equal(req.avisos.length, 0);
  assert.match(req.resumen, /Peso 10 kg/);

  const elec = F.electrolitosNp({ peso: 10, grupoEdad: '6-12m' });
  assert.equal(elec.filas.length, 6);
  assert.equal(elec.filas[0].etiqueta, 'Na');
  assert.match(elec.resumen, /Lactante 6–12 meses/);

  const sep = F.mezclaNp({ peso: 10, liquidos: 1100, calorias: 400, proteinas: 15, concAmino: 10, lipidos: 5, modalidad: 'separada' });
  assert.equal(sep.filas.length, 8);
  assert.equal(sep.pasos.length, 5);
  assert.equal(sep.avisos.length, 0);
  assert.match(sep.resumen, /1100 mL · 400 kcal\/día · lípidos vía separada/);
  assert.match(sep.filas.find((f) => f.etiqueta === 'Osmolaridad glucídica').valor, /504\.5 mOsm\/L/);
  assert.equal(sep.filas.find((f) => f.etiqueta === 'GIR').valor, '6.94 mg/kg/min');

  const osmAlta = F.mezclaNp({ peso: 5, liquidos: 500, calorias: 500, proteinas: 5, concAmino: 10, lipidos: 0, modalidad: 'separada' });
  assert.ok(osmAlta.avisos.some((a) => /osmolaridad glucídica > 900/.test(a)));

  const npt = F.distribucionNpt({ calorias: 1000, peso: 20 });
  assert.equal(npt.filas.length, 6);
  assert.equal(npt.pasos.length, 6);
  assert.match(npt.resumen, /1000 kcal\/día · peso 20 kg/);
});
