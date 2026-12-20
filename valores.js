// Tablas de valores de referencia por calculadora.
// Solo se incluyen umbrales ya usados por formulas.js y respaldados por las
// referencias citadas en referencias.js. La app resalta la fila cuyo nivel
// coincide con el resultado cuando hay una única coincidencia; en niveles
// repetidos se desempata con `prueba(valor)` si la fila la define.

export const TABLAS_REFERENCIA = {
  io: {
    columnas: ['IO', 'Interpretación'],
    filas: [
      { rango: '< 4', texto: 'Sin criterio de SDRA', nivel: 'ok' },
      { rango: '4–7,9', texto: 'SDRA leve', nivel: 'leve' },
      { rango: '8–15,9', texto: 'SDRA moderado', nivel: 'moderado' },
      { rango: '≥ 16', texto: 'SDRA severo', nivel: 'severo' },
    ],
  },
  iso: {
    columnas: ['ISO', 'Interpretación'],
    filas: [
      { rango: '< 5', texto: 'Sin criterio de SDRA', nivel: 'ok' },
      { rango: '5–7,4', texto: 'SDRA leve', nivel: 'leve' },
      { rango: '7,5–12,2', texto: 'SDRA moderado', nivel: 'moderado' },
      { rango: '≥ 12,3', texto: 'SDRA severo', nivel: 'severo' },
    ],
  },
  pafi: {
    columnas: ['PaO₂/FiO₂', 'Interpretación'],
    filas: [
      { rango: '> 300', texto: 'Oxigenación conservada', nivel: 'ok' },
      { rango: '201–300', texto: 'SDRA leve', nivel: 'leve' },
      { rango: '101–200', texto: 'SDRA moderado', nivel: 'moderado' },
      { rango: '≤ 100', texto: 'SDRA severo', nivel: 'severo' },
    ],
  },
  safi: {
    columnas: ['SpO₂/FiO₂', 'Interpretación'],
    filas: [
      { rango: '> 264', texto: 'Equivalente a PaO₂/FiO₂ > 300', nivel: 'ok' },
      { rango: '177–264', texto: 'SDRA leve', nivel: 'leve' },
      { rango: '89–176', texto: 'SDRA moderado', nivel: 'moderado' },
      { rango: '≤ 88', texto: 'SDRA severo', nivel: 'severo' },
    ],
  },
  'gradiente-aa': {
    columnas: ['Gradiente A-a', 'Interpretación'],
    filas: [
      { rango: '≤ 15 mmHg', texto: 'Gradiente normal: la hipoxemia apunta a hipoventilación', nivel: 'ok' },
      { rango: '15,1–30 mmHg', texto: 'Gradiente elevado leve', nivel: 'leve' },
      { rango: '30,1–60 mmHg', texto: 'Gradiente elevado moderado', nivel: 'moderado' },
      { rango: '> 60 mmHg', texto: 'Gradiente muy elevado: alteración V/Q, cortocircuito o difusión', nivel: 'severo' },
    ],
  },
  o2er: {
    columnas: ['O₂ER', 'Interpretación'],
    filas: [
      { rango: '< 15 %', texto: 'Extracción baja: valorar DO₂ y consumo', nivel: 'leve' },
      { rango: '15–30 %', texto: 'Rango habitual', nivel: 'ok' },
      { rango: '> 30 %', texto: 'Extracción aumentada: valorar hipoperfusión o anemia', nivel: 'moderado' },
    ],
  },
  shunt: {
    columnas: ['Qs/Qt', 'Interpretación'],
    filas: [
      { rango: '< 10 %', texto: 'Fisiológico', nivel: 'ok' },
      { rango: '10–20 %', texto: 'Shunt aumentado', nivel: 'moderado' },
      { rango: '> 20 %', texto: 'Shunt elevado', nivel: 'severo' },
    ],
  },
  cst: {
    columnas: ['Compliance estática', 'Interpretación'],
    filas: [
      { rango: '< 20 ml/cmH₂O', texto: 'Muy baja: pulmón rígido', nivel: 'severo' },
      { rango: '20–39,9 ml/cmH₂O', texto: 'Reducida', nivel: 'moderado' },
      { rango: '≥ 40 ml/cmH₂O', texto: 'Conservada', nivel: 'ok' },
    ],
  },
  'cst-peso': {
    columnas: ['Cst/kg', 'Interpretación'],
    filas: [
      { rango: '< 0,5 ml/cmH₂O/kg', texto: 'Muy baja', nivel: 'severo' },
      { rango: '0,5–0,79 ml/cmH₂O/kg', texto: 'Reducida', nivel: 'moderado' },
      { rango: '≥ 0,8 ml/cmH₂O/kg', texto: 'Conservada', nivel: 'ok' },
    ],
  },
  dp: {
    columnas: ['ΔP', 'Interpretación'],
    filas: [
      { rango: '≤ 15 cmH₂O', texto: 'Rango protector', nivel: 'ok' },
      { rango: '15,1–20 cmH₂O', texto: 'Elevada: riesgo de VILI', nivel: 'moderado' },
      { rango: '> 20 cmH₂O', texto: 'Muy elevada: riesgo alto de VILI', nivel: 'severo' },
    ],
  },
  'dp-vt': {
    columnas: ['ΔP', 'Interpretación'],
    filas: [
      { rango: '≤ 15 cmH₂O', texto: 'Rango protector', nivel: 'ok' },
      { rango: '> 15 cmH₂O', texto: 'Elevada', nivel: 'moderado' },
    ],
  },
  raw: {
    columnas: ['Raw', 'Interpretación'],
    filas: [
      { rango: '≤ 15 cmH₂O/L/s', texto: 'Dentro de rango', nivel: 'ok' },
      { rango: '> 15 cmH₂O/L/s', texto: 'Elevada (incluye el tubo)', nivel: 'moderado' },
    ],
  },
  mp: {
    columnas: ['Potencia mecánica', 'Interpretación'],
    filas: [
      { rango: '≤ 17 J/min', texto: 'Dentro de rango', nivel: 'ok' },
      { rango: '> 17 J/min', texto: 'Elevada', nivel: 'moderado' },
    ],
  },
  vr: {
    columnas: ['Ventilatory Ratio', 'Interpretación'],
    filas: [
      { rango: '< 1,5', texto: 'Eficiencia ventilatoria conservada', nivel: 'ok' },
      { rango: '1,5–< 2', texto: 'Elevado', nivel: 'moderado' },
      { rango: '≥ 2', texto: 'Muy elevado: peor pronóstico', nivel: 'severo' },
    ],
  },
  vdt: {
    columnas: ['AVDSf', 'Interpretación'],
    filas: [
      { rango: '< 0,30', texto: 'Normal', nivel: 'ok' },
      { rango: '0,30–< 0,50', texto: 'Aumentada', nivel: 'moderado', prueba: (v) => v >= 0.3 && v < 0.5 },
      { rango: '0,50–< 0,60', texto: 'Elevada', nivel: 'moderado', prueba: (v) => v >= 0.5 && v < 0.6 },
      { rango: '≥ 0,60', texto: 'Muy elevada: asociada a mayor mortalidad pediátrica', nivel: 'severo' },
    ],
  },
  'yang-tobin': {
    columnas: ['f/Vt', 'Interpretación'],
    filas: [
      { rango: '< 105 rpm/L', texto: 'Favorable para destete', nivel: 'ok' },
      { rango: '105–129 rpm/L', texto: 'Zona límite', nivel: 'moderado' },
      { rango: '≥ 130 rpm/L', texto: 'Desfavorable para destete', nivel: 'severo' },
    ],
  },
  crop: {
    columnas: ['CROP', 'Interpretación'],
    filas: [
      { rango: '≥ 13', texto: 'Destete favorable (adultos; no validado en niños)', nivel: 'ok' },
      { rango: '< 13', texto: 'Asociado a fallo de destete (adultos; no validado en niños)', nivel: 'moderado' },
    ],
  },
  pimax: {
    columnas: ['PImax', 'Interpretación'],
    filas: [
      { rango: 'Mujeres ≥ 62 · Hombres ≥ 83 cmH₂O', texto: 'Fuerza inspiratoria conservada', nivel: 'ok' },
      { rango: 'Mujeres < 62 · Hombres < 83 cmH₂O', texto: 'Debilidad muscular inspiratoria', nivel: 'severo' },
    ],
  },
  pemax: {
    columnas: ['PEmax', 'Interpretación'],
    filas: [
      { rango: 'Mujeres ≥ 81 · Hombres ≥ 109 cmH₂O', texto: 'Fuerza espiratoria conservada', nivel: 'ok' },
      { rango: 'Mujeres < 81 · Hombres < 109 cmH₂O', texto: 'Debilidad muscular espiratoria', nivel: 'severo' },
    ],
  },
  'anion-gap': {
    columnas: ['Anion gap', 'Interpretación'],
    filas: [
      { rango: '< 8 mEq/L', texto: 'Bajo', nivel: 'leve' },
      { rango: '8–12 mEq/L', texto: 'Normal', nivel: 'ok' },
      { rango: '> 12 mEq/L', texto: 'Elevado', nivel: 'moderado' },
    ],
  },
  'delta-delta': {
    columnas: ['Δ/Δ', 'Interpretación'],
    filas: [
      { rango: '< 1', texto: 'Trastorno hiperclorémico predominante', nivel: 'leve' },
      { rango: '1–2', texto: 'Acidosis con gap puro', nivel: 'ok' },
      { rango: '> 2', texto: 'Componente adicional de alcalosis metabólica', nivel: 'moderado' },
    ],
  },
  'ag-albumina': {
    columnas: ['AG corregido', 'Interpretación'],
    filas: [
      { rango: '< 8 mEq/L', texto: 'Bajo', nivel: 'leve' },
      { rango: '8–12 mEq/L', texto: 'Normal', nivel: 'ok' },
      { rango: '> 12 mEq/L', texto: 'Elevado', nivel: 'moderado' },
    ],
  },
  'osm-gap': {
    columnas: ['Brecha osmolar', 'Interpretación'],
    filas: [
      { rango: '< 10 mOsm/kg', texto: 'Normal', nivel: 'ok' },
      { rango: '10–20 mOsm/kg', texto: 'Elevada: valorar tóxicos o cetoacidosis', nivel: 'leve' },
      { rango: '> 20 mOsm/kg', texto: 'Muy elevada', nivel: 'moderado' },
    ],
  },
  uag: {
    columnas: ['UAG', 'Interpretación'],
    filas: [
      { rango: '≤ 0 mEq/L', texto: 'Excreción de NH₄⁺ conservada (p. ej. diarrea)', nivel: 'ok' },
      { rango: '> 0 mEq/L', texto: 'Sugiere acidosis tubular renal u otra alteración de la excreción ácida', nivel: 'moderado' },
    ],
  },
  osmolalidad: {
    columnas: ['Osmolalidad', 'Interpretación'],
    filas: [
      { rango: '< 275 mOsm/kg', texto: 'Hipoosmolalidad', nivel: 'moderado' },
      { rango: '275–295 mOsm/kg', texto: 'Normal', nivel: 'ok' },
      { rango: '> 295 mOsm/kg', texto: 'Hiperosmolalidad', nivel: 'severo' },
    ],
  },
  schwartz: {
    columnas: ['TFGe', 'Interpretación'],
    filas: [
      { rango: '≥ 90 mL/min/1,73 m²', texto: 'Normal', nivel: 'ok' },
      { rango: '60–89 mL/min/1,73 m²', texto: 'Levemente disminuida', nivel: 'leve' },
      { rango: '30–59 mL/min/1,73 m²', texto: 'Moderadamente disminuida', nivel: 'moderado' },
      { rango: '15–29 mL/min/1,73 m²', texto: 'Gravemente disminuida', nivel: 'severo', prueba: (v) => v >= 15 },
      { rango: '< 15 mL/min/1,73 m²', texto: 'Fallo renal', nivel: 'severo', prueba: (v) => v < 15 },
    ],
  },
  diuresis: {
    columnas: ['Diuresis', 'Interpretación'],
    filas: [
      { rango: '0 mL/kg/h', texto: 'Anuria', nivel: 'severo', prueba: (v) => v === 0 },
      { rango: '< 0,5 mL/kg/h', texto: 'Oliguria grave / criterio KDIGO', nivel: 'severo', prueba: (v) => v > 0 && v < 0.5 },
      { rango: '0,5–< 1 mL/kg/h', texto: 'Oliguria', nivel: 'moderado' },
      { rango: '≥ 1 mL/kg/h', texto: 'Conservada', nivel: 'ok' },
    ],
    nota: 'En neonatos los umbrales son distintos; interpretar según edad y contexto.',
  },
  gir: {
    columnas: ['GIR', 'Interpretación'],
    filas: [
      { rango: '< 4 mg/kg/min', texto: 'Aporte bajo', nivel: 'moderado', prueba: (v) => v < 4 },
      { rango: '4–8 mg/kg/min', texto: 'Aporte habitual', nivel: 'ok' },
      { rango: '8,1–12 mg/kg/min', texto: 'Aporte alto', nivel: 'moderado', prueba: (v) => v > 8 && v <= 12 },
      { rango: '> 12 mg/kg/min', texto: 'Muy alto: riesgo de hiperglucemia', nivel: 'severo' },
    ],
  },
  'agua-libre': {
    columnas: ['Na⁺ sérico', 'Interpretación'],
    filas: [
      { rango: '≤ 140 mEq/L', texto: 'Sin déficit de agua libre', nivel: 'ok' },
      { rango: '141–149,9 mEq/L', texto: 'Hipernatremia leve', nivel: 'moderado', prueba: (v) => v > 140 && v < 150 },
      { rango: '150–159,9 mEq/L', texto: 'Hipernatremia moderada', nivel: 'moderado', prueba: (v) => v >= 150 && v < 160 },
      { rango: '≥ 160 mEq/L', texto: 'Hipernatremia grave', nivel: 'severo' },
    ],
    nota: 'TBW: 0,6 niño · 0,7 lactante · 0,5 adulto. Reponer en ≥ 48 h y descender el Na ≤ 0,5 mmol/L/h.',
  },
  calcio: {
    columnas: ['Calcio corregido', 'Interpretación'],
    filas: [
      { rango: '< 8,5 mg/dL', texto: 'Hipocalcemia corregida', nivel: 'severo', prueba: (v) => v < 8.5 },
      { rango: '8,5–10,5 mg/dL', texto: 'Normal', nivel: 'ok' },
      { rango: '> 10,5 mg/dL', texto: 'Hipercalcemia corregida', nivel: 'severo', prueba: (v) => v > 10.5 },
    ],
    nota: 'Fórmula derivada en adultos; preferir calcio ionizado en niños y pacientes críticos.',
  },
  qtc: {
    columnas: ['QTc (Bazett)', 'Interpretación'],
    filas: [
      { rango: '< 440 ms', texto: 'Normal', nivel: 'ok' },
      { rango: '440–459 ms', texto: 'Límite', nivel: 'leve' },
      { rango: '460–499 ms', texto: 'Prolongado', nivel: 'moderado' },
      { rango: '≥ 500 ms', texto: 'Muy prolongado: riesgo de torsadés', nivel: 'severo' },
    ],
    nota: 'Bazett sobreestima el QTc en taquicardia; revisar también Fridericia.',
  },
  vis: {
    columnas: ['VIS', 'Interpretación'],
    filas: [
      { rango: '< 10', texto: 'Soporte vasoactivo escaso', nivel: 'ok' },
      { rango: '10–20', texto: 'Intermedio', nivel: 'moderado' },
      { rango: '> 20', texto: 'Alto: mayor morbimortalidad', nivel: 'severo' },
    ],
  },
  sipa: {
    columnas: ['Edad', 'Umbral'],
    filas: [
      { rango: '4–6 años', texto: 'Normal ≤ 1,22 · elevado > 1,22' },
      { rango: '7–12 años', texto: 'Normal ≤ 1,00 · elevado > 1,00' },
      { rango: '13–16 años', texto: 'Normal ≤ 0,90 · elevado > 0,90' },
      { rango: '< 4 o > 16 años', texto: 'Sin umbral validado' },
    ],
  },
  tal: {
    columnas: ['Tal modificada', 'Interpretación'],
    filas: [
      { rango: '0–4', texto: 'Bronquiolitis leve', nivel: 'leve' },
      { rango: '5–8', texto: 'Bronquiolitis moderada', nivel: 'moderado' },
      { rango: '9–12', texto: 'Bronquiolitis grave', nivel: 'severo' },
    ],
  },
  westley: {
    columnas: ['Westley', 'Interpretación'],
    filas: [
      { rango: '≤ 2', texto: 'Crup leve', nivel: 'leve' },
      { rango: '3–5', texto: 'Crup moderado', nivel: 'moderado' },
      { rango: '6–11', texto: 'Crup grave', nivel: 'severo', prueba: (v) => v >= 6 && v <= 11 },
      { rango: '≥ 12', texto: 'Fallo inminente: asegurar la vía aérea', nivel: 'severo', prueba: (v) => v >= 12 },
    ],
  },
  silverman: {
    columnas: ['Silverman-Andersen', 'Interpretación'],
    filas: [
      { rango: '0–3', texto: 'Distrés leve', nivel: 'leve' },
      { rango: '4–6', texto: 'Distrés moderado', nivel: 'moderado' },
      { rango: '7–10', texto: 'Distrés grave', nivel: 'severo' },
    ],
  },
  pram: {
    columnas: ['PRAM', 'Interpretación'],
    filas: [
      { rango: '0–3', texto: 'Leve', nivel: 'leve' },
      { rango: '4–7', texto: 'Moderado', nivel: 'moderado' },
      { rango: '8–12', texto: 'Grave', nivel: 'severo' },
    ],
  },
  gcs: {
    columnas: ['GCS pediátrica', 'Interpretación'],
    filas: [
      { rango: '13–15', texto: 'Leve', nivel: 'leve' },
      { rango: '9–12', texto: 'Moderada', nivel: 'moderado' },
      { rango: '≤ 8', texto: 'Grave: valorar vía aérea', nivel: 'severo' },
    ],
  },
  pelod2: {
    columnas: ['PELOD-2', 'Mortalidad estimada'],
    filas: [
      { rango: '0–7', texto: '< 5 % · disfunción multiorgánica baja', nivel: 'ok' },
      { rango: '8–12', texto: '5–30 % · intermedia', nivel: 'moderado' },
      { rango: '13–33', texto: '≥ 30 % · alta', nivel: 'severo' },
    ],
    nota: 'logit = −6,61 + 0,47 × score. Puntuación máxima 33.',
  },
  phoenix: {
    columnas: ['Phoenix', 'Interpretación'],
    filas: [
      { rango: '0–1', texto: 'No cumple criterios de sepsis', nivel: 'ok' },
      { rango: '≥ 2 con cardiovascular 0', texto: 'Sepsis sin shock séptico', nivel: 'moderado' },
      { rango: '≥ 2 con cardiovascular > 0', texto: 'Shock séptico', nivel: 'severo' },
    ],
    nota: 'Máximos: respiratorio 3, cardiovascular 6, coagulación 2, neurológico 2.',
  },
  psofa: {
    columnas: ['pSOFA', 'Interpretación'],
    filas: [
      { rango: '< 8', texto: 'Disfunción multiorgánica baja', nivel: 'ok' },
      { rango: '8–11', texto: 'Intermedia', nivel: 'moderado' },
      { rango: '≥ 12', texto: 'Alta: disfunción multiorgánica grave', nivel: 'severo' },
    ],
  },
  flacc: {
    columnas: ['FLACC', 'Interpretación'],
    filas: [
      { rango: '0–3', texto: 'Dolor leve', nivel: 'leve' },
      { rango: '4–6', texto: 'Dolor moderado', nivel: 'moderado' },
      { rango: '7–10', texto: 'Dolor grave', nivel: 'severo' },
    ],
  },
  capd: {
    columnas: ['CAPD', 'Interpretación'],
    filas: [
      { rango: '< 9', texto: 'Negativo', nivel: 'ok' },
      { rango: '≥ 9', texto: 'Positivo: probable delirio pediátrico', nivel: 'severo' },
    ],
  },
  wat1: {
    columnas: ['WAT-1', 'Interpretación'],
    filas: [
      { rango: '< 3', texto: 'Sin signos de abstinencia', nivel: 'ok' },
      { rango: '3–4', texto: 'Posible síndrome de abstinencia', nivel: 'moderado' },
      { rango: '≥ 5', texto: 'Síndrome de abstinencia significativo', nivel: 'severo' },
    ],
  },
  bradenq: {
    columnas: ['Braden Q', 'Interpretación'],
    filas: [
      { rango: '≤ 16', texto: 'Riesgo de úlcera por presión: medidas preventivas', nivel: 'severo' },
      { rango: '17–20', texto: 'Riesgo intermedio', nivel: 'moderado' },
      { rango: '≥ 21', texto: 'Riesgo bajo', nivel: 'ok' },
    ],
  },
  ppc: {
    columnas: ['Edad', 'Objetivo PPC / umbral de PIC'],
    filas: [
      { rango: 'Neonato pretérmino', texto: 'PPC ≥ 30 mmHg · PIC asumida 15 mmHg' },
      { rango: 'Neonato a término', texto: 'PPC ≥ 40 mmHg · PIC asumida 15 mmHg' },
      { rango: '< 1 año', texto: 'PPC ≥ 40 mmHg · PIC asumida 15 mmHg' },
      { rango: '1–2 años', texto: 'PPC ≥ 45 mmHg · PIC asumida 18 mmHg' },
      { rango: '3–4 años', texto: 'PPC ≥ 50 mmHg · PIC asumida 18 mmHg' },
      { rango: '5–6 años', texto: 'PPC ≥ 55 mmHg · PIC asumida 18 mmHg' },
      { rango: '7–10 años', texto: 'PPC ≥ 60 mmHg · PIC asumida 18 mmHg' },
      { rango: '11–15 años', texto: 'PPC ≥ 65 mmHg · PIC asumida 20 mmHg' },
      { rango: '> 15 años / adulto', texto: 'PPC ≥ 70 mmHg · PIC asumida 20 mmHg' },
    ],
    nota: 'Objetivos de la tabla del PDF; la evidencia pediátrica de TCE grave propone otros umbrales (40/30 en 0–5 años, 50/35 en 6–11 y 60/50 en ≥ 12) y recomienda individualizar.',
  },
  hfov: {
    columnas: ['Peso', 'Frecuencia inicial orientativa'],
    filas: [
      { rango: '≤ 12 kg', texto: '10 Hz · bias flow 20–30 L/min' },
      { rango: '13–20 kg', texto: '8 Hz · bias flow 20–30 L/min' },
      { rango: '21–30 kg', texto: '6–7 Hz · bias flow 30–40 L/min' },
      { rango: '> 30 kg', texto: '5 Hz · bias flow 30–40 L/min (mínimo 20)' },
    ],
    nota: 'Frecuencia orientativa del PDF; % inspiratorio 33 %. Individualizar según fisiología, reclutamiento y PaCO₂.',
  },
  'tiempos-ventilatorios': {
    columnas: ['Grupo de edad', 'Ti orientativo'],
    filas: [
      { rango: 'Neonato', texto: '0,2–0,8 s' },
      { rango: 'Pediátrico', texto: '0,6–1,2 s' },
      { rango: 'Adulto', texto: '0,8–1,6 s' },
    ],
    nota: 'CR = 60 / FR; Ti = CR / divisor (1:2 → 3; 1:2,5 → 3,5; 1:3 → 4); Te = CR − Ti.',
  },
  'volumen-sanguineo': {
    columnas: ['Grupo de edad', 'Volumen sanguíneo'],
    filas: [
      { rango: 'Prematuro', texto: '90 mL/kg (PDF 90–105)' },
      { rango: 'RN a término', texto: '85 mL/kg (revisión 80–90)' },
      { rango: '> 1 mes', texto: '75 mL/kg' },
      { rango: '> 1 año', texto: '70 mL/kg (PDF 65–75; revisión 70)' },
    ],
  },
  fena: {
    columnas: ['FeNa', 'Interpretación'],
    filas: [
      { rango: '< 1 %', texto: 'Sugiere avidez renal de sodio (prerrenal/hipovolemia); diuréticos y nefropatías pierde-sal reducen su valor' },
      { rango: '≥ 1 %', texto: 'Sugiere pérdida renal de sodio o lesión tubular; los neonatos tienen valores basales más altos' },
    ],
    nota: 'No sustituye la valoración del volumen ni la respuesta a fluidos; en el PDF la razón aparece invertida.',
  },
  fek: {
    columnas: ['FEK', 'Interpretación'],
    filas: [
      { rango: '< 4 %', texto: 'Excreción renal baja; en hipopotasemia sugiere causa extrarrenal', nivel: 'moderado', prueba: (v) => v < 4 },
      { rango: '4–16 %', texto: 'Rango descrito en sujetos sanos (adultos)', nivel: 'ok', prueba: (v) => v >= 4 && v <= 16 },
      { rango: '> 16 %', texto: 'Excreción renal elevada; en hipopotasemia apoya pérdida renal', nivel: 'moderado', prueba: (v) => v > 16 },
    ],
    nota: 'Intervalos derivados de adultos; no hay un corte pediátrico específico validado.',
  },
  upcr: {
    columnas: ['UPCR (mg/mg)', 'Interpretación'],
    filas: [
      { rango: '≤ 0,2', texto: 'Normal en muestra aislada', nivel: 'ok' },
      { rango: '> 0,2–< 2', texto: 'Proteinuria clínica no nefrótica; confirmar', nivel: 'moderado' },
      { rango: '≥ 2', texto: 'Rango nefrótico (equivalente a > 40 mg/m²/h)', nivel: 'severo' },
    ],
  },
  'proteinuria-superficie': {
    columnas: ['Proteinuria', 'Interpretación'],
    filas: [
      { rango: '< 4 mg/m²/h', texto: 'Normal', nivel: 'ok' },
      { rango: '4–< 40 mg/m²/h', texto: 'Proteinuria significativa, no nefrótica', nivel: 'moderado' },
      { rango: '≥ 40 mg/m²/h', texto: 'Rango nefrótico', nivel: 'severo' },
    ],
  },
  'capacidad-vesical': {
    columnas: ['Edad', 'Fórmula de capacidad esperada'],
    filas: [
      { rango: '< 1 año', texto: '2,5 × edad (meses) + 38 mL (Holmdahl)' },
      { rango: '≥ 1 año', texto: '(edad en años + 2) × 30 mL (Koff)' },
    ],
  },
  parkland: {
    columnas: ['Edad y SCQ', 'Conducta orientativa'],
    filas: [
      { rango: '< 2 años', texto: 'Restituir si SCQ > 15 %; si no, solo Holliday-Segar' },
      { rango: '≥ 2 años', texto: 'Restituir si SCQ > 20 %; si no, solo Holliday-Segar' },
      { rango: 'SCQ > 50 %', texto: 'La tabla del PDF limita el cálculo al 50 % de SCQ' },
    ],
    nota: 'Día 1: 3 mL/kg/% SCQ (½ en 8 h y ½ en 16 h); día 2: 2,25 mL/kg/% SCQ; mantenimiento con Holliday-Segar. Sin KCl en las primeras 24 h.',
  },
  npt: {
    columnas: ['Macronutriente / relación', 'Rango orientativo'],
    filas: [
      { rango: 'Carbohidratos', texto: '50–55 % de kcal · 3,4 kcal/g' },
      { rango: 'Proteínas', texto: '10–15 % de kcal · 4 kcal/g' },
      { rango: 'Lípidos', texto: '30–35 % de kcal · 9,5 kcal/g' },
      { rango: 'Kcal no proteicas/g N', texto: '150–200' },
      { rango: 'RCP', texto: '20–25 kcal/g de proteína' },
    ],
    nota: 'Herramienta orientativa; individualizar según edad, patología y guías ESPGHAN/ESPEN/ESPR/CSPEN. No es una prescripción.',
  },
  'requerimientos-np': {
    columnas: ['Edad / parámetro', 'Requerimiento orientativo'],
    filas: [
      { rango: 'Líquidos RN–2 meses', texto: '120–150 mL/kg/día (máx. 180)' },
      { rango: 'Líquidos 1–2 años', texto: '80–120 mL/kg/día (máx. 150)' },
      { rango: 'Líquidos 3–5 años', texto: '80–100 mL/kg/día' },
      { rango: 'Líquidos 6–12 años', texto: '60–80 mL/kg/día' },
      { rango: 'Líquidos 13–18 años', texto: '50–70 mL/kg/día' },
      { rango: 'Energía 0–1 año', texto: 'Aguda 45–50 · estabilidad 60–65 · recuperación 75–85 kcal/kg/día' },
      { rango: 'Energía 1–7 años', texto: 'Aguda 40–45 · estabilidad 55–60 · recuperación 65–75 kcal/kg/día' },
      { rango: 'Energía 7–12 años', texto: 'Aguda 30–40 · estabilidad 40–55 · recuperación 55–65 kcal/kg/día' },
      { rango: 'Energía 12–18 años', texto: 'Aguda 20–30 · estabilidad 25–40 · recuperación 30–55 kcal/kg/día' },
      { rango: 'Techo de energía', texto: '2.250 kcal/día' },
      { rango: 'Aminoácidos', texto: 'RN 1,5–3 · 1 mes–3 años 1–2,5 · 3–18 años 1–2 g/kg/día; máx. 110 g/día' },
      { rango: 'Lípidos', texto: 'Lactante 2,5–3 (máx. 4) · niño 2–3 g/kg/día; inicio 0,5–1 y progresión 0,5–1; máx. 80 g/día' },
      { rango: 'Glucosa', texto: 'Por peso y fase: 0,7–14 g/kg/día; GIR 0,5–10 mg/kg/min; máx. 250 g/día' },
    ],
    nota: 'Resumen de las tablas 2.1 y 2.3–2.6/2.8 de la Guía de Nutrición Pediátrica Hospitalaria (Vall d’Hebron, 5.ª ed.). No sustituye el cálculo individualizado ni cubre protocolos específicos de prematuros.',
  },
  'electrolitos-np': {
    columnas: ['Electrolito / edad', 'Requerimiento orientativo'],
    filas: [
      { rango: 'Na y Cl (lactante > 1 mes–18 años)', texto: '2–3 mEq/kg/día' },
      { rango: 'K', texto: '1–3 mEq/kg/día' },
      { rango: 'Ca < 6 meses', texto: '1,6–3 mEq/kg/día (0,8–1,5 mmol/kg/día)' },
      { rango: 'Ca 7–12 meses', texto: '1 mEq/kg/día (0,5 mmol/kg/día)' },
      { rango: 'Ca 1–18 años', texto: '0,5–0,8 mEq/kg/día (0,25–0,4 mmol/kg/día)' },
      { rango: 'P < 6 meses', texto: '0,7–1,3 mmol/kg/día' },
      { rango: 'P 7–12 meses', texto: '0,5 mmol/kg/día' },
      { rango: 'P 1–18 años', texto: '0,2–0,7 mmol/kg/día' },
      { rango: 'Mg < 6 meses', texto: '0,2–0,4 mEq/kg/día (0,1–0,2 mmol/kg/día)' },
      { rango: 'Mg 7–12 meses', texto: '0,3 mEq/kg/día (0,15 mmol/kg/día)' },
      { rango: 'Mg 1–18 años', texto: '0,2 mEq/kg/día (0,1 mmol/kg/día)' },
    ],
    nota: 'Tablas 2.9 y 2.11. Ajustar a iones séricos, pérdidas digestivas y estado ácido-base; vigilar la precipitación calcio-fósforo y usar acetato si hay acidosis.',
  },
  'mezcla-np': {
    columnas: ['Concepto', 'Valor / límite'],
    filas: [
      { rango: 'Proteínas', texto: '4 kcal/g · nitrógeno = proteínas / 6,25' },
      { rango: 'Glucosa', texto: '3,4 kcal/g · osmolaridad estimada ≈ 55,5 mOsm/L por 1 g/100 mL' },
      { rango: 'Lípidos', texto: 'Emulsión ≈ 10 kcal/g · al 20 %: 5 mL/g' },
      { rango: 'Vía periférica', texto: 'Osmolaridad ≤ 900 mOsm/L; por encima, valorar vía central' },
      { rango: 'Techo de energía', texto: '2.250 kcal/día' },
      { rango: 'Techo de aminoácidos', texto: '110 g/día' },
      { rango: 'Techo de lípidos', texto: '80 g/día' },
      { rango: 'Techo de glucosa', texto: '250 g/día' },
    ],
    nota: 'La osmolaridad mostrada es solo una estimación de la contribución de la glucosa: no incluye electrolitos ni otros solutos y no sustituye la osmolaridad real de la mezcla. Individualizar y verificar con Farmacia.',
  },
  'proteinas-np': {
    columnas: ['Concepto', 'Valor / límite'],
    filas: [
      { rango: 'RN a término', texto: '1,5–3 g/kg/día (tabla 2.4)' },
      { rango: '1 mes–3 años', texto: '1–2,5 g/kg/día' },
      { rango: '3–18 años', texto: '1–2 g/kg/día' },
      { rango: 'Techo diario', texto: '110 g/día; revisar si > 3 g/kg/día o > 110 g/día' },
      { rango: 'Energía', texto: '4 kcal/g de aminoácidos' },
      { rango: 'Soluciones', texto: '5 %, 10 % o 20 % (g/100 mL)' },
      { rango: 'Velocidad', texto: 'Volumen diario / horas de infusión (24 h si no se indica)' },
    ],
    nota: 'Tabla 2.4 de la Guía de Nutrición Pediátrica Hospitalaria (Vall d’Hebron, 5.ª ed.). Ajustar al estado clínico, función renal/hepática y tolerancia; no es una prescripción.',
  },
  'lipidos-np': {
    columnas: ['Concepto', 'Valor / límite'],
    filas: [
      { rango: 'Lactante', texto: '2,5–3 g/kg/día; máximo 4 g/kg/día (tabla 2.5)' },
      { rango: 'Niño', texto: '2–3 g/kg/día; máximo 4 g/kg/día' },
      { rango: 'Inicio y progresión', texto: 'Inicio 0,5–1 g/kg/día · progresión 0,5–1 g/kg/día' },
      { rango: 'Techo diario', texto: '80 g/día' },
      { rango: 'Emulsión 20 %', texto: '0,2 g/mL (5 mL/g) · ≈ 10 kcal/g' },
      { rango: 'Emulsión 10 %', texto: '0,1 g/mL (10 mL/g) · ≈ 10 kcal/g' },
    ],
    nota: 'Tabla 2.5 y apéndice 6.2. Progresar según tolerancia y triglicéridos; no administrar en bolo y verificar compatibilidad con el resto de la mezcla.',
  },
  'carbohidratos-np': {
    columnas: ['Concepto', 'Valor / límite'],
    filas: [
      { rango: 'Glucosa por peso y fase', texto: '0,7–14 g/kg/día según peso y fase (tablas 2.6 y 2.8)' },
      { rango: 'GIR', texto: '0,5–10 mg/kg/min; > 10 obliga a revisar peso y fase' },
      { rango: 'Techo diario', texto: '250 g/día; revisar si > 24 g/kg/día o > 250 g/día' },
      { rango: 'Energía', texto: '3,4 kcal/g de glucosa' },
      { rango: 'Osmolaridad glucídica', texto: '≈ 55,5 mOsm/L por 1 g/100 mL · > 900 mOsm/L valorar vía central' },
      { rango: 'Dextrosa', texto: '5, 10, 12,5, 20, 30 o 50 % (g/100 mL)' },
    ],
    nota: 'Tablas 2.6 y 2.8. La osmolaridad estimada solo refleja la glucosa y no incluye electrolitos ni otros solutos; individualizar según glucemias, fase y vía.',
  },
};
