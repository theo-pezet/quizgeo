// First steps with arrays: other right ways of writing pass, and the answers of
// the questions are the ones NumPy gives. Solutions, starters and wrong answers
// are tested with every exercise in content.test.mjs. NumPy is not in the
// general CI: "Python scientific stack" runs these tests.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ARRAY_STEPS } from "./content/array-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const byId = Object.fromEntries(ARRAY_STEPS.exercises.map((e) => [e.id.slice(4), e]));
const OTHERS = {
  "array-whole": ["def with_tax(prices, percent):\n    return np.round(prices + prices * percent / 100, 2)", "def with_tax(prices, percent):\n    return np.array([round(p * (100 + percent) / 100, 2) for p in prices])"],
  "array-mask": ["def big_orders(amounts, limit):\n    big = amounts[amounts >= limit]\n    return len(big), big.sum()", "def big_orders(amounts, limit):\n    return np.count_nonzero(amounts >= limit), float(np.where(amounts >= limit, amounts, 0).sum())"],
  "array-table": ["def totals(sales):\n    return np.sum(sales, axis=-1), np.add.reduce(sales)", "def totals(sales):\n    return [row.sum() for row in sales], [day.sum() for day in sales.T]"],
  "array-part": ["def weekend(sales):\n    return sales[:, [5, 6]]\ndef without_first_product(sales):\n    return np.delete(sales, 0, axis=0)", "def weekend(sales):\n    return sales[:, 5:]\ndef without_first_product(sales):\n    return sales[1:, :]"],
  "array-shares": ["def shares(sales):\n    return sales / sales.sum(axis=1, keepdims=True)", "def shares(sales):\n    return (sales.T / sales.sum(axis=1)).T", "def shares(sales):\n    return sales / sales.sum(axis=1)[:, None]"],
  "array-copy": ["def without_bad_day(visits, day):\n    return np.where(np.arange(len(visits)) == day, 0, visits)", "def without_bad_day(visits, day):\n    fixed = np.array(visits)\n    fixed[day] = 0\n    return fixed"],
  "array-scores": ["def estimates(rooms, prices, start):\n    return (rooms * prices).sum(axis=1) + start", "def estimates(rooms, prices, start):\n    return np.dot(rooms, prices) + start"],
  "array-scale": ["def same_scale(table):\n    m, s = np.mean(table, 0), np.std(table, 0)\n    return (table - m) / s", "def same_scale(table):\n    out = table.astype(float)\n    out -= out.mean(axis=0)\n    out /= out.std(axis=0)\n    return out"],
};

let env;
async function python(t) {
  if (env === undefined) {
    if (!existsSync(PYODIDE) || !readdirSync(PYODIDE).some((f) => f.startsWith("numpy-"))) env = null;
    else {
      const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
      env = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
      await env.loadPackage(["numpy"], { messageCallback: () => {} });
    }
  }
  if (!env) t.skip("NumPy not found: run tools/fetch-pyodide-packages.py (the scientific stack CI does).");
  return env;
}

test("other right ways of writing pass", { timeout: 60_000 }, async (t) => {
  const py = await python(t);
  if (!py) return;
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of ARRAY_STEPS.exercises) {
    if (x.kind === "questions") continue;
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of [x.solution, ...others.map((c) => "import numpy as np\n" + c)]) for (const seed of [1, 7, 12345]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
});

test("the answers of the questions are the ones NumPy gives", { timeout: 60_000 }, async (t) => {
  const py = await python(t);
  if (!py) return;
  const said = JSON.parse(py.runPython(byId["array-predict"].code + "\nimport json\njson.dumps([str(A), list(B.shape), str(C), list(D.shape), D.tolist(), int(week[0, 0])])"));
  assert.deepEqual(said, ["[4 4 5]", [2, 3], "[3 5 4]", [2], [180, 90], 99]);
  const right = Object.fromEntries(byId["array-predict"].questions.map((q) => [q.id, q.options[q.answer]]));
  for (const [id, text] of [["q_axis", "[4 4 5]"], ["q_broadcast", "(2, 3)"], ["q_mask", "[3 5 4]"], ["q_product", "(2,)"], ["q_view", "99"]]) assert.ok(right[id].includes(text), id);
});

test("arrays come before the first module that starts with NumPy", () => {
  const place = (id) => MODULES.findIndex((m) => m.id === id);
  assert.ok(place("arrays-first-steps") < place("statistics"));
  assert.ok(place("arrays-first-steps") < place("towards-ai-engineering"));
});
