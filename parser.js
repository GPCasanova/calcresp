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
// Los alias admiten O como 0, subíndices (₂/₃) y cargas Unicode (⁺/⁻/²⁺), así
// como sufijos habituales de analizadores: cHCO3-(P), Hct(c), PaO2(T), HCO3 std.
// El separador no cruza saltos de línea y exige espacio o puntuación antes del
// número: así «PaO2» no captura el 2 de su propia etiqueta ni «BE» roba la
// cifra de la línea siguiente.
const SEP = String.raw`(?:[ \t]*[:=|][ \t]*|[ \t]+)`;
const FIN = String.raw`(?![A-Za-z])`;
const PAR = String.raw`(?:[ \t]*\([A-Za-z%][A-Za-z0-9%+/⁻²³ ]{0,13}\))?`;
const UNID = String.raw`(?:[ \t]*(?:mmHg|mm\s*Hg|kPa|k\s*Pa|%|mEq\/L|mmol\/L|g\/dL|g\/L|cmH2O|cmH₂O|ml|mL|rpm|L\/min|L\/s))?`;
const NUM = String.raw`(\d+(?:[.,]\d+)?)`;
const KPA = String.raw`\s*k\s*[Pp]\s*[aA]`;
const reg = (patron, flags = 'i') => new RegExp(patron, flags);
const SUB2 = '(?:2|₂|,)?';
const SUB3 = '(?:3|₃|,)?';
const O2 = '[O0]';
const etq = (patron, numero = NUM) => `${patron}${FIN}${PAR}${UNID}${SEP}${numero}`;

const REGLAS = {
  ph: [
    reg(`(?<![A-Za-z])${etq(`pH`)}`),
  ],
  sao2: [
    reg(`(?<![A-Za-z])${etq(`(?:Sa${O2}${SUB2}|S${O2}${SUB2}|Sat${O2}${SUB2})`)}`),
  ],
  spo2: [
    reg(`(?<![A-Za-z])${etq(`(?:Sp${O2}${SUB2}|SAT|Sat${O2}${SUB2}|Saturaci[oó]n(?:\\s+de\\s+ox[ií]geno)?|O2\\s*sat)`)}`),
  ],
  pao2: [
    reg(`(?<![A-Za-z])${etq(`(?:Pa${O2}${SUB2}|P${O2}${SUB2})`, `${NUM}${KPA}`)}`),
    reg(`(?<![A-Za-z])${etq(`(?:Pa${O2}${SUB2}|P${O2}${SUB2})`)}`),
  ],
  paco2: [
    reg(`(?<![A-Za-z])${etq(`(?:PaC${O2}${SUB2}|PC${O2}${SUB2})`, `${NUM}${KPA}`)}`),
    reg(`(?<![A-Za-z])${etq(`(?:PaC${O2}${SUB2}|PC${O2}${SUB2})`)}`),
  ],
  hco3: [
    reg(`(?<![A-Za-z])${etq(`(?:c?HC${O2}${SUB3}[-⁻]?|Bicarbonato|Bicarb(?:onato)?)(?:\\s*(?:std|act|est[aá]ndar|actual))?`)}`),
  ],
  be: [
    reg(`(?<![A-Za-z])${etq(`(?:BEecf|SBE|Base\\s*Excess|Exceso\\s*de\\s*base|D[eé]ficit\\s*de\\s*base|BE|BD|EB)`, `([-+]?\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  hb: [
    reg(`(?<![A-Za-z])${etq(`(?:ctHb|tHb|SpHb|Hemoglobina|Hgb|HGB|Hb)`)}`),
  ],
  hct: [
    reg(`(?<![A-Za-z])${etq(`(?:Hct|Hematocrito|Hto|PCV)`)}`),
  ],
  na: [
    reg(`(?<![A-Za-z])${etq(`(?:c?Na|Sodio)[+⁺]?`, `(\\d{2,3}(?:[.,]\\d+)?)`)}`),
  ],
  k: [
    reg(`(?<![A-Za-z])${etq(`(?:c?K|Potasio)[+⁺]?`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  cl: [
    reg(`(?<![A-Za-z])${etq(`(?:c?Cl[-⁻]?|Cloro|Chloride)`, `(\\d{2,3}(?:[.,]\\d+)?)`)}`),
  ],
  ca: [
    reg(`(?<![A-Za-z])${etq(`(?:c?i?Ca(?:2\\+|\\+\\+|²⁺|⁺⁺|\\+2)?|Calcio|Calcium)`, `(\\d(?:[.,]\\d+)?)`)}`),
  ],
  lactato: [
    reg(`(?<![A-Za-z])${etq(`(?:Lactato|Lactate|Lact|LAC)`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  fio2: [
    reg(`(?<![A-Za-z])${etq(`(?:Fi${O2}${SUB2}|F[I1lÍí]${O2}${SUB2})`, `(\\d{1,3}(?:[.,]\\d+)?)`)}`),
  ],
  peep: [
    reg(`(?<![A-Za-z])${etq(`PEEP`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  pmedia: [
    reg(`(?<![A-Za-z])${etq(`(?:Pmedia|P\\.?\\s*media|Pmean|P\\.?\\s*mean|Pm|Presi[oó]n\\s*media(?:\\s*de\\s*la\\s*v[ií]a\\s*a[eé]rea)?)`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  pplat: [
    reg(`(?<![A-Za-z])${etq(`(?:Pplat|P\\.?\\s*plat(?:eau)?|Pmeseta|P\\.?\\s*meseta|Pplateau|Presi[oó]n\\s*(?:de\\s*)?(?:meseta|plateau))`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  ppico: [
    reg(`(?<![A-Za-z])${etq(`(?:Ppico|P\\.?\\s*pico|Ppeak|P\\.?\\s*peak|PIP|Presi[oó]n\\s*(?:pico|m[aá]xima|peak))`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  vt: [
    reg(`(?<![A-Za-z])${etq(`(?:Vt|VT|VTE|VTi|V\\.?\\s*corr(?:iente)?|Vol\\.?\\s*corr(?:iente)?|Volumen\\s*corriente|Vt\\s*esp(?:irado)?)`, `(\\d{1,4}(?:[.,]\\d+)?)`)}`),
  ],
  fr: [
    reg(`(?<![A-Za-z])${etq(`(?:FR|RR|RPM|Resp(?:iratoria)?|Fresp|Frecuencia\\s*respiratoria)`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
  flujo: [
    reg(`(?<![A-Za-z])${etq(`(?:Flujo\\s*insp(?:iratorio)?\\.?|Flujo|Flow|Fl)`, `(\\d{1,3}(?:[.,]\\d+)?)`)}`),
  ],
  etco2: [
    reg(`(?<![A-Za-z])${etq(`(?:EtC${O2}${SUB2}|PetC${O2}${SUB2}|ETC${O2}${SUB2}|C${O2}${SUB2}\\s*esp(?:irado)?)`, `(\\d{1,2}(?:[.,]\\d+)?)`)}`),
  ],
};

// Rangos de plausibilidad fisiológica (valor mínimo, máximo) y unidad mostrada.
export const CAMPOS = {
  ph: { etiqueta: 'pH', min: 6.5, max: 7.9, gasometria: true, monitor: false },
  pao2: { etiqueta: 'PaO₂', unidad: 'mmHg', min: 20, max: 700, gasometria: true },
  paco2: { etiqueta: 'PaCO₂', unidad: 'mmHg', min: 8, max: 150, gasometria: true },
  hco3: { etiqueta: 'HCO₃⁻', unidad: 'mEq/L', min: 2, max: 55, gasometria: true },
  be: { etiqueta: 'Exceso de base', unidad: 'mEq/L', min: -40, max: 40, gasometria: true },
  sao2: { etiqueta: 'SaO₂', unidad: '%', min: 30, max: 100, gasometria: true },
  spo2: { etiqueta: 'SpO₂', unidad: '%', min: 30, max: 100, gasometria: true },
  hb: { etiqueta: 'Hemoglobina', unidad: 'g/dL', min: 3, max: 22, gasometria: true },
  hct: { etiqueta: 'Hematocrito', unidad: '%', min: 10, max: 70, gasometria: true },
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
    if (/k\s*pa/i.test(crudo)) v = Math.round(v * 7.50062);
  }
  if (clave === 'hb' && v > 25) v = Math.round((v / 10) * 10) / 10;
  if (clave === 'vt' && v < 15) v = Math.round(v * 1000);
  if (clave === 'fio2' && v <= 1) v = Math.round(v * 100);
  if (clave === 'flujo' && v <= 3) v = Math.round(v * 60);
  return v;
}

export function detectarTipo(campos) {
  const nGas = Object.keys(campos).filter((k) => CAMPOS[k].gasometria).length;
  const nMon = Object.keys(campos).filter((k) => CAMPOS[k].monitor && !CAMPOS[k].gasometria).length;
  return nMon >= 2 || (nMon > nGas) ? 'monitor' : 'gasometria';
}

// Alias compactos para cabeceras de tabla del tipo:
//   pH   PaCO2   PaO2   HCO3   BE
//   7,31  42      78     21,5  -4,2
const normalizarToken = (t) => String(t || '')
  .toLowerCase()
  .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (d) => String(d.charCodeAt(0) - 0x2080))
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (d) => String(d.charCodeAt(0) - 0x2070))
  .replace(/⁺/g, '+')
  .replace(/⁻/g, '-')
  .replace(/[áàä]/g, 'a')
  .replace(/[éèë]/g, 'e')
  .replace(/[íìï]/g, 'i')
  .replace(/[óòö]/g, 'o')
  .replace(/[úùü]/g, 'u')
  .replace(/[^a-z0-9+-]/g, '');

const ALIAS_TABLA = {
  ph: ['ph'],
  pao2: ['pao2', 'po2', 'pao2t'],
  paco2: ['paco2', 'pco2', 'paco2t'],
  hco3: ['hco3', 'hco3-', 'chco3', 'chco3-', 'chco3p', 'hco3p', 'hco3std', 'hco3act', 'bicarbonato', 'bicarb'],
  be: ['be', 'beecf', 'sbe', 'beb', 'be(b)', 'baseexcess', 'excesodebase', 'deficitdebase', 'bd', 'eb'],
  sao2: ['sao2', 'so2', 'sato2', 'sao2c'],
  spo2: ['spo2', 'sat', 'spo2c', 'sato2', 'o2sat'],
  hb: ['hb', 'hgb', 'cthb', 'thb', 'sphb', 'hemoglobina'],
  hct: ['hct', 'hto', 'hctc', 'hematocrito', 'pcv'],
  na: ['na', 'na+', 'cna', 'cna+', 'sodio'],
  k: ['k', 'k+', 'ck', 'ck+', 'potasio'],
  cl: ['cl', 'cl-', 'ccl', 'ccl-', 'cloro', 'chloride'],
  ca: ['ca', 'ca2+', 'ca++', 'ica', 'ca+2', 'calcio', 'calcium'],
  lactato: ['lactato', 'lactate', 'lact', 'lac'],
  fio2: ['fio2', 'fio2', 'f102'],
  peep: ['peep'],
  pmedia: ['pmedia', 'pmean', 'pm'],
  pplat: ['pplat', 'pmeseta', 'pplateau'],
  ppico: ['ppico', 'ppeak', 'pip'],
  vt: ['vt', 'vte', 'vti', 'vtcorr', 'volcorriente'],
  fr: ['fr', 'rr', 'rpm', 'resp', 'fresp'],
  flujo: ['flujo', 'flow', 'fl'],
  etco2: ['etco2', 'petco2', 'etco2', 'co2esp'],
};

const CLAVE_TABLA = new Map();
for (const [clave, alias] of Object.entries(ALIAS_TABLA)) {
  for (const a of alias) CLAVE_TABLA.set(a, clave);
}

const NUM_TABLA = /^([-+]?\d+(?:[.,]\d+)?)(?:%|mmHg|kPa|cmH2O|cmH₂O)?$/i;

function parsearTabla(texto) {
  const lineas = String(texto || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const campos = {};
  for (let i = 0; i < lineas.length; i++) {
    const tokens = lineas[i].split(/\s+/);
    const etiquetas = [];
    for (const t of tokens) {
      const clave = CLAVE_TABLA.get(normalizarToken(t));
      if (clave) etiquetas.push(clave);
    }
    if (etiquetas.length < 2) continue;
    // Si la propia línea ya trae más números que etiquetas, no es cabecera.
    if (tokens.filter((t) => NUM_TABLA.test(t)).length >= etiquetas.length) continue;

    const numeros = [];
    for (let j = i + 1; j < Math.min(lineas.length, i + 5) && numeros.length < etiquetas.length; j++) {
      const toks = lineas[j].split(/\s+/);
      const nEtiquetas = toks.filter((t) => CLAVE_TABLA.has(normalizarToken(t))).length;
      if (nEtiquetas >= 2 && numeros.length === 0) break; // otra cabecera seguida
      for (const t of toks) {
        const m = t.match(NUM_TABLA);
        if (m) numeros.push(num(m[1]));
      }
    }
    if (numeros.length < etiquetas.length) continue;
    etiquetas.forEach((clave, idx) => {
      if (!(clave in campos)) campos[clave] = numeros[idx];
    });
  }
  return campos;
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

  // Respaldo para impresiones con cabecera de etiquetas y fila de valores.
  const tabla = parsearTabla(texto);
  for (const [clave, bruto] of Object.entries(tabla)) {
    if (campos[clave]) continue;
    const valor = normalizar(clave, bruto, String(bruto));
    if (!Number.isFinite(valor)) continue;
    const alerta = dentro(clave, valor) ? null : 'fuera de rango';
    campos[clave] = { valor, crudo: String(bruto), alerta };
  }

  return { tipo: detectarTipo(campos), texto, campos };
}

// Fusiona varias lecturas OCR (distintas variantes de imagen/segmentación).
// Prioriza la lectura con más campos válidos y completa huecos con las demás;
// descarta valores fuera de rango que solo aparezcan en lecturas secundarias.
export function fusionarParses(lecturas = []) {
  const validas = (lecturas || []).filter((l) => l && l.campos && typeof l.campos === 'object');
  if (!validas.length) return { tipo: 'gasometria', texto: '', campos: {} };

  const puntuar = (l) => {
    const cs = Object.values(l.campos);
    return cs.filter((c) => !c.alerta).length * 2 + cs.length;
  };
  const orden = [...validas].sort((a, b) => puntuar(b) - puntuar(a));
  const campos = {};

  orden.forEach((lectura, idx) => {
    for (const [clave, campo] of Object.entries(lectura.campos)) {
      if (!CAMPOS[clave] || !campo || !Number.isFinite(Number(campo.valor))) continue;
      const actual = campos[clave];
      if (!actual) {
        if (idx === 0 || !campo.alerta) campos[clave] = campo;
      } else if (actual.alerta && !campo.alerta) {
        campos[clave] = campo;
      }
    }
  });

  // Texto visible: líneas únicas de todas las pasadas para depuración.
  const vistas = new Set();
  const lineas = [];
  for (const lectura of orden) {
    for (const linea of String(lectura.texto || '').split('\n')) {
      const t = linea.trim();
      if (!t) continue;
      const clave = t.toLowerCase().replace(/\s+/g, ' ');
      if (vistas.has(clave)) continue;
      vistas.add(clave);
      lineas.push(t);
    }
  }

  return { tipo: detectarTipo(campos), campos, texto: lineas.join('\n') };
}
