import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const archivos = readdirSync(raiz).filter((f) => f.endsWith('.js'));

// Evita que una ruta relativa mal escrita (p. ej. ../vendor en un módulo de la
// raíz) pase las pruebas y falle solo en producción.
test('todos los imports relativos resuelven a archivos existentes', () => {
  for (const archivo of archivos) {
    const ruta = join(raiz, archivo);
    const codigo = readFileSync(ruta, 'utf8');
    const especificadores = [
      ...codigo.matchAll(/(?:^|\n)\s*import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g),
      ...codigo.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g),
    ].map((m) => m[1]);

    for (const spec of especificadores) {
      if (!spec.startsWith('.')) continue;
      const destino = fileURLToPath(new URL(spec, pathToFileURL(ruta)));
      assert.ok(existsSync(destino), `${archivo}: import '${spec}' no existe (${destino})`);
    }
  }
});
