// Practice project "Which words waste our money?": the figures of the model
// answer, calculated again without Python, then the program itself.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { ADVERT_FIGURES as F, HARBOR_ADVERTS_TEMPLATE as T } from "./content/harbor-adverts.mjs";
import { FACTS } from "../content/mission-advert.mjs";
import { checkPath } from "./projects.mjs";

const lines = readFileSync(new URL("./datasets/harbor-adverts/searches.csv", import.meta.url), "utf8").trim().split("\n").slice(1)
  .map((l) => l.split(",")).map(([search, clicks, spent, orders]) => ({ search, clicks: +clicks, cents: Math.round(spent * 100), orders: +orders, words: new Set(search.toLowerCase().match(/[a-z0-9]+/g)) }));
const add = (rows) => ({ searches: rows.length, clicks: rows.reduce((n, r) => n + r.clicks, 0), spent: rows.reduce((n, r) => n + r.cents, 0) / 100, orders: rows.reduce((n, r) => n + r.orders, 0) });
const all = add(lines), LEAVES = 14.6;
const leaves = (t) => Math.round((t.orders * LEAVES - t.spent) * 100) / 100;

test("the file: clean, after the mission, and not one small search that proves something", () => {
  assert.equal(new Set(lines.map((r) => r.search)).size, lines.length);
  for (const r of lines) assert.ok(r.clicks > 0 && r.cents > 0 && r.orders <= r.clicks && !/harbou?r/i.test(r.search) && r.search !== "cheap lamp", r.search);
  assert.equal(Math.round((FACTS.usual - FACTS.cost) * 100) / 100, LEAVES);
  assert.match(T.files["config.py"], /LAMP_LEAVES = 14\.60 /);
  // The rate of the large search is the one of the mission.
  const wood = lines.find((r) => r.search === "wooden table lamp");
  assert.ok(Math.abs(wood.orders / wood.clicks - FACTS.words.wood.lamps / FACTS.words.wood.clicks) < 0.003);
  // No small search was expected to bring three orders: one by one, nothing can be said.
  const small = lines.filter((r) => r.clicks < 100);
  assert.ok(small.every((r) => (r.clicks * all.orders) / all.clicks < 3));
  assert.deepEqual([lines.length, small.length, add(small).spent, small.filter((r) => !r.orders).length], [F.searches, F.small, F.smallSpent, F.noOrder]);
});

test("the model answer rests on recomputed figures", () => {
  assert.deepEqual([all.clicks, all.spent, all.orders, leaves(all)], [F.clicks, F.spent, F.orders, F.result]);
  const word = (w) => { const { clicks, spent, orders } = add(lines.filter((r) => r.words.has(w))); return { clicks, spent, orders, expected: +((clicks * all.orders) / all.clicks).toFixed(1) }; };
  for (const [w, figures] of Object.entries(F.words)) assert.deepEqual(word(w), figures, w);
  const saved = add(lines.filter((r) => F.blocked.some((w) => r.words.has(w))));
  assert.deepEqual(saved, F.saved);
  assert.equal(Math.round(F.blocked.reduce((n, w) => n + F.words[w].spent, 0) * 100) / 100, F.sum);
  const text = T.model.join(" ");
  for (const w of F.blocked) assert.ok(text.includes(`“${w}”`) && F.words[w].orders === 0 && F.words[w].expected >= 2.5, w);
  const euros = (x) => "€" + Math.round(x), loss = (w) => Math.round(F.words[w].spent - F.words[w].orders * LEAVES);
  for (const part of [`${saved.clicks} clicks cost ${euros(saved.spent)}`, `left ${euros(leaves(all) + saved.spent)} and not ${euros(leaves(all))}`, `you find ${euros(F.sum)}`, `only ${F.words.kids.clicks} clicks`, `${F.words.gift.orders} orders where we expected five`]) assert.ok(text.includes(part), part);
  assert.equal(Math.round((saved.clicks * all.orders) / all.clicks), 20);
  assert.ok(loss("second") >= 36 && loss("second") <= 37 && loss("cheap") >= 35 && loss("cheap") <= 37);
  assert.ok(text.includes(`“bedside” loses ${euros(loss("bedside"))}`));
  assert.ok(lines.filter((r) => r.words.has("free")).every((r) => r.words.has("plans")));
});

test("template: valid paths, nothing given away, its own test data", () => {
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  for (const p of Object.values(T.dataFiles)) assert.ok(existsSync(new URL("./" + p, import.meta.url)), p);
  assert.equal(T.files["adverts/words.py"].match(/raise NotImplementedError/g).length, 3);
  assert.doesNotMatch(T.modelFiles["adverts/words.py"], /NotImplementedError/);
  assert.doesNotMatch(T.files["tests/test_words.py"], /data\/|lamp plans/);
  assert.match(T.files["config.py"], /^BLOCKED = \[\]/m);
  assert.equal(T.grid.length, 8);
  assert.equal(PRACTICE_TEMPLATES[T.id], T);
});

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
test("the program gives these figures; other right ways pass, usual mistakes do not", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const run = (report, chosen = []) => {
    const files = { ...T.files, ...Object.fromEntries(Object.entries(T.dataFiles).map(([p, from]) => [p, readFileSync(new URL("./" + from, import.meta.url), "utf8")])), "adverts/words.py": report, "config.py": T.files["config.py"].replace("BLOCKED = []", "BLOCKED = " + JSON.stringify(chosen)) };
    py.globals.set("files", py.toPy(files));
    return JSON.parse(py.runPython(`
import contextlib, importlib, io, json, os, runpy, shutil, sys
shutil.rmtree("/project", ignore_errors=True)
for path, text in files.items():
    os.makedirs(os.path.dirname("/project/" + path), exist_ok=True)
    open("/project/" + path, "w").write(text)
os.chdir("/project")
sys.path[:] = ["/project"] + [p for p in sys.path if p != "/project"]
for name in [n for n in sys.modules if n in ("config", "main") or n.split(".")[0] in ("adverts", "tests")]:
    del sys.modules[name]
importlib.invalidate_caches()
space = runpy.run_path("tests/test_words.py")
failed = []
for name in [n for n in space if n.startswith("test_")]:
    try:
        space[name]()
    except Exception:
        failed.append(name)
out = io.StringIO()
written = None
with contextlib.redirect_stdout(out):
    try:
        runpy.run_path("main.py", run_name="__main__")
        written = json.load(open("outputs/words.json"))
    except Exception as e:
        print("stopped:", type(e).__name__)
json.dumps({"failed": failed, "out": out.getvalue(), "written": written})`));
  };
  const model = T.modelFiles["adverts/words.py"];
  const start = run(T.files["adverts/words.py"]);
  assert.equal(start.failed.length, 6);
  assert.match(start.out, /stopped: NotImplementedError/);
  const first = run(model);
  assert.deepEqual(first.failed, []);
  assert.match(first.out, /BLOCKED is empty/);
  const { failed, out, written } = run(model, F.blocked);
  assert.deepEqual(failed, []);
  assert.ok(out.includes("77 searches, 4469 clicks, 1337.78 € paid, 105 orders.") && out.includes("leaves 195.22 €") && out.includes("73 searches have fewer than 100 clicks. Together, they cost 717.28 €"), out);
  assert.ok(out.includes("20 searches stopped, 249.03 € not paid, 0 orders lost.") && out.includes("would have left 444.25 €"), out);
  for (const [w, f] of Object.entries(F.words)) {
    const t = written.words.find((x) => x.word === w);
    assert.deepEqual([t.clicks, t.spent, t.orders, t.expected], [f.clicks, f.spent, f.orders, f.expected], w);
    assert.match(out, new RegExp(`  ${w} +\\d+ searches +${f.clicks} clicks`), w + " is on the screen");
  }
  // The README asks to try "wooden": it stops most of the orders.
  assert.match(run(model, ["wooden"]).out, /77 orders lost/);

  const mistakes = [
    ["search.lower()", "search"],
    ['"".join(c if c.isalnum() else " " for c in search.lower())', "search.lower()"],
    ['"".join(c if c.isalnum() else " " for c in search.lower())', '"".join(c for c in search.lower() if c.isalnum() or c == " ")'],
    ['c if c.isalnum() else " "', 'c if c in "abcdefghijklmnopqrstuvwxyz0123456789" else " "'],
    ["return set(text.split())", 'return set(text.split(" "))'],
    ["return set(text.split())", "return text.split()"],
    ['round(sum(row["spent"] for row in rows), 2)', 'round(sum(row["spent"] for row in rows))'],
    ['(-t["spent"], t["word"])', '(t["spent"], t["word"])'],
    ['(-t["spent"], t["word"])', '-t["spent"]'],
    ['(-t["spent"], t["word"])', '(-t["clicks"], t["word"])'],
    ["words = {word.lower() for word in words}", "words = set(words)"],
    ['if split_words(row["search"]) & words', 'if words <= split_words(row["search"])'],
    ['if split_words(row["search"]) & words', 'if any(w in row["search"].lower() for w in words)'],
    ['add([row for row in rows if split_words(row["search"]) & words])', 'add([row for word in words for row in rows if word in split_words(row["search"])])'],
    ['add([row for row in rows if split_words(row["search"]) & words])', 'add([row for row in rows if not split_words(row["search"]) & words])'],
  ];
  for (const [from, to] of mistakes) {
    assert.ok(model.includes(from), from);
    assert.ok(run(model.replace(from, to)).failed.length, "not caught: " + to);
  }
  const other = `import re


def split_words(search):
    return {w for w in re.split(r"[^\\w]|_", search.lower()) if w}


def word_totals(rows):
    totals = {}
    for r in rows:
        for w in split_words(r["search"]):
            t = totals.setdefault(w, {"word": w, "searches": 0, "clicks": 0, "spent": 0, "orders": 0})
            t["searches"] += 1
            for key in ("clicks", "spent", "orders"):
                t[key] += r[key]
    for t in totals.values():
        t["spent"] = round(t["spent"], 2)
    out = sorted(totals.values(), key=lambda t: t["word"])
    out.sort(key=lambda t: t["spent"], reverse=True)
    return out


def blocked(rows, words):
    out = {"searches": 0, "clicks": 0, "spent": 0, "orders": 0}
    for r in rows:
        found = False
        for w in words:
            if w.lower() in split_words(r["search"]):
                found = True
        if found:
            out["searches"] += 1
            out["clicks"] += r["clicks"]
            out["spent"] = round(out["spent"] + r["spent"], 2)
            out["orders"] += r["orders"]
    return out
`;
  const second = run(other, F.blocked);
  assert.deepEqual(second.failed, []);
  assert.equal(second.out, out);
});
