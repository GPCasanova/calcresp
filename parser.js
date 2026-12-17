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

// Separador tolerante: espacio, dos puntos, igual, barra de tabla o puntos.
// Los alias admiten O mayúscula o 0 (Tesseract confunde PaO2 con Pa02, etc.).
const SEP = String.raw`\s*[:=|.]*\s*`;

const REGLAS = {
  ph: [/(?<![A-Za-z])pH\s*[:=|.]*\s*(\d(?:[.,]\d{1,3})?)/i],
  sao2: [/(?<![A-Za-z])(?:Sa[O0]2|Sa[O0]\u2082|Sa[O0]₂|s[O0]2|Sat[O0]2|Sat[O0]₂)\s*[:=|.]*\s*(\d{1,3}(?:[.,]\d+)?)/i],
  spo2: [/(?<![A-Za-z])(?:Sp[O0]2|Sp[O0]\u2082|Sp[O0]₂|SAT|Sat[O0]2|Sat[O0]₂)\s*[:=|.]*\s*(\d{1,3}(?:[.,]\d+)?)/i],
  pao2: [
    new RegExp(`(?<![A-Za-z])(?:Pa[O0]2|Pa[O0]\\u2082|Pa[O0]₂|p[O0]2|p[O0]\\u2082|P[O0]2)${SEP}(\\d{1,3}(?:[.,]\\d+)?)\\s*kPa`, 'i'),
    new RegExp(`(?<![A-Za-z])(?:Pa[O0]2|Pa[O0]\\u2082|Pa[O0]₂|p[O0]2|p[O0]\\u2082|P[O0]2)${SEP}(\\d{1,3}(?:[.,]\\d+)?)`, 'i'),
  ],
  paco2: [
    new RegExp(`(?<![A-Za-z])(?:PaC[O0]2|PaC[O0]\\u2082|PaC[O0]₂|pC[O0]2|pC[O0]\\u2082|PC[O0]2)${SEP}(\\d{1,3}(?:[.,]\\d+)?)\\s*kPa`, 'i'),
    new RegExp(`(?<![A-Za-z])(?:PaC[O0]2|PaC[O0]\\u2082|PaC[O0]₂|pC[O0]2|pC[O0]\\u2082|PC[O0]2)${SEP}(\\d{1,3}(?:[.,]\\d+)?)`, 'i'),
  ],
  hco3: [
    new RegExp(`(?<![A-Za-z])(?:HC[O0]3|HC[O0]\\u2083|HC[O0]₃)[-\\u207b]?${SEP}(\\d{1,3}(?:[.,]\\d+)?)`, 'i'),
    new RegExp(`(?<![A-Za-z])(?:cHC[O0]3|Bicarbonato|Bicarb)${SEP}(\\d{1,3}(?:[.,]\\d+)?)`, 'i'),
  ],
  be: [new RegExp(`(?<![A-Za-z])(?:BEecf|SBE|Base\\s*Excess|Exceso\\s*de\\s*base|D[eé]ficit\\s*de\\s*base|BE|BD|EB)${SEP}([-+]?\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
  hb: [new RegExp(`(?<![A-Za-z])(?:ctHb|tHb|Hemoglobina|Hgb|HGB|Hb)${SEP}(\\d{1,3}(?:[.,]\\d+)?)`, 'i')],
  na: [new RegExp(`(?<![A-Za-z])Na\\+?${SEP}(\\d{2,3}(?:[.,]\\d+)?)`, 'i')],
  k: [new RegExp(`(?<![A-Za-z])K\\+?${SEP}(\\d(?:[.,]\\d+)?)`, 'i')],
  cl: [new RegExp(`(?<![A-Za-z])(?:Cl-?|Cloro|Chloride)${SEP}(\\d{2,3}(?:[.,]\\d+)?)`, 'i')],
  ca: [new RegExp(`(?<![A-Za-z])(?:iCa|Ca\\+\\+|Ca\\+2|Ca2\\+|Ca|Calcio|Calcium)${SEP}(\\d(?:[.,]\\d+)?)`, 'i')],
  lactato: [new RegExp(`(?<![A-Za-z])(?:Lactato|Lactate|LAC|Lac)${SEP}(\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
  fio2: [new RegExp(`(?<![A-Za-z])(?:Fi[O0]2|Fi[O0]\\u2082|Fi[O0]₂|FI[O0]2)${SEP}(\\d{1,3}(?:[.,]\\d+)?)`, 'i')],
  peep: [new RegExp(`(?<![A-Za-z])PEEP${SEP}(\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
  pmedia: [new RegExp(`(?<![A-Za-z])(?:Pmedia|P\\.?\\s*media|Pmean|P\\.?\\s*mean|Pm|Presi[oó]n\\s*media)${SEP}(\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
  pplat: [new RegExp(`(?<![A-Za-z])(?:Pplat|P\\.?\\s*plat(?:eau)?|Pmeseta|P\\.?\\s*meseta|Pplateau|Presi[oó]n\\s*(?:meseta|plateau))${SEP}(\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
  ppico: [new RegExp(`(?<![A-Za-z])(?:Ppico|P\\.?\\s*pico|Ppeak|P\\.?\\s*peak|PIP|Presi[oó]n\\s*(?:pico|m[aá]xima|peak))${SEP}(\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
  vt: [new RegExp(`(?<![A-Za-z])(?:Vt|VT|VTE|VTi|V\\.?\\s*corr(?:iente)?|Vol\\.?\\s*corr(?:iente)?|Volumen\\s*corriente)${SEP}(\\d{1,4}(?:[.,]\\d+)?)`, 'i')],
  fr: [new RegExp(`(?<![A-Za-z])(?:FR|RR|RPM|Resp(?:iratoria)?|Frecuencia\\s*respiratoria)${SEP}(\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
  flujo: [new RegExp(`(?<![A-Za-z])(?:Flujo\\s*insp(?:iratorio)?\\.?|Flujo|Flow|Fl)${SEP}(\\d{1,3}(?:[.,]\\d+)?)`, 'i')],
  etco2: [new RegExp(`(?<![A-Za-z])(?:EtC[O0]2|EtC[O0]\\u2082|EtC[O0]₂|PetC[O0]2|ETC[O0]2|C[O0]2\\s*esp(?:irado)?)${SEP}(\\d{1,2}(?:[.,]\\d+)?)`, 'i')],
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
