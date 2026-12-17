#!/usr/bin/env bash
# Despliega el proxy de visión de CalcResp UCIP como Space Docker de Hugging Face.
#
# Requiere:
#   HF_TOKEN  token con permiso de inferencia y creación/escritura de Spaces
#   HF_USER   usuario de Hugging Face
#
# Opcional:
#   NOMBRE         nombre del Space (por defecto: calcresp-vision)
#   VISION_MODEL   modelo de visión (por defecto: Qwen/Qwen3-VL-30B-A3B-Instruct)
#   HF             ruta al CLI de Hugging Face (por defecto: ~/misitio/venv/bin/hf)
set -euo pipefail

: "${HF_TOKEN:?Falta HF_TOKEN}"
: "${HF_USER:?Falta HF_USER}"

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$DIR/.." && pwd)"
SERVIDOR="$RAIZ/servidor"
NOMBRE="${NOMBRE:-calcresp-vision}"
VISION_MODEL="${VISION_MODEL:-Qwen/Qwen3-VL-30B-A3B-Instruct}"
HF="${HF:-$HOME/misitio/venv/bin/hf}"

if [ ! -x "$HF" ]; then
    echo "No encuentro el CLI hf en $HF. Define HF=/ruta/al/hf" >&2
    exit 1
fi

echo "== Creando el Space Docker $HF_USER/$NOMBRE (si no existe)"
CODIGO="$(curl -sS -o /dev/null -w '%{http_code}' \
    -X POST \
    -H "Authorization: Bearer $HF_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"$NOMBRE\",\"type\":\"space\",\"sdk\":\"docker\",\"private\":false}" \
    "https://huggingface.co/api/repos/create")"
case "$CODIGO" in
    200|409) ;;
    *) echo "No se pudo crear el Space (HTTP $CODIGO). Revisa el token y sus permisos." >&2; exit 1 ;;
esac

echo "== Subiendo servidor/ (app.py, Dockerfile, requirements.txt, README.md)"
"$HF" upload "$HF_USER/$NOMBRE" "$SERVIDOR" . \
    --repo-type space \
    --delete "*" \
    --exclude "__pycache__/*" \
    --exclude "*.pyc" \
    --commit-message "Despliega proxy de visión CalcResp UCIP" \
    --token "$HF_TOKEN" 2>&1 | sed "s#${HF_TOKEN}#***#g"

echo "== Configurando secreto HF_TOKEN y variable VISION_MODEL"
# --secrets HF_TOKEN lee el valor del entorno, sin escribirlo en el historial.
HF_TOKEN="$HF_TOKEN" "$HF" spaces secrets add "$HF_USER/$NOMBRE" -s HF_TOKEN --token "$HF_TOKEN" >/dev/null 2>&1
"$HF" spaces variables add "$HF_USER/$NOMBRE" -e "VISION_MODEL=$VISION_MODEL" --token "$HF_TOKEN" >/dev/null 2>&1

USUARIO="$(printf '%s' "$HF_USER" | tr '[:upper:]_' '[:lower:]-')"
SLUG="$(printf '%s' "$NOMBRE" | tr '[:upper:]_' '[:lower:]-')"
ENDPOINT="https://$USUARIO-$SLUG.hf.space"

echo "== Esperando a que el Space arranque (puede tardar 1-3 min)"
if ! "$HF" spaces wait "$HF_USER/$NOMBRE" --timeout 4m --token "$HF_TOKEN" 2>&1 | sed "s#${HF_TOKEN}#***#g"; then
    echo "El Space no llegó a RUNNING. Revisa:  $HF spaces logs $HF_USER/$NOMBRE" >&2
    exit 1
fi

echo "== Comprobando /salud"
for intento in 1 2 3 4 5 6; do
    RESPUESTA="$(curl --max-time 20 -s "$ENDPOINT/salud" || true)"
    if printf '%s' "$RESPUESTA" | grep -q '"ok":true'; then
        echo "$RESPUESTA"
        break
    fi
    if [ "$intento" -eq 6 ]; then
        echo "El endpoint aún no responde como se espera: $RESPUESTA" >&2
        exit 1
    fi
    sleep 10
done

echo
echo "Space:    https://huggingface.co/spaces/$HF_USER/$NOMBRE"
echo "Endpoint: $ENDPOINT"
echo
echo "Paso final en la PWA:"
echo "  En index.html cambia:"
echo "  <meta name=\"calcresp-vision-endpoint\" content=\"$ENDPOINT\">"
echo "  y publica de nuevo en GitHub Pages."
