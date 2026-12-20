// Catálogo curado de fármacos de CalcResp UCIP.
// Fuente principal: The Harriet Lane Handbook, 24.ª ed. (Elsevier, 2026/2027),
// capítulo 31 y tablas de reanimación y perfusiones. Cada ficha enlaza sus
// referencias; las dosis deben contrastarse con el protocolo institucional.
import { VASOACTIVOS } from './datos/farmacos/vasoactivos.js?v=32';
import { REANIMACION } from './datos/farmacos/reanimacion.js?v=32';
import { SEDACION } from './datos/farmacos/sedacion.js?v=32';
import { RESPIRATORIO } from './datos/farmacos/respiratorio.js?v=32';
import { ANTIMICROBIANOS } from './datos/farmacos/antimicrobianos.js?v=32';
import { METABOLICO } from './datos/farmacos/metabolico.js?v=32';
import { AMPLIACION } from './datos/farmacos/ampliacion.js?v=32';
import { AMPLIACION2 } from './datos/farmacos/ampliacion2.js?v=32';
import { PREPARACION } from './datos/farmacos/preparacion.js?v=32';

export const CATEGORIAS_FARMACOS = [
  { id: 'vasoactivos', nombre: 'Vasoactivos e inotropos' },
  { id: 'antiarritmicos', nombre: 'Antiarrítmicos y reanimación' },
  { id: 'electrolitos', nombre: 'Electrolitos y antídotos' },
  { id: 'sedoanalgesia', nombre: 'Sedoanalgesia y bloqueo' },
  { id: 'anticonvulsivos', nombre: 'Anticonvulsivos' },
  { id: 'respiratorio', nombre: 'Vía aérea y respiración' },
  { id: 'antibioticos', nombre: 'Antimicrobianos' },
  { id: 'metabolico', nombre: 'Metabólico y otros' },
];

const conPreparacion = (f) => (PREPARACION[f.id] ? { ...f, preparacion: PREPARACION[f.id] } : f);

// Orden alfabético en español (ignora tildes y mayúsculas) para la lista y
// los separadores por letra del panel.
export const FARMACOS = [
  ...VASOACTIVOS,
  ...REANIMACION,
  ...SEDACION,
  ...RESPIRATORIO,
  ...ANTIMICROBIANOS,
  ...METABOLICO,
  ...AMPLIACION,
  ...AMPLIACION2,
]
  .map(conPreparacion)
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }) || a.id.localeCompare(b.id));
