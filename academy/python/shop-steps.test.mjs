// A first look at a shop: other right ways of writing pass. Solutions, starters
// and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SHOP_STEPS } from "./content/shop-steps.mjs";
import { exerciseById } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const OTHERS = {
  "money-makers": [
    `def money_makers(sales, percent):\n    pairs = sorted(((v, k) for k, v in sales.items()), reverse=True)\n    need, i = sum(sales.values()) * percent / 100, 0\n    while need > 1e-9 and i < len(pairs):\n        need -= pairs[i][0]\n        i += 1\n    return [k for _, k in pairs[:i]]`,
    `from itertools import accumulate\ndef money_makers(sales, percent):\n    names = sorted(sales, key=lambda n: -sales[n])\n    for n, money in enumerate(accumulate(sales[x] for x in names), 1):\n        if money * 100 >= percent * sum(sales.values()):\n            return names[:n]\n    return names`,
  ],
  busiest: [
    `def busiest(sales, days):\n    if len(sales) < days:\n        return None\n    total = best = sum(sales[:days])\n    place = 0\n    for i in range(days, len(sales)):\n        total += sales[i] - sales[i - days]\n        if total > best:\n            best, place = total, i - days + 1\n    return [place, best]`,
    `def busiest(sales, days):\n    totals = [sum(sales[i:i + days]) for i in range(len(sales) - days + 1)]\n    return (totals.index(max(totals)), max(totals)) if totals else None`,
  ],
  "order-day": [`def busiest(sales, days):\n    return max(sum(sales[i:i + days]) for i in range(len(sales) - days + 1))\ndef days_left(sales, wait, stock):\n    n = 0\n    while (stock - busiest(sales, wait)) * len(sales) >= (n + 1) * sum(sales):\n        n += 1\n    return n`, `import math\ndef busiest(sales, days):\n    return max(sum(sales[i:i + days]) for i in range(len(sales) - days + 1))\ndef days_left(sales, wait, stock):\n    return max(0, math.floor((stock - busiest(sales, wait)) / (sum(sales) / len(sales))))`],
  "sold-out-days": [`def usual_sales(days):\n    total = n = 0\n    for d in days:\n        if d["morning"] == d["sold"]:\n            continue\n        total += d["sold"]\n        n += 1\n    return [total / n if n else None, len(days) - n]`],
};

test("other right ways of writing pass", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const { id } of SHOP_STEPS) for (const code of OTHERS[id.slice(4)]) for (const seed of [1, 7, 99, 12345, 777, 31]) {
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, exerciseById[id].tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${id}\n${code}`);
  }
});
