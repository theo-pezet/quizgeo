#!/bin/bash
# integrate.sh <unité…> : intègre les JSON de tools/units/web-expert et liste les paires de cartes à relire
set -e
E=dist/authoring; mkdir -p $E; export PYTHONUTF8=1
PY=$(command -v python3 || command -v python); $PY -c '' 2>/dev/null || PY=python
for u in "$@"; do $PY tools/integrate_units.py tools/units/web-expert/$u.json | tail -1; done
EXPORT_CONTENT_DIR=$PWD/$E npx jest src/content/__tests__/export.test.ts --coverage=false --silent 2>&1 | grep "Tests:"
$PY tools/build_confusables.py $E > /dev/null
$PY tools/authoring/pairs.py $E "$@"
