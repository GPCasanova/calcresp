import test from 'node:test';
import assert from 'node:assert/strict';
import { parsear, normalizarCampos, limpiarTexto, fusionarParses } from '../parser.js';

const GASOMETRIA = `GASOMETRIA ARTERIAL
pH 7.28
PaO2 65 mmHg
PaCO2 55 mmHg
HCO3- 24 mEq/L
BE -3
SaO2 91 %
Hb 12.5 g/dL
Na 138
K 4.2
Cl 102
Ca 1.12
Lactato 2.1
FiO2 40`;

const MONITOR = `Monitor ventilador
FiO2 40 %
PEEP 8
Pmedia 15
Pplat 22
Ppico 28
Vt 300
FR 24
Flujo 30
EtCO2 35
SpO2 94`;

const valor = (res, k) => res.campos[k]?.valor;

test('detecta y extrae una gasometría arterial completa', () => {
  const r = parsear(GASOMETRIA);
  assert.equal(r.tipo, 'gasometria');
  assert.equal(valor(r, 'ph'), 7.28);
  assert.equal(valor(r, 'pao2'), 65);
  assert.equal(valor(r, 'paco2'), 55);
  assert.equal(valor(r, 'hco3'), 24);
  assert.equal(valor(r, 'be'), -3);
  assert.equal(valor(r, 'sao2'), 91);
  assert.equal(valor(r, 'hb'), 12.5);
  assert.equal(valor(r, 'na'), 138);
  assert.equal(valor(r, 'k'), 4.2);
  assert.equal(valor(r, 'cl'), 102);
  assert.equal(valor(r, 'ca'), 1.12);
  assert.equal(valor(r, 'lactato'), 2.1);
  assert.equal(valor(r, 'fio2'), 40);
  assert.equal(Object.keys(r.campos).length, 13);
});

test('detecta y extrae una pantalla de monitor', () => {
  const r = parsear(MONITOR);
  assert.equal(r.tipo, 'monitor');
  assert.equal(valor(r, 'fio2'), 40);
  assert.equal(valor(r, 'peep'), 8);
  assert.equal(valor(r, 'pmedia'), 15);
  assert.equal(valor(r, 'pplat'), 22);
  assert.equal(valor(r, 'ppico'), 28);
  assert.equal(valor(r, 'vt'), 300);
  assert.equal(valor(r, 'fr'), 24);
  assert.equal(valor(r, 'flujo'), 30);
  assert.equal(valor(r, 'etco2'), 35);
  assert.equal(valor(r, 'spo2'), 94);
});

test('normaliza unidades y errores típicos de OCR', () => {
  const r = parsear(`pH 7,2
PaO2 8,0 kPa
PaCO2 4l
SaO2 9S
FiO2 0.4
PEEP l2
Ppico 3O
Pplat 22
VT 0.3 L
RR 24
Flow 0.5 L/s
EtCO2 30`);
  assert.equal(valor(r, 'ph'), 7.2);
  assert.ok(Math.abs(valor(r, 'pao2') - 60) <= 1, `PaO2 en kPa: ${valor(r, 'pao2')}`);
  assert.equal(valor(r, 'paco2'), 41);
  assert.equal(valor(r, 'sao2'), 95);
  assert.equal(valor(r, 'fio2'), 40);
  assert.equal(valor(r, 'peep'), 12);
  assert.equal(valor(r, 'ppico'), 30);
  assert.equal(valor(r, 'vt'), 300);
  assert.equal(valor(r, 'fr'), 24);
  assert.equal(valor(r, 'flujo'), 30);
  assert.equal(valor(r, 'etco2'), 30);
});

test('acepta etiquetas en español y hemoglobina en g/L', () => {
  const r = parsear(`Presión meseta 22
Presión pico 28
Presión media 15
Volumen corriente 300
Frecuencia respiratoria 24
Flujo inspiratorio 30
CO2 espirado 35
Hb 125`);
  assert.equal(valor(r, 'pplat'), 22);
  assert.equal(valor(r, 'ppico'), 28);
  assert.equal(valor(r, 'pmedia'), 15);
  assert.equal(valor(r, 'vt'), 300);
  assert.equal(valor(r, 'fr'), 24);
  assert.equal(valor(r, 'flujo'), 30);
  assert.equal(valor(r, 'etco2'), 35);
  assert.equal(valor(r, 'hb'), 12.5);
});

test('tolera O leída como 0 y tablas con barras (gasometría real de Tesseract)', () => {
  const r = parsear(`pH | 7,31
Pa02 | 78 | mmHg
PaC02 | 42 | mmHg
HC03 | 21,5 | mEq/L
BE | -4,2
Sa02 | 95,1 | %
Sp02 | 96
Hb | 13,1
Na | 139
K | 4,1
Cl | 104
Ca | 1,15
Lactato | 1,8
Fi02 | 35`);
  assert.equal(r.tipo, 'gasometria');
  assert.equal(valor(r, 'ph'), 7.31);
  assert.equal(valor(r, 'pao2'), 78);
  assert.equal(valor(r, 'paco2'), 42);
  assert.equal(valor(r, 'hco3'), 21.5);
  assert.equal(valor(r, 'be'), -4.2);
  assert.equal(valor(r, 'sao2'), 95.1);
  assert.equal(valor(r, 'spo2'), 96);
  assert.equal(valor(r, 'hb'), 13.1);
  assert.equal(valor(r, 'na'), 139);
  assert.equal(valor(r, 'k'), 4.1);
  assert.equal(valor(r, 'cl'), 104);
  assert.equal(valor(r, 'ca'), 1.15);
  assert.equal(valor(r, 'lactato'), 1.8);
  assert.equal(valor(r, 'fio2'), 35);
  assert.equal(Object.keys(r.campos).length, 14);
});

test('extrae etiquetas con cargas Unicode, hematocrito y Ca2+', () => {
  const r = parsear(`pH 7,40
PaO₂ 90 mmHg
PaCO₂ 40
HCO₃⁻ 24
SatO₂ 98 %
Hct(c) 41
Na⁺ 140
K⁺ 4,2
Cl⁻ 103
Ca²⁺ 1,12
Lactato 1,1
FiO₂ 30`);
  assert.equal(valor(r, 'ph'), 7.4);
  assert.equal(valor(r, 'pao2'), 90);
  assert.equal(valor(r, 'paco2'), 40);
  assert.equal(valor(r, 'hco3'), 24);
  assert.equal(valor(r, 'sao2'), 98);
  assert.equal(valor(r, 'hct'), 41);
  assert.equal(valor(r, 'na'), 140);
  assert.equal(valor(r, 'k'), 4.2);
  assert.equal(valor(r, 'cl'), 103);
  assert.equal(valor(r, 'ca'), 1.12);
  assert.equal(valor(r, 'lactato'), 1.1);
  assert.equal(valor(r, 'fio2'), 30);
});

test('marca valores fuera de rango fisiológico como alerta', () => {
  const r = parsear('pH 9.2\nPEEP 80\nFiO2 250');
  assert.equal(r.campos.ph.alerta, 'fuera de rango');
  assert.equal(r.campos.peep.alerta, 'fuera de rango');
  assert.equal(r.campos.fio2.alerta, 'fuera de rango');
});

test('texto sin parámetros no inventa campos', () => {
  const r = parsear('Informe sin datos clínicos\nPaciente de ejemplo');
  assert.deepEqual(r.campos, {});
});

test('limpiarTexto y normalizarCampos para respuestas de visión', () => {
  assert.equal(limpiarTexto('PEEP l2'), 'PEEP 12');
  const campos = normalizarCampos({
    ph: '7,28', pao2: '65 mmHg', fio2: '0.4', vt: '300 ml',
    desconocido: 123, hco3: '', na: 'abc',
  });
  assert.equal(campos.ph.valor, 7.28);
  assert.equal(campos.pao2.valor, 65);
  assert.equal(campos.fio2.valor, 40);
  assert.equal(campos.vt.valor, 300);
  assert.equal(campos.desconocido, undefined);
  assert.equal(campos.hco3, undefined);
  assert.equal(campos.na, undefined);
});

test('reconoce etiquetas de analizadores con sufijos y unidades entre paréntesis', () => {
  const r = parsear(`pH 7,40
pCO2 5,3 kPa
pO2 10,1 kPa
cHCO3-(P) 24,5 mmol/L
BE(B) -1,0
sO2 97,5 %
ctHb 13,4 g/dL
Hct(c) 40 %
Na+ 140
K+ 4,1
Cl- 103
Ca++ 1,15
Lact 1,2
FiO2 35 %`);
  assert.equal(valor(r, 'ph'), 7.4);
  assert.equal(valor(r, 'paco2'), 40);
  assert.equal(valor(r, 'pao2'), 76);
  assert.equal(valor(r, 'hco3'), 24.5);
  assert.equal(valor(r, 'be'), -1);
  assert.equal(valor(r, 'sao2'), 97.5);
  assert.equal(valor(r, 'hb'), 13.4);
  assert.equal(valor(r, 'hct'), 40);
  assert.equal(valor(r, 'na'), 140);
  assert.equal(valor(r, 'k'), 4.1);
  assert.equal(valor(r, 'cl'), 103);
  assert.equal(valor(r, 'ca'), 1.15);
  assert.equal(valor(r, 'lactato'), 1.2);
  assert.equal(valor(r, 'fio2'), 35);
});

test('no confunde dígitos finales de la etiqueta ni cruza de línea', () => {
  const r = parsear('PaO2\nHCO3\nBE\n78');
  assert.equal(r.campos.pao2, undefined);
  assert.equal(r.campos.hco3, undefined);
  assert.equal(r.campos.be, undefined);
});

test('reconstruye tablas con cabecera de etiquetas y fila de valores', () => {
  const r = parsear(`pH PaCO2 PaO2 HCO3 BE
7,31 42 78 21,5 -4,2
Na K Cl Ca Lact
139 4,1 104 1,15 1,8`);
  assert.equal(valor(r, 'ph'), 7.31);
  assert.equal(valor(r, 'paco2'), 42);
  assert.equal(valor(r, 'pao2'), 78);
  assert.equal(valor(r, 'hco3'), 21.5);
  assert.equal(valor(r, 'be'), -4.2);
  assert.equal(valor(r, 'na'), 139);
  assert.equal(valor(r, 'k'), 4.1);
  assert.equal(valor(r, 'cl'), 104);
  assert.equal(valor(r, 'ca'), 1.15);
  assert.equal(valor(r, 'lactato'), 1.8);
});

test('fusiona lecturas OCR y completa huecos sin aceptar alertas secundarias', () => {
  const a = parsear('pH 7,31\nPaO2 78\nPaCO2 42');
  const b = parsear('pH 7,31\nHCO3 21\nBE -4\nNa 139');
  const c = parsear('K 99\nCl 104');
  const f = fusionarParses([a, b, c]);
  assert.equal(Object.keys(f.campos).length, 7);
  assert.equal(f.campos.ph.valor, 7.31);
  assert.equal(f.campos.hco3.valor, 21);
  assert.equal(f.campos.na.valor, 139);
  assert.equal(f.campos.cl.valor, 104);
  assert.equal(f.campos.k, undefined, 'un valor fuera de rango de una pasada secundaria se descarta');
  assert.match(f.texto, /pH 7,31/);
});
