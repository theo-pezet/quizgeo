#!/usr/bin/env bash
# Puts the Pyodide runtime (official npm package, integrity checked by npm)
# into academy/python-runner/pyodide/ — git-ignored, 13.5 MB. Needed to run
# the Python workspace locally, its browser tests and its content tests.
set -euo pipefail
VERSION="314.0.8"
DEST="$(cd "$(dirname "$0")" && pwd)/pyodide"
[ -f "$DEST/pyodide.asm.wasm" ] && grep -q "\"$VERSION\"" "$DEST/package.json" 2>/dev/null && { echo "Pyodide $VERSION already here."; exit 0; }
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
(cd "$TMP" && npm pack --silent "pyodide@$VERSION" >/dev/null && tar xzf "pyodide-$VERSION.tgz")
mkdir -p "$DEST"
cp "$TMP"/package/{package.json,pyodide.mjs,pyodide.asm.mjs,pyodide.asm.wasm,python_stdlib.zip,pyodide-lock.json} "$DEST/"
echo "Pyodide $VERSION in $DEST ($(du -sh "$DEST" | cut -f1))"
