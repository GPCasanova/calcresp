// Pantalla de Inicio y Ajustes de CalcResp UCIP.
// Inicio reúne buscador, acciones rápidas, favoritos/recientes locales,
// novedades curadas y acceso al estado de actualización.
import {
  obtenerFavoritos,
  obtenerRecientes,
  obtenerUltimo,
  limpiarActividad,
} from './almacenamiento.js?v=18';
import {
  cargarNovedades,
  montarVistaPreviaNovedades,
} from './novedades.js?v=18';

const el = (tag, clase, texto) => {
  const n = document.createElement(tag);
  if (clase) n.className = clase;
  if (texto !== undefined && texto !== null) n.textContent = String(texto);
  return n;
};

const normalizar = (texto) => String(texto || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

const PALABRAS_CLAVE = {
  io: 'sdra palicc oxigenacion indice oxigenacion',
  iso: 'sdra osi saturacion oxigenacion',
  pafi: 'kirby p f relacion oxigenacion sdra',
  safi: 'saturacion oxigenacion sdra',
  'pao2-alveolar': 'gas alveolar oxigenacion',
  'gradiente-aa': 'gradiente a-a oxigenacion',
  cao2: 'contenido oxigeno hemoglobina',
  do2: 'transporte oxigeno gasto cardiaco',
  o2er: 'extraccion oxigeno consumo',
  shunt: 'shunt qs qt cortocircuito oxigenacion',
  ve: 'ventilacion minuto volumen corriente frecuencia',
  'fr-ideal': 'frecuencia respiratoria paco2',
  'pao2-ideal': 'pao2 edad',
  'fio2-ideal': 'fio2 titulacion',
  cst: 'compliance estatica mecanica',
  cdyn: 'compliance dinamica mecanica',
  'cst-peso': 'compliance peso',
  dp: 'driving pressure presion conduccion',
  'dp-vt': 'driving pressure volumen corriente',
  raw: 'resistencia via aerea',
  mp: 'potencia mecanica',
  tau: 'constante tiempo espiratoria',
  'mp-kg': 'potencia mecanica peso',
  ptp: 'presion transpulmonar esofagica',
  'yang-tobin': 'rsbi destete respiracion rapida superficial',
  crop: 'destete extubacion indice',
  pimax: 'fuerza inspiratoria destete',
  pemax: 'fuerza espiratoria destete',
  winter: 'acidosis metabolica gasometria',
  'anion-gap': 'ag acidosis metabolica gasometria',
  'delta-delta': 'dd acidosis metabolica',
  alcalosis: 'alcalosis metabolica',
  'hco3-esperado': 'hipercapnia bicarbonato',
  'ag-albumina': 'anion gap albumina albumina',
  'na-glucosa': 'sodio hiperglucemia glucosa hiponatremia',
  'osm-gap': 'brecha osmolar osmolalidad alcohol',
  uag: 'brecha anionica urinaria acidosis tubular',
  'peso-apls': 'peso pediatrico urgencias',
  'peso-ideal': 'peso ideal devine',
  sc: 'superficie corporal mosteller',
  vt: 'volumen corriente protector',
  tet: 'tubo endotraqueal diametro',
  'tet-prof': 'profundidad tubo endotraqueal',
  tal: 'bronquiolitis escala severidad',
  westley: 'crup croup escala',
  silverman: 'distres neonatal recien nacido',
  pram: 'asma aguda escala pediatrica',
};

function indiceCalculadoras(grupos) {
  const porId = new Map();
  const lista = [];
  (grupos || []).forEach((grupo) => {
    (grupo.items || []).forEach((item) => {
      const entrada = {
        id: item.id,
        nombre: item.nombre,
        formula: item.formula || '',
        grupo: grupo.titulo,
        grupoId: grupo.id,
      };
      porId.set(item.id, entrada);
      lista.push(entrada);
    });
  });
  return { porId, lista };
}

function botonCalculadora(entrada, mostrar, { clase = 'chip-calculadora', texto } = {}) {
  const b = el('button', clase);
  b.type = 'button';
  b.dataset.item = entrada.id;
  const nombre = el('span', 'chip-calculadora-nombre', texto || entrada.nombre);
  b.appendChild(nombre);
  if (clase !== 'chip-calculadora') {
    b.appendChild(el('span', 'chip-calculadora-grupo', entrada.grupo));
  }
  b.addEventListener('click', () => mostrar(entrada.id));
  return b;
}

export function montarInicio(contenedor, { grupos, mostrar, version = '1.13' } = {}) {
  const { porId, lista } = indiceCalculadoras(grupos);
  const raiz = el('section', 'inicio');

  const hero = el('div', 'inicio-hero');
  hero.appendChild(el('p', 'inicio-etiqueta', 'CalcResp UCIP'));
  hero.appendChild(el('h1', 'inicio-titulo', 'Inicio clínico'));
  hero.appendChild(el('p', 'inicio-subtitulo', 'Calcula, consulta y repasa fisiología respiratoria pediátrica.'));

  const buscador = el('label', 'buscador');
  const icono = el('span', 'buscador-icono', '🔍');
  icono.setAttribute('aria-hidden', 'true');
  buscador.appendChild(icono);
  const inputBuscar = el('input', 'buscador-input');
  inputBuscar.type = 'search';
  inputBuscar.id = 'buscador';
  inputBuscar.placeholder = 'Buscar calculadora, fórmula o tema...';
  inputBuscar.autocomplete = 'off';
  inputBuscar.autocapitalize = 'off';
  inputBuscar.spellcheck = false;
  inputBuscar.setAttribute('aria-label', 'Buscar calculadora, fórmula o tema');
  buscador.appendChild(inputBuscar);
  hero.appendChild(buscador);

  const resultados = el('div', 'buscador-resultados');
  resultados.hidden = true;
  resultados.setAttribute('aria-live', 'polite');
  hero.appendChild(resultados);
  raiz.appendChild(hero);

  const estado = el('div', 'inicio-estado');
  const estadoRed = el('span', 'estado-red');
  const estadoVersion = el('span', 'estado-version', `v${version}`);
  const bAjustes = el('button', 'enlace-boton', 'Ajustes y actualizaciones');
  bAjustes.type = 'button';
  bAjustes.dataset.accion = 'ajustes';
  bAjustes.addEventListener('click', () => mostrar('ajustes'));
  estado.append(estadoRed, estadoVersion, bAjustes);
  raiz.appendChild(estado);

  // Buscador local: filtra por nombre, fórmula, grupo y palabras clave.
  const buscar = (texto) => {
    const consulta = normalizar(texto).trim();
    if (!consulta) {
      resultados.hidden = true;
      resultados.replaceChildren();
      return;
    }
    const terminos = consulta.split(/\s+/).filter(Boolean);
    const encontrados = lista.filter((entrada) => {
      const textoBuscable = normalizar([
        entrada.nombre,
        entrada.formula,
        entrada.grupo,
        PALABRAS_CLAVE[entrada.id] || '',
      ].join(' '));
      return terminos.every((t) => textoBuscable.includes(t));
    });
    resultados.replaceChildren();
    if (!encontrados.length) {
      resultados.appendChild(el('p', 'buscador-vacio', 'Sin resultados. Prueba con otro término.'));
    } else {
      encontrados.slice(0, 8).forEach((entrada) => {
        const b = botonCalculadora(entrada, mostrar, { clase: 'resultado-busqueda' });
        resultados.appendChild(b);
      });
      if (encontrados.length > 8) {
        resultados.appendChild(el('p', 'buscador-mas', `Y ${encontrados.length - 8} calculadoras más. Afina la búsqueda.`));
      }
    }
    resultados.hidden = false;
  };
  inputBuscar.addEventListener('input', () => buscar(inputBuscar.value));
  inputBuscar.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') {
      const primero = resultados.querySelector('button[data-item]');
      if (primero) {
        evento.preventDefault();
        mostrar(primero.dataset.item);
      }
    } else if (evento.key === 'Escape') {
      inputBuscar.value = '';
      buscar('');
    }
  });

  // Acciones rápidas.
  const acciones = el('div', 'acciones-rapidas');
  const accion = (iconoTexto, texto, destino, clase = '') => {
    const b = el('button', `accion-rapida ${clase}`.trim());
    b.type = 'button';
    b.dataset.item = destino;
    b.appendChild(el('span', 'accion-rapida-icono', iconoTexto));
    b.appendChild(el('span', 'accion-rapida-texto', texto));
    b.addEventListener('click', () => mostrar(destino));
    acciones.appendChild(b);
  };
  accion('📷', 'Escanear', 'escaner');
  accion('🧪', 'Gasometría', 'anion-gap');
  accion('⚙️', 'Mecánica', 'dp');
  accion('🚪', 'Destete', 'yang-tobin');
  raiz.appendChild(acciones);

  // Favoritos locales.
  const bloqueFavoritos = el('section', 'bloque-inicio');
  const cabFav = el('div', 'bloque-cabecera');
  cabFav.appendChild(el('h2', 'bloque-titulo', 'Favoritos'));
  bloqueFavoritos.appendChild(cabFav);
  const favoritos = obtenerFavoritos().filter((id) => porId.has(id));
  if (!favoritos.length) {
    bloqueFavoritos.appendChild(el('p', 'nota', 'Toca la estrella ☆ en una calculadora para fijarla aquí. Se guarda solo en este dispositivo.'));
  } else {
    const listaFav = el('div', 'chips-inicio');
    favoritos.forEach((id) => {
      listaFav.appendChild(botonCalculadora(porId.get(id), mostrar, { clase: 'chip-favorito' }));
    });
    bloqueFavoritos.appendChild(listaFav);
  }
  raiz.appendChild(bloqueFavoritos);

  // Recientes locales.
  const bloqueRecientes = el('section', 'bloque-inicio');
  const cabRec = el('div', 'bloque-cabecera');
  cabRec.appendChild(el('h2', 'bloque-titulo', 'Recientes'));
  bloqueRecientes.appendChild(cabRec);
  const idsRecientes = obtenerRecientes().map((r) => r.id).filter((id) => porId.has(id));
  if (!idsRecientes.length) {
    const ultimo = obtenerUltimo();
    if (porId.has(ultimo)) idsRecientes.push(ultimo);
  }
  if (!idsRecientes.length) {
    bloqueRecientes.appendChild(el('p', 'nota', 'Aquí verás las últimas calculadoras que abras. No se guardan valores clínicos.'));
  } else {
    const listaRec = el('div', 'lista-recientes');
    idsRecientes.slice(0, 5).forEach((id, indice) => {
      const entrada = porId.get(id);
      const b = el('button', 'reciente');
      b.type = 'button';
      b.dataset.item = id;
      b.appendChild(el('span', 'reciente-numero', String(indice + 1).padStart(2, '0')));
      b.appendChild(el('span', 'reciente-nombre', entrada.nombre));
      b.appendChild(el('span', 'reciente-grupo', entrada.grupo));
      b.addEventListener('click', () => mostrar(id));
      listaRec.appendChild(b);
    });
    bloqueRecientes.appendChild(listaRec);
  }
  raiz.appendChild(bloqueRecientes);

  // Novedades curadas (se cargan aparte para no retrasar el Inicio).
  const bloqueNovedades = el('section', 'bloque-inicio');
  bloqueNovedades.id = 'inicio-novedades';
  raiz.appendChild(bloqueNovedades);
  montarVistaPreviaNovedades(bloqueNovedades, { mostrar, limite: 3 });

  // Guías rápidas.
  const bloqueGuias = el('section', 'bloque-inicio');
  bloqueGuias.appendChild(el('div', 'bloque-titulo', 'Guías rápidas'));
  const guias = el('div', 'guias-rapidas');
  [
    ['SDRA pediátrico', 'io', 'PALICC-2: IO, ISO, P/F'],
    ['Ventilación protectora', 'dp', 'ΔP, Vt y potencia'],
    ['Destete', 'yang-tobin', 'RSBI, CROP y PImax'],
    ['Ácido-base', 'anion-gap', 'AG, Δ/Δ y compensaciones'],
    ['Asma aguda', 'pram', 'PRAM y escalas'],
  ].forEach(([titulo, destino, detalle]) => {
    const b = el('button', 'guia-rapida');
    b.type = 'button';
    b.dataset.item = destino;
    b.appendChild(el('strong', null, titulo));
    b.appendChild(el('span', null, detalle));
    b.addEventListener('click', () => mostrar(destino));
    guias.appendChild(b);
  });
  bloqueGuias.appendChild(guias);
  raiz.appendChild(bloqueGuias);

  const pieInicio = el('p', 'inicio-pie', 'Datos y preferencias se guardan solo en este dispositivo. Sin cuentas ni telemetría.');
  raiz.appendChild(pieInicio);

  const pintarRed = () => {
    const enLinea = typeof navigator === 'undefined' || navigator.onLine !== false;
    estadoRed.textContent = enLinea ? '● En línea · funciona sin conexión' : '○ Sin conexión · copia offline';
    estadoRed.classList.toggle('sin-conexion', !enLinea);
  };
  pintarRed();
  window.addEventListener('online', pintarRed);
  window.addEventListener('offline', pintarRed);

  contenedor.appendChild(raiz);
  return () => {
    window.removeEventListener('online', pintarRed);
    window.removeEventListener('offline', pintarRed);
  };
}

export function montarAjustes(contenedor, { mostrar, version = '1.13', cache = 'calcresp-v18', total = 0 } = {}) {
  const raiz = el('section', 'ajustes');
  const cab = el('div', 'ajustes-cabecera');
  const volver = el('button', 'enlace-boton', '← Volver a Inicio');
  volver.type = 'button';
  volver.addEventListener('click', () => mostrar('inicio'));
  cab.appendChild(volver);
  cab.appendChild(el('h2', 'pagina-titulo', 'Ajustes y actualizaciones'));
  raiz.appendChild(cab);

  const tarjetaDatos = el('article', 'tarjeta-ajuste');
  tarjetaDatos.appendChild(el('h3', 'ajuste-titulo', 'Datos guardados en este dispositivo'));
  tarjetaDatos.appendChild(el('p', 'nota', 'Solo se guardan identificadores de calculadora, fechas de uso y preferencias. Nunca valores introducidos, resultados, datos clínicos ni datos de pacientes.'));
  const resumen = el('div', 'resumen-local');
  const cuentaFav = el('span', 'dato-local', `Favoritos: ${obtenerFavoritos().length}`);
  const cuentaRec = el('span', 'dato-local', `Recientes: ${obtenerRecientes().length}`);
  resumen.append(cuentaFav, cuentaRec);
  tarjetaDatos.appendChild(resumen);
  const bBorrar = el('button', 'boton-peligro', 'Borrar favoritos y recientes');
  bBorrar.type = 'button';
  const estadoBorrado = el('p', 'nota', '');
  bBorrar.addEventListener('click', () => {
    limpiarActividad();
    cuentaFav.textContent = 'Favoritos: 0';
    cuentaRec.textContent = 'Recientes: 0';
    estadoBorrado.textContent = 'Favoritos y recientes borrados de este dispositivo.';
  });
  tarjetaDatos.appendChild(bBorrar);
  tarjetaDatos.appendChild(estadoBorrado);
  raiz.appendChild(tarjetaDatos);

  const tarjetaAct = el('article', 'tarjeta-ajuste');
  tarjetaAct.appendChild(el('h3', 'ajuste-titulo', 'Aplicación y actualizaciones'));
  const datosAct = el('ul', 'lista-datos');
  const liVersion = el('li', null, `Versión de la app: v${version}`);
  const liCache = el('li', null, `Caché offline: ${cache}`);
  const liTotal = el('li', null, `Calculadoras: ${total}`);
  const liSw = el('li', null, 'Service worker: comprobando...');
  datosAct.append(liVersion, liCache, liTotal, liSw);
  tarjetaAct.appendChild(datosAct);
  tarjetaAct.appendChild(el('p', 'nota', 'La app busca actualizaciones al abrirse y al volver desde segundo plano. El modo offline usa la última versión cacheada.'));

  const accionesAct = el('div', 'acciones-ajuste');
  const bBuscar = el('button', 'boton-primario', 'Buscar actualización');
  bBuscar.type = 'button';
  const bRecargar = el('button', 'boton-secundario', 'Recargar aplicación');
  bRecargar.type = 'button';
  bRecargar.addEventListener('click', () => location.reload());
  const estadoAct = el('p', 'nota', '');
  const swDisponible = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  liSw.textContent = swDisponible ? 'Service worker: activo' : 'Service worker: no disponible en este navegador';
  bBuscar.addEventListener('click', async () => {
    estadoAct.textContent = 'Buscando actualización...';
    if (!swDisponible) {
      estadoAct.textContent = 'Este navegador no soporta service worker; recarga la página para comprobar cambios.';
      return;
    }
    try {
      const registro = await navigator.serviceWorker.getRegistration();
      if (!registro) {
        estadoAct.textContent = 'No hay service worker registrado todavía. Recarga la página.';
        return;
      }
      await registro.update();
      const pendiente = Boolean(registro.waiting || registro.installing);
      estadoAct.textContent = pendiente
        ? 'Actualización encontrada; se aplicará al recargar.'
        : `Estás al día (v${version}).`;
    } catch (e) {
      estadoAct.textContent = 'Sin conexión o comprobación fallida: se mantiene la copia offline.';
    }
  });
  accionesAct.append(bBuscar, bRecargar);
  tarjetaAct.appendChild(accionesAct);
  tarjetaAct.appendChild(estadoAct);
  raiz.appendChild(tarjetaAct);

  const tarjetaNov = el('article', 'tarjeta-ajuste');
  tarjetaNov.appendChild(el('h3', 'ajuste-titulo', 'Novedades y fuentes'));
  const estadoNov = el('p', 'nota', 'Novedades: cargando fecha de actualización...');
  tarjetaNov.appendChild(estadoNov);
  tarjetaNov.appendChild(el('p', 'nota', 'Las novedades se seleccionan con scripts/novedades.py desde PubMed y se revisan manualmente antes de publicarse. No es un feed en vivo.'));
  const accionesNov = el('div', 'acciones-ajuste');
  const bVerNov = el('button', 'boton-secundario', 'Ver novedades');
  bVerNov.type = 'button';
  bVerNov.addEventListener('click', () => mostrar('novedades'));
  const bVerFuentes = el('button', 'boton-secundario', 'Ver fuentes bibliográficas');
  bVerFuentes.type = 'button';
  bVerFuentes.addEventListener('click', () => mostrar('fuentes'));
  accionesNov.append(bVerNov, bVerFuentes);
  tarjetaNov.appendChild(accionesNov);
  raiz.appendChild(tarjetaNov);

  cargarNovedades().then((datos) => {
    if (datos && datos.actualizado) {
      estadoNov.textContent = `Novedades actualizadas: ${datos.actualizado} · ${datos.items?.length || 0} entradas`;
    } else {
      estadoNov.textContent = 'Novedades: sin copia descargada en este momento.';
    }
  });

  contenedor.appendChild(raiz);
}
