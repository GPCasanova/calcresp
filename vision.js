// Visión en la nube opcional.
// Dos modos:
//  1. Proxy propio configurado en index.html:
//       <meta name="calcresp-vision-endpoint" content="https://tu-proxy">
//  2. Gemini directo con la clave API del usuario (se guarda solo en el
//     localStorage de este dispositivo; nunca en el repositorio).
import { normalizarCampos } from './parser.js?v=21';

const CLAVE_GEMINI = 'calcresp-gemini-key';
const MODELO_GEMINI = 'calcresp-gemini-model';
export const MODELO_GEMINI_POR_DEFECTO = 'gemini-3.8-flash';
const MODELOS_RESPALDO = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];

function almacen() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch (e) {
    return null;
  }
}

export function leerClaveGemini() {
  try {
    return (almacen()?.getItem(CLAVE_GEMINI) || '').trim();
  } catch (e) {
    return '';
  }
}

export function guardarClaveGemini(clave) {
  const limpia = String(clave || '').trim();
  try {
    if (!limpia) almacen()?.removeItem(CLAVE_GEMINI);
    else almacen()?.setItem(CLAVE_GEMINI, limpia);
  } catch (e) {
    /* almacenamiento no disponible */
  }
  return limpia;
}

export function borrarClaveGemini() {
  guardarClaveGemini('');
}

export function leerModeloGemini() {
  try {
    return (almacen()?.getItem(MODELO_GEMINI) || '').trim() || MODELO_GEMINI_POR_DEFECTO;
  } catch (e) {
    return MODELO_GEMINI_POR_DEFECTO;
  }
}

export function guardarModeloGemini(modelo) {
  const limpio = String(modelo || '').trim() || MODELO_GEMINI_POR_DEFECTO;
  try {
    almacen()?.setItem(MODELO_GEMINI, limpio);
  } catch (e) {
    /* almacenamiento no disponible */
  }
  return limpio;
}

export function endpointVision() {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="calcresp-vision-endpoint"]');
  return (meta?.content || '').trim().replace(/\/$/, '');
}

export function modoVision() {
  if (endpointVision()) return 'proxy';
  if (leerClaveGemini()) return 'gemini';
  return null;
}

export function visionDisponible() {
  return Boolean(modoVision());
}

// Reduce y comprime la imagen para no enviar fotos de varios megas.
export function imagenParaNube(fuente, maxLado = 1600, calidad = 0.85) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, maxLado / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
      const w = Math.max(1, Math.round((img.naturalWidth || img.width) * escala));
      const h = Math.max(1, Math.round((img.naturalHeight || img.height) * escala));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', calidad));
    };
    img.onerror = () => reject(new Error('No se pudo preparar la imagen'));
    img.src = fuente;
  });
}

const PROMPT_GEMINI = `Eres un extractor de datos clínicos. Analiza la imagen y extrae SOLO los
parámetros visibles en una gasometría arterial o en la pantalla de un monitor de
ventilación. No inventes valores: si un parámetro no aparece o no se lee con
claridad, devuélvelo como null.

Devuelve EXCLUSIVAMENTE un objeto JSON válido, sin markdown ni explicaciones, con
esta forma exacta:
{"tipo": "gasometria" | "monitor", "campos": {"clave": número | null}}

Claves permitidas:
- gasometria: ph, pao2 (mmHg), paco2 (mmHg), hco3 (mEq/L), be (mEq/L), sao2 (%),
  spo2 (%), hb (g/dL), hct (%), na (mEq/L), k (mEq/L), cl (mEq/L), ca (mmol/L),
  lactato (mmol/L), fio2 (%).
- monitor: fio2 (%), peep (cmH2O), pmedia (cmH2O), pplat (cmH2O), ppico (cmH2O),
  vt (ml), fr (rpm), flujo (L/min), etco2 (mmHg), spo2 (%).

Usa mmHg para PaO2/PaCO2 (si están en kPa, multiplica por 7,50062), porcentaje
para FiO2 (21-100), ml para Vt y g/dL para hemoglobina. Ignora cualquier texto
que no sea un parámetro clínico (nombres, IDs, mensajes de alarma).`;

export function construirCuerpoGemini(imagenDataUrl, tipo = 'auto') {
  const m = String(imagenDataUrl || '').match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!m) throw new Error('La imagen no tiene un formato válido para Gemini.');
  let pista = '';
  if (tipo === 'gasometria') pista = '\nEl usuario indica que es una gasometría.';
  if (tipo === 'monitor') pista = '\nEl usuario indica que es un monitor de ventilación.';
  return {
    contents: [{
      role: 'user',
      parts: [
        { text: PROMPT_GEMINI + pista },
        { inlineData: { mimeType: m[1], data: m[2] } },
      ],
    }],
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 1200,
      responseMimeType: 'application/json',
    },
  };
}

export function extraerJson(texto) {
  const limpio = String(texto || '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
  try {
    return JSON.parse(limpio);
  } catch (e) {
    const m = limpio.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('La respuesta del modelo no contiene JSON.');
    return JSON.parse(m[0]);
  }
}

export function normalizarRespuestaGemini(datos, tipoPedido = 'auto') {
  const candidate = datos?.candidates?.[0];
  if (!candidate) {
    const motivo = datos?.promptFeedback?.blockReason || datos?.error?.message || 'sin contenido';
    throw new Error(`Gemini no devolvió respuesta (${motivo}).`);
  }
  const partes = candidate?.content?.parts || [];
  const texto = partes.map((p) => p?.text || '').join('').trim();
  const obj = extraerJson(texto);
  const campos = normalizarCampos(obj?.campos || {});
  const nGas = ['ph', 'pao2', 'paco2', 'hco3', 'be', 'sao2', 'lactato', 'hb', 'hct', 'na', 'k', 'cl', 'ca']
    .filter((k) => campos[k]).length;
  const nMon = ['peep', 'pmedia', 'pplat', 'ppico', 'vt', 'fr', 'flujo', 'etco2']
    .filter((k) => campos[k]).length;
  const tipoDetectado = obj?.tipo === 'monitor' || obj?.tipo === 'gasometria'
    ? obj.tipo
    : (tipoPedido === 'monitor' || tipoPedido === 'gasometria'
      ? tipoPedido
      : (nMon > nGas ? 'monitor' : 'gasometria'));
  return { tipo: tipoDetectado, campos, texto };
}

async function llamarGemini(imagenDataUrl, tipo, clave, modelo) {
  const cuerpo = construirCuerpoGemini(imagenDataUrl, tipo);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;
  let respuesta;
  try {
    respuesta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave },
      body: JSON.stringify(cuerpo),
    });
  } catch (e) {
    throw new Error('No se pudo conectar con Gemini. Comprueba la conexión o si la red bloquea generativelanguage.googleapis.com.');
  }
  if (!respuesta.ok) {
    let detalle = '';
    try {
      const error = await respuesta.json();
      detalle = error?.error?.message || error?.error?.status || '';
    } catch (e) { /* sin JSON */ }
    const err = new Error(detalle || `Gemini respondió ${respuesta.status}`);
    err.status = respuesta.status;
    throw err;
  }
  const datos = await respuesta.json();
  return normalizarRespuestaGemini(datos, tipo);
}

async function analizarConProxy(imagenDataUrl, tipo) {
  const endpoint = endpointVision();
  const respuesta = await fetch(`${endpoint}/analizar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imagen: imagenDataUrl, tipo }),
  });

  if (!respuesta.ok) {
    let detalle = '';
    try { detalle = (await respuesta.json())?.detail || ''; } catch (e) { /* sin JSON */ }
    throw new Error(detalle || `El servicio de visión respondió ${respuesta.status}`);
  }

  const datos = await respuesta.json();
  const campos = normalizarCampos(datos.campos || {});
  const nGas = ['ph', 'pao2', 'paco2', 'hco3', 'be', 'sao2', 'lactato', 'hb', 'hct', 'na', 'k', 'cl', 'ca']
    .filter((k) => campos[k]).length;
  const nMon = ['peep', 'pmedia', 'pplat', 'ppico', 'vt', 'fr', 'flujo', 'etco2']
    .filter((k) => campos[k]).length;
  const tipoDetectado = datos.tipo === 'monitor' || datos.tipo === 'gasometria'
    ? datos.tipo
    : (nMon > nGas ? 'monitor' : 'gasometria');

  return { tipo: tipoDetectado, campos, texto: datos.texto || '' };
}

export async function analizarConVision(imagenDataUrl, tipo = 'auto') {
  if (endpointVision()) return analizarConProxy(imagenDataUrl, tipo);

  const clave = leerClaveGemini();
  if (!clave) throw new Error('Introduce tu clave API de Gemini en el escáner para activar la visión en la nube.');

  const principal = leerModeloGemini();
  const modelos = [principal, ...MODELOS_RESPALDO.filter((m) => m !== principal)];
  let ultimoError = null;
  for (const modelo of modelos) {
    try {
      const resultado = await llamarGemini(imagenDataUrl, tipo, clave, modelo);
      if (modelo !== principal) guardarModeloGemini(modelo);
      return resultado;
    } catch (e) {
      ultimoError = e;
      const mensaje = String(e?.message || '');
      const saturado = e?.status === 503 || /high demand|overloaded|try again later|temporarily|capacity/i.test(mensaje);
      const esModelo = e?.status === 404 || saturado || /modelo?.*(no encontrado|not found|not supported|not available|does not exist)/i.test(mensaje);
      if ([400, 401, 403].includes(e?.status) && /api key|api_key|api key not valid|permission_denied/i.test(mensaje)) {
        throw new Error('La clave API de Gemini no es válida. Revísala o genera una nueva en Google AI Studio.');
      }
      if (e?.status === 403 && /referer|origin|referrer|blocked/i.test(mensaje)) {
        throw new Error('Google bloqueó la petición desde este navegador. Revisa las restricciones de la clave en Google AI Studio.');
      }
      if (e?.status === 429 && !saturado) {
        throw new Error('Gemini ha alcanzado el límite o la cuota de tu clave. Espera unos minutos o revisa tu plan.');
      }
      if (!esModelo) throw e;
    }
  }
  const motivo = String(ultimoError?.message || 'error');
  if (ultimoError?.status === 503 || /high demand|overloaded|try again later|temporarily|capacity/i.test(motivo)) {
    throw new Error('Gemini está saturado en este momento. Espera un minuto y vuelve a intentarlo; mientras tanto puedes usar el OCR local o corregir los campos a mano.');
  }
  throw new Error(`Ningún modelo de Gemini está disponible con esta clave (${motivo}).`);
}
