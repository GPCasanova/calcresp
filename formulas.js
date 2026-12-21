// Núcleo de cálculo de CalcResp UCIP.
// Funciones puras: reciben números y devuelven un resultado
// { valor, unidad, texto, nivel } o null si la entrada no es válida.
// Sin dependencias externas: se puede importar desde la app y desde las pruebas.
import { NUTRICION } from './datos/nutricion.js?v=34';

const num = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const div = (a, b) => (b === 0 || b === null || b === undefined ? null : a / b);
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const r3 = (n) => Math.round(n * 1000) / 1000;

// Acepta FiO2 como fracción (0,21–1) o como porcentaje (21–100).
export const fraccionFio2 = (f) => {
  const n = num(f);
  if (n === null || n <= 0) return null;
  const frac = n > 1 ? n / 100 : n;
  return frac > 0 && frac <= 1 ? frac : null;
};

const fraccionSat = (s) => {
  const n = num(s);
  if (n === null || n <= 0) return null;
  const frac = n > 1 ? n / 100 : n;
  return frac > 0 && frac <= 1 ? frac : null;
};

const res = (valor, unidad, texto, nivel = 'ok') => ({ valor, unidad, texto, nivel });

// ---------------------------------------------------------------- Oxigenación

export function indiceOxigenacion({ pmedia, fio2, pao2 }) {
  const p = num(pmedia);
  const f = fraccionFio2(fio2);
  const a = num(pao2);
  if (p === null || f === null || a === null || a <= 0) return null;
  const v = r1(div(p * f * 100, a));
  if (v === null) return null;
  if (v < 4) return res(v, '', 'Sin criterio de SDRA (IO < 4)', 'ok');
  if (v < 8) return res(v, '', 'SDRA leve (4–8)', 'leve');
  if (v < 16) return res(v, '', 'SDRA moderado (8–16)', 'moderado');
  return res(v, '', 'SDRA severo (>16)', 'severo');
}

export function indiceOxigenacionSaturada({ pmedia, fio2, spo2 }) {
  const p = num(pmedia);
  const f = fraccionFio2(fio2);
  const s = num(spo2);
  if (p === null || f === null || s === null || s <= 0) return null;
  const v = r1(div(p * f * 100, s));
  if (v === null) return null;
  if (v < 5) return res(v, '', 'Sin criterio de SDRA (ISO < 5)', 'ok');
  if (v < 7.5) return res(v, '', 'SDRA leve (5–7,5)', 'leve');
  if (v < 12.3) return res(v, '', 'SDRA moderado (7,5–12,3)', 'moderado');
  return res(v, '', 'SDRA severo (>12,3)', 'severo');
}

export function indiceKirby({ pao2, fio2 }) {
  const a = num(pao2);
  const f = fraccionFio2(fio2);
  if (a === null || f === null) return null;
  const v = Math.round(div(a, f));
  if (v === null) return null;
  if (v > 300) return res(v, '', 'Oxigenación conservada (>300)', 'ok');
  if (v > 200) return res(v, '', 'SDRA leve (200–300)', 'leve');
  if (v > 100) return res(v, '', 'SDRA moderado (100–200)', 'moderado');
  return res(v, '', 'SDRA severo (<100)', 'severo');
}

export function indiceSaturacion({ spo2, fio2 }) {
  const s = num(spo2);
  const f = fraccionFio2(fio2);
  if (s === null || f === null) return null;
  const v = Math.round(div(s, f));
  if (v === null) return null;
  if (v > 264) return res(v, '', 'Equivalente a PaO2/FiO2 > 300', 'ok');
  if (v > 176) return res(v, '', 'SDRA leve (176–264)', 'leve');
  if (v > 88) return res(v, '', 'SDRA moderado (88–176)', 'moderado');
  return res(v, '', 'SDRA severo (<88)', 'severo');
}

export function presionAlveolar({ fio2, patm = 760, paco2 }) {
  const f = fraccionFio2(fio2);
  const p = num(patm);
  const c = num(paco2);
  if (f === null || p === null || c === null) return null;
  const v = r1(f * (p - 47) - div(c, 0.8));
  if (v === null) return null;
  return res(v, 'mmHg', `PAO₂ estimada con Patm ${p} mmHg`, 'info');
}

export function gradienteAa({ fio2, patm = 760, paco2, pao2 }) {
  const pao = presionAlveolar({ fio2, patm, paco2 });
  const a = num(pao2);
  if (!pao || a === null) return null;
  const v = r1(pao.valor - a);
  if (v === null) return null;
  const nivel = v <= 15 ? 'ok' : v <= 30 ? 'leve' : v <= 60 ? 'moderado' : 'severo';
  const texto = v <= 15
    ? 'Gradiente normal: la hipoxemia apunta a hipoventilación'
    : 'Gradiente elevado: alteración V/Q, cortocircuito o defecto de difusión';
  return res(v, 'mmHg', texto, nivel);
}

// ---------------------------------------------------------------- Ventilación

export function contenidoArterialO2({ hb, sao2, pao2 }) {
  const h = num(hb);
  const s = fraccionSat(sao2);
  const p = num(pao2);
  if (h === null || s === null || p === null || h <= 0 || p < 0) return null;
  const v = r1(h * 1.34 * s + 0.0031 * p);
  return res(v, 'mL/dL', 'CaO₂ = 1,34 × Hb × SaO₂ + 0,0031 × PaO₂', 'info');
}

export function transporteO2({ co, hb, sao2, pao2 }) {
  const caudal = num(co);
  const cao2 = contenidoArterialO2({ hb, sao2, pao2 });
  if (caudal === null || caudal <= 0 || !cao2) return null;
  return res(r1(caudal * cao2.valor * 10), 'mL/min', `DO₂ = CO × CaO₂ × 10 (CaO₂ ${cao2.valor} mL/dL)`, 'info');
}

export function extraccionO2({ hb, sao2, pao2, svo2, pvo2 }) {
  const h = num(hb);
  const s = fraccionSat(sao2);
  const sv = fraccionSat(svo2);
  const pa = num(pao2);
  const pv = num(pvo2);
  if ([h, s, sv, pa, pv].some((x) => x === null) || h <= 0 || pa < 0 || pv < 0) return null;
  const cao2 = h * 1.34 * s + 0.0031 * pa;
  const cvo2 = h * 1.34 * sv + 0.0031 * pv;
  if (cao2 <= 0) return null;
  const v = r1(((cao2 - cvo2) / cao2) * 100);
  if (v < 15) return res(v, '%', 'Extracción baja (< 15 %): valorar DO₂ y consumo', 'leve');
  if (v > 30) return res(v, '%', 'Extracción aumentada (> 30 %): valorar hipoperfusión o anemia', 'moderado');
  return res(v, '%', 'Extracción dentro del rango habitual (15–30 %)', 'ok');
}

export function shuntPulmonar({ fio2, patm = 760, paco2, pao2, sao2, hb, svo2, pvo2 }) {
  const f = fraccionFio2(fio2);
  const pco2 = num(paco2);
  const h = num(hb);
  const s = fraccionSat(sao2);
  const sv = fraccionSat(svo2);
  const pa = num(pao2);
  const pv = num(pvo2);
  if ([f, pco2, h, s, sv, pa, pv].some((x) => x === null) || h <= 0 || pa < 0 || pv < 0) return null;
  const atm = num(patm) ?? 760;
  const alv = presionAlveolar({ fio2: f, patm: atm, paco2: pco2 });
  if (!alv) return null;
  const cco2 = h * 1.34 + 0.0031 * alv.valor;
  const cao2 = h * 1.34 * s + 0.0031 * pa;
  const cvo2 = h * 1.34 * sv + 0.0031 * pv;
  const denom = cco2 - cvo2;
  if (denom <= 0) return null;
  const v = r1(((cco2 - cao2) / denom) * 100);
  if (v < 0) return null;
  const texto = `Qs/Qt = (CcO₂ − CaO₂) / (CcO₂ − CvO₂) × 100; asume saturación capilar pulmonar 100 % y muestra venosa mixta`;
  if (v < 10) return res(v, '%', `${texto} (fisiológico < 10 %)`, 'ok');
  if (v <= 20) return res(v, '%', `${texto} (aumentado 10–20 %)`, 'moderado');
  return res(v, '%', `${texto} (elevado > 20 %)`, 'severo');
}

export function frecuenciaIdeal({ frActual, paco2Actual, paco2Deseada }) {
  const fr = num(frActual);
  const a = num(paco2Actual);
  const d = num(paco2Deseada);
  if (fr === null || a === null || d === null || d <= 0) return null;
  const v = Math.round(div(fr * a, d));
  if (v === null) return null;
  return res(v, 'rpm', `FR para llevar PaCO₂ de ${a} a ${d} mmHg`, 'info');
}

export function pao2Ideal({ edad, base = 109 }) {
  const e = num(edad);
  const b = num(base);
  if (e === null || b === null || e < 0) return null;
  const v = r1(b - e * 0.43);
  if (v === null) return null;
  return res(v, 'mmHg', `PaO₂ esperada para ${e} años (base ${b})`, 'info');
}

export function fio2Ideal({ pao2Objetivo, fio2Actual, pao2Medida }) {
  const o = num(pao2Objetivo);
  const f = fraccionFio2(fio2Actual);
  const m = num(pao2Medida);
  if (o === null || f === null || m === null || m <= 0) return null;
  const v = r1(div(o * f, m) * 100);
  if (v === null) return null;
  if (v > 100) return res(v, '%', 'FiO₂ requerida > 100 %: objetivo no alcanzable', 'alerta');
  return res(v, '%', 'FiO₂ estimada para alcanzar la PaO₂ objetivo', 'info');
}

// ------------------------------------------------------------------- Mecánica

export function ventilacionMinuto({ vt, fr }) {
  const v = num(vt);
  const f = num(fr);
  if (v === null || f === null || v <= 0 || f <= 0) return null;
  return res(r2((v * f) / 1000), 'L/min', 'Ventilación minuto = Vt × FR / 1000', 'info');
}

export function complianceEstatica({ vt, pplat, peep }) {
  const v = num(vt);
  const p = num(pplat);
  const e = num(peep);
  if (v === null || p === null || e === null) return null;
  if (p - e <= 0) return null;
  const c = r1(div(v, p - e));
  if (c === null) return null;
  const nivel = c < 20 ? 'severo' : c < 40 ? 'moderado' : 'ok';
  const texto = c < 20
    ? 'Compliance muy baja: pulmón rígido'
    : c < 40
      ? 'Compliance reducida'
      : 'Compliance conservada';
  return res(c, 'ml/cmH₂O', texto, nivel);
}

export function complianceDinamica({ vt, ppico, peep }) {
  const v = num(vt);
  const p = num(ppico);
  const e = num(peep);
  if (v === null || p === null || e === null || v <= 0 || p - e <= 0) return null;
  return res(r2(v / (p - e)), 'ml/cmH₂O', 'Cdyn = Vt / (Ppico − PEEP); incluye la resistencia de la vía aérea', 'info');
}

export function compliancePorPeso({ cst, peso }) {
  const c = num(cst);
  const p = num(peso);
  if (c === null || p === null || p <= 0) return null;
  const v = r2(div(c, p));
  if (v === null) return null;
  const nivel = v < 0.5 ? 'severo' : v < 0.8 ? 'moderado' : 'ok';
  return res(v, 'ml/cmH₂O/kg', 'Compliance indexada al peso ideal', nivel);
}

export function drivingPressure({ pplat, peep }) {
  const p = num(pplat);
  const e = num(peep);
  if (p === null || e === null || p - e < 0) return null;
  const v = r1(p - e);
  if (v === null) return null;
  if (v <= 15) return res(v, 'cmH₂O', 'ΔP dentro de rango protector (≤ 15)', 'ok');
  if (v <= 20) return res(v, 'cmH₂O', 'ΔP elevada: riesgo de VILI', 'moderado');
  return res(v, 'cmH₂O', 'ΔP muy elevada: riesgo alto de VILI', 'severo');
}

export function drivingPressurePorVt({ vt, cst }) {
  const v = num(vt);
  const c = num(cst);
  if (v === null || c === null || c <= 0) return null;
  const d = r1(div(v, c));
  if (d === null) return null;
  return res(d, 'cmH₂O', 'ΔP calculada como Vt / Cst', d <= 15 ? 'ok' : 'moderado');
}

export function resistenciaViaAerea({ ppico, pplat, flujo }) {
  const p = num(ppico);
  const pl = num(pplat);
  const f = num(flujo);
  if (p === null || pl === null || f === null || f <= 0) return null;
  const v = r1(div(p - pl, f));
  if (v === null) return null;
  const nivel = v > 15 ? 'moderado' : 'ok';
  return res(v, 'cmH₂O/L/s', 'Resistencia de la vía aérea (incluye el tubo)', nivel);
}

export function potenciaMecanica({ vt, fr, ppico, pplat, peep }) {
  const v = num(vt);
  const r = num(fr);
  const p = num(ppico);
  const pl = num(pplat);
  const e = num(peep);
  if ([v, r, p, pl, e].some((x) => x === null)) return null;
  const delta = pl - e;
  const mp = r2(0.098 * r * (v / 1000) * (p - delta / 2));
  if (mp === null) return null;
  const nivel = mp > 17 ? 'moderado' : 'ok';
  return res(mp, 'J/min', 'Potencia mecánica (fórmula simplificada de Gattinoni)', nivel);
}

export function constanteTiempo({ cst, raw }) {
  const c = num(cst);
  const r = num(raw);
  if (c === null || r === null || c <= 0 || r <= 0) return null;
  const v = r2((c * r) / 1000);
  return res(v, 's', `τ = Cst × Raw / 1000 · 3τ = ${r2(3 * v)} s · 5τ ≈ ${r2(5 * v)} s (vaciado casi completo)`, 'info');
}

export function potenciaMecanicaPorPeso({ vt, fr, ppico, pplat, peep, peso }) {
  const mp = potenciaMecanica({ vt, fr, ppico, pplat, peep });
  const p = num(peso);
  if (!mp || p === null || p <= 0) return null;
  return res(r2(mp.valor / p), 'J/min/kg', `MP/kg = ${mp.valor} J/min ÷ ${p} kg de peso ideal`, 'info');
}

export function presionTranspulmonar({ paw, pes }) {
  const a = num(paw);
  const e = num(pes);
  if (a === null || e === null) return null;
  return res(r2(a - e), 'cmH₂O', 'P_L = Paw − Pes; presión de distensión pulmonar con balón esofágico', 'info');
}

export function ventilatoryRatio({ vt, fr, peso, paco2 }) {
  const v = num(vt);
  const r = num(fr);
  const p = num(peso);
  const c = num(paco2);
  if ([v, r, p, c].some((x) => x === null) || p <= 0) return null;
  const ve = (v / 1000) * r;
  const vepred = 0.1 * p;
  // Bhalla 2021: VE medida × PaCO₂ (mmHg) / (VE predicha × 37,5 mmHg).
  const vr = r2(div(ve * c, vepred * 37.5));
  if (vr === null) return null;
  const detalle = `VE ${r2(ve)} L/min · VE predicha ${r2(vepred)} L/min · PaCO₂ ${c} mmHg`;
  if (vr < 1.5) return res(vr, '', `Eficiencia ventilatoria conservada (< 1,5). ${detalle}`, 'ok');
  if (vr < 2) return res(vr, '', `Ventilatory ratio elevado (1,5–2). ${detalle}`, 'moderado');
  return res(vr, '', `Ventilatory ratio muy elevado (≥ 2): peor pronóstico. ${detalle}`, 'severo');
}

// AVDSf: fracción de espacio muerto alveolar (Yehya 2016).
export function fraccionEspacioMuerto({ paco2, etco2 }) {
  const p = num(paco2);
  const e = num(etco2);
  if (p === null || e === null || p <= 0 || e < 0 || e > p) return null;
  const v = r2((p - e) / p);
  if (v < 0.3) return res(v, '', 'AVDSf normal (< 0,30)', 'ok');
  if (v < 0.5) return res(v, '', 'AVDSf aumentada (0,30–0,50)', 'moderado');
  if (v < 0.6) return res(v, '', 'AVDSf elevada (0,50–0,60)', 'moderado');
  return res(v, '', 'AVDSf muy elevada (≥ 0,60): asociada a mayor mortalidad pediátrica', 'severo');
}

// -------------------------------------------------------------------- Destete

export function indiceYangTobin({ fr, vt }) {
  const f = num(fr);
  const v = num(vt);
  if (f === null || v === null || v <= 0) return null;
  const litros = v > 20 ? v / 1000 : v;
  const idx = Math.round(div(f, litros));
  if (idx === null) return null;
  if (idx < 105) return res(idx, 'rpm/L', 'Favorable para destete (< 105)', 'ok');
  if (idx < 130) return res(idx, 'rpm/L', 'Zona límite (105–130)', 'moderado');
  return res(idx, 'rpm/L', 'Desfavorable para destete (> 130)', 'severo');
}

export function indiceCrop({ vt, ppico, peep, pimax, pao2, fio2, paco2, patm = 760, fr }) {
  const v = num(vt);
  const p = num(ppico);
  const e = num(peep);
  const mip = num(pimax);
  const pa = num(pao2);
  const f = fraccionFio2(fio2);
  const pco2 = num(paco2);
  const frn = num(fr);
  if ([v, p, e, mip, pa, f, pco2, frn].some((x) => x === null) || v <= 0 || p - e <= 0 || mip <= 0 || frn <= 0 || pa <= 0) return null;
  const atm = num(patm) ?? 760;
  const alv = presionAlveolar({ fio2: f, patm: atm, paco2: pco2 });
  if (!alv || alv.valor <= 0) return null;
  const cdyn = v / (p - e);
  const valor = r2((cdyn * mip * (pa / alv.valor)) / frn);
  if (valor >= 13) return res(valor, 'mL/(resp/min)', 'CROP ≥ 13: predictor clásico de destete favorable en adultos; no validado en niños', 'ok');
  return res(valor, 'mL/(resp/min)', 'CROP < 13: asociado a fallo de destete en adultos; no validado en niños', 'moderado');
}

export function interpretarPimax({ valor, sexo }) {
  const v = num(valor);
  if (v === null) return null;
  const corte = sexo === 'F' ? 62 : 83;
  const nivel = v >= corte ? 'ok' : 'severo';
  const texto = v >= corte
    ? `Fuerza inspiratoria conservada (≥ ${corte} cmH₂O)`
    : `Debilidad muscular inspiratoria (< ${corte} cmH₂O)`;
  return res(v, 'cmH₂O', texto, nivel);
}

export function interpretarPemax({ valor, sexo }) {
  const v = num(valor);
  if (v === null) return null;
  const corte = sexo === 'F' ? 81 : 109;
  const nivel = v >= corte ? 'ok' : 'severo';
  const texto = v >= corte
    ? `Fuerza espiratoria conservada (≥ ${corte} cmH₂O)`
    : `Debilidad muscular espiratoria (< ${corte} cmH₂O)`;
  return res(v, 'cmH₂O', texto, nivel);
}

// ---------------------------------------------------------------- Gasometría

export function winter({ hco3 }) {
  const h = num(hco3);
  if (h === null || h <= 0) return null;
  const v = r1(1.5 * h + 8);
  return res(v, 'mmHg', `PaCO₂ esperada ${r1(v - 2)}–${r1(v + 2)} mmHg (± 2)`, 'info');
}

export function anionGap({ na, cl, hco3 }) {
  const s = num(na);
  const c = num(cl);
  const h = num(hco3);
  if ([s, c, h].some((x) => x === null)) return null;
  const v = r1(s - (c + h));
  if (v === null) return null;
  if (v > 12) return res(v, 'mEq/L', 'Anion gap elevado (> 12)', 'moderado');
  if (v < 8) return res(v, 'mEq/L', 'Anion gap bajo (< 8)', 'leve');
  return res(v, 'mEq/L', 'Anion gap normal (8–12)', 'ok');
}

export function deltaDelta({ ag, hco3 }) {
  const a = num(ag);
  const h = num(hco3);
  if (a === null || h === null || 24 - h === 0) return null;
  const v = r2(div(a - 12, 24 - h));
  if (v === null) return null;
  if (v < 1) return res(v, '', 'Trastorno hiperclorémico predominante', 'leve');
  if (v <= 2) return res(v, '', 'Acidosis con gap puro', 'ok');
  return res(v, '', 'Componente adicional de alcalosis metabólica', 'moderado');
}

export function compensacionAlcalosis({ hco3 }) {
  const h = num(hco3);
  if (h === null || h <= 0) return null;
  const v = r1(0.7 * h + 21);
  return res(v, 'mmHg', `PaCO₂ esperada ${r1(v - 2)}–${r1(v + 2)} mmHg (± 2)`, 'info');
}

export function bicarbonatoEsperado({ paco2, cronico }) {
  const p = num(paco2);
  if (p === null || p <= 0) return null;
  const delta = (p - 40) / 10;
  const v = r1(24 + delta * (cronico ? 3.5 : 1));
  return res(v, 'mEq/L', cronico ? 'Compensación crónica (3–4 por 10 mmHg)' : 'Compensación aguda (1 por 10 mmHg)', 'info');
}

export function anionGapCorregido({ na, cl, hco3, albumina }) {
  const s = num(na);
  const c = num(cl);
  const h = num(hco3);
  const alb = num(albumina);
  if ([s, c, h, alb].some((x) => x === null) || alb <= 0 || alb > 10) return null;
  const ag = r1(s - (c + h));
  const v = r1(ag + 2.5 * (4 - alb));
  const texto = `AG observado ${ag} mEq/L; corregido por albúmina ${alb} g/dL: ${v} mEq/L`;
  if (v > 12) return res(v, 'mEq/L', texto, 'moderado');
  if (v < 8) return res(v, 'mEq/L', texto, 'leve');
  return res(v, 'mEq/L', texto, 'ok');
}

export function sodioCorregidoGlucosa({ na, glucosa }) {
  const n = num(na);
  const g = num(glucosa);
  if (n === null || g === null || n <= 0 || g <= 0) return null;
  const delta = g > 100 ? (1.6 * (g - 100)) / 100 : 0;
  const v = r1(n + delta);
  const texto = g > 100
    ? `Na corregido con factor 1,6 (Katz); Hillier propone 2,4 en hiperglucemia marcada`
    : 'Glucosa ≤ 100 mg/dL: no precisa corrección';
  return res(v, 'mEq/L', texto, 'info');
}

export function brechaOsmolar({ na, glucosa, bun, osmMedida }) {
  const s = num(na);
  const g = num(glucosa);
  const u = num(bun);
  const o = num(osmMedida);
  if ([s, g, u, o].some((x) => x === null)) return null;
  if (s <= 0 || g < 0 || u < 0 || o <= 0) return null;
  const calculada = r1(2 * s + g / 18 + u / 2.8);
  const v = r1(o - calculada);
  const texto = `Osm calculada ${calculada} mOsm/kg; brecha ${v} mOsm/kg`;
  if (v < 10) return res(v, 'mOsm/kg', `${texto} (normal < 10)`, 'ok');
  if (v <= 20) return res(v, 'mOsm/kg', `${texto}: elevada, valorar tóxicos o cetoacidosis`, 'leve');
  return res(v, 'mOsm/kg', `${texto}: muy elevada (> 20)`, 'moderado');
}

export function brechaAnionUrinaria({ naU, kU, clU }) {
  const s = num(naU);
  const k = num(kU);
  const c = num(clU);
  if ([s, k, c].some((x) => x === null)) return null;
  const v = r1(s + k - c);
  const texto = `UAG = (Na⁺ + K⁺) − Cl⁻ = ${v} mEq/L`;
  if (v <= 0) return res(v, 'mEq/L', `${texto}: negativa; excreción de NH₄⁺ conservada (p. ej. diarrea)`, 'ok');
  return res(v, 'mEq/L', `${texto}: positiva; sugiere acidosis tubular renal u otra alteración de la excreción ácida`, 'moderado');
}

// ------------------------------------------------------------------ Pediatría

export function pesoApls({ anios, meses }) {
  const a = num(anios);
  const m = num(meses);
  if (a === null) return null;
  if (a < 1) {
    if (m === null) return null;
    const v = r1((m + 9) / 2);
    return res(v, 'kg', 'Fórmula APLS para menores de 1 año', 'info');
  }
  if (a <= 5) return res(r1(2 * a + 8), 'kg', 'Fórmula APLS 1–5 años', 'info');
  if (a <= 12) return res(r1((7 * a - 5) / 2), 'kg', 'Fórmula APLS 6–12 años', 'info');
  return res(null, 'kg', 'Mayor de 12 años: usar peso ideal por talla', 'info');
}

export function pesoIdealAdulto({ sexo, talla }) {
  const t = num(talla);
  if (t === null || t <= 0) return null;
  const base = sexo === 'F' ? 45.5 : 50;
  const v = r1(base + 0.91 * (t - 152.4));
  if (v === null) return null;
  return res(v, 'kg', 'Peso ideal (fórmula de Devine)', 'info');
}

export function superficieCorporal({ peso, talla }) {
  const p = num(peso);
  const t = num(talla);
  if (p === null || t === null || p <= 0 || t <= 0) return null;
  const v = r2(Math.sqrt((p * t) / 3600));
  if (v === null) return null;
  return res(v, 'm²', 'Superficie corporal (Mosteller)', 'info');
}

export function volumenCorriente({ peso, factor = 6 }) {
  const p = num(peso);
  const f = num(factor);
  if (p === null || f === null || p <= 0) return null;
  return res(Math.round(p * f), 'ml', `Vt protector a ${f} ml/kg de peso ideal`, 'info');
}

export function diametroTet({ edad, conBalon }) {
  const e = num(edad);
  if (e === null || e < 0) return null;
  const v = r1(e / 4 + (conBalon ? 3.5 : 4));
  if (v === null) return null;
  return res(v, 'mm', conBalon ? 'TET con balón: (edad/4) + 3,5' : 'TET sin balón: (edad/4) + 4', 'info');
}

export function profundidadTet({ diametro }) {
  const d = num(diametro);
  if (d === null || d <= 0) return null;
  const v = r1(3 * d);
  if (v === null) return null;
  return res(v, 'cm', 'Profundidad oral estimada (3 × diámetro del TET)', 'info');
}

// -------------------------------------------------------------------- Escalas

const suma = (obj) => {
  const vals = Object.values(obj).map(num);
  if (vals.some((x) => x === null)) return null;
  return vals.reduce((a, b) => a + b, 0);
};

export function pram({ retraccionSupra, escalenos, entradaAire, sibilancias, spo2 }) {
  const total = suma({ retraccionSupra, escalenos, entradaAire, sibilancias, spo2 });
  if (total === null) return null;
  if (total <= 3) return res(total, '/12', 'PRAM leve (0–3)', 'leve');
  if (total <= 7) return res(total, '/12', 'PRAM moderado (4–7)', 'moderado');
  return res(total, '/12', 'PRAM grave (8–12)', 'severo');
}

export function talModificada({ fr, sibilancias, retracciones, spo2 }) {
  const total = suma({ fr, sibilancias, retracciones, spo2 });
  if (total === null) return null;
  if (total <= 4) return res(total, '/12', 'Bronquiolitis leve (0–4)', 'leve');
  if (total <= 8) return res(total, '/12', 'Bronquiolitis moderada (5–8)', 'moderado');
  return res(total, '/12', 'Bronquiolitis grave (9–12)', 'severo');
}

export function westley({ conciencia, cianosis, estridor, entradaAire, retracciones }) {
  const total = suma({ conciencia, cianosis, estridor, entradaAire, retracciones });
  if (total === null) return null;
  if (total <= 2) return res(total, '/17', 'Crup leve (≤ 2)', 'leve');
  if (total <= 5) return res(total, '/17', 'Crup moderado (3–5)', 'moderado');
  if (total <= 11) return res(total, '/17', 'Crup grave (6–11)', 'severo');
  return res(total, '/17', 'Fallo inminente (≥ 12): asegurar la vía aérea', 'severo');
}

export function silvermanAndersen({ tirajeSupra, tirajeIntercostal, retraccionXifoidea, aleteoNasal, quejido }) {
  const total = suma({ tirajeSupra, tirajeIntercostal, retraccionXifoidea, aleteoNasal, quejido });
  if (total === null) return null;
  if (total <= 3) return res(total, '/10', 'Distrés leve (0–3)', 'leve');
  if (total <= 6) return res(total, '/10', 'Distrés moderado (4–6)', 'moderado');
  return res(total, '/10', 'Distrés grave (7–10)', 'severo');
}

// -------------------------------------------------------- Nuevas fórmulas 1.16

// Glasgow Coma Scale pediátrica (Reilly 1988; Holmes 2005).
export function gcsPediatrica({ ocular, verbal, motora }) {
  const o = num(ocular);
  const v = num(verbal);
  const m = num(motora);
  if (o === null || v === null || m === null) return null;
  if (o < 1 || o > 4 || v < 1 || v > 5 || m < 1 || m > 6) return null;
  const total = o + v + m;
  if (total <= 8) return res(total, '/15', 'GCS pediátrica grave (≤ 8): valorar vía aérea', 'severo');
  if (total <= 12) return res(total, '/15', 'GCS pediátrica moderada (9–12)', 'moderado');
  return res(total, '/15', 'GCS pediátrica leve (13–15)', 'leve');
}

// PELOD-2 (Leteurtre 2013): suma de puntos por órgano; logit = −6,61 + 0,47 × score.
export function pelod2({ gcs, pupilas, lactato, pam, creatinina, pf, paco2, ventilacion, leucocitos, plaquetas }) {
  const total = suma({ gcs, pupilas, lactato, pam, creatinina, pf, paco2, ventilacion, leucocitos, plaquetas });
  if (total === null || total < 0 || total > 33) return null;
  const logit = -6.61 + 0.47 * total;
  const prob = (Math.exp(logit) / (1 + Math.exp(logit))) * 100;
  const detalle = `logit = −6,61 + 0,47 × ${total} → mortalidad estimada ${r1(prob)} %`;
  if (prob < 5) return res(total, '/33', `Disfunción multiorgánica baja. ${detalle}`, 'ok');
  if (prob < 30) return res(total, '/33', `Disfunción multiorgánica intermedia. ${detalle}`, 'moderado');
  return res(total, '/33', `Disfunción multiorgánica alta. ${detalle}`, 'severo');
}

// Phoenix Sepsis Score (Sanchez-Pinto 2024; DeWitt 2024). Total 0–13.
export function phoenix({ respiratorio, vasoactivos, lactato, pam, coagulacion, neurologico }) {
  const base = suma({ respiratorio, vasoactivos, lactato, pam, coagulacion, neurologico });
  if (base === null) return null;
  const cardio = num(vasoactivos) + num(lactato) + num(pam);
  const total = base;
  if (total < 0 || total > 13 || cardio < 0 || cardio > 6) return null;
  const sepsis = total >= 2;
  const shock = sepsis && cardio > 0;
  const texto = `Sepsis pediátrica: ${sepsis ? 'sí (≥ 2 puntos)' : 'no (0–1)'} · shock séptico: ${shock ? 'sí' : 'no'} · respiratorio ${num(respiratorio)}, cardiovascular ${cardio}, coagulación ${num(coagulacion)}, neurológico ${num(neurologico)}`;
  if (shock) return res(total, '/13', texto, 'severo');
  if (sepsis) return res(total, '/13', texto, 'moderado');
  return res(total, '/13', texto, 'ok');
}

// pSOFA (Matics 2017). Seis sistemas, 0–4 cada uno; total 0–24.
export function psofa({ respiratorio, coagulacion, higado, cardiovascular, snc, renal }) {
  const total = suma({ respiratorio, coagulacion, higado, cardiovascular, snc, renal });
  if (total === null || total < 0 || total > 24) return null;
  if (total < 8) return res(total, '/24', 'pSOFA bajo (< 8): menor disfunción multiorgánica', 'ok');
  if (total < 12) return res(total, '/24', 'pSOFA intermedio (8–11)', 'moderado');
  return res(total, '/24', 'pSOFA alto (≥ 12): disfunción multiorgánica grave', 'severo');
}

// Shock Index, Pediatric Age-Adjusted (Acker 2017; revisión 2025).
export function sipa({ fc, pas, edad }) {
  const f = num(fc);
  const p = num(pas);
  const e = num(edad);
  if (f === null || p === null || e === null || p <= 0 || f <= 0) return null;
  const v = r2(f / p);
  if (e >= 4 && e <= 6) {
    if (v > 1.22) return res(v, '', `SIPA elevado para 4–6 años (> 1,22): riesgo de shock`, 'severo');
    return res(v, '', `SIPA dentro de rango para 4–6 años (≤ 1,22)`, 'ok');
  }
  if (e >= 7 && e <= 12) {
    if (v > 1.0) return res(v, '', `SIPA elevado para 7–12 años (> 1,00): riesgo de shock`, 'severo');
    return res(v, '', `SIPA dentro de rango para 7–12 años (≤ 1,00)`, 'ok');
  }
  if (e >= 13 && e <= 16) {
    if (v > 0.9) return res(v, '', `SIPA elevado para 13–16 años (> 0,90): riesgo de shock`, 'severo');
    return res(v, '', `SIPA dentro de rango para 13–16 años (≤ 0,90)`, 'ok');
  }
  return res(v, '', 'Edad fuera de 4–16 años: sin umbral validado de SIPA', 'sin-validar');
}

// QTc: Bazett (valor principal) y Fridericia (secundario en texto).
export function qtc({ qt, fc }) {
  let q = num(qt);
  const f = num(fc);
  if (q === null || f === null || q <= 0 || f <= 0) return null;
  if (q <= 1) q *= 1000; // QT en segundos → ms
  const rr = 60 / f;
  const bazett = r1(q / Math.sqrt(rr));
  const fridericia = r1(q / Math.cbrt(rr));
  const detalle = `Bazett ${bazett} ms · Fridericia ${fridericia} ms · FC ${f} lpm (RR ${r2(rr)} s)`;
  if (bazett < 440) return res(bazett, 'ms', `QTc normal (< 440). ${detalle}`, 'ok');
  if (bazett < 460) return res(bazett, 'ms', `QTc límite (440–459). ${detalle}`, 'leve');
  if (bazett < 500) return res(bazett, 'ms', `QTc prolongado (460–499). ${detalle}`, 'moderado');
  return res(bazett, 'ms', `QTc muy prolongado (≥ 500): riesgo de torsadés. ${detalle}`, 'severo');
}

// Vasoactive-Inotropic Score (Gaies 2010).
export function vis({ dopamina, dobutamina, epinefrina, norepinefrina, milrinona, vasopresina }) {
  const vals = [dopamina, dobutamina, epinefrina, norepinefrina, milrinona, vasopresina].map(num);
  if (vals.every((x) => x === null)) return null;
  const [d, db, e, n, m, v] = vals.map((x) => x ?? 0);
  const total = r2(d + db + 100 * e + 100 * n + 10 * m + 10000 * v);
  if (total < 10) return res(total, '', 'VIS bajo (< 10): soporte vasoactivo escaso', 'ok');
  if (total <= 20) return res(total, '', 'VIS moderado (10–20)', 'moderado');
  return res(total, '', 'VIS alto (> 20): mayor morbimortalidad', 'severo');
}

// Schwartz bedside (2009): TFGe = 0,413 × talla (cm) / creatinina (mg/dL).
export function schwartz({ talla, creatinina }) {
  const t = num(talla);
  const c = num(creatinina);
  if (t === null || c === null || t <= 0 || c <= 0) return null;
  const v = r1(div(0.413 * t, c));
  if (v === null) return null;
  if (v >= 90) return res(v, 'mL/min/1,73 m²', 'TFG normal (≥ 90)', 'ok');
  if (v >= 60) return res(v, 'mL/min/1,73 m²', 'TFG levemente disminuida (60–89)', 'leve');
  if (v >= 30) return res(v, 'mL/min/1,73 m²', 'TFG moderadamente disminuida (30–59)', 'moderado');
  if (v >= 15) return res(v, 'mL/min/1,73 m²', 'TFG gravemente disminuida (15–29)', 'severo');
  return res(v, 'mL/min/1,73 m²', 'Fallo renal (TFG < 15)', 'severo');
}

// Diuresis en ml/kg/h.
export function diuresis({ volumen, peso, horas }) {
  const v = num(volumen);
  const p = num(peso);
  const h = num(horas);
  if (v === null || p === null || h === null || v < 0 || p <= 0 || h <= 0) return null;
  const tasa = r2(div(v, p * h));
  if (tasa === null) return null;
  if (tasa === 0) return res(tasa, 'mL/kg/h', 'Anuria (0 mL/kg/h)', 'severo');
  if (tasa < 0.5) return res(tasa, 'mL/kg/h', 'Oliguria grave / criterio KDIGO (< 0,5 mL/kg/h)', 'severo');
  if (tasa < 1) return res(tasa, 'mL/kg/h', 'Oliguria (0,5–1 mL/kg/h)', 'moderado');
  return res(tasa, 'mL/kg/h', 'Diuresis conservada (≥ 1 mL/kg/h)', 'ok');
}

// GIR = % dextrosa × mL/kg/h / 6 = % dextrosa × mL/kg/día / 144.
export function gir({ dextrosa, volumen }) {
  const d = num(dextrosa);
  const v = num(volumen);
  if (d === null || v === null || d < 0 || v < 0) return null;
  const total = r1((d * v) / 6);
  if (total < 4) return res(total, 'mg/kg/min', 'Aporte bajo (< 4 mg/kg/min)', 'moderado');
  if (total <= 8) return res(total, 'mg/kg/min', 'Aporte habitual (4–8 mg/kg/min)', 'ok');
  if (total <= 12) return res(total, 'mg/kg/min', 'Aporte alto (> 8 mg/kg/min)', 'moderado');
  return res(total, 'mg/kg/min', 'Aporte muy alto (> 12 mg/kg/min): riesgo de hiperglucemia', 'severo');
}

// Regla 4-2-1 (Holliday y Segar 1957; AAP 2018).
export function mantenimiento421({ peso }) {
  const p = num(peso);
  if (p === null || p <= 0) return null;
  let mlh;
  if (p <= 10) mlh = 4 * p;
  else if (p <= 20) mlh = 40 + 2 * (p - 10);
  else mlh = 60 + 1 * (p - 20);
  const v = r1(mlh);
  if (v === null) return null;
  return res(v, 'mL/h', `≈ ${r1(mlh * 24)} mL/día (100/50/20 mL/kg/día)`, 'info');
}

// Déficit de agua libre = TBW × peso × (Na/140 − 1). TBW: 0,6 niño, 0,7 lactante, 0,5 adulto.
export function deficitAguaLibre({ peso, na, factor }) {
  const p = num(peso);
  const s = num(na);
  const f = num(factor) ?? 0.6;
  if (p === null || s === null || p <= 0 || s <= 0 || f <= 0) return null;
  const litros = r2(f * p * (s / 140 - 1));
  if (litros === null) return null;
  if (s <= 140) return res(litros, 'L', `Na ${s} mEq/L: no hay déficit de agua libre (TBW ${f})`, 'ok');
  if (s < 150) return res(litros, 'L', `Hipernatremia leve: reponer en ≥ 48 h · Na ${s} · TBW ${f}`, 'moderado');
  if (s < 160) return res(litros, 'L', `Hipernatremia moderada: reponer en ≥ 48 h · Na ${s} · TBW ${f}`, 'moderado');
  return res(litros, 'L', `Hipernatremia grave: descenso ≤ 0,5 mmol/L/h · Na ${s} · TBW ${f}`, 'severo');
}

// Calcio total corregido por albúmina (Payne 1973): Ca + 0,8 × (4 − albúmina g/dL).
export function calcioCorregido({ calcio, albumina }) {
  const c = num(calcio);
  const a = num(albumina);
  if (c === null || a === null || c <= 0 || a <= 0) return null;
  const v = r2(c + 0.8 * (4 - a));
  if (v === null) return null;
  const mmol = r2(v / 4);
  if (v < 8.5) return res(v, 'mg/dL', `Hipocalcemia corregida (${mmol} mmol/L)`, 'severo');
  if (v <= 10.5) return res(v, 'mg/dL', `Calcio corregido normal (${mmol} mmol/L)`, 'ok');
  return res(v, 'mg/dL', `Hipercalcemia corregida (${mmol} mmol/L)`, 'severo');
}

// Osmolalidad plasmática calculada.
export function osmolalidad({ na, glucosa, bun }) {
  const s = num(na);
  const g = num(glucosa);
  const b = num(bun);
  if (s === null || g === null || b === null || s <= 0 || g < 0 || b < 0) return null;
  const osm = r1(2 * s + g / 18 + b / 2.8);
  const efectiva = r1(2 * s + g / 18);
  if (osm === null) return null;
  const detalle = `Osmolalidad efectiva ${efectiva} mOsm/kg`;
  if (osm < 275) return res(osm, 'mOsm/kg', `Hipoosmolalidad. ${detalle}`, 'moderado');
  if (osm <= 295) return res(osm, 'mOsm/kg', `Osmolalidad normal. ${detalle}`, 'ok');
  return res(osm, 'mOsm/kg', `Hiperosmolalidad. ${detalle}`, 'severo');
}

// FLACC (Merkel 1997): 5 categorías, 0–2 cada una; total 0–10.
export function flacc({ cara, piernas, actividad, llanto, consuelo }) {
  const total = suma({ cara, piernas, actividad, llanto, consuelo });
  if (total === null || total < 0 || total > 10) return null;
  if (total <= 3) return res(total, '/10', 'Dolor leve (0–3)', 'leve');
  if (total <= 6) return res(total, '/10', 'Dolor moderado (4–6)', 'moderado');
  return res(total, '/10', 'Dolor grave (7–10)', 'severo');
}

// CAPD (Silver 2015): 8 ítems, 0–4; los 4 primeros se puntúan en sentido inverso.
export function capd({ contacto, proposito, entorno, comunica, inquieto, inconsolable, hipoactivo, lento }) {
  const vals = [contacto, proposito, entorno, comunica, inquieto, inconsolable, hipoactivo, lento].map(num);
  if (vals.some((x) => x === null || x < 0 || x > 4)) return null;
  const [co, pr, en, cm, inq, inc, hip, len] = vals;
  const total = (4 - co) + (4 - pr) + (4 - en) + (4 - cm) + inq + inc + hip + len;
  if (total >= 9) return res(total, '/32', 'CAPD positivo (≥ 9): probable delirio pediátrico', 'severo');
  return res(total, '/32', 'CAPD negativo (< 9)', 'ok');
}

// WAT-1 (Franck 2008/2012): 11 ítems, total 0–12; corte ≥ 3.
export function wat1({ heces, vomitos, fiebre, sudoracion, agitacion, sobresalto, temblor, descoordinado, tono, sudorObs, recuperacion }) {
  const total = suma({ heces, vomitos, fiebre, sudoracion, agitacion, sobresalto, temblor, descoordinado, tono, sudorObs, recuperacion });
  if (total === null || total < 0 || total > 12) return null;
  if (total >= 5) return res(total, '/12', 'Síndrome de abstinencia significativo (WAT-1 ≥ 5)', 'severo');
  if (total >= 3) return res(total, '/12', 'Posible síndrome de abstinencia (WAT-1 ≥ 3)', 'moderado');
  return res(total, '/12', 'Sin signos de abstinencia (WAT-1 < 3)', 'ok');
}

// Braden Q (Curley 2003): 7 ítems de 1–4; total 7–28; riesgo ≤ 16.
export function bradenQ({ movilidad, actividad, sensorial, humedad, friccion, nutricion, perfusion }) {
  const total = suma({ movilidad, actividad, sensorial, humedad, friccion, nutricion, perfusion });
  if (total === null || total < 7 || total > 28) return null;
  if (total <= 16) return res(total, '/28', 'Riesgo de úlcera por presión (≤ 16): aplicar medidas preventivas', 'severo');
  if (total <= 20) return res(total, '/28', 'Riesgo intermedio (17–20)', 'moderado');
  return res(total, '/28', 'Riesgo bajo (> 20)', 'ok');
}

// ---------------------------------------------------------------- Hemodinamia

// PAM = (S + 2D) / 3, equivalente a D + (S − D) / 3.
export function presionArterialMedia({ sistolica, diastolica }) {
  const s = num(sistolica);
  const d = num(diastolica);
  if (s === null || d === null || s <= 0 || d <= 0 || d > s) return null;
  const v = r1((s + 2 * d) / 3);
  return res(v, 'mmHg', `PAM = (${s} + 2 × ${d}) / 3 · equivale a ${d} + (${s} − ${d}) / 3`, 'info');
}

const OBJETIVOS_PPC = {
  prematuro: { objetivo: 30, pic: 15, etiqueta: 'Neonato pretérmino' },
  termino: { objetivo: 40, pic: 15, etiqueta: 'Neonato a término' },
  lactante: { objetivo: 40, pic: 15, etiqueta: '< 1 año (lactante)' },
  '1-2': { objetivo: 45, pic: 18, etiqueta: '1–2 años' },
  '3-4': { objetivo: 50, pic: 18, etiqueta: '3–4 años' },
  '5-6': { objetivo: 55, pic: 18, etiqueta: '5–6 años' },
  '7-10': { objetivo: 60, pic: 18, etiqueta: '7–10 años' },
  '11-15': { objetivo: 65, pic: 20, etiqueta: '11–15 años' },
  mayor15: { objetivo: 70, pic: 20, etiqueta: '> 15 años / adulto' },
};

// PPC = PAM − PIC. Si no se introduce PIC, se asume el umbral de la edad.
export function presionPerfusionCerebral({ sistolica, diastolica, grupo, pic }) {
  const s = num(sistolica);
  const d = num(diastolica);
  const def = OBJETIVOS_PPC[grupo];
  if (s === null || d === null || s <= 0 || d <= 0 || d > s || !def) return null;
  const pam = (s + 2 * d) / 3;
  const picRaw = num(pic);
  if (pic !== undefined && pic !== null && String(pic).trim() !== '' && (picRaw === null || picRaw < 0)) return null;
  const picUsada = picRaw === null ? def.pic : picRaw;
  const v = r1(pam - picUsada);
  const texto = `PAM ${r1(pam)} − PIC ${picUsada} (${picRaw === null ? 'umbral asumido' : 'medida'}) · ${def.etiqueta} · objetivo PPC ≥ ${def.objetivo} mmHg`;
  if (v >= def.objetivo) return res(v, 'mmHg', texto, 'ok');
  if (v >= def.objetivo - 10) return res(v, 'mmHg', `${texto} · por debajo del objetivo`, 'moderado');
  return res(v, 'mmHg', `${texto} · PPC baja (> 10 mmHg bajo objetivo)`, 'severo');
}

// ---------------------------------------------------------------- Ventilación (ampliación)

// VAFO inicial orientativa por peso.
export function hfovInicial({ peso }) {
  const p = num(peso);
  if (p === null || p <= 0) return null;
  let hz;
  let rango;
  if (p <= 12) { hz = 10; rango = '10 Hz'; }
  else if (p <= 20) { hz = 8; rango = '8 Hz'; }
  else if (p <= 30) { hz = 6.5; rango = '6–7 Hz'; }
  else { hz = 5; rango = '5 Hz'; }
  const bias = p <= 20 ? '20–30 L/min (mínimo 20)' : '30–40 L/min (mínimo 30)';
  const texto = `Frecuencia orientativa ${rango} · % inspiratorio 33 % · bias flow ${bias} · ΔP inicial orientativa 15–20 cmH₂O, ajustar según vibración torácica y PaCO₂`;
  return res(hz, 'Hz', texto, 'info');
}

const DIVISORES_IE = { '1:2': 3, '1:2.5': 3.5, '1:3': 4 };
const RANGOS_TI = {
  neonato: { min: 0.2, max: 0.8, etiqueta: 'neonato' },
  pediatrico: { min: 0.6, max: 1.2, etiqueta: 'pediátrico' },
  adulto: { min: 0.8, max: 1.6, etiqueta: 'adulto' },
};

// CR = 60/FR; Ti = CR/divisor(I:E); Te = CR − Ti.
export function tiemposVentatorios({ fr, relacion, grupo }) {
  const f = num(fr);
  const divisor = DIVISORES_IE[relacion];
  const rango = RANGOS_TI[grupo];
  if (f === null || f <= 0 || !divisor || !rango) return null;
  const cr = 60 / f;
  const ti = cr / divisor;
  const te = cr - ti;
  const dentro = ti >= rango.min && ti <= rango.max;
  const texto = `CR ${r2(cr)} s · Ti ${r2(ti)} s · Te ${r2(te)} s · I:E ${relacion} · Ti orientativo ${rango.etiqueta} ${rango.min}–${rango.max} s${dentro ? '' : ' (fuera del rango orientativo)'}`;
  return res(r2(ti), 's', texto, dentro ? 'ok' : 'moderado');
}

// Paw = (Ti × PIP + Te × PEEP) / (Ti + Te).
export function presionMediaViaAerea({ ti, te, pip, peep }) {
  const t = num(ti);
  const e = num(te);
  const p = num(pip);
  const z = num(peep);
  if ([t, e, p, z].some((x) => x === null) || t <= 0 || e <= 0 || p <= 0 || z < 0 || z > p) return null;
  const v = r1((t * p + e * z) / (t + e));
  return res(v, 'cmH₂O', `Paw = (${t} × ${p} + ${e} × ${z}) / (${t} + ${e})`, 'info');
}

// ---------------------------------------------------------------- Pediatría (ampliación)

const VOLUMEN_SANGUINEO = {
  prematuro: { mlKg: 90, etiqueta: 'Prematuro', rango: '90–105 mL/kg (PDF)' },
  termino: { mlKg: 85, etiqueta: 'Recién nacido a término', rango: '85 mL/kg (PDF); 80–90 en revisión' },
  lactante: { mlKg: 75, etiqueta: '> 1 mes', rango: '75 mL/kg (PDF)' },
  mayor1: { mlKg: 70, etiqueta: '> 1 año', rango: '65–75 mL/kg (PDF); 70 en revisión' },
};

export function volumenSanguineo({ peso, grupo }) {
  const p = num(peso);
  const def = VOLUMEN_SANGUINEO[grupo];
  if (p === null || p <= 0 || !def) return null;
  const v = r1(p * def.mlKg);
  return res(v, 'mL', `${def.etiqueta}: ${def.mlKg} mL/kg · ${def.rango} · volumen estimado ${v} mL`, 'info');
}

// Equipamiento de reanimación estilo Broselow, adaptado de la tabla del PDF.
export const EQUIPO_REANIMACION = [
  { id: 'gris', color: 'Gris', colorHex: '#8b929a', pesoMin: 3, pesoMax: 5, peso: '3–5 kg', grupo: 'Lactante pequeño', mascarilla: 'Redonda (recién nacido)', bolsa: 'Neonatal', nrh: 'Pediátrica', aspiracion: '6', manguito: 'Neonatal #5 / Lactante', iv: '22–24', ioGauge: '18', sng: '5', sondaUrinaria: '5', tuboToracico: '10–12', cvc: '3–4' },
  { id: 'rosa', color: 'Rosa', colorHex: '#e8789d', pesoMin: 6, pesoMax: 7, peso: '6–7 kg', grupo: 'Lactante', mascarilla: 'Redonda / Triángulo (lactantes)', bolsa: 'Lactante / niño', nrh: 'Pediátrica', aspiracion: '6–8', manguito: 'Lactante / niño', iv: '22–24', ioGauge: '18–15', sng: '5–8', sondaUrinaria: '8', tuboToracico: '10–12', cvc: '4' },
  { id: 'rojo', color: 'Rojo', colorHex: '#d64545', pesoMin: 8, pesoMax: 9, peso: '8–9 kg', grupo: 'Lactante', mascarilla: 'Redonda / Triángulo (lactantes)', bolsa: 'Lactante / niño', nrh: 'Pediátrica', aspiracion: '8–10', manguito: 'Lactante / niño', iv: '20–24', ioGauge: '18–15', sng: '5–8', sondaUrinaria: '8', tuboToracico: '10–12', cvc: '4–5' },
  { id: 'morado', color: 'Morado', colorHex: '#8e5bb5', pesoMin: 10, pesoMax: 11, peso: '10–11 kg', grupo: 'Entre 1 y 3 años', mascarilla: 'Triángulo (niños)', bolsa: 'Niño', nrh: 'Pediátrica', aspiracion: '10', manguito: 'Niño', iv: '18–22', ioGauge: '15', sng: '8–10', sondaUrinaria: '8–10', tuboToracico: '16–20', cvc: '4–5' },
  { id: 'amarillo', color: 'Amarillo', colorHex: '#e0b400', pesoMin: 12, pesoMax: 14, peso: '12–14 kg', grupo: 'Niño pequeño', mascarilla: 'Triangular (niños)', bolsa: 'Niño', nrh: 'Pediátrica', aspiracion: '10', manguito: 'Niño', iv: '18–22', ioGauge: '15', sng: '10', sondaUrinaria: '10', tuboToracico: '20–24', cvc: '4–5' },
  { id: 'blanco', color: 'Blanco', colorHex: '#f2f2f2', pesoMin: 15, pesoMax: 18, peso: '15–18 kg', grupo: 'Niño', mascarilla: 'Triangular (niños)', bolsa: 'Niño', nrh: 'Pediátrica', aspiracion: '10', manguito: 'Niño', iv: '18–20', ioGauge: '15', sng: '10', sondaUrinaria: '10–12', tuboToracico: '20–24', cvc: '4–5' },
  { id: 'azul', color: 'Azul', colorHex: '#2b7bd6', pesoMin: 19, pesoMax: 23, peso: '19–23 kg', grupo: 'Niño', mascarilla: 'Triangular (niños)', bolsa: 'Niño', nrh: 'Pediátrica', aspiracion: '10', manguito: 'Niño', iv: '18–20', ioGauge: '15', sng: '12–14', sondaUrinaria: '10–12', tuboToracico: '24–32', cvc: '5' },
  { id: 'naranja', color: 'Naranja', colorHex: '#e67e22', pesoMin: 24, pesoMax: 29, peso: '24–29 kg', grupo: 'Niño grande', mascarilla: 'Triangular (niños)', bolsa: 'Niño', nrh: 'Pediátrica', aspiracion: '10–12', manguito: 'Niño', iv: '16–20', ioGauge: '15', sng: '14–18', sondaUrinaria: '12', tuboToracico: '28–32', cvc: '5' },
  { id: 'verde', color: 'Verde', colorHex: '#3d9b5f', pesoMin: 30, pesoMax: 36, peso: '30–36 kg', grupo: 'Pubertad / adolescencia', mascarilla: 'Triangular (adulto pequeño)', bolsa: 'Adulto', nrh: 'Pediátrica / Adulto', aspiracion: '12–14', manguito: 'Adolescente / adulto pequeño', iv: '16–20', ioGauge: '15', sng: '16–18', sondaUrinaria: '12', tuboToracico: '32–38', cvc: '5–7' },
];

export const EQUIPO_COMUN = {
  tet: '(Edad en años / 4) + 3,5 · Tener disponibles TET 0,5 por arriba y por abajo · Presión de globo < 20 cmH₂O',
  profundidad: '3 kg: 9–9,5 cm · 4 kg: 9,5–10 cm · 5 kg: 10–10,5 cm · > 5 kg: TET × 3 o (edad en años / 2) + 12 cm · ecografía pleural/diafragmática',
  agujasIo: 'Roja 15 mm: 3–39 kg, tejido fino · Azul 25 mm: 3–39 kg o más, tejido semi-grueso · Amarilla 45 mm: ≥ 40 kg o tejido profundo/obesidad',
  grosorCateter: '≤ 1/3 del diámetro de la vena seleccionada (valorar con ecografía)',
};

export const EQUIPO_ADICIONAL = [
  {
    titulo: 'Hoja de laringoscopio',
    columnas: ['Edad', 'Miller recta', 'Macintosh curva', 'Phillips', 'Wis-Hippel'],
    filas: [
      ['Neonato < 1 kg', '00', '', '', ''],
      ['Neonato prematuro', '0', '', '', ''],
      ['Neonato de término', '0–1', '', '', ''],
      ['1–12 meses', '1', '1', '1', '1'],
      ['1–2 años', '1', '2', '1', '1,5'],
      ['2–6 años', '2', '2', '1', ''],
      ['6–12 años', '2', '3', '2', ''],
    ],
  },
  {
    titulo: 'Hoja de videolaringoscopio (GlideScope)',
    columnas: ['Tamaño GVL', 'Edad', 'Peso (kg)'],
    filas: [
      ['0', 'Pretérmino', '< 1,5'],
      ['1', 'Término', '1,5–3,6'],
      ['2', 'Lactante', '1,8–11'],
      ['2,5', 'Niño', '11–28'],
      ['3', 'Adulto', '11 en adelante'],
    ],
  },
  {
    titulo: 'Mascarillas laríngeas',
    columnas: ['Dispositivo y tamaño', 'Peso (kg)', 'TET máximo aceptado'],
    filas: [
      ['Air-Q 1', '< 7', '5'],
      ['Air-Q 1,5', '7–15', '6'],
      ['Air-Q 2', '15–30', '6'],
      ['Air-Q 2,5', '20–50', '6,5'],
      ['Air-Q 3,5', '50–70', '7,5'],
      ['Air-Q 4,5', '70–100', '8,5'],
      ['Ambu AuraOnce 1', '< 5', '3,5 sin globo'],
      ['Ambu AuraOnce 1,5', '5–10', '4,5 sin globo'],
      ['Ambu AuraOnce 2', '10–20', '4,5 con globo'],
      ['Ambu AuraOnce 2,5', '20–30', '5,0 con globo'],
      ['Ambu AuraOnce 3', '30–50', '6,0 con globo'],
      ['Ambu AuraOnce 4', '50–70', '6,0 con globo'],
      ['Ambu AuraOnce 5', '70–100', '7,0 con globo'],
      ['Ambu AuraOnce 6', '100', '7,0 con globo'],
      ['LMA Classic 1', '< 5', '3,5 sin globo'],
      ['LMA Classic 1,5', '5–10', '4,0 sin globo'],
      ['LMA Classic 2', '10–20', '4,5 sin globo'],
      ['LMA Classic 2,5', '20–30', '5,0 sin globo'],
      ['LMA Classic 3', '30–50', '6,0 con globo'],
      ['LMA Classic 4', '50–70', '6,0 con globo'],
      ['LMA Classic 5', '70–100', '7,0 con globo'],
      ['LMA ProSeal 1', '< 5', '4,5 sin globo'],
      ['LMA ProSeal 1,5', '5–10', '4,5 sin globo'],
      ['LMA ProSeal 2', '10–20', '4,5 sin globo'],
      ['LMA ProSeal 2,5', '20–30', '4,5 sin globo'],
      ['LMA ProSeal 3', '30–50', '5,0 sin globo'],
      ['LMA ProSeal 4', '50–70', '5,0 sin globo'],
      ['LMA ProSeal 5', '70–100', '6,0 sin globo'],
    ],
  },
  {
    titulo: 'Estilete de intubación',
    columnas: ['Tamaño', 'Longitud', 'Para TET'],
    filas: [
      ['Corto', '34 cm', '2,5–3,5'],
      ['Mediano', '38 cm', '4,0–4,5'],
      ['Largo', '45 cm', '5,0–6,5'],
      ['Largo', '45 cm', '7,0–11,0'],
    ],
  },
  {
    titulo: 'Presión recomendada para aspiración de secreciones',
    columnas: ['Edad', 'Presión de succión (mm Hg)'],
    filas: [
      ['Recién nacidos', '60–80'],
      ['Lactantes', '80–120'],
      ['Preescolares y escolares', '80–120'],
      ['Adolescentes', '100–120 (hasta 150)'],
    ],
  },
  {
    titulo: 'Parches de estimulación cardíaca pediátricos',
    columnas: ['Peso (kg)', 'Tamaño (posición)'],
    filas: [
      ['< 10–15', 'Parche electrodo pediátrico (posición anteroposterior)'],
      ['> 10–15', 'Parche electrodo adulto (posición anterolateral, electrodo positivo en ápex)'],
    ],
  },
  {
    titulo: 'Tubo laríngeo',
    columnas: ['Tamaño', 'Paciente', 'Peso / talla'],
    filas: [
      ['0', 'Recién nacido', '< 5 kg'],
      ['1', 'Baby', '5–12 kg'],
      ['2', 'Niño', '12–25 kg'],
      ['2,5', 'Adulto', '125–150 cm'],
      ['3', 'Adulto', '< 155 cm'],
      ['4', 'Adulto', '155–180 cm'],
      ['5', 'Adulto', '> 180 cm'],
    ],
  },
  {
    titulo: 'Catéteres venosos periféricos',
    columnas: ['Gauge', 'Longitud (pulgadas)', 'Cristaloides gravedad (mL/min)', 'Cristaloides presión (mL/min)', 'Sangre presión (mL/min)'],
    filas: [
      ['24', '0,75', '14–15', '42–47', '20–30'],
      ['22', '1', '24–26', '65–77', '44–50'],
      ['20', '1,25–2', '38–42', '103–126', '69–81'],
      ['18', '1,25–2', '55–62', '164–214', '150–164'],
      ['16', '2', '75–81', '248–280', '216–286'],
      ['14', '2', '92–93', '301–319', '334–410'],
    ],
  },
  {
    titulo: 'Catéteres para hemodiálisis pediátrica',
    columnas: ['Peso (kg)', 'Diámetro (Fr)', 'Longitud (cm)'],
    filas: [
      ['3–12', '6,5–8', '10–18'],
      ['10–25', '10–12,5', '12–19'],
      ['15–30', '10', '12,5'],
      ['> 25', '14', '24'],
      ['> 30', '12–13,5', '23–26'],
      ['> 40', '12', '40'],
    ],
  },
  {
    titulo: 'Permacath (IRC crónica)',
    columnas: ['Peso (kg)', 'Longitud (cm)'],
    filas: [
      ['8–20', '28'],
      ['20–50', '36'],
      ['50 o más', '40'],
    ],
  },
  {
    titulo: 'Diálisis peritoneal',
    columnas: ['Catéter / grupo', 'Tamaño Fr (longitud)'],
    filas: [
      ['Tenckhoff neonatal', '15 (18 cm) recto'],
      ['Tenckhoff pediátrico', '15 (31 cm) recto'],
      ['Tenckhoff adulto', '15 (41 cm) recto'],
      ['Cola de cochino pediátrico', '42 cm'],
      ['Cola de cochino adulto', '62 cm'],
    ],
  },
];

export function grupoEquipoReanimacion(peso) {
  const p = num(peso);
  if (p === null || p <= 0) return null;
  let g = EQUIPO_REANIMACION.find((x) => p <= x.pesoMax);
  let fuera = false;
  if (!g) { g = EQUIPO_REANIMACION[EQUIPO_REANIMACION.length - 1]; fuera = true; }
  else if (p < g.pesoMin) { g = EQUIPO_REANIMACION[0]; fuera = true; }
  return { grupo: g, fuera };
}

export function equipoReanimacion({ peso }) {
  const r = grupoEquipoReanimacion(peso);
  if (!r) return null;
  const { grupo, fuera } = r;
  const p = num(peso);
  const texto = `${grupo.color} (${grupo.peso}) · ${grupo.grupo}${fuera ? ' · peso fuera de los grupos de la tabla: se muestra el más cercano' : ''}`;
  return res(p, 'kg', texto, fuera ? 'alerta' : 'info');
}

// ---------------------------------------------------------------- Renal y electrolitos

export function fena({ naU, naS, crU, crS }) {
  const nu = num(naU);
  const ns = num(naS);
  const cu = num(crU);
  const cs = num(crS);
  if ([nu, ns, cu, cs].some((x) => x === null) || nu < 0 || ns <= 0 || cu <= 0 || cs <= 0) return null;
  const v = r2((nu * cs) / (ns * cu) * 100);
  if (v < 1) return res(v, '%', 'FeNa < 1 %: sugiere avidez renal de sodio (prerrenal, hipovolemia o baja ingesta); los diuréticos y las nefropatías pierde-sal reducen su valor', 'info');
  return res(v, '%', 'FeNa ≥ 1 %: sugiere pérdida renal de sodio o lesión tubular; falso positivo con diuréticos; en neonatos los valores basales son más altos', 'info');
}

export function fek({ kU, kS, crU, crS }) {
  const ku = num(kU);
  const ks = num(kS);
  const cu = num(crU);
  const cs = num(crS);
  if ([ku, ks, cu, cs].some((x) => x === null) || ku < 0 || ks <= 0 || cu <= 0 || cs <= 0) return null;
  const v = r2((ku * cs) / (ks * cu) * 100);
  if (v < 4) return res(v, '%', 'FEK < 4 %: excreción renal baja (sugiere reabsorción conservada; en hipopotasemia orienta a causa extrarrenal)', 'moderado');
  if (v <= 16) return res(v, '%', 'FEK 4–16 %: rango descrito en sujetos sanos (adultos)', 'ok');
  return res(v, '%', 'FEK > 16 %: excreción renal elevada; en hipopotasemia, valores > 16 % apoyan pérdida renal de potasio', 'moderado');
}

export function excrecionFraccionalFosforo({ pU, pS, crU, crS }) {
  const pu = num(pU);
  const ps = num(pS);
  const cu = num(crU);
  const cs = num(crS);
  if ([pu, ps, cu, cs].some((x) => x === null) || pu < 0 || ps <= 0 || cu <= 0 || cs <= 0) return null;
  const v = r2((pu * cs) / (ps * cu) * 100);
  return res(v, '%', 'EFP orientativa: no existe un punto de corte pediátrico único; interpretar con fosfato sérico, PTH, vitamina D y función tubular', 'info');
}

export function indiceProteinuriaCreatinuria({ proteinuria, creatinina }) {
  const p = num(proteinuria);
  const c = num(creatinina);
  if (p === null || c === null || p < 0 || c <= 0) return null;
  const v = r2(p / c);
  if (v <= 0.2) return res(v, 'mg/mg', '≤ 0,2 mg/mg: normal en muestra aislada (primera orina de la mañana)', 'ok');
  if (v < 2) return res(v, 'mg/mg', '0,2–2 mg/mg: proteinuria clínica no nefrótica; confirmar con muestra de primera mañana y valorar edad', 'moderado');
  return res(v, 'mg/mg', '≥ 2 mg/mg: rango nefrótico (equivalente a > 40 mg/m²/h)', 'severo');
}

export function proteinuriaSuperficie({ proteinas, superficie, horas }) {
  const p = num(proteinas);
  const s = num(superficie);
  const h = num(horas);
  if ([p, s, h].some((x) => x === null) || p < 0 || s <= 0 || h <= 0) return null;
  const v = r2(p / (s * h));
  if (v < 4) return res(v, 'mg/m²/h', '< 4 mg/m²/h: normal', 'ok');
  if (v < 40) return res(v, 'mg/m²/h', '4–< 40 mg/m²/h: proteinuria significativa, no nefrótica', 'moderado');
  return res(v, 'mg/m²/h', '≥ 40 mg/m²/h: rango nefrótico', 'severo');
}

export function capacidadVesical({ edad, unidad }) {
  const e = num(edad);
  if (e === null || e <= 0 || !['anios', 'meses'].includes(unidad)) return null;
  const anios = unidad === 'meses' ? e / 12 : e;
  const meses = unidad === 'meses' ? e : e * 12;
  if (anios >= 1) {
    const v = r1((anios + 2) * 30);
    return res(v, 'mL', `Koff: (${r1(anios)} años + 2) × 30 = ${v} mL de capacidad vesical esperada`, 'info');
  }
  const v = r1(2.5 * meses + 38);
  return res(v, 'mL', `Holmdahl (< 1 año): 2,5 × ${r1(meses)} meses + 38 = ${v} mL de capacidad vesical esperada`, 'info');
}

// ---------------------------------------------------------------- Quemaduras

export function parklandPediatrico({ peso, scq, edad }) {
  const p = num(peso);
  const s = num(scq);
  const e = num(edad);
  if ([p, s, e].some((x) => x === null) || p <= 0 || s <= 0 || s > 100 || e < 0) return null;
  const scqUsada = Math.min(s, 50);
  const mantenimiento = p <= 10 ? 100 * p : p <= 20 ? 1000 + 50 * (p - 10) : 1500 + 20 * (p - 20);
  const indicada = e < 2 ? s > 15 : s > 20;
  if (!indicada) {
    const texto = `No cumple criterio de restitución (${e < 2 ? '< 2 años con > 15 %' : '≥ 2 años con > 20 %'} SCQ): solo Holliday-Segar ${r1(mantenimiento)} mL/día`;
    return res(r1(mantenimiento), 'mL/día', texto, 'info');
  }
  const day1 = 3 * p * scqUsada;
  const day2 = 2.25 * p * scqUsada;
  const mitad = day1 / 2;
  const diuresis = p < 30 ? '1–1,5 mL/kg/h' : '0,5–1 mL/kg/h';
  const aviso = s > 50 ? ' · SCQ limitada al 50 %' : '';
  const texto = `Día 1: 3 mL/kg/% × ${p} kg × ${r1(scqUsada)} % = ${r1(day1)} mL Hartmann (½ = ${r1(mitad)} mL en 8 h y ½ = ${r1(mitad)} mL en 16 h, desde la hora del accidente) · Día 2: ${r1(day2)} mL · Mantenimiento Holliday-Segar ${r1(mantenimiento)} mL/día · Diuresis objetivo ${diuresis} · No KCl en las primeras 24 h${aviso}`;
  return res(r1(day1), 'mL', texto, 'info');
}

export const LUND_EDADES = [
  { id: '0-1', label: '0–1 año' },
  { id: '1-4', label: '1–4 años' },
  { id: '5-9', label: '5–9 años' },
  { id: '10-15', label: '10–15 años' },
  { id: 'adulto', label: 'Adulto' },
];

export const LUND_REGIONES = [
  { id: 'cabeza', nombre: 'Cabeza', valores: [19, 17, 13, 10, 7] },
  { id: 'cuello', nombre: 'Cuello', valores: [2, 2, 2, 2, 2] },
  { id: 'troncoAnterior', nombre: 'Tronco anterior', valores: [13, 13, 13, 13, 13] },
  { id: 'troncoPosterior', nombre: 'Tronco posterior', valores: [13, 13, 13, 13, 13] },
  { id: 'gluteoDerecho', nombre: 'Glúteo derecho', valores: [2.5, 2.5, 2.5, 2.5, 2.5] },
  { id: 'gluteoIzquierdo', nombre: 'Glúteo izquierdo', valores: [2.5, 2.5, 2.5, 2.5, 2.5] },
  { id: 'genitales', nombre: 'Genitales', valores: [1, 1, 1, 1, 1] },
  { id: 'brazoDerecho', nombre: 'Brazo derecho', valores: [4, 4, 4, 4, 4] },
  { id: 'brazoIzquierdo', nombre: 'Brazo izquierdo', valores: [4, 4, 4, 4, 4] },
  { id: 'antebrazoDerecho', nombre: 'Antebrazo derecho', valores: [3, 3, 3, 3, 3] },
  { id: 'antebrazoIzquierdo', nombre: 'Antebrazo izquierdo', valores: [3, 3, 3, 3, 3] },
  { id: 'manoDerecha', nombre: 'Mano derecha', valores: [2.5, 2.5, 2.5, 2.5, 2.5] },
  { id: 'manoIzquierda', nombre: 'Mano izquierda', valores: [2.5, 2.5, 2.5, 2.5, 2.5] },
  { id: 'musloDerecho', nombre: 'Muslo derecho', valores: [5.5, 6.5, 8.5, 8.5, 9.5] },
  { id: 'musloIzquierdo', nombre: 'Muslo izquierdo', valores: [5.5, 6.5, 8.5, 8.5, 9.5] },
  { id: 'piernaDerecha', nombre: 'Pierna derecha', valores: [5, 5, 5.5, 6, 7] },
  { id: 'piernaIzquierda', nombre: 'Pierna izquierda', valores: [5, 5, 5.5, 6, 7] },
  { id: 'pieDerecho', nombre: 'Pie derecho', valores: [3.5, 3.5, 3.5, 3.5, 3.5] },
  { id: 'pieIzquierdo', nombre: 'Pie izquierdo', valores: [3.5, 3.5, 3.5, 3.5, 3.5] },
];

export function lundBrowder({ edad = 'adulto', regiones = {} } = {}) {
  const idx = LUND_EDADES.findIndex((x) => x.id === edad);
  if (idx < 0 || !regiones || typeof regiones !== 'object') return null;
  let total = 0;
  for (const reg of LUND_REGIONES) {
    const raw = regiones[reg.id];
    if (raw === undefined || raw === null || raw === '') continue;
    const pct = num(raw);
    if (pct === null || pct < 0 || pct > 100) return null;
    total += reg.valores[idx] * pct / 100;
  }
  const v = r1(total);
  return res(v, '%', `SCQ estimada con Lund-Browder (${LUND_EDADES[idx].label}): ${v} %`, 'info');
}

// ---------------------------------------------------------------- Nutrición

export function gastoEnergeticoBasal({ sexo, edad, peso }) {
  const e = num(edad);
  const p = num(peso);
  if (!['M', 'F'].includes(sexo) || e === null || p === null || e < 0 || e > 18 || p <= 0) return null;
  let v;
  let formula;
  if (e < 3) {
    v = sexo === 'M' ? 59.51 * p - 30.33 : 58.31 * p - 31.07;
    formula = sexo === 'M' ? '59,51 × P − 30,33' : '58,31 × P − 31,07';
  } else if (e < 10) {
    v = sexo === 'M' ? 22.706 * p + 504.3 : 20.315 * p + 485.9;
    formula = sexo === 'M' ? '22,706 × P + 504,3' : '20,315 × P + 485,9';
  } else {
    v = sexo === 'M' ? 13.384 * p + 692.6 : 17.686 * p + 658.2;
    formula = sexo === 'M' ? '13,384 × P + 692,6' : '17,686 × P + 658,2';
  }
  if (!Number.isFinite(v) || v <= 0) return null;
  const r = r1(v);
  return res(r, 'kcal/día', `Schofield (${e} años, ${sexo === 'M' ? 'masculino' : 'femenino'}): ${formula} = ${r} kcal/día ≈ ${r1(r / p)} kcal/kg/día`, 'info');
}

export function distribucionNpt({ calorias, peso }) {
  const kcal = num(calorias);
  if (kcal === null || kcal <= 0) return null;
  let p = null;
  if (peso !== undefined && peso !== null && String(peso).trim() !== '') {
    p = num(peso);
    if (p === null || p <= 0) return null;
  }
  const choG = (kcal * 0.55) / 3.4;
  const protG = (kcal * 0.15) / 4;
  const lipG = (kcal * 0.30) / 9.5;
  const nG = protG / 6.25;
  const noProt = kcal * 0.85;
  const rcn = noProt / nG;
  const rcp = noProt / protG;
  let texto = `Orientación 55 % CHO · 15 % proteínas · 30 % lípidos (rangos 50–55 / 10–15 / 30–35 %): CHO ${r1(choG)} g · proteínas ${r1(protG)} g · lípidos ${r1(lipG)} g · N ${r1(nG)} g · kcal no proteicas/g N ${r1(rcn)} (objetivo 150–200) · RCP ${r1(rcp)} (habitual 20–25)`;
  if (p) texto += ` · ${r1(choG / p)} g CHO/kg/día · ${r1(protG / p)} g proteínas/kg/día`;

  const filas = [
    { etiqueta: 'Proteínas', valor: `${r1(protG)} g`, unidad: `15 % · ${r1(protG * 4)} kcal` },
    { etiqueta: 'Lípidos', valor: `${r1(lipG)} g`, unidad: `30 % · ${r1(lipG * 9.5)} kcal` },
    { etiqueta: 'Nitrógeno', valor: `${r1(nG)} g`, unidad: 'proteínas / 6,25' },
    { etiqueta: 'Kcal no proteicas/g N', valor: `${r1(rcn)}`, unidad: 'objetivo 150–200' },
    { etiqueta: 'RCP', valor: `${r1(rcp)}`, unidad: 'habitual 20–25' },
  ];
  if (p) filas.push({ etiqueta: 'Por kg', valor: `${r1(choG / p)} g CHO`, unidad: `· ${r1(protG / p)} g proteínas/kg/día` });

  const pasos = [
    `Carbohidratos: 55 % de ${r1(kcal)} kcal = ${r1(kcal * 0.55)} kcal → ${r1(choG)} g (3,4 kcal/g)`,
    `Proteínas: 15 % = ${r1(kcal * 0.15)} kcal → ${r1(protG)} g (4 kcal/g) · N ${r1(nG)} g`,
    `Lípidos: 30 % = ${r1(kcal * 0.30)} kcal → ${r1(lipG)} g (9,5 kcal/g)`,
    `Kcal no proteicas/g N: ${r1(noProt)} / ${r1(nG)} = ${r1(rcn)}`,
    `RCP: ${r1(noProt)} / ${r1(protG)} = ${r1(rcp)}`,
  ];
  if (p) pasos.push(`Por kg: ${r1(choG / p)} g CHO/kg/día · ${r1(protG / p)} g proteínas/kg/día`);
  const resumen = `${r1(kcal)} kcal/día${p ? ` · peso ${p} kg` : ''}`;

  return { ...res(r1(choG), 'g CHO/día', texto, 'info'), filas, pasos, avisos: [], resumen };
}

// ---------------------------------------------------------------- Nutrición parenteral

const rangoNum = ([min, max]) => (min === max ? `${r2(min)}` : `${r2(min)}–${r2(max)}`);
const FASES_NP = { aguda: 'aguda', estable: 'estabilidad', recuperacion: 'recuperación' };

export function requerimientosNp({ peso, edad, fase }) {
  const p = num(peso);
  const e = num(edad);
  if (p === null || p <= 0 || e === null || e < 0 || e > 18 || !FASES_NP[fase]) return null;

  const filaEnergia = NUTRICION.energia.find((x) => e < x.maxEdad) || NUTRICION.energia.at(-1);
  const filaAa = NUTRICION.aminoacidos.find((x) => e < x.maxEdad) || NUTRICION.aminoacidos.at(-1);
  const filaLip = e < 1 ? NUTRICION.lipidos.lactante : NUTRICION.lipidos.nino;
  const filaGlu = NUTRICION.glucosa.find((x) => p <= x.maxPeso) || NUTRICION.glucosa.at(-1);

  const energia = filaEnergia[fase];
  const aa = [filaAa.min, filaAa.max];
  const lip = [filaLip.min, filaLip.max];
  const glu = filaGlu[fase];
  const gir = filaGlu.gir[fase];

  const total = ([min, max]) => [r1(min * p), r1(max * p)];
  const enTotal = total(energia);
  const aaTotal = total(aa);
  const lipTotal = total(lip);
  const gluTotal = total(glu);
  const valor = r1(((enTotal[0] + enTotal[1]) / 2));

  const avisos = [];
  if (enTotal[1] > NUTRICION.limites.energia) avisos.push(`energía > ${NUTRICION.limites.energia} kcal/día`);
  if (aaTotal[1] > NUTRICION.limites.aminoacidos) avisos.push(`aminoácidos > ${NUTRICION.limites.aminoacidos} g/día`);
  if (lipTotal[1] > NUTRICION.limites.lipidos) avisos.push(`lípidos > ${NUTRICION.limites.lipidos} g/día`);
  if (gluTotal[1] > NUTRICION.limites.glucosa) avisos.push(`glucosa > ${NUTRICION.limites.glucosa} g/día`);

  const texto = [
    `Peso ${p} kg · ${filaEnergia.edad} · fase ${FASES_NP[fase]}`,
    `energía ${rangoNum(energia)} kcal/kg/día → ${rangoNum(enTotal)} kcal/día`,
    `aminoácidos ${rangoNum(aa)} g/kg/día (${filaAa.edad}) → ${rangoNum(aaTotal)} g/día`,
    `lípidos ${rangoNum(lip)} g/kg/día (${filaLip.edad}; inicio ${rangoNum(NUTRICION.lipidos.inicio)} y progresión ${rangoNum(NUTRICION.lipidos.progresion)}) → ${rangoNum(lipTotal)} g/día`,
    `glucosa ${rangoNum(glu)} g/kg/día (${filaGlu.etiqueta}) → ${rangoNum(gluTotal)} g/día · GIR ${rangoNum(gir)} mg/kg/min`,
    avisos.length ? `Avisos: ${avisos.join('; ')}` : 'Sin avisos de techos diarios',
  ].join(' · ');

  const filas = [
    { etiqueta: 'Energía', valor: rangoNum(enTotal), unidad: 'kcal/día' },
    { etiqueta: 'Aminoácidos', valor: rangoNum(aaTotal), unidad: 'g/día' },
    { etiqueta: 'Lípidos', valor: rangoNum(lipTotal), unidad: 'g/día' },
    { etiqueta: 'Glucosa', valor: rangoNum(gluTotal), unidad: 'g/día' },
    { etiqueta: 'GIR', valor: rangoNum(gir), unidad: 'mg/kg/min' },
    { etiqueta: 'Inicio de lípidos', valor: rangoNum(NUTRICION.lipidos.inicio), unidad: 'g/kg/día' },
  ];
  const pasos = [
    `Energía: ${rangoNum(energia)} kcal/kg/día (${filaEnergia.edad}) × ${p} kg = ${rangoNum(enTotal)} kcal/día`,
    `Aminoácidos: ${rangoNum(aa)} g/kg/día (${filaAa.edad}) × ${p} kg = ${rangoNum(aaTotal)} g/día`,
    `Lípidos: ${rangoNum(lip)} g/kg/día (${filaLip.edad}) × ${p} kg = ${rangoNum(lipTotal)} g/día · inicio ${rangoNum(NUTRICION.lipidos.inicio)} y progresión ${rangoNum(NUTRICION.lipidos.progresion)} g/kg/día`,
    `Glucosa: ${rangoNum(glu)} g/kg/día (${filaGlu.etiqueta}) × ${p} kg = ${rangoNum(gluTotal)} g/día · GIR ${rangoNum(gir)} mg/kg/min`,
  ];
  const resumen = `Peso ${p} kg · ${filaEnergia.edad} · fase ${FASES_NP[fase]}`;

  return { ...res(valor, 'kcal/día (medio)', texto, avisos.length ? 'alerta' : 'info'), filas, pasos, avisos, resumen };
}

export function electrolitosNp({ peso, grupoEdad }) {
  const p = num(peso);
  const fila = NUTRICION.electrolitos.find((x) => x.id === grupoEdad);
  if (p === null || p <= 0 || !fila) return null;

  const medio = ([min, max]) => ((min + max) / 2) * p;
  const valor = r1(medio(fila.na));
  const texto = [
    `${fila.etiqueta} · peso ${p} kg`,
    `Na ${rangoNum(fila.na)} mEq/kg/día → ${r1(medio(fila.na))} mEq/día`,
    `Cl ${rangoNum(fila.cl)} mEq/kg/día → ${r1(medio(fila.cl))} mEq/día`,
    `K ${rangoNum(fila.k)} mEq/kg/día → ${r1(medio(fila.k))} mEq/día`,
    `Ca ${rangoNum(fila.caMeq)} mEq/kg/día (${rangoNum(fila.caMmol)} mmol/kg/día) → ${r1(medio(fila.caMeq))} mEq/día`,
    `P ${rangoNum(fila.p)} mmol/kg/día → ${r1(medio(fila.p))} mmol/día`,
    `Mg ${rangoNum(fila.mgMeq)} mEq/kg/día (${rangoNum(fila.mgMmol)} mmol/kg/día) → ${r1(medio(fila.mgMeq))} mEq/día`,
    'Ajustar a iones séricos, pérdidas digestivas y fase clínica; vigilar la precipitación calcio-fósforo',
  ].join(' · ');

  const filas = [
    { etiqueta: 'Na', valor: r1(medio(fila.na)), unidad: 'mEq/día' },
    { etiqueta: 'Cl', valor: r1(medio(fila.cl)), unidad: 'mEq/día' },
    { etiqueta: 'K', valor: r1(medio(fila.k)), unidad: 'mEq/día' },
    { etiqueta: 'Ca', valor: r1(medio(fila.caMeq)), unidad: 'mEq/día' },
    { etiqueta: 'P', valor: r1(medio(fila.p)), unidad: 'mmol/día' },
    { etiqueta: 'Mg', valor: r1(medio(fila.mgMeq)), unidad: 'mEq/día' },
  ];
  const pasos = [
    `Na: ${rangoNum(fila.na)} mEq/kg/día × ${p} kg = ${r1(medio(fila.na))} mEq/día`,
    `Cl: ${rangoNum(fila.cl)} mEq/kg/día × ${p} kg = ${r1(medio(fila.cl))} mEq/día`,
    `K: ${rangoNum(fila.k)} mEq/kg/día × ${p} kg = ${r1(medio(fila.k))} mEq/día`,
    `Ca: ${rangoNum(fila.caMeq)} mEq/kg/día (${rangoNum(fila.caMmol)} mmol/kg/día) × ${p} kg = ${r1(medio(fila.caMeq))} mEq/día`,
    `P: ${rangoNum(fila.p)} mmol/kg/día × ${p} kg = ${r1(medio(fila.p))} mmol/día`,
    `Mg: ${rangoNum(fila.mgMeq)} mEq/kg/día (${rangoNum(fila.mgMmol)} mmol/kg/día) × ${p} kg = ${r1(medio(fila.mgMeq))} mEq/día`,
    'Ajustar a iones séricos, pérdidas digestivas y fase clínica; vigilar la precipitación calcio-fósforo',
  ];

  return { ...res(valor, 'mEq Na/día (medio)', texto, 'info'), filas, pasos, avisos: [], resumen: `${fila.etiqueta} · peso ${p} kg` };
}

export function mezclaNp({ peso, liquidos, calorias, proteinas, concAmino, lipidos, modalidad }) {
  const p = num(peso);
  const vol = num(liquidos);
  const kcal = num(calorias);
  const prot = num(proteinas);
  const conc = num(concAmino);
  if ([p, vol, kcal, prot, conc].some((v) => v === null)) return null;
  if (p <= 0 || vol <= 0 || kcal <= 0 || prot <= 0 || conc <= 0 || conc > 50) return null;

  let lip = 0;
  if (lipidos !== undefined && lipidos !== null && String(lipidos).trim() !== '') {
    lip = num(lipidos);
    if (lip === null || lip < 0) return null;
  }
  const modo = modalidad === undefined || modalidad === null || modalidad === '' ? 'separada' : modalidad;
  if (!['separada', 'ternaria'].includes(modo)) return null;

  const aaVol = prot / (conc / 100);
  if (aaVol >= vol) {
    return res(null, '', `El volumen de aminoácidos (${r1(aaVol)} mL) no deja volumen para el resto de la mezcla (total ${vol} mL).`, 'alerta');
  }

  const protKcal = prot * NUTRICION.factores.kcalProteina;
  if (protKcal >= kcal) {
    return res(null, '', `Las calorías proteicas (${r1(protKcal)} kcal) igualan o superan la energía total (${r1(kcal)} kcal).`, 'alerta');
  }

  const lipKcal = lip * NUTRICION.factores.kcalLipido;
  const lipVol = lip / 0.2; // emulsión al 20 %: 20 g/100 mL = 0,2 g/mL
  let choKcal = kcal - protKcal;
  if (modo === 'ternaria') choKcal -= lipKcal;
  if (choKcal <= 0) {
    return res(null, '', 'Tras descontar proteínas y lípidos no quedan calorías para los hidratos de carbono.', 'alerta');
  }

  const remVol = vol - aaVol - (modo === 'ternaria' ? lipVol : 0);
  if (remVol <= 0) {
    return res(null, '', `El volumen de aminoácidos y lípidos (${r1(aaVol + (modo === 'ternaria' ? lipVol : 0))} mL) no deja volumen para la dextrosa (total ${vol} mL).`, 'alerta');
  }

  const choG = choKcal / NUTRICION.factores.kcalCho;
  const nG = prot / 6.25;
  const choPctRest = (choG / remVol) * 100;
  const choPctTotal = (choG / vol) * 100;
  const osm = choPctTotal * NUTRICION.factores.osmGlucosaPct;
  const gir = (choG / p / 1440) * 1000;
  const noProtKcal = kcal - protKcal + (modo === 'separada' ? lipKcal : 0);
  const ratio = noProtKcal / nG;

  const avisos = [];
  if (kcal > NUTRICION.limites.energia) avisos.push(`energía total > ${NUTRICION.limites.energia} kcal/día`);
  if (prot > NUTRICION.limites.aminoacidos || prot / p > 3) avisos.push(`aminoácidos > ${NUTRICION.limites.aminoacidos} g/día o > 3 g/kg/día`);
  if (lip > NUTRICION.limites.lipidos || lip / p > 4) avisos.push(`lípidos > ${NUTRICION.limites.lipidos} g/día o > 4 g/kg/día`);
  if (choG > NUTRICION.limites.glucosa || choG / p > 24) avisos.push(`glucosa > ${NUTRICION.limites.glucosa} g/día o > 24 g/kg/día`);
  if (gir > 10) avisos.push('GIR > 10 mg/kg/min: revisa peso y fase frente a la tabla 2.8');
  if (osm > NUTRICION.factores.osmPeriferica) avisos.push(`osmolaridad glucídica > ${NUTRICION.factores.osmPeriferica} mOsm/L: valorar vía central`);

  const ruta = osm > NUTRICION.factores.osmPeriferica
    ? `supera el umbral periférico de ${NUTRICION.factores.osmPeriferica} mOsm/L; valorar vía central`
    : `≤ ${NUTRICION.factores.osmPeriferica} mOsm/L: compatible con vía periférica por osmolaridad glucídica (valorar otros solutos)`;

  const pasos = [
    `Aminoácidos ${r1(prot)} g (${r1(prot / p)} g/kg/día) → N ${r1(nG)} g → solución ${r1(conc)} %: ${r1(aaVol)} mL · kcal proteicas ${r1(protKcal)} kcal`,
    `Glucosa ${r1(choG)} g (${r1(choG / p)} g/kg/día; ${r1(choKcal)} kcal) · dextrosa ${r1(choPctRest)} % en ${r1(remVol)} mL restantes (${r1(choPctTotal)} % en la mezcla total) · osmolaridad estimada por glucosa ${r1(osm)} mOsm/L (${ruta}) · GIR ${r2(gir)} mg/kg/min`,
    lip > 0
      ? `Lípidos ${r1(lip)} g (${r1(lip / p)} g/kg/día; ${r1(lipKcal)} kcal) → emulsión 20 %: ${r1(lipVol)} mL (${modo === 'separada' ? 'vía separada: kcal y volumen adicionales fuera del total' : 'mezcla ternaria: incluidos en el volumen y la energía totales'})`
      : 'Sin lípidos indicados (0 g/día)',
    `Relación kcal no proteicas/g N: ${r1(ratio)} (informativa; individualizar)`,
    avisos.length ? `Avisos: ${avisos.join('; ')}` : 'Sin avisos de límites',
  ];

  const filas = [
    { etiqueta: 'Aminoácidos', valor: `${r1(prot)} g`, unidad: `solución ${r1(conc)} % · ${r1(aaVol)} mL` },
    { etiqueta: 'Dextrosa', valor: `${r1(choPctRest)} %`, unidad: `${r1(remVol)} mL restantes · ${r1(choPctTotal)} % del total` },
    { etiqueta: 'Lípidos', valor: lip > 0 ? `${r1(lip)} g` : '0 g', unidad: lip > 0 ? `emulsión 20 % · ${r1(lipVol)} mL` : 'no indicados' },
    { etiqueta: 'Energía proteica', valor: `${r1(protKcal)} kcal`, unidad: `${r1((protKcal / kcal) * 100)} % del total` },
    { etiqueta: 'Osmolaridad glucídica', valor: `${r1(osm)} mOsm/L`, unidad: 'umbral periférico 900' },
    { etiqueta: 'GIR', valor: `${r2(gir)} mg/kg/min`, unidad: `${r1(choG / p)} g/kg/día` },
    { etiqueta: 'Relación kcal no proteicas/g N', valor: `${r1(ratio)}`, unidad: 'informativa' },
    { etiqueta: 'Vía sugerida', valor: osm > NUTRICION.factores.osmPeriferica ? 'Valorar vía central' : 'Compatible con vía periférica', unidad: 'según osmolaridad glucídica' },
  ];
  const resumen = `Peso ${p} kg · ${r1(vol)} mL · ${r1(kcal)} kcal/día · lípidos ${modo === 'separada' ? 'vía separada' : 'mezcla ternaria'}`;

  return { ...res(r1(choG), 'g glucosa/día', pasos.join(' · '), avisos.length ? 'alerta' : 'info'), filas, pasos, avisos, resumen };
}

// ---------------------------------------------------------------- Nutrición parenteral individualizada

const horasInfusion = (horas) => {
  if (horas === undefined || horas === null || String(horas).trim() === '') return 24;
  const h = num(horas);
  return h !== null && h > 0 ? h : null;
};

export function proteinasNp({ peso, dosis, concentracion, horas }) {
  const p = num(peso);
  const d = num(dosis);
  const c = num(concentracion);
  const h = horasInfusion(horas);
  if ([p, d, c, h].some((x) => x === null) || p <= 0 || d <= 0 || c <= 0 || c > 50) return null;

  const g = p * d;
  const vol = g / (c / 100);
  const kcal = g * NUTRICION.factores.kcalProteina;
  const mlH = vol / h;
  const gKgH = d / h;
  const mgKgH = gKgH * 1000;
  const mgKgMin = mgKgH / 60;
  const avisos = [];
  if (d > 3 || g > NUTRICION.limites.aminoacidos) avisos.push(`aminoácidos > ${NUTRICION.limites.aminoacidos} g/día o > 3 g/kg/día`);

  const resumen = `Peso ${p} kg · ${r2(d)} g/kg/día · solución ${r1(c)} %`;
  const pasos = [
    `Aminoácidos: ${p} kg × ${r2(d)} g/kg/día = ${r2(g)} g/día`,
    `Volumen de solución ${r1(c)} %: ${r2(g)} / ${r2(c / 100)} = ${r1(vol)} mL/día`,
    `Energía proteica: ${r2(g)} × ${NUTRICION.factores.kcalProteina} = ${r1(kcal)} kcal/día`,
    `Dosis por hora: ${r2(d)} g/kg/día / ${r2(h)} h = ${r3(gKgH)} g/kg/h = ${r1(mgKgH)} mg/kg/h = ${r2(mgKgMin)} mg/kg/min (horas = dosis diaria / dosis por hora)`,
    `Velocidad de infusión en ${r2(h)} h: ${r1(vol)} mL / ${r2(h)} h = ${r1(mlH)} mL/h`,
  ];
  const filas = [
    { etiqueta: 'Aporte', valor: r2(d), unidad: 'g/kg/día' },
    { etiqueta: `Solución ${r1(c)} %`, valor: r1(vol), unidad: 'mL/día' },
    { etiqueta: 'Energía proteica', valor: r1(kcal), unidad: 'kcal/día' },
    { etiqueta: 'Velocidad de infusión', valor: r1(mlH), unidad: 'mL/h' },
    { etiqueta: 'Dosis por hora', valor: `${r3(gKgH)} g/kg/h`, unidad: `= ${r1(mgKgH)} mg/kg/h` },
    { etiqueta: 'Dosis por minuto', valor: r2(mgKgMin), unidad: 'mg/kg/min' },
  ];
  const texto = [
    resumen,
    `${r2(g)} g/día de aminoácidos`,
    `solución ${r1(c)} %: ${r1(vol)} mL/día`,
    `${r1(kcal)} kcal/día`,
    `${r1(mlH)} mL/h · ${r3(gKgH)} g/kg/h (${r1(mgKgH)} mg/kg/h · ${r2(mgKgMin)} mg/kg/min) en ${r2(h)} h`,
    avisos.length ? `Avisos: ${avisos.join('; ')}` : 'Sin avisos de límites',
  ].join(' · ');

  return { ...res(r2(g), 'g/día', texto, avisos.length ? 'alerta' : 'info'), filas, pasos, avisos, resumen };
}

export function lipidosNp({ peso, dosis, concentracion, horas }) {
  const p = num(peso);
  const d = num(dosis);
  const c = num(concentracion);
  const h = horasInfusion(horas);
  if ([p, d, c, h].some((x) => x === null) || p <= 0 || d <= 0 || c <= 0 || c > 30) return null;

  const g = p * d;
  const vol = g / (c / 100);
  const kcal = g * NUTRICION.factores.kcalLipido;
  const mlH = vol / h;
  const gKgH = d / h;
  const mgKgH = gKgH * 1000;
  const mgKgMin = mgKgH / 60;
  const avisos = [];
  if (d > 4 || g > NUTRICION.limites.lipidos) avisos.push(`lípidos > ${NUTRICION.limites.lipidos} g/día o > 4 g/kg/día`);

  const resumen = `Peso ${p} kg · ${r2(d)} g/kg/día · emulsión ${r1(c)} %`;
  const pasos = [
    `Lípidos: ${p} kg × ${r2(d)} g/kg/día = ${r2(g)} g/día`,
    `Volumen de emulsión ${r1(c)} %: ${r2(g)} / ${r2(c / 100)} = ${r1(vol)} mL/día`,
    `Energía: ${r2(g)} × ${NUTRICION.factores.kcalLipido} = ${r1(kcal)} kcal/día`,
    `Dosis por hora: ${r2(d)} g/kg/día / ${r2(h)} h = ${r3(gKgH)} g/kg/h = ${r1(mgKgH)} mg/kg/h = ${r2(mgKgMin)} mg/kg/min (horas = dosis diaria / dosis por hora)`,
    `Velocidad de infusión en ${r2(h)} h: ${r1(vol)} mL / ${r2(h)} h = ${r1(mlH)} mL/h`,
  ];
  const filas = [
    { etiqueta: 'Aporte', valor: r2(d), unidad: 'g/kg/día' },
    { etiqueta: `Emulsión ${r1(c)} %`, valor: r1(vol), unidad: 'mL/día' },
    { etiqueta: 'Energía', valor: r1(kcal), unidad: 'kcal/día' },
    { etiqueta: 'Velocidad de infusión', valor: r1(mlH), unidad: 'mL/h' },
    { etiqueta: 'Dosis por hora', valor: `${r3(gKgH)} g/kg/h`, unidad: `= ${r1(mgKgH)} mg/kg/h` },
    { etiqueta: 'Dosis por minuto', valor: r2(mgKgMin), unidad: 'mg/kg/min' },
  ];
  const texto = [
    resumen,
    `${r2(g)} g/día de lípidos`,
    `emulsión ${r1(c)} %: ${r1(vol)} mL/día`,
    `${r1(kcal)} kcal/día`,
    `${r1(mlH)} mL/h · ${r3(gKgH)} g/kg/h (${r1(mgKgH)} mg/kg/h · ${r2(mgKgMin)} mg/kg/min) en ${r2(h)} h`,
    avisos.length ? `Avisos: ${avisos.join('; ')}` : 'Sin avisos de límites',
  ].join(' · ');

  return { ...res(r2(g), 'g/día', texto, avisos.length ? 'alerta' : 'info'), filas, pasos, avisos, resumen };
}

export function carbohidratosNp({ peso, dosis, concentracion, horas }) {
  const p = num(peso);
  const d = num(dosis);
  const c = num(concentracion);
  const h = horasInfusion(horas);
  if ([p, d, c, h].some((x) => x === null) || p <= 0 || d <= 0 || c <= 0 || c > 50) return null;

  const g = p * d;
  const vol = g / (c / 100);
  const kcal = g * NUTRICION.factores.kcalCho;
  const gir = (g / p / 1440) * 1000;
  const osm = c * NUTRICION.factores.osmGlucosaPct;
  const mlH = vol / h;
  const gKgH = d / h;
  const mgKgH = gKgH * 1000;
  const mgKgMin = mgKgH / 60;
  const avisos = [];
  if (d > 24 || g > NUTRICION.limites.glucosa) avisos.push(`glucosa > ${NUTRICION.limites.glucosa} g/día o > 24 g/kg/día`);
  if (gir > 10) avisos.push('GIR > 10 mg/kg/min: revisa peso y fase frente a la tabla 2.8');
  if (osm > NUTRICION.factores.osmPeriferica) avisos.push(`osmolaridad glucídica > ${NUTRICION.factores.osmPeriferica} mOsm/L: valorar vía central`);

  const resumen = `Peso ${p} kg · ${r2(d)} g/kg/día · dextrosa ${r1(c)} %`;
  const pasos = [
    `Glucosa: ${p} kg × ${r2(d)} g/kg/día = ${r2(g)} g/día`,
    `Volumen de dextrosa ${r1(c)} %: ${r2(g)} / ${r2(c / 100)} = ${r1(vol)} mL/día`,
    `Energía: ${r2(g)} × ${NUTRICION.factores.kcalCho} = ${r1(kcal)} kcal/día`,
    `GIR: ${r2(g)} g/día / ${p} kg / 1440 min × 1000 = ${r2(gir)} mg/kg/min`,
    `Dosis por hora: ${r2(d)} g/kg/día / ${r2(h)} h = ${r3(gKgH)} g/kg/h = ${r1(mgKgH)} mg/kg/h = ${r2(mgKgMin)} mg/kg/min (horas = dosis diaria / dosis por hora)`,
    `Velocidad de infusión en ${r2(h)} h: ${r1(vol)} mL / ${r2(h)} h = ${r1(mlH)} mL/h · osmolaridad glucídica estimada ${r1(osm)} mOsm/L`,
  ];
  const filas = [
    { etiqueta: 'Aporte', valor: r2(d), unidad: 'g/kg/día' },
    { etiqueta: `Dextrosa ${r1(c)} %`, valor: r1(vol), unidad: 'mL/día' },
    { etiqueta: 'Energía', valor: r1(kcal), unidad: 'kcal/día' },
    { etiqueta: 'GIR', valor: r2(gir), unidad: 'mg/kg/min' },
    { etiqueta: 'Velocidad de infusión', valor: r1(mlH), unidad: 'mL/h' },
    { etiqueta: 'Dosis por hora', valor: `${r3(gKgH)} g/kg/h`, unidad: `= ${r1(mgKgH)} mg/kg/h` },
  ];
  const texto = [
    resumen,
    `${r2(g)} g/día de glucosa`,
    `dextrosa ${r1(c)} %: ${r1(vol)} mL/día`,
    `${r1(kcal)} kcal/día`,
    `GIR ${r2(gir)} mg/kg/min`,
    `${r1(mlH)} mL/h · ${r3(gKgH)} g/kg/h (${r1(mgKgH)} mg/kg/h · ${r2(mgKgMin)} mg/kg/min) en ${r2(h)} h`,
    `osmolaridad glucídica estimada ${r1(osm)} mOsm/L`,
    avisos.length ? `Avisos: ${avisos.join('; ')}` : 'Sin avisos de límites',
  ].join(' · ');

  return { ...res(r2(g), 'g/día', texto, avisos.length ? 'alerta' : 'info'), filas, pasos, avisos, resumen };
}

// ---------------------------------------------------------------- Diabetes tipo 1

export function rgi({ dosisTotal }) {
  const d = num(dosisTotal);
  if (d === null || d <= 0) return null;
  const v = r1(450 / d);
  return res(v, 'g HC/UI', `RGI = 450 / ${d} = ${v}: 1 UI de insulina rápida cubre ≈ ${v} g de hidratos de carbono`, 'info');
}

export function factorCorreccion({ dosisTotal, resistencia }) {
  const d = num(dosisTotal);
  if (d === null || d <= 0) return null;
  const resistente = resistencia === true || resistencia === 1 || resistencia === '1' || resistencia === 'true';
  const k = resistente ? 1500 : 1800;
  const v = r1(k / d);
  return res(v, 'mg/dL por UI', `FC = ${k} / ${d} = ${v}: 1 UI de insulina rápida desciende ≈ ${v} mg/dL (${resistente ? 'con resistencia a la insulina' : 'sin resistencia a la insulina'})`, 'info');
}

export function boloInsulinaPrandial({ gramosHc, rgi: ratio }) {
  const g = num(gramosHc);
  const r = num(ratio);
  if (g === null || r === null || g < 0 || r <= 0) return null;
  const v = r2(g / r);
  return res(v, 'UI', `Bolo prandial = ${g} g / ${r} g/UI = ${v} UI de insulina rápida (redondear según la pauta y el dispositivo)`, 'info');
}

export function boloInsulinaCorrector({ glucosaActual, glucosaMeta, factorCorreccion: fc, boloPrandial }) {
  const g = num(glucosaActual);
  const meta = num(glucosaMeta);
  const f = num(fc);
  if (g === null || meta === null || f === null || g < 0 || meta <= 0 || f <= 0) return null;
  let bp = 0;
  if (boloPrandial !== undefined && boloPrandial !== null && String(boloPrandial).trim() !== '') {
    bp = num(boloPrandial);
    if (bp === null || bp < 0) return null;
  }
  const diff = g - meta;
  if (diff <= 0) {
    const extra = bp > 0 ? ` · bolo prandial ${r2(bp)} UI` : '';
    return res(0, 'UI', `Glucemia en meta o por debajo (${g} vs ${meta} mg/dL): no añadir bolo corrector${extra}`, 'ok');
  }
  const extra = r2(diff / f);
  const total = r2(extra + bp);
  let texto = `(${g} − ${meta}) / ${f} = ${extra} UI extra`;
  if (bp > 0) texto += ` · bolo prandial ${r2(bp)} UI + corrector ${extra} UI = ${total} UI totales`;
  texto += ' (redondear según la pauta y el dispositivo)';
  return res(extra, 'UI', texto, 'info');
}
