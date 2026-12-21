// Panel derecho de consulta rápida: fármacos, checklists y flujogramas.
// Toda la interacción es local y efímera. No se guardan datos clínicos,
// resultados ni el estado de las casillas en localStorage.
import {
  FARMACOS,
  CATEGORIAS_FARMACOS,
  buscarFarmacos,
  convertirUnidad,
  dosisBolo,
  concentracionMezcla,
  volumenDeDosis,
  velocidadInfusion,
  dosisDesdeVelocidad,
  concentracionPersonalizada,
  UNIDADES_INFUSION,
} from './farmacos.js?v=34';
import { CHECKLISTS, buscarChecklists, obtenerChecklist } from './checklists.js?v=34';
import { FLUJOGRAMAS, buscarFlujogramas, obtenerFlujograma, nodoPorId } from './flujogramas.js?v=34';
import { REFERENCIAS } from './referencias.js?v=34';

const el = (tag, clase, texto) => {
  const n = document.createElement(tag);
  if (clase) n.className = clase;
  if (texto !== undefined && texto !== null) n.textContent = String(texto);
  return n;
};

const fmt = (n) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: 4 });
const num = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const normalizar = (texto) => String(texto || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

const categoriaNombre = (id) => CATEGORIAS_FARMACOS.find((c) => c.id === id)?.nombre || id;

// Letra inicial sin tildes para los separadores alfabéticos del listado.
const letraInicial = (nombre) => {
  const limpio = normalizar(nombre).trim();
  const letra = limpio.charAt(0).toUpperCase();
  return /[A-Z]/.test(letra) ? letra : '#';
};

const refPorId = new Map(REFERENCIAS.map((r) => [r.id, r]));

function boton(texto, clase, onClick, attrs = {}) {
  const b = el('button', clase, texto);
  b.type = 'button';
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined && v !== null) b.setAttribute(k, String(v));
  });
  if (onClick) b.addEventListener('click', onClick);
  return b;
}

function campo({ etiqueta, valor = '', tipo = 'text', unidad = '', placeholder = '', inputmode = 'decimal' }) {
  const label = el('label', 'panel-campo');
  const texto = el('span', 'panel-etiqueta', etiqueta);
  if (unidad) texto.append(' ', el('em', null, `(${unidad})`));
  label.appendChild(texto);
  const input = el('input');
  input.type = tipo;
  input.value = valor === null || valor === undefined ? '' : String(valor);
  if (placeholder) input.placeholder = placeholder;
  if (inputmode) input.inputMode = inputmode;
  input.autocomplete = 'off';
  input.autocapitalize = 'off';
  input.spellcheck = false;
  label.appendChild(input);
  return { label, input };
}

function selectCampo({ etiqueta, opciones, valor }) {
  const label = el('label', 'panel-campo');
  label.appendChild(el('span', 'panel-etiqueta', etiqueta));
  const select = el('select');
  opciones.forEach((o) => {
    const opt = el('option', null, o.nombre);
    opt.value = o.id;
    select.appendChild(opt);
  });
  if (valor !== undefined) select.value = valor;
  label.appendChild(select);
  return { label, select };
}

function listaReferencias(ids = []) {
  const details = el('details', 'panel-fuentes');
  details.appendChild(el('summary', null, 'Fuentes y fecha de revisión'));
  const ul = el('ul');
  let alguna = false;
  ids.forEach((id) => {
    const r = refPorId.get(id);
    if (!r) return;
    alguna = true;
    const li = el('li');
    li.appendChild(el('p', 'panel-fuente-tema', r.tema || r.cita || id));
    li.appendChild(el('p', 'panel-fuente-revista', r.revista || ''));
    const enlaces = el('p', 'panel-fuente-enlaces');
    if (r.pmid) {
      const a = el('a', null, `PMID ${r.pmid}`);
      a.href = `https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`;
      a.target = '_blank';
      a.rel = 'noopener';
      enlaces.appendChild(a);
    }
    if (r.doi) {
      const a = el('a', null, r.doi);
      a.href = `https://doi.org/${r.doi}`;
      a.target = '_blank';
      a.rel = 'noopener';
      enlaces.appendChild(a);
    }
    if (r.isbn) enlaces.appendChild(el('span', 'panel-isbn', `ISBN ${r.isbn}`));
    if (enlaces.childNodes.length) li.appendChild(enlaces);
    ul.appendChild(li);
  });
  if (!alguna) ul.appendChild(el('li', null, 'Fuente pendiente de verificación bibliográfica.'));
  details.appendChild(ul);
  return details;
}

function bloqueEnlaces(enlaces, abrirCalculadora) {
  if (!enlaces?.length) return null;
  const caja = el('div', 'panel-enlaces-calc');
  caja.appendChild(el('p', 'panel-mini-titulo', 'Calculadoras relacionadas'));
  const fila = el('div', 'panel-chips');
  enlaces.forEach((e) => {
    const b = boton(e.texto, 'panel-chip-boton', () => abrirCalculadora(e.calculadora));
    b.dataset.calculadora = e.calculadora;
    fila.appendChild(b);
  });
  caja.appendChild(fila);
  return caja;
}

// ------------------------------------------------------------------ fármacos

function unidadBolo(unidad) {
  const diaria = /\/d[ií]a/i.test(unidad);
  const porPeso = /\/kg/i.test(unidad);
  let base = String(unidad).replace(/\/kg.*$/i, '').replace(/\/d[ií]a.*$/i, '').trim();
  if (!base) base = String(unidad);
  return { base, porPeso, diaria };
}

function etiquetaDosisBolo(b) {
  const u = unidadBolo(b.unidad);
  return `${fmt(b.dosis)} ${u.base}${u.porPeso ? '/kg' : ''}${u.diaria ? '/día' : ''}`;
}

function montarCalculadoraBolo(drug, bolos) {
  if (!bolos?.length) return null;
  const card = el('section', 'panel-calc');
  card.appendChild(el('h4', null, 'Calcular dosis en bolo'));
  const opciones = bolos.map((b, i) => ({ id: String(i), nombre: `${b.indicacion} · ${etiquetaDosisBolo(b)}` }));
  const { label: labelSelect, select } = selectCampo({ etiqueta: 'Indicación', opciones, valor: '0' });
  card.appendChild(labelSelect);

  const { label: labelPeso, input: peso } = campo({ etiqueta: 'Peso', unidad: 'kg', placeholder: 'Ej. 12' });
  card.appendChild(labelPeso);

  const salida = el('div', 'panel-resultado panel-resultado-vacio', 'Introduce el peso para calcular.');
  const detalle = el('p', 'panel-nota', '');
  const acciones = el('div', 'panel-acciones');
  const limpiar = boton('Limpiar', 'panel-boton-secundario');
  acciones.appendChild(limpiar);
  card.append(salida, detalle, acciones);

  const actual = () => bolos[Number(select.value)] || bolos[0];

  const calcular = () => {
    const b = actual();
    const u = unidadBolo(b.unidad);
    const usaPeso = b.porPeso !== undefined ? b.porPeso : u.porPeso;
    const p = num(peso.value);
    if (usaPeso && (p === null || p <= 0)) {
      salida.className = 'panel-resultado panel-resultado-vacio';
      salida.textContent = 'Introduce un peso válido para calcular.';
      detalle.textContent = b.nota || '';
      return;
    }
    const total = dosisBolo({ peso: p, dosis: b.dosis, maximo: b.maximo, porPeso: usaPeso });
    if (!total) {
      salida.className = 'panel-resultado panel-resultado-vacio';
      salida.textContent = 'Revisa la dosis y el peso.';
      return;
    }
    const base = u.base;
    const sufijo = u.diaria ? '/día' : '';
    salida.className = 'panel-resultado';
    salida.replaceChildren();
    const fuerte = el('strong', null, `${fmt(total.valor)} ${base}${sufijo}`);
    salida.appendChild(fuerte);
    if (total.limitada) salida.appendChild(el('span', 'panel-tope', 'Tope máximo aplicado'));

    const stock = b.concentracion || drug.concentracion;
    let textoVolumen = '';
    if (stock && base !== 'puff') {
      const baseCanonica = base.replace(/\s*PE$/i, '');
      const stockCanonica = String(stock.unidad || '').replace(/\s*PE$/i, '');
      const vol = volumenDeDosis({
        dosis: total.valor,
        unidadDosis: baseCanonica,
        cantidad: stock.cantidad,
        unidadCantidad: stockCanonica,
        volumen: stock.volumen,
      });
      if (vol) {
        textoVolumen = `Volumen: ${fmt(vol.valor)} mL de ${stock.texto || `${stock.cantidad} ${stock.unidad}/${stock.volumen} mL`}.`;
      } else {
        textoVolumen = `Concentración de referencia: ${stock.texto || `${stock.cantidad} ${stock.unidad} en ${stock.volumen} mL`}.`;
      }
    } else if (base === 'puff') {
      textoVolumen = 'No requiere volumen: contar las inhalaciones indicadas.';
    }
    salida.appendChild(el('span', 'panel-resultado-texto', textoVolumen));
    detalle.textContent = [b.via ? `Vía: ${b.via}.` : '', b.nota || ''].filter(Boolean).join(' ');
  };

  select.addEventListener('change', calcular);
  peso.addEventListener('input', calcular);
  limpiar.addEventListener('click', () => {
    peso.value = '';
    calcular();
  });
  calcular();
  return card;
}

function montarCalculadoraInfusion(drug, perfusiones) {
  if (!perfusiones?.length) return null;
  const card = el('section', 'panel-calc');
  card.appendChild(el('h4', null, 'Calcular velocidad de infusión'));
  const opciones = perfusiones.map((p, i) => ({ id: String(i), nombre: `${p.nombre} · ${fmt(p.dosis)}–${fmt(p.dosisMax)} ${p.unidad}` }));
  const { label: labelSelect, select } = selectCampo({ etiqueta: 'Perfusión', opciones, valor: '0' });
  card.appendChild(labelSelect);

  const { label: labelPeso, input: peso } = campo({ etiqueta: 'Peso', unidad: 'kg', placeholder: 'Ej. 12' });
  card.appendChild(labelPeso);
  const { label: labelDosis, input: dosis } = campo({ etiqueta: 'Dosis prescrita', placeholder: 'Ej. 0,1' });
  card.appendChild(labelDosis);

  const filaMezcla = el('div', 'panel-campos-dobles');
  const { label: labelCantidad, input: cantidad } = campo({ etiqueta: 'Cantidad en la mezcla', placeholder: 'Ej. 4' });
  const { label: labelVolumen, input: volumen } = campo({ etiqueta: 'Volumen de la mezcla', unidad: 'mL', placeholder: 'Ej. 250' });
  filaMezcla.append(labelCantidad, labelVolumen);
  card.appendChild(filaMezcla);

  const { label: labelVelocidad, input: velocidad } = campo({ etiqueta: 'Velocidad real (opcional)', unidad: 'mL/h', placeholder: 'Para calcular la dosis administrada' });
  card.appendChild(labelVelocidad);

  const salida = el('div', 'panel-resultado panel-resultado-vacio', 'Completa peso, dosis y mezcla.');
  const inversa = el('p', 'panel-nota', '');
  const detalle = el('p', 'panel-nota', '');
  const acciones = el('div', 'panel-acciones');
  const limpiar = boton('Limpiar', 'panel-boton-secundario');
  acciones.appendChild(limpiar);
  card.append(salida, inversa, detalle, acciones);

  const actual = () => perfusiones[Number(select.value)] || perfusiones[0];
  const cargarMezcla = () => {
    const p = actual();
    dosis.value = String(p.dosis);
    cantidad.value = String(p.mezcla.cantidad);
    volumen.value = String(p.mezcla.volumen);
    labelCantidad.querySelector('.panel-etiqueta').textContent = `Cantidad en la mezcla (${p.mezcla.unidad})`;
    detalle.textContent = p.nota || '';
  };

  const calcular = () => {
    const p = actual();
    const regla = UNIDADES_INFUSION[p.unidad];
    const pNum = num(peso.value);
    const d = num(dosis.value);
    const c = num(cantidad.value);
    const v = num(volumen.value);
    const usaPeso = Boolean(regla?.porKg);
    if ((usaPeso && (pNum === null || pNum <= 0)) || d === null || d < 0 || c === null || c <= 0 || v === null || v <= 0) {
      salida.className = 'panel-resultado panel-resultado-vacio';
      salida.textContent = 'Completa peso, dosis, cantidad y volumen.';
      inversa.textContent = '';
      return;
    }
    const conc = concentracionMezcla({ cantidad: c, unidad: p.mezcla.unidad, volumen: v });
    const vel = velocidadInfusion({ peso: pNum, dosis: d, unidadDosis: p.unidad, cantidad: c, unidadCantidad: p.mezcla.unidad, volumen: v });
    if (!conc || !vel) {
      salida.className = 'panel-resultado panel-resultado-vacio';
      salida.textContent = 'Las unidades de la mezcla no son compatibles con la dosis.';
      inversa.textContent = '';
      return;
    }
    salida.className = 'panel-resultado';
    salida.replaceChildren();
    salida.appendChild(el('strong', null, `${fmt(vel.valor)} mL/h`));
    salida.appendChild(el('span', 'panel-resultado-texto', `Concentración: ${fmt(conc.valor)} ${conc.unidad}. Dosis: ${fmt(d)} ${p.unidad}.`));
    if (d > p.dosisMax) salida.appendChild(el('span', 'panel-tope', `Por encima del rango habitual (${fmt(p.dosisMax)} ${p.unidad})`));
    const velNum = num(velocidad.value);
    if (velNum !== null && velNum >= 0) {
      const vuelta = dosisDesdeVelocidad({ peso: pNum, velocidad: velNum, unidadDosis: p.unidad, cantidad: c, unidadCantidad: p.mezcla.unidad, volumen: v });
      inversa.textContent = vuelta ? `A ${fmt(velNum)} mL/h la dosis es ${fmt(vuelta.valor)} ${p.unidad}.` : '';
    } else {
      inversa.textContent = '';
    }
  };

  select.addEventListener('change', () => { cargarMezcla(); calcular(); });
  [peso, dosis, cantidad, volumen, velocidad].forEach((i) => i.addEventListener('input', calcular));
  limpiar.addEventListener('click', () => {
    peso.value = '';
    velocidad.value = '';
    cargarMezcla();
    calcular();
  });
  cargarMezcla();
  calcular();
  return card;
}

function montarCalculadoraConcentracion() {
  const card = el('section', 'panel-calc');
  card.appendChild(el('h4', null, 'Concentración personalizada'));
  const fila = el('div', 'panel-campos-dobles');
  const { label: labelCantidad, input: cantidad } = campo({ etiqueta: 'Cantidad', placeholder: 'Ej. 4' });
  const { label: labelUnidad, select: unidad } = selectCampo({
    etiqueta: 'Unidad',
    opciones: [
      { id: 'mg', nombre: 'mg' }, { id: 'mcg', nombre: 'mcg' },
      { id: 'g', nombre: 'g' }, { id: 'U', nombre: 'U' }, { id: 'mEq', nombre: 'mEq' },
    ],
    valor: 'mg',
  });
  fila.append(labelCantidad, labelUnidad);
  card.appendChild(fila);
  const fila2 = el('div', 'panel-campos-dobles');
  const { label: labelVolumen, input: volumen } = campo({ etiqueta: 'Volumen', placeholder: 'Ej. 250' });
  const { label: labelUnidadVolumen, select: unidadVolumen } = selectCampo({
    etiqueta: 'Unidad de volumen',
    opciones: [{ id: 'mL', nombre: 'mL' }, { id: 'L', nombre: 'L' }],
    valor: 'mL',
  });
  fila2.append(labelVolumen, labelUnidadVolumen);
  card.appendChild(fila2);
  const salida = el('div', 'panel-resultado panel-resultado-vacio', 'Introduce cantidad y volumen.');
  const acciones = el('div', 'panel-acciones');
  const limpiar = boton('Limpiar', 'panel-boton-secundario');
  acciones.appendChild(limpiar);
  card.append(salida, acciones);

  const calcular = () => {
    const r = concentracionPersonalizada({
      cantidad: cantidad.value,
      unidad: unidad.value,
      volumen: volumen.value,
      unidadVolumen: unidadVolumen.value,
    });
    if (!r) {
      salida.className = 'panel-resultado panel-resultado-vacio';
      salida.textContent = 'Introduce cantidad y volumen válidos.';
      return;
    }
    salida.className = 'panel-resultado';
    salida.replaceChildren();
    salida.appendChild(el('strong', null, `${fmt(r.valor)} ${r.unidad}`));
    if (r.mgMl !== null && unidad.value !== 'mg') {
      salida.appendChild(el('span', 'panel-resultado-texto', `Equivale a ${fmt(r.mgMl)} mg/mL.`));
    } else {
      salida.appendChild(el('span', 'panel-resultado-texto', 'Concentración final de la mezcla.'));
    }
  };
  [cantidad, volumen].forEach((i) => i.addEventListener('input', calcular));
  [unidad, unidadVolumen].forEach((s) => s.addEventListener('change', calcular));
  limpiar.addEventListener('click', () => {
    cantidad.value = '';
    volumen.value = '';
    calcular();
  });
  calcular();
  return card;
}

function renderFarmacoDetalle(contenedor, drug, abrirCalculadora, onVolver) {
  contenedor.replaceChildren();
  const volver = boton('← Volver a fármacos', 'panel-volver', onVolver);
  contenedor.appendChild(volver);

  const cab = el('header', 'panel-detalle-cabecera');
  cab.appendChild(el('h3', 'panel-titulo', drug.nombre));
  cab.appendChild(el('span', 'panel-chip', categoriaNombre(drug.categoria)));
  cab.appendChild(el('p', 'panel-resumen', (drug.indicaciones || []).join(' · ')));
  contenedor.appendChild(cab);

  if (drug.presentaciones?.length) {
    const caja = el('section', 'panel-bloque');
    caja.appendChild(el('h4', null, 'Presentaciones'));
    const ul = el('ul', 'panel-lista-simple');
    drug.presentaciones.forEach((p) => ul.appendChild(el('li', null, p)));
    caja.appendChild(ul);
    if (drug.concentracion) {
      caja.appendChild(el('p', 'panel-nota', `Concentración de referencia: ${drug.concentracion.texto || `${drug.concentracion.cantidad} ${drug.concentracion.unidad}/${drug.concentracion.volumen} mL`}.`));
    }
    contenedor.appendChild(caja);
  }

  if (drug.preparacion) {
    const prep = drug.preparacion;
    const filas = [
      ['Reconstitución', prep.reconstituir],
      ['Diluyentes compatibles', prep.diluyentes],
      ['Dilución / concentración', prep.dilucion],
      ['Administración', prep.administracion],
      ['Estabilidad', prep.estable],
      ['Incompatibilidades', prep.incompatible],
    ].filter(([, valor]) => valor);
    if (filas.length) {
      const caja = el('section', 'panel-bloque panel-prep');
      caja.appendChild(el('h4', null, 'Preparación y administración'));
      const lista = el('dl', 'panel-prep-lista');
      filas.forEach(([termino, valor]) => {
        const fila = el('div', 'panel-prep-fila');
        fila.appendChild(el('dt', 'panel-prep-termino', termino));
        fila.appendChild(el('dd', 'panel-prep-valor', valor));
        lista.appendChild(fila);
      });
      caja.appendChild(lista);
      contenedor.appendChild(caja);
    }
  }

  if (drug.bolos?.length) {
    const caja = el('section', 'panel-bloque');
    caja.appendChild(el('h4', null, 'Dosis en bolo'));
    drug.bolos.forEach((b) => {
      const ficha = el('div', 'panel-dosis');
      ficha.appendChild(el('p', 'panel-dosis-indicacion', b.indicacion));
      const linea = el('p', 'panel-dosis-valor', etiquetaDosisBolo(b));
      if (b.maximo !== undefined && b.maximo !== null) linea.appendChild(el('span', 'panel-dosis-max', ` · máx. ${fmt(b.maximo)} ${unidadBolo(b.unidad).base}`));
      ficha.appendChild(linea);
      if (b.via) ficha.appendChild(el('p', 'panel-dosis-via', `Vía: ${b.via}`));
      if (b.nota) ficha.appendChild(el('p', 'panel-nota', b.nota));
      caja.appendChild(ficha);
    });
    contenedor.appendChild(caja);
  }

  if (drug.perfusiones?.length) {
    const caja = el('section', 'panel-bloque');
    caja.appendChild(el('h4', null, 'Perfusión continua'));
    drug.perfusiones.forEach((p) => {
      const ficha = el('div', 'panel-dosis');
      ficha.appendChild(el('p', 'panel-dosis-indicacion', p.nombre));
      ficha.appendChild(el('p', 'panel-dosis-valor', `${fmt(p.dosis)}–${fmt(p.dosisMax)} ${p.unidad}`));
      ficha.appendChild(el('p', 'panel-dosis-via', `Mezcla: ${p.mezcla.cantidad} ${p.mezcla.unidad} en ${p.mezcla.volumen} mL`));
      if (p.nota) ficha.appendChild(el('p', 'panel-nota', p.nota));
      caja.appendChild(ficha);
    });
    contenedor.appendChild(caja);
  }

  const calcBolo = montarCalculadoraBolo(drug, drug.bolos);
  if (calcBolo) contenedor.appendChild(calcBolo);
  const calcInfusion = montarCalculadoraInfusion(drug, drug.perfusiones);
  if (calcInfusion) contenedor.appendChild(calcInfusion);
  contenedor.appendChild(montarCalculadoraConcentracion());

  if (drug.advertencias?.length) {
    const caja = el('section', 'panel-bloque panel-aviso');
    caja.appendChild(el('h4', null, 'Advertencias'));
    const ul = el('ul', 'panel-lista-simple');
    drug.advertencias.forEach((a) => ul.appendChild(el('li', null, a)));
    caja.appendChild(ul);
    contenedor.appendChild(caja);
  }

  contenedor.appendChild(listaReferencias(drug.refs));
}

// ---------------------------------------------------------------- checklists

function renderChecklistDetalle(contenedor, checklist, abrirCalculadora, onVolver) {
  contenedor.replaceChildren();
  contenedor.appendChild(boton('← Volver a checklists', 'panel-volver', onVolver));

  const cab = el('header', 'panel-detalle-cabecera');
  cab.appendChild(el('h3', 'panel-titulo', checklist.titulo));
  cab.appendChild(el('span', 'panel-chip', checklist.categoria));
  cab.appendChild(el('p', 'panel-resumen', checklist.resumen));
  cab.appendChild(el('p', 'panel-fecha', `${checklist.fuente} · ${checklist.fecha}`));
  contenedor.appendChild(cab);

  const progreso = el('div', 'panel-progreso');
  const barra = el('div', 'panel-progreso-barra');
  const relleno = el('div', 'panel-progreso-relleno');
  barra.appendChild(relleno);
  const textoProgreso = el('p', 'panel-progreso-texto', `0 de ${checklist.items.length} verificados`);
  progreso.append(textoProgreso, barra);
  contenedor.appendChild(progreso);

  const marcados = new Set();
  const lista = el('div', 'panel-checklist');
  checklist.items.forEach((item, i) => {
    const label = el('label', 'panel-check');
    const input = el('input');
    input.type = 'checkbox';
    input.dataset.indice = String(i);
    const texto = el('span', 'panel-check-texto');
    texto.appendChild(el('span', 'panel-check-titulo', item.texto));
    if (item.nota) texto.appendChild(el('span', 'panel-check-nota', item.nota));
    label.append(input, texto);
    input.addEventListener('change', () => {
      if (input.checked) marcados.add(i);
      else marcados.delete(i);
      const total = checklist.items.length;
      const n = marcados.size;
      textoProgreso.textContent = `${n} de ${total} verificados`;
      relleno.style.width = `${total ? (n / total) * 100 : 0}%`;
    });
    lista.appendChild(label);
  });
  contenedor.appendChild(lista);

  const acciones = el('div', 'panel-acciones');
  const limpiar = boton('Limpiar', 'panel-boton-secundario', () => {
    marcados.clear();
    lista.querySelectorAll('input[type="checkbox"]').forEach((i) => { i.checked = false; });
    textoProgreso.textContent = `0 de ${checklist.items.length} verificados`;
    relleno.style.width = '0%';
  });
  acciones.appendChild(limpiar);
  contenedor.appendChild(acciones);

  const enlaces = bloqueEnlaces(checklist.enlaces, abrirCalculadora);
  if (enlaces) contenedor.appendChild(enlaces);
  contenedor.appendChild(listaReferencias(checklist.refs));
}

// --------------------------------------------------------------- flujogramas

function renderFlujogramaDetalle(contenedor, flujo, abrirCalculadora, onVolver) {
  contenedor.replaceChildren();
  contenedor.appendChild(boton('← Volver a flujogramas', 'panel-volver', onVolver));

  const cab = el('header', 'panel-detalle-cabecera');
  cab.appendChild(el('h3', 'panel-titulo', flujo.titulo));
  cab.appendChild(el('span', 'panel-chip', flujo.categoria));
  cab.appendChild(el('p', 'panel-resumen', flujo.resumen));
  cab.appendChild(el('p', 'panel-fecha', `${flujo.fuente} · ${flujo.fecha}`));
  contenedor.appendChild(cab);

  const enlaces = bloqueEnlaces(flujo.enlaces, abrirCalculadora);
  if (enlaces) contenedor.appendChild(enlaces);

  const inicio = flujo.nodos.find((n) => n.tipo === 'inicio') || flujo.nodos[0];
  const historial = [inicio.id];
  let modo = 'paso';
  let actual = inicio.id;

  const controles = el('div', 'panel-flujo-controles');
  const bPaso = boton('Paso a paso', 'panel-tab-mini activo', () => cambiarModo('paso'));
  const bMapa = boton('Mapa completo', 'panel-tab-mini', () => cambiarModo('mapa'));
  controles.append(bPaso, bMapa);
  contenedor.appendChild(controles);

  const zona = el('div', 'panel-flujo-zona');
  contenedor.appendChild(zona);

  const reiniciar = () => {
    historial.length = 0;
    historial.push(inicio.id);
    actual = inicio.id;
    modo = 'paso';
    bPaso.classList.add('activo');
    bMapa.classList.remove('activo');
    pintar();
  };

  function cambiarModo(nuevo) {
    modo = nuevo;
    bPaso.classList.toggle('activo', modo === 'paso');
    bMapa.classList.toggle('activo', modo === 'mapa');
    pintar();
  }

  function pintarMapa() {
    zona.replaceChildren();
    flujo.nodos.forEach((n, i) => {
      const bloque = el('div', `panel-mapa-nodo tipo-${n.tipo}`);
      bloque.appendChild(el('span', 'panel-mapa-numero', String(i + 1)));
      const cuerpo = el('div', 'panel-mapa-cuerpo');
      cuerpo.appendChild(el('p', 'panel-mapa-titulo', n.titulo));
      if (n.detalle) cuerpo.appendChild(el('p', 'panel-nota', n.detalle));
      if (n.tipo === 'decision') {
        const ul = el('ul', 'panel-mapa-opciones');
        (n.opciones || []).forEach((o) => {
          const destino = nodoPorId(flujo, o.siguiente);
          ul.appendChild(el('li', null, `${o.texto} → ${destino?.titulo || o.siguiente}`));
        });
        cuerpo.appendChild(ul);
      }
      const ir = boton('Ir a este paso', 'panel-enlace-mini', () => {
        actual = n.id;
        historial.length = 0;
        historial.push(n.id);
        modo = 'paso';
        bPaso.classList.add('activo');
        bMapa.classList.remove('activo');
        pintar();
      });
      cuerpo.appendChild(ir);
      bloque.appendChild(cuerpo);
      zona.appendChild(bloque);
      if (i < flujo.nodos.length - 1) zona.appendChild(el('div', 'panel-mapa-flecha', '↓'));
    });
  }

  function pintarPaso() {
    zona.replaceChildren();
    const nodo = nodoPorId(flujo, actual);
    if (!nodo) {
      zona.appendChild(el('p', 'panel-nota', 'No se encontró el paso.'));
      return;
    }
    const caja = el('div', `panel-paso tipo-${nodo.tipo}`);
    caja.appendChild(el('span', 'panel-paso-badge', nodo.tipo === 'inicio' ? 'Inicio' : nodo.tipo === 'fin' ? 'Fin' : nodo.tipo === 'decision' ? 'Decisión' : 'Paso'));
    caja.appendChild(el('h4', 'panel-paso-titulo', nodo.titulo));
    if (nodo.detalle) caja.appendChild(el('p', 'panel-paso-detalle', nodo.detalle));
    if (nodo.tipo === 'decision') {
      const opciones = el('div', 'panel-paso-opciones');
      (nodo.opciones || []).forEach((o) => {
        opciones.appendChild(boton(o.texto, 'panel-boton-primario', () => {
          actual = o.siguiente;
          historial.push(o.siguiente);
          pintarPaso();
        }));
      });
      caja.appendChild(opciones);
    } else if (nodo.tipo === 'fin') {
      const fin = el('div', 'panel-paso-opciones');
      fin.appendChild(boton('Volver a empezar', 'panel-boton-primario', reiniciar));
      caja.appendChild(fin);
    } else {
      const acciones = el('div', 'panel-paso-opciones');
      if (nodo.siguiente) {
        acciones.appendChild(boton('Siguiente', 'panel-boton-primario', () => {
          actual = nodo.siguiente;
          historial.push(nodo.siguiente);
          pintarPaso();
        }));
      }
      caja.appendChild(acciones);
    }
    zona.appendChild(caja);

    const pie = el('div', 'panel-flujo-pie');
    pie.appendChild(el('span', 'panel-paso-cuenta', `Paso ${historial.length}`));
    if (historial.length > 1) {
      pie.appendChild(boton('← Anterior', 'panel-boton-secundario', () => {
        historial.pop();
        actual = historial[historial.length - 1];
        pintarPaso();
      }));
    }
    pie.appendChild(boton('Reiniciar', 'panel-boton-secundario', reiniciar));
    zona.appendChild(pie);
  }

  function pintar() {
    if (modo === 'mapa') pintarMapa();
    else pintarPaso();
  }

  pintar();
  contenedor.appendChild(listaReferencias(flujo.refs));
}

// ---------------------------------------------------------------- navegación

export function montarPanelDer(contenedor, { abrirCalculadora = () => {} } = {}) {
  const estado = {
    pestana: 'farmacos',
    farmacos: { vista: 'lista', id: null, busqueda: '', categoria: '' },
    checklists: { vista: 'lista', id: null, busqueda: '' },
    flujogramas: { vista: 'lista', id: null, busqueda: '' },
  };

  const raiz = el('div', 'panel-der-raiz');
  const tabs = el('div', 'panel-tabs');
  tabs.setAttribute('role', 'tablist');
  const cuerpo = el('div', 'panel-cuerpo');
  raiz.append(tabs, cuerpo);
  contenedor.replaceChildren(raiz);

  const datosTab = [
    { id: 'farmacos', nombre: 'Fármacos', cuenta: FARMACOS.length, icono: '💊' },
    { id: 'checklists', nombre: 'Checklists', cuenta: CHECKLISTS.length, icono: '✅' },
    { id: 'flujogramas', nombre: 'Flujogramas', cuenta: FLUJOGRAMAS.length, icono: '🧭' },
  ];

  const renderTabs = () => {
    tabs.replaceChildren();
    datosTab.forEach((t) => {
      const b = boton('', 'panel-tab', () => {
        estado.pestana = t.id;
        renderTabs();
        renderTab();
      }, {
        role: 'tab',
        'aria-selected': String(estado.pestana === t.id),
        'aria-label': `${t.nombre}: ${t.cuenta}`,
      });
      b.dataset.tab = t.id;
      b.classList.toggle('activo', estado.pestana === t.id);
      const ico = el('span', 'panel-tab-ico', t.icono);
      ico.setAttribute('aria-hidden', 'true');
      b.append(ico, el('span', 'panel-tab-texto', t.nombre), el('span', 'panel-tab-cuenta', String(t.cuenta)));
      tabs.appendChild(b);
    });
  };

  const renderTab = () => {
    cuerpo.replaceChildren();
    cuerpo.scrollTop = 0;
    if (estado.pestana === 'farmacos') renderFarmacos();
    else if (estado.pestana === 'checklists') renderChecklists();
    else renderFlujogramas();
  };

  const buscador = ({ placeholder, valor, onInput }) => {
    const caja = el('div', 'panel-buscador');
    const input = el('input');
    input.type = 'search';
    input.className = 'panel-buscador-input';
    input.placeholder = placeholder;
    input.value = valor || '';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.enterKeyHint = 'search';
    input.setAttribute('aria-label', placeholder);
    input.addEventListener('input', () => onInput(input.value));
    caja.appendChild(input);
    return { caja, input };
  };

  const renderFarmacos = () => {
    const e = estado.farmacos;
    if (e.vista === 'detalle') {
      const drug = FARMACOS.find((f) => f.id === e.id);
      if (drug) {
        cuerpo.scrollTop = 0;
        renderFarmacoDetalle(cuerpo, drug, abrirCalculadora, () => {
          e.vista = 'lista';
          e.id = null;
          renderTab();
        });
        return;
      }
      e.vista = 'lista';
    }
    const barra = el('div', 'panel-barra');
    const { caja } = buscador({
      placeholder: 'Buscar fármaco, indicación o alias',
      valor: e.busqueda,
      onInput: (v) => { e.busqueda = v; pintarLista(); },
    });
    barra.appendChild(caja);
    const { label: labelCat, select } = selectCampo({
      etiqueta: 'Categoría',
      opciones: [{ id: '', nombre: 'Todas las categorías' }, ...CATEGORIAS_FARMACOS],
      valor: e.categoria,
    });
    select.classList.add('panel-select');
    select.addEventListener('change', () => { e.categoria = select.value; pintarLista(); });
    barra.appendChild(labelCat);
    cuerpo.appendChild(barra);
    const cuenta = el('p', 'panel-cuenta', '');
    cuerpo.appendChild(cuenta);
    const lista = el('div', 'panel-lista');
    cuerpo.appendChild(lista);

    const pintarLista = () => {
      const filtrados = buscarFarmacos(e.busqueda).filter((f) => !e.categoria || f.categoria === e.categoria);
      cuenta.textContent = filtrados.length === 1 ? '1 fármaco' : `${filtrados.length} fármacos`;
      lista.replaceChildren();
      if (!filtrados.length) {
        lista.appendChild(el('p', 'panel-vacio', 'Sin resultados. Prueba con otro nombre o categoría.'));
        return;
      }
      let letraActual = '';
      filtrados.forEach((f) => {
        const letra = letraInicial(f.nombre);
        if (letra !== letraActual) {
          letraActual = letra;
          const sep = el('h5', 'panel-letra', letra);
          sep.dataset.letra = letra;
          sep.setAttribute('aria-hidden', 'true');
          lista.appendChild(sep);
        }
        const b = boton('', 'panel-item', () => {
          e.vista = 'detalle';
          e.id = f.id;
          renderFarmacos();
        });
        b.dataset.farmaco = f.id;
        b.appendChild(el('span', 'panel-item-titulo', f.nombre));
        b.appendChild(el('span', 'panel-item-meta', categoriaNombre(f.categoria)));
        if (f.indicaciones?.length) b.appendChild(el('span', 'panel-item-detalle', f.indicaciones.slice(0, 3).join(' · ')));
        lista.appendChild(b);
      });
    };
    pintarLista();
  };

  const renderChecklists = () => {
    const e = estado.checklists;
    if (e.vista === 'detalle') {
      const c = obtenerChecklist(e.id);
      if (c) {
        cuerpo.scrollTop = 0;
        renderChecklistDetalle(cuerpo, c, abrirCalculadora, () => {
          e.vista = 'lista';
          e.id = null;
          renderTab();
        });
        return;
      }
      e.vista = 'lista';
    }
    const { caja } = buscador({
      placeholder: 'Buscar checklist o tema',
      valor: e.busqueda,
      onInput: (v) => { e.busqueda = v; pintarLista(); },
    });
    cuerpo.appendChild(caja);
    const cuenta = el('p', 'panel-cuenta', '');
    cuerpo.appendChild(cuenta);
    const lista = el('div', 'panel-lista');
    cuerpo.appendChild(lista);
    const pintarLista = () => {
      const filtrados = buscarChecklists(e.busqueda);
      cuenta.textContent = filtrados.length === 1 ? '1 checklist' : `${filtrados.length} checklists`;
      lista.replaceChildren();
      if (!filtrados.length) {
        lista.appendChild(el('p', 'panel-vacio', 'Sin resultados.'));
        return;
      }
      filtrados.forEach((c) => {
        const b = boton('', 'panel-item', () => {
          e.vista = 'detalle';
          e.id = c.id;
          renderChecklists();
        });
        b.dataset.checklist = c.id;
        b.appendChild(el('span', 'panel-item-titulo', c.titulo));
        b.appendChild(el('span', 'panel-item-meta', `${c.categoria} · ${c.items.length} puntos`));
        b.appendChild(el('span', 'panel-item-detalle', c.resumen));
        lista.appendChild(b);
      });
    };
    pintarLista();
  };

  const renderFlujogramas = () => {
    const e = estado.flujogramas;
    if (e.vista === 'detalle') {
      const f = obtenerFlujograma(e.id);
      if (f) {
        cuerpo.scrollTop = 0;
        renderFlujogramaDetalle(cuerpo, f, abrirCalculadora, () => {
          e.vista = 'lista';
          e.id = null;
          renderTab();
        });
        return;
      }
      e.vista = 'lista';
    }
    const { caja } = buscador({
      placeholder: 'Buscar flujograma o tema',
      valor: e.busqueda,
      onInput: (v) => { e.busqueda = v; pintarLista(); },
    });
    cuerpo.appendChild(caja);
    const cuenta = el('p', 'panel-cuenta', '');
    cuerpo.appendChild(cuenta);
    const lista = el('div', 'panel-lista');
    cuerpo.appendChild(lista);
    const pintarLista = () => {
      const filtrados = buscarFlujogramas(e.busqueda);
      cuenta.textContent = filtrados.length === 1 ? '1 flujograma' : `${filtrados.length} flujogramas`;
      lista.replaceChildren();
      if (!filtrados.length) {
        lista.appendChild(el('p', 'panel-vacio', 'Sin resultados.'));
        return;
      }
      filtrados.forEach((f) => {
        const b = boton('', 'panel-item', () => {
          e.vista = 'detalle';
          e.id = f.id;
          renderFlujogramas();
        });
        b.dataset.flujograma = f.id;
        b.appendChild(el('span', 'panel-item-titulo', f.titulo));
        b.appendChild(el('span', 'panel-item-meta', `${f.categoria} · ${f.nodos.length} pasos`));
        b.appendChild(el('span', 'panel-item-detalle', f.resumen));
        lista.appendChild(b);
      });
    };
    pintarLista();
  };

  renderTabs();
  renderTab();

  return {
    activarTab(tab) {
      if (!datosTab.some((t) => t.id === tab)) return;
      estado.pestana = tab;
      renderTabs();
      renderTab();
    },
    abrirFarmaco(id) {
      if (!FARMACOS.some((f) => f.id === id)) return;
      estado.pestana = 'farmacos';
      estado.farmacos.vista = 'detalle';
      estado.farmacos.id = id;
      renderTabs();
      renderTab();
    },
    // Si hay una ficha abierta, "atrás" vuelve a la lista antes de cerrar el panel.
    irAtras() {
      const e = estado[estado.pestana];
      if (!e || e.vista !== 'detalle') return false;
      e.vista = 'lista';
      e.id = null;
      renderTab();
      return true;
    },
    estado,
  };
}
