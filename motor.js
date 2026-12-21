// Motor de cálculos para el escáner: a partir de los valores extraídos de una
// gasometría o de la pantalla del monitor, ejecuta todas las calculadoras que
// tengan datos suficientes y sugiere qué falta para las demás.
import * as F from './formulas.js?v=33';
import { CAMPOS } from './parser.js?v=33';

const tiene = (v, k) => v[k] !== undefined && v[k] !== null && v[k] !== '' && Number.isFinite(Number(v[k]));

export function analizar(valores = {}, extras = {}) {
  const v = { ...valores };
  for (const [k, val] of Object.entries(extras)) {
    if (val !== undefined && val !== null && val !== '') v[k] = val;
  }
  v.patm = tiene(v, 'patm') ? Number(v.patm) : 760;

  const saturacion = tiene(v, 'spo2') ? Number(v.spo2) : (tiene(v, 'sao2') ? Number(v.sao2) : null);
  const resultados = [];
  const faltantes = [];
  const aclaraciones = [];

  const add = (id, titulo, r) => {
    if (r && r.valor !== null && r.valor !== undefined) resultados.push({ id, titulo, ...r });
  };

  // --- Gasometría / ácido-base ------------------------------------------------
  if (tiene(v, 'ph')) {
    const ph = Number(v.ph);
    let texto = 'pH en rango normal (7,35–7,45)';
    let nivel = 'ok';
    if (ph < 7.35) { texto = 'Acidemia (pH < 7,35)'; nivel = 'moderado'; }
    if (ph > 7.45) { texto = 'Alcalemia (pH > 7,45)'; nivel = 'moderado'; }
    if (ph < 7.20) { texto = 'Acidemia grave (pH < 7,20)'; nivel = 'severo'; }
    if (ph > 7.55) { texto = 'Alcalemia grave (pH > 7,55)'; nivel = 'severo'; }
    resultados.push({ id: 'ph', titulo: 'Interpretación del pH', valor: ph, unidad: '', texto, nivel, refs: [] });
  }

  if (tiene(v, 'pao2') && tiene(v, 'fio2')) {
    add('pf', 'PaO₂/FiO₂', F.indiceKirby({ pao2: v.pao2, fio2: v.fio2 }));
  }
  if (saturacion !== null && tiene(v, 'fio2')) {
    add('sf', 'SpO₂/FiO₂', F.indiceSaturacion({ spo2: saturacion, fio2: v.fio2 }));
  }
  if (tiene(v, 'fio2') && tiene(v, 'paco2')) {
    add('pao2-alveolar', 'Presión alveolar de O₂ (PAO₂)', F.presionAlveolar({ fio2: v.fio2, patm: v.patm, paco2: v.paco2 }));
  }
  if (tiene(v, 'fio2') && tiene(v, 'paco2') && tiene(v, 'pao2')) {
    add('aa', 'Gradiente alveolo-arterial', F.gradienteAa({ fio2: v.fio2, patm: v.patm, paco2: v.paco2, pao2: v.pao2 }));
  }
  if (tiene(v, 'hco3') && Number(v.hco3) < 22) {
    add('winter', 'PaCO₂ esperada (Winter)', F.winter({ hco3: v.hco3 }));
  }
  if (tiene(v, 'hco3') && Number(v.hco3) > 26) {
    add('alcalosis', 'Compensación de alcalosis metabólica', F.compensacionAlcalosis({ hco3: v.hco3 }));
  }
  if (tiene(v, 'na') && tiene(v, 'cl') && tiene(v, 'hco3')) {
    const ag = F.anionGap({ na: v.na, cl: v.cl, hco3: v.hco3 });
    add('ag', 'Anion gap', ag);
    if (ag && ag.valor > 12) {
      const dd = F.deltaDelta({ ag: ag.valor, hco3: v.hco3 });
      if (dd) add('dd', 'Delta-delta', dd);
      else if (Number(v.hco3) === 24) {
        aclaraciones.push('Delta-delta (Δ/Δ): no se calcula porque HCO₃⁻ = 24 mEq/L y el denominador 24 − HCO₃⁻ es 0. Se interpreta en acidosis metabólica con anion gap elevado.');
      }
    }
  }
  if (tiene(v, 'paco2') && Number(v.paco2) > 45) {
    add('hco3-aguda', 'HCO₃ esperado en hipercapnia aguda', F.bicarbonatoEsperado({ paco2: v.paco2, cronico: false }));
    add('hco3-cronica', 'HCO₃ esperado en hipercapnia crónica', F.bicarbonatoEsperado({ paco2: v.paco2, cronico: true }));
  }

  // --- Oxigenación con soporte ------------------------------------------------
  if (tiene(v, 'pmedia') && tiene(v, 'fio2') && tiene(v, 'pao2')) {
    add('io', 'Índice de Oxigenación (IO)', F.indiceOxigenacion({ pmedia: v.pmedia, fio2: v.fio2, pao2: v.pao2 }));
  }
  if (tiene(v, 'pmedia') && tiene(v, 'fio2') && saturacion !== null) {
    add('iso', 'Índice de Oxigenación Saturada (ISO)', F.indiceOxigenacionSaturada({ pmedia: v.pmedia, fio2: v.fio2, spo2: saturacion }));
  }

  // --- PaO2 ideal y FiO2 ideal ------------------------------------------------
  if (tiene(v, 'edad')) {
    const ideal = F.pao2Ideal({ edad: v.edad });
    add('pao2-ideal', 'PaO₂ ideal según edad', ideal);
    if (ideal && tiene(v, 'fio2') && tiene(v, 'pao2')) {
      add('fio2-ideal', 'FiO₂ ideal', F.fio2Ideal({ pao2Objetivo: ideal.valor, fio2Actual: v.fio2, pao2Medida: v.pao2 }));
    }
  }

  // --- Mecánica ---------------------------------------------------------------
  let cst = null;
  let rawResultado = null;
  if (tiene(v, 'vt') && tiene(v, 'pplat') && tiene(v, 'peep')) {
    const c = F.complianceEstatica({ vt: v.vt, pplat: v.pplat, peep: v.peep });
    if (c) cst = c.valor;
    add('cst', 'Compliance estática', c);
  }
  if (tiene(v, 'vt') && tiene(v, 'ppico') && tiene(v, 'peep')) {
    add('cdyn', 'Compliance dinámica (Cdyn)', F.complianceDinamica({ vt: v.vt, ppico: v.ppico, peep: v.peep }));
  }
  if (tiene(v, 'pplat') && tiene(v, 'peep')) {
    add('dp', 'Driving Pressure (ΔP)', F.drivingPressure({ pplat: v.pplat, peep: v.peep }));
  }
  if (tiene(v, 'vt') && cst !== null) {
    add('dp-vt', 'ΔP = Vt / Cst', F.drivingPressurePorVt({ vt: v.vt, cst }));
  }
  if (tiene(v, 'ppico') && tiene(v, 'pplat') && tiene(v, 'flujo')) {
    const flujoLs = Number(v.flujo) / 60;
    rawResultado = F.resistenciaViaAerea({ ppico: v.ppico, pplat: v.pplat, flujo: flujoLs });
    add('raw', 'Resistencia de la vía aérea (Raw)', rawResultado);
  }
  if (cst !== null && rawResultado) {
    add('tau', 'Constante de tiempo respiratoria (τ)', F.constanteTiempo({ cst, raw: rawResultado.valor }));
  }
  if (tiene(v, 'vt') && tiene(v, 'fr')) {
    add('ve', 'Ventilación minuto (VE)', F.ventilacionMinuto({ vt: v.vt, fr: v.fr }));
  }
  if (tiene(v, 'vt') && tiene(v, 'fr') && tiene(v, 'ppico') && tiene(v, 'pplat') && tiene(v, 'peep')) {
    add('mp', 'Potencia mecánica', F.potenciaMecanica({ vt: v.vt, fr: v.fr, ppico: v.ppico, pplat: v.pplat, peep: v.peep }));
    if (tiene(v, 'peso')) {
      add('mp-kg', 'Potencia mecánica / kg', F.potenciaMecanicaPorPeso({
        vt: v.vt, fr: v.fr, ppico: v.ppico, pplat: v.pplat, peep: v.peep, peso: v.peso,
      }));
    }
  }
  if (tiene(v, 'fr') && tiene(v, 'vt')) {
    add('rsbi', 'Índice de Yang/Tobin (f/Vt)', F.indiceYangTobin({ fr: v.fr, vt: v.vt }));
  }
  if (tiene(v, 'vt') && tiene(v, 'peso')) {
    add('cst-peso', 'Compliance indexada al peso', cst !== null ? F.compliancePorPeso({ cst, peso: v.peso }) : null);
    const vtkg = Math.round(Number(v.vt) / Number(v.peso));
    if (Number.isFinite(vtkg)) {
      const nivel = vtkg <= 8 ? 'ok' : vtkg <= 10 ? 'moderado' : 'severo';
      resultados.push({
        id: 'vt-kg', titulo: 'Volumen corriente por kg de peso ideal', valor: vtkg, unidad: 'ml/kg',
        texto: nivel === 'ok' ? 'Dentro de rango protector (≤ 8 ml/kg)' : nivel === 'moderado'
          ? 'Por encima del rango protector (8–10 ml/kg)' : 'Muy por encima del rango protector (> 10 ml/kg)',
        nivel, refs: ['ardsnet', 'ventilacion-protectora-pediatrica'],
      });
    }
  }
  if (tiene(v, 'vt') && tiene(v, 'fr') && tiene(v, 'peso') && tiene(v, 'paco2')) {
    add('vr', 'Ventilatory Ratio', F.ventilatoryRatio({ vt: v.vt, fr: v.fr, peso: v.peso, paco2: v.paco2 }));
  }
  if (tiene(v, 'paco2') && tiene(v, 'etco2')) {
    add('vdt', 'Fracción de espacio muerto (VD/Vt)', F.fraccionEspacioMuerto({ paco2: v.paco2, etco2: v.etco2 }));
  }

  // --- Sugerencias de datos manuales -----------------------------------------
  if (!tiene(v, 'fio2') && (tiene(v, 'pao2') || tiene(v, 'pmedia'))) {
    faltantes.push({ clave: 'fio2', etiqueta: 'FiO₂ (%)', motivo: 'Necesaria para P/F, S/F, IO, ISO y gradiente A-a.' });
  }
  if (!tiene(v, 'peso') && (tiene(v, 'vt') || tiene(v, 'pplat'))) {
    faltantes.push({ clave: 'peso', etiqueta: 'Peso ideal (kg)', motivo: 'Necesario para Vt/kg, compliance/kg y ventilatory ratio.' });
  }
  if (!tiene(v, 'pplat') && tiene(v, 'ppico')) {
    faltantes.push({ clave: 'pplat', etiqueta: 'Presión plateau (cmH₂O)', motivo: 'Necesaria para ΔP, compliance, Raw y potencia mecánica.' });
  }
  if (!tiene(v, 'flujo') && tiene(v, 'ppico') && tiene(v, 'pplat')) {
    faltantes.push({ clave: 'flujo', etiqueta: 'Flujo inspiratorio (L/min)', motivo: 'Necesario para calcular la resistencia de la vía aérea.' });
  }
  if (!tiene(v, 'edad') && tiene(v, 'pao2')) {
    faltantes.push({ clave: 'edad', etiqueta: 'Edad (años)', motivo: 'Necesaria para PaO₂ ideal y FiO₂ ideal.' });
  }

  return { resultados, faltantes, aclaraciones };
}

// Lista de campos que la pantalla de confirmación debe mostrar para cada tipo.
export const CAMPOS_POR_TIPO = {
  gasometria: ['ph', 'pao2', 'paco2', 'hco3', 'be', 'sao2', 'hb', 'hct', 'na', 'k', 'cl', 'ca', 'lactato', 'fio2'],
  monitor: ['fio2', 'peep', 'pmedia', 'pplat', 'ppico', 'vt', 'fr', 'flujo', 'etco2', 'spo2'],
};

// Campos visibles en la confirmación: los habituales del tipo detectado más
// cualquier otro parámetro escaneado (p. ej. SpO₂ en una gasometría o PaO₂ en
// un monitor). Así ningún valor leído se pierde antes de calcular.
export function camposConfirmacion(tipo, detectados = {}) {
  const base = CAMPOS_POR_TIPO[tipo] || CAMPOS_POR_TIPO.gasometria;
  const extra = Object.keys(detectados || {}).filter((clave) => CAMPOS[clave] && !base.includes(clave));
  return [...base, ...extra];
}
