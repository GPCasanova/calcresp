// Cálculos farmacológicos puros de CalcResp UCIP.
// Funciones sin dependencias: convierten dosis por peso, volumen a administrar,
// velocidad de infusión (mL/h) y concentración de mezclas personalizadas.
// Los datos del catálogo viven en farmacos-datos.js.
import { FARMACOS, CATEGORIAS_FARMACOS } from './farmacos-datos.js?v=32';
export { FARMACOS, CATEGORIAS_FARMACOS };

const normalizar = (texto) => String(texto || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

// Búsqueda local por nombre, alias, categoría, indicaciones y presentaciones.
export function buscarFarmacos(texto) {
  const terminos = normalizar(texto).trim().split(/\s+/).filter(Boolean);
  if (!terminos.length) return FARMACOS;
  return FARMACOS.filter((f) => {
    const heno = normalizar([
      f.nombre, f.alias, f.categoria,
      ...(f.indicaciones || []),
      ...(f.alias || '').split(','),
      ...(f.perfusiones || []).map((x) => x.texto || x),
    ].join(' '));
    return terminos.every((t) => heno.includes(t));
  });
}

const num = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const FAMILIAS = {
  masa: { g: 1000, mg: 1, mcg: 0.001, ng: 0.000001 },
  unidades: { kU: 1000, U: 1, mU: 0.001 },
  equivalentes: { Eq: 1000, mEq: 1 },
  volumen: { L: 1000, mL: 1 },
};

const familiaDe = (unidad) => {
  for (const [clave, factores] of Object.entries(FAMILIAS)) {
    if (Object.prototype.hasOwnProperty.call(factores, unidad)) return { clave, factores };
  }
  return null;
};

// Convierte entre unidades compatibles (masa, unidades o equivalentes).
// Devuelve null si las unidades no son convertibles.
export function convertirUnidad(valor, desde, hacia) {
  const n = num(valor);
  if (n === null) return null;
  if (desde === hacia) return n;
  const a = familiaDe(desde);
  const b = familiaDe(hacia);
  if (!a || !b || a.clave !== b.clave) return null;
  return n * a.factores[desde] / b.factores[hacia];
}

// Dosis total por peso (o fija si porPeso = false) con tope opcional.
export function dosisBolo({ peso, dosis, maximo = null, porPeso = true }) {
  const d = num(dosis);
  if (d === null || d < 0) return null;
  let calculada = d;
  if (porPeso) {
    const p = num(peso);
    if (p === null || p <= 0) return null;
    calculada = p * d;
  }
  const m = num(maximo);
  const limitada = m !== null && m >= 0 && calculada > m;
  return { valor: limitada ? m : calculada, limitada };
}

// Concentración de una mezcla: cantidad / volumen (y equivalencia en mg/mL si es masa).
export function concentracionMezcla({ cantidad, unidad = 'mg', volumen }) {
  const c = num(cantidad);
  const v = num(volumen);
  if (c === null || c < 0 || v === null || v <= 0) return null;
  const valor = c / v;
  const mgMl = familiaDe(unidad)?.clave === 'masa' ? convertirUnidad(valor, unidad, 'mg') : null;
  return { valor, unidad: `${unidad}/mL`, mgMl };
}

// Volumen (mL) que contiene una dosis a partir de la concentración de la mezcla.
export function volumenDeDosis({ dosis, unidadDosis = 'mg', cantidad, unidadCantidad = 'mg', volumen }) {
  const d = num(dosis);
  const c = num(cantidad);
  const v = num(volumen);
  if (d === null || d < 0 || c === null || c <= 0 || v === null || v <= 0) return null;
  const dosisConv = convertirUnidad(d, unidadDosis, unidadCantidad);
  if (dosisConv === null) return null;
  const concentracion = c / v;
  return {
    valor: dosisConv / concentracion,
    concentracion,
    unidadConcentracion: `${unidadCantidad}/mL`,
  };
}

// Concentración introducida por el usuario (p. ej. ampolla en suero).
// Acepta volumen en mL o L y devuelve el valor en la unidad indicada por mL
// y, si la cantidad es masa, su equivalencia en mg/mL.
export function concentracionPersonalizada({ cantidad, unidad = 'mg', volumen, unidadVolumen = 'mL' }) {
  const c = num(cantidad);
  const v = num(volumen);
  if (c === null || c < 0 || v === null || v <= 0) return null;
  const ml = unidadVolumen === 'L' ? v * 1000 : unidadVolumen === 'mL' ? v : null;
  if (ml === null) return null;
  const valor = c / ml;
  const mgMl = familiaDe(unidad)?.clave === 'masa' ? convertirUnidad(valor, unidad, 'mg') : null;
  return { valor, unidad: `${unidad}/mL`, mgMl };
}

// Reglas de unidades de dosis para infusiones continuas.
export const UNIDADES_INFUSION = {
  'ng/kg/min': { unidad: 'ng', porKg: true, porMinuto: true },
  'mcg/kg/min': { unidad: 'mcg', porKg: true, porMinuto: true },
  'mcg/kg/h': { unidad: 'mcg', porKg: true, porMinuto: false },
  'mg/kg/min': { unidad: 'mg', porKg: true, porMinuto: true },
  'mg/kg/h': { unidad: 'mg', porKg: true, porMinuto: false },
  'mU/kg/min': { unidad: 'mU', porKg: true, porMinuto: true },
  'mU/kg/h': { unidad: 'mU', porKg: true, porMinuto: false },
  'U/kg/min': { unidad: 'U', porKg: true, porMinuto: true },
  'U/kg/h': { unidad: 'U', porKg: true, porMinuto: false },
  'mcg/min': { unidad: 'mcg', porKg: false, porMinuto: true },
  'mcg/h': { unidad: 'mcg', porKg: false, porMinuto: false },
  'mg/min': { unidad: 'mg', porKg: false, porMinuto: true },
  'mg/h': { unidad: 'mg', porKg: false, porMinuto: false },
  'U/min': { unidad: 'U', porKg: false, porMinuto: true },
  'U/h': { unidad: 'U', porKg: false, porMinuto: false },
};

// Velocidad de infusión en mL/h para una dosis y una mezcla dadas.
// Ejemplo: dosis en mcg/kg/min, mezcla en mg y volumen en mL.
export function velocidadInfusion({ peso, dosis, unidadDosis, cantidad, unidadCantidad = 'mg', volumen }) {
  const regla = UNIDADES_INFUSION[unidadDosis];
  if (!regla) return null;
  const d = num(dosis);
  const c = num(cantidad);
  const v = num(volumen);
  if (d === null || d < 0 || c === null || c <= 0 || v === null || v <= 0) return null;
  let p = 1;
  if (regla.porKg) {
    p = num(peso);
    if (p === null || p <= 0) return null;
  }
  const basePorHora = d * p * (regla.porMinuto ? 60 : 1);
  const dosisHora = convertirUnidad(basePorHora, regla.unidad, unidadCantidad);
  if (dosisHora === null) return null;
  const concentracion = c / v;
  return {
    valor: dosisHora / concentracion,
    dosisHora,
    unidadHora: `${unidadCantidad}/h`,
    concentracion,
    unidadConcentracion: `${unidadCantidad}/mL`,
  };
}

// Operación inversa: dosis que se administra a una velocidad (mL/h) y mezcla dadas.
export function dosisDesdeVelocidad({ peso, velocidad, unidadDosis, cantidad, unidadCantidad = 'mg', volumen }) {
  const regla = UNIDADES_INFUSION[unidadDosis];
  if (!regla) return null;
  const vel = num(velocidad);
  const c = num(cantidad);
  const v = num(volumen);
  if (vel === null || vel < 0 || c === null || c <= 0 || v === null || v <= 0) return null;
  const concentracion = c / v;
  const cantidadHora = vel * concentracion;
  const baseHora = convertirUnidad(cantidadHora, unidadCantidad, regla.unidad);
  if (baseHora === null) return null;
  let valor = baseHora;
  if (regla.porMinuto) valor /= 60;
  if (regla.porKg) {
    const p = num(peso);
    if (p === null || p <= 0) return null;
    valor /= p;
  }
  return { valor, unidad: unidadDosis };
}
