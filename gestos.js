// Detector puro de gestos horizontales para abrir y cerrar el menú lateral.
// Sin dependencias para poder probarlo con Node.

export const UMBRAL_DESLIZAMIENTO = 64;
export const DOMINANCIA_HORIZONTAL = 1.5;
export const UMBRAL_CANCELACION_VERTICAL = 14;

export function esGestoHorizontal(dx, dy, umbral = UMBRAL_DESLIZAMIENTO) {
  return Math.abs(dx) >= umbral && Math.abs(dx) >= Math.abs(dy) * DOMINANCIA_HORIZONTAL;
}

// Un gesto claramente vertical es un scroll: se cancela el seguimiento.
export function debeCancelarPorVertical(dx, dy) {
  return Math.abs(dy) > UMBRAL_CANCELACION_VERTICAL && Math.abs(dy) > Math.abs(dx);
}

// Devuelve 'abrir', 'cerrar' o null según el estado del menú y el sentido.
export function decidirGesto({ dx, dy, abierto, permitirAbrir = true }) {
  if (!esGestoHorizontal(dx, dy)) return null;
  if (!abierto) return permitirAbrir && dx > 0 ? 'abrir' : null;
  return dx < 0 ? 'cerrar' : null;
}

// Zona interior derecha para abrir el panel de consulta. No llega al borde
// absoluto para convivir con el gesto de "atrás" de Android.
export const ZONA_PANEL_DER_INICIO = 0.55;
export const ZONA_PANEL_DER_FIN = 0.9;

export function enZonaPanelDerecho(x, ancho, min = ZONA_PANEL_DER_INICIO, max = ZONA_PANEL_DER_FIN) {
  if (!Number.isFinite(x) || !Number.isFinite(ancho) || ancho <= 0) return false;
  return x >= ancho * min && x <= ancho * max;
}

// El panel derecho se abre deslizando hacia la izquierda desde la zona
// interior derecha y se cierra con el gesto inverso (hacia la derecha).
export function decidirGestoPanelDer({ dx, dy, abierto, x0, ancho, permitirAbrir = true }) {
  if (!esGestoHorizontal(dx, dy)) return null;
  if (abierto) return dx > 0 ? 'cerrar' : null;
  return permitirAbrir && dx < 0 && enZonaPanelDerecho(x0, ancho) ? 'abrir' : null;
}
