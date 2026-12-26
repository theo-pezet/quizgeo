// Can a search engine find this page? Other right ways of writing pass. Solutions, starters
// and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SEO_STEPS } from "./content/seo-steps.mjs";
import { exerciseById } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const OTHERS = {
  robots: [
    `def allowed(rules, path):\n    speak = [(len(start), word == "allow") for word, start in rules if path.startswith(start)]\n    return max(speak)[1] if speak else True`,
    `def allowed(rules, path):\n    for word, start in sorted(rules, key=lambda r: (-len(r[1]), r[0])):\n        if path[:len(start)] == start:\n            return word == "allow"\n    return True`,
  ],
  sitemap: [
    `def compare(listed, pages):\n    good = []\n    for p in pages:\n        if p["status"] == 200 and p["noindex"] is False:\n            good.append(p["url"])\n    return [sorted(u for u in good if u not in listed), sorted({u for u in listed if u not in good})]`,
  ],
  languages: [
    `CODES = {"en", "fr", "de", "en-GB", "x-default"}\ndef language_problems(pages):\n    found = set()\n    for a in pages:\n        others = set(pages[a].values())\n        if a not in others:\n            found.add(a + ": does not list itself")\n        for code in set(pages[a]) - CODES:\n            found.add(a + ": unknown code " + code)\n        for b in others - {a}:\n            if b not in pages:\n                found.add(f"{a}: {b} was not found")\n            elif a not in pages[b].values():\n                found.add(f"{a}: {b} does not link back")\n    return sorted(found)`,
  ],
  moved: [
    `def arrive(moves, address, seen=()):\n    if address in seen:\n        return None, len(seen)\n    if address not in moves:\n        return address, len(seen)\n    return arrive(moves, moves[address], seen + (address,))\n\ndef shorten(moves):\n    return {old: arrive(moves, old)[0] for old in moves if arrive(moves, old)[0]}`,
  ],
  "slow-page": [
    `def seconds(files, megabits):\n    kilobits = 0\n    for f in files:\n        kilobits += f["kb"] * 8\n    return round(kilobits / (megabits * 1000), 3)\n\ndef too_large(files, shown):\n    out = []\n    for f in files:\n        if f.get("width") and f["width"] > 2 * shown[f["name"]]:\n            share = 4 * shown[f["name"]] ** 2 / f["width"] ** 2\n            out.append([f["name"], round(f["kb"] * (1 - share), 2)])\n    out.sort(key=lambda p: -p[1])\n    return out`,
  ],
  intent: [
    `LEARN = {"how", "what", "why", "which", "clean", "repair", "ideas"}\nBUY = {"buy", "price", "cheap", "delivery", "sale"}\n\ndef intent(search):\n    words = [w.casefold() for w in search.split()]\n    if "harbor" in words:\n        return "the shop"\n    for w in words:\n        if w in LEARN:\n            return "learn"\n    for w in words:\n        if w in BUY:\n            return "buy"\n    return "not clear"\n\ndef by_intent(rows):\n    return {name: sum(n for s, n in rows if intent(s) == name) for name in ["buy", "learn", "not clear", "the shop"]}`,
  ],
  rivals: [
    `from collections import defaultdict\ndef rivals(rows, share=20):\n    seen = defaultdict(lambda: defaultdict(lambda: [0, 0]))\n    for r in rows:\n        cell = seen[r["search"]][r["page"]]\n        cell[0] += r["shown"]\n        cell[1] += r["clicks"]\n    out = {}\n    for search in sorted(seen):\n        total = sum(c[0] for c in seen[search].values())\n        keep = sorted(p for p, c in seen[search].items() if c[0] / total >= share / 100)\n        keep.sort(key=lambda p: seen[search][p][1], reverse=True)\n        if len(keep) >= 2:\n            out[search] = keep\n    return out`,
  ],
  "links-in": [
    `from urllib.parse import urlsplit\n\ndef site_of(address):\n    name = urlsplit(address).hostname\n    return name[4:] if name.startswith("www.") else name\n\ndef worth_repairing(links, alive):\n    pairs = {(l["to"], site_of(l["from"])) for l in links if l["to"] not in alive and not {"nofollow", "ugc", "sponsored"} & set(l["rel"].split())}\n    pages = [page for page, _ in pairs]\n    return sorted({(p, pages.count(p)) for p in pages}, key=lambda x: (len(links) - x[1], x[0]))`,
  ],
  "why-hidden": [
    `def why_hidden(page, blocked):\n    if page["path"].startswith(tuple(blocked)):\n        return "blocked by robots.txt"\n    if page["status"] != 200:\n        return "status " + str(page["status"])\n    if "noindex" in page and page["noindex"]:\n        return "noindex"\n    if page.get("canonical", page["path"]) not in (page["path"], None, ""):\n        return "the page names " + page["canonical"] + " instead"`,
  ],
};

test("the closed site of the first activity really closes the lamps", () => {
  assert.match(exerciseById["py9.robots"].instructions[0], /wrote only \/la/);
  assert.match(exerciseById["py9.robots"].starter, /Disallow: \/la\n/);
});

test("the page of the title really takes about eight seconds", () => {
  const kb = [...exerciseById["py9.slow-page"].starter.matchAll(/"kb": (\d+)/g)].reduce((n, m) => n + +m[1], 0);
  assert.equal(Math.round((kb * 8) / 4000), 8);
});

test("other right ways of writing pass", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const { id } of SEO_STEPS) for (const code of OTHERS[id.slice(4)]) for (const seed of [1, 7, 99, 12345, 777, 31]) {
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, exerciseById[id].tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${id}\n${code}`);
  }
});
