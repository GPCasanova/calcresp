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

export function ventilatoryRatio({ vt, fr, peso, paco2 }) {
  const v = num(vt);
  const r = num(fr);
  const p = num(peso);
  const c = num(paco2);
  if ([v, r, p, c].some((x) => x === null) || p <= 0) return null;
  const ve = (v / 1000) * r;
  const vepred = 0.1 * p;
  const paco2Kpa = c / 7.50062;
  const vr = r2(div(ve * paco2Kpa, vepred * 5.08));
  if (vr === null) return null;
  if (vr < 1.5) return res(vr, '', 'Eficiencia ventilatoria conservada (< 1,5)', 'ok');
  if (vr < 2) return res(vr, '', 'Ventilatory ratio elevado (1,5–2)', 'moderado');
  return res(vr, '', 'Ventilatory ratio muy elevado (≥ 2): peor pronóstico', 'severo');
}

export function fraccionEspacioMuerto({ paco2, etco2 }) {
  const p = num(paco2);
  const e = num(etco2);
  if (p === null || e === null || p <= 0 || e < 0 || e > p) return null;
  const v = r2((p - e) / p);
  if (v < 0.3) return res(v, '', 'Espacio muerto normal (< 0,30)', 'ok');
  if (v < 0.5) return res(v, '', 'Espacio muerto aumentado (0,30–0,50)', 'moderado');
  if (v < 0.6) return res(v, '', 'Espacio muerto elevado (0,50–0,60)', 'moderado');
  return res(v, '', 'Espacio muerto muy elevado (≥ 0,60): mal pronóstico', 'severo');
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
