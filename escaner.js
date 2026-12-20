// Flujo de escaneo híbrido: foto → OCR local (o visión en nube con permiso)
// → confirmación editable → cálculos automáticos y sugerencias de datos manuales.
import { parsear, CAMPOS, fusionarParses } from './parser.js?v=28';
import { analizar, camposConfirmacion } from './motor.js?v=28';
import { reconocer } from './ocr.js?v=28';
import {
  analizarConVision,
  borrarClaveGemini,
  endpointVision,
  guardarClaveGemini,
  imagenParaNube,
  leerClaveGemini,
  leerModeloGemini,
  modoVision,
  visionDisponible,
} from './vision.js?v=28';
import { REFERENCIAS } from './referencias.js?v=28';
import { canvasVariante } from './preprocesar.js?v=28';

const refsPorId = new Map(REFERENCIAS.map((r) => [r.id, r]));
const el = (tag, cls, texto) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (texto !== undefined && texto !== null) n.textContent = texto;
  return n;
};
const fmt = (n) => {
  if (!Number.isFinite(Number(n))) return '—';
  return Number(n).toLocaleString('es-ES', { maximumFractionDigits: 2 });
};

const ETIQUETAS_EXTRA = {
  fio2: ['FiO₂', '%'],
  peso: ['Peso ideal', 'kg'],
  pplat: ['Presión plateau', 'cmH₂O'],
  flujo: ['Flujo inspiratorio', 'L/min'],
  edad: ['Edad', 'años'],
  etco2: ['EtCO₂', 'mmHg'],
  patm: ['Presión atmosférica', 'mmHg'],
  pao2: ['PaO₂', 'mmHg'],
  paco2: ['PaCO₂', 'mmHg'],
  peep: ['PEEP', 'cmH₂O'],
  pmedia: ['Presión media', 'cmH₂O'],
  ppico: ['Presión pico', 'cmH₂O'],
  vt: ['Volumen corriente', 'ml'],
  fr: ['Frecuencia respiratoria', 'rpm'],
  hco3: ['HCO₃⁻', 'mEq/L'],
  ph: ['pH', ''],
  sao2: ['SaO₂', '%'],
  spo2: ['SpO₂', '%'],
  na: ['Na⁺', 'mEq/L'],
  cl: ['Cl⁻', 'mEq/L'],
};

const GRUPOS_RESULTADO = [
  { titulo: 'Oxigenación', ids: ['pf', 'sf', 'pao2-alveolar', 'aa', 'io', 'iso', 'pao2-ideal', 'fio2-ideal'] },
  { titulo: 'Ácido-base', ids: ['ph', 'winter', 'alcalosis', 'ag', 'dd', 'hco3-aguda', 'hco3-cronica'] },
  { titulo: 'Mecánica y ventilación', ids: ['cst', 'cdyn', 'dp', 'dp-vt', 'raw', 'tau', 've', 'mp', 'mp-kg', 'cst-peso', 'vt-kg', 'vr', 'vdt'] },
  { titulo: 'Destete', ids: ['rsbi'] },
];

function fuentesHTML(ids) {
  if (!ids || !ids.length) return '';
  const items = ids.map((id) => refsPorId.get(id)).filter(Boolean);
  if (!items.length) return '';
  return `<details class="fuentes"><summary>Fuentes (${items.length})</summary><ul>${items
    .map((r) => `<li><p class="cita">${r.cita}</p><p class="revista">${r.revista}</p>
      <p class="enlaces">${r.pmid ? `<a href="https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/" target="_blank" rel="noopener">PMID ${r.pmid}</a>` : ''}
      ${r.doi ? `<a href="https://doi.org/${r.doi}" target="_blank" rel="noopener">${r.doi}</a>` : ''}
      ${r.isbn ? `<span class="isbn">ISBN ${r.isbn}</span>` : ''}</p></li>`)
    .join('')}</ul></details>`;
}

export function montarEscaner(contenedor, { onAbrirCalculadora } = {}) {
  let destruido = false;
  let imagen = null;
  let imagenUrl = null;
  let canvas = null;
  let rotacion = 0;
  let ocr = null;
  let parsed = null;
  let tipoMostrado = 'gasometria';
  let origen = 'local';
  let ocupado = false;
  let prefijoLectura = '';
  const extras = {};

  const raiz = el('section', 'escaner');

  // ------------------------------------------------------------ paso 1: imagen
  const paso1 = el('div', 'escaner-paso');
  paso1.appendChild(el('h2', 'escaner-titulo', '1. Captura la imagen'));
  paso1.appendChild(el('p', 'intro', 'Gasometría arterial o pantalla del monitor de ventilación. La imagen se procesa en tu teléfono por defecto.'));

  const privacidad = el('p', 'aviso-privacidad',
    'Antes de fotografiar, tapa o recorta nombre, número de historia, cama y cualquier dato identificativo.');
  paso1.appendChild(privacidad);

  const filaTipo = el('label', 'campo escaner-tipo');
  filaTipo.appendChild(el('span', 'etiqueta', 'Tipo de documento'));
  const selectTipo = document.createElement('select');
  [['auto', 'Detectar automáticamente'], ['gasometria', 'Gasometría'], ['monitor', 'Monitor de ventilador']]
    .forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      selectTipo.appendChild(o);
    });
  selectTipo.value = 'auto';
  filaTipo.appendChild(selectTipo);
  paso1.appendChild(filaTipo);

  const inputArchivo = document.createElement('input');
  inputArchivo.type = 'file';
  inputArchivo.accept = 'image/*';
  inputArchivo.setAttribute('capture', 'environment');
  inputArchivo.className = 'archivo-oculto';
  inputArchivo.id = 'archivo-escaner';
  inputArchivo.addEventListener('change', () => {
    const f = inputArchivo.files?.[0];
    if (f) cargarArchivo(f);
  });
  paso1.appendChild(inputArchivo);

  const inputGaleria = document.createElement('input');
  inputGaleria.type = 'file';
  inputGaleria.accept = 'image/*';
  inputGaleria.className = 'archivo-oculto';
  inputGaleria.id = 'galeria-escaner';
  inputGaleria.addEventListener('change', () => {
    const f = inputGaleria.files?.[0];
    if (f) cargarArchivo(f);
  });
  paso1.appendChild(inputGaleria);

  const botonesCaptura = el('div', 'escaner-acciones');
  const bFoto = el('button', 'boton-primario', 'Hacer foto');
  bFoto.type = 'button';
  bFoto.addEventListener('click', () => inputArchivo.click());
  const bGaleria = el('button', 'boton-secundario', 'Elegir de galería');
  bGaleria.type = 'button';
  bGaleria.addEventListener('click', () => inputGaleria.click());
  botonesCaptura.append(bFoto, bGaleria);
  paso1.appendChild(botonesCaptura);

  const zonaVista = el('div', 'vista-previa');
  zonaVista.hidden = true;
  const controlesImagen = el('div', 'controles-imagen');
  const bIzq = el('button', 'boton-secundario', '⟲ Girar');
  bIzq.type = 'button';
  bIzq.addEventListener('click', () => { rotacion = (rotacion + 270) % 360; dibujar(); });
  const bDer = el('button', 'boton-secundario', '⟳ Girar');
  bDer.type = 'button';
  bDer.addEventListener('click', () => { rotacion = (rotacion + 90) % 360; dibujar(); });
  const labelContraste = el('label', 'interruptor');
  const chkContraste = document.createElement('input');
  chkContraste.type = 'checkbox';
  chkContraste.checked = true;
  chkContraste.addEventListener('change', dibujar);
  labelContraste.appendChild(chkContraste);
  labelContraste.appendChild(el('span', null, 'Mejorar contraste'));
  controlesImagen.append(bIzq, bDer, labelContraste);
  zonaVista.appendChild(controlesImagen);

  const cajaCanvas = el('div', 'lienzo');
  zonaVista.appendChild(cajaCanvas);
  paso1.appendChild(zonaVista);

  const bLeer = el('button', 'boton-primario', 'Leer con OCR local');
  bLeer.type = 'button';
  bLeer.disabled = true;
  paso1.appendChild(bLeer);

  const estadoOcr = el('div', 'estado-ocr');
  estadoOcr.hidden = true;
  const textoEstado = el('p', 'estado-texto', '');
  const barra = el('div', 'progreso');
  const barraRelleno = el('div', 'progreso-relleno');
  barra.appendChild(barraRelleno);
  estadoOcr.append(textoEstado, barra);
  paso1.appendChild(estadoOcr);

  const cajaNube = el('div', 'caja-nube');
  cajaNube.hidden = true;
  const bNube = el('button', 'boton-secundario', 'Analizar con visión en la nube');
  bNube.type = 'button';
  const avisoNube = el('p', 'nota', '');
  cajaNube.append(bNube, avisoNube);
  paso1.appendChild(cajaNube);

  // Configuración de Gemini: la clave se guarda solo en este navegador.
  const configVision = el('details', 'caja-nube config-vision');
  configVision.hidden = Boolean(endpointVision());
  const sumConfigVision = el('summary', 'config-vision-titulo', 'Visión en la nube con Gemini (opcional)');
  configVision.appendChild(sumConfigVision);
  configVision.appendChild(el('p', 'nota',
    'Opcional: guarda tu clave API de Gemini solo en este dispositivo para enviar una imagen a Google cuando el OCR local no baste. ' +
    'La clave no se incluye en la app ni se sube a GitHub. No la guardes en un teléfono compartido.'));
  const enlaceClave = el('p', 'nota');
  enlaceClave.append('Puedes obtener o revisar tu clave en ');
  const aClave = document.createElement('a');
  aClave.href = 'https://aistudio.google.com/apikey';
  aClave.target = '_blank';
  aClave.rel = 'noopener';
  aClave.textContent = 'Google AI Studio';
  enlaceClave.append(aClave, '.');
  configVision.appendChild(enlaceClave);

  const campoClave = el('label', 'campo');
  campoClave.appendChild(el('span', 'etiqueta', 'Clave API de Gemini'));
  const inputClave = document.createElement('input');
  inputClave.type = 'password';
  inputClave.id = 'clave-gemini';
  inputClave.placeholder = 'Pega tu clave API';
  inputClave.autocomplete = 'off';
  inputClave.spellcheck = false;
  inputClave.setAttribute('autocapitalize', 'off');
  inputClave.setAttribute('autocorrect', 'off');
  campoClave.appendChild(inputClave);
  configVision.appendChild(campoClave);

  const estadoClave = el('p', 'nota', '');
  configVision.appendChild(estadoClave);
  const accionesClave = el('div', 'escaner-acciones');
  const bGuardarClave = el('button', 'boton-secundario', 'Guardar en este dispositivo');
  bGuardarClave.type = 'button';
  bGuardarClave.id = 'guardar-clave-gemini';
  const bBorrarClave = el('button', 'boton-secundario', 'Borrar clave');
  bBorrarClave.type = 'button';
  bBorrarClave.id = 'borrar-clave-gemini';
  accionesClave.append(bGuardarClave, bBorrarClave);
  configVision.appendChild(accionesClave);
  paso1.appendChild(configVision);

  // Consentimiento para enviar la imagen al proxy de visión.
  const consentimiento = el('div', 'consentimiento');
  consentimiento.hidden = true;
  const txtConsentimiento = el('p', 'nota', '');
  const accionesConsentimiento = el('div', 'escaner-acciones');
  const bCancelarNube = el('button', 'boton-secundario', 'Cancelar');
  bCancelarNube.type = 'button';
  const bAceptarNube = el('button', 'boton-primario', 'Aceptar y enviar');
  bAceptarNube.type = 'button';
  accionesConsentimiento.append(bCancelarNube, bAceptarNube);
  consentimiento.append(txtConsentimiento, accionesConsentimiento);
  paso1.appendChild(consentimiento);

  raiz.appendChild(paso1);

  // ------------------------------------------------------ paso 2: confirmación
  const paso2 = el('div', 'escaner-paso');
  paso2.hidden = true;
  const h2 = el('h2', 'escaner-titulo', '2. Revisa los valores detectados');
  paso2.appendChild(h2);
  const resumenOcr = el('div', 'resumen-ocr');
  paso2.appendChild(resumenOcr);

  const detallesTexto = el('details', 'texto-ocr');
  const sumTexto = document.createElement('summary');
  sumTexto.textContent = 'Ver texto reconocido';
  const preTexto = el('pre');
  detallesTexto.append(sumTexto, preTexto);
  paso2.appendChild(detallesTexto);

  const gridCampos = el('div', 'campos campos-detectados');
  paso2.appendChild(gridCampos);
  const avisoCampos = el('p', 'nota', '');
  paso2.appendChild(avisoCampos);

  const accionesPaso2 = el('div', 'escaner-acciones');
  const bCalcular = el('button', 'boton-primario', 'Calcular con estos datos');
  bCalcular.type = 'button';
  const bVolver = el('button', 'boton-secundario', 'Volver a escanear');
  bVolver.type = 'button';
  accionesPaso2.append(bCalcular, bVolver);
  paso2.appendChild(accionesPaso2);

  const cajaNube2 = el('div', 'caja-nube');
  cajaNube2.hidden = true;
  const bNube2 = el('button', 'boton-secundario', '¿No se lee bien? Probar visión en la nube');
  bNube2.type = 'button';
  cajaNube2.appendChild(bNube2);
  paso2.appendChild(cajaNube2);

  // Relectura local con todas las variantes de imagen y segmentación.
  const cajaReintento = el('div', 'caja-nube');
  cajaReintento.hidden = true;
  const bProfundo = el('button', 'boton-secundario', 'Mejorar lectura con OCR profundo');
  bProfundo.type = 'button';
  const avisoReintento = el('p', 'nota', 'Prueba varias mejoras de imagen y modos de tabla. Tarda más y no sale del teléfono.');
  cajaReintento.append(bProfundo, avisoReintento);
  paso2.appendChild(cajaReintento);
  raiz.appendChild(paso2);

  // --------------------------------------------------------- paso 3: resultados
  const paso3 = el('div', 'escaner-paso');
  paso3.hidden = true;
  paso3.appendChild(el('h2', 'escaner-titulo', '3. Resultados'));
  const resumenDatos = el('p', 'intro', '');
  paso3.appendChild(resumenDatos);
  const listaResultados = el('div', 'resultados-auto');
  paso3.appendChild(listaResultados);
  const bloqueSugerencias = el('div', 'sugerencias');
  paso3.appendChild(bloqueSugerencias);
  const accionesPaso3 = el('div', 'escaner-acciones');
  const bNuevo = el('button', 'boton-secundario', 'Nuevo escaneo');
  bNuevo.type = 'button';
  accionesPaso3.appendChild(bNuevo);
  paso3.appendChild(accionesPaso3);
  raiz.appendChild(paso3);

  contenedor.appendChild(raiz);

  // ------------------------------------------------------------------ lógica

  function actualizarConfigVision(mensaje = '') {
    if (configVision.hidden) return;
    const clave = leerClaveGemini();
    const activa = modoVision() === 'gemini';
    sumConfigVision.textContent = activa
      ? 'Visión en la nube con Gemini activada'
      : 'Visión en la nube con Gemini (opcional)';
    if (mensaje) {
      estadoClave.textContent = mensaje;
    } else if (clave) {
      estadoClave.textContent = `Clave guardada en este navegador. Modelo: ${leerModeloGemini()}. Las imágenes solo se envían si aceptas el consentimiento.`;
    } else {
      estadoClave.textContent = 'Sin clave guardada. El OCR local sigue siendo la opción por defecto y funciona sin conexión.';
    }
    bBorrarClave.disabled = !clave;
  }

  function actualizarNube() {
    const disponible = visionDisponible();
    const modo = modoVision();
    const mostrar = disponible && Boolean(canvas) && !ocupado;
    cajaNube.hidden = !mostrar;
    cajaNube2.hidden = !(disponible && !ocupado && parsed);
    const nCampos = Object.keys(parsed?.campos || {}).length;
    cajaReintento.hidden = !(origen === 'local' && parsed && nCampos < 9 && !ocupado);
    if (modo === 'proxy') {
      let host = 'servicio configurado';
      try { host = new URL(endpointVision()).host; } catch (e) { /* nada */ }
      bNube.textContent = 'Analizar con visión en la nube';
      bNube2.textContent = '¿No se lee bien? Probar visión en la nube';
      avisoNube.textContent = `Opcional: envía la imagen a ${host} si el OCR local no basta. Solo se envía tras tu autorización.`;
    } else if (modo === 'gemini') {
      bNube.textContent = 'Analizar con visión en la nube (Gemini)';
      bNube2.textContent = '¿No se lee bien? Probar visión en la nube (Gemini)';
      avisoNube.textContent = 'Opcional: envía la imagen directamente a Google Gemini si el OCR local no basta. La clave se queda en este dispositivo y solo se envía tras tu autorización.';
    } else {
      bNube.textContent = 'Analizar con visión en la nube';
      bNube2.textContent = '¿No se lee bien? Probar visión en la nube';
      avisoNube.textContent = 'Visión en la nube no configurada. Añade tu clave de Gemini arriba si quieres activarla.';
    }
    actualizarConfigVision();
  }

  function liberarImagen() {
    if (imagenUrl) {
      try { URL.revokeObjectURL(imagenUrl); } catch (e) { /* nada */ }
      imagenUrl = null;
    }
  }

  function cargarArchivo(file) {
    if (!file || !/^image\//.test(file.type || '')) {
      mostrarEstado('Selecciona una imagen válida.');
      return;
    }
    liberarImagen();
    imagenUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (destruido) return;
      imagen = img;
      rotacion = 0;
      vistaPreviaVisible(true);
      dibujar();
    };
    img.onerror = () => mostrarEstado('No se pudo abrir la imagen. Prueba con otra foto.');
    img.src = imagenUrl;
  }

  function vistaPreviaVisible(v) {
    zonaVista.hidden = !v;
  }

  function dibujar() {
    if (!imagen) return;
    const anchoOriginal = imagen.naturalWidth || imagen.width;
    const altoOriginal = imagen.naturalHeight || imagen.height;
    const maxLado = 1800;
    const escala = Math.min(1, maxLado / Math.max(anchoOriginal, altoOriginal));
    const w = Math.max(1, Math.round(anchoOriginal * escala));
    const h = Math.max(1, Math.round(altoOriginal * escala));
    const girado = rotacion === 90 || rotacion === 270;

    if (!canvas) {
      canvas = document.createElement('canvas');
      cajaCanvas.appendChild(canvas);
    }
    canvas.width = girado ? h : w;
    canvas.height = girado ? w : h;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotacion * Math.PI) / 180);
    ctx.filter = chkContraste.checked ? 'grayscale(1) contrast(1.35) brightness(1.05)' : 'none';
    ctx.drawImage(imagen, -w / 2, -h / 2, w, h);
    ctx.restore();
    canvas.className = 'imagen-escaner';

    bLeer.disabled = false;
    estadoOcr.hidden = true;
    consentimiento.hidden = true;
    actualizarNube();
  }

  function mostrarEstado(texto, fraccion = null) {
    estadoOcr.hidden = false;
    barra.hidden = false;
    textoEstado.textContent = texto;
    if (fraccion === null) {
      barra.classList.add('indeterminada');
      barraRelleno.style.width = '100%';
    } else {
      barra.classList.remove('indeterminada');
      barraRelleno.style.width = `${Math.max(0, Math.min(100, Math.round(fraccion * 100)))}%`;
    }
  }

  function traducirProgreso(m) {
    const s = String(m?.status || '');
    const p = Number(m?.progress);
    let t = 'Procesando imagen…';
    if (/loading tesseract core|initializing/i.test(s)) t = 'Cargando motor OCR…';
    else if (/loading language|traineddata/i.test(s)) t = 'Cargando modelo de texto…';
    else if (/recognizing/.test(s)) t = 'Leyendo texto…';
    else if (/loading image/i.test(s)) t = 'Preparando imagen…';
    mostrarEstado(prefijoLectura ? `${prefijoLectura} · ${t}` : t, Number.isFinite(p) ? p : null);
  }

  // Canvas de mayor resolución que la vista previa para conservar el detalle
  // de impresiones térmicas pequeñas. Se procesa después en varias variantes.
  function crearCanvasOcr() {
    if (!imagen) return null;
    const anchoOriginal = imagen.naturalWidth || imagen.width;
    const altoOriginal = imagen.naturalHeight || imagen.height;
    const maxLado = 2200;
    let escala = Math.min(1, maxLado / Math.max(anchoOriginal, altoOriginal));
    if (Math.max(anchoOriginal, altoOriginal) * escala < 1300) {
      escala = Math.min(2, 1400 / Math.max(anchoOriginal, altoOriginal));
    }
    const w = Math.max(1, Math.round(anchoOriginal * escala));
    const h = Math.max(1, Math.round(altoOriginal * escala));
    const girado = rotacion === 90 || rotacion === 270;
    const lienzo = document.createElement('canvas');
    lienzo.width = girado ? h : w;
    lienzo.height = girado ? w : h;
    const ctx = lienzo.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.translate(lienzo.width / 2, lienzo.height / 2);
    ctx.rotate((rotacion * Math.PI) / 180);
    ctx.drawImage(imagen, -w / 2, -h / 2, w, h);
    return lienzo;
  }

  function variantesOcr(profundo) {
    const base = [
      { nombre: 'gris', modo: 'gris', psm: '6' },
      { nombre: 'binarizada', modo: 'bw', psm: '6', C: 12 },
      { nombre: 'binarizada tabla', modo: 'bw', psm: '11', C: 12 },
      { nombre: 'gris tabla', modo: 'gris', psm: '11' },
    ];
    const extra = [
      { nombre: 'binarizada suave', modo: 'bw', psm: '11', C: 6 },
      { nombre: 'binarizada bloque', modo: 'bw', psm: '4', C: 10 },
      { nombre: 'gris bloque', modo: 'gris', psm: '4' },
    ];
    return profundo ? [...base, ...extra] : base;
  }

  async function leerConOcr(profundo = false) {
    if (!imagen || ocupado) return;
    ocupado = true;
    bLeer.disabled = true;
    bNube.disabled = true;
    bNube2.disabled = true;
    bCalcular.disabled = true;
    bProfundo.disabled = true;
    consentimiento.hidden = true;
    actualizarNube();
    try {
      const base = crearCanvasOcr();
      if (!base) return;
      const variantes = variantesOcr(profundo);
      const lecturas = [];
      let fusion = { tipo: 'gasometria', texto: '', campos: {} };

      for (let i = 0; i < variantes.length; i++) {
        if (destruido) return;
        const v = variantes[i];
        prefijoLectura = `Lectura ${i + 1}/${variantes.length} (${v.nombre})`;
        mostrarEstado(`${prefijoLectura}…`, null);
        if (profundo && i === 0) estadoOcr.scrollIntoView?.({ block: 'nearest' });
        let variante = null;
        let falloPasada = false;
        try {
          variante = canvasVariante(base, v.modo, { C: v.C });
          const res = await reconocer(variante, (m) => {
            if (!destruido) traducirProgreso(m);
          }, { psm: v.psm });
          if (destruido) return;
          const parseada = parsear(res.texto);
          lecturas.push({
            tipo: parseada.tipo,
            texto: parseada.texto,
            campos: parseada.campos,
            confianza: res.confianza,
          });
          fusion = fusionarParses(lecturas);
          const n = Object.keys(fusion.campos).length;
          // Parada temprana si ya hay suficientes parámetros; en modo profundo
          // se recorren todas las variantes.
          if (!profundo) {
            if (i === 0 && n >= 10) break;
            if (i >= 1 && n >= 9) break;
            if (i >= 2 && n >= 7) break;
          }
        } catch (e) {
          // Si una variante concreta falla (p. ej. memoria), conservamos lo leído.
          if (!lecturas.length) throw e;
          falloPasada = true;
        } finally {
          if (variante) {
            variante.width = 0;
            variante.height = 0;
          }
        }
        if (falloPasada) break;
      }
      base.width = 0;
      base.height = 0;

      const confianzas = lecturas.map((l) => l.confianza).filter((c) => Number.isFinite(c));
      const confianza = confianzas.length ? Math.max(...confianzas) : null;
      ocr = { texto: fusion.texto, confianza };
      parsed = fusion;
      origen = 'local';
      tipoMostrado = selectTipo.value === 'auto' ? parsed.tipo : selectTipo.value;
      mostrarConfirmacion();
    } catch (e) {
      if (!destruido) {
        estadoOcr.hidden = false;
        textoEstado.textContent = `No se pudo completar el OCR local: ${e?.message || 'error'}. Revisa tu conexión la primera vez (el motor se descarga) o usa la visión en la nube.`;
        barra.hidden = true;
        cajaNube.hidden = !visionDisponible();
      }
    } finally {
      prefijoLectura = '';
      ocupado = false;
      bLeer.disabled = false;
      bCalcular.disabled = false;
      bNube.disabled = false;
      bNube2.disabled = false;
      bProfundo.disabled = false;
      if (!destruido) actualizarNube();
    }
  }

  function solicitarNube() {
    if (!canvas || !visionDisponible()) return;
    if (modoVision() === 'gemini') {
      txtConsentimiento.textContent =
        'Se enviará la imagen (sin recortar datos identificativos si no los tapaste) directamente a Google Gemini ' +
        '(generativelanguage.googleapis.com) usando la clave guardada en este dispositivo, para extraer los valores. ' +
        'Google procesa la imagen según sus condiciones; CalcResp no la envía a ningún otro servidor. ' +
        'Solo se envía si aceptas; el OCR local seguirá disponible sin conexión.';
    } else {
      let host = 'el servicio configurado';
      try { host = new URL(endpointVision()).host; } catch (e) { /* nada */ }
      txtConsentimiento.textContent =
        `Se enviará la imagen (sin recortar datos identificativos si no los tapaste) a ${host} para extraer los valores. ` +
        'El proxy no almacena la imagen. Solo se envía si aceptas; el OCR local seguirá disponible sin conexión.';
    }
    consentimiento.hidden = false;
    consentimiento.scrollIntoView?.({ block: 'nearest' });
  }

  async function enviarNube() {
    if (!canvas || ocupado) return;
    consentimiento.hidden = true;
    ocupado = true;
    bLeer.disabled = true;
    bNube.disabled = true;
    bNube2.disabled = true;
    try {
      const destino = modoVision() === 'gemini' ? 'Google Gemini' : 'el servicio de visión';
      mostrarEstado(`Enviando imagen a ${destino}…`, null);
      const dataUrl = await imagenParaNube(canvas.toDataURL('image/jpeg', 0.85), 1600, 0.85);
      const res = await analizarConVision(dataUrl, selectTipo.value);
      if (destruido) return;
      ocr = { texto: res.texto || '', confianza: null };
      parsed = res;
      origen = 'vision';
      tipoMostrado = selectTipo.value === 'auto' ? res.tipo : selectTipo.value;
      mostrarConfirmacion();
    } catch (e) {
      if (!destruido) {
        estadoOcr.hidden = false;
        barra.hidden = true;
        textoEstado.textContent = `La visión en la nube falló: ${e?.message || 'sin conexión'}. Puedes corregir los campos a mano o reintentar.`;
      }
    } finally {
      ocupado = false;
      bLeer.disabled = false;
      bNube.disabled = false;
      bNube2.disabled = false;
      if (!destruido) actualizarNube();
    }
  }

  function mostrarConfirmacion() {
    paso2.hidden = false;
    paso3.hidden = true;
    paso1.hidden = false;
    estadoOcr.hidden = true;
    barra.hidden = false;
    gridCampos.innerHTML = '';
    resumenOcr.innerHTML = '';
    preTexto.textContent = ocr?.texto || '(sin texto)';

    const nDetectados = Object.keys(parsed?.campos || {}).length;
    detallesTexto.open = nDetectados < 4;
    const conf = ocr?.confianza;
    const confBaja = conf !== null && conf !== undefined && conf < 70;
    const chip = el('span', `chip ${nDetectados === 0 ? 'chip-sin-validar' : confBaja ? 'chip-adultos' : 'chip-pediatrico'}`,
      origen === 'vision'
        ? `Visión en la nube · ${nDetectados} campos`
        : `${nDetectados} campos detectados${Number.isFinite(conf) ? ` · confianza ${Math.round(conf)} %` : ''}`);
    resumenOcr.appendChild(chip);
    if (tipoMostrado === 'monitor') resumenOcr.appendChild(el('span', 'chip chip-fisiologico', 'Monitor'));
    else resumenOcr.appendChild(el('span', 'chip chip-fisiologico', 'Gasometría'));

    const claves = camposConfirmacion(tipoMostrado, parsed?.campos || {});
    claves.forEach((clave) => {
      const def = CAMPOS[clave];
      if (!def) return;
      const detectado = parsed?.campos?.[clave];
      const label = el('label', 'campo');
      const etiqueta = el('span', 'etiqueta', `${def.etiqueta}${def.unidad ? ` (${def.unidad})` : ''}`);
      label.appendChild(etiqueta);
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.autocapitalize = 'off';
      input.spellcheck = false;
      input.dataset.campo = clave;
      if (detectado) input.value = String(detectado.valor).replace('.', ',');
      label.appendChild(input);

      let estadoTxt = 'sin detectar';
      let estadoClase = 'estado-campo';
      if (detectado) {
        if (detectado.alerta) {
          estadoTxt = 'revisar: fuera de rango';
          estadoClase += ' revisar';
        } else {
          estadoTxt = origen === 'vision' ? 'detectado (IA)' : 'detectado';
          estadoClase += ' detectado';
        }
      }
      label.appendChild(el('span', estadoClase, estadoTxt));
      gridCampos.appendChild(label);
    });

    if (nDetectados === 0) {
      avisoCampos.textContent = 'No se detectaron valores. Puedes escribirlos a mano en los campos, probar con otra foto, pulsar Mejorar lectura con OCR profundo o usar la visión en la nube.';
    } else if (confBaja) {
      avisoCampos.textContent = 'La confianza del OCR es baja: revisa cada número antes de calcular. Los campos en ámbar están fuera del rango fisiológico esperado.';
    } else {
      avisoCampos.textContent = 'Comprueba que cada valor coincide con la imagen. Puedes corregir o completar cualquier campo antes de calcular.';
    }
    actualizarNube();
    paso2.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function leerValores() {
    const valores = {};
    gridCampos.querySelectorAll('input[data-campo]').forEach((i) => {
      const v = i.value.trim().replace(',', '.');
      if (v !== '' && Number.isFinite(Number(v))) valores[i.dataset.campo] = Number(v);
    });
    return valores;
  }

  function calcular() {
    const valores = leerValores();
    const { resultados, faltantes, aclaraciones = [] } = analizar(valores, extras);
    paso3.hidden = false;
    listaResultados.innerHTML = '';
    bloqueSugerencias.innerHTML = '';

    const nDatos = Object.keys(valores).length + Object.keys(extras).filter((k) => extras[k] !== '').length;
    resumenDatos.textContent = `${nDatos} datos usados. ${resultados.length} cálculo${resultados.length === 1 ? '' : 's'} disponible${resultados.length === 1 ? '' : 's'} con los valores actuales.`;

    if (!resultados.length) {
      listaResultados.appendChild(el('p', 'nota', 'No hay datos suficientes para calcular todavía. Completa los campos de confirmación o añade los datos sugeridos.'));
    }

    const porId = new Map(resultados.map((r) => [r.id, r]));
    const mostrados = new Set();
    GRUPOS_RESULTADO.forEach((g) => {
      const delGrupo = g.ids.map((id) => porId.get(id)).filter(Boolean);
      if (!delGrupo.length) return;
      const bloque = el('section', 'grupo-resultado');
      bloque.appendChild(el('h3', 'grupo-resultado-titulo', g.titulo));
      delGrupo.forEach((r) => {
        mostrados.add(r.id);
        const art = el('article', `res-item nivel-${r.nivel || 'info'}`);
        art.dataset.resultado = r.id;
        const cab = el('div', 'res-cabecera');
        cab.appendChild(el('h4', 'res-titulo', r.titulo));
        art.appendChild(cab);
        const val = el('p', 'res-valor');
        val.append(el('strong', null, fmt(r.valor)));
        if (r.unidad) val.append(el('span', 'res-unidad', ` ${r.unidad}`));
        art.appendChild(val);
        art.appendChild(el('p', 'res-texto', r.texto));
        if (r.refs?.length) art.insertAdjacentHTML('beforeend', fuentesHTML(r.refs));
        bloque.appendChild(art);
      });
      listaResultados.appendChild(bloque);
    });
    // Cualquier resultado no listado en los grupos (por si se añade un cálculo nuevo).
    resultados.filter((r) => !mostrados.has(r.id)).forEach((r) => {
      const art = el('article', `res-item nivel-${r.nivel || 'info'}`);
      art.dataset.resultado = r.id;
      art.appendChild(el('h4', 'res-titulo', r.titulo));
      art.appendChild(el('p', 'res-valor', `${fmt(r.valor)} ${r.unidad || ''}`));
      art.appendChild(el('p', 'res-texto', r.texto));
      listaResultados.appendChild(art);
    });

    if (aclaraciones.length) {
      const cajaAclaraciones = el('div', 'aclaraciones');
      aclaraciones.forEach((texto) => cajaAclaraciones.appendChild(el('p', 'nota', texto)));
      bloqueSugerencias.appendChild(cajaAclaraciones);
    }

    // Sugerencias de datos manuales.
    if (faltantes.length) {
      bloqueSugerencias.appendChild(el('h3', 'grupo-resultado-titulo', 'Datos que puedes añadir'));
      bloqueSugerencias.appendChild(el('p', 'nota', 'Añádelos para desbloquear más cálculos. Se recalcula todo al instante.'));
      faltantes.forEach((f) => {
        const fila = el('form', 'sugerencia');
        fila.dataset.sugerencia = f.clave;
        const label = el('label', 'campo');
        label.appendChild(el('span', 'etiqueta', f.etiqueta));
        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'decimal';
        input.autocomplete = 'off';
        input.autocapitalize = 'off';
        input.spellcheck = false;
        input.name = f.clave;
        input.placeholder = 'Introduce un valor';
        label.appendChild(input);
        fila.appendChild(label);
        fila.appendChild(el('p', 'sugerencia-motivo', f.motivo));
        const b = el('button', 'boton-secundario', 'Añadir y recalcular');
        b.type = 'submit';
        fila.appendChild(b);
        fila.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const v = input.value.trim().replace(',', '.');
          if (v === '' || !Number.isFinite(Number(v))) {
            input.focus();
            return;
          }
          extras[f.clave] = Number(v);
          calcular();
        });
        bloqueSugerencias.appendChild(fila);
      });
    } else if (resultados.length) {
      bloqueSugerencias.appendChild(el('p', 'nota', 'No faltan datos para el resto de cálculos disponibles con este tipo de documento.'));
    }

    // Datos manuales ya añadidos (editables / eliminables).
    const clavesExtras = Object.keys(extras);
    if (clavesExtras.length) {
      const caja = el('div', 'extras-anadidos');
      caja.appendChild(el('h3', 'grupo-resultado-titulo', 'Datos manuales añadidos'));
      clavesExtras.forEach((k) => {
        const [etq, uni] = ETIQUETAS_EXTRA[k] || [k, ''];
        const chip = el('span', 'chip-extra');
        chip.appendChild(el('span', null, `${etq}: ${fmt(extras[k])}${uni ? ` ${uni}` : ''}`));
        const quitar = el('button', 'quitar-extra', '×');
        quitar.type = 'button';
        quitar.setAttribute('aria-label', `Quitar ${etq}`);
        quitar.addEventListener('click', () => {
          delete extras[k];
          calcular();
        });
        chip.appendChild(quitar);
        caja.appendChild(chip);
      });
      bloqueSugerencias.appendChild(caja);
    }

    paso3.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function reiniciar() {
    liberarImagen();
    imagen = null;
    canvas = null;
    cajaCanvas.innerHTML = '';
    rotacion = 0;
    ocr = null;
    parsed = null;
    origen = 'local';
    inputArchivo.value = '';
    inputGaleria.value = '';
    Object.keys(extras).forEach((k) => delete extras[k]);
    paso2.hidden = true;
    paso3.hidden = true;
    paso1.hidden = false;
    zonaVista.hidden = true;
    bLeer.disabled = true;
    estadoOcr.hidden = true;
    barra.hidden = false;
    consentimiento.hidden = true;
    cajaNube.hidden = true;
    cajaNube2.hidden = true;
    cajaReintento.hidden = true;
    bNube.disabled = false;
    bCalcular.disabled = false;
    raiz.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  // ------------------------------------------------------------- eventos
  bLeer.addEventListener('click', () => leerConOcr(false));
  bProfundo.addEventListener('click', () => leerConOcr(true));
  bCalcular.addEventListener('click', calcular);
  bVolver.addEventListener('click', () => {
    paso2.hidden = true;
    paso3.hidden = true;
    paso1.hidden = false;
    actualizarNube();
  });
  bNuevo.addEventListener('click', reiniciar);
  bNube.addEventListener('click', solicitarNube);
  bNube2.addEventListener('click', solicitarNube);
  bCancelarNube.addEventListener('click', () => { consentimiento.hidden = true; });
  bAceptarNube.addEventListener('click', enviarNube);
  bGuardarClave.addEventListener('click', () => {
    const clave = inputClave.value.trim();
    if (!clave) {
      actualizarConfigVision('Pega una clave API de Gemini antes de guardar.');
      inputClave.focus();
      return;
    }
    guardarClaveGemini(clave);
    inputClave.value = '';
    actualizarNube();
  });
  bBorrarClave.addEventListener('click', () => {
    borrarClaveGemini();
    inputClave.value = '';
    actualizarNube();
  });

  actualizarNube();

  return () => {
    destruido = true;
    liberarImagen();
  };
}
