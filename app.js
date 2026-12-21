import * as F from './formulas.js?v=34';
import { REFERENCIAS, NOTAS_EVIDENCIA } from './referencias.js?v=34';
import { montarEscaner } from './escaner.js?v=34';
import { montarInicio, montarAjustes } from './inicio.js?v=34';
import { montarNovedades } from './novedades.js?v=34';
import { alternarFavorito, esFavorito, registrarReciente, guardarUltimo } from './almacenamiento.js?v=34';
import { decidirGesto, debeCancelarPorVertical, decidirGestoPanelDer } from './gestos.js?v=34';
import { TABLAS_REFERENCIA } from './valores.js?v=34';
import { montarPanelDer } from './sidebar.js?v=34';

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
      {
        id: 'cao2',
        nombre: 'Contenido arterial de O₂ (CaO₂)',
        formula: 'CaO₂ = 1,34 × Hb × SaO₂ + 0,0031 × PaO₂',
        campos: [
          campoNum({ k: 'hb', label: 'Hemoglobina', unidad: 'g/dL', ph: '12' }),
          campoNum({ k: 'sao2', label: 'SaO₂', unidad: '%', ph: '95' }),
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '80' }),
        ],
        fn: (v) => F.contenidoArterialO2(v),
        refs: ['oxigeno-contenido'],
        nota: 'Contenido total de O₂ por decilitro de sangre arterial: O₂ unido a hemoglobina más O₂ disuelto.',
      },
      {
        id: 'do2',
        nombre: 'Transporte de O₂ (DO₂)',
        formula: 'DO₂ = CO × CaO₂ × 10',
        campos: [
          campoNum({ k: 'co', label: 'Gasto cardíaco', unidad: 'L/min', ph: '4' }),
          campoNum({ k: 'hb', label: 'Hemoglobina', unidad: 'g/dL', ph: '12' }),
          campoNum({ k: 'sao2', label: 'SaO₂', unidad: '%', ph: '95' }),
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '80' }),
        ],
        fn: (v) => F.transporteO2(v),
        refs: ['oxigeno-tejidos', 'oxigeno-contenido'],
        nota: 'Oxígeno que llega a los tejidos por minuto. El gasto cardíaco se mide o estima por ecocardiografía/termodilución.',
      },
      {
        id: 'o2er',
        nombre: 'Extracción de O₂ (O₂ER)',
        formula: 'O₂ER = (CaO₂ − CvO₂) / CaO₂ × 100',
        campos: [
          campoNum({ k: 'hb', label: 'Hemoglobina', unidad: 'g/dL', ph: '12' }),
          campoNum({ k: 'sao2', label: 'SaO₂', unidad: '%', ph: '95' }),
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '80' }),
          campoNum({ k: 'svo2', label: 'SvO₂ (venosa mixta)', unidad: '%', ph: '70' }),
          campoNum({ k: 'pvo2', label: 'PvO₂ (venosa mixta)', unidad: 'mmHg', ph: '40' }),
        ],
        fn: (v) => F.extraccionO2(v),
        refs: ['oxigeno-tejidos', 'oxigeno-contenido'],
        nota: 'Requiere sangre venosa mixta (catéter en arteria pulmonar). Con sangre venosa central el resultado es orientativo.',
      },
      {
        id: 'shunt',
        nombre: 'Shunt intrapulmonar (Qs/Qt)',
        formula: 'Qs/Qt = (CcO₂ − CaO₂) / (CcO₂ − CvO₂) × 100',
        campos: [
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '60' }),
          campoNum({ k: 'patm', label: 'Presión atmosférica (opcional)', unidad: 'mmHg', ph: '760' }),
          campoNum({ k: 'paco2', label: 'PaCO₂', unidad: 'mmHg', ph: '40' }),
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '80' }),
          campoNum({ k: 'sao2', label: 'SaO₂', unidad: '%', ph: '95' }),
          campoNum({ k: 'hb', label: 'Hemoglobina', unidad: 'g/dL', ph: '12' }),
          campoNum({ k: 'svo2', label: 'SvO₂ (venosa mixta)', unidad: '%', ph: '70' }),
          campoNum({ k: 'pvo2', label: 'PvO₂ (venosa mixta)', unidad: 'mmHg', ph: '40' }),
        ],
        fn: (v) => F.shuntPulmonar(v),
        refs: ['shunt-calculo', 'oxigeno-contenido'],
        nota: 'Asume saturación capilar pulmonar del 100 % y muestra venosa mixta verdadera. No está validado como objetivo terapéutico en pediatría.',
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
      {
        id: 've',
        nombre: 'Ventilación minuto (VE)',
        formula: 'VE = Vt × FR / 1000',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'fr', label: 'Frecuencia respiratoria', unidad: 'rpm', ph: '24' }),
        ],
        fn: (v) => F.ventilacionMinuto(v),
        refs: ['ardsnet'],
        nota: 'Volumen total movilizado por minuto. Incluye el espacio muerto: no equivale a ventilación alveolar.',
      },
      {
        id: 'vr',
        nombre: 'Ventilatory Ratio (VR)',
        formula: 'VR = (VE medida × PaCO₂) / (VE predicha × 37,5 mmHg)',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'fr', label: 'Frecuencia respiratoria', unidad: 'rpm', ph: '24' }),
          campoNum({ k: 'peso', label: 'Peso predicho', unidad: 'kg', ph: '20' }),
          campoNum({ k: 'paco2', label: 'PaCO₂', unidad: 'mmHg', ph: '55' }),
        ],
        fn: (v) => F.ventilatoryRatio(v),
        refs: ['vr-bhalla', 'ventilatory-ratio'],
        nota: 'VE predicha = 0,1 L/min × peso (kg). Un VR < 1,5 se asocia a mejor evolución; ≥ 2 a mayor mortalidad. Es un marcador pronóstico, no una meta terapéutica.',
      },
      {
        id: 'vdt',
        nombre: 'Fracción de espacio muerto alveolar (AVDSf)',
        formula: 'AVDSf = (PaCO₂ − EtCO₂) / PaCO₂',
        campos: [
          campoNum({ k: 'paco2', label: 'PaCO₂', unidad: 'mmHg', ph: '45' }),
          campoNum({ k: 'etco2', label: 'EtCO₂', unidad: 'mmHg', ph: '35' }),
        ],
        fn: (v) => F.fraccionEspacioMuerto(v),
        refs: ['avdsf-yehya', 'espacio-muerto'],
        nota: 'Requiere capnografía y gasometría simultáneas. Valores más altos se asociaron a mortalidad en SDRA pediátrico. No es fiable si el paciente no está intubado o si hay rebreathing.',
      },
      {
        id: 'hfov',
        nombre: 'VAFO: frecuencia inicial orientativa',
        formula: '≤ 12 kg 10 Hz · 13–20 kg 8 Hz · 21–30 kg 6–7 Hz · > 30 kg 5 Hz · % inspiratorio 33 %',
        campos: [campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '12' })],
        fn: (v) => F.hfovInicial(v),
        refs: ['hfov-open-lung'],
        nota: 'Tabla orientativa del PDF para el inicio de la ventilación de alta frecuencia oscilatoria. La estrategia debe individualizarse según la fisiología, el reclutamiento y la PaCO₂; el bias flow mínimo es 20 L/min (20–30 hasta 20 kg y 30–40 entre 20–50 kg).',
      },
      {
        id: 'tiempos-ventilatorios',
        nombre: 'Tiempos ventilatorios (CR, Ti, Te e I:E)',
        formula: 'CR = 60 / FR · Ti = CR / divisor I:E · Te = CR − Ti',
        campos: [
          campoNum({ k: 'fr', label: 'Frecuencia respiratoria', unidad: 'rpm', ph: '24' }),
          campoSel({
            k: 'relacion',
            label: 'Relación I:E',
            opciones: [
              { v: '1:2', l: '1:2' },
              { v: '1:2.5', l: '1:2,5' },
              { v: '1:3', l: '1:3' },
            ],
          }),
          campoSel({
            k: 'grupo',
            label: 'Grupo de edad',
            opciones: [
              { v: 'neonato', l: 'Neonato' },
              { v: 'pediatrico', l: 'Pediátrico' },
              { v: 'adulto', l: 'Adulto' },
            ],
          }),
        ],
        fn: (v) => F.tiemposVentatorios(v),
        refs: ['tiempos-ventilacion-pediatrica', 'tiempos-inspiratorios-neonato'],
        nota: 'El tiempo inspiratorio orientativo del PDF es 0,2–0,8 s en neonatos, 0,6–1,2 s en pediatría y 0,8–1,6 s en adultos. Ajusta a la enfermedad, la mecánica y la sedación; el resultado es un cálculo geométrico, no una orden de programación.',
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
      {
        id: 'cdyn',
        nombre: 'Compliance dinámica (Cdyn)',
        formula: 'Cdyn = Vt / (Ppico − PEEP)',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'ppico', label: 'Presión pico', unidad: 'cmH₂O', ph: '28' }),
          campoNum({ k: 'peep', label: 'PEEP total', unidad: 'cmH₂O', ph: '8' }),
        ],
        fn: (v) => F.complianceDinamica(v),
        refs: ['cdyn-pediatrico'],
        nota: 'Incluye la resistencia de la vía aérea y del tubo: suele ser menor que la compliance estática. Útil como tendencia en el mismo paciente.',
      },
      {
        id: 'tau',
        nombre: 'Constante de tiempo respiratoria (τ)',
        formula: 'τ = Cst × Raw / 1000',
        campos: [
          campoNum({ k: 'cst', label: 'Compliance estática', unidad: 'ml/cmH₂O', ph: '30' }),
          campoNum({ k: 'raw', label: 'Resistencia de la vía aérea', unidad: 'cmH₂O/L/s', ph: '12' }),
        ],
        fn: (v) => F.constanteTiempo(v),
        refs: ['tau-constante'],
        nota: '3τ ≈ 95 % y 5τ ≈ 99 % del vaciado pulmonar pasivo. En enfermedad obstructiva la espiración es más lenta: ajusta la relación I:E o la FR.',
      },
      {
        id: 'mp-kg',
        nombre: 'Potencia mecánica / kg',
        formula: 'MP/kg = MP / peso ideal',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'fr', label: 'Frecuencia respiratoria', unidad: 'rpm', ph: '24' }),
          campoNum({ k: 'ppico', label: 'Presión pico', unidad: 'cmH₂O', ph: '28' }),
          campoNum({ k: 'pplat', label: 'Presión plateau', unidad: 'cmH₂O', ph: '22' }),
          campoNum({ k: 'peep', label: 'PEEP total', unidad: 'cmH₂O', ph: '8' }),
          campoNum({ k: 'peso', label: 'Peso ideal', unidad: 'kg', ph: '20' }),
        ],
        fn: (v) => F.potenciaMecanicaPorPeso(v),
        refs: ['mp-pediatrico', 'pardie-mp'],
        nota: 'En pediatría la potencia mecánica se asocia a mortalidad en SDRA, pero no hay un umbral validado. Normaliza por peso ideal para comparar.',
      },
      {
        id: 'ptp',
        nombre: 'Presión transpulmonar (P_L)',
        formula: 'P_L = Paw − Pes',
        campos: [
          campoNum({ k: 'paw', label: 'Presión de vía aérea (Paw)', unidad: 'cmH₂O', ph: '15' }),
          campoNum({ k: 'pes', label: 'Presión esofágica (Pes)', unidad: 'cmH₂O', ph: '5' }),
        ],
        fn: (v) => F.presionTranspulmonar(v),
        refs: ['ptp-esofagica'],
        nota: 'Requiere balón esofágico correctamente inflado; Pes representa la presión pleural. En el mismo momento mide la distensión real del pulmón.',
      },
      {
        id: 'paw',
        nombre: 'Presión media de vía aérea (Paw)',
        formula: 'Paw = (Ti × PIP + Te × PEEP) / (Ti + Te)',
        campos: [
          campoNum({ k: 'ti', label: 'Tiempo inspiratorio', unidad: 's', ph: '0,8' }),
          campoNum({ k: 'te', label: 'Tiempo espiratorio', unidad: 's', ph: '1,6' }),
          campoNum({ k: 'pip', label: 'Presión inspiratoria pico (PIP)', unidad: 'cmH₂O', ph: '24' }),
          campoNum({ k: 'peep', label: 'PEEP', unidad: 'cmH₂O', ph: '6' }),
        ],
        fn: (v) => F.presionMediaViaAerea(v),
        refs: ['paw-teoria'],
        nota: 'Aproximación a la presión media de vía aérea a partir de una onda rectangular idealizada. La Paw que muestra el ventilador suele ser más fiable para el IO/ISO. Si cambias la FR o el I:E, recalcula Ti y Te antes de usarla.',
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
      {
        id: 'crop',
        nombre: 'Índice CROP',
        formula: 'CROP = Cdyn × PImax × (PaO₂/PAO₂) / FR',
        campos: [
          campoNum({ k: 'vt', label: 'Volumen corriente', unidad: 'ml', ph: '300' }),
          campoNum({ k: 'ppico', label: 'Presión pico', unidad: 'cmH₂O', ph: '28' }),
          campoNum({ k: 'peep', label: 'PEEP total', unidad: 'cmH₂O', ph: '8' }),
          campoNum({ k: 'pimax', label: 'PImax', unidad: 'cmH₂O', ph: '60' }),
          campoNum({ k: 'pao2', label: 'PaO₂', unidad: 'mmHg', ph: '80' }),
          campoNum({ k: 'fio2', label: 'FiO₂', unidad: '% o fracción', ph: '40' }),
          campoNum({ k: 'paco2', label: 'PaCO₂', unidad: 'mmHg', ph: '40' }),
          campoNum({ k: 'patm', label: 'Presión atmosférica (opcional)', unidad: 'mmHg', ph: '760' }),
          campoNum({ k: 'fr', label: 'Frecuencia respiratoria', unidad: 'rpm', ph: '20' }),
        ],
        fn: (v) => F.indiceCrop(v),
        refs: ['yang-tobin', 'crop-pediatrico'],
        nota: 'Corte 13 derivado de adultos. En niños se han propuesto índices modificados por peso; no sustituye la valoración clínica del destete.',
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
      {
        id: 'ag-albumina',
        nombre: 'Anion gap corregido por albúmina',
        formula: 'AGc = AG + 2,5 × (4 − albúmina g/dL)',
        campos: [
          campoNum({ k: 'na', label: 'Na⁺', unidad: 'mEq/L', ph: '140' }),
          campoNum({ k: 'cl', label: 'Cl⁻', unidad: 'mEq/L', ph: '104' }),
          campoNum({ k: 'hco3', label: 'HCO₃⁻', unidad: 'mEq/L', ph: '24' }),
          campoNum({ k: 'albumina', label: 'Albúmina', unidad: 'g/dL', ph: '4' }),
        ],
        fn: (v) => F.anionGapCorregido(v),
        refs: ['ag-albumina'],
        nota: 'La hipoalbuminemia enmascara el anion gap. Si usas albúmina en g/L, conviértela a g/dL antes de introducirla.',
      },
      {
        id: 'na-glucosa',
        nombre: 'Sodio corregido por glucosa',
        formula: 'Na_c = Na + 1,6 × (glucosa − 100) / 100',
        campos: [
          campoNum({ k: 'na', label: 'Na⁺ medido', unidad: 'mEq/L', ph: '130' }),
          campoNum({ k: 'glucosa', label: 'Glucosa', unidad: 'mg/dL', ph: '400' }),
        ],
        fn: (v) => F.sodioCorregidoGlucosa(v),
        refs: ['na-glucosa-katz', 'na-glucosa-hillier'],
        nota: 'Fórmula de Katz con factor 1,6. Hillier demostró una caída media de 2,4 mEq/L por cada 100 mg/dL en hiperglucemia aguda marcada: el resultado es una estimación.',
      },
      {
        id: 'osm-gap',
        nombre: 'Brecha osmolar',
        formula: 'Osm calc = 2 × Na + glucosa/18 + BUN/2,8',
        campos: [
          campoNum({ k: 'na', label: 'Na⁺', unidad: 'mEq/L', ph: '140' }),
          campoNum({ k: 'glucosa', label: 'Glucosa', unidad: 'mg/dL', ph: '100' }),
          campoNum({ k: 'bun', label: 'BUN', unidad: 'mg/dL', ph: '15' }),
          campoNum({ k: 'osmMedida', label: 'Osmolalidad medida', unidad: 'mOsm/kg', ph: '290' }),
        ],
        fn: (v) => F.brechaOsmolar(v),
        refs: ['osm-gap'],
        nota: 'Una brecha > 10 mOsm/kg orienta a etanol, metanol, etilenglicol, isopropanol, cetoacidosis o insuficiencia renal. Si usas urea en mg/dL, divide entre 6 en lugar de 2,8.',
      },
      {
        id: 'osmolalidad',
        nombre: 'Osmolalidad plasmática calculada',
        formula: 'Osm = 2 × Na⁺ + glucosa/18 + BUN/2,8',
        campos: [
          campoNum({ k: 'na', label: 'Na⁺', unidad: 'mEq/L', ph: '140' }),
          campoNum({ k: 'glucosa', label: 'Glucosa', unidad: 'mg/dL', ph: '100' }),
          campoNum({ k: 'bun', label: 'BUN', unidad: 'mg/dL', ph: '15' }),
        ],
        fn: (v) => F.osmolalidad(v),
        refs: ['osmolalidad-choy', 'osm-gap'],
        nota: 'La osmolalidad efectiva (sin BUN) estima la tonicidad responsable del desplazamiento de agua. La fórmula no es universal: otros laboratorios usan factores distintos para glucosa y BUN.',
      },
      {
        id: 'uag',
        nombre: 'Brecha aniónica urinaria (UAG)',
        formula: 'UAG = (Na⁺U + K⁺U) − Cl⁻U',
        campos: [
          campoNum({ k: 'naU', label: 'Na⁺ urinario', unidad: 'mEq/L', ph: '40' }),
          campoNum({ k: 'kU', label: 'K⁺ urinario', unidad: 'mEq/L', ph: '20' }),
          campoNum({ k: 'clU', label: 'Cl⁻ urinario', unidad: 'mEq/L', ph: '80' }),
        ],
        fn: (v) => F.brechaAnionUrinaria(v),
        refs: ['uag-cloruro'],
        nota: 'Ayuda a diferenciar acidosis metabólica hiperclorémica: UAG negativa sugiere pérdidas digestivas; positiva, acidosis tubular renal. Interpreta junto al pH urinario.',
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
      {
        id: 'schwartz',
        nombre: 'TFG estimada (Schwartz)',
        formula: 'TFGe = 0,413 × talla (cm) / creatinina (mg/dL)',
        campos: [
          campoNum({ k: 'talla', label: 'Talla', unidad: 'cm', ph: '110' }),
          campoNum({ k: 'creatinina', label: 'Creatinina sérica', unidad: 'mg/dL', ph: '0,4' }),
        ],
        fn: (v) => F.schwartz(v),
        refs: ['schwartz'],
        nota: 'Ecuación bedside de Schwartz para niños. La creatinina debe medirse con método enzimático idealmente; no es válida en el periodo neonatal ni en situaciones no estables.',
      },
      {
        id: 'diuresis',
        nombre: 'Diuresis horaria',
        formula: 'Diuresis = volumen (mL) / (peso × horas)',
        campos: [
          campoNum({ k: 'volumen', label: 'Volumen orinado', unidad: 'mL', ph: '150' }),
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '15' }),
          campoNum({ k: 'horas', label: 'Periodo', unidad: 'h', ph: '4' }),
        ],
        fn: (v) => F.diuresis(v),
        refs: ['diuresis-kaddourah', 'kdigo-aki'],
        nota: 'Oliguria < 1 mL/kg/h (KDIGO: < 0,5 mL/kg/h durante ≥ 6 h). En neonatos los umbrales son distintos (hasta 0,5–1 mL/kg/h en las primeras 24–48 h); no aplicar este corte sin contexto.',
      },
      {
        id: 'gir',
        nombre: 'Ritmo de infusión de glucosa (GIR)',
        formula: 'GIR = % dextrosa × mL/kg/h / 6',
        campos: [
          campoNum({ k: 'dextrosa', label: 'Concentración de dextrosa', unidad: '%', ph: '10' }),
          campoNum({ k: 'volumen', label: 'Volumen infundido', unidad: 'mL/kg/h', ph: '4' }),
        ],
        fn: (v) => F.gir(v),
        refs: ['gir-angelika'],
        nota: 'Equivale a % × mL/kg/día / 144. Aportes > 8–12 mg/kg/min aumentan el riesgo de hiperglucemia; en prematuros los objetivos suelen ser más bajos.',
      },
      {
        id: 'mantenimiento',
        nombre: 'Líquidos de mantenimiento (regla 4-2-1)',
        formula: '4 mL/kg/h (≤ 10 kg) + 2 (10–20 kg) + 1 (> 20 kg)',
        campos: [campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '18' })],
        fn: (v) => F.mantenimiento421(v),
        refs: ['mantenimiento-holliday', 'mantenimiento-aap'],
        nota: 'Equivalente horario del método Holliday-Segar (100/50/20 mL/kg/día). Incluye las necesidades basales; ajusta por fiebre, pérdidas o restricción. La AAP recomienda además revisar el sodio y evitar la hiponatremia.',
      },
      {
        id: 'agua-libre',
        nombre: 'Déficit de agua libre (hipernatremia)',
        formula: 'Déficit = TBW × peso × (Na/140 − 1)',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '15' }),
          campoNum({ k: 'na', label: 'Na⁺ sérico', unidad: 'mEq/L', ph: '155' }),
          campoSel({
            k: 'factor',
            label: 'Agua corporal total (TBW)',
            opciones: [
              { v: '0.6', l: '0,6 · Niño' },
              { v: '0.7', l: '0,7 · Lactante' },
              { v: '0.5', l: '0,5 · Adulto' },
            ],
          }),
        ],
        fn: (v) => F.deficitAguaLibre(v),
        refs: ['hipernatremia-didsbury'],
        nota: 'El déficit es el agua libre que falta para normalizar el Na. Reponer en ≥ 48 h y descender el Na ≤ 0,5 mmol/L/h para evitar edema cerebral. Ajusta por diuresis y pérdidas en curso.',
      },
      {
        id: 'calcio',
        nombre: 'Calcio total corregido por albúmina',
        formula: 'Ca corregido = Ca + 0,8 × (4 − albúmina)',
        campos: [
          campoNum({ k: 'calcio', label: 'Calcio total', unidad: 'mg/dL', ph: '8,5' }),
          campoNum({ k: 'albumina', label: 'Albúmina', unidad: 'g/dL', ph: '3' }),
        ],
        fn: (v) => F.calcioCorregido(v),
        refs: ['calcio-payne', 'calcio-christensen'],
        nota: 'Fórmula derivada en adultos; en niños y situaciones críticas es preferible medir el calcio ionizado. El resultado se muestra también en mmol/L.',
      },
      {
        id: 'volumen-sanguineo',
        nombre: 'Volumen sanguíneo estimado',
        formula: 'Volumen = peso × mL/kg según grupo de edad',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '18' }),
          campoSel({
            k: 'grupo',
            label: 'Grupo de edad',
            opciones: [
              { v: 'prematuro', l: 'Prematuro · 90 mL/kg (PDF 90–105)' },
              { v: 'termino', l: 'RN a término · 85 mL/kg (revisión 80–90)' },
              { v: 'lactante', l: '> 1 mes · 75 mL/kg' },
              { v: 'mayor1', l: '> 1 año · 70 mL/kg (PDF 65–75)' },
            ],
          }),
        ],
        fn: (v) => F.volumenSanguineo(v),
        refs: ['volumen-sanguineo-pediatrico', 'volumen-sanguineo-componentes'],
        nota: 'Estimación orientativa para valorar pérdidas o volumen circulante; no es una indicación de transfusión. Se usa 90 mL/kg en prematuros (PDF 90–105), 85 en el RN a término (revisión 80–90), 75 entre 1 mes y 1 año y 70 en > 1 año (PDF 65–75; revisión > 2 años 70).',
      },
      {
        id: 'equipo-reanimacion',
        nombre: 'Equipamiento de reanimación por peso',
        formula: 'Grupos estilo Broselow: Gris 3–5 · Rosa 6–7 · Rojo 8–9 · Morado 10–11 · Amarillo 12–14 · Blanco 15–18 · Azul 19–23 · Naranja 24–29 · Verde 30–36 kg',
        tipo: 'equipo',
        refs: ['broselow-equipo', 'broselow-peso'],
        nota: 'Tabla de suministros adaptada del PDF de Fórmulas de utilidad en pediatría, con grupos de peso estilo Broselow. Verifica la disponibilidad y los tamaños concretos con el material y el protocolo de tu servicio. Si el peso queda fuera de 3–36 kg se muestra el grupo más cercano y se avisa; no sustituye el cálculo de dosis ni la valoración clínica.',
      },
      {
        id: 'fena',
        nombre: 'Excreción fraccional de sodio (FeNa)',
        formula: 'FeNa = (Na urinario × Cr sérica) / (Na sérica × Cr urinaria) × 100',
        campos: [
          campoNum({ k: 'naU', label: 'Sodio urinario', unidad: 'mEq/L', ph: '40' }),
          campoNum({ k: 'naS', label: 'Sodio sérico', unidad: 'mEq/L', ph: '140' }),
          campoNum({ k: 'crU', label: 'Creatinina urinaria', unidad: 'mg/dL', ph: '80' }),
          campoNum({ k: 'crS', label: 'Creatinina sérica', unidad: 'mg/dL', ph: '0,8' }),
        ],
        fn: (v) => F.fena(v),
        refs: ['fena-pediatrica', 'fena-interpretacion'],
        nota: 'FeNa < 1 % sugiere avidez renal de sodio (prerrenal o hipovolemia); ≥ 1 % orienta a pérdida renal o lesión tubular. Los diuréticos, las nefropatías pierde-sal y los neonatos (valores basales más altos) reducen su valor discriminativo. En el PDF la razón aparece invertida: la fórmula usada es la estándar.',
      },
      {
        id: 'fek',
        nombre: 'Excreción fraccional de potasio (FEK)',
        formula: 'FEK = (K urinario × Cr sérica) / (K sérica × Cr urinaria) × 100',
        campos: [
          campoNum({ k: 'kU', label: 'Potasio urinario', unidad: 'mEq/L', ph: '40' }),
          campoNum({ k: 'kS', label: 'Potasio sérico', unidad: 'mEq/L', ph: '4' }),
          campoNum({ k: 'crU', label: 'Creatinina urinaria', unidad: 'mg/dL', ph: '80' }),
          campoNum({ k: 'crS', label: 'Creatinina sérica', unidad: 'mg/dL', ph: '0,8' }),
        ],
        fn: (v) => F.fek(v),
        refs: ['fek-adultos', 'fek-sepsis'],
        nota: 'Los intervalos de referencia (4–16 % en sujetos sanos) provienen de adultos; no hay un corte pediátrico específico validado. En hipopotasemia, valores > 16 % orientan a pérdida renal de potasio y < 4 % a causa extrarrenal. Interpreta con el potasio sérico, la función renal y los fármacos.',
      },
      {
        id: 'efp',
        nombre: 'Excreción fraccional de fósforo (EFP)',
        formula: 'EFP = (P urinario × Cr sérica) / (P sérico × Cr urinaria) × 100',
        campos: [
          campoNum({ k: 'pU', label: 'Fósforo urinario', unidad: 'mg/dL', ph: '40' }),
          campoNum({ k: 'pS', label: 'Fósforo sérico', unidad: 'mg/dL', ph: '4,5' }),
          campoNum({ k: 'crU', label: 'Creatinina urinaria', unidad: 'mg/dL', ph: '80' }),
          campoNum({ k: 'crS', label: 'Creatinina sérica', unidad: 'mg/dL', ph: '0,8' }),
        ],
        fn: (v) => F.excrecionFraccionalFosforo(v),
        refs: ['efp-tubular', 'efp-urato-fosfato'],
        nota: 'Resultado orientativo: no existe un punto de corte pediátrico único para la EFP. Interpreta con la fosfatemia, la PTH, la vitamina D, la función renal y, si está disponible, el TmP/GFR. El PDF no aporta umbrales para este cálculo.',
      },
      {
        id: 'upcr',
        nombre: 'Índice proteinuria/creatinuria (UPCR)',
        formula: 'UPCR = proteína urinaria (mg/dL) / creatinina urinaria (mg/dL)',
        campos: [
          campoNum({ k: 'proteinuria', label: 'Proteína urinaria', unidad: 'mg/dL', ph: '100' }),
          campoNum({ k: 'creatinina', label: 'Creatinina urinaria', unidad: 'mg/dL', ph: '50' }),
        ],
        fn: (v) => F.indiceProteinuriaCreatinuria(v),
        refs: ['upcr-pediatrico', 'nefrotico-ipna'],
        nota: 'Usa preferentemente la primera orina de la mañana. En muestra aislada, ≤ 0,2 mg/mg se considera normal y ≥ 2 mg/mg rango nefrótico (equivalente a > 40 mg/m²/h). Los valores intermedios requieren confirmación con proteinuria de 24 h; interpreta según la edad y el método.',
      },
      {
        id: 'proteinuria-superficie',
        nombre: 'Proteinuria por superficie corporal',
        formula: 'Proteinuria = proteína de 24 h (mg) / (SC (m²) × horas)',
        campos: [
          campoNum({ k: 'proteinas', label: 'Proteinuria de 24 h', unidad: 'mg', ph: '800' }),
          campoNum({ k: 'superficie', label: 'Superficie corporal', unidad: 'm²', ph: '0,8' }),
          campoNum({ k: 'horas', label: 'Horas de recolección', unidad: 'h', ph: '24' }),
        ],
        fn: (v) => F.proteinuriaSuperficie(v),
        refs: ['nefrotico-ipna', 'upcr-pediatrico'],
        nota: 'Normal < 4 mg/m²/h; ≥ 40 mg/m²/h corresponde a rango nefrótico. En recolecciones parciales se asume que la muestra representa el periodo recolectado: verifica el volumen, la duración y la adherencia a la recolección.',
      },
      {
        id: 'capacidad-vesical',
        nombre: 'Capacidad vesical esperada',
        formula: '≥ 1 año: (edad en años + 2) × 30 mL · < 1 año: 2,5 × edad en meses + 38 mL',
        campos: [
          campoNum({ k: 'edad', label: 'Edad', unidad: 'años o meses', ph: '6' }),
          campoSel({
            k: 'unidad',
            label: 'Unidad de la edad',
            opciones: [
              { v: 'anios', l: 'Años' },
              { v: 'meses', l: 'Meses' },
            ],
          }),
        ],
        fn: (v) => F.capacidadVesical(v),
        refs: ['capacidad-vesical-koff', 'capacidad-vesical-holmdahl'],
        nota: 'Koff (1983): (edad en años + 2) × 30 mL para ≥ 1 año. Holmdahl (1996), citado por Guerra 2018: 2,5 × edad en meses + 38 mL para < 1 año. El PDF escribe "Mayor 1 año = Edad × 2 × 30" (errata: usar la fórmula de Koff). Es una capacidad esperada, no un volumen de llenado seguro para cistografía.',
      },
    ],
  },
  {
    id: 'cardiovascular',
    titulo: 'Cardiovascular',
    icono: '❤️',
    items: [
      {
        id: 'qtc',
        nombre: 'QTc (Bazett y Fridericia)',
        formula: 'QTc Bazett = QT / √RR · Fridericia = QT / ∛RR',
        campos: [
          campoNum({ k: 'qt', label: 'Intervalo QT', unidad: 'ms', ph: '380' }),
          campoNum({ k: 'fc', label: 'Frecuencia cardíaca', unidad: 'lpm', ph: '120' }),
        ],
        fn: (v) => F.qtc(v),
        refs: ['qtc-aha'],
        nota: 'Bazett sobreestima el QTc en taquicardia; Fridericia es más fiable con FC elevada. Los cortes pediátricos varían con la edad: valora siempre el trazado y los fármacos implicados.',
      },
      {
        id: 'vis',
        nombre: 'Vasoactive-Inotropic Score (VIS)',
        formula: 'VIS = dopamina + dobutamina + 100×(epi + norepi) + 10×milrinona + 10.000×vasopresina',
        campos: [
          campoNum({ k: 'dopamina', label: 'Dopamina', unidad: 'µg/kg/min', ph: '0' }),
          campoNum({ k: 'dobutamina', label: 'Dobutamina', unidad: 'µg/kg/min', ph: '0' }),
          campoNum({ k: 'epinefrina', label: 'Epinefrina', unidad: 'µg/kg/min', ph: '0' }),
          campoNum({ k: 'norepinefrina', label: 'Norepinefrina', unidad: 'µg/kg/min', ph: '0' }),
          campoNum({ k: 'milrinona', label: 'Milrinona', unidad: 'µg/kg/min', ph: '0' }),
          campoNum({ k: 'vasopresina', label: 'Vasopresina', unidad: 'U/kg/min', ph: '0' }),
        ],
        fn: (v) => F.vis(v),
        refs: ['vis-gaies'],
        nota: 'Deja en 0 los fármacos no usados. Visión de la dosis en el momento de la valoración; un VIS alto se asocia a morbimortalidad en lactantes tras cirugía cardíaca.',
      },
      {
        id: 'sipa',
        nombre: 'Shock Index pediátrico ajustado por edad (SIPA)',
        formula: 'SIPA = FC / PAS · > 1,22 (4–6 a) · > 1,00 (7–12 a) · > 0,90 (13–16 a)',
        campos: [
          campoNum({ k: 'fc', label: 'Frecuencia cardíaca', unidad: 'lpm', ph: '130' }),
          campoNum({ k: 'pas', label: 'Presión arterial sistólica', unidad: 'mmHg', ph: '90' }),
          campoNum({ k: 'edad', label: 'Edad', unidad: 'años', ph: '8' }),
        ],
        fn: (v) => F.sipa(v),
        refs: ['sipa-acker', 'sipa-revision'],
        nota: 'Umbrales derivados en trauma pediátrico de 4–16 años; no está validado por debajo de 4 años. Es un signo precoz de shock: no sustituye la valoración clínica ni la presión arterial seriada.',
      },
      {
        id: 'pam',
        nombre: 'Presión arterial media (PAM)',
        formula: 'PAM = (PAS + 2 × PAD) / 3 = PAD + (PAS − PAD) / 3',
        campos: [
          campoNum({ k: 'sistolica', label: 'Presión arterial sistólica', unidad: 'mmHg', ph: '110' }),
          campoNum({ k: 'diastolica', label: 'Presión arterial diastólica', unidad: 'mmHg', ph: '60' }),
        ],
        fn: (v) => F.presionArterialMedia(v),
        refs: ['pam-pediatrica'],
        nota: 'Estimación clásica de la PAM a partir de la presión auscultatoria. En el paciente crítico, la PAM medida de forma invasiva o por oscilometría puede diferir; usa la tendencia, la técnica y el contexto clínico.',
      },
      {
        id: 'ppc',
        nombre: 'Presión de perfusión cerebral (PPC)',
        formula: 'PPC = PAM − PIC · PAM = (PAS + 2 × PAD) / 3',
        campos: [
          campoNum({ k: 'sistolica', label: 'Presión arterial sistólica', unidad: 'mmHg', ph: '110' }),
          campoNum({ k: 'diastolica', label: 'Presión arterial diastólica', unidad: 'mmHg', ph: '60' }),
          campoSel({
            k: 'grupo',
            label: 'Grupo de edad',
            opciones: [
              { v: 'prematuro', l: 'Neonato pretérmino · objetivo ≥ 30' },
              { v: 'termino', l: 'Neonato a término · objetivo ≥ 40' },
              { v: 'lactante', l: '< 1 año · objetivo ≥ 40' },
              { v: '1-2', l: '1–2 años · objetivo ≥ 45' },
              { v: '3-4', l: '3–4 años · objetivo ≥ 50' },
              { v: '5-6', l: '5–6 años · objetivo ≥ 55' },
              { v: '7-10', l: '7–10 años · objetivo ≥ 60' },
              { v: '11-15', l: '11–15 años · objetivo ≥ 65' },
              { v: 'mayor15', l: '> 15 años / adulto · objetivo ≥ 70' },
            ],
          }),
          campoNum({ k: 'pic', label: 'PIC medida (opcional)', unidad: 'mmHg', ph: '15' }),
        ],
        fn: (v) => F.presionPerfusionCerebral(v),
        refs: ['ppc-consenso-2019', 'ppc-tce-edad'],
        nota: 'Si no se registra PIC se asume el umbral de la edad: 15 mmHg en lactantes, 18 en < 8 años y 20 en > 8 años o adultos. La tabla del PDF propone objetivos de PPC por edad; la evidencia pediátrica de TCE grave propone otros umbrales (40/30 mmHg en 0–5 años, 50/35 en 6–11 y 60/50 en ≥ 12) y recomienda individualizar. La PPC no sustituye la monitorización ni el protocolo de neuroprotección.',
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
      {
        id: 'pram',
        nombre: 'PRAM (asma aguda)',
        formula: 'Suma de 5 dominios (total 0–12): leve 0–3 · moderado 4–7 · grave 8–12',
        campos: [
          campoSel({ k: 'retraccionSupra', label: 'Retracción supraesternal', opciones: [{ v: '0', l: '0 · Ausente' }, { v: '2', l: '2 · Presente' }] }),
          campoSel({ k: 'escalenos', label: 'Contracción de escalenos', opciones: [{ v: '0', l: '0 · Ausente' }, { v: '2', l: '2 · Presente' }] }),
          campoSel({ k: 'entradaAire', label: 'Entrada de aire', opciones: [{ v: '0', l: '0 · Normal' }, { v: '1', l: '1 · Disminuida en bases' }, { v: '2', l: '2 · Disminuida en ápices o mínima/ausente' }] }),
          campoSel({ k: 'sibilancias', label: 'Sibilancias', opciones: [{ v: '0', l: '0 · Solo espiratorias' }, { v: '1', l: '1 · Inspiratorias y espiratorias' }, { v: '2', l: '2 · Audibles sin estetoscopio o tórax silente' }] }),
          campoSel({ k: 'spo2', label: 'SpO₂', opciones: [{ v: '0', l: '0 · ≥ 95 %' }, { v: '1', l: '1 · 92–94 %' }, { v: '2', l: '2 · < 92 %' }] }),
        ],
        fn: (v) => F.pram(v),
        refs: ['pram', 'pram-2000'],
        nota: 'Validada de 2 a 17 años. No sustituye la valoración de trabajo respiratorio ni la respuesta al tratamiento broncodilatador.',
      },
      {
        id: 'gcs',
        nombre: 'Glasgow Coma Scale pediátrica',
        formula: 'GCS = ocular (1–4) + verbal (1–5) + motora (1–6)',
        campos: [
          campoSel({
            k: 'ocular',
            label: 'Apertura ocular',
            opciones: [
              { v: '4', l: '4 · Espontánea' },
              { v: '3', l: '3 · A la voz' },
              { v: '2', l: '2 · Al dolor' },
              { v: '1', l: '1 · Ninguna' },
            ],
          }),
          campoSel({
            k: 'verbal',
            label: 'Respuesta verbal (versión pediátrica)',
            opciones: [
              { v: '5', l: '5 · Balbucea, arrulla, orientado' },
              { v: '4', l: '4 · Irritable, llora, confuso' },
              { v: '3', l: '3 · Llora o gime al dolor' },
              { v: '2', l: '2 · Gime al dolor' },
              { v: '1', l: '1 · Ninguna' },
            ],
          }),
          campoSel({
            k: 'motora',
            label: 'Respuesta motora',
            opciones: [
              { v: '6', l: '6 · Obedece órdenes' },
              { v: '5', l: '5 · Localiza el dolor' },
              { v: '4', l: '4 · Retirada al dolor' },
              { v: '3', l: '3 · Flexión anormal' },
              { v: '2', l: '2 · Extensión anormal' },
              { v: '1', l: '1 · Ninguna' },
            ],
          }),
        ],
        fn: (v) => F.gcsPediatrica(v),
        refs: ['gcs-reilly', 'gcs-holmes'],
        nota: 'La respuesta verbal pediátrica cambia con la edad: en lactantes se usan balbuceo, llanto e irritabilidad en lugar de orientación. Documenta siempre el desglose O/V/M, no solo el total.',
      },
      {
        id: 'pelod2',
        nombre: 'PELOD-2',
        formula: 'Suma de 10 variables (5 órganos) · logit = −6,61 + 0,47 × score',
        campos: [
          campoSel({ k: 'gcs', label: 'Glasgow (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '1', l: '1 punto' }, { v: '4', l: '4 puntos' }] }),
          campoSel({ k: 'pupilas', label: 'Pupilas (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '5', l: '5 · Midriasis fija bilateral' }] }),
          campoSel({ k: 'lactato', label: 'Lactato (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '1', l: '1 punto' }, { v: '4', l: '4 puntos' }] }),
          campoSel({ k: 'pam', label: 'Presión arterial media (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '2', l: '2 puntos' }, { v: '3', l: '3 puntos' }, { v: '6', l: '6 puntos' }] }),
          campoSel({ k: 'creatinina', label: 'Creatinina (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '2', l: '2 puntos' }] }),
          campoSel({ k: 'pf', label: 'PaO₂/FiO₂ (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '2', l: '2 puntos' }] }),
          campoSel({ k: 'paco2', label: 'PaCO₂ (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '1', l: '1 punto' }, { v: '3', l: '3 puntos' }] }),
          campoSel({ k: 'ventilacion', label: 'Ventilación invasiva (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '3', l: '3 · Ventilación invasiva' }] }),
          campoSel({ k: 'leucocitos', label: 'Leucocitos (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '2', l: '2 puntos' }] }),
          campoSel({ k: 'plaquetas', label: 'Plaquetas (puntos)', opciones: [{ v: '0', l: '0 puntos' }, { v: '1', l: '1 punto' }, { v: '2', l: '2 puntos' }] }),
        ],
        fn: (v) => F.pelod2(v),
        refs: ['pelod2'],
        nota: 'Puntuación máxima 33 puntos. Usa los puntos que asigna la tabla original a cada variable; una variable no medida se asume normal. La probabilidad de muerte es orientativa y depende del tratamiento.',
      },
      {
        id: 'phoenix',
        nombre: 'Phoenix Sepsis Score',
        formula: 'Suma de 4 sistemas (0–13) · sepsis ≥ 2 · shock séptico si ≥ 2 y cardiovascular > 0',
        campos: [
          campoSel({
            k: 'respiratorio',
            label: 'Respiratorio',
            opciones: [
              { v: '0', l: '0 · P/F ≥ 400 y S/F ≥ 292' },
              { v: '1', l: '1 · P/F < 400 o S/F < 292 con soporte' },
              { v: '2', l: '2 · P/F < 200 o S/F < 220 con ventilación invasiva' },
              { v: '3', l: '3 · P/F < 100 o S/F < 148 con ventilación invasiva' },
            ],
          }),
          campoSel({
            k: 'vasoactivos',
            label: 'Vasoactivos (puntos)',
            opciones: [
              { v: '0', l: '0 · Ninguno' },
              { v: '1', l: '1 · Un vasoactivo o dosis bajas' },
              { v: '2', l: '2 · ≥ 2 vasoactivos o dosis altas' },
            ],
          }),
          campoSel({
            k: 'lactato',
            label: 'Lactato',
            opciones: [
              { v: '0', l: '0 · < 5 mmol/L' },
              { v: '1', l: '1 · 5–10,9 mmol/L' },
              { v: '2', l: '2 · ≥ 11 mmol/L' },
            ],
          }),
          campoSel({
            k: 'pam',
            label: 'Presión arterial media (puntos)',
            opciones: [
              { v: '0', l: '0 · Normal para la edad' },
              { v: '1', l: '1 · Alterada' },
              { v: '2', l: '2 · Muy alterada' },
            ],
          }),
          campoSel({
            k: 'coagulacion',
            label: 'Coagulación (puntos, máx. 2)',
            opciones: [{ v: '0', l: '0 · Sin criterios' }, { v: '1', l: '1 · Un criterio' }, { v: '2', l: '2 · Dos o más criterios' }],
          }),
          campoSel({
            k: 'neurologico',
            label: 'Neurológico (puntos, máx. 2)',
            opciones: [{ v: '0', l: '0 · Normal' }, { v: '1', l: '1 · GCS ≤ 10' }, { v: '2', l: '2 · Pupilas fijas bilaterales o GCS + pupilas' }],
          }),
        ],
        fn: (v) => F.phoenix(v),
        refs: ['phoenix', 'phoenix-r'],
        nota: 'Criterios Phoenix 2024 para sepsis y shock séptico pediátricos. El respiratorio exige soporte; coagulación y neurológico tienen máximo 2 puntos. Variables ausentes se asumen normales en la derivación; no sustituye la valoración clínica.',
      },
      {
        id: 'psofa',
        nombre: 'pSOFA',
        formula: 'Suma de 6 sistemas, 0–4 cada uno (total 0–24)',
        campos: [
          campoSel({
            k: 'respiratorio',
            label: 'Respiratorio (PaO₂/FiO₂ o SpO₂/FiO₂)',
            opciones: [
              { v: '0', l: '0 · P/F ≥ 400 o S/F ≥ 292' },
              { v: '1', l: '1 · P/F 300–399 o S/F 216–291' },
              { v: '2', l: '2 · P/F 200–299 o S/F 148–215' },
              { v: '3', l: '3 · P/F 100–199 o S/F 92–147 con soporte' },
              { v: '4', l: '4 · P/F < 100 o S/F < 92 con soporte' },
            ],
          }),
          campoSel({ k: 'coagulacion', label: 'Coagulación (plaquetas ×10⁹/L)', opciones: [{ v: '0', l: '0 · > 150' }, { v: '1', l: '1 · 100–149' }, { v: '2', l: '2 · 50–99' }, { v: '3', l: '3 · 20–49' }, { v: '4', l: '4 · < 20' }] }),
          campoSel({ k: 'higado', label: 'Hígado (bilirrubina, mg/dL)', opciones: [{ v: '0', l: '0 · < 1,2' }, { v: '1', l: '1 · 1,2–1,9' }, { v: '2', l: '2 · 2,0–5,9' }, { v: '3', l: '3 · 6,0–11,9' }, { v: '4', l: '4 · > 12' }] }),
          campoSel({ k: 'cardiovascular', label: 'Cardiovascular (MAP o vasoactivos)', opciones: [{ v: '0', l: '0 · MAP normal / sin soporte' }, { v: '1', l: '1 · MAP baja para la edad' }, { v: '2', l: '2 · Dopamina ≤ 5 o dobutamina' }, { v: '3', l: '3 · Dopamina > 5 o epi/norepi ≤ 0,1' }, { v: '4', l: '4 · Dopamina > 15 o epi/norepi > 0,1' }] }),
          campoSel({ k: 'snc', label: 'Sistema nervioso central (GCS)', opciones: [{ v: '0', l: '0 · GCS 15' }, { v: '1', l: '1 · GCS 13–14' }, { v: '2', l: '2 · GCS 10–12' }, { v: '3', l: '3 · GCS 6–9' }, { v: '4', l: '4 · GCS < 6' }] }),
          campoSel({ k: 'renal', label: 'Renal (creatinina, mg/dL)', opciones: [{ v: '0', l: '0 · Normal para la edad' }, { v: '1', l: '1 · Levemente elevada' }, { v: '2', l: '2 · 2 veces el valor normal' }, { v: '3', l: '3 · 3–4 veces el valor normal' }, { v: '4', l: '4 · > 4 veces el valor normal' }] }),
        ],
        fn: (v) => F.psofa(v),
        refs: ['psofa'],
        nota: 'Adaptación pediátrica del SOFA (Matics 2017) con criterios cardiovasculares y renales ajustados por edad. Un pSOFA ≥ 8 se ha asociado a mayor mortalidad. No sustituye la valoración clínica.',
      },
      {
        id: 'flacc',
        nombre: 'FLACC (dolor pediátrico)',
        formula: 'Suma de 5 categorías, 0–2 cada una (total 0–10)',
        campos: [
          campoSel({ k: 'cara', label: 'Cara', opciones: [{ v: '0', l: '0 · Sin expresión particular' }, { v: '1', l: '1 · Mueca ocasional, ceño' }, { v: '2', l: '2 · Ceño fijo, dientes apretados' }] }),
          campoSel({ k: 'piernas', label: 'Piernas', opciones: [{ v: '0', l: '0 · Relajadas' }, { v: '1', l: '1 · Inquietas, tensas' }, { v: '2', l: '2 · Pataleo, flexión' }] }),
          campoSel({ k: 'actividad', label: 'Actividad', opciones: [{ v: '0', l: '0 · Tranquilo, decúbito cómodo' }, { v: '1', l: '1 · Retorciéndose, movimientos' }, { v: '2', l: '2 · Arqueado, rígido, sacudidas' }] }),
          campoSel({ k: 'llanto', label: 'Llanto', opciones: [{ v: '0', l: '0 · Sin llanto' }, { v: '1', l: '1 · Quejido o gemido' }, { v: '2', l: '2 · Llanto fuerte o sollozo' }] }),
          campoSel({ k: 'consuelo', label: 'Consuelo', opciones: [{ v: '0', l: '0 · Contento, relajado' }, { v: '1', l: '1 · Se calma con contacto verbal' }, { v: '2', l: '2 · Difícil de consolar' }] }),
        ],
        fn: (v) => F.flacc(v),
        refs: ['flacc-merkel'],
        nota: 'Escala conductual para dolor en niños preverbales. Usa el peor estado observado y recuerda que sedación o analgesia previa pueden enmascarar el dolor. No sustituye la analgesia a demanda.',
      },
      {
        id: 'capd',
        nombre: 'Cornell Assessment of Pediatric Delirium (CAPD)',
        formula: '8 ítems de 0–4 · los 4 primeros en sentido inverso · total 0–32 · positivo ≥ 9',
        campos: [
          campoSel({ k: 'contacto', label: '¿Hace contacto visual con su cuidador?', opciones: [{ v: '4', l: 'Siempre → 0' }, { v: '3', l: 'A menudo → 1' }, { v: '2', l: 'A veces → 2' }, { v: '1', l: 'Rara vez → 3' }, { v: '0', l: 'Nunca → 4' }] }),
          campoSel({ k: 'proposito', label: '¿Sus acciones tienen un propósito?', opciones: [{ v: '4', l: 'Siempre → 0' }, { v: '3', l: 'A menudo → 1' }, { v: '2', l: 'A veces → 2' }, { v: '1', l: 'Rara vez → 3' }, { v: '0', l: 'Nunca → 4' }] }),
          campoSel({ k: 'entorno', label: '¿Es consciente de su entorno?', opciones: [{ v: '4', l: 'Siempre → 0' }, { v: '3', l: 'A menudo → 1' }, { v: '2', l: 'A veces → 2' }, { v: '1', l: 'Rara vez → 3' }, { v: '0', l: 'Nunca → 4' }] }),
          campoSel({ k: 'comunica', label: '¿Comunica necesidades o sentimientos?', opciones: [{ v: '4', l: 'Siempre → 0' }, { v: '3', l: 'A menudo → 1' }, { v: '2', l: 'A veces → 2' }, { v: '1', l: 'Rara vez → 3' }, { v: '0', l: 'Nunca → 4' }] }),
          campoSel({ k: 'inquieto', label: '¿Está inquieto o agitado?', opciones: [{ v: '0', l: 'Nunca (0)' }, { v: '1', l: 'Rara vez (1)' }, { v: '2', l: 'A veces (2)' }, { v: '3', l: 'A menudo (3)' }, { v: '4', l: 'Siempre (4)' }] }),
          campoSel({ k: 'inconsolable', label: '¿Está inconsolable?', opciones: [{ v: '0', l: 'Nunca (0)' }, { v: '1', l: 'Rara vez (1)' }, { v: '2', l: 'A veces (2)' }, { v: '3', l: 'A menudo (3)' }, { v: '4', l: 'Siempre (4)' }] }),
          campoSel({ k: 'hipoactivo', label: '¿Está hipoactivo?', opciones: [{ v: '0', l: 'Nunca (0)' }, { v: '1', l: 'Rara vez (1)' }, { v: '2', l: 'A veces (2)' }, { v: '3', l: 'A menudo (3)' }, { v: '4', l: 'Siempre (4)' }] }),
          campoSel({ k: 'lento', label: '¿Responde lentamente a la interacción?', opciones: [{ v: '0', l: 'Nunca (0)' }, { v: '1', l: 'Rara vez (1)' }, { v: '2', l: 'A veces (2)' }, { v: '3', l: 'A menudo (3)' }, { v: '4', l: 'Siempre (4)' }] }),
        ],
        fn: (v) => F.capd(v),
        refs: ['capd-silver'],
        nota: 'Los ítems 1–4 se puntúan en sentido inverso (4 = siempre). Requiere valorar los hitos del desarrollo del niño; no usar en pacientes con RASS −4 o −5 (no valorables). Puntuación ≥ 9 sugiere delirio.',
      },
      {
        id: 'wat1',
        nombre: 'Withdrawal Assessment Tool-1 (WAT-1)',
        formula: 'Suma de 11 ítems (0–12) · positivo ≥ 3',
        campos: [
          campoSel({ k: 'heces', label: 'Heces líquidas o acuosas (12 h)', opciones: [{ v: '0', l: 'No (0)' }, { v: '1', l: 'Sí (1)' }] }),
          campoSel({ k: 'vomitos', label: 'Vómitos, arcadas o náuseas (12 h)', opciones: [{ v: '0', l: 'No (0)' }, { v: '1', l: 'Sí (1)' }] }),
          campoSel({ k: 'fiebre', label: 'Temperatura > 37,8 °C (12 h)', opciones: [{ v: '0', l: 'No (0)' }, { v: '1', l: 'Sí (1)' }] }),
          campoSel({ k: 'sudoracion', label: 'Sudoración (12 h)', opciones: [{ v: '0', l: 'No (0)' }, { v: '1', l: 'Sí (1)' }] }),
          campoSel({ k: 'agitacion', label: 'Agitación (12 h)', opciones: [{ v: '0', l: 'No (0)' }, { v: '1', l: 'Sí (1)' }] }),
          campoSel({ k: 'sobresalto', label: 'Sobresalto al tacto (observación)', opciones: [{ v: '0', l: 'Ninguno o leve (0)' }, { v: '1', l: 'Moderado o severo (1)' }] }),
          campoSel({ k: 'temblor', label: 'Temblor', opciones: [{ v: '0', l: 'Ninguno o leve (0)' }, { v: '1', l: 'Moderado o severo (1)' }] }),
          campoSel({ k: 'descoordinado', label: 'Movimiento descoordinado o repetitivo', opciones: [{ v: '0', l: 'Ninguno o leve (0)' }, { v: '1', l: 'Moderado o severo (1)' }] }),
          campoSel({ k: 'tono', label: 'Tono muscular', opciones: [{ v: '0', l: 'Normal (0)' }, { v: '1', l: 'Aumentado (1)' }] }),
          campoSel({ k: 'sudorObs', label: 'Sudoración durante la observación', opciones: [{ v: '0', l: 'No (0)' }, { v: '1', l: 'Sí (1)' }] }),
          campoSel({ k: 'recuperacion', label: 'Tiempo hasta recuperar la calma', opciones: [{ v: '0', l: '< 2 min (0)' }, { v: '1', l: '2–5 min (1)' }, { v: '2', l: '> 5 min (2)' }] }),
        ],
        fn: (v) => F.wat1(v),
        refs: ['wat1-franck', 'wat1-validacion'],
        nota: 'Valora abstinencia a opioides y benzodiacepinas en pacientes pediátricos. Se puntúa desde el inicio del descenso y hasta 72 h tras la última dosis. Aplica el estímulo progresivo (SBS) antes de la observación de 1 minuto.',
      },
      {
        id: 'bradenq',
        nombre: 'Braden Q (riesgo de úlcera por presión)',
        formula: '7 ítems de 1–4 (total 7–28) · riesgo ≤ 16',
        campos: [
          campoSel({ k: 'movilidad', label: 'Movilidad', opciones: [{ v: '4', l: '4 · Sin limitación' }, { v: '3', l: '3 · Ligeramente limitada' }, { v: '2', l: '2 · Muy limitada' }, { v: '1', l: '1 · Inmóvil' }] }),
          campoSel({ k: 'actividad', label: 'Actividad', opciones: [{ v: '4', l: '4 · Deambula frecuentemente' }, { v: '3', l: '3 · Ocasionalmente camina' }, { v: '2', l: '2 · Sillón o cuna' }, { v: '1', l: '1 · Encamado' }] }),
          campoSel({ k: 'sensorial', label: 'Percepción sensorial', opciones: [{ v: '4', l: '4 · Sin limitación' }, { v: '3', l: '3 · Ligeramente limitada' }, { v: '2', l: '2 · Muy limitada' }, { v: '1', l: '1 · Totalmente limitada' }] }),
          campoSel({ k: 'humedad', label: 'Exposición a la humedad', opciones: [{ v: '4', l: '4 · Rara vez húmeda' }, { v: '3', l: '3 · Ocasionalmente húmeda' }, { v: '2', l: '2 · A menudo húmeda' }, { v: '1', l: '1 · Constantemente húmeda' }] }),
          campoSel({ k: 'friccion', label: 'Fricción y cizallamiento', opciones: [{ v: '4', l: '4 · Sin problema aparente' }, { v: '3', l: '3 · Problema potencial' }, { v: '2', l: '2 · Problema' }, { v: '1', l: '1 · Problema importante' }] }),
          campoSel({ k: 'nutricion', label: 'Nutrición', opciones: [{ v: '4', l: '4 · Adecuada' }, { v: '3', l: '3 · Adecuada con suplemento' }, { v: '2', l: '2 · Inadecuada' }, { v: '1', l: '1 · Muy inadecuada' }] }),
          campoSel({ k: 'perfusion', label: 'Perfusión tisular', opciones: [{ v: '4', l: '4 · Adecuada' }, { v: '3', l: '3 · Ligeramente alterada' }, { v: '2', l: '2 · Alterada' }, { v: '1', l: '1 · Gravemente alterada' }] }),
        ],
        fn: (v) => F.bradenQ(v),
        refs: ['bradenq-curley'],
        nota: 'A menor puntuación, mayor riesgo. El corte ≤ 16 es el propuesto por Curley en cuidados intensivos pediátricos. Complementa con inspección de la piel y medidas preventivas; no sustituye el juicio clínico.',
      },
    ],
  },
  {
    id: 'quemaduras',
    titulo: 'Quemaduras',
    icono: '🔥',
    items: [
      {
        id: 'parkland',
        nombre: 'Parkland pediátrico (reposición de líquidos)',
        formula: 'Día 1: 3 mL/kg/% SCQ · ½ en 8 h + ½ en 16 h · Día 2: 2,25 mL/kg/% SCQ · más Holliday-Segar',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '18' }),
          campoNum({ k: 'scq', label: 'Superficie quemada (SCQ)', unidad: '%', ph: '25' }),
          campoNum({ k: 'edad', label: 'Edad', unidad: 'años', ph: '4' }),
        ],
        fn: (v) => F.parklandPediatrico(v),
        refs: ['parkland-pediatrico', 'quemaduras-fluidos-ninos'],
        nota: 'Inicia la restitución solo si hay < 2 años con > 15 % SCQ o ≥ 2 años con > 20 % SCQ; si no, usa solo Holliday-Segar. El PDF limita la SCQ al 50 %, no administra KCl en las primeras 24 h y propone diuresis de 1–1,5 mL/kg/h en < 30 kg y 0,5–1 mL/kg/h en > 30 kg. Cuenta el tiempo desde el accidente y ajusta según diuresis y hemodinámica; no sustituye el protocolo del centro de quemados.',
      },
      {
        id: 'lund-browder',
        nombre: 'Superficie quemada (Lund-Browder)',
        formula: 'SCQ (%) = Σ (porcentaje de la región según edad × fracción afectada)',
        tipo: 'lund',
        refs: ['lund-browder-tc', 'lund-browder-comparacion'],
        nota: 'Se usan los valores literales de la tabla del PDF. La suma por columnas de edad es 100 / 100 / 101 / 99 / 100 %, por lo que en 5–9 y 10–15 años el total puede desviarse ±1 %; no normalices sin una decisión clínica explícita. La estimación no sustituye la revisión tras desbridamiento ni la regla de la palma para quemaduras pequeñas.',
      },
    ],
  },
  {
    id: 'nutricion',
    titulo: 'Nutrición',
    icono: '🍼',
    items: [
      {
        id: 'requerimientos-np',
        nombre: 'Requerimientos de NP por edad y fase',
        formula: 'Energía (tabla 2.3) + aminoácidos (2.4) + lípidos (2.5) + glucosa (2.6 y 2.8) × peso; techos diarios',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '10' }),
          campoNum({ k: 'edad', label: 'Edad', unidad: 'años', ph: '1' }),
          campoSel({
            k: 'fase',
            label: 'Fase clínica',
            opciones: [
              { v: 'aguda', l: 'Fase aguda' },
              { v: 'estable', l: 'Fase de estabilidad' },
              { v: 'recuperacion', l: 'Fase de recuperación' },
            ],
          }),
        ],
        fn: (v) => F.requerimientosNp(v),
        refs: ['nutricion-hospitalaria-vh-2022', 'npt-energia', 'npt-aminoacidos', 'npt-lipidos', 'npt-carbohidratos'],
        nota: 'Rangos orientativos de la guía de Vall d’Hebron para paciente crítico y estable. La glucosa se agrupa por peso (28 días–10 kg, 11–30, 31–45 y > 45 kg) y el resto por edad; la fase aguda es la de soporte vital. No cubre prematuros ni recién nacidos de la unidad neonatal: usa su protocolo específico. Individualiza según calorimetría, enfermedad y tolerancia.',
      },
      {
        id: 'electrolitos-np',
        nombre: 'Electrolitos y minerales en NP',
        formula: 'Na, Cl 2–3 mEq/kg/día · K 1–3 mEq/kg/día · Ca, P y Mg según edad (tablas 2.9 y 2.11) × peso',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '10' }),
          campoSel({
            k: 'grupoEdad',
            label: 'Grupo de edad',
            opciones: [
              { v: '0-6m', l: 'Lactante < 6 meses' },
              { v: '6-12m', l: 'Lactante 6–12 meses' },
              { v: '1-18a', l: 'Niño/adolescente 1–18 años' },
            ],
          }),
        ],
        fn: (v) => F.electrolitosNp(v),
        refs: ['nutricion-hospitalaria-vh-2022', 'npt-guias'],
        nota: 'Resumen de las tablas 2.9 y 2.11. En lactantes mayores de un mes Na, Cl y K son 2–3, 2–3 y 1–3 mEq/kg/día; en el resto se aplican los mismos rangos y se individualizan en adolescentes. Ajusta siempre por iones séricos y pérdidas digestivas. El calcio y el fósforo pueden precipitar: valora glicerofosfato o vías separadas. En acidosis puede preferirse acetato.',
      },
      {
        id: 'mezcla-np',
        nombre: 'Mezcla de NP paso a paso',
        formula: 'Aminoácidos → N = g/6,25 → volumen de la solución → kcal proteicas → glucosa = (kcal − proteicas)/3,4 → concentración y osmolaridad estimada · GIR',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '10' }),
          campoNum({ k: 'liquidos', label: 'Volumen total de líquidos', unidad: 'mL/día', ph: '1100' }),
          campoNum({ k: 'calorias', label: 'Energía total', unidad: 'kcal/día', ph: '400' }),
          campoNum({ k: 'proteinas', label: 'Aminoácidos o proteínas', unidad: 'g/día', ph: '15' }),
          campoNum({ k: 'concAmino', label: 'Concentración de aminoácidos', unidad: '% (g/100 mL)', ph: '10' }),
          campoNum({ k: 'lipidos', label: 'Lípidos (opcional)', unidad: 'g/día', ph: '5' }),
          campoSel({
            k: 'modalidad',
            label: 'Modalidad de lípidos',
            opciones: [
              { v: 'separada', l: 'Vía separada (como la nota)' },
              { v: 'ternaria', l: 'Mezcla ternaria (incluidos en el total)' },
            ],
          }),
        ],
        fn: (v) => F.mezclaNp(v),
        refs: ['nutricion-hospitalaria-vh-2022', 'npt-guias'],
        nota: 'Sigue el orden de la nota de Nutrición Parenteral: proteínas → nitrógeno → volumen de aminoácidos → calorías proteicas → calorías no proteicas → glucosa → concentración → osmolaridad → lípidos. Corrige la aritmética del ejemplo de la nota (N = proteínas/6,25; la glucosa se calcula tras restar las kcal proteicas) y usa el umbral periférico de 900 mOsm/L de la guía. La osmolaridad mostrada solo estima la contribución de la glucosa (no incluye electrolitos ni otros solutos). Con lípidos por vía separada, sus kcal y volumen son adicionales al total introducido. Comprueba límites, vía y estabilidad con Farmacia; no es una prescripción.',
      },
      {
        id: 'proteinas-np',
        nombre: 'Proteínas: aporte y velocidad de infusión',
        formula: 'g/día = peso × g/kg/día · volumen (mL) = g / (concentración / 100) · kcal = g × 4 · mL/h = volumen / horas · g/kg/h = dosis / horas · mg/kg/h = g/kg/h × 1000 · mg/kg/min = mg/kg/h / 60',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '10' }),
          campoNum({ k: 'dosis', label: 'Aporte de aminoácidos', unidad: 'g/kg/día', ph: '2' }),
          campoSel({
            k: 'concentracion',
            label: 'Concentración de aminoácidos',
            opciones: [
              { v: '10', l: '10 %' },
              { v: '5', l: '5 %' },
              { v: '20', l: '20 %' },
            ],
          }),
          campoNum({ k: 'horas', label: 'Horas de infusión (opcional)', unidad: 'h', ph: '24' }),
        ],
        fn: (v) => F.proteinasNp(v),
        refs: ['nutricion-hospitalaria-vh-2022', 'npt-aminoacidos', 'npt-energia'],
        nota: 'Calcula gramos, volumen de la solución de aminoácidos, kcal, mL/h y dosis por hora (g/kg/h, mg/kg/h y mg/kg/min). Si dejas las horas vacías se asumen 24 h. La dosis por hora = dosis diaria / horas; si partes de una velocidad en g/kg/h, las horas = dosis diaria / velocidad. Techo orientativo: 3 g/kg/día o 110 g/día (tabla 2.4); en paciente crítico individualiza el aporte y vigila urea, osmolaridad y tolerancia. Verifica acceso venoso, compatibilidad y estabilidad con Farmacia; no es una prescripción.',
      },
      {
        id: 'lipidos-np',
        nombre: 'Lípidos: aporte y velocidad de infusión',
        formula: 'g/día = peso × g/kg/día · volumen (mL) = g / (concentración / 100) · kcal = g × 10 · mL/h = volumen / horas · g/kg/h = dosis / horas · mg/kg/h = g/kg/h × 1000 · mg/kg/min = mg/kg/h / 60',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '10' }),
          campoNum({ k: 'dosis', label: 'Aporte de lípidos', unidad: 'g/kg/día', ph: '3' }),
          campoSel({
            k: 'concentracion',
            label: 'Concentración de la emulsión',
            opciones: [
              { v: '20', l: '20 %' },
              { v: '10', l: '10 %' },
            ],
          }),
          campoNum({ k: 'horas', label: 'Horas de infusión (opcional)', unidad: 'h', ph: '24' }),
        ],
        fn: (v) => F.lipidosNp(v),
        refs: ['nutricion-hospitalaria-vh-2022', 'npt-lipidos', 'npt-energia'],
        nota: 'Calcula gramos, volumen de la emulsión, kcal, mL/h y dosis por hora (g/kg/h, mg/kg/h y mg/kg/min). Si dejas las horas vacías se asumen 24 h. La dosis por hora = dosis diaria / horas; si partes de una velocidad en g/kg/h, las horas = dosis diaria / velocidad. La emulsión al 20 % aporta 0,2 g/mL y se estima 10 kcal/g. Techo orientativo: 4 g/kg/día u 80 g/día (tabla 2.5), con inicio y progresión graduales (0,5–1 g/kg/día). No administres bolos; verifica filtros, compatibilidad y triglicéridos. No es una prescripción.',
      },
      {
        id: 'carbohidratos-np',
        nombre: 'Carbohidratos: aporte, GIR y velocidad',
        formula: 'g/día = peso × g/kg/día · volumen (mL) = g / (dextrosa / 100) · kcal = g × 3,4 · GIR = g / peso / 1440 × 1000 · mL/h = volumen / horas · g/kg/h = dosis / horas · mg/kg/h = g/kg/h × 1000 · mg/kg/min = mg/kg/h / 60',
        campos: [
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '10' }),
          campoNum({ k: 'dosis', label: 'Aporte de glucosa', unidad: 'g/kg/día', ph: '8' }),
          campoSel({
            k: 'concentracion',
            label: 'Concentración de dextrosa',
            opciones: [
              { v: '10', l: '10 %' },
              { v: '5', l: '5 %' },
              { v: '12.5', l: '12,5 %' },
              { v: '20', l: '20 %' },
              { v: '30', l: '30 %' },
              { v: '50', l: '50 %' },
            ],
          }),
          campoNum({ k: 'horas', label: 'Horas de infusión (opcional)', unidad: 'h', ph: '24' }),
        ],
        fn: (v) => F.carbohidratosNp(v),
        refs: ['nutricion-hospitalaria-vh-2022', 'npt-carbohidratos', 'npt-guias'],
        nota: 'Calcula gramos, volumen de dextrosa, kcal, GIR, mL/h, dosis por hora (g/kg/h, mg/kg/h y mg/kg/min) y osmolaridad glucídica estimada. Si dejas las horas vacías se asumen 24 h. La dosis por hora = dosis diaria / horas; si partes de una velocidad en g/kg/h, las horas = dosis diaria / velocidad. Techo orientativo: 24 g/kg/día o 250 g/día (tabla 2.6); un GIR > 10 mg/kg/min obliga a revisar peso y fase (tabla 2.8). La osmolaridad estimada (55,5 mOsm/L por 1 g/100 mL) solo refleja la glucosa; por encima de 900 mOsm/L se aconseja valorar vía central. Individualiza y verifica con Farmacia; no es una prescripción.',
      },
      {
        id: 'geb',
        nombre: 'Gasto energético basal (Schofield)',
        formula: '0–3: 59,51×P − 30,33 (M) · 58,31×P − 31,07 (F) · 3–10: 22,706×P + 504,3 (M) · 20,315×P + 485,9 (F) · 10–18: 13,384×P + 692,6 (M) · 17,686×P + 658,2 (F)',
        campos: [
          campoSel({
            k: 'sexo',
            label: 'Sexo',
            opciones: [
              { v: 'M', l: 'Masculino' },
              { v: 'F', l: 'Femenino' },
            ],
          }),
          campoNum({ k: 'edad', label: 'Edad', unidad: 'años', ph: '8' }),
          campoNum({ k: 'peso', label: 'Peso', unidad: 'kg', ph: '25' }),
        ],
        fn: (v) => F.gastoEnergeticoBasal(v),
        refs: ['schofield-revision', 'schofield-original'],
        nota: 'Ecuaciones de Schofield para estimar el GEB entre 0 y 18 años con los coeficientes de la revisión sistemática pediátrica. El PDF redondea algunos valores (58,29/−31,05; 20,3/+486; 17,7/+659; 59,48; 22,7/+505; 13,4/+693); se usan los de la revisión. Es una estimación, no una prescripción: ajusta por estado clínico, actividad y objetivos nutricionales.',
      },
      {
        id: 'npt',
        nombre: 'Distribución orientativa de nutrición parenteral',
        formula: 'CHO 55 % (3,4 kcal/g) · proteínas 15 % (4 kcal/g) · lípidos 30 % (9,5 kcal/g) · N = proteínas/6,25 · RCN = kcal no proteicas/g N · RCP = kcal no proteicas/g proteína',
        campos: [
          campoNum({ k: 'calorias', label: 'Energía total prescrita', unidad: 'kcal/día', ph: '1000' }),
          campoNum({ k: 'peso', label: 'Peso (opcional)', unidad: 'kg', ph: '20' }),
        ],
        fn: (v) => F.distribucionNpt(v),
        refs: ['npt-guias', 'npt-energia', 'npt-aminoacidos', 'npt-lipidos', 'npt-carbohidratos'],
        nota: 'Herramienta orientativa de distribución, no una prescripción. Los rangos de macronutrientes y las relaciones RCN/RCP deben individualizarse según edad, patología, tolerancia y las guías ESPGHAN/ESPEN/ESPR/CSPEN. Verifica osmolaridad, vía, electrolitos y volumen antes de prescribir. El ejemplo usa 55 % CHO, 15 % proteínas y 30 % lípidos.',
      },
    ],
  },
  {
    id: 'diabetes',
    titulo: 'Diabetes',
    icono: '🩸',
    items: [
      {
        id: 'rgi',
        nombre: 'Razón glucosa/insulina (RGI)',
        formula: 'RGI = 450 / dosis total diaria de insulina (UI/día)',
        campos: [campoNum({ k: 'dosisTotal', label: 'Dosis total diaria de insulina', unidad: 'UI/día', ph: '39' })],
        fn: (v) => F.rgi(v),
        refs: ['dm-conteo-hc', 'dm-ratio-insulina', 'dm-ispad-insulina'],
        nota: 'Regla orientativa: 1 UI de insulina rápida cubre los gramos de hidratos de carbono que indica el RGI. La dosis total diaria debe individualizarse (prepúber 0,5–1,0; púber ≈ 1,0; pospúber 1,2–1,5 UI/kg/día según el PDF). Verifica con el equipo de diabetes y la pauta real; no modifiques insulina sin supervisión.',
      },
      {
        id: 'factor-correccion',
        nombre: 'Factor de corrección de insulina (FC)',
        formula: 'FC = 1800 / dosis total diaria · 1500 si resistencia a la insulina',
        campos: [
          campoNum({ k: 'dosisTotal', label: 'Dosis total diaria de insulina', unidad: 'UI/día', ph: '39' }),
          campoSel({
            k: 'resistencia',
            label: 'Resistencia a la insulina',
            opciones: [
              { v: '0', l: 'No · usar 1800' },
              { v: '1', l: 'Sí · usar 1500' },
            ],
          }),
        ],
        fn: (v) => F.factorCorreccion(v),
        refs: ['dm-ispad-insulina', 'dm-ratio-insulina'],
        nota: 'Estimación orientativa de cuánto desciende la glucemia con 1 UI de insulina rápida. La resistencia y la sensibilidad individual modifican el factor; valida con el equipo de diabetes y ajusta por las tendencias de glucosa. No la uses para decisiones automáticas ni en urgencias sin protocolo.',
      },
      {
        id: 'bolo-prandial',
        nombre: 'Bolo prandial de insulina',
        formula: 'Bolo prandial = gramos de hidratos de carbono / RGI',
        campos: [
          campoNum({ k: 'gramosHc', label: 'Hidratos de carbono de la comida', unidad: 'g', ph: '45' }),
          campoNum({ k: 'rgi', label: 'RGI', unidad: 'g/UI', ph: '11,5' }),
        ],
        fn: (v) => F.boloInsulinaPrandial(v),
        refs: ['dm-conteo-hc', 'dm-ratio-insulina'],
        nota: 'Redondea el bolo según la pauta, el tipo de insulina y el dispositivo. Cuenta los hidratos de carbono con precisión y considera la glucemia preprandial, el ejercicio y la tendencia de la monitorización continua; no sustituye el plan individual de insulina.',
      },
      {
        id: 'bolo-corrector',
        nombre: 'Bolo corrector de insulina',
        formula: 'Corrector = (glucemia actual − glucemia meta) / factor de corrección · sumar al bolo prandial si corresponde',
        campos: [
          campoNum({ k: 'glucosaActual', label: 'Glucemia actual', unidad: 'mg/dL', ph: '187' }),
          campoNum({ k: 'glucosaMeta', label: 'Glucemia meta', unidad: 'mg/dL', ph: '120' }),
          campoNum({ k: 'factorCorreccion', label: 'Factor de corrección', unidad: 'mg/dL por UI', ph: '48,7' }),
          campoNum({ k: 'boloPrandial', label: 'Bolo prandial (opcional)', unidad: 'UI', ph: '3,6' }),
        ],
        fn: (v) => F.boloInsulinaCorrector(v),
        refs: ['dm-ispad-insulina', 'dm-conteo-hc'],
        nota: 'Metas orientativas del PDF: lactantes 180–200 mg/dL, preescolares 100–180 y escolares/adolescentes 80–120 mg/dL (individualizar). Si la glucemia está en meta o por debajo no se añade corrector con esta regla; ante hipoglucemia, trata según protocolo. Redondea y valida con el equipo de diabetes.',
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
          ${r.isbn ? `<span class="isbn">ISBN ${r.isbn}</span>` : ''}
        </p>
      </li>`
    )
    .join('');
  return `<details class="fuentes"><summary>Fuentes (${ids.length})</summary><ul>${lista}</ul></details>`;
}

function montarEquipo(art, item) {
  const campos = el('div', 'campos equipo-campos');
  const etiquetaPeso = el('label', 'campo');
  etiquetaPeso.appendChild(el('span', 'etiqueta', 'Peso <em>(kg)</em>'));
  const entradaPeso = el('input');
  entradaPeso.type = 'text';
  entradaPeso.inputMode = 'decimal';
  entradaPeso.autocomplete = 'off';
  entradaPeso.autocapitalize = 'off';
  entradaPeso.spellcheck = false;
  entradaPeso.placeholder = '18';
  entradaPeso.dataset.k = 'peso';
  etiquetaPeso.appendChild(entradaPeso);
  campos.appendChild(etiquetaPeso);

  const selector = el('div', 'equipo-colores');
  selector.setAttribute('role', 'group');
  selector.setAttribute('aria-label', 'Grupo de equipamiento por color');
  const botones = F.EQUIPO_REANIMACION.map((grupo) => {
    const b = el('button', 'equipo-color');
    b.type = 'button';
    b.dataset.grupo = grupo.id;
    b.style.setProperty('--color-grupo', grupo.colorHex);
    b.innerHTML = `<span class="equipo-punto" aria-hidden="true"></span><span>${grupo.color}</span><small>${grupo.peso}</small>`;
    b.addEventListener('click', () => {
      entradaPeso.value = '';
      pintar(grupo, { fuera: false });
    });
    selector.appendChild(b);
    return { grupo, b };
  });
  campos.appendChild(selector);
  art.appendChild(campos);

  const salida = el('div', 'resultado info');
  salida.dataset.resultado = '';
  art.appendChild(salida);

  const contenedorTabla = el('div', 'equipo-tabla');
  art.appendChild(contenedorTabla);

  const comunes = el('details', 'equipo-comun');
  comunes.appendChild(el('summary', null, 'Fórmulas y notas comunes'));
  const listaComun = el('ul', 'equipo-comun-lista');
  [
    ['Tubo endotraqueal (TET)', F.EQUIPO_COMUN.tet],
    ['Profundidad de inserción', F.EQUIPO_COMUN.profundidad],
    ['Agujas intraóseas', F.EQUIPO_COMUN.agujasIo],
    ['Grosor de catéter', F.EQUIPO_COMUN.grosorCateter],
  ].forEach(([titulo, texto]) => {
    const li = el('li');
    li.appendChild(el('strong', null, titulo));
    li.appendChild(el('span', null, texto));
    listaComun.appendChild(li);
  });
  comunes.appendChild(listaComun);
  art.appendChild(comunes);

  const extras = el('div', 'equipo-extras');
  F.EQUIPO_ADICIONAL.forEach((tablaDatos) => {
    const detalle = el('details', 'equipo-extra');
    detalle.appendChild(el('summary', null, tablaDatos.titulo));
    const scroll = el('div', 'tabla-scroll');
    const tabla = el('table');
    const thead = el('thead');
    const filaCab = el('tr');
    tablaDatos.columnas.forEach((columna) => {
      const th = el('th', null, columna);
      th.scope = 'col';
      filaCab.appendChild(th);
    });
    thead.appendChild(filaCab);
    tabla.appendChild(thead);
    const tbody = el('tbody');
    tablaDatos.filas.forEach((fila) => {
      const tr = el('tr');
      fila.forEach((celda) => tr.appendChild(el('td', null, celda)));
      tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    scroll.appendChild(tabla);
    detalle.appendChild(scroll);
    extras.appendChild(detalle);
  });
  art.appendChild(extras);

  const filasEquipo = (grupo) => [
    ['Color y grupo', `${grupo.color} · ${grupo.grupo}`],
    ['Peso aproximado', grupo.peso],
    ['Mascarilla facial', grupo.mascarilla],
    ['Bolsa de reanimación', grupo.bolsa],
    ['Máscara de O₂ (NRH)', grupo.nrh],
    ['Sonda de aspiración (F)', grupo.aspiracion],
    ['Manguito de presión arterial', grupo.manguito],
    ['Catéter IV (G)', grupo.iv],
    ['Aguja intraósea (G)', grupo.ioGauge],
    ['Sonda nasogástrica (F)', grupo.sng],
    ['Sonda urinaria (F)', grupo.sondaUrinaria],
    ['Tubo torácico (F)', grupo.tuboToracico],
    ['Catéter venoso central (Fr)', grupo.cvc],
  ];

  let actual = F.EQUIPO_REANIMACION[0];
  const pintar = (grupo, { fuera = false } = {}) => {
    actual = grupo;
    botones.forEach(({ grupo: g, b }) => {
      const activo = g.id === grupo.id;
      b.classList.toggle('activo', activo);
      b.setAttribute('aria-pressed', String(activo));
    });
    salida.className = `resultado ${fuera ? 'alerta' : 'info'}`;
    salida.innerHTML = `<span class="valor">${grupo.color} <em>${grupo.peso}</em></span><span class="texto">${grupo.grupo}${fuera ? ' · peso fuera de la tabla: se muestra el grupo más cercano' : ''}</span>`;
    contenedorTabla.innerHTML = '';
    const tabla = el('table', 'tabla-equipo');
    const tbody = el('tbody');
    filasEquipo(grupo).forEach(([parametro, valor]) => {
      const tr = el('tr');
      tr.appendChild(el('th', null, parametro));
      tr.lastChild.scope = 'row';
      tr.appendChild(el('td', null, valor));
      tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    contenedorTabla.appendChild(tabla);
  };

  entradaPeso.addEventListener('input', () => {
    if (String(entradaPeso.value).trim() === '') return;
    const resultado = F.grupoEquipoReanimacion(entradaPeso.value);
    if (resultado) pintar(resultado.grupo, { fuera: resultado.fuera });
  });

  pintar(actual);
  return () => {
    entradaPeso.value = '';
    pintar(F.EQUIPO_REANIMACION[0], { fuera: false });
  };
}

function montarLund(art, item) {
  const campos = el('div', 'campos');
  const etiquetaEdad = el('label', 'campo');
  etiquetaEdad.appendChild(el('span', 'etiqueta', 'Grupo de edad'));
  const selectEdad = el('select');
  selectEdad.dataset.k = 'edad';
  F.LUND_EDADES.forEach((edad) => {
    const opcion = el('option', null, edad.label);
    opcion.value = edad.id;
    selectEdad.appendChild(opcion);
  });
  etiquetaEdad.appendChild(selectEdad);
  campos.appendChild(etiquetaEdad);
  art.appendChild(campos);

  const grid = el('div', 'lund-regiones');
  const entradas = new Map();
  F.LUND_REGIONES.forEach((region) => {
    const fila = el('label', 'lund-region');
    const maximo = Math.max(...region.valores);
    fila.appendChild(el('span', 'lund-region-nombre', `${region.nombre} <em>(${maximo} % máx.)</em>`));
    const entrada = el('input');
    entrada.type = 'text';
    entrada.inputMode = 'decimal';
    entrada.autocomplete = 'off';
    entrada.autocapitalize = 'off';
    entrada.spellcheck = false;
    entrada.placeholder = '0';
    entrada.dataset.region = region.id;
    fila.appendChild(entrada);
    grid.appendChild(fila);
    entradas.set(region.id, entrada);
  });
  art.appendChild(grid);

  const salida = el('div', 'resultado vacio');
  salida.dataset.resultado = '';
  salida.innerHTML = '<span class="valor">—</span><span class="texto">Introduce el porcentaje afectado de cada región</span>';
  art.appendChild(salida);

  const actualizar = () => {
    const regiones = {};
    let alguno = false;
    entradas.forEach((entrada, id) => {
      const valor = String(entrada.value).trim();
      if (valor !== '') {
        regiones[id] = valor;
        alguno = true;
      }
    });
    if (!alguno) {
      salida.className = 'resultado vacio';
      salida.innerHTML = '<span class="valor">—</span><span class="texto">Introduce el porcentaje afectado de cada región</span>';
      return;
    }
    const resultado = F.lundBrowder({ edad: selectEdad.value, regiones });
    if (!resultado) {
      salida.className = 'resultado vacio';
      salida.innerHTML = '<span class="valor">—</span><span class="texto">Revisa los porcentajes (0–100)</span>';
      return;
    }
    salida.className = 'resultado info';
    salida.innerHTML = `<span class="valor">${resultado.valor.toLocaleString('es-ES')} <em>% SCQ</em></span><span class="texto">${resultado.texto}</span>`;
  };

  grid.addEventListener('input', actualizar);
  selectEdad.addEventListener('change', actualizar);
  actualizar();
  return () => {
    entradas.forEach((entrada) => { entrada.value = ''; });
    selectEdad.selectedIndex = 0;
    actualizar();
  };
}

function pintarResultado(salida, r) {
  salida.innerHTML = '';
  salida.className = `resultado ${r.nivel || 'info'}`;
  const estructurado = Boolean((r.filas && r.filas.length) || (r.pasos && r.pasos.length) || (r.avisos && r.avisos.length));
  if (estructurado) salida.classList.add('estructurado');

  const cabecera = el('div', 'resultado-cabecera');
  const valor = el('span', 'valor');
  valor.textContent = typeof r.valor === 'number' ? r.valor.toLocaleString('es-ES') : (r.valor === null || r.valor === undefined ? '—' : String(r.valor));
  if (r.unidad) {
    const unidad = el('em');
    unidad.textContent = ` ${r.unidad}`;
    valor.appendChild(unidad);
  }
  cabecera.appendChild(valor);
  if (r.resumen) {
    const resumen = el('span', 'resultado-resumen');
    resumen.textContent = r.resumen;
    cabecera.appendChild(resumen);
  }
  salida.appendChild(cabecera);

  if (r.filas && r.filas.length) {
    const filas = el('dl', 'resultado-filas');
    r.filas.forEach((f) => {
      const fila = el('div', 'resultado-fila');
      const dt = el('dt');
      dt.textContent = f.etiqueta;
      fila.appendChild(dt);
      const dd = el('dd');
      const fuerte = el('strong');
      fuerte.textContent = f.valor;
      dd.appendChild(fuerte);
      if (f.unidad) {
        const unidad = el('small');
        unidad.textContent = f.unidad;
        dd.appendChild(document.createTextNode(' '));
        dd.appendChild(unidad);
      }
      fila.appendChild(dd);
      filas.appendChild(fila);
    });
    salida.appendChild(filas);
  }

  if (r.pasos && r.pasos.length) {
    const detalle = el('details', 'resultado-desglose');
    detalle.appendChild(el('summary', null, 'Desglose del cálculo'));
    const lista = el('ol');
    r.pasos.forEach((paso) => {
      const li = el('li');
      li.textContent = paso;
      lista.appendChild(li);
    });
    detalle.appendChild(lista);
    salida.appendChild(detalle);
  }

  if (r.avisos && r.avisos.length) {
    const avisos = el('ul', 'resultado-avisos');
    r.avisos.forEach((aviso) => {
      const li = el('li');
      li.textContent = aviso;
      avisos.appendChild(li);
    });
    salida.appendChild(avisos);
  }

  if (!estructurado && r.texto) {
    const texto = el('span', 'texto');
    texto.textContent = r.texto;
    salida.appendChild(texto);
  }
}

function crearTarjeta(item) {
  const art = el('article', 'tarjeta');
  const primeraRef = refsPorId.get(item.refs?.[0]);
  const nivel = primeraRef ? primeraRef.nivel : 'sin-validar';

  const cabecera = el('div', 'cabecera-tarjeta');
  const filaTitulo = el('div', 'cabecera-titulo');
  filaTitulo.appendChild(el('h3', null, item.nombre));
  const btnFavorito = el('button', 'btn-favorito');
  btnFavorito.type = 'button';
  const pintarFavorito = () => {
    const activo = esFavorito(item.id);
    btnFavorito.textContent = activo ? '★' : '☆';
    btnFavorito.classList.toggle('activo', activo);
    btnFavorito.setAttribute('aria-pressed', String(activo));
    btnFavorito.setAttribute('aria-label', activo ? `Quitar ${item.nombre} de favoritos` : `Añadir ${item.nombre} a favoritos`);
    btnFavorito.title = activo ? 'Quitar de favoritos' : 'Añadir a favoritos';
  };
  pintarFavorito();
  btnFavorito.addEventListener('click', (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    alternarFavorito(item.id);
    pintarFavorito();
  });
  filaTitulo.appendChild(btnFavorito);
  cabecera.appendChild(filaTitulo);
  cabecera.insertAdjacentHTML('beforeend', chipNivel(nivel));
  art.appendChild(cabecera);
  art.appendChild(el('code', 'formula', item.formula));

  if (item.tipo === 'equipo' || item.tipo === 'lund') {
    const limpiarExtra = item.tipo === 'equipo' ? montarEquipo(art, item) : montarLund(art, item);
    art.appendChild(el('p', 'nota', item.nota || ''));
    art.insertAdjacentHTML('beforeend', bloqueFuentes(item.refs));
    const limpiar = el('button', 'limpiar', 'Limpiar');
    limpiar.type = 'button';
    limpiar.addEventListener('click', limpiarExtra);
    art.appendChild(limpiar);
    return art;
  }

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

  const tablaRef = TABLAS_REFERENCIA[item.id];
  let cuerpoTabla = null;
  let filasTabla = [];
  if (tablaRef) {
    const detalle = el('details', 'valores-referencia');
    detalle.appendChild(el('summary', null, 'Valores de referencia'));
    const tabla = el('table');
    const thead = el('thead');
    const filaCab = el('tr');
    (tablaRef.columnas || ['Valor', 'Interpretación']).forEach((c) => {
      const th = el('th', null, c);
      th.scope = 'col';
      filaCab.appendChild(th);
    });
    thead.appendChild(filaCab);
    tabla.appendChild(thead);
    cuerpoTabla = el('tbody');
    tablaRef.filas.forEach((f) => {
      const tr = el('tr');
      if (f.nivel) tr.dataset.nivel = f.nivel;
      tr.appendChild(el('td', 'rango', f.rango));
      tr.appendChild(el('td', null, f.texto));
      cuerpoTabla.appendChild(tr);
      filasTabla.push({ tr, nivel: f.nivel, prueba: f.prueba });
    });
    tabla.appendChild(cuerpoTabla);
    detalle.appendChild(tabla);
    if (tablaRef.nota) detalle.appendChild(el('p', 'nota-valores', tablaRef.nota));
    art.appendChild(detalle);
  }

  art.appendChild(el('p', 'nota', item.nota || ''));
  art.insertAdjacentHTML('beforeend', bloqueFuentes(item.refs));

  const limpiar = el('button', 'limpiar', 'Limpiar');
  limpiar.type = 'button';
  art.appendChild(limpiar);

  const marcarValor = (nivel, valor) => {
    if (!cuerpoTabla) return;
    filasTabla.forEach(({ tr }) => tr.classList.remove('actual'));
    if (!nivel) return;
    let coincidencias = filasTabla.filter((f) => f.nivel === nivel);
    if (coincidencias.length > 1 && typeof valor === 'number') {
      const filtradas = coincidencias.filter((f) => typeof f.prueba === 'function' && f.prueba(valor));
      if (filtradas.length === 1) coincidencias = filtradas;
    }
    if (coincidencias.length === 1) coincidencias[0].tr.classList.add('actual');
  };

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
      marcarValor(null, null);
      return;
    }
    pintarResultado(salida, r);
    marcarValor(r.nivel, r.valor);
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
  pediatria: 'Antropometría, material, función renal, líquidos y volumen sanguíneo. La talla manda sobre la edad.',
  cardiovascular: 'Soporte hemodinámico, PAM/PPC, intervalo QT y shock index ajustado por edad.',
  escalas: 'Escalas de gravedad clínica. Orientativas, no sustituyen el juicio clínico.',
  quemaduras: 'Superficie quemada y reposición de líquidos en pediatría. La extensión y la edad cambian la conducta.',
  nutricion: 'Requerimientos, electrolitos y mezcla de nutrición parenteral pediátrica; calculadoras individuales de proteínas, lípidos y carbohidratos con velocidad de infusión, gasto energético basal y distribución orientativa de NPT. Son herramientas de apoyo, no prescripciones.',
  diabetes: 'Ratios orientativos de insulina en diabetes tipo 1. Individualiza con el equipo de diabetes.',
};

function renderFuentes(contenedor) {
  contenedor.appendChild(el('p', 'intro', 'Todas las citas se verificaron en PubMed, con DOI o ISBN. Cada cálculo de la app enlaza a su fuente.'));

  const niveles = [
    ['pediatrico', 'Validado en pediatría'],
    ['adultos', 'Derivado de adultos'],
    ['sin-validar', 'Sin validación pediátrica'],
    ['libro', 'Libro de referencia pediátrica'],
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
      ${r.isbn ? `<span class="isbn">ISBN ${r.isbn}</span>` : ''}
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
  // Nunca arrancar con el bloqueo de scroll de una sesión anterior.
  document.body.classList.remove('sin-scroll');

  const porId = new Map();
  GRUPOS.forEach((g) => g.items.forEach((it) => porId.set(it.id, { item: it, grupo: g })));

  const panelDer = document.getElementById('panelDer');
  const botonAbrirPanel = document.getElementById('abrirPanel');
  const botonCerrarPanel = document.getElementById('cerrarPanel');

  let drawerEnHistorial = false;
  let panelDerEnHistorial = false;
  let panelDerControl = null;

  const sincronizarCapas = () => {
    const abierto = drawer.classList.contains('abierto') || panelDer.classList.contains('abierto');
    overlay.classList.toggle('abierto', abierto);
    document.body.classList.toggle('sin-scroll', abierto);
  };

  const guardarEntradaHistorial = (cambios, reemplazar) => {
    try {
      const base = { ...(history.state || {}), ...cambios };
      if (reemplazar) history.replaceState(base, '', location.href);
      else history.pushState(base, '', location.href);
      return true;
    } catch (e) {
      return false;
    }
  };

  const cerrarDrawer = ({ desdeHistorial = false, conservarEntrada = false } = {}) => {
    if (!drawer.classList.contains('abierto') && !drawerEnHistorial) {
      sincronizarCapas();
      return;
    }
    drawer.classList.remove('abierto');
    drawer.setAttribute('aria-hidden', 'true');
    botonAbrir.setAttribute('aria-expanded', 'false');
    if (drawerEnHistorial) {
      drawerEnHistorial = false;
      if (!desdeHistorial && !conservarEntrada) {
        try { history.back(); } catch (e) { /* sin historial */ }
      }
    }
    sincronizarCapas();
  };

  const cerrarPanelDer = ({ desdeHistorial = false, conservarEntrada = false } = {}) => {
    if (!panelDer.classList.contains('abierto') && !panelDerEnHistorial) {
      sincronizarCapas();
      return;
    }
    panelDer.classList.remove('abierto');
    panelDer.setAttribute('aria-hidden', 'true');
    botonAbrirPanel.setAttribute('aria-expanded', 'false');
    if (panelDerEnHistorial) {
      panelDerEnHistorial = false;
      if (!desdeHistorial && !conservarEntrada) {
        try { history.back(); } catch (e) { /* sin historial */ }
      }
    }
    sincronizarCapas();
  };

  const abrirDrawer = () => {
    if (drawer.classList.contains('abierto')) return;
    if (panelDer.classList.contains('abierto')) cerrarPanelDer({ conservarEntrada: true });
    drawer.classList.add('abierto');
    drawer.setAttribute('aria-hidden', 'false');
    botonAbrir.setAttribute('aria-expanded', 'true');
    const reemplazar = Boolean(history.state?.calcrespDrawer || history.state?.calcrespPanelDer);
    drawerEnHistorial = guardarEntradaHistorial({ calcrespDrawer: true, calcrespPanelDer: false }, reemplazar);
    sincronizarCapas();
  };

  const abrirPanelDer = () => {
    if (panelDer.classList.contains('abierto')) return;
    if (drawer.classList.contains('abierto')) cerrarDrawer({ conservarEntrada: true });
    panelDer.classList.add('abierto');
    panelDer.setAttribute('aria-hidden', 'false');
    botonAbrirPanel.setAttribute('aria-expanded', 'true');
    const reemplazar = Boolean(history.state?.calcrespPanelDer || history.state?.calcrespDrawer);
    panelDerEnHistorial = guardarEntradaHistorial({ calcrespDrawer: false, calcrespPanelDer: true }, reemplazar);
    sincronizarCapas();
  };

  botonAbrir.addEventListener('click', abrirDrawer);
  botonCerrar.addEventListener('click', () => cerrarDrawer());
  botonAbrirPanel.addEventListener('click', abrirPanelDer);
  botonCerrarPanel.addEventListener('click', () => cerrarPanelDer());
  overlay.addEventListener('click', () => {
    if (panelDer.classList.contains('abierto')) cerrarPanelDer();
    else cerrarDrawer();
  });
  window.addEventListener('popstate', () => {
    // Dentro de una ficha, el gesto/botón atrás vuelve primero a la lista.
    if (panelDer.classList.contains('abierto') && panelDerControl?.irAtras?.()) {
      if (guardarEntradaHistorial({ calcrespDrawer: false, calcrespPanelDer: true }, false)) {
        panelDerEnHistorial = true;
      }
      return;
    }
    if (drawerEnHistorial || panelDerEnHistorial
      || drawer.classList.contains('abierto') || panelDer.classList.contains('abierto')) {
      drawerEnHistorial = false;
      panelDerEnHistorial = false;
      cerrarDrawer({ desdeHistorial: true });
      cerrarPanelDer({ desdeHistorial: true });
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (panelDer.classList.contains('abierto')) cerrarPanelDer();
    else if (drawer.classList.contains('abierto')) cerrarDrawer();
  });

  // Gestos táctiles: deslizar a la derecha abre el menú; a la izquierda lo cierra.
  // Se ignoran los gestos que empiezan en controles interactivos para no
  // interferir con campos, botones ni enlaces.
  const esControlInteractivo = (nodo) =>
    Boolean(nodo && nodo.closest && nodo.closest('input, select, textarea, button, a, [contenteditable="true"]'));
  let gestoActivo = null;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) {
      gestoActivo = null;
      return;
    }
    const t = e.touches[0];
    gestoActivo = { x: t.clientX, y: t.clientY, objetivo: e.target };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!gestoActivo || e.touches.length !== 1) {
      gestoActivo = null;
      return;
    }
    const t = e.touches[0];
    if (debeCancelarPorVertical(t.clientX - gestoActivo.x, t.clientY - gestoActivo.y)) {
      gestoActivo = null;
    }
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const g = gestoActivo;
    gestoActivo = null;
    if (!g) return;
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - g.x;
    const dy = t.clientY - g.y;
    const ancho = window.innerWidth || document.documentElement.clientWidth || 0;
    const panelAbierto = panelDer.classList.contains('abierto');
    const drawerAbierto = drawer.classList.contains('abierto');
    if (panelAbierto) {
      const accionPanel = decidirGestoPanelDer({ dx, dy, abierto: true, x0: g.x, ancho });
      if (accionPanel === 'cerrar') cerrarPanelDer();
      return;
    }
    if (drawerAbierto) {
      const accion = decidirGesto({ dx, dy, abierto: true });
      if (accion === 'cerrar') cerrarDrawer();
      return;
    }
    const accionPanel = decidirGestoPanelDer({
      dx,
      dy,
      abierto: false,
      x0: g.x,
      ancho,
      permitirAbrir: !esControlInteractivo(g.objetivo),
    });
    if (accionPanel === 'abrir') {
      abrirPanelDer();
      return;
    }
    const accion = decidirGesto({
      dx,
      dy,
      abierto: false,
      permitirAbrir: !esControlInteractivo(g.objetivo),
    });
    if (accion === 'abrir') abrirDrawer();
  }, { passive: true });
  document.addEventListener('touchcancel', () => { gestoActivo = null; }, { passive: true });

  const bInicio = el('button', 'menu-inicio', `
    <span class="ico">🏠</span>
    <span class="nombre">Inicio</span>
  `);
  bInicio.type = 'button';
  bInicio.dataset.item = 'inicio';
  bInicio.addEventListener('click', () => mostrar('inicio'));
  menu.appendChild(bInicio);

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

  const bloqueAjustes = el('section', 'menu-grupo menu-grupo-ajustes');
  const bAjustes = el('button', 'menu-ajustes', `
    <span class="ico">⚙️</span>
    <span class="nombre">Ajustes y actualizaciones</span>
  `);
  bAjustes.type = 'button';
  bAjustes.dataset.item = 'ajustes';
  bAjustes.addEventListener('click', () => mostrar('ajustes'));
  bloqueAjustes.appendChild(bAjustes);
  menu.appendChild(bloqueAjustes);

  const marcarActivo = (id, grupoId) => {
    bInicio.classList.toggle('activo', id === 'inicio');
    if (id === 'inicio') bInicio.setAttribute('aria-current', 'page');
    else bInicio.removeAttribute('aria-current');
    bAjustes.classList.toggle('activo', id === 'ajustes');
    if (id === 'ajustes') bAjustes.setAttribute('aria-current', 'page');
    else bAjustes.removeAttribute('aria-current');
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
  let rutaActual = '';

  const mostrar = (id, { desdeHistorial = false } = {}) => {
    if (typeof limpiarVista === 'function') {
      limpiarVista();
      limpiarVista = null;
    }
    const veniaDeDrawer = drawerEnHistorial;
    const veniaDePanel = panelDerEnHistorial;
    main.innerHTML = '';
    if (id === 'inicio') {
      tituloBarra('Inicio clínico');
      marcarActivo('inicio');
      document.title = 'Inicio · CalcResp UCIP';
      limpiarVista = montarInicio(main, { grupos: GRUPOS, mostrar: (destino) => mostrar(destino), version: '1.29' });
    } else if (id === 'novedades') {
      montarNovedades(main, { mostrar });
      tituloBarra('Novedades bibliográficas');
      marcarActivo('novedades');
      document.title = 'Novedades · CalcResp UCIP';
    } else if (id === 'ajustes') {
      montarAjustes(main, { mostrar, version: '1.29', cache: 'calcresp-v34', total: porId.size });
      tituloBarra('Ajustes y actualizaciones');
      marcarActivo('ajustes');
      document.title = 'Ajustes · CalcResp UCIP';
    } else if (id === 'escaner') {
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
      registrarReciente(id);
      guardarUltimo(id);
    }
    cerrarDrawer({ conservarEntrada: true });
    cerrarPanelDer({ conservarEntrada: true });
    window.scrollTo(0, 0);
    const destinoHash = `#/${id}`;
    if (!desdeHistorial && location.hash !== destinoHash) {
      if (!veniaDeDrawer && !veniaDePanel && rutaActual === 'inicio' && id !== 'inicio') {
        history.pushState({ calcrespRuta: id }, '', destinoHash);
      } else {
        history.replaceState({ calcrespRuta: id }, '', destinoHash);
      }
    } else if (!desdeHistorial && (veniaDeDrawer || veniaDePanel)) {
      try {
        history.replaceState({ ...(history.state || {}), calcrespDrawer: false, calcrespPanelDer: false, calcrespRuta: id }, '', destinoHash);
      } catch (e) { /* sin historial */ }
    }
    rutaActual = id;
  };

  panelDerControl = montarPanelDer(document.getElementById('panelDerContenido'), {
    abrirCalculadora: (destino) => mostrar(destino),
  });

  const idDesdeHash = () => location.hash.replace(/^#\/?/, '');
  const valido = (id) => id === 'inicio' || id === 'novedades' || id === 'ajustes'
    || id === 'fuentes' || id === 'escaner' || porId.has(id);

  let inicial = idDesdeHash();
  if (!inicial || !valido(inicial)) inicial = 'inicio';
  mostrar(inicial);

  window.addEventListener('hashchange', () => {
    const id = idDesdeHash();
    if (valido(id)) mostrar(id, { desdeHistorial: true });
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
