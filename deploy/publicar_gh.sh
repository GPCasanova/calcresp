#!/usr/bin/env bash
# Publica CalcResp en GitHub Pages (HTTPS, instalable como PWA).
#
# Requiere:
#   GH_TOKEN  token con permiso repo (y workflow si aplica)
#   GH_USER   usuario de GitHub
#
# Opcional:
#   REPO      nombre del repositorio (por defecto: calcresp)
set -euo pipefail

: "${GH_TOKEN:?Falta GH_TOKEN}"
: "${GH_USER:?Falta GH_USER}"

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$DIR/.." && pwd)"
REPO="${REPO:-calcresp}"
API="https://api.github.com"

echo "== Creando el repositorio $GH_USER/$REPO (si no existe)"
CODIGO="$(curl -sS -o /dev/null -w '%{http_code}' \
    -X POST \
    -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    -d "{\"name\":\"$REPO\",\"private\":false,\"auto_init\":false}" \
    "$API/user/repos")"
case "$CODIGO" in
    201|422) ;;
    *) echo "No se pudo crear el repositorio (HTTP $CODIGO)" >&2; exit 1 ;;
esac

echo "== Subiendo código a la rama main"
cd "$RAIZ"
REMOTE="https://x-access-token:$GH_TOKEN@github.com/$GH_USER/$REPO.git"
if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "$REMOTE"
else
    git remote add origin "$REMOTE"
fi
# Nunca mostrar el token en la salida ni dejar la URL con credenciales en .git/config.
git push -u origin HEAD:main 2>&1 | sed "s#${GH_TOKEN}#***#g"
git remote set-url origin "https://github.com/$GH_USER/$REPO.git"

echo "== Activando GitHub Pages (rama main, raíz)"
CODIGO="$(curl -sS -o /dev/null -w '%{http_code}' \
    -X POST \
    -H "Authorization: Bearer $GH_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    -d '{"source":{"branch":"main","path":"/"}}' \
    "$API/repos/$GH_USER/$REPO/pages")"
case "$CODIGO" in
    201|409) ;;
    *) echo "No se pudo activar Pages (HTTP $CODIGO)" >&2; exit 1 ;;
esac

echo
echo "URL: https://$GH_USER.github.io/$REPO/"
echo "Puede tardar 1-2 minutos en quedar disponible."
echo "Ábrela en Chrome del teléfono y elige: menú -> Instalar aplicación."
