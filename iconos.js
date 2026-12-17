// Iconos SVG en línea de CalcResp UCIP.
// Trazos propios de estilo lineal (24×24, sin dependencias externas ni fuentes
// de iconos) para que la interfaz se vea igual sin conexión y en cualquier tema.

const TRAZOS = {
  actividad: '<path d="M3 12h3.6l2.2-6 4.2 12 2.3-6H21"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
  cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
  escaner: '<path d="M4 8.5V6.5a2 2 0 0 1 2-2h2M16 4.5h2a2 2 0 0 1 2 2v2M20 15.5v2a2 2 0 0 1-2 2h-2M8 19.5H6a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  gasometria: '<path d="M12 3.2c3.1 3.5 5.6 6.7 5.6 9.8a5.6 5.6 0 0 1-11.2 0c0-3.1 2.5-6.3 5.6-9.8Z"/><path d="M9.6 13.6a2.5 2.5 0 0 0 2.4 2.6"/>',
  mecanica: '<path d="M4.6 18.2a8.4 8.4 0 1 1 14.8 0"/><path d="m12 14.2 3.4-4.1"/><circle cx="12" cy="14.2" r="1.4" fill="currentColor" stroke="none"/>',
  destete: '<path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10"/><path d="m15 8 4 4-4 4"/><path d="M19 12H9.5"/>',
  catalogo: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  estrella: '<path d="m12 3.6 2.55 5.17 5.7.83-4.13 4.02.98 5.68L12 16.62 6.9 19.3l.98-5.68L3.75 9.6l5.7-.83L12 3.6Z"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.4V12l3.1 1.9"/>',
  libro: '<path d="M6 3.5h9.5L19 7v13.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5Z"/><path d="M15 3.5V7h4"/><path d="M8 11h6M8 14.5h4"/>',
  guias: '<path d="M12 3.8 3 8l9 4.2L21 8l-9-4.2Z"/><path d="M7 10.6V15c0 1.7 2.2 3 5 3s5-1.3 5-3v-4.4"/><path d="M21 8v5"/>',
  escudo: '<path d="M12 3 5.2 6v5.1c0 4.1 2.8 7.5 6.8 8.9 4-1.4 6.8-4.8 6.8-8.9V6L12 3Z"/><path d="m9.2 11.9 2 2 3.7-3.8"/>',
  ajustes: '<path d="M4 7h8M16 7h4M4 17h4M12 17h8"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  flecha: '<path d="m9.5 6 6 6-6 6"/>',
};

export const ICONOS = Object.keys(TRAZOS);

/**
 * Crea un icono SVG en línea como nodo DOM.
 * @param {string} nombre Clave de TRAZOS.
 * @param {string} [clase] Clase CSS opcional aplicada al propio <svg>.
 */
export function icono(nombre, clase = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (clase) svg.setAttribute('class', clase);
  svg.innerHTML = TRAZOS[nombre] || '';
  return svg;
}
