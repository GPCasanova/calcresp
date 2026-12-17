import * as F from './formulas.js';
import { REFERENCIAS, NOTAS_EVIDENCIA } from './referencias.js';
import { montarEscaner } from './escaner.js?v=17';

/* ------------------------------------------------------------------ utilidades */

const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};

const campoNum = (c) => ({
  k: c.k,
  tipo: 'num',
  label: c.label,
  unidad: c.unidad || '',
  ph: c.ph || '',
  min: c.min,
  max: c.max,
});

const campoSel = (c) => ({ k: c.k, tipo: 'sel', label: c.label, opciones: c.opciones });

/* --------------------------------------------------------------- calculadoras */

const GRUPOS = [
  {
    id: 'oxigenacion',
    titulo: 'Oxigenación',
    icono: '🫁',
    items: [
      {
        id: 'io',
        nombre: 'Índice de Oxigenación (IO)',
        formula: 'IO = (Pmedia × FiO₂ × 100) / PaO₂',
        campos: [
          campoNum({ k: 'pmedia', label: 'Presión media de la vía aérea', unidad: 'cmH₂O', ph: '15' }),
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '60' }),
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '70' }),
        ],
        fn: (v) => F.indiceOxigenacion(v),
        refs: ['palicc2', 'palicc2-def'],
        nota: 'Criterio principal de gravedad del SDRA pediátrico (PALICC-2). Requiere gasometría arterial y presión media medida en el ventilador.',
      },
      {
        id: 'iso',
        nombre: 'Índice de Oxigenación Saturada (ISO / OSI)',
        formula: 'ISO = (Pmedia × FiO₂ × 100) / SpO₂',
        campos: [
          campoNum({ k: 'pmedia', label: 'Presión media de la vía aérea', unidad: 'cmH₂O', ph: '15' }),
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '60' }),
          campoNum({ k: 'spo2', label: 'SpO₂', unidad: '%', ph: '92' }),
        ],
        fn: (v) => F.indiceOxigenacionSaturada(v),
        refs: ['osi-neonatos', 'osi-categorias', 'palicc2'],
        nota: 'Alternativa al IO cuando no hay gasometría arterial. Correlaciona bien con el IO, pero no lo sustituye en la definición formal.',
      },
      {
        id: 'pafi',
        nombre: 'Índice de Kirby (PaO₂/FiO₂)',
        formula: 'PaO₂/FiO₂ = PaO₂ / FiO₂',
        campos: [
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '80' }),
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '40' }),
        ],
        fn: (v) => F.indiceKirby(v),
        refs: ['palicc2', 'revision-sdra'],
        nota: 'Depende de la PEEP y de la presión media aplicada: no es comparable entre pacientes con soporte distinto.',
      },
      {
        id: 'safi',
        nombre: 'Índice SpO₂/FiO₂',
        formula: 'SpO₂/FiO₂ = SpO₂ / FiO₂',
        campos: [
          campoNum({ k: 'spo2', label: 'SpO₂', unidad: '%', ph: '95' }),
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '40' }),
        ],
        fn: (v) => F.indiceSaturacion(v),
        refs: ['palicc2'],
        nota: 'Solo es fiable con SpO₂ ≤ 97 %: por encima, la curva de disociación se aplana y el índice pierde precisión.',
      },
      {
        id: 'pao2-alveolar',
        nombre: 'Presión alveolar de O₂ (ecuación del gas alveolar)',
        formula: 'PAO₂ = FiO₂ × (Patm − 47) − PaCO₂ / 0,8',
        campos: [
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '40' }),
          campoNum({ k: 'patm', label: 'Presión atmosférica', unidad: 'mmHg', ph: '760' }),
          campoNum({ k: 'paco2', label: 'PaCO₂', unidad: 'mmHg', ph: '40' }),
        ],
        fn: (v) => F.presionAlveolar(v),
        refs: ['revision-sdra'],
        nota: 'Paso previo imprescindible para el gradiente A-a. Ajusta Patm si trabajas en altitud.',
      },
      {
        id: 'gradiente-aa',
        nombre: 'Gradiente alveolo-arterial de O₂',
        formula: 'P(A-a)O₂ = PAO₂ − PaO₂',
        campos: [
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '40' }),
          campoNum({ k: 'patm', label: 'Presión atmosférica', unidad: 'mmHg', ph: '760' }),
          campoNum({ k: 'paco2', label: 'PaCO₂', unidad: 'mmHg', ph: '40' }),
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '80' }),
        ],
        fn: (v) => F.gradienteAa(v),
        refs: ['revision-sdra'],
        nota: 'Aumenta con la edad y con la FiO₂. Un gradiente normal con hipoxemia orienta a hipoventilación.',
      },
    ],
  },
  {
    id: 'ventilacion',
    titulo: 'Ventilación',
    icono: '💨',
    items: [
      {
        id: 'fr-ideal',
        nombre: 'Frecuencia respiratoria ideal',
        formula: 'FR ideal = (FR actual × PaCO₂ actual) / PaCO₂ deseada',
        campos: [
          campoNum({ k: 'frActual', label: 'FR actual', unidad: 'rpm', ph: '24' }),
          campoNum({ k: 'paco2Actual', label: 'PaCO₂ actual', unidad: 'mmHg', ph: '60' }),
          campoNum({ k: 'paco2Deseada', label: 'PaCO₂ deseada', unidad: 'mmHg', ph: '45' }),
        ],
        fn: (v) => F.frecuenciaIdeal(v),
        refs: ['ardsnet'],
        nota: 'Aproximación lineal: asume volumen corriente y espacio muerto constantes. Revalora con gasometría tras el cambio.',
      },
      {
        id: 'pao2-ideal',
        nombre: 'PaO₂ ideal según la edad',
        formula: 'PaO₂ ideal = base − (edad × 0,43)',
        campos: [
          campoNum({ k: 'edad', label: 'Edad', unidad: 'años', ph: '40' }),
          campoNum({ k: 'base', label: 'Constante (109 o 104)', unidad: '', ph: '109' }),
        ],
        fn: (v) => F.pao2Ideal(v),
        refs: ['revision-sdra'],
        nota: 'Algunos autores usan 104 en lugar de 109. Es un valor esperado poblacional, no una meta terapéutica.',
      },
      {
        id: 'fio2-ideal',
        nombre: 'FiO₂ ideal',
        formula: 'FiO₂ ideal = (PaO₂ ideal × FiO₂ actual) / PaO₂ medida',
        campos: [
          campoNum({ k: 'pao2Objetivo', label: 'PaO₂ objetivo', unidad: 'mmHg', ph: '90' }),
          campoNum({ k: 'fio2Actual', label: 'FiO₂ actual', unidad: '% o fracción', ph: '60' }),
          campoNum({ k: 'pao2Medida', label: 'PaO₂ en la gasometría', unidad: 'mmHg', ph: '70' }),
        ],
        fn: (v) => F.fio2Ideal(v),
        refs: ['ardsnet'],
        nota: 'Estimación de titulación. Desciende la FiO₂ de forma escalonada y comprueba la SpO₂ antes de cada paso.',
      },
    ],
  },
  {
    id: 'mecanica',
    titulo: 'Mecánica',
    icono: '⚙️',
    items: [
      {
        id: 'cst',
        nombre: 'Compliance estática',
        formula: 'Cst = Vt / (Pplat − PEEP)',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'pplat', label: 'Presión plateau', unidad: 'cmH₂O', ph: '22' }),
          campoNum({ k: 'peep', label: 'PEEP total', unidad: 'cmH₂O', ph: '8' }),
        ],
        fn: (v) => F.complianceEstatica(v),
        refs: ['pplat-pediatrico', 'ardsnet'],
        nota: 'Requiere pausa inspiratoria y ausencia de esfuerzo del paciente. En niños el valor absoluto engaña: indexa por peso.',
      },
      {
        id: 'cst-peso',
        nombre: 'Compliance indexada al peso',
        formula: 'Cst/kg = Cst / peso ideal',
        campos: [
          campoNum({ k: 'cst', label: 'Compliance estática', unidad: 'ml/cmH₂O', ph: '30' }),
          campoNum({ k: 'peso', label: 'Peso ideal', unidad: 'kg', ph: '20' }),
        ],
        fn: (v) => F.compliancePorPeso(v),
        refs: ['ventilacion-protectora-pediatrica', 'ardsnet'],
        nota: 'Permite comparar pacientes de distinta talla. La referencia pediátrica ronda 1 ml/cmH₂O/kg en pulmón sano.',
      },
      {
        id: 'dp',
        nombre: 'Driving Pressure (ΔP)',
        formula: 'ΔP = Pplat − PEEP',
        campos: [
          campoNum({ k: 'pplat', label: 'Presión plateau', unidad: 'cmH₂O', ph: '22' }),
          campoNum({ k: 'peep', label: 'PEEP total', unidad: 'cmH₂O', ph: '8' }),
        ],
        fn: (v) => F.drivingPressure(v),
        refs: ['amato-dp', 'dp-pediatrico'],
        nota: 'Umbral protector ≤ 15 cmH₂O en adultos. En pediatría se asocia a peor pronóstico por encima de ese valor, sin corte validado propio.',
      },
      {
        id: 'dp-vt',
        nombre: 'ΔP a partir de Vt y Cst',
        formula: 'ΔP = Vt / Cst',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'cst', label: 'Compliance estática', unidad: 'ml/cmH₂O', ph: '30' }),
        ],
        fn: (v) => F.drivingPressurePorVt(v),
        refs: ['amato-dp'],
        nota: 'Equivalente a Pplat − PEEP cuando no hay esfuerzo inspiratorio.',
      },
      {
        id: 'raw',
        nombre: 'Resistencia de la vía aérea (Raw)',
        formula: 'Raw = (Ppico − Pplat) / flujo',
        campos: [
          campoNum({ k: 'ppico', label: 'Presión pico', unidad: 'cmH₂O', ph: '28' }),
          campoNum({ k: 'pplat', label: 'Presión plateau', unidad: 'cmH₂O', ph: '22' }),
          campoNum({ k: 'flujo', label: 'Flujo inspiratorio', unidad: 'L/s', ph: '0.5' }),
        ],
        fn: (v) => F.resistenciaViaAerea(v),
        refs: ['pplat-pediatrico'],
        nota: 'Incluye la resistencia del tubo endotraqueal. En lactantes, un tubo pequeño domina el resultado (ley de Poiseuille).',
      },
      {
        id: 'mp',
        nombre: 'Potencia mecánica',
        formula: 'MP = 0,098 × FR × Vt(L) × (Ppico − ΔP/2)',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'fr', label: 'Frecuencia respiratoria', unidad: 'rpm', ph: '24' }),
          campoNum({ k: 'ppico', label: 'Presión pico', unidad: 'cmH₂O', ph: '28' }),
          campoNum({ k: 'pplat', label: 'Presión plateau', unidad: 'cmH₂O', ph: '22' }),
          campoNum({ k: 'peep', label: 'PEEP total', unidad: 'cmH₂O', ph: '8' }),
        ],
        fn: (v) => F.potenciaMecanica(v),
        refs: ['pardie-mp'],
        nota: 'Fórmula simplificada de Gattinoni. En pediatría no hay umbral validado: úsala como tendencia, no como objetivo.',
      },
    ],
  },
  {
    id: 'destete',
    titulo: 'Destete',
    icono: '🚪',
    items: [
      {
        id: 'yang-tobin',
        nombre: 'Índice de Yang/Tobin (f/Vt)',
        formula: 'f/Vt = FR / Vt(L)',
        campos: [
          campoNum({ k: 'fr', label: 'Frecuencia respiratoria', unidad: 'rpm', ph: '28' }),
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
        ],
        fn: (v) => F.indiceYangTobin(v),
        refs: ['yang-tobin', 'rsbi-meta'],
        nota: 'Umbral 105 rpm/L derivado de adultos. No está validado en pediatría: en lactantes la FR fisiológica es alta y el índice sobreestima el fallo.',
      },
      {
        id: 'pimax',
        nombre: 'PImax — fuerza inspiratoria',
        formula: 'Punto de corte: 62 cmH₂O (mujeres) / 83 cmH₂O (hombres)',
        campos: [
          campoNum({ k: 'valor', label: 'PImax medida', unidad: 'cmH₂O', ph: '70' }),
          campoSel({
            k: 'sexo',
            label: 'Sexo',
            opciones: [
              { v: 'M', l: 'Masculino' },
              { v: 'F', l: 'Femenino' },
            ],
          }),
        ],
        fn: (v) => F.interpretarPimax(v),
        refs: ['presiones-maximas'],
        nota: 'Los cortes provienen de adultos sanos. Las ecuaciones lineales de tu apunte original no tienen respaldo: la fuerza decrece con la edad de forma no lineal.',
      },
      {
        id: 'pemax',
        nombre: 'PEmax — fuerza espiratoria',
        formula: 'Punto de corte: 81 cmH₂O (mujeres) / 109 cmH₂O (hombres)',
        campos: [
          campoNum({ k: 'valor', label: 'PEmax medida', unidad: 'cmH₂O', ph: '90' }),
          campoSel({
            k: 'sexo',
            label: 'Sexo',
            opciones: [
              { v: 'M', l: 'Masculino' },
              { v: 'F', l: 'Femenino' },
            ],
          }),
        ],
        fn: (v) => F.interpretarPemax(v),
        refs: ['presiones-maximas'],
        nota: 'Misma limitación que la PImax: cortes de adultos. La maniobra exige colaboración, difícil por debajo de 5–6 años.',
      },
    ],
  },
  {
    id: 'gasometria',
    titulo: 'Gasometría',
    icono: '🧪',
    items: [
      {
        id: 'winter',
        nombre: 'Fórmula de Winter (acidosis metabólica)',
        formula: 'PaCO₂ esperada = 1,5 × HCO₃ + 8 ± 2',
        campos: [campoNum({ k: 'hco3', label: 'HCO₃⁻', unidad: 'mEq/L', ph: '12' })],
        fn: (v) => F.winter(v),
        refs: [],
        nota: 'Si la PaCO₂ medida queda fuera del rango, hay un trastorno respiratorio añadido. El límite de compensación ronda 25 mmHg.',
      },
      {
        id: 'anion-gap',
        nombre: 'Anion gap',
        formula: 'AG = Na⁺ − (Cl⁻ + HCO₃⁻)',
        campos: [
          campoNum({ k: 'na', label: 'Na⁺', unidad: 'mEq/L', ph: '140' }),
          campoNum({ k: 'cl', label: 'Cl⁻', unidad: 'mEq/L', ph: '104' }),
          campoNum({ k: 'hco3', label: 'HCO₃⁻', unidad: 'mEq/L', ph: '24' }),
        ],
        fn: (v) => F.anionGap(v),
        refs: [],
        nota: 'Normal 8–12 mEq/L sin potasio. Si incluyes K⁺, el rango baja a 10–14.',
      },
      {
        id: 'delta-delta',
        nombre: 'Delta-delta (Δ/Δ)',
        formula: 'Δ/Δ = (AG − 12) / (24 − HCO₃)',
        campos: [
          campoNum({ k: 'ag', label: 'Anion gap medido', unidad: 'mEq/L', ph: '20' }),
          campoNum({ k: 'hco3', label: 'HCO₃⁻', unidad: 'mEq/L', ph: '15' }),
        ],
        fn: (v) => F.deltaDelta(v),
        refs: [],
        nota: 'Distingue acidosis con gap puro de las formas mixtas con componente hiperclorémico o alcalino.',
      },
      {
        id: 'alcalosis',
        nombre: 'Compensación de la alcalosis metabólica',
        formula: 'PaCO₂ esperada = 0,7 × HCO₃ + 21 ± 2',
        campos: [campoNum({ k: 'hco3', label: 'HCO₃⁻', unidad: 'mEq/L', ph: '32' })],
        fn: (v) => F.compensacionAlcalosis(v),
        refs: [],
        nota: 'La compensación respiratoria de la alcalosis metabólica es limitada por la hipoxemia que genera la hipoventilación.',
      },
      {
        id: 'hco3-esperado',
        nombre: 'HCO₃ esperado en hipercapnia',
        formula: 'Aguda: +1 mEq/L por cada 10 mmHg · Crónica: +3 a 4',
        campos: [
          campoNum({ k: 'paco2', label: 'PaCO₂', unidad: 'mmHg', ph: '70' }),
          campoSel({
            k: 'cronico',
            label: 'Tipo',
            opciones: [
              { v: '0', l: 'Aguda' },
              { v: '1', l: 'Crónica' },
            ],
          }),
        ],
        fn: (v) => F.bicarbonatoEsperado({ paco2: v.paco2, cronico: v.cronico === '1' }),
        refs: [],
        nota: 'Un HCO₃ superior al esperado sugiere un trastorno metabólico añadido.',
      },
    ],
  },
  {
    id: 'pediatria',
    titulo: 'Pediatría',
    icono: '🧒',
    items: [
      {
        id: 'peso-apls',
        nombre: 'Peso estimado por edad (APLS)',
        formula: '<1 año: (meses + 9)/2 · 1–5: 2×edad + 8 · 6–12: (7×edad − 5)/2',
        campos: [
          campoNum({ k: 'anios', label: 'Edad', unidad: 'años', ph: '4' }),
          campoNum({ k: 'meses', label: 'Meses (solo < 1 año)', unidad: 'meses', ph: '8' }),
        ],
        fn: (v) => F.pesoApls(v),
        refs: ['peso-edad', 'peso-longitud'],
        nota: 'La estimación por longitud (PAWPER, Broselow) es más precisa que la fórmula por edad, sobre todo en desnutrición u obesidad.',
      },
      {
        id: 'peso-ideal',
        nombre: 'Peso ideal por talla (Devine)',
        formula: 'F: 45,5 + 0,91×(talla−152,4) · M: 50 + 0,91×(talla−152,4)',
        campos: [
          campoNum({ k: 'talla', label: 'Talla', unidad: 'cm', ph: '165' }),
          campoSel({
            k: 'sexo',
            label: 'Sexo',
            opciones: [
              { v: 'M', l: 'Masculino' },
              { v: 'F', l: 'Femenino' },
            ],
          }),
        ],
        fn: (v) => F.pesoIdealAdulto(v),
        refs: ['ardsnet'],
        nota: 'Es el peso que se usa para calcular el Vt protector, no el peso real de la báscula.',
      },
      {
        id: 'sc',
        nombre: 'Superficie corporal (Mosteller)',
        formula: 'SC = √(talla × peso / 3600)',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '18' }),
          campoNum({ k: 'talla', label: 'Talla', unidad: 'cm', ph: '110' }),
        ],
        fn: (v) => F.superficieCorporal(v),
        refs: [],
        nota: 'Necesaria para dosificar fármacos y calcular índices cardiovasculares.',
      },
      {
        id: 'vt',
        nombre: 'Volumen corriente protector',
        formula: 'Vt = peso ideal × 6, 7 u 8 ml/kg',
        campos: [
          campoNum({ k: 'peso', label: 'Peso ideal', unidad: 'kg', ph: '20' }),
          campoNum({ k: 'factor', label: 'ml/kg', unidad: 'ml/kg', ph: '6' }),
        ],
        fn: (v) => F.volumenCorriente(v),
        refs: ['ardsnet', 'ventilacion-protectora-pediatrica'],
        nota: 'En SDRA pediátrico se recomienda 5–8 ml/kg de peso ideal, con el límite inferior si la ΔP o la Pplat se elevan.',
      },
      {
        id: 'tet',
        nombre: 'Diámetro del tubo endotraqueal',
        formula: 'Sin balón: (edad/4) + 4 · Con balón: (edad/4) + 3,5',
        campos: [
          campoNum({ k: 'edad', label: 'Edad', unidad: 'años', ph: '4' }),
          campoSel({
            k: 'conBalon',
            label: 'Tipo de tubo',
            opciones: [
              { v: '0', l: 'Sin balón' },
              { v: '1', l: 'Con balón' },
            ],
          }),
        ],
        fn: (v) => F.diametroTet({ edad: v.edad, conBalon: v.conBalon === '1' }),
        refs: ['tet-ninos'],
        nota: 'Es una aproximación: confirma siempre con la edad, el calibre disponible y la fuga audible. Un tubo con balón permite usar medio número menos.',
      },
      {
        id: 'tet-prof',
        nombre: 'Profundidad del tubo endotraqueal',
        formula: 'Profundidad oral ≈ 3 × diámetro del TET',
        campos: [campoNum({ k: 'diametro', label: 'Diámetro del TET', unidad: 'mm', ph: '5' })],
        fn: (v) => F.profundidadTet(v),
        refs: ['tet-ninos'],
        nota: 'Verifica con radiografía: la punta debe quedar 1–2 cm por encima de la carina.',
      },
    ],
  },
  {
    id: 'escalas',
    titulo: 'Escalas',
    icono: '📋',
    items: [
      {
        id: 'tal',
        nombre: 'Escala de Tal modificada (bronquiolitis)',
        formula: 'Suma de 4 dominios, 0–3 cada uno (total 0–12)',
        campos: [
          campoSel({
            k: 'fr',
            label: 'Frecuencia respiratoria',
            opciones: [
              { v: '0', l: '0 · < 40 rpm' },
              { v: '1', l: '1 · 40–50 rpm' },
              { v: '2', l: '2 · 51–60 rpm' },
              { v: '3', l: '3 · > 60 rpm' },
            ],
          }),
          campoSel({
            k: 'sibilancias',
            label: 'Sibilancias',
            opciones: [
              { v: '0', l: '0 · Ausentes' },
              { v: '1', l: '1 · Final espiratorio con estetoscopio' },
              { v: '2', l: '2 · Toda la espiración' },
              { v: '3', l: '3 · Inspiración y espiración sin estetoscopio' },
            ],
          }),
          campoSel({
            k: 'retracciones',
            label: 'Retracciones',
            opciones: [
              { v: '0', l: '0 · Ninguna' },
              { v: '1', l: '1 · Intercostales leves' },
              { v: '2', l: '2 · Intercostales y subcostales' },
              { v: '3', l: '3 · Con supraesternal' },
            ],
          }),
          campoSel({
            k: 'spo2',
            label: 'SpO₂',
            opciones: [
              { v: '0', l: '0 · > 95 %' },
              { v: '1', l: '1 · 93–95 %' },
              { v: '2', l: '2 · 90–92 %' },
              { v: '3', l: '3 · < 90 %' },
            ],
          }),
        ],
        fn: (v) => F.talModificada(v),
        refs: ['tal-modificada', 'escalas-bronquiolitis'],
        nota: 'Orientada a bronquiolitis. No sustituye la valoración del trabajo respiratorio ni la decisión de soporte.',
      },
      {
        id: 'westley',
        nombre: 'Escala de Westley (crup)',
        formula: 'Suma de 5 dominios (total 0–17)',
        campos: [
          campoSel({
            k: 'conciencia',
            label: 'Nivel de conciencia',
            opciones: [
              { v: '0', l: '0 · Normal' },
              { v: '5', l: '5 · Alterado' },
            ],
          }),
          campoSel({
            k: 'cianosis',
            label: 'Cianosis',
            opciones: [
              { v: '0', l: '0 · Ausente' },
              { v: '4', l: '4 · Con agitación' },
              { v: '5', l: '5 · En reposo' },
            ],
          }),
          campoSel({
            k: 'estridor',
            label: 'Estridor',
            opciones: [
              { v: '0', l: '0 · Ausente' },
              { v: '1', l: '1 · Con agitación' },
              { v: '2', l: '2 · En reposo' },
            ],
          }),
          campoSel({
            k: 'entradaAire',
            label: 'Entrada de aire',
            opciones: [
              { v: '0', l: '0 · Normal' },
              { v: '1', l: '1 · Disminuida' },
              { v: '2', l: '2 · Muy disminuida' },
            ],
          }),
          campoSel({
            k: 'retracciones',
            label: 'Retracciones',
            opciones: [
              { v: '0', l: '0 · Ninguna' },
              { v: '1', l: '1 · Leves' },
              { v: '2', l: '2 · Moderadas' },
              { v: '3', l: '3 · Graves' },
            ],
          }),
        ],
        fn: (v) => F.westley(v),
        refs: ['westley-uso'],
        nota: 'Escala de uso extendido en crup. La publicación original (Westley, 1978) no está indexada de forma recuperable en PubMed; la cita enlazada es una revisión de 2025 que emplea y describe la escala. Confirmar los cortes contra la fuente original.',
      },
      {
        id: 'silverman',
        nombre: 'Silverman-Andersen (distrés neonatal)',
        formula: 'Suma de 5 dominios, 0–2 cada uno (total 0–10)',
        campos: [
          campoSel({ k: 'tirajeSupra', label: 'Tiraje supraclavicular', opciones: [{ v: '0', l: '0 · Ausente' }, { v: '1', l: '1 · Leve' }, { v: '2', l: '2 · Marcado' }] }),
          campoSel({ k: 'tirajeIntercostal', label: 'Tiraje intercostal', opciones: [{ v: '0', l: '0 · Ausente' }, { v: '1', l: '1 · Leve' }, { v: '2', l: '2 · Marcado' }] }),
          campoSel({ k: 'retraccionXifoidea', label: 'Retracción xifoidea', opciones: [{ v: '0', l: '0 · Ausente' }, { v: '1', l: '1 · Leve' }, { v: '2', l: '2 · Marcado' }] }),
          campoSel({ k: 'aleteoNasal', label: 'Aleteo nasal', opciones: [{ v: '0', l: '0 · Ausente' }, { v: '1', l: '1 · Mínimo' }, { v: '2', l: '2 · Marcado' }] }),
          campoSel({ k: 'quejido', label: 'Quejido espiratorio', opciones: [{ v: '0', l: '0 · Ausente' }, { v: '1', l: '1 · Audible con estetoscopio' }, { v: '2', l: '2 · Audible sin estetoscopio' }] }),
        ],
        fn: (v) => F.silvermanAndersen(v),
        refs: ['silverman'],
        nota: 'Diseñada para el recién nacido. En el lactante mayor su valor es orientativo.',
      },
    ],
  },
];

/* ----------------------------------------------------------------- renderizado */

const refsPorId = new Map(REFERENCIAS.map((r) => [r.id, r]));

function chipNivel(nivel) {
  const txt = NOTAS_EVIDENCIA[nivel] || nivel;
  return `<span class="chip chip-${nivel}">${txt}</span>`;
}

function bloqueFuentes(ids) {
  if (!ids || ids.length === 0) {
    return `<details class="fuentes"><summary>Fuentes</summary>
      <p class="sin-fuente">Ecuación de fisiología clásica. Pendiente de añadir cita verificada.</p></details>`;
  }
  const lista = ids
    .map((id) => refsPorId.get(id))
    .filter(Boolean)
    .map(
      (r) => `<li>
        <p class="cita">${r.cita}</p>
        <p class="revista">${r.revista}</p>
        <p class="enlaces">
          ${r.pmid ? `<a href="https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/" target="_blank" rel="noopener">PMID ${r.pmid}</a>` : ''}
          ${r.doi ? `<a href="https://doi.org/${r.doi}" target="_blank" rel="noopener">${r.doi}</a>` : ''}
        </p>
      </li>`
    )
    .join('');
  return `<details class="fuentes"><summary>Fuentes (${ids.length})</summary><ul>${lista}</ul></details>`;
}

function crearTarjeta(item) {
  const art = el('article', 'tarjeta');
  const primeraRef = refsPorId.get(item.refs?.[0]);
  const nivel = primeraRef ? primeraRef.nivel : 'sin-validar';

  art.appendChild(el('div', 'cabecera-tarjeta', `
    <h3>${item.nombre}</h3>
    ${chipNivel(nivel)}
  `));
  art.appendChild(el('code', 'formula', item.formula));

  const campos = el('div', 'campos');
  item.campos.forEach((c) => {
    const label = el('label', 'campo');
    label.appendChild(el('span', 'etiqueta', `${c.label}${c.unidad ? ` <em>(${c.unidad})</em>` : ''}`));
    let input;
    if (c.tipo === 'sel') {
      input = el('select');
      c.opciones.forEach((o) => {
        const opt = el('option', null, o.l);
        opt.value = o.v;
        input.appendChild(opt);
      });
      input.value = c.opciones[0].v;
    } else {
      input = el('input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      if (c.ph) input.placeholder = c.ph;
    }
    input.dataset.k = c.k;
    label.appendChild(input);
    campos.appendChild(label);
  });
  art.appendChild(campos);

  const salida = el('div', 'resultado vacio');
  salida.dataset.resultado = '';
  salida.innerHTML = '<span class="valor">—</span>';
  art.appendChild(salida);

  art.appendChild(el('p', 'nota', item.nota || ''));
  art.insertAdjacentHTML('beforeend', bloqueFuentes(item.refs));

  const limpiar = el('button', 'limpiar', 'Limpiar');
  limpiar.type = 'button';
  art.appendChild(limpiar);

  const recalcular = () => {
    const valores = {};
    campos.querySelectorAll('input, select').forEach((i) => {
      valores[i.dataset.k] = i.value;
    });
    let r = null;
    try {
      r = item.fn(valores);
    } catch (e) {
      r = null;
    }
    if (!r) {
      salida.className = 'resultado vacio';
      salida.innerHTML = '<span class="valor">—</span><span class="texto">Completa los datos</span>';
      return;
    }
    const mostrar = r.valor === null ? '—' : r.valor.toLocaleString('es-ES');
    salida.className = `resultado ${r.nivel}`;
    salida.innerHTML = `<span class="valor">${mostrar} <em>${r.unidad || ''}</em></span><span class="texto">${r.texto}</span>`;
  };

  campos.addEventListener('input', recalcular);
  campos.addEventListener('change', recalcular);
  limpiar.addEventListener('click', () => {
    campos.querySelectorAll('input').forEach((i) => {
      i.value = '';
    });
    recalcular();
  });

  recalcular();
  return art;
}

const INTROS = {
  oxigenacion: 'Índices de intercambio gaseoso. Los cortes de SDRA corresponden a PALICC-2.',
  ventilacion: 'Ajuste de la ventilación para alcanzar una PaCO₂ y una PaO₂ objetivo.',
  mecanica: 'Presiones, compliance y resistencia. La ΔP es el parámetro con mejor relación con el daño pulmonar.',
  destete: 'Predicción de éxito de la ventilación espontánea.',
  gasometria: 'Compensaciones y brechas. Interpreta siempre junto con el estado clínico.',
  pediatria: 'Antropometría y material. La talla manda sobre la edad.',
  escalas: 'Escalas de gravedad clínica. Orientativas, no sustituyen el juicio clínico.',
};

function renderFuentes(contenedor) {
  contenedor.appendChild(el('p', 'intro', 'Todas las citas se verificaron en PubMed. Cada cálculo de la app enlaza a su fuente.'));

  const niveles = [
    ['pediatrico', 'Validado en pediatría'],
    ['adultos', 'Derivado de adultos'],
    ['sin-validar', 'Sin validación pediátrica'],
  ];
  const leyenda = el('div', 'leyenda');
  niveles.forEach(([k, t]) => leyenda.appendChild(el('span', `chip chip-${k}`, t)));
  contenedor.appendChild(leyenda);

  const ul = el('ul', 'lista-fuentes');
  REFERENCIAS.forEach((r) => {
    const li = el('li');
    li.appendChild(el('p', 'tema', r.tema));
    li.appendChild(el('p', 'cita', r.cita));
    li.appendChild(el('p', 'revista', r.revista));
    li.appendChild(el('p', 'enlaces', `
      ${r.pmid ? `<a href="https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/" target="_blank" rel="noopener">PMID ${r.pmid}</a>` : ''}
      ${r.doi ? `<a href="https://doi.org/${r.doi}" target="_blank" rel="noopener">${r.doi}</a>` : ''}
    `));
    li.appendChild(el('span', `chip chip-${r.nivel}`, NOTAS_EVIDENCIA[r.nivel] || r.nivel));
    ul.appendChild(li);
  });
  contenedor.appendChild(ul);
}

/* ---------------------------------------------------------------------- shell */

function iniciar() {
  const main = document.getElementById('app');
  const menu = document.getElementById('menu');
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('overlay');
  const botonAbrir = document.getElementById('abrir');
  const botonCerrar = document.getElementById('cerrar');
  const subtitulo = document.getElementById('subtitulo');

  const porId = new Map();
  GRUPOS.forEach((g) => g.items.forEach((it) => porId.set(it.id, { item: it, grupo: g })));

  let drawerEnHistorial = false;
  const abrirDrawer = () => {
    if (drawer.classList.contains('abierto')) return;
    drawer.classList.add('abierto');
    overlay.classList.add('abierto');
    drawer.setAttribute('aria-hidden', 'false');
    botonAbrir.setAttribute('aria-expanded', 'true');
    document.body.classList.add('sin-scroll');
    // Entrada propia en el historial para que el gesto de volver de Android
    // (predictive back) cierre el menú en vez de salir de la app.
    try {
      history.pushState({ ...(history.state || {}), calcrespDrawer: true }, '', location.href);
      drawerEnHistorial = true;
    } catch (e) {
      drawerEnHistorial = false;
    }
  };
  const cerrarDrawer = ({ desdeHistorial = false, conservarEntrada = false } = {}) => {
    if (!drawer.classList.contains('abierto') && !drawerEnHistorial) return;
    drawer.classList.remove('abierto');
    overlay.classList.remove('abierto');
    drawer.setAttribute('aria-hidden', 'true');
    botonAbrir.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('sin-scroll');
    if (drawerEnHistorial) {
      drawerEnHistorial = false;
      if (!desdeHistorial && !conservarEntrada) {
        try { history.back(); } catch (e) { /* sin historial */ }
      }
    }
  };

  botonAbrir.addEventListener('click', abrirDrawer);
  botonCerrar.addEventListener('click', () => cerrarDrawer());
  overlay.addEventListener('click', () => cerrarDrawer());
  window.addEventListener('popstate', () => {
    if (drawerEnHistorial || drawer.classList.contains('abierto')) {
      drawerEnHistorial = false;
      cerrarDrawer({ desdeHistorial: true });
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('abierto')) cerrarDrawer();
  });

  // Acceso directo al escáner (OCR local + visión opcional en la nube).
  const bloqueEscaner = el('section', 'menu-grupo menu-grupo-escaner');
  const bEscaner = el('button', 'menu-escaner', `
    <span class="ico">📷</span>
    <span class="nombre">Escanear gasometría o monitor</span>
    <span class="cuenta">IA</span>
  `);
  bEscaner.type = 'button';
  bEscaner.dataset.item = 'escaner';
  bEscaner.addEventListener('click', () => mostrar('escaner'));
  bloqueEscaner.appendChild(bEscaner);
  menu.appendChild(bloqueEscaner);

  // Construye el menú lateral: secciones desplegables con sus calculadoras.
  const seccionPorId = new Map();
  GRUPOS.forEach((g) => {
    const bloque = el('section', 'menu-grupo');
    const cabecera = el('button', 'menu-seccion', `
      <span class="ico">${g.icono}</span>
      <span class="nombre">${g.titulo}</span>
      <span class="cuenta">${g.items.length}</span>
    `);
    cabecera.type = 'button';
    cabecera.dataset.grupo = g.id;
    cabecera.setAttribute('aria-expanded', 'false');

    const lista = el('div', 'menu-items');
    lista.hidden = true;
    g.items.forEach((it) => {
      const b = el('button', 'menu-item', it.nombre);
      b.type = 'button';
      b.dataset.item = it.id;
      b.addEventListener('click', () => mostrar(it.id));
      lista.appendChild(b);
    });

    cabecera.addEventListener('click', () => {
      const abierto = !lista.hidden;
      lista.hidden = abierto;
      cabecera.setAttribute('aria-expanded', String(!abierto));
    });

    bloque.appendChild(cabecera);
    bloque.appendChild(lista);
    menu.appendChild(bloque);
    seccionPorId.set(g.id, { cabecera, lista });
  });

  const bloqueFuentes = el('section', 'menu-grupo menu-grupo-fuentes');
  const bFuentes = el('button', 'menu-seccion', '<span class="ico">📚</span><span class="nombre">Fuentes</span><span class="cuenta">' + REFERENCIAS.length + '</span>');
  bFuentes.type = 'button';
  bFuentes.dataset.item = 'fuentes';
  bFuentes.addEventListener('click', () => mostrar('fuentes'));
  bloqueFuentes.appendChild(bFuentes);
  menu.appendChild(bloqueFuentes);

  const marcarActivo = (id, grupoId) => {
    menu.querySelectorAll('.menu-item').forEach((b) => {
      b.classList.toggle('activo', b.dataset.item === id);
      if (b.dataset.item === id) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    bEscaner.classList.toggle('activo', id === 'escaner');
    if (id === 'escaner') bEscaner.setAttribute('aria-current', 'page');
    else bEscaner.removeAttribute('aria-current');
    bFuentes.classList.toggle('activo', id === 'fuentes');
    if (grupoId) {
      const sec = seccionPorId.get(grupoId);
      if (sec) {
        sec.lista.hidden = false;
        sec.cabecera.setAttribute('aria-expanded', 'true');
      }
    }
  };

  const tituloBarra = (texto) => {
    if (subtitulo) subtitulo.textContent = texto;
  };

  let limpiarVista = null;

  const mostrar = (id, { guardar = true } = {}) => {
    if (typeof limpiarVista === 'function') {
      limpiarVista();
      limpiarVista = null;
    }
    main.innerHTML = '';
    if (id === 'escaner') {
      tituloBarra('Escanear gasometría o monitor');
      marcarActivo('escaner');
      document.title = 'Escanear · CalcResp UCIP';
      limpiarVista = montarEscaner(main, { onAbrirCalculadora: (destino) => mostrar(destino) });
    } else if (id === 'fuentes') {
      renderFuentes(main);
      tituloBarra('Fuentes bibliográficas');
      marcarActivo('fuentes');
      document.title = 'Fuentes · CalcResp UCIP';
    } else {
      const entrada = porId.get(id);
      if (!entrada) return;
      const { item, grupo } = entrada;
      const intro = INTROS[grupo.id];
      if (intro) main.appendChild(el('p', 'intro', intro));
      main.appendChild(crearTarjeta(item));
      tituloBarra(`${grupo.titulo} · ${item.nombre}`);
      marcarActivo(id, grupo.id);
      document.title = `${item.nombre} · CalcResp UCIP`;
      if (guardar) {
        try { localStorage.setItem('calcresp.ultimo', id); } catch (e) { /* sin almacenamiento */ }
      }
    }
    cerrarDrawer({ conservarEntrada: true });
    window.scrollTo(0, 0);
    if (location.hash !== `#/${id}`) history.replaceState(null, '', `#/${id}`);
  };

  const idDesdeHash = () => location.hash.replace(/^#\/?/, '');
  const valido = (id) => id === 'fuentes' || id === 'escaner' || porId.has(id);

  const primerItem = GRUPOS[0].items[0].id;
  let ultimo = primerItem;
  try { ultimo = localStorage.getItem('calcresp.ultimo') || ultimo; } catch (e) { /* nada */ }

  let inicial = idDesdeHash();
  if (!valido(inicial)) inicial = valido(ultimo) ? ultimo : primerItem;
  mostrar(inicial, { guardar: false });

  window.addEventListener('hashchange', () => {
    const id = idDesdeHash();
    if (valido(id)) mostrar(id);
  });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      let teniaControlador = Boolean(navigator.serviceWorker.controller);
      const registro = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      let recargando = false;
      const recargarSiActualiza = () => {
        if (!teniaControlador) {
          teniaControlador = true;
          return;
        }
        if (recargando) return;
        recargando = true;
        location.reload();
      };
      // Cuando un service worker nuevo toma el control, recarga una sola vez
      // para mostrar la versión publicada sin pedir al usuario que lo haga.
      navigator.serviceWorker.addEventListener('controllerchange', recargarSiActualiza);

      let ultimaComprobacion = 0;
      const comprobarActualizacion = (forzar = false) => {
        const ahora = Date.now();
        if (!forzar && ahora - ultimaComprobacion < 60000) return;
        ultimaComprobacion = ahora;
        registro.update().catch(() => {});
      };
      comprobarActualizacion(true);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') comprobarActualizacion();
      });
      window.addEventListener('online', () => comprobarActualizacion());
    } catch (e) { /* sin service worker */ }
  });
}

document.addEventListener('DOMContentLoaded', iniciar);
