import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { TABLAS_REFERENCIA } from '../valores.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = readFileSync(join(raiz, 'app.js'), 'utf8');

test('cada tabla de valores corresponde a una calculadora y está bien formada', () => {
  const ids = new Set([...app.matchAll(/\bid: '([^']+)'/g)].map((m) => m[1]));
  const niveles = new Set(['ok', 'leve', 'moderado', 'severo', 'info', 'alerta', 'sin-validar']);
  const claves = Object.keys(TABLAS_REFERENCIA);
  assert.ok(claves.length >= 30, `se esperaban al menos 30 tablas, hay ${claves.length}`);
  for (const [id, tabla] of Object.entries(TABLAS_REFERENCIA)) {
    assert.ok(ids.has(id), `la tabla ${id} no corresponde a ninguna calculadora`);
    assert.ok(Array.isArray(tabla.columnas) && tabla.columnas.length === 2, `columnas inválidas en ${id}`);
    assert.ok(Array.isArray(tabla.filas) && tabla.filas.length >= 2, `filas insuficientes en ${id}`);
    for (const fila of tabla.filas) {
      assert.ok(fila.rango && fila.texto, `fila incompleta en ${id}`);
      if (fila.nivel !== undefined) {
        assert.ok(niveles.has(fila.nivel), `nivel inválido en ${id}: ${fila.nivel}`);
      }
    }
  }
});

test('los cortes de las tablas coinciden con los umbrales de las fórmulas', () => {
  const cortes = {
    io: ['4', '8', '16'],
    iso: ['5', '7,5', '12,3'],
    pafi: ['300', '200', '100'],
    safi: ['264', '176', '88'],
    vr: ['1,5', '2'],
    vdt: ['0,30', '0,50', '0,60'],
    sipa: ['1,22', '1,00', '0,90'],
    qtc: ['440', '460', '500'],
    gcs: ['8', '12'],
    pelod2: ['7', '12', '13'],
    phoenix: ['≥ 2'],
    psofa: ['8', '12'],
    flacc: ['3', '6'],
    capd: ['9'],
    wat1: ['3', '5'],
    bradenq: ['16', '21'],
    diuresis: ['0,5', '1'],
    schwartz: ['90', '60', '30', '15'],
    ppc: ['30', '40', '45', '50', '55', '60', '65', '70'],
    hfov: ['10 Hz', '8 Hz', '6–7 Hz', '5 Hz'],
    'tiempos-ventilatorios': ['0,2–0,8', '0,6–1,2', '0,8–1,6'],
    'volumen-sanguineo': ['90', '85', '75', '70'],
    fena: ['1 %'],
    fek: ['4', '16'],
    upcr: ['0,2', '2'],
    'proteinuria-superficie': ['4', '40'],
    'capacidad-vesical': ['38', '30'],
    parkland: ['15', '20', '50'],
    npt: ['50–55', '10–15', '30–35', '150–200', '20–25'],
    'requerimientos-np': ['2.250', '110', '80', '250'],
    'electrolitos-np': ['2–3', '1–3', '1,6–3', '0,5–0,8'],
    'mezcla-np': ['3,4', '55,5', '900', '110', '80', '250'],
    'proteinas-np': ['1,5–3', '110', '4 kcal/g', '5 %', '10 %'],
    'lipidos-np': ['2,5–3', '4 g/kg/día', '80', '0,2 g/mL', '10 kcal/g'],
    'carbohidratos-np': ['0,7–14', '10 mg/kg/min', '250', '3,4', '55,5', '900'],
  };
  for (const [id, valores] of Object.entries(cortes)) {
    const tabla = TABLAS_REFERENCIA[id];
    assert.ok(tabla, `falta la tabla ${id}`);
    const texto = tabla.filas.map((f) => `${f.rango} ${f.texto}`).join(' | ');
    for (const v of valores) {
      assert.ok(texto.includes(v), `la tabla ${id} no contiene el corte ${v}`);
    }
  }
});
