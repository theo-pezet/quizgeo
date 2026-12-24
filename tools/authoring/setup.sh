#!/bin/bash
# Machine Linux neuve (session cloud) : dépendances du projet, puis Chrome et Firefox pour les mesures.
set -e
cd "$(dirname "$0")/../.."
npm ci & deps=$!
AIDE="voir docs/CHAPITRES-EXPERTS.md, « Dans le cloud »"
command -v google-chrome chromium >/dev/null || npx --yes playwright@latest install --with-deps chromium || echo "Chrome non installé : $AIDE"
# Firefox vient de conda-forge : le réseau du cloud bloque le téléchargement de Playwright
F=~/.cache/firefox-conda
if [ ! -x $F/bin/geckodriver ]; then
  T=$(mktemp -d)
  { curl -fsSL https://conda.anaconda.org/conda-forge/linux-64/micromamba-2.10.0-1.tar.bz2 -o $T/m.tar.bz2 \
    && tar xjf $T/m.tar.bz2 -C $T bin/micromamba \
    && MAMBA_ROOT_PREFIX=$T/racine $T/bin/micromamba create -y -q -p $F -c conda-forge --override-channels firefox geckodriver; } \
    || echo "Firefox non installé : $AIDE"
  rm -rf "$T"
fi
wait $deps
