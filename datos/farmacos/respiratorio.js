// Broncodilatadores, cafeína y fármacos respiratorios.
const HL = 'harriet-lane-2026';

export const RESPIRATORIO = [
  {
    id: 'albuterol',
    nombre: 'Albuterol (salbutamol)',
    alias: 'salbutamol Ventolin',
    categoria: 'respiratorio',
    indicaciones: ['Asma aguda', 'Broncoespasmo', 'Hiperpotasemia'],
    presentaciones: ['Nebulización 5 mg/mL', 'Solución prediluida 0,63, 1,25, 2,5 mg/3 mL', 'Inhalador 90 mcg/puff'],
    concentracion: { cantidad: 5, unidad: 'mg', volumen: 1, texto: '5 mg/mL para nebulización' },
    bolos: [
      { indicacion: 'Nebulización', dosis: 0.15, unidad: 'mg/kg', maximo: 5, via: 'Inhalada', nota: 'Dosis por edad: <4 años 0,63–2,5 mg; 5–11 años 1,25–5 mg; ≥12 años 2,5–5 mg. Repetir cada 20 min en crisis.' },
      { indicacion: 'Inhalador', dosis: 2, unidad: 'puff', porPeso: false, maximo: 8, via: 'Inhalada', nota: '2–8 puffs cada 20 min en crisis, con cámara espaciadora.' },
    ],
    perfusiones: [
      { nombre: 'Nebulización continua', dosis: 0.5, dosisMax: 0.5, unidad: 'mg/kg/h', mezcla: { cantidad: 10, unidad: 'mg', volumen: 500 }, nota: '10 mg/500 mL = 0,02 mg/mL; máximo 20 mg/h. Usar bomba de nebulización.' },
    ],
    advertencias: ['Taquicardia, temblor e hipopotasemia.', 'Puede empeorar la hipoxemia por desequilibrio V/Q.', 'Vigilar respuesta clínica y gases.'],
    refs: [HL, 'gina-2026'],
  },
  {
    id: 'levalbuterol',
    nombre: 'Levalbuterol',
    alias: 'Xopenex',
    categoria: 'respiratorio',
    indicaciones: ['Asma aguda', 'Broncoespasmo'],
    presentaciones: ['Nebulización 0,31, 0,63, 1,25 mg/3 mL', 'Concentrado 1,25 mg/0,5 mL', 'Inhalador 45 mcg/puff'],
    concentracion: { cantidad: 1.25, unidad: 'mg', volumen: 3, texto: '1,25 mg/3 mL' },
    bolos: [
      { indicacion: 'Nebulización', dosis: 0.075, unidad: 'mg/kg', maximo: 1.25, via: 'Inhalada', nota: '≤4 años: 0,31–1,25 mg; 5–11 años: 0,31–0,63 mg; ≥12 años: 0,63–1,25 mg cada 4–8 h.' },
    ],
    perfusiones: [],
    advertencias: ['Taquicardia, temblor e hipopotasemia.', 'Es el isómero R del albuterol.', 'No sustituye la evaluación de la gravedad.'],
    refs: [HL, 'gina-2026'],
  },
  {
    id: 'terbutalina',
    nombre: 'Terbutalina',
    categoria: 'respiratorio',
    indicaciones: ['Asma aguda', 'Broncoespasmo', 'Tocolisis (uso obstétrico)'],
    presentaciones: ['1 mg/mL (1 mL)'],
    concentracion: { cantidad: 1, unidad: 'mg', volumen: 1, texto: '1 mg/mL' },
    bolos: [
      { indicacion: 'Subcutánea', dosis: 0.01, unidad: 'mg/kg', maximo: 0.3, via: 'SC', nota: 'Máximo 0,3 mg/dosis; repetir cada 15–20 min hasta 3 dosis.' },
      { indicacion: 'Carga IV', dosis: 5, unidad: 'mcg/kg', maximo: 1000, via: 'IV', nota: '2–10 mcg/kg en 10 min.' },
    ],
    perfusiones: [
      { nombre: 'Infusión', dosis: 0.2, dosisMax: 0.4, unidad: 'mcg/kg/min', mezcla: { cantidad: 0.6, unidad: 'mg', volumen: 100 }, nota: '0,6 mg/kg en 100 mL; 1 mL/h = 0,1 mcg/kg/min.' },
    ],
    advertencias: ['Taquicardia, temblor e hipopotasemia.', 'Puede causar hiperglucemia y acidosis láctica.', 'Vigilar ECG en infusiones altas.'],
    refs: [HL, 'gina-2026'],
  },
  {
    id: 'ipratropio',
    nombre: 'Ipratropio',
    categoria: 'respiratorio',
    indicaciones: ['Asma aguda', 'Broncoespasmo', 'EPOC (adultos)'],
    presentaciones: ['0,25 mg/mL (2 mL)', '0,5 mg/2,5 mL', 'Inhalador 17 mcg/puff'],
    concentracion: { cantidad: 0.25, unidad: 'mg', volumen: 1, texto: '0,25 mg/mL' },
    bolos: [
      { indicacion: 'Nebulización', dosis: 0.25, unidad: 'mg', porPeso: false, maximo: 0.5, via: 'Inhalada', nota: '<20 kg: 0,25 mg; ≥20 kg: 0,5 mg. Cada 20 min por 3 dosis en crisis, luego cada 4–6 h.' },
    ],
    perfusiones: [],
    advertencias: ['Sequedad de boca y tos.', 'Evitar contacto ocular en glaucoma.', 'No es un rescate de primera línea por sí solo.'],
    refs: [HL, 'gina-2026'],
  },
  {
    id: 'cafeina',
    nombre: 'Citrato de cafeína',
    categoria: 'respiratorio',
    indicaciones: ['Apnea de la prematuridad', 'Destete de ventilación neonatal'],
    presentaciones: ['20 mg/mL (citrato)'],
    concentracion: { cantidad: 20, unidad: 'mg', volumen: 1, texto: '20 mg/mL de citrato de cafeína' },
    bolos: [
      { indicacion: 'Carga', dosis: 20, unidad: 'mg/kg', maximo: 25, via: 'IV/PO', nota: '20–25 mg/kg de citrato; equivale a 10–12,5 mg/kg de cafeína base.' },
      { indicacion: 'Mantenimiento', dosis: 5, unidad: 'mg/kg', maximo: 10, via: 'IV/PO', nota: '5–10 mg/kg/dosis cada 24 h, iniciando 24 h después de la carga.' },
    ],
    perfusiones: [],
    advertencias: ['Taquicardia, irritabilidad y aumento del gasto energético.', 'Ajustar en insuficiencia hepática.', 'No confundir citrato con cafeína base.'],
    refs: [HL],
  },
  {
    id: 'aminofilina',
    nombre: 'Aminofilina',
    categoria: 'respiratorio',
    indicaciones: ['Broncoespasmo refractario', 'Apnea neonatal'],
    presentaciones: ['25 mg/mL (10, 20 mL)'],
    concentracion: { cantidad: 25, unidad: 'mg', volumen: 1, texto: '25 mg/mL' },
    bolos: [
      { indicacion: 'Carga', dosis: 5, unidad: 'mg/kg', maximo: 500, via: 'IV', nota: '5–6 mg/kg en 20–30 min; no usar si ya recibió teofilina.' },
    ],
    perfusiones: [
      { nombre: 'Infusión', dosis: 0.5, dosisMax: 1, unidad: 'mg/kg/h', mezcla: { cantidad: 250, unidad: 'mg', volumen: 250 }, nota: '250 mg/250 mL = 1 mg/mL; ajustar por edad y niveles.' },
    ],
    advertencias: ['Arritmias, convulsiones y vómitos.', 'Margen terapéutico estrecho.', 'Monitorizar niveles de teofilina.'],
    refs: [HL, 'gina-2026'],
  },
];
