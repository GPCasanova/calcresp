// Flujogramas clínicos originales de CalcResp UCIP.
// Cada algoritmo es una síntesis docente propia con enlaces a fuentes;
// no reproduce diagramas ni texto de las guías originales.
import { FLUJOGRAMAS_A } from './datos/flujogramas-a.js?v=32';
import { FLUJOGRAMAS_B } from './datos/flujogramas-b.js?v=32';

export const FLUJOGRAMAS = [...FLUJOGRAMAS_A, ...FLUJOGRAMAS_B];

const normalizar = (texto) => String(texto || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

export function buscarFlujogramas(texto) {
  const terminos = normalizar(texto).trim().split(/\s+/).filter(Boolean);
  if (!terminos.length) return FLUJOGRAMAS;
  return FLUJOGRAMAS.filter((f) => {
    const heno = normalizar([f.titulo, f.categoria, f.resumen, f.fuente, ...(f.nodos || []).map((n) => `${n.titulo} ${n.detalle}`)].join(' '));
    return terminos.every((t) => heno.includes(t));
  });
}

export function obtenerFlujograma(id) {
  return FLUJOGRAMAS.find((f) => f.id === id) || null;
}

export function nodoPorId(flujograma, id) {
  return flujograma?.nodos?.find((n) => n.id === id) || null;
}

// Devuelve los problemas estructurales de un flujograma (para pruebas).
export function validarFlujograma(flujograma) {
  const errores = [];
  const ids = new Set();
  flujograma.nodos?.forEach((n) => {
    if (ids.has(n.id)) errores.push(`nodo duplicado: ${n.id}`);
    ids.add(n.id);
  });
  const inicio = flujograma.nodos?.find((n) => n.tipo === 'inicio');
  const fin = flujograma.nodos?.find((n) => n.tipo === 'fin');
  if (!inicio) errores.push('falta nodo de inicio');
  if (!fin) errores.push('falta nodo de fin');
  for (const n of flujograma.nodos || []) {
    const destinos = n.tipo === 'decision'
      ? (n.opciones || []).map((o) => o.siguiente)
      : n.tipo === 'fin' ? [] : [n.siguiente];
    if (n.tipo === 'decision' && destinos.length < 2) errores.push(`decisión sin dos salidas: ${n.id}`);
    for (const d of destinos) {
      if (!d || !ids.has(d)) errores.push(`destino inexistente en ${n.id}: ${d}`);
    }
  }
  return errores;
}
