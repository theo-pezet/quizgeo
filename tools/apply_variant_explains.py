#!/usr/bin/env python3
"""
Écrit les explications propres des variantes rédigées
(tools/review/variant_explains.json : "<clé>#<n° de variante>" → texte)
dans les fichiers que l'app charge (src/data/*.json) et, pour les unités qui
en ont une, dans leur source tools/units/<dossier>/<unité>.json, pour que
tools/integrate_units.py ne les efface pas au prochain passage.

    python3 tools/apply_variant_explains.py

Idempotent : relancer le script réécrit les mêmes textes. Chaque fichier
garde son format d'origine (compact, indentation, retour final).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OVERLAY = ROOT / "tools/review/variant_explains.json"
DATA = [ROOT / "src/data/exercises.manual.json", ROOT / "src/data/code.extra.json"]
UNITS = ROOT / "src/data/units.extra.json"
SOURCES = ROOT / "tools/units"
INHERITED = ROOT / "src/content/__tests__/variants-inherited.json"
DASH = re.compile("[—–]")


def dumps_like(raw: str, data) -> str:
    """Resérialise `data` dans le même format que `raw`."""
    nl = "\n" if raw.endswith("\n") else ""
    options = [
        dict(separators=(",", ":")),
        dict(),
        dict(indent=1),
        dict(indent=2),
    ]
    original = json.loads(raw)
    for opt in options:
        if json.dumps(original, ensure_ascii=False, **opt) + nl == raw:
            return json.dumps(data, ensure_ascii=False, **opt) + nl
    raise SystemExit("format JSON non reconnu")


def load(path: Path):
    raw = path.read_text(encoding="utf-8")
    return raw, json.loads(raw)


def main():
    overlay: dict[str, str] = json.loads(OVERLAY.read_text(encoding="utf-8"))
    wanted: dict[str, dict[int, str]] = {}
    for ref, text in overlay.items():
        key, n = ref.rsplit("#", 1)
        text = DASH.sub(",", text).strip()
        if not text:
            raise SystemExit(f"{ref} : explication vide")
        wanted.setdefault(key, {})[int(n)] = text

    done: set[str] = set()

    def patch(ex: dict, key: str) -> bool:
        changed = False
        for n, text in wanted.get(key, {}).items():
            variants = ex.get("variants") or []
            if n >= len(variants):
                raise SystemExit(f"{key}#{n} : variante inexistante")
            if variants[n].get("explain") != text:
                variants[n]["explain"] = text
                changed = True
            done.add(f"{key}#{n}")
        return changed

    for path in DATA:
        raw, d = load(path)
        if any([patch(e, e["key"]) for e in d["exercises"]]):
            path.write_text(dumps_like(raw, d), encoding="utf-8")

    raw, d = load(UNITS)
    if any([patch(e, e["key"]) for u in d["units"] for e in u["exercises"]]):
        UNITS.write_text(dumps_like(raw, d), encoding="utf-8")

    # Sources des unités : clé = <unité>:x:<rang à partir de 1>.
    for path in sorted(SOURCES.glob("*/*.json")):
        raw, doc = load(path)
        if not isinstance(doc, dict) or "unit" not in doc:
            continue
        uid = doc["unit"]["id"]
        if any([patch(e, f"{uid}:x:{i}") for i, e in enumerate(doc.get("exercises", []), start=1)]):
            path.write_text(dumps_like(raw, doc), encoding="utf-8")

    missing = sorted(set(overlay) - done)
    if missing:
        raise SystemExit("introuvables : " + ", ".join(missing))

    # La liste des variantes autorisées à hériter ne fait que rétrécir.
    raw = INHERITED.read_text(encoding="utf-8")
    kept = [ref for ref in json.loads(raw) if ref not in overlay]
    INHERITED.write_text(json.dumps(kept, indent=0) + "\n", encoding="utf-8")
    print(f"{len(overlay)} explications appliquées")


if __name__ == "__main__":
    sys.exit(main())
