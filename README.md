# CalcResp UCIP

PWA instalable de cálculos respiratorios para UCIP y urgencias pediátricas.
Funciona sin conexión, sin dependencias externas y sin telemetría.

## Contenido

| Pestaña | Cálculos |
|---|---|
| Oxigenación | IO, ISO/OSI, PaO₂/FiO₂, SpO₂/FiO₂, PAO₂ alveolar, gradiente A-a, CaO₂, DO₂, O₂ER, shunt Qs/Qt |
| Ventilación | Ventilación minuto (VE), FR ideal, PaO₂ ideal por edad, FiO₂ ideal, Ventilatory Ratio (VR), fracción de espacio muerto alveolar (AVDSf), VAFO inicial orientativa, tiempos ventilatorios (CR, Ti, Te, I:E) |
| Mecánica | Compliance estática, Cdyn, Cst/kg, Driving Pressure, ΔP = Vt/Cst, Raw, constante de tiempo (τ), potencia mecánica, MP/kg, presión transpulmonar (P_L), presión media de vía aérea (Paw) |
| Destete | Yang/Tobin (f/Vt), CROP, interpretación de PImax y PEmax |
| Gasometría | Winter, anion gap, anion gap corregido por albúmina, delta-delta, compensación de alcalosis, HCO₃ esperado en hipercapnia, Na corregido por glucosa, brecha osmolar, osmolalidad calculada, brecha aniónica urinaria |
| Pediatría | Peso APLS, peso ideal (Devine), superficie corporal, Vt protector, TET y profundidad, TFG (Schwartz), diuresis horaria, GIR, líquidos 4-2-1, déficit de agua libre, calcio corregido, volumen sanguíneo estimado, equipamiento de reanimación por peso, FeNa, FEK, EFP, UPCR, proteinuria por superficie, capacidad vesical esperada |
| Cardiovascular | PAM, PPC, QTc (Bazett y Fridericia), VIS, SIPA |
| Escalas | Tal modificada, Westley (crup), Silverman-Andersen, PRAM, GCS pediátrica, PELOD-2, Phoenix, pSOFA, FLACC, CAPD, WAT-1, Braden Q |
| Quemaduras | Parkland pediátrico, superficie quemada (Lund-Browder) |
| Nutrición | Requerimientos de NP por edad y fase, electrolitos y minerales en NP, mezcla de NP paso a paso, proteínas/lípidos/carbohidratos individuales con velocidad de infusión, gasto energético basal (Schofield) y distribución orientativa de NPT |
| Diabetes | RGI, factor de corrección, bolo prandial y bolo corrector de insulina |
| Inicio | Buscador, acciones rápidas, favoritos y recientes locales, novedades bibliográficas y guías rápidas |
| Consulta rápida | Catálogo de 151 fármacos ordenados alfabéticamente con separadores por letra (preparación, dilución y administración; bolos por peso, perfusiones continuas, mL/h y concentración personalizada), 10 checklists clínicas y 18 flujogramas originales |
| Fuentes | Bibliografía completa con PMID/DOI y libros con ISBN |

Cada cálculo muestra un chip de nivel de evidencia:

- **Validado en pediatría**: estudios en población pediátrica.
- **Derivado de adultos**: umbrales de adultos, interpretar con cautela en niños.
- **Sin validación pediátrica**: ecuación fisiológica o pendiente de cita.

## Navegación

- **Inicio clínico** es la pantalla por defecto: cabecera de marca, buscador por nombre, fórmula y tema (con botón de limpiar, recorrido con flechas y Enter), acciones rápidas (escanear, gasometría, mecánica, destete y catálogo), favoritos, recientes, vista previa de novedades y guías rápidas. Los estados vacíos y los controles táctiles de 44-48 px se adaptan a claro/oscuro.
- Menú lateral (☰) con las 11 secciones de calculadoras desplegables, acceso directo a cada calculadora, Escanear, Fuentes y Ajustes. También se abre deslizando el dedo hacia la derecha sobre el contenido y se cierra deslizando hacia la izquierda dentro del menú o el fondo.
- **Consulta rápida** (botón de la cabecera) abre un panel derecho con tres pestañas: fármacos, checklists y flujogramas. Se abre deslizando hacia la izquierda desde la zona interior derecha de la pantalla y se cierra con el gesto inverso, el botón × o tocando fuera. Solo puede quedar abierto un panel a la vez; en tablet/escritorio el panel convive al lado del contenido.
  - **Fármacos**: busca por nombre, alias, indicación o presentación y calcula dosis en bolo por peso, velocidad de perfusión en mL/h (con dosis inversa opcional) y concentración personalizada. Incluye presentaciones, vía, máximo, advertencias, mezcla orientativa y fuentes.
  - **Checklists**: casillas con progreso y botón Limpiar, enlaces directos a calculadoras relacionadas, fuente, fecha de revisión y referencias. El estado nunca se guarda en `localStorage`.
  - **Flujogramas**: recorrido paso a paso con decisiones o mapa completo, botones Anterior/Reiniciar y enlaces a calculadoras. Son síntesis docentes originales, no copias de algoritmos con copyright.
- Se muestra una sola calculadora a la vez. La estrella ☆ de cada tarjeta guarda favoritos (hasta 6) y los recientes (hasta 8) en el dispositivo.
- Los resultados de nutrición usan una tarjeta estructurada: cifra principal, rejilla de métricas, desglose del cálculo plegable y avisos destacados, sin texto largo apilado. Las calculadoras individuales de proteínas, lípidos y carbohidratos muestran gramos, volumen, kcal, velocidad en mL/h, dosis por hora y por minuto en g/kg/h, mg/kg/h y mg/kg/min (horas = dosis diaria / dosis por hora) y GIR en carbohidratos.
- Las calculadoras con umbrales validados incluyen un desplegable **Valores de referencia** cerrado por defecto, con las filas de interpretación y la fila del resultado actual resaltada cuando es inequívoca. Solo se muestran cortes ya usados por las fórmulas y respaldados por las fuentes citadas.
- **Privacidad local**: en `localStorage` solo se guardan identificadores de calculadora, fechas de uso y preferencias. Nunca se guardan valores introducidos, resultados, datos clínicos, datos de pacientes ni el progreso de checklists/flujogramas. Se pueden borrar desde **Ajustes y actualizaciones**.
- **Ajustes y actualizaciones** muestra la versión, la caché offline, el número de calculadoras, permite comprobar si hay una actualización del service worker y borrar favoritos/recientes.
- Diseño de una columna, botones de 48 px y sin scroll horizontal (pensado para pantallas de ~360 px como Galaxy A16).
- Optimizada para Android 17: edge-to-edge con `safe-area` en los cuatro bordes, teclado que redimensiona el contenido, gesto de volver que cierra el menú lateral, icono temático monocromo y accesos directos de Android (Escanear, Novedades y Fuentes).

## Novedades bibliográficas

- La sección **Novedades** muestra una selección curada de literatura reciente en UCIP pediátrica, con resumen breve, relevancia clínica y enlaces a PubMed/DOI.
- No es un feed en vivo ni un resumen generado sin revisión: los metadatos se completan desde PubMed con `scripts/novedades.py`, pero los resúmenes y la relevancia se revisan manualmente en `datos/novedades-seleccion.json` antes de generar `datos/novedades.json`.
- El JSON se precachea con el service worker y se conserva una copia en `localStorage`, de modo que las novedades siguen disponibles sin conexión.
- Para proponer candidatas recientes (por defecto, últimos 90 días):

```bash
python3 scripts/novedades.py --candidatas --dias 90
# revisar datos/novedades-candidatas.md, seleccionar y redactar en datos/novedades-seleccion.json
python3 scripts/novedades.py
```

El script no publica candidatas automáticamente.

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
   gradiente A-a, IO, ISO, Winter, anion gap, delta-delta, compensaciones, ΔP, Cst, Cdyn,
   Raw, τ, VE, potencia mecánica, MP/kg, Yang/Tobin, Vt/kg, ventilatory ratio y VD/Vt.
   Los datos que faltan (FiO₂, peso ideal, edad, Pplat, flujo, etc.) se sugieren como
   campos manuales y recalculan al añadirlos.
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
app.js                registro de calculadoras, rutas y renderizado
inicio.js             pantalla de Inicio clínico, buscador y Ajustes
iconos.js             iconos SVG en línea de la interfaz (sin dependencias)
gestos.js             detector puro de gestos horizontales del menú y del panel derecho
sidebar.js            panel derecho: fármacos, checklists y flujogramas
farmacos.js           cálculos farmacológicos puros (dosis, volumen, perfusión, mezcla)
farmacos-datos.js     catálogo curado de fármacos pediátricos
checklists.js         checklists clínicas originales
flujogramas.js        flujogramas clínicos originales y validación
almacenamiento.js     favoritos y recientes locales (solo identificadores)
novedades.js          novedades curadas con caché offline
formulas.js           funciones puras de cálculo (testeables)
datos/nutricion.js    tablas propias de requerimientos y límites de nutrición parenteral
valores.js            tablas de valores de referencia por calculadora
referencias.js        bibliografía con PMID/DOI o ISBN y nivel de evidencia
datos/                novedades curadas, fármacos por categoría y flujogramas
scripts/novedades.py  curación de novedades desde PubMed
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
