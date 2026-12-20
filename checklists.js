// Checklists clínicas originales de CalcResp UCIP.
// Son ayudas de verificación, no algoritmos cerrados ni sustitutos del juicio
// clínico. No guardan datos del paciente ni el estado de las casillas.
const HL = 'harriet-lane-2026';

export const CHECKLISTS = [
  {
    id: 'rcp-pediatrica',
    titulo: 'Paro cardiorrespiratorio pediátrico',
    categoria: 'Reanimación',
    resumen: 'Verificación rápida de la secuencia de RCP y de las intervenciones que no deben olvidarse.',
    fuente: 'AHA PALS 2025; Harriet Lane 2026',
    fecha: '2025',
    refs: ['pals-2025', 'pals-bls-2025', HL],
    enlaces: [
      { texto: 'Peso estimado y material', calculadora: 'peso-apls' },
      { texto: 'Tubo endotraqueal', calculadora: 'tet' },
    ],
    items: [
      { texto: 'Comprobar seguridad de la escena y respuesta; pedir ayuda y desfibrilador.', nota: 'Iniciar RCP si no responde y no respira con normalidad.' },
      { texto: 'Abrir la vía aérea y ventilar con bolsa-mascarilla y oxígeno al 100 %.', nota: '2 ventilaciones por cada 30 compresiones si se está solo; 15:2 con dos reanimadores pediátricos.' },
      { texto: 'Comprobar pulso central en ≤10 s y comenzar compresiones si <60/min con mala perfusión.', nota: 'Frecuencia 100–120/min, profundidad 1/3 del tórax, retroceso completo.' },
      { texto: 'Conectar monitor/desfibrilador y analizar el ritmo.', nota: 'No interrumpir compresiones más de 10 s.' },
      { texto: 'Si ritmo desfibrilable: desfibrilar y reanudar RCP inmediatamente.', nota: '2 J/kg en la primera descarga; 4 J/kg en las siguientes.' },
      { texto: 'Obtener acceso IV/IO y administrar adrenalina 0,01 mg/kg (1:10.000).', nota: 'Repetir cada 3–5 min. En ritmo no desfibrilable, administrar lo antes posible.' },
      { texto: 'Considerar vía aérea avanzada, capnografía y compresiones de calidad.', nota: 'Objetivo ETCO₂ ≥10 mmHg; evitar hiperventilación.' },
      { texto: 'Buscar y tratar causas reversibles (5H y 5T).', nota: 'Hipoxia, hipovolemia, hipo/hiperpotasemia, hipotermia, acidosis; neumotórax, taponamiento, tóxicos, trombosis, traumatismo.' },
      { texto: 'Tras el retorno de circulación, optimizar oxigenación, presión y temperatura.', nota: 'Evitar hiperoxia y hipotensión; iniciar cuidados posparo.' },
    ],
  },
  {
    id: 'anafilaxia',
    titulo: 'Anafilaxia',
    categoria: 'Urgencias',
    resumen: 'Reconocimiento y tratamiento inmediato, con énfasis en adrenalina intramuscular precoz.',
    fuente: 'EAACI 2021; Harriet Lane 2026',
    fecha: '2021',
    refs: ['eaaci-anafilaxia-2021', HL],
    enlaces: [
      { texto: 'Peso y dosis de adrenalina', calculadora: 'peso-apls' },
      { texto: 'PRAM (asma)', calculadora: 'pram' },
    ],
    items: [
      { texto: 'Retirar el alérgeno si es posible y colocar al paciente en decúbito supino.', nota: 'No incorporar bruscamente: riesgo de colapso.' },
      { texto: 'Administrar adrenalina IM 0,01 mg/kg en cara anterolateral del muslo.', nota: 'Máximo 0,3 mg en prepuberal y 0,5 mg en adolescente. Repetir cada 5–15 min si persiste.' },
      { texto: 'Aplicar oxígeno de alto flujo y monitorizar SpO₂, FC y presión.', nota: 'Intubación precoz si hay estridor o edema de vía aérea.' },
      { texto: 'Canalizar vía venosa y administrar cristaloides si hay hipotensión.', nota: 'Bolo 10–20 mL/kg; repetir según respuesta.' },
      { texto: 'Considerar broncodilatadores inhalados si hay broncoespasmo.', nota: 'No sustituyen a la adrenalina.' },
      { texto: 'Considerar antihistamínico y corticoide como tratamiento adjuvante.', nota: 'No son de primera línea y no revierten la obstrucción de la vía aérea.' },
      { texto: 'Vigilar durante al menos 4–6 h por reacción bifásica.', nota: 'Observación más prolongada si la reacción fue grave.' },
      { texto: 'Prescribir autoinyector, educación y derivación a alergología.', nota: 'Registrar el alérgeno y el tratamiento administrado.' },
    ],
  },
  {
    id: 'sepsis',
    titulo: 'Shock séptico pediátrico',
    categoria: 'Infección',
    resumen: 'Bundle inicial de reconocimiento, fluidos, antibióticos y vasoactivos.',
    fuente: 'Surviving Sepsis Campaign children 2026; Harriet Lane 2026',
    fecha: '2026',
    refs: ['ssc-pediatrico-2026', HL],
    enlaces: [
      { texto: 'Peso estimado', calculadora: 'peso-apls' },
      { texto: 'PAM y presión de perfusión', calculadora: 'pam' },
      { texto: 'Volumen sanguíneo', calculadora: 'volumen-sanguineo' },
    ],
    items: [
      { texto: 'Reconocer sepsis: infección sospechada + disfunción orgánica.', nota: 'Usar signos clínicos, lactato y puntuaciones pediátricas si están disponibles.' },
      { texto: 'Obtener dos hemocultivos antes de antibióticos si no retrasa el tratamiento.', nota: 'No demorar la antibioterapia en shock.' },
      { texto: 'Administrar antibióticos empíricos de amplio espectro en la primera hora.', nota: 'Ajustar a epidemiología local y foco probable.' },
      { texto: 'Canalizar acceso IV/IO y comenzar cristaloides 10–20 mL/kg.', nota: 'Reevaluar tras cada bolo; evitar sobrecarga en disfunción miocárdica.' },
      { texto: 'Iniciar vasoactivo si persiste hipotensión o mala perfusión.', nota: 'Adrenalina o noradrenalina según fenotipo; no retrasar por acceso central.' },
      { texto: 'Medir lactato y gasometría; vigilar diuresis y perfusión.', nota: 'Tendencia del lactato más útil que un valor aislado.' },
      { texto: 'Considerar hidrocortisona en shock refractario con riesgo de insuficiencia suprarrenal.', nota: 'No usar de rutina en todos los pacientes.' },
      { texto: 'Controlar el foco: drenaje, cirugía o retirada de dispositivos.', nota: 'La antibioterapia no sustituye el control del foco.' },
    ],
  },
  {
    id: 'estatus-epileptico',
    titulo: 'Estatus epiléptico',
    categoria: 'Neurología',
    resumen: 'Secuencia temporal de benzodiazepinas, anticonvulsivos de segunda línea y control de la vía aérea.',
    fuente: 'AES 2016; Harriet Lane 2026',
    fecha: '2016',
    refs: ['aes-estatus-2016', HL],
    enlaces: [
      { texto: 'Peso estimado', calculadora: 'peso-apls' },
      { texto: 'Glasgow', calculadora: 'gcs' },
    ],
    items: [
      { texto: 'Cronometrar la crisis y comprobar glucemia capilar.', nota: 'Corregir hipoglucemia sin retrasar el tratamiento.' },
      { texto: 'Asegurar vía aérea, oxígeno y monitorización.', nota: 'Evitar manipulación innecesaria.' },
      { texto: 'Administrar benzodiazepina en los primeros 5 min.', nota: 'Midazolam IM/IV, lorazepam IV o diazepam IV/rectal según acceso y edad.' },
      { texto: 'Repetir una segunda dosis de benzodiazepina si persiste a los 5–10 min.', nota: 'Vigilar depresión respiratoria.' },
      { texto: 'Administrar anticonvulsivo de segunda línea a los 10–20 min.', nota: 'Fenitoína, fosfenitoína, levetiracetam o valproato según protocolo.' },
      { texto: 'Si persiste, iniciar infusión continua y valorar intubación.', nota: 'Midazolam, propofol o ketamina en unidad con monitorización.' },
      { texto: 'Buscar causa: fiebre, infección, tóxico, traumatismo, alteración metabólica.', nota: 'Solicitar estudios dirigidos; no retrasar el tratamiento.' },
      { texto: 'Registrar hora de inicio, fármacos y respuesta.', nota: 'La duración de la crisis condiciona el pronóstico.' },
    ],
  },
  {
    id: 'cetoacidosis',
    titulo: 'Cetoacidosis diabética',
    categoria: 'Metabólico',
    resumen: 'Fluidoterapia, insulina, potasio y prevención del edema cerebral.',
    fuente: 'ISPAD 2026; Harriet Lane 2026',
    fecha: '2026',
    refs: ['ispad-dka-2026', HL],
    enlaces: [
      { texto: 'Anion gap', calculadora: 'anion-gap' },
      { texto: 'Sodio corregido', calculadora: 'na-glucosa' },
      { texto: 'Peso estimado', calculadora: 'peso-apls' },
    ],
    items: [
      { texto: 'Confirmar DKA: hiperglucemia, acidosis y cetonas.', nota: 'En niños pequeños puede haber DKA euglucémica.' },
      { texto: 'Valorar estado de hidratación y shock antes de calcular líquidos.', nota: 'Shock: bolo de 10–20 mL/kg; sin shock, rehidratación lenta.' },
      { texto: 'Iniciar insulina IV en infusión 0,05–0,1 U/kg/h.', nota: 'No administrar bolo de insulina de forma rutinaria.' },
      { texto: 'Comprobar potasio y reponer si es bajo o normal-bajo.', nota: 'La insulina desplaza el potasio al interior celular.' },
      { texto: 'Añadir glucosa a la fluidoterapia cuando la glucemia descienda.', nota: 'Objetivo de descenso gradual; evitar hipoglucemia.' },
      { texto: 'Vigilar signos neurológicos cada hora.', nota: 'Cefalea, bradicardia, hipertensión o alteración del nivel de conciencia sugieren edema cerebral.' },
      { texto: 'Calcular anion gap y corregir con el tratamiento.', nota: 'La resolución se define por cierre del gap y cetonas, no solo por glucemia.' },
      { texto: 'Transición a insulina subcutánea cuando se resuelva la acidosis.', nota: 'Solapar con la infusión y asegurar tolerancia oral.' },
    ],
  },
  {
    id: 'politrauma',
    titulo: 'Politrauma pediátrico',
    categoria: 'Traumatología',
    resumen: 'Evaluación primaria, hemorragia, vía aérea y prevención de la lesión secundaria.',
    fuente: 'ATLS 2025; guía europea de hemorragia traumática; Harriet Lane 2026',
    fecha: '2025',
    refs: ['atls-2025', 'hemorragia-trauma-2023', HL],
    enlaces: [
      { texto: 'Peso estimado', calculadora: 'peso-apls' },
      { texto: 'Presión de perfusión cerebral', calculadora: 'ppc' },
      { texto: 'Superficie quemada', calculadora: 'lund-browder' },
    ],
    items: [
      { texto: 'Controlar hemorragia externa y asegurar la vía aérea con protección cervical.', nota: 'La hipoxia y la hipotensión empeoran la lesión cerebral.' },
      { texto: 'Ventilar con oxígeno y valorar signos de neumotórax o taponamiento.', nota: 'Descartar causas obstructivas de shock.' },
      { texto: 'Canalizar dos accesos y comenzar cristaloides o sangre según shock.', nota: 'En hemorragia grave, priorizar hemoderivados y activar protocolo de transfusión masiva.' },
      { texto: 'Evaluar pupilas, Glasgow y déficit neurológico.', nota: 'Evitar hipotensión e hipoxia; mantener PPC según edad.' },
      { texto: 'Exponer y buscar lesiones ocultas; prevenir hipotermia.', nota: 'Cubrir al paciente y calentar fluidos.' },
      { texto: 'Solicitar imagen dirigida sin retrasar el tratamiento.', nota: 'Ecografía FAST y radiografía según estabilidad.' },
      { texto: 'Administrar analgesia y profilaxis antitetánica.', nota: 'Valorar necesidad de cirugía urgente.' },
      { texto: 'Reevaluar de forma continua: ABCDE puede cambiar en minutos.', nota: 'Registrar tiempos y respuesta a intervenciones.' },
    ],
  },
  {
    id: 'asma-grave',
    titulo: 'Asma grave en urgencias',
    categoria: 'Respiratorio',
    resumen: 'Broncodilatadores, corticoides, magnesio y valoración de la ventilación.',
    fuente: 'GINA 2026; Harriet Lane 2026',
    fecha: '2026',
    refs: ['gina-2026', HL],
    enlaces: [
      { texto: 'PRAM', calculadora: 'pram' },
      { texto: 'Frecuencia respiratoria ideal', calculadora: 'fr-ideal' },
    ],
    items: [
      { texto: 'Valorar gravedad: habla, trabajo respiratorio, saturación y aireación.', nota: 'Un tórax silencioso es un signo de gravedad extrema.' },
      { texto: 'Administrar salbutamol inhalado repetido o continuo.', nota: 'Asociar ipratropio en crisis moderadas-graves.' },
      { texto: 'Administrar corticoide sistémico precoz.', nota: 'Prednisolona oral o metilprednisolona IV según tolerancia.' },
      { texto: 'Aplicar oxígeno para SpO₂ 94–98 %.', nota: 'Evitar hiperoxia innecesaria.' },
      { texto: 'Considerar sulfato de magnesio IV en crisis grave.', nota: '50 mg/kg, máximo 2 g, en 20–30 min.' },
      { texto: 'No usar sedantes ni antibióticos de rutina.', nota: 'Los antibióticos solo si hay infección bacteriana demostrada.' },
      { texto: 'Valorar ventilación no invasiva o intubación si hay agotamiento.', nota: 'La intubación en asma grave tiene alto riesgo; preparar plan y personal experto.' },
      { texto: 'Reevaluar respuesta y decidir ingreso o alta con plan de acción.', nota: 'Educar en técnica inhalatoria y signos de alarma.' },
    ],
  },
  {
    id: 'intubacion',
    titulo: 'Intubación de secuencia rápida',
    categoria: 'Vía aérea',
    resumen: 'Preparación, preoxigenación, inducción, bloqueo y confirmación.',
    fuente: 'Harriet Lane 2026; PALS 2025',
    fecha: '2025',
    refs: [HL, 'pals-2025'],
    enlaces: [
      { texto: 'Tubo endotraqueal por edad', calculadora: 'tet' },
      { texto: 'Profundidad del tubo', calculadora: 'tet-prof' },
      { texto: 'Peso estimado', calculadora: 'peso-apls' },
    ],
    items: [
      { texto: 'Valorar indicación y anticipar vía aérea difícil.', nota: 'Preparar plan A, B y C; pedir ayuda experta.' },
      { texto: 'Preoxigenar con mascarilla y oxígeno al 100 % durante 3–5 min.', nota: 'Mantener ventilación espontánea si es posible.' },
      { texto: 'Monitorizar SpO₂, ECG, presión y capnografía.', nota: 'Comprobar aspiración y material de rescate.' },
      { texto: 'Elegir inducción y bloqueo según hemodinamia y comorbilidad.', nota: 'Ketamina o etomidato en shock; rocuronio o vecuronio para bloqueo.' },
      { texto: 'Realizar laringoscopia y confirmar el tubo con capnografía.', nota: 'Comprobar profundidad, fijación y auscultación.' },
      { texto: 'Iniciar ventilación mecánica con parámetros protectores.', nota: 'Ajustar según edad, patología y gasometría.' },
      { texto: 'Prevenir hipotensión posintubación con fluidos o vasoactivos.', nota: 'Reevaluar presión y perfusión tras la inducción.' },
      { texto: 'Documentar intentos, fármacos, tamaño y complicaciones.', nota: 'Planificar sedación continua y analgesia.' },
    ],
  },
  {
    id: 'hiperpotasemia',
    titulo: 'Hiperpotasemia grave',
    categoria: 'Metabólico',
    resumen: 'Estabilización de la membrana, redistribución y eliminación del potasio.',
    fuente: 'Revisión pediátrica 2024; Harriet Lane 2026',
    fecha: '2024',
    refs: ['hiperpotasemia-2024', HL],
    enlaces: [
      { texto: 'Anion gap', calculadora: 'anion-gap' },
      { texto: 'Función renal (Schwartz)', calculadora: 'schwartz' },
    ],
    items: [
      { texto: 'Confirmar hiperpotasemia y descartar hemólisis de la muestra.', nota: 'Repetir la muestra si no hay correlación clínica.' },
      { texto: 'Realizar ECG y monitorizar de forma continua.', nota: 'Ondas T picudas, PR largo, QRS ancho o ritmo sinusoidal.' },
      { texto: 'Administrar calcio IV si hay cambios en el ECG.', nota: 'Cloruro cálcico 20 mg/kg o gluconato cálcico 60 mg/kg.' },
      { texto: 'Administrar insulina con glucosa para desplazar el potasio al interior celular.', nota: 'Insulina 0,1 U/kg con glucosa; vigilar hipoglucemia.' },
      { texto: 'Considerar salbutamol nebulizado como medida de redistribución.', nota: 'No sustituye al calcio ni a la eliminación.' },
      { texto: 'Eliminar potasio: diurético, resina o diálisis según función renal.', nota: 'La diálisis es el tratamiento definitivo en insuficiencia renal grave.' },
      { texto: 'Suspender aportes de potasio y revisar fármacos.', nota: 'Buscar causas: hemólisis, rabdomiólisis, insuficiencia renal, acidosis.' },
      { texto: 'Repetir potasio y ECG tras cada intervención.', nota: 'La respuesta puede ser transitoria.' },
    ],
  },
  {
    id: 'hipoglucemia',
    titulo: 'Hipoglucemia grave',
    categoria: 'Metabólico',
    resumen: 'Corrección inmediata, confirmación de la causa y prevención de la recaída.',
    fuente: 'ISPAD 2026; Harriet Lane 2026',
    fecha: '2026',
    refs: ['ispad-hipoglucemia-2026', HL],
    enlaces: [
      { texto: 'Peso estimado', calculadora: 'peso-apls' },
      { texto: 'Mantenimiento de líquidos', calculadora: 'mantenimiento' },
    ],
    items: [
      { texto: 'Confirmar glucemia capilar y valorar nivel de conciencia.', nota: 'Si no hay acceso venoso y hay alteración de conciencia, usar glucagón IM.' },
      { texto: 'Administrar glucosa IV: 2 mL/kg de D10 %.', nota: 'En neonatos, 2–5 mL/kg de D10; repetir según glucemia.' },
      { texto: 'Recomprobar glucemia a los 10–15 min.', nota: 'No retrasar la siguiente dosis si persiste baja.' },
      { texto: 'Iniciar infusión de glucosa para mantener glucemia.', nota: 'Ajustar según edad, peso y causa.' },
      { texto: 'Buscar la causa: ayuno, insulina, sepsis, error metabólico, insuficiencia suprarrenal.', nota: 'Extraer muestra crítica antes de corregir si es posible.' },
      { texto: 'Revisar y ajustar insulina o antidiabéticos.', nota: 'En diabetes, coordinar con el equipo de endocrinología.' },
      { texto: 'Educar al paciente y familia en reconocimiento y tratamiento.', nota: 'Proporcionar glucagón y plan escrito si procede.' },
    ],
  },
];

const normalizarChecklist = (texto) => String(texto || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

export function buscarChecklists(texto) {
  const terminos = normalizarChecklist(texto).trim().split(/\s+/).filter(Boolean);
  if (!terminos.length) return CHECKLISTS;
  return CHECKLISTS.filter((c) => {
    const heno = normalizarChecklist([
      c.titulo, c.categoria, c.resumen, c.fuente,
      ...(c.items || []).map((i) => `${i.texto} ${i.nota || ''}`),
    ].join(' '));
    return terminos.every((t) => heno.includes(t));
  });
}

export function obtenerChecklist(id) {
  return CHECKLISTS.find((c) => c.id === id) || null;
}
