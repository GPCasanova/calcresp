# Proxy de visión · CalcResp UCIP

Space mínimo de Hugging Face que actúa de intermediario entre la PWA y un modelo
de visión. La imagen solo se reenvía al proveedor del modelo; el proxy no la
guarda ni escribe logs con ella.

## Desplegar en Hugging Face Spaces

1. Crea un Space **Docker** (por ejemplo `calcresp-vision`).
2. Sube esta carpeta (`app.py`, `Dockerfile`, `requirements.txt`, `README.md`).
3. En *Settings → Variables and secrets* añade:
   - `HF_TOKEN`: token de Hugging Face con permiso de inferencia (secreto).
   - `VISION_MODEL` (opcional): modelo de visión con credenciales en Inference
     Providers. Por defecto `Qwen/Qwen2.5-VL-7B-Instruct`; cámbialo si tu
     proveedor prefiere otro.
   - `ALLOWED_ORIGINS` (opcional): por defecto `https://gpcasanova.github.io`.
4. Comprueba que responde: `GET https://<usuario>-<space>.hf.space/salud`.
5. En `index.html` de la PWA rellena:
   ```html
   <meta name="calcresp-vision-endpoint" content="https://<usuario>-<space>.hf.space">
   ```
6. Vuelve a publicar la PWA. Sin ese meta, la app usa solo OCR local.

## Endpoints

- `GET /salud`: estado y si el token está configurado.
- `POST /analizar`: `{ "imagen": "data:image/jpeg;base64,...", "tipo": "auto|gasometria|monitor" }`
  → `{ "tipo": "gasometria|monitor", "campos": { "ph": 7.28, ... } }`.

Límite básico: 12 peticiones cada 5 minutos por IP y 6 MB por imagen.

## Privacidad

- Solo se envía la imagen si el usuario pulsa «Aceptar y enviar» tras el aviso.
- No se almacena la imagen ni el texto extraído.
- El aviso de la PWA recuerda tapar nombres e identificadores antes de fotografiar.
