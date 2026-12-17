# Publicar CalcResp UCIP

La PWA necesita servirse por **HTTPS** para que Chrome permita instalarla y para
que el service worker funcione. Cualquiera de las dos opciones sirve.

## Hugging Face Spaces (recomendado, ya tienes CLI)

```bash
cd ~/calcresp
HF_TOKEN=hf_... HF_USER=tu_usuario ./deploy/publicar_hf.sh
```

Variables opcionales: `NOMBRE` (por defecto `calcresp`), `HF` (ruta del CLI,
por defecto `~/misitio/venv/bin/hf`).

Genera `dist/` solo con los archivos de la web, crea el Space estático y sube
todo. Al terminar imprime la URL `https://<usuario>-calcresp.static.hf.space`.

## GitHub Pages

```bash
cd ~/calcresp
GH_TOKEN=ghp_... GH_USER=tu_usuario ./deploy/publicar_gh.sh
```

Crea el repositorio (público), empuja la rama `main` y activa Pages en la raíz.
URL: `https://<usuario>.github.io/calcresp/`.

## Instalar en el teléfono

1. Abrir la URL en Chrome.
2. Menú (⋮) → **Instalar aplicación** (o *Añadir a la pantalla de inicio*).
3. La app queda en el cajón y arranca sin conexión.

## Comprobar antes de publicar

```bash
node --test pruebas/        # 53 pruebas
python3 -m http.server 8099 # revisar en el navegador
```

## Notas

- Los tokens se pasan por variable de entorno; el script no los guarda.
- `dist/` es un artefacto de publicación: no se versiona.

## Visión en la nube (opcional)

La PWA usa OCR local por defecto. **No hace falta desplegar nada para usar Gemini**:
en la app, paso 1 del escáner → **Visión en la nube con Gemini (opcional)**, pega tu
clave API de [Google AI Studio](https://aistudio.google.com/apikey) y pulsa
**Guardar en este dispositivo**. La clave queda solo en el `localStorage` del
navegador y la imagen se envía a Google únicamente tras aceptar el consentimiento.
No subas la clave al repositorio ni la guardes en un teléfono compartido.

### Proxy propio con Hugging Face (alternativa)

Si prefieres usar un proxy propio en lugar de Gemini:

1. Crea un token en https://huggingface.co/settings/tokens con permiso
   **Make calls to Inference Providers** y escritura/creación de Spaces.
2. Despliega el proxy Docker de `servidor/`:

   ```bash
   cd ~/calcresp
   HF_TOKEN=hf_... HF_USER=tu_usuario ./deploy/publicar_vision_hf.sh
   ```

   El script imprime el endpoint `https://<usuario>-<space>.hf.space` y
   configura el secreto `HF_TOKEN` dentro del Space.
3. Copia ese endpoint al meta de `index.html`:
   ```html
   <meta name="calcresp-vision-endpoint" content="https://<usuario>-<space>.hf.space">
   ```
4. Publica de nuevo en GitHub Pages. Aparecerá el botón **Analizar con visión en
   la nube** tras el consentimiento explícito.
