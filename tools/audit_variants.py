#!/usr/bin/env python3
"""
Audit des variantes rédigées : repère celles dont l'explication héritée de
l'originale ne colle pas à ce que la variante a montré.

Une variante sans `explain` affiche l'explication de la question d'origine
(src/game/variants.ts). C'est juste quand la variante garde le même cas ;
c'est faux quand elle change de chiffres, de code ou d'exemple.

Règle : un « élément » (nombre, texte entre guillemets, mot de code, mot
significatif) cité dans l'explication d'origine ET présent dans l'énoncé,
les choix ou le code de l'originale, mais absent de la variante, signale
une incohérence probable.

    python3 tools/audit_variants.py            # résumé
    python3 tools/audit_variants.py --list     # une ligne par variante signalée
    python3 tools/audit_variants.py --json out.json
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = [
    ROOT / "src/data/exercises.manual.json",
    ROOT / "src/data/code.extra.json",
]
UNITS = ROOT / "src/data/units.extra.json"

STOP = set(
    """the a an and or of to in on at for by with from is are was were be been it its this that these those
    not no but if then than as into out up down so too very can will would should could may might must
    your you they them their there here what which who whom when where why how all any each every some
    more most less least other another such only own same just also both either neither one two three
    four five use used uses using make makes made get gets got do does did done has have had page code
    value values line lines number numbers text word words name names answer answers right wrong true false
    first second last new old""".split()
)

TOKEN = re.compile(r"\"[^\"]{1,40}\"|'[^']{1,40}'|</?[A-Za-z][A-Za-z0-9]*>|\.[A-Za-z_][A-Za-z0-9_]*\(?\)?|\d+(?:[.,]\d+)?|[A-Za-z_][A-Za-z0-9_.$#-]*\(?\)?|[<>=!%+*/&|]{1,3}")


# Élément « fort » : chiffre, guillemet, symbole de code, balise, sélecteur ou nom en snake_case. Une explication qui
# cite un tel élément absent de la variante est fausse à coup sûr ; un simple
# mot absent peut n'être qu'une reformulation.
STRONG = re.compile(r"[0-9\"'()<>=!%+*/&|]|^\.|[a-z0-9]_[a-z0-9]")


def norm(t: str) -> str:
    return t.strip().lower()


def tokens(text: str) -> set[str]:
    out = set()
    for m in TOKEN.findall(text or ""):
        t = norm(m)
        if t.isalpha() and (len(t) < 4 or t in STOP):
            continue
        out.add(t)
        # « "blue" » compte aussi comme « blue »
        if t[:1] in "\"'" and len(t) > 2:
            out.add(t[1:-1])
    return out


def surface(q: dict) -> str:
    parts = [q.get("prompt", "")]
    parts += q.get("choices", []) or []
    if q.get("code"):
        parts.append(q["code"].get("src", ""))
    if q.get("output"):
        parts.append(str(q["output"]))
    return "\n".join(parts)


def exercises():
    for f in FILES:
        for e in json.loads(f.read_text())["exercises"]:
            yield f.name, e
    for u in json.loads(UNITS.read_text())["units"]:
        for e in u.get("exercises", []):
            yield UNITS.name, e


def audit():
    total = missing = 0
    flagged = []
    for src, e in exercises():
        for i, v in enumerate(e.get("variants") or []):
            total += 1
            if v.get("explain"):
                continue
            missing += 1
            exp = tokens(e.get("explain", ""))
            orig = tokens(surface(e))
            var = tokens(surface(v))
            # Pour un vrai/faux, l'énoncé est le seul support.
            stale = sorted(t for t in exp & orig if t not in var and not any(t in w for w in var))
            # Le code de la variante remplace celui de l'originale : toute valeur de code citée compte.
            if stale:
                strong = any(STRONG.search(t) for t in stale)
                flagged.append({"file": src, "key": e["key"], "variant": i, "stale": stale, "strong": strong})
    return total, missing, flagged


def main():
    total, missing, flagged = audit()
    keys = {f["key"] for f in flagged}
    strong = [f for f in flagged if f["strong"]]
    print(f"variantes rédigées : {total}, sans explication propre : {missing}")
    print(f"signalées (explication héritée qui cite autre chose) : {len(flagged)} sur {len(keys)} questions")
    print(f"  dont manifestes (chiffre, code ou texte cité absent) : {len(strong)}")
    if "--strong" in sys.argv:
        flagged = strong
    if "--list" in sys.argv:
        for f in flagged:
            print(f"{f['key']}#{f['variant']}\t{', '.join(f['stale'][:6])}")
    if "--json" in sys.argv:
        out = Path(sys.argv[sys.argv.index("--json") + 1])
        out.write_text(json.dumps(flagged, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
