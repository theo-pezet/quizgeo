"""Inventory of the mobile app's Python subject (read-only; Forge lot A).

Reads src/content/units.ts, src/content/worlds.ts, src/data/*.json exactly as
the app composes them (card slices resolved in deck order, extra units,
hand-written and code exercises), and writes a JSON snapshot for review.
It never writes to src/. Run from the repository root:

    python3 academy/tools/mobile_python_inventory.py curriculum/inventory/mobile-python.json
"""
import json, re, sys, hashlib
from collections import Counter, defaultdict

ROOT = "."
units_ts = open(f"{ROOT}/src/content/units.ts", encoding="utf-8").read()
worlds_ts = open(f"{ROOT}/src/content/worlds.ts", encoding="utf-8").read()
deck = json.load(open(f"{ROOT}/src/data/deck.json", encoding="utf-8"))["cards"]
manual_cards = json.load(open(f"{ROOT}/src/data/cards.manual.json", encoding="utf-8"))
manual_cards = manual_cards["cards"] if isinstance(manual_cards, dict) else manual_cards
extra = json.load(open(f"{ROOT}/src/data/units.extra.json", encoding="utf-8"))["units"]
manual_ex = json.load(open(f"{ROOT}/src/data/exercises.manual.json", encoding="utf-8"))["exercises"]
code_ex = json.load(open(f"{ROOT}/src/data/code.extra.json", encoding="utf-8"))["exercises"]

# Same order as the app's localizedCards(): deck, manual cards, extra units' cards.
ordered = deck + manual_cards + [c for u in extra for c in u["cards"]]
all_cards = {c["id"]: c for c in ordered}

# Core units (units.ts), python only.
core = []
for line in units_ts.splitlines():
    m = re.search(r"\{ id: '([^']+)', subjectId: 'python', title: '((?:[^'\\]|\\.)*)', description: '((?:[^'\\]|\\.)*)', cards: (.*) \},?$", line)
    if not m:
        continue
    uid, title, desc, cards_src = m.groups()
    ids = []
    for topic, a, b in re.findall(r"slice\('([^']+)', (\d+), (\d+)\)", cards_src):
        topic_cards = [c for c in ordered if c["subject"] == "python" and c["topic"] == topic]
        ids += [c["id"] for c in topic_cards[int(a):int(b)]]
    ids += re.findall(r"'(python-[^']+)'", cards_src) if cards_src.startswith("[") else []
    core.append({"id": uid, "title": title.replace("\\'", "'"), "description": desc.replace("\\'", "'"), "cardIds": ids, "source": "src/content/units.ts"})

ext = [{"id": u["unit"]["id"], "title": u["unit"]["title"], "description": u["unit"]["description"], "cardIds": u["unit"]["cardIds"], "source": "src/data/units.extra.json", "topic": u["unit"]["topic"]} for u in extra if u["unit"]["subjectId"] == "python"]
ext_ex = [dict(e, unitId=u["unit"]["id"]) for u in extra if u["unit"]["subjectId"] == "python" for e in u["exercises"]]

# Worlds (order of the path).
worlds = []
for m in re.finditer(r"w\('python', (\d+), '[^']*', '[^']*', '([^']+)', '([^']+)', \[([^\]]*)\]", worlds_ts):
    n, title, tag, body = m.groups()
    worlds.append({"world": int(n), "title": title, "tagline": tag, "units": re.findall(r"'([^']+)'", body)})

units = {u["id"]: u for u in core + ext}
# Extra units join their world after the listed ones (worlds.ts, EXTRA_UNIT_WORLDS).
for u in extra:
    if u["unit"]["subjectId"] != "python":
        continue
    n = int(u["unit"]["world"].split("-w")[1])
    w = next(w for w in worlds if w["world"] == n)
    if u["unit"]["id"] not in w["units"]:
        w["units"].append(u["unit"]["id"])
exercises = [e for e in manual_ex + code_ex + ext_ex if e.get("unitId") in units]
by_unit = defaultdict(list)
for e in exercises:
    by_unit[e["unitId"]].append(e)

out_units = []
order = [uid for w in worlds for uid in w["units"]]
for uid in order + [u for u in units if u not in order]:
    u = units[uid]
    ex = by_unit[uid]
    kinds = Counter(e["kind"] for e in ex)
    code_langs = Counter((e.get("code") or {}).get("lang") or e.get("lang") for e in ex if e.get("code") or e.get("lang"))
    out_units.append({
        "id": uid,
        "world": next((w["world"] for w in worlds if uid in w["units"]), None),
        "title": u["title"],
        "description": u["description"],
        "source": u["source"],
        "cards": [{"id": c, "term": all_cards[c]["term"], "topic": all_cards[c]["topic"], "level": all_cards[c].get("level")} for c in u["cardIds"] if c in all_cards],
        "missingCards": [c for c in u["cardIds"] if c not in all_cards],
        "exercises": [{"key": e["key"], "kind": e["kind"], "priority": bool(e.get("priority")), "readsCode": bool(e.get("code") or e.get("lines") or e.get("tokens")), "hasOutput": bool(e.get("output"))} for e in ex],
        "exerciseKinds": dict(kinds),
        "codeLanguages": {k: v for k, v in code_langs.items() if k},
    })

snapshot = {
    "generatedBy": "academy/tools/mobile_python_inventory.py",
    "readOnlyFrom": ["src/content/units.ts", "src/content/worlds.ts", "src/data/deck.json", "src/data/cards.manual.json", "src/data/units.extra.json", "src/data/exercises.manual.json", "src/data/code.extra.json"],
    "sourceHash": hashlib.sha256((units_ts + worlds_ts + json.dumps(extra, sort_keys=True) + json.dumps(manual_ex, sort_keys=True) + json.dumps(code_ex, sort_keys=True)).encode()).hexdigest()[:16],
    "worlds": worlds,
    "units": out_units,
    "totals": {
        "units": len(out_units),
        "cards": sum(len(u["cards"]) for u in out_units),
        "exercises": sum(len(u["exercises"]) for u in out_units),
        "exercisesReadingCode": sum(e["readsCode"] for u in out_units for e in u["exercises"]),
        "kinds": dict(Counter(e["kind"] for u in out_units for e in u["exercises"])),
    },
}
with open(sys.argv[1], "w", encoding="utf-8") as f:
    json.dump(snapshot, f, ensure_ascii=False, indent=1)
    f.write("\n")
print(json.dumps(snapshot["totals"]), [ (u["id"], len(u["cards"]), len(u["exercises"])) for u in out_units])
