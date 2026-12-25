// Each plan is tried in its own order: after a step, its lines show what the
// plan says although the next steps are not written, and the next step still
// shows something else. The plans with NumPy or pandas run in the "Python
// scientific stack" CI only.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EXERCISES } from "./content/index.mjs";
import { PYTHON_PLANS, stepAtEnd, stepShown, withStep } from "./plans.mjs";

const byId = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const packages = existsSync(PYODIDE) ? readdirSync(PYODIDE) : [];
const has = (name) => packages.some((f) => f.startsWith(name + "-"));

// What the solution loses when a step is not done: [step, text, replacement].
const cut = (step, from, to, by = "") => [step, { from, to }, by];
const MISSING = {
  "py6.normalize-url": [
    cut(5, '    if not isinstance(url, str) or not url.strip()', "    raw = url.strip()"),
    [4, '_normalise_percent(parts.path or "/")', 'parts.path or "/"'],
    [3, '(f"?{query}" if pairs else "")', '("?" + parts.query if parts.query else "")'],
    [2, "if port is not None and port != default", "if False"],
  ],
  "py6.link-map": [
    [4, "if n > 1", "if False"],
    [3, "hostname == base_host", "hostname is None"], [3, "hostname != base_host", "hostname is None"],
    [2, '"skipped": skipped', '"skipped": 0'],
  ],
  "py6.seo-page": [
    [5, 'IGNORED = {"script", "style", "template", "noscript"}', "IGNORED = set()"],
    [4, 'if "canonical" in rels', "if False"], [3, 'if name in {"description", "robots"}', "if False"],
    [2, 'if tag == "title":\n            self.tags', "if False:\n            self.tags"],
  ],
  "py6.seo-duplicates": [
    [4, ">= threshold:", ">= threshold and i == 0:"], [3, "if len(words) >= min_words:", "if False:"],
    cut(2, "descriptions = _groups(", "    candidates = []", "descriptions = []\n"),
  ],
  "py6.retry": [
    [5, "sleep(_delay(response, attempt, base_delay, max_delay))", "sleep(base_delay * 2 ** (attempt - 1))"],
    [4, "except TimeoutError:", "except ZeroDivisionError:"],
    [3, "if attempt >= max_attempts:\n            raise RuntimeError", "if False:\n            raise RuntimeError"],
    [2, "if status not in RETRYABLE:", "if True:"],
  ],
  "py6.transform": [
    [5, "if rid in seen:", "if False:"], [4, 'discount_raw = raw.get("discount")', "discount_raw = None"],
    [3, "if day is None:", "if False:"], [3, "if amount is None:", "if False:"],
    [2, "if rid is None:", "if False:"], [2, "if channel_n not in CHANNELS:", "if False:"],
  ],
  "py6.load-sqlite": [
    [2, "print(load_orders(conn, rows), load_orders(conn, rows))", "print(load_orders(conn, rows))"],
    [3, "clean = [_check(row, i) for i, row in enumerate(rows or [])]", 'clean = [tuple(row.get(k) for k in ("id", "campaign", "channel", "day", "amount", "discount")) for row in rows]'],
    cut(2, "            ON CONFLICT(id)", '            """,\n            clean'),
  ],
  "py6.export": [
    [3, 'raise ValueError(f"row {i}: invalid amount")', "amount = 0"],
    [2, "json.dump(payload, f, ensure_ascii=False, indent=2)", 'f.write("{}")'],
  ],
  "py7.split-scale": [
    [4, "if train + val >= 1.0:", "if False:"], [4, "if n_train < 1 or n_val < 1 or n - n_train - n_val < 1:", "if False:"],
    [3, "return (X[idx] - mean) / scale", "return X[idx]"], [2, "np.where(raw_std == 0, 1.0, raw_std)", "raw_std"],
  ],
  "py7.metrics": [
    [4, 'raise ValueError("labels must contain only 0 and 1")', "pass"],
    [3, " if tp + fp > 0 else None", ""], [3, " if tp + fn > 0 else None", ""], [2, '"f1": f1}', '"f1": 0}'],
  ],
  "py7.baseline": [
    [4, 'raise ValueError(f"{name} must contain only 0 and 1")', "pass"],
    [3, '"precision": precision, "recall": recall, "f1": f1,', ""], [2, '"accuracy": float(np.mean(pred == yv)),', ""],
  ],
  "py7.threshold": [
    [4, 'raise ValueError("proba_val must contain probabilities between 0 and 1")', "pass"],
    cut(3, ', "fp": best_fp, "fn"', "}\n", ""), [2, "cost <= best_cost", "cost < best_cost"],
  ],
  "py3.pd-clean": [
    [4, 'kept["conversions"] = kept["conversions"].astype(int)', ""], [3, 'bad = problems != ""', 'bad = problems == "?"'],
    [2, "df[col].map(safe(float))", "df[col]"],
  ],
};
function without(code, last, id) {
  for (const [step, from, by] of MISSING[id]) {
    if (step <= last) continue;
    const start = code.indexOf(from.from ?? from);
    assert.ok(start >= 0, `${id}: ${from.from ?? from}`);
    const end = from.from ? code.indexOf(from.to, start) : start + from.length;
    assert.ok(end > start, `${id}: ${from.to}`);
    code = code.slice(0, start) + by + code.slice(end);
  }
  return code;
}

test("a plan exists for the exercises that ask for a long program", () => {
  for (const id of Object.keys(PYTHON_PLANS)) assert.ok(MISSING[id], id);
  const lines = (text) => text.split("\n").length;
  const long = EXERCISES.filter((e) => e.kind === "function" && lines(e.solution) - lines(e.starter) >= 30).map((e) => e.id);
  assert.deepEqual(long.filter((id) => !PYTHON_PLANS[id]), []);
});

test("each step of a plan can be tried when the next ones are not written", { timeout: 120_000 }, async (t) => {
  if (!has("pyodide.asm") && !existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {}, stderr: () => {} });
  await py.loadPackage(["numpy", "pandas"].filter(has), { messageCallback: () => {} });
  py.runPython(`import contextlib, io, os, warnings
warnings.simplefilter("ignore")
os.makedirs("/data", exist_ok=True)
def _shown(program, setup, code):
    ns = {"__name__": "__main__"}
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            exec(program, ns); exec(setup, ns)
        with contextlib.redirect_stdout(out):
            exec(code, ns)
    except Exception as e:
        return out.getvalue() + type(e).__name__ + ": " + str(e)
    return out.getvalue().rstrip("\\n")`);
  const shown = py.globals.get("_shown");
  for (const [id, plan] of Object.entries(PYTHON_PLANS)) {
    const exercise = byId[id];
    if (!(exercise.requires ?? []).every(has)) continue;
    for (const [name, text] of Object.entries(exercise.files ?? {})) py.FS.writeFile("/data/" + name, text);
    plan.steps.forEach((_, i) => {
      const program = without(exercise.solution, i + 1, id);
      plan.steps.slice(0, i + 1).forEach((s, j) => assert.equal(shown(program, plan.setup ?? "", s.code), s.see, `${id}: step ${j + 1}, once step ${i + 1} is written`));
      const next = plan.steps[i + 1];
      if (next) assert.notEqual(shown(program, plan.setup ?? "", next.code), next.see, `${id}: step ${i + 2} works before it is written`);
    });
  }
});

test("the lines of a step replace those of another one, and never the learner's", () => {
  const plan = PYTHON_PLANS["py6.retry"];
  const own = "def f():\n    return 1\n\n\nprint(f())\n";
  const first = withStep(plan, own, 0);
  assert.equal(stepAtEnd(plan, own), -1);
  assert.equal(stepAtEnd(plan, first), 0);
  assert.equal(withStep(plan, withStep(plan, first, 3), 0), first);
  assert.ok(first.startsWith(own.trimEnd()));
  // Lines that the learner changed or added are kept.
  const changed = first + "print('mine')\n";
  assert.equal(stepAtEnd(plan, changed), -1);
  assert.ok(withStep(plan, changed, 1).startsWith(changed.trimEnd()));
  assert.equal(stepAtEnd(undefined, first), -1);
});

test("a step works when the end of the output is the one of the plan", () => {
  const plan = { steps: [{ text: "", code: "", see: "2" }] };
  assert.ok(stepShown(plan, 0, "hello\n2\n") && stepShown(plan, 0, "2"));
  assert.ok(!stepShown(plan, 0, "12\n") && !stepShown(plan, 0, "2\n3\n") && !stepShown(plan, 0, ""));
});
