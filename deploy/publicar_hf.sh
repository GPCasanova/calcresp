#!/usr/bin/env bash
# Publica CalcResp como Space estático de Hugging Face (HTTPS, instalable como PWA).
#
# Requiere:
#   HF_TOKEN  token con permiso de escritura
#   HF_USER   usuario de Hugging Face
#
# Opcional:
#   NOMBRE    nombre del Space (por defecto: calcresp)
#   HF        ruta al CLI de Hugging Face (por defecto: ~/misitio/venv/bin/hf)
set -euo pipefail

: "${HF_TOKEN:?Falta HF_TOKEN}"
: "${HF_USER:?Falta HF_USER}"

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$DIR/.." && pwd)"
NOMBRE="${NOMBRE:-calcresp}"
HF="${HF:-$HOME/misitio/venv/bin/hf}"
DIST="$RAIZ/dist"

if [ ! -x "$HF" ]; then
    echo "No encuentro el CLI hf en $HF. Define HF=/ruta/al/hf" >&2
    exit 1
fi

echo "== Preparando carpeta de publicación"
mkdir -p "$DIST/iconos"
cp "$RAIZ"/index.html "$RAIZ"/styles.css "$RAIZ"/app.js "$RAIZ"/formulas.js \
   "$RAIZ"/referencias.js "$RAIZ"/manifest.webmanifest "$RAIZ"/sw.js "$DIST/"
cp "$RAIZ"/iconos/*.png "$DIST/iconos/"

cat > "$DIST/README.md" <<'EOF'
---
title: CalcResp UCIP
emoji: "\U0001FAC1"
colorFrom: blue
colorTo: green
sdk: static
pinned: false
---

Calculadoras de fisiología respiratoria y ventilación mecánica para UCIP y
urgencias pediátricas. Funciona sin conexión.
EOF

echo "== Creando el Space (si no existe)"
CODIGO="$(curl -sS -o /dev/null -w '%{http_code}' \
    -X POST \
    -H "Authorization: Bearer $HF_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"$NOMBRE\",\"type\":\"space\",\"sdk\":\"static\",\"private\":false}" \
    "https://huggingface.co/api/repos/create")"
case "$CODIGO" in
    200|409) ;;
    *) echo "No se pudo crear el Space (HTTP $CODIGO)" >&2; exit 1 ;;
esac

echo "== Subiendo archivos"
HF_TOKEN="$HF_TOKEN" "$HF" upload "$HF_USER/$NOMBRE" "$DIST" . \
    --repo-type space \
    --delete "*" \
    --commit-message "Publica CalcResp UCIP"

USUARIO="$(printf '%s' "$HF_USER" | tr '[:upper:]_' '[:lower:]-')"
SLUG="$(printf '%s' "$NOMBRE" | tr '[:upper:]_' '[:lower:]-')"
echo
echo "Space: https://huggingface.co/spaces/$HF_USER/$NOMBRE"
echo "URL:   https://$USUARIO-$SLUG.static.hf.space"
echo "Abre esa URL en Chrome del teléfono y elige: menú -> Instalar aplicación."
