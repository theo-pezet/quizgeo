#!/usr/bin/env bash
# Fetches the Pyodide runtime for the prototype into runner/pyodide/ (not
# committed). Core: the official npm package (integrity checked by npm).
# FULL=1 also fetches the official release archive from GitHub to get the
# scientific packages (numpy, pandas, matplotlib, scipy and dependencies);
# each wheel is checked against the sha256 in pyodide-lock.json.
set -euo pipefail
VERSION="${PYODIDE_VERSION:-314.0.8}"
HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="$HERE/runner/pyodide"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$DEST"
(cd "$TMP" && npm pack "pyodide@$VERSION" >/dev/null && tar xzf "pyodide-$VERSION.tgz")
cp "$TMP"/package/{pyodide.mjs,pyodide.asm.mjs,pyodide.asm.wasm,python_stdlib.zip,pyodide-lock.json} "$DEST/"
echo "core: $(du -sh "$DEST" | cut -f1)"
if [ "${FULL:-0}" = "1" ]; then
  URL="https://github.com/pyodide/pyodide/releases/download/$VERSION/pyodide-$VERSION.tar.bz2"
  curl -fL --retry 3 -o "$TMP/full.tar.bz2" "$URL"
  mkdir -p "$TMP/full" && tar xjf "$TMP/full.tar.bz2" -C "$TMP/full"
  python3 - "$TMP/full" "$DEST" <<'PY'
import hashlib, json, shutil, sys, pathlib
src = next(pathlib.Path(sys.argv[1]).glob("*/pyodide-lock.json")).parent
dest = pathlib.Path(sys.argv[2])
lock = json.load(open(dest / "pyodide-lock.json"))["packages"]
want, todo = set(), ["numpy", "pandas", "matplotlib", "scipy", "micropip"]
while todo:
    p = todo.pop()
    if p not in want:
        want.add(p); todo += lock[p]["depends"]
for p in sorted(want):
    f = src / lock[p]["file_name"]
    if hashlib.sha256(f.read_bytes()).hexdigest() != lock[p]["sha256"]:
        sys.exit(f"sha256 mismatch: {f.name}")
    shutil.copy(f, dest / f.name)
    print(f"{p}: {f.stat().st_size/1e6:.1f} MB")
PY
fi
