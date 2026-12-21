// Prueba de humo del renderizado. Necesita jsdom:
//   npm install --no-save jsdom   (o NODE_PATH apuntando a un node_modules que lo tenga)
// Si jsdom no está disponible, la prueba se omite sin fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

let JSDOM = null;
try {
  ({ JSDOM } = await import('jsdom'));
} catch {
  JSDOM = null;
}

test('la app renderiza una calculadora a la vez desde el menú lateral', { skip: JSDOM ? false : 'jsdom no instalado' }, async () => {
  const html = readFileSync(join(raiz, 'index.html'), 'utf8').replace(/<script[^>]*><\/script>/, '');
  const dom = new JSDOM(html, { url: 'https://example.test/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
  globalThis.location = dom.window.location;
  globalThis.history = dom.window.history;
  Object.defineProperty(globalThis, 'localStorage', { value: dom.window.localStorage, configurable: true });
  dom.window.scrollTo = () => {};

  const errores = [];
  const antes = process.listeners('unhandledRejection');
  process.on('unhandledRejection', (e) => errores.push(String(e)));

  try {
    localStorage.clear();
    await import(join(raiz, 'app.js'));
    document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));

    const items = [...document.querySelectorAll('.menu-item')];
    assert.equal(items.length, 94, 'el menú debe listar las 94 calculadoras');
    assert.equal(document.querySelectorAll('.menu-seccion').length, 12, '11 grupos + Fuentes');
    assert.match(document.querySelector('.menu-seccion[data-grupo="nutricion"]').textContent, /Nutrición/);
    assert.match(document.querySelector('.menu-seccion[data-grupo="diabetes"]').textContent, /Diabetes/);
    assert.ok(document.querySelector('.menu-inicio'), 'debe existir Inicio en el menú');
    assert.ok(document.querySelector('.menu-ajustes'), 'debe existir Ajustes en el menú');

    // Al arrancar se muestra el Inicio clínico, sin tarjetas de calculadora.
    assert.ok(document.querySelector('.inicio'), 'el Inicio debe ser la pantalla por defecto');
    assert.equal(document.querySelectorAll('.tarjeta').length, 0);
    assert.equal(document.querySelectorAll('.estado-vacio').length, 2, 'Favoritos y Recientes vacíos muestran su estado');
    assert.ok(document.querySelector('.accion-rapida.accion-principal[data-item="escaner"]'), 'Escanear debe ser la acción principal');
    assert.ok(document.querySelector('.guia-rapida[data-item="westley"]'), 'las guías rápidas deben incluir Crup');

    // El buscador filtra por nombre/tema y abre la calculadora elegida.
    const buscador = document.getElementById('buscador');
    assert.ok(buscador, 'el Inicio debe incluir buscador');
    buscador.value = 'pram';
    buscador.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.equal(document.querySelector('.buscador-limpiar').hidden, false, 'debe verse el botón para borrar la búsqueda');
    assert.match(document.querySelector('.buscador-conteo').textContent, /1 calculadora/);
    buscador.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    assert.ok(document.querySelector('.resultado-busqueda.activo[data-item="pram"]'), 'la flecha abajo debe resaltar el primer resultado');
    const resultado = document.querySelector('.resultado-busqueda[data-item="pram"]');
    assert.ok(resultado, 'el buscador debe encontrar PRAM con "asma"');
    resultado.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.tarjeta').length, 1);
    assert.match(document.querySelector('.tarjeta h3').textContent, /PRAM/);

    // Favoritos y recientes locales: estrella y regreso a Inicio.
    document.querySelector('.tarjeta .btn-favorito').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(localStorage.getItem('calcresp.favoritos'), JSON.stringify(['pram']));
    document.querySelector('.menu-inicio').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(document.querySelector('.chip-favorito[data-item="pram"]'), 'PRAM debe aparecer en Favoritos');
    assert.ok(document.querySelector('.reciente[data-item="pram"]'), 'PRAM debe aparecer en Recientes');
    assert.equal(document.querySelectorAll('.estado-vacio').length, 0, 'con actividad no se muestran estados vacíos');

    // Buscador sin resultados y botón de limpiar.
    const buscadorInicio = document.getElementById('buscador');
    buscadorInicio.value = 'zzzzsinresultados';
    buscadorInicio.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.ok(document.querySelector('.buscador-vacio'), 'debe informar cuando no hay resultados');
    document.querySelector('.buscador-limpiar').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(buscadorInicio.value, '');
    assert.ok(document.querySelector('.buscador-resultados').hidden, 'limpiar debe ocultar los resultados');

    // La tarjeta Catálogo abre el menú lateral.
    document.querySelector('.accion-rapida[data-item="menu"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(document.getElementById('drawer').classList.contains('abierto'), 'Catálogo debe abrir el menú');
    document.getElementById('overlay').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(!document.getElementById('drawer').classList.contains('abierto'));

    // El drawer empieza cerrado y se abre con el botón.
    const drawer = document.getElementById('drawer');
    assert.ok(!drawer.classList.contains('abierto'));
    document.getElementById('abrir').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(drawer.classList.contains('abierto'));
    assert.ok(document.body.classList.contains('sin-scroll'));
    document.getElementById('overlay').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(!drawer.classList.contains('abierto'));
    assert.ok(!document.body.classList.contains('sin-scroll'), 'el cierre del menú debe devolver el scroll');

    // Cada calculadora se muestra sola: recorre las 94 y comprueba que hay 1 tarjeta.
    for (const b of items) {
      b.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
      assert.equal(document.querySelectorAll('.tarjeta').length, 1, `debe haber 1 tarjeta para ${b.dataset.item}`);
    }

    // La entrada del escáner abre la vista de escaneo (sin tarjetas de calculadora).
    const bEscaner = document.querySelector('.menu-escaner');
    assert.ok(bEscaner, 'debe existir la entrada Escanear en el menú');
    bEscaner.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.tarjeta').length, 0);
    assert.ok(document.querySelector('.escaner'), 'debe montarse la vista de escaneo');
    assert.ok(document.querySelector('.escaner input[type="file"]'));
    assert.equal(document.querySelectorAll('.escaner .campos input').length, 0, 'sin imagen no hay campos todavía');

    // Configuración local de Gemini: guardar y borrar la clave sin exponerla.
    const configVision = document.querySelector('.config-vision');
    assert.ok(configVision && !configVision.hidden, 'debe verse la configuración de Gemini');
    const inputClave = configVision.querySelector('#clave-gemini');
    assert.ok(inputClave && inputClave.type === 'password');
    inputClave.value = 'clave-dom-de-prueba';
    configVision.querySelector('#guardar-clave-gemini').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(localStorage.getItem('calcresp-gemini-key'), 'clave-dom-de-prueba');
    assert.equal(inputClave.value, '');
    assert.match(configVision.querySelector('summary').textContent, /activada/);
    assert.match(configVision.textContent, /Clave guardada en este navegador/);
    configVision.querySelector('#borrar-clave-gemini').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(localStorage.getItem('calcresp-gemini-key'), null);
    assert.match(configVision.querySelector('summary').textContent, /opcional/);

    // Novedades y Ajustes montan sus vistas sin necesitar red en la prueba.
    document.querySelector('.menu-ajustes').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(document.querySelector('.ajustes'), 'debe montarse Ajustes');
    assert.match(document.querySelector('.ajustes').textContent, /v1\.29/);
    assert.match(document.querySelector('.ajustes').textContent, /calcresp-v34/);
    document.querySelector('.menu-inicio').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const verTodas = [...document.querySelectorAll('.enlace-boton')].find((b) => /Ver todas/.test(b.textContent));
    assert.ok(verTodas, 'Inicio debe enlazar a Novedades');
    verTodas.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(document.querySelector('.novedades-cabecera'), 'debe montarse la vista de Novedades');

    // Fuentes no pinta tarjetas.
    document.querySelector('.menu-grupo-fuentes .menu-seccion').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.tarjeta').length, 0);
    assert.equal(document.querySelectorAll('.lista-fuentes li').length, 123);

    // Cálculo real: IO con 15 / 60 / 70 => 12,9 moderado.
    document.querySelector('.menu-item[data-item="io"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const card = document.querySelector('.tarjeta');
    const inputs = card.querySelectorAll('input');
    inputs[0].value = '15';
    inputs[1].value = '60';
    inputs[2].value = '70';
    inputs[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(card.querySelector('.resultado').textContent, /12,9/);
    assert.match(card.querySelector('.resultado').className, /moderado/);
    const referencia = card.querySelector('details.valores-referencia');
    assert.ok(referencia, 'debe mostrar la tabla de valores de referencia');
    assert.equal(referencia.open, false, 'la tabla debe estar cerrada por defecto');
    assert.match(referencia.querySelector('summary').textContent, /Valores de referencia/);
    const filaActual = referencia.querySelector('tr.actual');
    assert.ok(filaActual, 'debe resaltar la fila del resultado actual');
    assert.match(filaActual.textContent, /8–15,9/);

    // Calcio corregido: 7 mg/dL con albúmina 4 => hipocalcemia; resalta la fila hipo, no la hiper.
    document.querySelector('.menu-item[data-item="calcio"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardCa = document.querySelector('.tarjeta');
    const inputsCa = cardCa.querySelectorAll('input');
    inputsCa[0].value = '7';
    inputsCa[1].value = '4';
    inputsCa[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    const filaCa = cardCa.querySelector('.valores-referencia tr.actual');
    assert.ok(filaCa, 'calcio debe resaltar una fila');
    assert.match(filaCa.textContent, /Hipocalcemia/);

    // Cálculo nuevo: VE con 300 ml y 24 rpm => 7,2 L/min.
    document.querySelector('.menu-item[data-item="ve"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardVe = document.querySelector('.tarjeta');
    const inputsVe = cardVe.querySelectorAll('input');
    inputsVe[0].value = '300';
    inputsVe[1].value = '24';
    inputsVe[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(cardVe.querySelector('.resultado').textContent, /7,2/);

    // Cálculo nuevo: QTc con 380 ms y 60 lpm => 380 ms normal.
    document.querySelector('.menu-item[data-item="qtc"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardQtc = document.querySelector('.tarjeta');
    const inputsQtc = cardQtc.querySelectorAll('input');
    inputsQtc[0].value = '380';
    inputsQtc[1].value = '60';
    inputsQtc[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(cardQtc.querySelector('.resultado').textContent, /380/);
    assert.match(cardQtc.querySelector('.resultado').textContent, /Fridericia/);

    // Cálculo nuevo: 4-2-1 con 25 kg => 65 mL/h.
    document.querySelector('.menu-item[data-item="mantenimiento"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardMant = document.querySelector('.tarjeta');
    const inputMant = cardMant.querySelector('input');
    inputMant.value = '25';
    inputMant.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(cardMant.querySelector('.resultado').textContent, /65/);

    // Cálculo nuevo: PAM con 120/60 => 80 mmHg.
    document.querySelector('.menu-item[data-item="pam"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardPam = document.querySelector('.tarjeta');
    const inputsPam = cardPam.querySelectorAll('input');
    inputsPam[0].value = '120';
    inputsPam[1].value = '60';
    inputsPam[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(cardPam.querySelector('.resultado').textContent, /80/);

    // Cálculo nuevo: Parkland pediátrico 20 kg, 30 %, 5 años => 1800 mL.
    document.querySelector('.menu-item[data-item="parkland"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardParkland = document.querySelector('.tarjeta');
    const inputsParkland = cardParkland.querySelectorAll('input');
    inputsParkland[0].value = '20';
    inputsParkland[1].value = '30';
    inputsParkland[2].value = '5';
    inputsParkland[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(cardParkland.querySelector('.resultado').textContent, /1800/);

    // Equipamiento interactivo por peso y grupo de color.
    document.querySelector('.menu-item[data-item="equipo-reanimacion"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardEquipo = document.querySelector('.tarjeta');
    assert.equal(cardEquipo.querySelectorAll('.equipo-color').length, 9);
    const inputPesoEquipo = cardEquipo.querySelector('.campos input');
    inputPesoEquipo.value = '10';
    inputPesoEquipo.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(cardEquipo.querySelector('.resultado').textContent, /Morado/);
    assert.match(cardEquipo.querySelector('.tabla-equipo').textContent, /8–10/);
    cardEquipo.querySelector('.equipo-color[data-grupo="verde"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.match(cardEquipo.querySelector('.tabla-equipo').textContent, /32–38/);
    assert.equal(cardEquipo.querySelector('details.equipo-comun').open, false, 'las notas comunes deben estar cerradas');
    assert.ok(cardEquipo.querySelectorAll('details.equipo-extra').length >= 8, 'debe incluir las tablas adicionales');
    cardEquipo.querySelector('button.limpiar').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(inputPesoEquipo.value, '');
    assert.match(cardEquipo.querySelector('.resultado').textContent, /Gris/);

    // Lund-Browder interactivo: adulto con cabeza 100 % => 7 %.
    document.querySelector('.menu-item[data-item="lund-browder"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardLund = document.querySelector('.tarjeta');
    assert.equal(cardLund.querySelectorAll('.lund-region input').length, 19);
    const selectEdadLund = cardLund.querySelector('select');
    selectEdadLund.value = 'adulto';
    selectEdadLund.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    const inputCabeza = cardLund.querySelector('.lund-region input[data-region="cabeza"]');
    inputCabeza.value = '100';
    inputCabeza.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(cardLund.querySelector('.resultado').textContent, /7/);
    cardLund.querySelector('button.limpiar').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(inputCabeza.value, '');

    // Mezcla de nutrición parenteral: ejemplo de 10 kg, 1100 mL, 400 kcal y 15 g de aminoácidos.
    document.querySelector('.menu-item[data-item="mezcla-np"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardMezcla = document.querySelector('.tarjeta');
    assert.ok(cardMezcla.querySelector('details.valores-referencia'), 'mezcla NP debe mostrar valores de referencia');
    const valorMezcla = (k, v) => {
      const campo = cardMezcla.querySelector(`.campos [data-k="${k}"]`);
      campo.value = v;
      campo.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    };
    valorMezcla('peso', '10');
    valorMezcla('liquidos', '1100');
    valorMezcla('calorias', '400');
    valorMezcla('proteinas', '15');
    valorMezcla('concAmino', '10');
    valorMezcla('lipidos', '5');
    assert.match(cardMezcla.querySelector('.resultado').textContent, /100/);
    assert.match(cardMezcla.querySelector('.resultado').textContent, /504\.5/);
    assert.match(cardMezcla.querySelector('.resultado').textContent, /6\.94 mg\/kg\/min/);
    assert.ok(cardMezcla.querySelector('.resultado.estructurado'), 'la mezcla debe usar la tarjeta estructurada');
    assert.equal(cardMezcla.querySelectorAll('.resultado-fila').length, 8);
    assert.ok(cardMezcla.querySelector('details.resultado-desglose'), 'el desglose debe estar disponible');
    assert.equal(cardMezcla.querySelector('details.resultado-desglose').open, false, 'el desglose se abre bajo demanda');
    assert.equal(cardMezcla.querySelector('.resultado .texto'), null, 'no debe apilar el texto largo');
    cardMezcla.querySelector('button.limpiar').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(cardMezcla.querySelector('.campos [data-k="peso"]').value, '');

    const rellenar = (card, valores) => {
      for (const [k, v] of Object.entries(valores)) {
        const campo = card.querySelector(`.campos [data-k="${k}"]`);
        campo.value = v;
        campo.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      }
    };

    // Proteínas: 10 kg × 2 g/kg/día = 20 g; solución 10 % = 200 mL; 12 h => 16,7 mL/h.
    document.querySelector('.menu-item[data-item="proteinas-np"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardProt = document.querySelector('.tarjeta');
    assert.ok(cardProt.querySelector('details.valores-referencia'));
    rellenar(cardProt, { peso: '10', dosis: '2' });
    assert.match(cardProt.querySelector('.resultado').textContent, /20 g\/día/);
    assert.match(cardProt.querySelector('.resultado').textContent, /8\.3 mL\/h/);
    assert.match(cardProt.querySelector('.resultado').textContent, /0\.083 g\/kg\/h/);
    assert.match(cardProt.querySelector('.resultado').textContent, /83\.3 mg\/kg\/h/);
    assert.match(cardProt.querySelector('.resultado').textContent, /1\.39 mg\/kg\/min/);
    rellenar(cardProt, { horas: '12' });
    assert.match(cardProt.querySelector('.resultado').textContent, /200 mL\/día/);
    assert.match(cardProt.querySelector('.resultado').textContent, /16\.7 mL\/h/);
    assert.match(cardProt.querySelector('.resultado').textContent, /0\.167 g\/kg\/h/);
    assert.match(cardProt.querySelector('.resultado').textContent, /166\.7 mg\/kg\/h/);
    assert.match(cardProt.querySelector('.resultado').textContent, /2\.78 mg\/kg\/min/);
    assert.ok(cardProt.querySelector('.resultado.estructurado'));
    assert.equal(cardProt.querySelectorAll('.resultado-fila').length, 6);
    assert.match(cardProt.querySelector('details.resultado-desglose').textContent, /horas = dosis diaria \/ dosis por hora/);
    rellenar(cardProt, { peso: '40', dosis: '3' });
    assert.match(cardProt.querySelector('.resultado').className, /alerta/);
    assert.match(cardProt.querySelector('.resultado-avisos').textContent, /110 g\/día/);

    // Lípidos: 10 kg × 3 g/kg/día = 30 g; emulsión 20 % = 150 mL; 6,3 mL/h.
    document.querySelector('.menu-item[data-item="lipidos-np"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardLip = document.querySelector('.tarjeta');
    assert.ok(cardLip.querySelector('details.valores-referencia'));
    assert.equal(cardLip.querySelector('.campos [data-k="concentracion"]').value, '20');
    rellenar(cardLip, { peso: '10', dosis: '3' });
    assert.match(cardLip.querySelector('.resultado').textContent, /30 g\/día/);
    assert.match(cardLip.querySelector('.resultado').textContent, /150 mL\/día/);
    assert.match(cardLip.querySelector('.resultado').textContent, /6\.3 mL\/h/);
    assert.match(cardLip.querySelector('.resultado').textContent, /0\.125 g\/kg\/h/);
    assert.match(cardLip.querySelector('.resultado').textContent, /125 mg\/kg\/h/);
    assert.match(cardLip.querySelector('.resultado').textContent, /2\.08 mg\/kg\/min/);
    assert.equal(cardLip.querySelectorAll('.resultado-fila').length, 6);

    // Carbohidratos: 10 kg × 8 g/kg/día = 80 g; dextrosa 10 % = 800 mL; GIR 5,56; 33,3 mL/h.
    document.querySelector('.menu-item[data-item="carbohidratos-np"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const cardCho = document.querySelector('.tarjeta');
    assert.ok(cardCho.querySelector('details.valores-referencia'));
    rellenar(cardCho, { peso: '10', dosis: '8' });
    assert.match(cardCho.querySelector('.resultado').textContent, /80 g\/día/);
    assert.match(cardCho.querySelector('.resultado').textContent, /800 mL\/día/);
    assert.match(cardCho.querySelector('.resultado').textContent, /5\.56 mg\/kg\/min/);
    assert.match(cardCho.querySelector('.resultado').textContent, /33\.3 mL\/h/);
    assert.match(cardCho.querySelector('.resultado').textContent, /0\.333 g\/kg\/h/);
    assert.match(cardCho.querySelector('.resultado').textContent, /333\.3 mg\/kg\/h/);
    assert.match(cardCho.querySelector('.resultado').textContent, /5\.56 mg\/kg\/min/);
    assert.equal(cardCho.querySelectorAll('.resultado-fila').length, 6);
    assert.match(cardCho.querySelector('details.resultado-desglose').textContent, /Dosis por hora/);
    rellenar(cardCho, { dosis: '15' });
    assert.match(cardCho.querySelector('.resultado').className, /alerta/);
    assert.match(cardCho.querySelector('.resultado-avisos').textContent, /GIR > 10 mg\/kg\/min/);

    // Panel derecho de consulta rápida: fármacos, checklists y flujogramas.
    const panelDer = document.getElementById('panelDer');
    assert.ok(!panelDer.classList.contains('abierto'));
    document.getElementById('abrirPanel').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(panelDer.classList.contains('abierto'), 'el botón debe abrir la consulta rápida');
    assert.equal(panelDer.getAttribute('aria-hidden'), 'false');
    assert.equal(document.querySelectorAll('.panel-tab').length, 3);
    assert.equal(document.querySelectorAll('.panel-tab-ico').length, 3);
    assert.equal(document.querySelectorAll('.panel-tab-texto').length, 3);
    assert.equal(document.querySelectorAll('.panel-tab-cuenta').length, 3);
    assert.deepEqual([...document.querySelectorAll('.panel-tab-texto')].map((x) => x.textContent), ['Fármacos', 'Checklists', 'Flujogramas']);
    assert.equal(document.querySelectorAll('.panel-item[data-farmaco]').length, 151);
    const letras = [...document.querySelectorAll('.panel-letra')].map((x) => x.textContent);
    assert.equal(letras.length, 19, 'debe haber un separador por cada letra presente');
    assert.deepEqual(letras, [...new Set(letras)].sort((a, b) => a.localeCompare(b, 'es')), 'separadores únicos y ordenados');
    assert.ok(letras.every((l) => /^[A-Z]$/.test(l)));
    const primerItem = document.querySelector('.panel-item[data-farmaco]');
    assert.ok(primerItem.previousElementSibling.classList.contains('panel-letra'), 'cada letra precede a su primer fármaco');
    assert.equal(document.querySelectorAll('.panel-item[data-checklist]').length, 0);

    // Buscar un fármaco, abrir su ficha y calcular un bolo y una concentración.
    const inputFarmaco = document.querySelector('.panel-buscador-input');
    inputFarmaco.value = 'epinefrina';
    inputFarmaco.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(document.querySelector('.panel-cuenta').textContent, /fármaco/);
    const cuerpoPanel = document.querySelector('.panel-cuerpo');
    const itemEpinefrina = document.querySelector('.panel-item[data-farmaco="epinefrina"]');
    assert.ok(itemEpinefrina, 'debe encontrar epinefrina');
    cuerpoPanel.scrollTop = 420;
    itemEpinefrina.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(cuerpoPanel.scrollTop, 0, 'la ficha debe abrir desde arriba para mostrar cabecera y volver');
    assert.match(document.querySelector('.panel-titulo').textContent, /Epinefrina/);
    const prepEpinefrina = document.querySelector('.panel-prep');
    assert.ok(prepEpinefrina, 'la ficha debe mostrar preparación y administración');
    assert.equal(prepEpinefrina.querySelectorAll('.panel-prep-fila').length, 5);
    assert.match(prepEpinefrina.textContent, /Diluyentes compatibles/);
    assert.match(prepEpinefrina.textContent, /Incompatibilidades/);
    assert.equal(document.querySelectorAll('.panel-calc').length, 3, 'bolo, perfusión y concentración personalizada');
    const calcBolo = document.querySelectorAll('.panel-calc')[0];
    const inputPesoBolo = calcBolo.querySelector('input');
    inputPesoBolo.value = '10';
    inputPesoBolo.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(calcBolo.querySelector('.panel-resultado').textContent, /0,1 mg/, '0,01 mg/kg × 10 kg = 0,1 mg');
    calcBolo.querySelector('.panel-acciones button').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(inputPesoBolo.value, '');
    const calcInfusion = document.querySelectorAll('.panel-calc')[1];
    assert.ok(calcInfusion.querySelectorAll('input').length >= 5, 'calculadora de perfusión completa');
    const calcConc = document.querySelectorAll('.panel-calc')[2];
    const inputsConc = calcConc.querySelectorAll('input');
    inputsConc[0].value = '4';
    inputsConc[1].value = '250';
    inputsConc[0].dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.match(calcConc.querySelector('.panel-resultado').textContent, /0,016 mg\/mL/);
    calcConc.querySelector('.panel-acciones button').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(inputsConc[0].value, '');
    // El botón Volver a fármacos regresa a la lista y reinicia el scroll.
    cuerpoPanel.scrollTop = 300;
    document.querySelector('.panel-volver').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(cuerpoPanel.scrollTop, 0);
    assert.equal(document.querySelector('.panel-detalle-cabecera'), null, 'la ficha anterior debe desaparecer');
    assert.equal(document.querySelector('.panel-volver'), null);
    assert.equal(document.querySelectorAll('.panel-calc').length, 0, 'no deben quedar calculadoras de la ficha');
    assert.equal(document.querySelector('.panel-prep'), null, 'la preparación debe desaparecer al volver');
    assert.ok(document.querySelector('.panel-buscador-input'), 'debe volver a la lista de fármacos');
    assert.ok(document.querySelector('.panel-item[data-farmaco="epinefrina"]'));

    // Checkboxes de checklist: progreso y Limpiar sin guardar datos clínicos.
    const clavesAntes = Object.keys(localStorage).sort().join('|');
    document.querySelector('.panel-tab[data-tab="checklists"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.panel-item[data-checklist]').length, 10);
    const inputChecklist = document.querySelector('.panel-buscador-input');
    inputChecklist.value = 'estatus';
    inputChecklist.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    document.querySelector('.panel-item[data-checklist="estatus-epileptico"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    const checks = document.querySelectorAll('.panel-check input[type="checkbox"]');
    assert.ok(checks.length >= 6);
    checks[0].checked = true;
    checks[0].dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    assert.match(document.querySelector('.panel-progreso-texto').textContent, new RegExp(`^1 de ${checks.length}`));
    document.querySelector('.panel-acciones button').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(checks[0].checked, false);
    assert.match(document.querySelector('.panel-progreso-texto').textContent, new RegExp(`^0 de ${checks.length}`));
    assert.equal(Object.keys(localStorage).sort().join('|'), clavesAntes, 'la checklist no debe guardar estado');
    document.querySelector('.panel-volver').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelector('.panel-detalle-cabecera'), null, 'Volver a checklists debe quitar la ficha');
    assert.ok(document.querySelector('.panel-item[data-checklist="estatus-epileptico"]'));
    document.querySelector('.panel-item[data-checklist="estatus-epileptico"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));

    // Flujogramas: lista de 18, paso a paso, mapa completo y reinicio.
    document.querySelector('.panel-tab[data-tab="flujogramas"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.panel-item[data-flujograma]').length, 18);
    const inputFlujo = document.querySelector('.panel-buscador-input');
    inputFlujo.value = 'paro';
    inputFlujo.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    document.querySelector('.panel-item[data-flujograma="paro-pediatrico"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(document.querySelector('.panel-paso'));
    assert.match(document.querySelector('.panel-paso-cuenta').textContent, /Paso 1/);
    document.querySelector('.panel-paso-opciones button').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.match(document.querySelector('.panel-paso-cuenta').textContent, /Paso 2/);
    const botonesFlujo = [...document.querySelectorAll('.panel-flujo-pie button')];
    botonesFlujo.find((b) => /Reiniciar/.test(b.textContent)).dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.match(document.querySelector('.panel-paso-cuenta').textContent, /Paso 1/);
    [...document.querySelectorAll('.panel-tab-mini')].find((b) => /Mapa completo/.test(b.textContent))
      .dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.equal(document.querySelectorAll('.panel-mapa-nodo').length, 10);
    // El botón/gesto atrás del sistema vuelve a la lista antes de cerrar el panel.
    dom.window.dispatchEvent(new dom.window.PopStateEvent('popstate', { state: {} }));
    assert.ok(panelDer.classList.contains('abierto'), 'atrás en una ficha no debe cerrar el panel');
    assert.ok(document.querySelector('.panel-buscador-input'), 'debe volver a la lista de flujogramas');
    assert.ok(document.querySelector('.panel-item[data-flujograma="paro-pediatrico"]'));

    // Enlaces a calculadoras: abren la calculadora y cierran el panel.
    document.querySelector('.panel-tab[data-tab="checklists"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(document.querySelector('.panel-detalle-cabecera'), 'la pestaña conserva el detalle de la checklist');
    document.querySelector('.panel-chip-boton[data-calculadora="peso-apls"]').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(!panelDer.classList.contains('abierto'), 'abrir una calculadora debe cerrar la consulta rápida');
    assert.equal(document.querySelectorAll('.tarjeta').length, 1);

    // Solo puede haber un panel abierto a la vez.
    document.getElementById('abrir').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(drawer.classList.contains('abierto'));
    document.getElementById('abrirPanel').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(panelDer.classList.contains('abierto'));
    assert.ok(!drawer.classList.contains('abierto'), 'abrir la consulta rápida debe cerrar el menú');
    document.getElementById('abrir').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(drawer.classList.contains('abierto'));
    assert.ok(!panelDer.classList.contains('abierto'), 'abrir el menú debe cerrar la consulta rápida');
    document.getElementById('cerrarPanel').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(drawer.classList.contains('abierto'), 'cerrar el panel ya cerrado no debe afectar al menú');
    document.getElementById('overlay').dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
    assert.ok(!drawer.classList.contains('abierto'));

    // Gestos: deslizar a la derecha abre el menú; a la izquierda lo cierra.
    const deslizar = (objetivo, x0, y0, x1, y1) => {
      const evento = (tipo, x, y) => {
        const ev = new dom.window.Event(tipo, { bubbles: true });
        const punto = [{ clientX: x, clientY: y }];
        Object.defineProperty(ev, 'touches', { value: tipo === 'touchend' ? [] : punto });
        Object.defineProperty(ev, 'changedTouches', { value: punto });
        objetivo.dispatchEvent(ev);
      };
      evento('touchstart', x0, y0);
      evento('touchmove', (x0 + x1) / 2, (y0 + y1) / 2);
      evento('touchend', x1, y1);
    };
    deslizar(document.getElementById('app'), 80, 300, 220, 305);
    assert.ok(document.getElementById('drawer').classList.contains('abierto'), 'deslizar a la derecha debe abrir el menú');
    deslizar(document.getElementById('drawer'), 240, 300, 100, 305);
    assert.ok(!document.getElementById('drawer').classList.contains('abierto'), 'deslizar a la izquierda debe cerrar el menú');

    // Gesto en la zona interior derecha abre la consulta rápida; el inverso la cierra.
    // En jsdom el ancho es 1024 px: x0 = 700 queda dentro de 55–90 %.
    deslizar(document.getElementById('app'), 700, 300, 580, 305);
    assert.ok(panelDer.classList.contains('abierto'), 'deslizar a la izquierda desde la zona derecha debe abrir el panel');
    deslizar(panelDer, 120, 300, 240, 305);
    assert.ok(!panelDer.classList.contains('abierto'), 'deslizar a la derecha dentro del panel debe cerrarlo');
    deslizar(document.getElementById('app'), 100, 300, 220, 305);
    assert.ok(drawer.classList.contains('abierto'), 'un deslizamiento desde la izquierda sigue abriendo el menú');
    deslizar(document.getElementById('drawer'), 240, 300, 100, 305);
    assert.ok(!drawer.classList.contains('abierto'));

    assert.equal(errores.length, 0, `errores no controlados: ${errores.join('; ')}`);
  } finally {
    process.removeAllListeners('unhandledRejection');
    antes.forEach((l) => process.on('unhandledRejection', l));
  }
});
