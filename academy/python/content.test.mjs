// Python exercises: structure, links to the map, and behaviour in real
// Python (Pyodide in Node, the same runtime and harness as the browser).
// Needs ./academy/python-runner/fetch-pyodide.sh; without it the Python
// checks are skipped with a visible message (CI always fetches it).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MODULES, EXERCISES, MOBILE_TITLES } from "./content/index.mjs";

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
    assert.ok(["guided", "function", "program", "project"].includes(e.kind), e.id);
    for (const u of e.mobile) assert.ok(units.has(u), `${e.id}: mobile unit ${u}`);
    for (const c of e.concepts) assert.ok(concepts.has(c), `${e.id}: concept ${c}`);
    assert.equal(e.hints.length, 3, e.id + ": three progressive hints");
    assert.ok(e.solution && e.starter && e.tests.includes("def test_"), e.id);
    assert.ok(e.wrong?.length >= 1, e.id + ": at least one wrong answer the tests must catch");
    for (const t of e.tests.matchAll(/def (test_\w+)\(\):\n\s+"""(.+?)"""/g)) assert.ok(t[2].length > 8, `${e.id}: ${t[1]} explains itself`);
    if (e.kind === "function") assert.ok(e.tests.includes("SEED"), e.id + ": functions are also tested on new data");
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
async function runWithTests(env, ex, code, seed) {
  const { py, harness } = env;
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
  for (const ex of EXERCISES) {
    for (const seed of [1, 2, 3, 12345]) {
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
