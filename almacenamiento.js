// Favoritos y recientes locales de CalcResp UCIP.
// Solo guarda identificadores de calculadora y fechas: nunca valores clínicos.

const CLAVE_FAVORITOS = 'calcresp.favoritos';
const CLAVE_RECIENTES = 'calcresp.recientes';
const CLAVE_ULTIMO = 'calcresp.ultimo';
const MAX_FAVORITOS = 6;
const MAX_RECIENTES = 8;

const leerJson = (clave, respaldo) => {
  try {
    const valor = JSON.parse(localStorage.getItem(clave));
    return valor ?? respaldo;
  } catch (e) {
    return respaldo;
  }
};

const escribirJson = (clave, valor) => {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (e) { /* almacenamiento no disponible */ }
};

export function obtenerFavoritos() {
  const lista = leerJson(CLAVE_FAVORITOS, []);
  if (!Array.isArray(lista)) return [];
  return [...new Set(lista.filter((id) => typeof id === 'string' && id))].slice(0, MAX_FAVORITOS);
}

export function esFavorito(id) {
  return obtenerFavoritos().includes(id);
}

export function alternarFavorito(id) {
  if (!id) return false;
  const actuales = obtenerFavoritos();
  if (actuales.includes(id)) {
    escribirJson(CLAVE_FAVORITOS, actuales.filter((x) => x !== id));
    return false;
  }
  const siguientes = [...actuales, id];
  if (siguientes.length > MAX_FAVORITOS) siguientes.shift();
  escribirJson(CLAVE_FAVORITOS, siguientes);
  return true;
}

export function registrarReciente(id) {
  if (!id) return;
  const actuales = leerJson(CLAVE_RECIENTES, []);
  const lista = Array.isArray(actuales) ? actuales : [];
  const filtrados = lista.filter((r) => r && typeof r.id === 'string' && r.id !== id);
  filtrados.unshift({ id, fecha: new Date().toISOString() });
  escribirJson(CLAVE_RECIENTES, filtrados.slice(0, MAX_RECIENTES));
}

export function obtenerRecientes() {
  const lista = leerJson(CLAVE_RECIENTES, []);
  if (!Array.isArray(lista)) return [];
  const vistos = new Set();
  return lista
    .filter((r) => r && typeof r.id === 'string' && r.id && !vistos.has(r.id) && vistos.add(r.id))
    .slice(0, MAX_RECIENTES);
}

export function obtenerUltimo() {
  try {
    return localStorage.getItem(CLAVE_ULTIMO) || '';
  } catch (e) {
    return '';
  }
}

export function guardarUltimo(id) {
  try {
    localStorage.setItem(CLAVE_ULTIMO, id);
  } catch (e) { /* almacenamiento no disponible */ }
}

export function limpiarActividad() {
  try {
    localStorage.removeItem(CLAVE_FAVORITOS);
    localStorage.removeItem(CLAVE_RECIENTES);
    localStorage.removeItem(CLAVE_ULTIMO);
  } catch (e) { /* almacenamiento no disponible */ }
}
