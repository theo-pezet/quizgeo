// First charts: the tests read what a chart says, so other right ways of
// drawing the same thing pass. Skipped where matplotlib is not there; the
// scientific CI job has it.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CHART_STEPS } from "./content/chart-steps.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const OTHERS = {
  bars: [
    `def draw_sales(names, sales):\n    plt.figure()\n    plt.bar(range(len(names)), sales, tick_label=names, color="teal")\n    plt.title("Sales")\n    plt.ylabel("Euros")\n    return plt.gca()`,
    `def draw_sales(names, sales):\n    fig, ax = plt.subplots(figsize=(8, 3))\n    for n, s in zip(names, sales):\n        ax.bar(n, s)\n    ax.set(title="Sales", ylabel="€ in November")\n    return ax`,
  ],
  ranking: [
    `def draw_ranking(names, orders):\n    rows = sorted(zip(orders, names), reverse=True)\n    fig, ax = plt.subplots()\n    ax.barh([n for _, n in rows], [o for o, _ in rows])\n    ax.invert_yaxis()\n    for i, (o, _) in enumerate(rows):\n        ax.text(o, i, f" {o} orders")\n    ax.set_title("Ranking")\n    return ax`,
  ],
  time: [
    `from datetime import datetime\ndef draw_visits(rows):\n    fig, ax = plt.subplots()\n    pairs = sorted((datetime.strptime(d, "%Y-%m-%d"), n) for d, n in rows)\n    ax.plot(*zip(*pairs), "s-")\n    ax.set(title="Visits", ylabel="Visits")\n    return ax`,
    `import numpy as np\ndef draw_visits(rows):\n    fig, ax = plt.subplots()\n    rows = sorted(rows, key=lambda r: r[0])\n    x = np.array([d for d, _ in rows], dtype="datetime64[D]")\n    y = [n for _, n in rows]\n    ax.plot(x, y)\n    ax.scatter(x, y)\n    ax.set_title("Visits"); ax.set_ylabel("Visits")\n    return ax`,
  ],
  "two-years": [
    `def draw_years(months, before, now):\n    fig, ax = plt.subplots()\n    a, = ax.plot(months, now, "k-")\n    b, = ax.plot(months, before, "k--")\n    ax.legend([a, b], ["2026", "2025"])\n    ax.set(title="Orders", ylabel="Orders")\n    return ax`,
  ],
  relation: [
    `def draw_relation(spend, orders):\n    fig, ax = plt.subplots()\n    ax.plot(spend, orders, "o")\n    ax.set(title="Relation", xlabel="Spend, €", ylabel="Orders per day")\n    return ax`,
  ],
  repair: [
    `def draw_satisfaction(years, scores):\n    fig, ax = plt.subplots()\n    bars = ax.bar(years, scores, color="green")\n    ax.bar_label(bars)\n    ax.set_ylim(bottom=0, top=105)\n    ax.set_title("Share of satisfied customers")\n    return ax`,
  ],
  message: [
    `def draw_one(names, returns, name):\n    fig, ax = plt.subplots()\n    bars = ax.bar(names, returns, color="#cccccc")\n    i = names.index(name)\n    bars[i].set_color("#aa2200")\n    ax.set_title("%s make %d %% of the returns" % (name, round(100 * returns[i] / sum(returns))))\n    return ax`,
  ],
};

test("other right ways of drawing pass", { timeout: 150_000 }, async (t) => {
  if (!existsSync(PYODIDE) || !readdirSync(PYODIDE).some((f) => f.startsWith("matplotlib-"))) return t.skip("matplotlib not found: run academy/tools/fetch-pyodide-packages.py (the scientific CI job does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {}, stderr: () => {} });
  py.runPython("import os\nos.environ['MPLBACKEND'] = 'Agg'");
  await py.loadPackage(["matplotlib"], { messageCallback: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of CHART_STEPS.exercises.filter((e) => e.kind !== "questions")) {
    const others = OTHERS[x.id.replace("py9.chart-", "")];
    assert.ok(others?.length, x.id);
    for (const code of others) for (const seed of [1, 7]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")("import matplotlib.pyplot as plt\n" + code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
});
