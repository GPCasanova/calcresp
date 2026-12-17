// Parser de texto OCR: gasometría arterial y pantalla de monitor de ventilación.
// Funciones puras y testables. Devuelve { tipo, campos } donde cada campo es
// { valor, crudo, alerta } o no aparece si no se detectó.

const num = (s) => {
  const t = String(s ?? '').replace(',', '.').trim();
  return t === '' ? NaN : Number(t);
};

// Normaliza homoglifos típicos de OCR dentro de números.
export function limpiarTexto(texto) {
  return String(texto || '')
    .replace(/\r/g, '')
    .replace(/(\d)[Oo](?![A-Za-z0-9])/g, (_, d) => `${d}0`) // 8O -> 80
    .replace(/(\d)[lI|](?![A-Za-z0-9])/g, (_, d) => `${d}1`) // 2l -> 21
    .replace(/(\d)[Ss](?![A-Za-z0-9])/g, (_, d) => `${d}5`) // 9S -> 95
    .replace(/(^|[^A-Za-z])[lI|](?=\d)/g, (_, pre) => `${pre}1`) // l2 -> 12
    .replace(/(^|[^A-Za-z])[Oo](?=\d)/g, (_, pre) => `${pre}0`) // O8 -> 08
    .replace(/\u00a0/g, ' ');
}

// Convierte un objeto plano { ph: '7.28', ... } (p. ej. respuesta de visión)
// al mismo formato { ph: { valor, crudo, alerta } } que devuelve parsear().
export function normalizarCampos(entrada = {}) {
  const campos = {};
  for (const [clave, bruto] of Object.entries(entrada || {})) {
    if (!CAMPOS[clave]) continue;
    const crudo = String(bruto ?? '').trim();
    if (!crudo) continue;
    let valor = num(crudo.replace(/[^\d.,+-]/g, ''));
    if (!Number.isFinite(valor)) continue;
    valor = normalizar(clave, valor, crudo);
    const alerta = dentro(clave, valor) ? null : 'fuera de rango';
    campos[clave] = { valor, crudo, alerta };
  }
  return campos;
}

const REGLAS = {
  ph: [/(?<![A-Za-z])pH\s*[:=]?\s*(\d(?:[.,]\d{1,3})?)/i],
  sao2: [/(?<![A-Za-z])(?:SaO2|SaO\u2082|SaO₂|sO2|SO2sat)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i],
  spo2: [/(?<![A-Za-z])(?:SpO2|SpO\u2082|SpO₂|SAT|O2sat|SatO2|SatO₂)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i],
  pao2: [
    /(?<![A-Za-z])(?:PaO2|PaO\u2082|PaO₂|pO2|pO\u2082|PO2)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)\s*kPa/i,
    /(?<![A-Za-z])(?:PaO2|PaO\u2082|PaO₂|pO2|pO\u2082|PO2)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i,
  ],
  paco2: [
    /(?<![A-Za-z])(?:PaCO2|PaCO\u2082|PaCO₂|pCO2|pCO\u2082|PCO2)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)\s*kPa/i,
    /(?<![A-Za-z])(?:PaCO2|PaCO\u2082|PaCO₂|pCO2|pCO\u2082|PCO2)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i,
  ],
  hco3: [/(?<![A-Za-z])(?:HCO3|HCO\u2083|HCO₃)[-\u207b]?\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i,
    /(?<![A-Za-z])(?:cHCO3|Bicarbonato|Bicarb)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i],
  be: [/(?<![A-Za-z])(?:BE|BD|BEecf|SBE|Base\s*Excess|Exceso\s*de\s*base)\s*[:=]?\s*([-+]?\d{1,2}(?:[.,]\d+)?)/i],
  hb: [/(?<![A-Za-z])(?:Hb|Hgb|Hemoglobina|HGB)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i],
  na: [/(?<![A-Za-z])Na\+?\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)/i],
  k: [/(?<![A-Za-z])K\+?\s*[:=]?\s*(\d(?:[.,]\d+)?)/i],
  cl: [/(?<![A-Za-z])(?:Cl-?|Cloro|Chloride)\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)/i],
  ca: [/(?<![A-Za-z])(?:iCa|Ca\+\+|Ca\+2|Ca|Calcio|Calcium)\s*[:=]?\s*(\d(?:[.,]\d+)?)/i],
  lactato: [/(?<![A-Za-z])(?:Lactato|Lactate|Lac|LAC)\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i],
  fio2: [/(?<![A-Za-z])(?:FiO2|FiO\u2082|FiO₂|FIO2)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i],
  peep: [/(?<![A-Za-z])PEEP\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i],
  pmedia: [/(?<![A-Za-z])(?:Pmedia|P\.?\s*media|Pmean|P\.?\s*mean|Pm|Presi[oó]n\s*media)\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i],
  pplat: [/(?<![A-Za-z])(?:Pplat|P\.?\s*plat(?:eau)?|Pmeseta|P\.?\s*meseta|Pplateau|Presi[oó]n\s*(?:meseta|plateau))\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i],
  ppico: [/(?<![A-Za-z])(?:Ppico|P\.?\s*pico|Ppeak|P\.?\s*peak|PIP|Presi[oó]n\s*(?:pico|m[aá]xima|peak))\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i],
  vt: [/(?<![A-Za-z])(?:Vt|VT|VTE|VTi|V\.?\s*corr(?:iente)?|Vol\.?\s*corr(?:iente)?|Volumen\s*corriente)\s*[:=]?\s*(\d{1,4}(?:[.,]\d+)?)/i],
  fr: [/(?<![A-Za-z])(?:FR|RR|RPM|Resp(?:iratoria)?|Frecuencia\s*respiratoria)\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i],
  flujo: [/(?<![A-Za-z])(?:Flujo\s*insp(?:iratorio)?\.?|Flujo|Flow|Fl)\s*[:=]?\s*(\d{1,3}(?:[.,]\d+)?)/i],
  etco2: [/(?<![A-Za-z])(?:EtCO2|EtCO\u2082|EtCO₂|PetCO2|ETCO2|CO2\s*esp(?:irado)?)\s*[:=]?\s*(\d{1,2}(?:[.,]\d+)?)/i],
};

// Rangos de plausibilidad fisiológica (valor minimo, maximo) y unidad mostrada.
export const CAMPOS = {
  ph: { etiqueta: 'pH', min: 6.5, max: 7.9, gasometria: true, monitor: false },
  pao2: { etiqueta: 'PaO₂', unidad: 'mmHg', min: 20, max: 700, gasometria: true },
  paco2: { etiqueta: 'PaCO₂', unidad: 'mmHg', min: 8, max: 150, gasometria: true },
  hco3: { etiqueta: 'HCO₃⁻', unidad: 'mEq/L', min: 2, max: 55, gasometria: true },
  be: { etiqueta: 'Exceso de base', unidad: 'mEq/L', min: -40, max: 40, gasometria: true },
  sao2: { etiqueta: 'SaO₂', unidad: '%', min: 30, max: 100, gasometria: true },
  spo2: { etiqueta: 'SpO₂', unidad: '%', min: 30, max: 100, gasometria: true },
  hb: { etiqueta: 'Hemoglobina', unidad: 'g/dL', min: 3, max: 22, gasometria: true },
  na: { etiqueta: 'Na⁺', unidad: 'mEq/L', min: 110, max: 170, gasometria: true },
  k: { etiqueta: 'K⁺', unidad: 'mEq/L', min: 1.5, max: 9, gasometria: true },
  cl: { etiqueta: 'Cl⁻', unidad: 'mEq/L', min: 70, max: 140, gasometria: true },
  ca: { etiqueta: 'Ca²⁺', unidad: 'mmol/L', min: 0.5, max: 2, gasometria: true },
  lactato: { etiqueta: 'Lactato', unidad: 'mmol/L', min: 0.2, max: 25, gasometria: true },
  fio2: { etiqueta: 'FiO₂', unidad: '%', min: 21, max: 100, gasometria: true, monitor: true },
  peep: { etiqueta: 'PEEP', unidad: 'cmH₂O', min: 0, max: 30, monitor: true },
  pmedia: { etiqueta: 'Presión media', unidad: 'cmH₂O', min: 0, max: 60, monitor: true },
  pplat: { etiqueta: 'Presión plateau', unidad: 'cmH₂O', min: 5, max: 60, monitor: true },
  ppico: { etiqueta: 'Presión pico', unidad: 'cmH₂O', min: 5, max: 80, monitor: true },
  vt: { etiqueta: 'Volumen corriente', unidad: 'ml', min: 20, max: 1200, gasometria: false, monitor: true },
  fr: { etiqueta: 'Frecuencia respiratoria', unidad: 'rpm', min: 4, max: 80, monitor: true },
  flujo: { etiqueta: 'Flujo inspiratorio', unidad: 'L/min', min: 2, max: 120, monitor: true },
  etco2: { etiqueta: 'EtCO₂', unidad: 'mmHg', min: 5, max: 80, monitor: true },
};

const dentro = (clave, valor) => {
  const c = CAMPOS[clave];
  return valor >= c.min && valor <= c.max;
};

function normalizar(clave, valor, crudo) {
  let v = valor;
  if (clave === 'pao2' || clave === 'paco2') {
    if (/kpa/i.test(crudo)) v = Math.round(v * 7.50062);
  }
  if (clave === 'hb' && v > 25) v = Math.round((v / 10) * 10) / 10;
  if (clave === 'vt' && v < 15) v = Math.round(v * 1000);
  if (clave === 'fio2' && v <= 1) v = Math.round(v * 100);
  if (clave === 'flujo' && v <= 3) v = Math.round(v * 60);
  return v;
}

export function parsear(textoOriginal) {
  const texto = limpiarTexto(textoOriginal);
  const campos = {};

  for (const [clave, patrones] of Object.entries(REGLAS)) {
    for (const re of patrones) {
      const m = texto.match(re);
      if (!m) continue;
      let valor = num(m[1]);
      if (!Number.isFinite(valor)) continue;
      valor = normalizar(clave, valor, m[0]);
      const alerta = dentro(clave, valor) ? null : 'fuera de rango';
      campos[clave] = { valor, crudo: m[0].trim(), alerta };
      break;
    }
  }

  // Heurística de tipo: presencia de campos del monitor frente a gasometría.
  const nGas = Object.keys(campos).filter((k) => CAMPOS[k].gasometria).length;
  const nMon = Object.keys(campos).filter((k) => CAMPOS[k].monitor && !CAMPOS[k].gasometria).length;
  const tipo = nMon >= 2 || (nMon > nGas) ? 'monitor' : 'gasometria';

  return { tipo, texto, campos };
}
