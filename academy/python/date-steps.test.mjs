// First steps with dates: other right ways of writing pass. Solutions,
// starters and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DATE_STEPS } from "./content/date-steps.mjs";
import { MODULES, PARTS } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const OTHERS = {
  "date-between": ["def days_between(ordered, delivered):\n    a, b = (datetime.strptime(t, '%Y-%m-%d') for t in (ordered, delivered))\n    return (b - a).days", "def days_between(ordered, delivered):\n    return date.fromisoformat(delivered).toordinal() - date.fromisoformat(ordered).toordinal()"],
  "date-latest": ["def latest(texts):\n    return sorted(texts, key=lambda t: t.split('/')[::-1])[-1]", "def latest(texts):\n    best = None\n    for text in texts:\n        day, month, year = map(int, text.split('/'))\n        if best is None or date(year, month, day) > best:\n            best = date(year, month, day)\n    return best.strftime('%d/%m/%Y')"],
  "date-due": ["def due_date(sent, days):\n    due = sent + timedelta(days)\n    if due.weekday() == 5:\n        due += timedelta(2)\n    elif due.weekday() == 6:\n        due += timedelta(1)\n    return due", "def due_date(sent, days):\n    due = sent + timedelta(days=days)\n    return due + timedelta(days=max(0, 8 - due.isoweekday())) if due.isoweekday() > 5 else due"],
  "date-monday": ["def monday_of(day):\n    year, week, _ = day.isocalendar()\n    return date.fromisocalendar(year, week, 1)", "def monday_of(day):\n    while day.weekday() != 0:\n        day -= timedelta(days=1)\n    return day"],
  "date-month": ["from collections import defaultdict\ndef by_month(sales):\n    t = defaultdict(int)\n    for d, a in sales:\n        t[d.year, d.month] += a\n    return t", "def by_month(sales):\n    keys = {(d.year, d.month) for d, _ in sales}\n    return {k: sum(a for d, a in sales if (d.year, d.month) == k) for k in keys}"],
  "date-holes": ["def missing_days(days):\n    first, last = min(days), max(days)\n    every = [first + timedelta(days=n) for n in range((last - first).days)]\n    return [d for d in every if d not in days]"],
  "date-zone": ["def paris_day(text):\n    return datetime.fromisoformat(text).astimezone(timezone(timedelta(hours=1), 'Paris')).date()", "PARIS = timezone(timedelta(hours=1))\ndef paris_day(text):\n    m = datetime.fromisoformat(text).astimezone(PARIS)\n    return date(m.year, m.month, m.day)"],
  "date-fair": ["def growth(sales, today):\n    first = today.replace(day=1)\n    before = first - timedelta(days=1)\n    now = sum(a for d, a in sales if first <= d < today)\n    old = sum(a for d, a in sales if (d.year, d.month) == (before.year, before.month) and d.day < today.day)\n    return (now - old) / old if old else None"],
};

test("other right ways of writing pass", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of DATE_STEPS.exercises) {
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of [x.solution, ...others.map((c) => "from datetime import date, datetime, timedelta, timezone\n" + c)]) for (const seed of [1, 7, 12345, 99]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
});

test("the steps come just before the time series module", () => {
  assert.equal(MODULES[MODULES.indexOf(DATE_STEPS) + 1].id, "time-series");
});

test("the four parts hold every module, in order", () => {
  const starts = PARTS.map((part) => MODULES.findIndex((m) => m.id === part.from));
  assert.equal(starts[0], 0);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  const sizes = starts.map((start, i) => (starts[i + 1] ?? MODULES.length) - start);
  assert.ok(sizes.every((n) => n >= 2 && n <= 7), sizes.join(", "));
});
