import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  MODELO_GEMINI_POR_DEFECTO,
  analizarConVision,
  borrarClaveGemini,
  construirCuerpoGemini,
  extraerJson,
  guardarClaveGemini,
  leerClaveGemini,
  leerModeloGemini,
  modoVision,
  normalizarRespuestaGemini,
  visionDisponible,
} from '../vision.js';

function crearAlmacen() {
  const datos = new Map();
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => { datos.set(clave, String(valor)); },
    removeItem: (clave) => { datos.delete(clave); },
  };
}

function respuesta(status, cuerpo) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return cuerpo; },
  };
}

const fetchOriginal = globalThis.fetch;

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: crearAlmacen(),
    configurable: true,
  });
  delete globalThis.document;
});

afterEach(() => {
  globalThis.fetch = fetchOriginal;
  borrarClaveGemini();
  try { delete globalThis.localStorage; } catch { /* nada */ }
});

test('construye la petición de visión para Gemini con la imagen en base64', () => {
  const cuerpo = construirCuerpoGemini('data:image/jpeg;base64,QUJD', 'gasometria');
  assert.equal(cuerpo.contents[0].parts[1].inlineData.mimeType, 'image/jpeg');
  assert.equal(cuerpo.contents[0].parts[1].inlineData.data, 'QUJD');
  assert.match(cuerpo.contents[0].parts[0].text, /gasometría/);
  assert.equal(cuerpo.generationConfig.responseMimeType, 'application/json');
  assert.equal(cuerpo.generationConfig.temperature, 0);
  assert.throws(() => construirCuerpoGemini('https://ejemplo.test/foto.jpg'), /formato válido/);
});

test('extrae JSON aunque el modelo lo envuelva en markdown o texto', () => {
  assert.deepEqual(extraerJson('{"tipo":"gasometria","campos":{"ph":7.25}}'), {
    tipo: 'gasometria',
    campos: { ph: 7.25 },
  });
  assert.deepEqual(extraerJson('```json\n{"campos":{"pao2":80}}\n```'), { campos: { pao2: 80 } });
  assert.deepEqual(extraerJson('Aquí tienes: {"campos":{"ph":7.3}} fin'), { campos: { ph: 7.3 } });
  assert.throws(() => extraerJson('sin datos'), /no contiene JSON/);
});

test('normaliza la respuesta de Gemini y detecta gasometría o monitor', () => {
  const gas = normalizarRespuestaGemini({
    candidates: [{
      content: {
        parts: [{
          text: JSON.stringify({
            tipo: 'gasometria',
            campos: { ph: '7,28', pao2: '82', lactato: null, desconocido: 4, fio2: '0,4' },
          }),
        }],
      },
    }],
  });
  assert.equal(gas.tipo, 'gasometria');
  assert.equal(gas.campos.ph.valor, 7.28);
  assert.equal(gas.campos.pao2.valor, 82);
  assert.equal(gas.campos.fio2.valor, 40);
  assert.equal(gas.campos.lactato, undefined);
  assert.equal(gas.campos.desconocido, undefined);

  const monitor = normalizarRespuestaGemini({
    candidates: [{
      content: {
        parts: [{
          text: JSON.stringify({ campos: { peep: 6, pmedia: 12, pplat: 24, fio2: 50 } }),
        }],
      },
    }],
  }, 'auto');
  assert.equal(monitor.tipo, 'monitor');
  assert.equal(monitor.campos.peep.valor, 6);

  assert.throws(
    () => normalizarRespuestaGemini({ promptFeedback: { blockReason: 'SAFETY' } }),
    /SAFETY/,
  );
});

test('guarda y borra la clave solo en el almacenamiento local', () => {
  assert.equal(leerClaveGemini(), '');
  assert.equal(modoVision(), null);
  assert.equal(visionDisponible(), false);

  guardarClaveGemini('  clave-local-de-prueba  ');
  assert.equal(leerClaveGemini(), 'clave-local-de-prueba');
  assert.equal(modoVision(), 'gemini');
  assert.equal(visionDisponible(), true);
  assert.equal(leerModeloGemini(), MODELO_GEMINI_POR_DEFECTO);

  borrarClaveGemini();
  assert.equal(leerClaveGemini(), '');
  assert.equal(modoVision(), null);
});

test('consulta Gemini probando modelos alternativos si el primero no existe', async () => {
  guardarClaveGemini('clave-de-prueba');
  const llamadas = [];
  globalThis.fetch = async (url, opciones) => {
    llamadas.push({ url, opciones });
    if (String(url).includes(MODELO_GEMINI_POR_DEFECTO)) {
      return respuesta(404, { error: { message: 'models/gemini-3.8-flash is not found', status: 'NOT_FOUND' } });
    }
    return respuesta(200, {
      candidates: [{
        content: { parts: [{ text: '{"tipo":"gasometria","campos":{"ph":7.31,"pao2":90}}' }] },
      }],
    });
  };

  const resultado = await analizarConVision('data:image/jpeg;base64,QUJD', 'auto');
  assert.equal(resultado.tipo, 'gasometria');
  assert.equal(resultado.campos.ph.valor, 7.31);
  assert.equal(llamadas.length, 2);
  assert.match(llamadas[0].url, /generativelanguage\.googleapis\.com\/v1beta\/models/);
  assert.equal(llamadas[0].opciones.headers['x-goog-api-key'], 'clave-de-prueba');
  assert.ok(!llamadas[0].url.includes('clave-de-prueba'), 'la clave no debe viajar en la URL');
  assert.equal(leerModeloGemini(), 'gemini-flash-latest');
});

test('reintenta con otro modelo cuando Gemini está saturado por alta demanda', async () => {
  guardarClaveGemini('clave-de-prueba');
  const llamadas = [];
  globalThis.fetch = async (url) => {
    llamadas.push(String(url));
    if (String(url).includes(MODELO_GEMINI_POR_DEFECTO)) {
      return respuesta(429, {
        error: {
          message: 'This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.',
          status: 'RESOURCE_EXHAUSTED',
        },
      });
    }
    return respuesta(200, {
      candidates: [{ content: { parts: [{ text: '{"tipo":"gasometria","campos":{"ph":7.35}}' }] } }],
    });
  };

  const resultado = await analizarConVision('data:image/jpeg;base64,QUJD', 'auto');
  assert.equal(resultado.campos.ph.valor, 7.35);
  assert.equal(llamadas.length, 2);
  assert.equal(leerModeloGemini(), 'gemini-flash-latest');
});

test('avisa de saturación si todos los modelos de respaldo fallan', async () => {
  guardarClaveGemini('clave-de-prueba');
  globalThis.fetch = async () => respuesta(503, {
    error: { message: 'This model is currently experiencing high demand.', status: 'UNAVAILABLE' },
  });
  await assert.rejects(
    () => analizarConVision('data:image/jpeg;base64,QUJD'),
    /Gemini está saturado/,
  );
});

test('informa de clave inválida, cuota agotada o ausencia de clave', async () => {
  await assert.rejects(
    () => analizarConVision('data:image/jpeg;base64,QUJD'),
    /Introduce tu clave API de Gemini/,
  );

  guardarClaveGemini('clave-invalida-de-prueba');
  globalThis.fetch = async () => respuesta(400, {
    error: { message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' },
  });
  await assert.rejects(
    () => analizarConVision('data:image/jpeg;base64,QUJD'),
    /clave API de Gemini no es válida/,
  );

  globalThis.fetch = async () => respuesta(429, {
    error: { message: 'Resource exhausted', status: 'RESOURCE_EXHAUSTED' },
  });
  await assert.rejects(
    () => analizarConVision('data:image/jpeg;base64,QUJD'),
    /límite o la cuota/,
  );
});
