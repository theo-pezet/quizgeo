// Python exercises: structure, links to the map, and behaviour in real
// Python (Pyodide in Node, the same runtime and harness as the browser).
// Needs ./academy/python-runner/fetch-pyodide.sh; without it the Python
// checks are skipped with a visible message (CI always fetches it).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MODULES, EXERCISES, MOBILE_TITLES } from "./content/index.mjs";
import { PYTHON_SKILLS, FACETS, objectivesOf } from "./skills.mjs";

const root = new URL("../../", import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
const map = json("curriculum/python.json");
const inventory = json("curriculum/inventory/mobile-python.json");
const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);

test("exercises are well formed and linked to real mobile units and mapped concepts", () => {
  const ids = new Set();
  const units = new Set(inventory.units.map((u) => u.id));
  const concepts = new Set(map.concepts.map((c) => c.id));
  assert.ok(EXERCISES.length >= 12);
  for (const e of EXERCISES) {
    assert.match(e.id, /^py\d\.[a-z0-9-]+$/);
    assert.ok(!ids.has(e.id), "duplicate " + e.id);
    ids.add(e.id);
    assert.ok(Number.isInteger(e.version) && e.version >= 1);
    assert.ok(["guided", "function", "program", "project", "questions", "debug", "tests", "regression"].includes(e.kind), e.id);
    for (const u of e.mobile) assert.ok(units.has(u), `${e.id}: mobile unit ${u}`);
    for (const c of e.concepts) assert.ok(concepts.has(c), `${e.id}: concept ${c}`);
    assert.equal(e.hints.length, 3, e.id + ": three progressive hints");
    // Every expected test (or question) names the skill it evidences.
    const obj = objectivesOf(e);
    assert.ok(Object.keys(obj).length >= 2, e.id + ": at least two tests or questions");
    for (const [t, skill] of Object.entries(obj)) assert.ok(PYTHON_SKILLS[skill], `${e.id}: ${t} → unknown skill ${skill}`);
    if (e.kind === "questions") {
      for (const q of e.questions) assert.ok(q.options[q.answer] && q.explain && new Set(q.options).size === q.options.length, `${e.id}/${q.id}`);
      continue;
    }
    assert.ok(e.solution && e.starter && e.tests.includes("def test_"), e.id);
    assert.ok(e.wrong?.length >= 1, e.id + ": at least one wrong answer the tests must catch");
    for (const t of e.tests.matchAll(/def (test_\w+)\(\):\n\s+"""(.+?)"""/g)) assert.ok(t[2].length > 8, `${e.id}: ${t[1]} explains itself`);
    if (e.kind === "function") assert.ok(e.tests.includes("SEED"), e.id + ": functions are also tested on new data");
  }
  for (const [id, sk] of Object.entries(PYTHON_SKILLS)) {
    assert.match(id, /^python\.[a-z0-9-]+\.(read|write|debug|test|apply|interpret)$/);
    assert.ok(FACETS[sk.facet] && concepts.has(sk.concept), id);
    assert.ok(EXERCISES.some((e) => Object.values(objectivesOf(e)).includes(id)), id + " is evidenced by at least one exercise");
  }
  for (const m of MODULES) assert.ok(m.exercises.length && m.title && m.recap);
  assert.deepEqual(MOBILE_TITLES, Object.fromEntries(inventory.units.map((u) => [u.id, u.title])), "mobile titles follow the inventory");
});

async function python() {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return null;
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: PYODIDE.pathname });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  // Node has no runner to stop an endless loop: a trace function stands in
  // for the time limit (each case gets 5 seconds).
  py.runPython(`
import sys, time
_deadline = [0.0]
def _guard(frame, event, arg):
    if time.monotonic() > _deadline[0]:
        raise TimeoutError("time limit (test runner)")
    return _guard
def arm(seconds=5.0):
    _deadline[0] = time.monotonic() + seconds
    sys.settrace(_guard)
def disarm():
    sys.settrace(None)
`, { globals: harness });
  return { py, harness };
}

// Same steps as python-runner/worker.mjs: run the code in a fresh namespace
// with its files in /data, then the tests on the printed output.
// Scientific packages: only when their wheels were fetched next to Pyodide
// (tools/fetch-pyodide-packages.py — the "Python scientific stack" CI job
// does it); otherwise the exercises that need them are skipped, and said so.
function hasPackages(names) {
  try {
    const lock = JSON.parse(readFileSync(new URL("pyodide-lock.json", PYODIDE), "utf8"));
    const need = new Set();
    const add = (n) => {
      if (need.has(n) || !lock.packages[n]) return;
      need.add(n);
      lock.packages[n].depends.forEach(add);
    };
    names.forEach(add);
    return [...need].every((n) => existsSync(new URL(lock.packages[n].file_name, PYODIDE)));
  } catch {
    return false;
  }
}

async function runWithTests(env, ex, code, seed) {
  const { py, harness } = env;
  if (ex.requires?.length) {
    py.runPython("import os\nos.environ['MPLBACKEND'] = 'Agg'");
    await py.loadPackage(ex.requires, { messageCallback: () => {} });
    py.runPython("import sys\nif 'matplotlib.pyplot' in sys.modules: sys.modules['matplotlib.pyplot'].close('all')");
  }
  const out = [];
  py.setStdout({ batched: (t) => out.push(t + "\n") });
  py.setStderr({ batched: () => {} });
  py.runPython("import shutil, os\nos.chdir('/')\nshutil.rmtree('/data', ignore_errors=True)\nos.makedirs('/data', exist_ok=True)\nos.chdir('/data')");
  for (const [name, text] of Object.entries(ex.files ?? {})) py.FS.writeFile("/data/" + name, text);
  const ns = py.globals.get("dict")();
  ns.set("__name__", "__main__");
  py.pyimport("sys").argv = py.toPy(["main.py", ...(ex.argv ?? [])]);
  harness.get("arm")();
  try {
    const exit = await harness.get("run_main")(code, ns);
    if (exit !== 0) return { error: "exit code " + exit, results: [] };
  } catch (e) {
    return { error: String(e.message).trim().split("\n").at(-1), results: [] };
  } finally {
    harness.get("disarm")();
  }
  harness.get("arm")();
  let r;
  try {
    r = harness.get("run_tests")(ns, ex.tests, seed, out.join(""));
  } finally {
    harness.get("disarm")();
  }
  const results = r.toJs({ dict_converter: Object.fromEntries });
  r.destroy();
  ns.destroy();
  return { error: null, results, output: out.join("") };
}

test("in real Python: solutions pass on several seeds; starters and wrong answers fail", { timeout: 300_000 }, async (t) => {
  const env = await python();
  if (!env) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  for (const ex of EXERCISES.filter((e) => e.kind !== "questions")) {
    if (ex.requires?.length && !hasPackages(ex.requires)) {
      t.diagnostic(`${ex.id}: skipped here (needs ${ex.requires.join(", ")}: run tools/fetch-pyodide-packages.py)`);
      continue;
    }
    for (const seed of ex.requires?.length ? [1, 12345] : [1, 2, 3, 12345]) {
      const r = await runWithTests(env, ex, ex.solution, seed);
      assert.equal(r.error, null, `${ex.id} solution raised ${r.error}`);
      const failed = r.results.filter((x) => !x.ok);
      assert.deepEqual(failed, [], `${ex.id} solution fails (seed ${seed}): ${failed.map((f) => f.name + ": " + f.message).join("; ")}`);
      assert.ok(r.results.length >= 2, ex.id + ": at least two tests");
    }
    const s = await runWithTests(env, ex, ex.starter, 7);
    assert.ok(s.error || s.results.some((x) => !x.ok), `${ex.id}: the starter must not pass`);
    for (const [i, w] of ex.wrong.entries()) {
      const r = await runWithTests(env, ex, w, 7);
      assert.ok(r.error || r.results.some((x) => !x.ok), `${ex.id}: wrong answer #${i + 1} passes the tests`);
    }
  }
});

test("harness: only the exercise's tests are reported; the interpreter is partly reset between runs", { timeout: 120_000 }, async (t) => {
  const env = await python();
  if (!env) return t.skip("Pyodide not found");
  const { py, harness } = env;
  // A test_ function written by the learner is neither run nor reported.
  const ns = py.globals.get("dict")();
  await harness.get("run_main")("def f():\n    return 1\ndef test_fake():\n    pass\n", ns);
  const r = harness.get("run_tests")(ns, 'def test_real():\n    """f returns 2."""\n    assert f() == 2\n', 1, "").toJs({ dict_converter: Object.fromEntries });
  assert.deepEqual(r.map((x) => [x.name, x.ok]), [["test_real", false]]);
  // Expected tests are parsed, not trusted from what runs.
  assert.deepEqual(harness.get("expected_tests")("def test_a():\n    pass\ndef helper():\n    pass\ndef test_b():\n    pass\n").toJs(), ["test_a", "test_b"]);
  // Partial reset: modules, builtins, files outside /data, sys settings.
  harness.get("take_baseline")();
  const run = (code) => harness.get("run_main")(code, py.globals.get("dict")());
  await run("import json, builtins, sys, os\nos.makedirs('/home/learner', exist_ok=True)\nopen('/home/learner/mymod.py', 'w').write('X = 1')\nsys.path.insert(0, '/home/learner')\nimport mymod\njson.dumps = None\nbuiltins.len = lambda x: 42\nsys.setrecursionlimit(50)\nos.makedirs('/home/learner', exist_ok=True)\nopen('/home/learner/secret.txt', 'w').write('x')\nos.environ['X'] = '1'\n");
  harness.get("restore_baseline")();
  const out = [];
  py.setStdout({ batched: (x) => out.push(x) });
  await run("import json, sys, os\nprint('mymod' in sys.modules, '/home/learner' in sys.path, len([1, 2]), sys.getrecursionlimit() > 50, os.path.exists('/home/learner/secret.txt'), 'X' in os.environ, json.dumps is None)\n");
  // The learner's own module is dropped and sys.path restored; a change to a
  // library module (json) survives a plain run: the known limit of a partial
  // reset, and the reason why test runs always use a fresh interpreter.
  assert.equal(out.join(""), "False False 2 True False False True");
});

test("Module 3 dataset: the reference figures are recomputed independently (JavaScript) and pandas is declared where it is used", async () => {
  const { CAMPAIGNS_CSV, CAMPAIGNS_EXPECTED } = await import("./datasets/campaigns-2026-q3.mjs");
  const { readFileSync } = await import("node:fs");
  assert.equal(CAMPAIGNS_CSV, readFileSync(new URL("./datasets/campaigns-2026-q3.csv", import.meta.url), "utf8"), "regenerate the dataset module");
  assert.deepEqual(CAMPAIGNS_EXPECTED, JSON.parse(readFileSync(new URL("./datasets/campaigns-2026-q3.expected.json", import.meta.url), "utf8")));
  // A second, independent implementation of the written rules, with its own
  // small CSV reader (quoted fields without embedded quotes, as in this file).
  const split = (line) => [...line.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].filter((m) => m.index < line.length || m[0] === "").map((m) => (m[2] ?? m[1])).slice(0, 8);
  const lines = CAMPAIGNS_CSV.trim().split(/\r?\n/);
  const head = split(lines[0]);
  const rows = lines.slice(1).map((l) => Object.fromEntries(split(l).map((v, i) => [head[i], v])));
  assert.ok(rows.every((r) => Object.keys(r).length === 8), "every row has 8 fields");
  const amount = (t) => {
    let s = (t ?? "").replaceAll(" ", "").replaceAll(" ", "").replace(/^€/, "");
    if ((s.match(/,/g) ?? []).length === 1 && !s.includes(".")) s = s.replace(",", ".");
    if (!/^-?\d+(\.\d+)?$/.test(s)) throw Error("bad");
    return Number(s);
  };
  const seen = new Set();
  const tot = {};
  let used = 0;
  for (const r of rows) {
    const key = Object.values(r).join("|");
    if (r.campaign.trim().toUpperCase() === "TOTAL" || seen.has(key)) continue;
    seen.add(key);
    let s, v, c;
    try {
      s = amount(r.spend);
      v = amount(r.revenue);
      if (!/^\d+$/.test(r.conversions)) throw Error();
      c = Number(r.conversions);
    } catch {
      continue;
    }
    if (s < 0 || c > Number(r.clicks)) continue;
    used++;
    const ch = r.channel.trim()[0].toUpperCase() + r.channel.trim().slice(1).toLowerCase();
    const t = (tot[ch] ??= { spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 });
    t.spend += s;
    t.impressions += Number(r.impressions);
    t.clicks += Number(r.clicks);
    t.conversions += c;
    t.revenue += v;
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  assert.equal(used, CAMPAIGNS_EXPECTED.rows_used);
  for (const [ch, t] of Object.entries(tot)) {
    const e = CAMPAIGNS_EXPECTED.channels[ch];
    assert.equal(r2(t.spend), e.spend, ch);
    assert.equal(r2(t.revenue), e.revenue, ch);
    assert.equal(t.conversions, e.conversions, ch);
    assert.equal(r2((t.spend / t.conversions) * 1), e.cpa, ch);
    assert.equal(r2(t.revenue / t.spend), e.roas, ch);
    assert.equal(r2((t.clicks / t.impressions) * 100), e.ctr, ch);
  }
  // pandas comes only where it is declared, and Project 2 is consistent.
  const { MODULE3_PANDAS, CAMPAIGN_REPORT_TEMPLATE: T } = await import("./content/module3-pandas.mjs");
  const { checkPath } = await import("./projects.mjs");
  for (const e of EXERCISES) {
    const usesPackages = /^\s*(import|from)\s+(pandas|numpy|matplotlib|scipy)\b/m.test(e.solution ?? "");
    assert.equal(usesPackages, !!e.requires?.length, `${e.id}: requires must list the packages its solution imports`);
    if (e.requires?.length) assert.equal(e.module, MODULE3_PANDAS.id, `${e.id}: only Module 3 part 2 uses the scientific stack`);
  }
  for (const p of Object.keys(T.files)) assert.equal(checkPath(p), null, p);
  assert.ok(T.files[T.entry] && T.files["tests/test_report.py"].includes("def test_") && T.files["requirements.txt"].includes("pandas"));
  assert.ok(T.grid.length >= 5 && T.model.length >= 3);
  assert.ok(!/campaigns\.csv/.test(T.files["tests/test_report.py"].replace(/not the campaign\s+file/g, "")), "Project 2 tests use their own data, not the campaign file");
});

test("projects: files under /project, imports between them, the learner's own test files", { timeout: 120_000 }, async (t) => {
  const env = await python();
  if (!env) return t.skip("Pyodide not fetched (python-runner/fetch-pyodide.sh)");
  const { py, harness } = env;
  // As the worker does it.
  const files = {
    "main.py": "from cleaner import clean\nimport csv\nrows = list(csv.DictReader(open('data/in.csv')))\nprint([clean(r['x']) for r in rows])\n",
    "cleaner.py": "def clean(s):\n    return s.strip().lower()\n",
    "data/in.csv": "x\n A \nB\n",
    "test_cleaner.py": "from cleaner import clean\ndef test_strip():\n    \"\"\"spaces go\"\"\"\n    assert clean(' a ') == 'a'\ndef test_wrong():\n    assert clean('A') == 'A', 'expected A'\n",
    "tests/test_broken.py": "import nowhere\n",
  };
  py.runPython("import shutil\nshutil.rmtree('/project', ignore_errors=True)");
  for (const [p, text] of Object.entries(files)) {
    py.FS.mkdirTree("/project/" + p.split("/").slice(0, -1).join("/"));
    py.FS.writeFile("/project/" + p, text);
  }
  py.runPython("import os, sys\nos.chdir('/project')\nsys.path.insert(0, '/project')");
  const out = [];
  py.setStdout({ batched: (x) => out.push(x) });
  await harness.get("run_main")(files["main.py"], py.globals.get("dict")(), "/project/main.py");
  assert.equal(out.join(""), "['a', 'b']");
  const r = harness.get("run_test_files")(py.toPy(["test_cleaner.py", "tests/test_broken.py"])).toJs({ dict_converter: Object.fromEntries });
  assert.deepEqual(r.map((x) => [x.name, x.ok]), [["test_strip", true], ["test_wrong", false], ["tests/test_broken.py", false]]);
  assert.equal(r[0].doc, "spaces go");
  assert.equal(r[1].message, "expected A");
  assert.match(r[2].message, /ModuleNotFoundError.*tests\/test_broken.py, line 1/);
  // An error inside a project file names that file.
  await assert.rejects(harness.get("run_main")("from cleaner import clean\nclean(3)\n", py.globals.get("dict")(), "/project/main.py"), /cleaner\.py", line 2/);
  py.runPython("import os\nos.chdir('/')");
});
