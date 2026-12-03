#!/usr/bin/env bash
# Genera un .zip limpio (sin node_modules, dist, .env ni .git) para entregar.
# Uso:  npm run empaquetar        (o)   bash scripts/empaquetar.sh
set -euo pipefail
cd "$(dirname "$0")/.."

NOMBRE="arbol-de-problemas-$(date +%Y%m%d-%H%M)"
SALIDA="entrega/${NOMBRE}.zip"
mkdir -p entrega
rm -f "$SALIDA"

command -v zip >/dev/null || { echo "Falta 'zip' (en Windows use scripts/empaquetar.ps1)"; exit 1; }

zip -r -q "$SALIDA" . \
  -x "node_modules/*" "*/node_modules/*" \
     "dist/*" "entrega/*" ".git/*" ".vercel/*" \
     ".env" ".env.*" "!.env.example" \
     "*.zip" "*.tsbuildinfo" ".DS_Store" "*/.DS_Store"
# .env.example sí se incluye
zip -q "$SALIDA" .env.example

echo "✔ Paquete creado: $SALIDA ($(du -h "$SALIDA" | cut -f1))"
echo "Contenido (primeros niveles):"
unzip -Z1 "$SALIDA" | awk -F/ '{print $1}' | sort -u
