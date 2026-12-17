# CalcResp UCIP

PWA instalable de cálculos respiratorios para UCIP y urgencias pediátricas.
Funciona sin conexión, sin dependencias externas y sin telemetría.

## Contenido

| Pestaña | Cálculos |
|---|---|
| Oxigenación | IO, ISO/OSI, PaO₂/FiO₂, SpO₂/FiO₂, PAO₂ alveolar, gradiente A-a |
| Ventilación | FR ideal, PaO₂ ideal por edad, FiO₂ ideal |
| Mecánica | Compliance estática, Cst/kg, Driving Pressure, ΔP = Vt/Cst, Raw, potencia mecánica |
| Destete | Yang/Tobin (f/Vt), interpretación de PImax y PEmax |
| Gasometría | Winter, anion gap, delta-delta, compensación de alcalosis, HCO₃ esperado en hipercapnia |
| Pediatría | Peso APLS, peso ideal (Devine), superficie corporal, Vt protector, TET y profundidad |
| Escalas | Tal modificada, Westley (crup), Silverman-Andersen |
| Fuentes | Bibliografía completa con PMID y DOI |

Cada cálculo muestra un chip de nivel de evidencia:

- **Validado en pediatría**: estudios en población pediátrica.
- **Derivado de adultos**: umbrales de adultos, interpretar con cautela en niños.
- **Sin validación pediátrica**: ecuación fisiológica o pendiente de cita.

## Navegación

- Menú lateral (☰) con las 7 secciones desplegables y acceso directo a cada calculadora.
- Se muestra una sola calculadora a la vez; la última abierta se recuerda en el dispositivo.
- Diseño de una columna, botones de 48 px y sin scroll horizontal (pensado para pantallas de ~360 px como Galaxy A16).
- Optimizada para Android 17: edge-to-edge con `safe-area` en los cuatro bordes, teclado que redimensiona el contenido, gesto de volver que cierra el menú lateral, icono temático monocromo y accesos directos de Android (Escanear y Fuentes).

## Escaneo híbrido (gasometría y monitor)

Menú lateral → **Escanear gasometría o monitor**.

1. **Captura**: cámara o galería, giro de 90° y mejora de contraste. Aviso para tapar
   nombre, historia clínica y cama antes de fotografiar.
2. **OCR local** con Tesseract.js (WASM) en `vendor/tesseract/`: la imagen no sale del
   teléfono y funciona sin conexión una vez cacheado el motor (~6,8 MB, se precarga con
   el service worker). Antes de leer se generan variantes de la imagen (gris con contraste
   y binarización adaptativa, con inversión automática para pantallas oscuras) y se
   prueban varios modos de segmentación (bloque, tabla, texto disperso); los resultados se
   fusionan para recuperar parámetros que una sola pasada no detecta. Si aun así faltan
   valores, el botón **Mejorar lectura con OCR profundo** prueba todas las variantes.
3. **Visión en la nube (opcional)**: desactivada por defecto. En el paso 1 se puede
   abrir **Visión en la nube con Gemini (opcional)**, pegar una clave API de Gemini
   ([Google AI Studio](https://aistudio.google.com/apikey)) y guardarla solo en el
   `localStorage` de ese navegador; la clave nunca se incluye en la app ni en el
   repositorio. Tras hacer una foto aparece el botón para enviar la imagen directamente
   a Google Gemini, siempre con consentimiento explícito. Si un modelo está saturado,
   la app prueba automáticamente los modelos alternativos. La clave se puede borrar con
   **Borrar clave** y no debe guardarse en teléfonos compartidos. También se puede
   configurar un proxy propio con el meta `calcresp-vision-endpoint` de `index.html`
   (ver `servidor/`); el proxy no guarda la imagen.
4. **Confirmación obligatoria**: todos los campos del tipo detectado son editables, y
   también se muestran otros parámetros escaneados aunque sean del otro tipo (por
   ejemplo, SpO₂ en una gasometría o PaO₂ en un monitor) para no perder valores antes
   de calcular. Aviso en ámbar si el valor queda fuera de rango fisiológico o la
   confianza del OCR es baja.
5. **Cálculos automáticos**: según los datos presentes se ejecutan P/F, S/F, PAO₂ alveolar,
   gradiente A-a, IO, ISO, Winter, anion gap, delta-delta, compensaciones, ΔP, Cst, Raw, potencia mecánica,
   Yang/Tobin, Vt/kg, ventilatory ratio y VD/Vt. Los datos que faltan (FiO₂, peso ideal,
   edad, Pplat, flujo, etc.) se sugieren como campos manuales y recalculan al añadirlos.
   Cuando un cálculo no aplica (por ejemplo, Δ/Δ con HCO₃⁻ = 24 mEq/L), se explica el motivo
   en lugar de omitirlo sin aviso.

El parser (`parser.js`) y el motor (`motor.js`) son funciones puras con pruebas propias.
La visión con Gemini no necesita servidor ni despliegue adicional. Como alternativa,
`servidor/` contiene un proxy FastAPI (Space Docker de Hugging Face, que actualmente
puede requerir plan PRO); ver `servidor/README.md`.

## Uso local

```bash
cd ~/calcresp
python3 -m http.server 8099
# abrir http://127.0.0.1:8099
```

## Pruebas

```bash
cd ~/calcresp
node --test pruebas/
```

## Estructura

```
index.html            shell de la app
styles.css            estilos (claro/oscuro automático)
app.js                registro de calculadoras y renderizado
formulas.js           funciones puras de cálculo (testeables)
referencias.js        bibliografía con PMID/DOI y nivel de evidencia
escaner.js            flujo de captura, confirmación y resultados del escáner
parser.js             extracción/normalización de texto OCR (gasometría y monitor)
motor.js              cálculos automáticos y sugerencias de datos faltantes
ocr.js                Tesseract.js en worker (local)
preprocesar.js        variantes de imagen para OCR (gris, binarización adaptativa, inversión)
vision.js             cliente opcional de visión (Gemini con clave local o proxy)
vendor/tesseract/     motor OCR y modelo inglés precacheados
servidor/             Space FastAPI opcional para visión en la nube
manifest.webmanifest  metadatos PWA
sw.js                 service worker (precache offline)
iconos/               iconos tomados de PediaCrit
pruebas/              tests con node:test
```

## Publicación e instalación en Android

Ver `deploy/README.md`. En resumen:

```bash
HF_TOKEN=hf_... HF_USER=tu_usuario ./deploy/publicar_hf.sh   # Hugging Face
# o
GH_TOKEN=ghp_... GH_USER=tu_usuario ./deploy/publicar_gh.sh  # GitHub Pages
```

Después, abrir la URL en Chrome del teléfono → menú → **Instalar aplicación**.

La app queda en el cajón de aplicaciones y arranca sin conexión.

## Aviso clínico

Herramienta de apoyo docente. No sustituye el juicio clínico, las guías
institucionales ni la verificación de unidades y fuentes.
