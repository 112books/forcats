#!/usr/bin/env bash
# publica.sh — Puja l'app Forçats (fitxers estàtics) a un servidor per rsync.
#
# Ús:
#   eines/publica.sh usuari@host:/ruta/al/directori            # publica
#   eines/publica.sh usuari@host:/ruta/al/directori --dry-run  # només mostra què faria
#
# Només envia el que cal per fer servir l'app (index.html, estil.css,
# manifest.json, sw.js, favicon.ico, js/ i icones/). No puja .git, eines/,
# docs/, les proves ni el README.

set -euo pipefail

DEST="${1:-}"
MODE="${2:-}"

if [ -z "$DEST" ] || [ "$DEST" = "-h" ] || [ "$DEST" = "--help" ]; then
  sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'
  exit 2
fi

ARREL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SSH_ORDRE="ssh -o ConnectTimeout=20 -o ServerAliveInterval=30"

OPCIONS=(-rlz --no-times --no-perms --ignore-errors -e "$SSH_ORDRE" --exclude='.DS_Store')
if [ "$MODE" = "--dry-run" ]; then
  OPCIONS+=(--dry-run --itemize-changes)
fi

for f in index.html estil.css manifest.json sw.js favicon.ico; do
  if [ -f "$ARREL/$f" ]; then
    rsync "${OPCIONS[@]}" "$ARREL/$f" "$DEST/"
  fi
done

# Els dos directoris es sincronitzen amb --delete: el repo és la font, i el que
# ja no hi és no ha de quedar penjat al servidor.
OPCIONS+=(--delete)
rsync "${OPCIONS[@]}" "$ARREL/js/" "$DEST/js/"
rsync "${OPCIONS[@]}" "$ARREL/icones/" "$DEST/icones/"

if [ "$MODE" = "--dry-run" ]; then
  echo "[dry-run] Cap fitxer enviat."
else
  echo "Publicat a $DEST"
fi
