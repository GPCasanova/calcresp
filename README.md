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
- Diseño de una columna, botones de 44–48 px y sin scroll horizontal (pensado para pantallas de ~360 px como Galaxy A16).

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
