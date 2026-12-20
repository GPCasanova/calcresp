// Tablas propias de nutrición parenteral pediátrica.
// Resumen y reorganización de la Guía de Nutrición Pediátrica Hospitalaria
// (Vall d'Hebron, 5.ª ed., ERGON 2022; ISBN 978-84-18576-51-5), con las
// aclaraciones de las guías ESPGHAN/ESPEN/ESPR/CSPEN ya citadas en la app.
// No son tablas literales ni sustituyen la prescripción individualizada.

export const NUTRICION = {
  limites: {
    energia: 2250, // kcal/día (tabla 2.3)
    aminoacidos: 110, // g/día (tabla 2.4)
    lipidos: 80, // g/día (tabla 2.5)
    glucosa: 250, // g/día (tabla 2.6)
  },
  factores: {
    kcalProteina: 4,
    kcalCho: 3.4,
    kcalLipido: 10, // emulsiones lipídicas ≈ 10 kcal/g (apéndice 6.2)
    osmGlucosaPct: 55.5, // estimación: 1 g/100 mL de glucosa ≈ 55,5 mOsm/L
    osmPeriferica: 900, // mOsm/L (guía, apartado 2.4)
  },
  // Tabla 2.1: recomendaciones de líquidos según edad (mL/kg/día).
  liquidos: [
    { id: 'rn-2m', edad: 'RN a término–2 meses', min: 120, max: 150, maxAbsoluto: 180 },
    { id: '1-2a', edad: '1–2 años', min: 80, max: 120, maxAbsoluto: 150 },
    { id: '3-5a', edad: '3–5 años', min: 80, max: 100 },
    { id: '6-12a', edad: '6–12 años', min: 60, max: 80 },
    { id: '13-18a', edad: '13–18 años', min: 50, max: 70 },
  ],
  // Tabla 2.3: requerimientos energéticos en paciente crítico y estable (kcal/kg/día).
  energia: [
    { edad: '0–1 año', minEdad: 0, maxEdad: 1, aguda: [45, 50], estable: [60, 65], recuperacion: [75, 85] },
    { edad: '1–7 años', minEdad: 1, maxEdad: 7, aguda: [40, 45], estable: [55, 60], recuperacion: [65, 75] },
    { edad: '7–12 años', minEdad: 7, maxEdad: 12, aguda: [30, 40], estable: [40, 55], recuperacion: [55, 65] },
    { edad: '12–18 años', minEdad: 12, maxEdad: 18, aguda: [20, 30], estable: [25, 40], recuperacion: [30, 55] },
  ],
  // Tabla 2.4: necesidades de aminoácidos (g/kg/día).
  aminoacidos: [
    { edad: 'Recién nacido a término', maxEdad: 1 / 12, min: 1.5, max: 3 },
    { edad: '1 mes–3 años', maxEdad: 3, min: 1, max: 2.5 },
    { edad: '3–12 años', maxEdad: 12, min: 1, max: 2 },
    { edad: 'Adolescentes', maxEdad: 18, min: 1, max: 2 },
  ],
  // Tabla 2.5 y texto: lípidos (g/kg/día).
  lipidos: {
    lactante: { edad: 'Lactante', min: 2.5, max: 3, maxDosis: 4 },
    nino: { edad: 'Niño', min: 2, max: 3, maxDosis: 4 },
    inicio: [0.5, 1],
    progresion: [0.5, 1],
  },
  // Tablas 2.6 y 2.8: glucosa por peso y fase (g/kg/día y mg/kg/min).
  glucosa: [
    {
      id: '28d-10kg', etiqueta: '28 días–10 kg', maxPeso: 10,
      aguda: [3, 6], estable: [6, 8.5], recuperacion: [8.5, 14],
      gir: { aguda: [2, 4], estable: [4, 6], recuperacion: [6, 10] },
    },
    {
      id: '11-30kg', etiqueta: '11–30 kg', maxPeso: 30,
      aguda: [2.5, 3.5], estable: [3, 6], recuperacion: [4.5, 8.5],
      gir: { aguda: [1.5, 2.5], estable: [2, 4], recuperacion: [3, 6] },
    },
    {
      id: '31-45kg', etiqueta: '31–45 kg', maxPeso: 45,
      aguda: [1.5, 2.5], estable: [2.5, 4.5], recuperacion: [4.5, 6],
      gir: { aguda: [1, 1.5], estable: [1.5, 3], recuperacion: [3, 4] },
    },
    {
      id: '>45kg', etiqueta: '> 45 kg', maxPeso: Infinity,
      aguda: [0.7, 1.5], estable: [1.5, 3], recuperacion: [3, 4.5],
      gir: { aguda: [0.5, 1], estable: [1, 2], recuperacion: [2, 3] },
    },
  ],
  // Tablas 2.9 y 2.11: electrolitos y minerales.
  electrolitos: [
    {
      id: '0-6m', etiqueta: 'Lactante < 6 meses',
      na: [2, 3], k: [1, 3], cl: [2, 3],
      caMeq: [1.6, 3], caMmol: [0.8, 1.5],
      p: [0.7, 1.3],
      mgMeq: [0.2, 0.4], mgMmol: [0.1, 0.2],
    },
    {
      id: '6-12m', etiqueta: 'Lactante 6–12 meses',
      na: [2, 3], k: [1, 3], cl: [2, 3],
      caMeq: [1, 1], caMmol: [0.5, 0.5],
      p: [0.5, 0.5],
      mgMeq: [0.3, 0.3], mgMmol: [0.15, 0.15],
    },
    {
      id: '1-18a', etiqueta: 'Niño/adolescente 1–18 años',
      na: [2, 3], k: [1, 3], cl: [2, 3],
      caMeq: [0.5, 0.8], caMmol: [0.25, 0.4],
      p: [0.2, 0.7],
      mgMeq: [0.2, 0.2], mgMmol: [0.1, 0.1],
    },
  ],
};
