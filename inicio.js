// Pantalla de Inicio y Ajustes de CalcResp UCIP.
// Inicio reúne buscador, acciones rápidas, favoritos/recientes locales,
// novedades curadas y acceso al estado de actualización.
import {
  obtenerFavoritos,
  obtenerRecientes,
  obtenerUltimo,
  limpiarActividad,
} from './almacenamiento.js?v=27';
import {
  cargarNovedades,
  montarVistaPreviaNovedades,
} from './novedades.js?v=27';
import { icono } from './iconos.js?v=27';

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
  pam: 'presion arterial media hemodinamia',
  ppc: 'perfusion cerebral pic trauma craneoencefalico',
  hfov: 'vafo oscilacion alta frecuencia ventilacion',
  'tiempos-ventilatorios': 'ti inspiracion espiracio relacion i:e ciclo respiratorio frecuencia',
  paw: 'presion media via aerea mapa',
  'volumen-sanguineo': 'volemia sangre transfusion pediatria',
  'equipo-reanimacion': 'broselow material reanimacion carro paro suministros',
  fena: 'excrecion fraccional sodio renal',
  fek: 'excrecion fraccional potasio renal',
  efp: 'excrecion fraccional fosforo tubular',
  upcr: 'proteinuria creatinuria indice nefrotico',
  'proteinuria-superficie': 'proteinuria 24 horas nefrotico superficie',
  'capacidad-vesical': 'vejiga orina cistografia koff holmdahl',
  parkland: 'quemadura superficie quemada reanimacion liquido hartmann',
  'lund-browder': 'quemadura superficie quemada lund browder',
  geb: 'gasto energetico basal metabolismo schofield',
  npt: 'nutricion parenteral aminoacidos lipidos carbohidratos',
  rgi: 'insulina hidratos carbono ratio diabetes',
  'factor-correccion': 'insulina sensibilidad correccion diabetes',
  'bolo-prandial': 'insulina comida bolo diabetes',
  'bolo-corrector': 'insulina correccion hiperglucemia diabetes',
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
  const nombre = texto || entrada.nombre;
  if (clase === 'resultado-busqueda') {
    const cuerpo = el('span', 'resultado-busqueda-texto');
    cuerpo.appendChild(el('span', 'chip-calculadora-nombre', nombre));
    cuerpo.appendChild(el('span', 'chip-calculadora-grupo', entrada.grupo));
    b.append(cuerpo, icono('flecha', 'resultado-flecha'));
  } else if (clase === 'chip-favorito') {
    b.append(icono('estrella', 'chip-estrella'), el('span', 'chip-calculadora-nombre', nombre));
  } else {
    b.appendChild(el('span', 'chip-calculadora-nombre', nombre));
    b.appendChild(el('span', 'chip-calculadora-grupo', entrada.grupo));
  }
  b.addEventListener('click', () => mostrar(entrada.id));
  return b;
}

// Cabecera de bloque con icono y contador opcional.
function cabeceraBloque(iconoNombre, titulo, cuenta) {
  const cab = el('div', 'bloque-cabecera');
  const fila = el('div', 'bloque-cabecera-titulo');
  const caja = el('span', 'bloque-icono');
  caja.appendChild(icono(iconoNombre));
  fila.append(caja, el('h2', 'bloque-titulo', titulo));
  if (cuenta > 0) fila.appendChild(el('span', 'bloque-cuenta', String(cuenta)));
  cab.appendChild(fila);
  return cab;
}

// Estado vacío compacto para Favoritos y Recientes.
function estadoVacio(iconoNombre, titulo, detalle) {
  const caja = el('div', 'estado-vacio');
  const ico = el('span', 'estado-vacio-icono');
  ico.appendChild(icono(iconoNombre));
  const texto = el('div', 'estado-vacio-texto');
  texto.append(el('p', 'estado-vacio-titulo', titulo), el('p', 'estado-vacio-detalle', detalle));
  caja.append(ico, texto);
  return caja;
}

export function montarInicio(contenedor, { grupos, mostrar, version = '1.22' } = {}) {
  const { porId, lista } = indiceCalculadoras(grupos);
  const raiz = el('section', 'inicio');

  // ----- Cabecera principal con marca y buscador.
  const hero = el('header', 'inicio-hero');
  const heroTop = el('div', 'hero-top');
  const marca = el('span', 'hero-marca');
  const logo = el('span', 'hero-logo');
  logo.appendChild(icono('actividad'));
  marca.append(logo, el('span', 'hero-marca-texto', 'CalcResp UCIP'));
  heroTop.append(marca, el('span', 'hero-version', `v${version}`));
  hero.append(heroTop);
  hero.appendChild(el('h1', 'inicio-titulo', 'Inicio clínico'));
  hero.appendChild(el('p', 'inicio-subtitulo', 'Calcula, consulta y repasa fisiología respiratoria pediátrica.'));

  const buscador = el('div', 'buscador');
  buscador.setAttribute('role', 'search');
  buscador.appendChild(icono('buscar', 'buscador-icono'));
  const inputBuscar = el('input', 'buscador-input');
  inputBuscar.type = 'search';
  inputBuscar.id = 'buscador';
  inputBuscar.placeholder = 'Buscar calculadora, fórmula o tema';
  inputBuscar.autocomplete = 'off';
  inputBuscar.autocapitalize = 'off';
  inputBuscar.spellcheck = false;
  inputBuscar.enterKeyHint = 'search';
  inputBuscar.setAttribute('aria-label', 'Buscar calculadora, fórmula o tema');
  buscador.appendChild(inputBuscar);
  const bLimpiar = el('button', 'buscador-limpiar');
  bLimpiar.type = 'button';
  bLimpiar.hidden = true;
  bLimpiar.setAttribute('aria-label', 'Borrar búsqueda');
  bLimpiar.appendChild(icono('cerrar'));
  buscador.appendChild(bLimpiar);
  hero.appendChild(buscador);
  raiz.appendChild(hero);

  const resultados = el('div', 'buscador-resultados');
  resultados.hidden = true;
  resultados.setAttribute('aria-live', 'polite');
  raiz.appendChild(resultados);

  // ----- Buscador local: filtra por nombre, fórmula, grupo y palabras clave.
  let indiceActivo = -1;
  const botonesResultado = () => [...resultados.querySelectorAll('.resultado-busqueda')];

  const buscar = (texto) => {
    bLimpiar.hidden = inputBuscar.value.trim().length === 0;
    indiceActivo = -1;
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
    const conteo = el('p', 'buscador-conteo');
    if (!encontrados.length) {
      conteo.textContent = `Sin resultados para «${inputBuscar.value.trim()}»`;
      resultados.append(
        conteo,
        el('p', 'buscador-vacio', 'Prueba con otro término, revisa la ortografía o explora el catálogo completo.')
      );
    } else {
      conteo.textContent = encontrados.length === 1 ? '1 calculadora' : `${encontrados.length} calculadoras`;
      resultados.appendChild(conteo);
      encontrados.slice(0, 8).forEach((entrada) => {
        resultados.appendChild(botonCalculadora(entrada, mostrar, { clase: 'resultado-busqueda' }));
      });
      if (encontrados.length > 8) {
        resultados.appendChild(el('p', 'buscador-mas', `Y ${encontrados.length - 8} calculadoras más. Afina la búsqueda.`));
      }
    }
    resultados.hidden = false;
  };

  const moverActivo = (paso) => {
    const botones = botonesResultado();
    if (!botones.length) return;
    indiceActivo = indiceActivo < 0
      ? (paso > 0 ? 0 : botones.length - 1)
      : (indiceActivo + paso + botones.length) % botones.length;
    botones.forEach((b, i) => b.classList.toggle('activo', i === indiceActivo));
  };

  inputBuscar.addEventListener('input', () => buscar(inputBuscar.value));
  inputBuscar.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      moverActivo(1);
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      moverActivo(-1);
    } else if (evento.key === 'Enter') {
      const botones = botonesResultado();
      const elegido = botones.find((b) => b.classList.contains('activo')) || botones[0];
      if (elegido) {
        evento.preventDefault();
        mostrar(elegido.dataset.item);
      }
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      inputBuscar.value = '';
      buscar('');
    }
  });
  bLimpiar.addEventListener('click', () => {
    inputBuscar.value = '';
    buscar('');
    if (typeof inputBuscar.focus === 'function') inputBuscar.focus();
  });

  // ----- Estado de conexión y acceso a Ajustes.
  const estado = el('div', 'inicio-estado');
  const estadoRed = el('span', 'estado-red');
  const bAjustes = el('button', 'enlace-boton');
  bAjustes.type = 'button';
  bAjustes.dataset.accion = 'ajustes';
  bAjustes.append(icono('ajustes', 'ico-enlace'), el('span', null, 'Ajustes'));
  bAjustes.addEventListener('click', () => mostrar('ajustes'));
  estado.append(estadoRed, bAjustes);
  raiz.appendChild(estado);

  // ----- Acciones rápidas.
  const acciones = el('nav', 'acciones-rapidas');
  acciones.setAttribute('aria-label', 'Acciones rápidas');
  const accion = ({ icono: iconoNombre, titulo, detalle, destino, clase = '', principal = false }) => {
    const b = el('button', `accion-rapida ${clase}`.trim());
    b.type = 'button';
    b.dataset.item = destino;
    const cajaIcono = el('span', 'accion-rapida-icono');
    cajaIcono.appendChild(icono(iconoNombre));
    const texto = el('span', 'accion-rapida-texto');
    texto.append(el('span', 'accion-rapida-titulo', titulo), el('span', 'accion-rapida-detalle', detalle));
    b.append(cajaIcono, texto);
    if (principal) {
      const flecha = el('span', 'accion-rapida-flecha');
      flecha.appendChild(icono('flecha'));
      b.appendChild(flecha);
    }
    b.addEventListener('click', () => {
      if (destino === 'menu') {
        const abrir = document.getElementById('abrir');
        if (abrir) abrir.click();
      } else if (destino === 'panel') {
        const abrirPanel = document.getElementById('abrirPanel');
        if (abrirPanel) abrirPanel.click();
      } else {
        mostrar(destino);
      }
    });
    acciones.appendChild(b);
  };
  accion({
    icono: 'escaner',
    titulo: 'Escanear gasometría o monitor',
    detalle: 'OCR local o cámara · abre el escáner',
    destino: 'escaner',
    clase: 'accion-principal',
    principal: true,
  });
  accion({ icono: 'gasometria', titulo: 'Gasometría', detalle: 'AG, Δ/Δ y pH', destino: 'anion-gap', clase: 'tono-info' });
  accion({ icono: 'mecanica', titulo: 'Mecánica', detalle: 'ΔP, Crs y potencia', destino: 'dp' });
  accion({ icono: 'destete', titulo: 'Destete', detalle: 'RSBI, CROP y PImax', destino: 'yang-tobin', clase: 'tono-aviso' });
  accion({ icono: 'catalogo', titulo: 'Catálogo', detalle: `${lista.length} calculadoras`, destino: 'menu', clase: 'tono-neutro' });
  accion({ icono: 'catalogo', titulo: 'Consulta rápida', detalle: 'Fármacos, checklists y flujogramas', destino: 'panel', clase: 'tono-info' });
  raiz.appendChild(acciones);

  // ----- Favoritos locales.
  const favoritos = obtenerFavoritos().filter((id) => porId.has(id));
  const bloqueFavoritos = el('section', 'bloque-inicio');
  bloqueFavoritos.appendChild(cabeceraBloque('estrella', 'Favoritos', favoritos.length));
  if (!favoritos.length) {
    bloqueFavoritos.appendChild(estadoVacio(
      'estrella',
      'Sin favoritos todavía',
      'Toca la estrella ☆ dentro de una calculadora para fijarla aquí. Se guarda solo en este dispositivo.'
    ));
  } else {
    const listaFav = el('div', 'chips-inicio');
    favoritos.forEach((id) => {
      listaFav.appendChild(botonCalculadora(porId.get(id), mostrar, { clase: 'chip-favorito' }));
    });
    bloqueFavoritos.appendChild(listaFav);
  }
  raiz.appendChild(bloqueFavoritos);

  // ----- Recientes locales.
  const bloqueRecientes = el('section', 'bloque-inicio');
  const idsRecientes = obtenerRecientes().map((r) => r.id).filter((id) => porId.has(id));
  if (!idsRecientes.length) {
    const ultimo = obtenerUltimo();
    if (porId.has(ultimo)) idsRecientes.push(ultimo);
  }
  bloqueRecientes.appendChild(cabeceraBloque('reloj', 'Recientes', idsRecientes.length));
  if (!idsRecientes.length) {
    bloqueRecientes.appendChild(estadoVacio(
      'reloj',
      'Sin actividad reciente',
      'Las calculadoras que abras aparecerán aquí. No se guardan valores clínicos ni resultados.'
    ));
  } else {
    const listaRec = el('div', 'lista-recientes');
    idsRecientes.slice(0, 5).forEach((id, indice) => {
      const entrada = porId.get(id);
      const b = el('button', 'reciente');
      b.type = 'button';
      b.dataset.item = id;
      const texto = el('span', 'reciente-texto');
      texto.append(
        el('span', 'reciente-nombre', entrada.nombre),
        el('span', 'reciente-grupo', entrada.grupo)
      );
      const flecha = el('span', 'reciente-flecha');
      flecha.appendChild(icono('flecha'));
      b.append(
        el('span', 'reciente-numero', String(indice + 1).padStart(2, '0')),
        texto,
        flecha
      );
      b.addEventListener('click', () => mostrar(id));
      listaRec.appendChild(b);
    });
    bloqueRecientes.appendChild(listaRec);
  }
  raiz.appendChild(bloqueRecientes);

  // ----- Novedades curadas (se cargan aparte para no retrasar el Inicio).
  const bloqueNovedades = el('section', 'bloque-inicio');
  bloqueNovedades.id = 'inicio-novedades';
  raiz.appendChild(bloqueNovedades);
  montarVistaPreviaNovedades(bloqueNovedades, { mostrar, limite: 3 });

  // ----- Guías rápidas.
  const bloqueGuias = el('section', 'bloque-inicio');
  bloqueGuias.appendChild(cabeceraBloque('guias', 'Guías rápidas'));
  const guias = el('div', 'guias-rapidas');
  [
    ['SDRA pediátrico', 'io', 'PALICC-2 · IO, ISO, P/F'],
    ['Ventilación protectora', 'dp', 'ΔP, Vt y potencia'],
    ['Destete', 'yang-tobin', 'RSBI, CROP y PImax'],
    ['Ácido-base', 'anion-gap', 'AG, Δ/Δ y compensaciones'],
    ['Asma aguda', 'pram', 'PRAM y escalas'],
    ['Crup y vía aérea', 'westley', 'Westley y tubo endotraqueal'],
  ].forEach(([titulo, destino, detalle]) => {
    const b = el('button', 'guia-rapida');
    b.type = 'button';
    b.dataset.item = destino;
    const flecha = el('span', 'guia-rapida-flecha');
    flecha.appendChild(icono('flecha'));
    b.append(
      el('span', 'guia-rapida-titulo', titulo),
      el('span', 'guia-rapida-detalle', detalle),
      flecha
    );
    b.addEventListener('click', () => mostrar(destino));
    guias.appendChild(b);
  });
  bloqueGuias.appendChild(guias);
  raiz.appendChild(bloqueGuias);

  // ----- Pie de privacidad.
  const pieInicio = el('p', 'inicio-pie');
  const iconoPie = el('span', 'inicio-pie-icono');
  iconoPie.appendChild(icono('escudo'));
  pieInicio.append(
    iconoPie,
    el('span', null, 'Datos y preferencias se guardan solo en este dispositivo. Sin cuentas ni telemetría.')
  );
  raiz.appendChild(pieInicio);

  const pintarRed = () => {
    const enLinea = typeof navigator === 'undefined' || navigator.onLine !== false;
    estadoRed.textContent = enLinea ? 'En línea · funciona sin conexión' : 'Sin conexión · copia offline';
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

export function montarAjustes(contenedor, { mostrar, version = '1.22', cache = 'calcresp-v27', total = 0 } = {}) {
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
