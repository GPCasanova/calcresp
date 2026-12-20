// Novedades bibliográficas curadas por script y cacheadas para uso offline.
import { icono } from './iconos.js?v=29';

const URL_NOVEDADES = 'datos/novedades.json';
const CLAVE_CACHE = 'calcresp.novedades.cache';

let memoria = null;

export function fechaLegible(fecha) {
  if (!fecha) return '';
  const partes = String(fecha).split('-').map(Number);
  if (partes.length < 3 || partes.some((n) => !Number.isFinite(n))) return String(fecha);
  const d = new Date(partes[0], partes[1] - 1, partes[2]);
  try {
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (e) {
    return String(fecha);
  }
}

function leerCacheLocal() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_CACHE));
    if (datos && Array.isArray(datos.items)) return datos;
  } catch (e) { /* sin caché local */ }
  return null;
}

function guardarCacheLocal(datos) {
  try {
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(datos));
  } catch (e) { /* sin almacenamiento */ }
}

export async function cargarNovedades({ forzar = false } = {}) {
  if (memoria && !forzar) return memoria;
  try {
    const respuesta = await fetch(URL_NOVEDADES);
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const datos = await respuesta.json();
    if (!datos || !Array.isArray(datos.items)) throw new Error('Formato inválido');
    memoria = datos;
    guardarCacheLocal(datos);
    return datos;
  } catch (e) {
    const local = leerCacheLocal();
    if (local) return local;
    if (memoria) return memoria;
    return { actualizado: '', fuente: '', items: [], error: true };
  }
}

const crear = (tag, clase, texto) => {
  const n = document.createElement(tag);
  if (clase) n.className = clase;
  if (texto !== undefined && texto !== null) n.textContent = String(texto);
  return n;
};

function enlace(texto, href, clase = '') {
  const a = crear('a', clase, texto);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

export function crearTarjetaNovedad(item, { compacta = false } = {}) {
  const art = crear('article', `novedad${compacta ? ' novedad-compacta' : ''}`);
  const cab = crear('div', 'novedad-cabecera');
  if (item.tipo) cab.appendChild(crear('span', 'chip chip-sin-validar', item.tipo));
  const temas = Array.isArray(item.temas) ? item.temas : [];
  temas.slice(0, compacta ? 2 : 4).forEach((t) => cab.appendChild(crear('span', 'chip chip-fisiologico', t)));
  art.appendChild(cab);

  const titulo = crear('h3', 'novedad-titulo', item.titulo || 'Sin título');
  art.appendChild(titulo);

  const meta = [item.revista, fechaLegible(item.fecha)].filter(Boolean).join(' · ');
  if (meta) art.appendChild(crear('p', 'novedad-meta', meta));

  if (item.resumen) art.appendChild(crear('p', 'novedad-resumen', item.resumen));
  if (!compacta && item.relevancia) {
    art.appendChild(crear('p', 'novedad-relevancia', `Por qué importa: ${item.relevancia}`));
  }

  const enlaces = crear('p', 'novedad-enlaces');
  if (item.pmid) enlaces.appendChild(enlace(`PMID ${item.pmid}`, `https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/`));
  if (item.doi) enlaces.appendChild(enlace(item.doi, `https://doi.org/${item.doi}`));
  if (enlaces.childElementCount) art.appendChild(enlaces);
  return art;
}

export function montarVistaPreviaNovedades(contenedor, { mostrar, limite = 3 } = {}) {
  contenedor.replaceChildren();
  const cabecera = crear('div', 'bloque-cabecera');
  const textoCab = crear('div', 'bloque-cabecera-texto');
  const fila = crear('div', 'bloque-cabecera-titulo');
  const cajaIcono = crear('span', 'bloque-icono');
  cajaIcono.appendChild(icono('libro'));
  fila.append(cajaIcono, crear('h2', 'bloque-titulo', 'Novedades bibliográficas'));
  const fecha = crear('span', 'novedad-fecha');
  fecha.hidden = true;
  textoCab.append(fila, fecha);
  cabecera.appendChild(textoCab);
  const verTodas = crear('button', 'enlace-boton', 'Ver todas');
  verTodas.type = 'button';
  verTodas.addEventListener('click', () => mostrar('novedades'));
  cabecera.appendChild(verTodas);
  contenedor.appendChild(cabecera);

  const estado = crear('p', 'nota', 'Cargando novedades...');
  contenedor.appendChild(estado);
  const lista = crear('div', 'lista-novedades');
  contenedor.appendChild(lista);

  cargarNovedades().then((datos) => {
    lista.replaceChildren();
    estado.remove();
    const items = (datos.items || []).slice(0, limite);
    if (datos.actualizado) {
      fecha.textContent = `Actualizado ${fechaLegible(datos.actualizado)}`;
      fecha.hidden = false;
    }
    if (!items.length) {
      contenedor.appendChild(crear('p', 'nota', 'No hay novedades disponibles sin conexión. Se mostrarán cuando vuelvas a conectarte.'));
      return;
    }
    items.forEach((item) => lista.appendChild(crearTarjetaNovedad(item, { compacta: true })));
  });
  return contenedor;
}

export function montarNovedades(contenedor, { mostrar } = {}) {
  contenedor.replaceChildren();
  const intro = crear('div', 'novedades-cabecera');
  const volver = crear('button', 'enlace-boton', '← Volver a Inicio');
  volver.type = 'button';
  volver.addEventListener('click', () => mostrar('inicio'));
  intro.appendChild(volver);
  intro.appendChild(crear('h2', 'pagina-titulo', 'Novedades bibliográficas'));
  const sub = crear('p', 'nota', 'Selección de literatura reciente en UCIP pediátrica. Cada entrada enlaza a PubMed/DOI.');
  intro.appendChild(sub);
  contenedor.appendChild(intro);

  const estado = crear('p', 'nota', 'Cargando novedades...');
  contenedor.appendChild(estado);
  const filtros = crear('div', 'leyenda');
  const lista = crear('div', 'lista-novedades');
  contenedor.appendChild(filtros);
  contenedor.appendChild(lista);

  cargarNovedades().then((datos) => {
    estado.remove();
    const items = Array.isArray(datos.items) ? datos.items : [];
    if (datos.actualizado) {
      intro.appendChild(crear('p', 'novedad-fecha', `Última actualización: ${fechaLegible(datos.actualizado)}`));
    }
    if (!items.length) {
      contenedor.appendChild(crear('p', 'nota', 'No hay novedades descargadas. Conecta el dispositivo y vuelve a abrir esta pantalla.'));
      return;
    }
    const temas = [...new Set(items.flatMap((it) => Array.isArray(it.temas) ? it.temas : []))];
    let activo = 'Todos';
    const pintar = () => {
      lista.replaceChildren();
      const filtrados = activo === 'Todos' ? items : items.filter((it) => (it.temas || []).includes(activo));
      filtrados.forEach((item) => lista.appendChild(crearTarjetaNovedad(item)));
    };
    const botones = ['Todos', ...temas].map((tema) => {
      const b = crear('button', 'filtro-chip', tema);
      b.type = 'button';
      b.classList.toggle('activo', tema === activo);
      b.addEventListener('click', () => {
        activo = tema;
        botones.forEach((x) => x.classList.toggle('activo', x.dataset.tema === activo));
        pintar();
      });
      b.dataset.tema = tema;
      filtros.appendChild(b);
      return b;
    });
    pintar();
  });
}
