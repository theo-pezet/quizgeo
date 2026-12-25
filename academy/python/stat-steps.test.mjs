// First steps with statistics: other right ways of writing pass. Solutions,
// starters and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { STAT_STEPS } from "./content/stat-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const OTHERS = {
  "stat-spread": ["import statistics\nspread = statistics.stdev", "import math\ndef spread(v):\n    n = len(v)\n    m = sum(v) / n\n    return math.sqrt(max(0, sum(x * x for x in v) - n * m * m) / (n - 1))"],
  "stat-median": ["from statistics import median", "def median(values):\n    v = sorted(values)\n    n = len(v)\n    return sum(v[(n - 1) // 2 : n // 2 + 1]) / (1 if n % 2 else 2)"],
  "stat-day": [
    "def one_day(rng, visitors, rate):\n    return sum(rng.choices([1, 0], weights=[rate, 1 - rate], k=visitors))",
    "def one_day(rng, visitors, rate):\n    draws = [rng.random() for _ in range(visitors)]\n    return len([d for d in draws if d > 1 - rate])",
  ],
  "stat-chance": ["def one_day(rng, visitors, rate):\n    return sum(rng.random() < rate for _ in range(visitors))\ndef chance_of(rng, visitors, rate, orders, times):\n    days = [one_day(rng, visitors, rate) for _ in range(times)]\n    return sum(d >= orders for d in days) / len(days)"],
  "stat-shuffle": [
    "def lucky_share(rng, a, b, times):\n    pool, n = a + b, len(a)\n    gap = abs(sum(a) / n - sum(b) / len(b))\n    found = 0\n    for _ in range(times):\n        mixed = rng.sample(pool, len(pool))\n        found += abs(sum(mixed[:n]) / n - sum(mixed[n:]) / len(b)) >= gap - 1e-12\n    return found / times",
  ],
  "stat-interval": ["import math\ndef rate_interval(orders, visitors):\n    if min(orders, visitors - orders) >= 5:\n        p = orders / visitors\n        m = 2 * math.sqrt(p * (1 - p) / visitors)\n        return [p - m, p + m]"],
  "stat-again": ["def draw_again(rng, values):\n    return rng.choices(values, k=len(values))\ndef average_interval(rng, values, times):\n    m = sorted(sum(draw_again(rng, values)) / len(values) for _ in range(times))\n    return (m[int(times * 0.025)], m[int(times * 0.975)])"],
  "stat-early": ["def decide(days, planned):\n    ka = na = kb = nb = 0\n    for d in days:\n        ka += d['A'][0]; na += d['A'][1]; kb += d['B'][0]; nb += d['B'][1]\n        if min(na, nb) >= planned:\n            break\n    else:\n        return 'not finished'\n    gap = kb / nb - ka / na\n    return 'B' if gap >= 0.02 else 'A' if gap <= -0.02 else 'no clear difference'"],
};

test("other right ways of writing pass", { timeout: 120_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of STAT_STEPS.exercises) {
    if (x.kind === "questions") continue;
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of [x.solution, ...others]) for (const seed of [1, 7, 12345, 99]) {
      const ns = py.globals.get("dict")(), start = Date.now();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
      // Simulations must stay short on a phone, several times slower than here.
      assert.ok(Date.now() - start < 4000, `${x.id} took ${Date.now() - start} ms`);
    }
  }
});

test("a fair simulation almost never fails its own check", () => {
  // The margins of the tests, in standard errors of what they measure.
  const se = (p, times) => Math.sqrt((p * (1 - p)) / times);
  for (const [margin, p, times] of [[0.035, 0.063, 2000], [0.07, 0.564, 2000], [0.07, 0.5, 2000], [0.05, 0.146, 2000], [0.03, 0.049, 2000]]) assert.ok(margin / se(p, times) > 6, `${margin} for ${p}`);
  assert.ok(0.7 / Math.sqrt((100 * 0.05 * 0.95) / 400) > 6);
});

test("the steps come just before the Statistics module", () => {
  assert.equal(MODULES[MODULES.indexOf(STAT_STEPS) + 1].id, "statistics");
});
