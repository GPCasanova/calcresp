// Respaldo opcional de visión en la nube.
// El endpoint se configura en index.html:
//   <meta name="calcresp-vision-endpoint" content="https://tu-space.hf.space">
// Sin endpoint configurado la app funciona solo con OCR local.
import { normalizarCampos } from './parser.js?v=11';

export function endpointVision() {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="calcresp-vision-endpoint"]');
  return (meta?.content || '').trim().replace(/\/$/, '');
}

export function visionDisponible() {
  return Boolean(endpointVision());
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

export async function analizarConVision(imagenDataUrl, tipo = 'auto') {
  const endpoint = endpointVision();
  if (!endpoint) throw new Error('El servicio de visión no está configurado.');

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
