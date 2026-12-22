#!/usr/bin/env python3
"""
Applique des corrections de choix de réponse aux exercices écrits à la main.

    python3 tools/review/apply_fixes.py corrections.txt [autres.txt…]

Une correction par ligne (« # » en début de ligne : commentaire) :

    <clé>|<rang du choix>|<nouveau texte>          la question d'origine
    <clé>#<n>|<rang du choix>|<nouveau texte>      sa variante n (à partir de 0)
    <clé>/<n>|<rang du choix>|<nouveau texte>      l'étape n d'un cas (à partir de 0)

Les fichiers de l'app (src/data) ET les sources (tools/units) sont mis à jour,
pour qu'un nouvel import n'annule pas la correction. Tout est vérifié avant la
première écriture : une seule ligne fausse et rien n'est modifié.
Lancer ensuite : npm run content:check
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src" / "data"
FORMATS = [{"indent": 1}, {"indent": 2}, {"separators": (",", ":")}, {}]


class Doc:
    """Un fichier JSON réécrit dans sa mise en forme d'origine."""

    def __init__(self, path: Path):
        self.path = path
        raw = path.read_bytes().decode("utf-8")
        self.crlf = "\r\n" in raw
        raw = raw.replace("\r\n", "\n")
        self.data = json.loads(raw)
        self.end = "\n" if raw.endswith("\n") else ""
        self.format = next((f for f in FORMATS if json.dumps(self.data, ensure_ascii=False, **f) + self.end == raw), None)
        if self.format is None:
            raise SystemExit(f"{path} : mise en forme JSON inconnue")

    def save(self) -> None:
        out = json.dumps(self.data, ensure_ascii=False, **self.format) + self.end
        self.path.write_bytes((out.replace("\n", "\r\n") if self.crlf else out).encode("utf-8"))


def index_exercises() -> tuple[dict[str, list[tuple[Doc, dict]]], list[Doc]]:
    found: dict[str, list[tuple[Doc, dict]]] = {}
    docs = []
    for name in ("exercises.manual.json", "code.extra.json", "units.extra.json"):
        doc = Doc(DATA / name)
        docs.append(doc)
        for holder in doc.data.get("units", [doc.data]):
            for e in holder["exercises"]:
                found.setdefault(e["key"], []).append((doc, e))
    for path in sorted((ROOT / "tools" / "units").rglob("*.json")):
        doc = Doc(path)
        docs.append(doc)
        for i, e in enumerate(doc.data["exercises"], start=1):
            found.setdefault(f"{doc.data['unit']['id']}:x:{i}", []).append((doc, e))
    return found, docs


def main(paths: list[str]) -> None:
    found, docs = index_exercises()
    touched, errors, count = set(), [], 0
    for path in paths:
        for n, line in enumerate(Path(path).read_text(encoding="utf-8").splitlines(), start=1):
            if not line.strip() or line.startswith("#"):
                continue
            where = f"{path}:{n}"
            m = re.fullmatch(r"([a-z0-9-]+:[xwc]:\d+)(?:([#/])(\d+))?\|(\d)\|(.+)", line.strip())
            if not m or m[1] not in found:
                errors.append(f"{where} : ligne illisible ou clé inconnue : {line[:60]}")
                continue
            key, part, rank, choice, text = m[1], m[2], int(m[3] or 0), int(m[4]), m[5].strip()
            if "—" in text or "`" in text:
                errors.append(f"{where} : tiret cadratin ou backtick")
                continue
            for doc, e in found[key]:
                try:
                    q = e["variants"][rank] if part == "#" else e["steps"][rank] if part == "/" else e
                    choices = q["choices"]
                    old = choices[choice]
                except (KeyError, IndexError):
                    errors.append(f"{where} : {key} n'a pas cette question ou ce choix")
                    break
                if text in choices and text != old:
                    errors.append(f"{where} : choix en double")
                    break
                choices[choice] = {**old, "en": text} if isinstance(old, dict) else text
                touched.add(doc.path)
            count += 1
    if errors:
        raise SystemExit("\n".join(errors) + "\nRien n'a été modifié.")
    for doc in docs:
        if doc.path in touched:
            doc.save()
    print(f"{count} choix corrigés dans {len(touched)} fichiers")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1:])
