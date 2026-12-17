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
node --test pruebas/        # 14 pruebas
python3 -m http.server 8099 # revisar en el navegador
```

## Notas

- Los tokens se pasan por variable de entorno; el script no los guarda.
- `dist/` es un artefacto de publicación: no se versiona.
