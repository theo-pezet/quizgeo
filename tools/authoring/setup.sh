#!/bin/bash
# Machine Linux neuve (session cloud) : dépendances du projet, puis Chrome et Firefox pour les mesures.
set -e
npm ci
npx --yes playwright@latest install --with-deps chromium firefox || echo "Navigateurs non installés : voir docs/CHAPITRES-EXPERTS.md, « Dans le cloud »"
