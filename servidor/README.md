---
title: CalcResp UCIP · visión
emoji: "\U0001FAC1"
colorFrom: teal
colorTo: green
sdk: docker
app_port: 7860
pinned: false
---

# Proxy de visión · CalcResp UCIP

Space Docker mínimo de Hugging Face que actúa de intermediario entre la PWA y un
modelo de visión mediante los Inference Providers de Hugging Face. La imagen solo
se reenvía al proveedor del modelo; el proxy no la guarda ni escribe logs con ella.

> **Nota:** Hugging Face puede exigir el plan PRO para alojar Spaces Docker. Si no
> puedes desplegarlo, usa la visión con Gemini directamente desde la PWA: solo
> necesitas tu clave API y no hay que configurar este proxy.

## Requisitos

- Cuenta de Hugging Face.
- Token con permiso **Make calls to Inference Providers** y, si vas a desplegar desde
  la terminal, permiso de escritura/creación de Spaces.
- Crédito o cuota disponible en Inference Providers (según el plan de la cuenta).

## Despliegue automático (recomendado)

Desde `~/calcresp`:

```bash
HF_TOKEN=hf_... HF_USER=tu_usuario ./deploy/publicar_vision_hf.sh
```

El script crea el Space Docker, sube `servidor/`, configura el secreto `HF_TOKEN`,
define `VISION_MODEL` y espera a que el Space arranque. Opcionalmente puedes cambiar
el nombre o el modelo:

```bash
NOMBRE=calcresp-vision VISION_MODEL=Qwen/Qwen3-VL-30B-A3B-Instruct \
HF_TOKEN=hf_... HF_USER=tu_usuario ./deploy/publicar_vision_hf.sh
```

Al terminar muestra el endpoint `https://<usuario>-<space>.hf.space`.

## Despliegue manual

1. Crea un Space **Docker** (por ejemplo `calcresp-vision`).
2. Sube el contenido de `servidor/` (`app.py`, `Dockerfile`, `requirements.txt`, `README.md`).
3. En *Settings → Variables and secrets* añade:
   - `HF_TOKEN`: token de Hugging Face con permiso de inferencia (secreto).
   - `VISION_MODEL` (opcional): por defecto `Qwen/Qwen3-VL-30B-A3B-Instruct`.
   - `ALLOWED_ORIGINS` (opcional): por defecto `https://gpcasanova.github.io,http://localhost:8099,http://127.0.0.1:8099`.
4. Comprueba que responde: `GET https://<usuario>-<space>.hf.space/salud`
   debe devolver `{"ok":true,"token_configurado":true,...}`.
5. En `index.html` de la PWA rellena:
   ```html
   <meta name="calcresp-vision-endpoint" content="https://<usuario>-<space>.hf.space">
   ```
6. Vuelve a publicar la PWA en GitHub Pages. Sin ese meta, la app usa solo OCR local.

## Endpoints

- `GET /salud`: estado y si el token está configurado.
- `POST /analizar`: `{ "imagen": "data:image/jpeg;base64,...", "tipo": "auto|gasometria|monitor" }`
  → `{ "tipo": "gasometria|monitor", "campos": { "ph": 7.28, ... } }`.

Límite básico: 12 peticiones cada 5 minutos por IP y 6 MB por imagen.

## Privacidad y uso

- Solo se envía la imagen si el usuario pulsa «Aceptar y enviar» tras el aviso.
- No se almacena la imagen ni el texto extraído.
- El aviso de la PWA recuerda tapar nombres e identificadores antes de fotografiar.
- La visión en la nube es un respaldo opcional: el OCR local y los cálculos siguen
  funcionando sin conexión.
