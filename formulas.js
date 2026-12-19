// Núcleo de cálculo de CalcResp UCIP.
// Funciones puras: reciben números y devuelven un resultado
// { valor, unidad, texto, nivel } o null si la entrada no es válida.
// Sin dependencias: se puede importar desde la app y desde las pruebas.

const num = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const div = (a, b) => (b === 0 || b === null || b === undefined ? null : a / b);
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;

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
