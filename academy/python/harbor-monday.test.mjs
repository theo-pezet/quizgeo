// Practice project "Write the Monday report once": the same orders as the Finance
// mission, its figures calculated again without Python, then the program itself.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { HARBOR_MONDAY_TEMPLATE as T, MONDAY_FIGURES as F } from "./content/harbor-monday.mjs";
import { EXPORT, FACTS } from "../content/mission-monday.mjs";
import { dateText } from "../sheet/dates.mjs";
import { checkPath } from "./projects.mjs";

const csv = readFileSync(new URL("./datasets/harbor-monday/export.csv", import.meta.url), "utf8");
const lines = csv.trimEnd().split("\n").slice(1).map((l) => l.split(","));
const day = (text) => Date.parse(text) / 86400000;

test("from #701, the export is the one of the mission, line by line", () => {
  const mine = lines.filter(([order]) => Number(order.slice(1)) >= 701);
  const iso = (n) => { const t = dateText(n); return /^\d{4}-/.test(t) ? t : t.split("/").reverse().join("-"); };
  assert.deepEqual(mine, EXPORT.map((x) => [x.order, iso(x.day), x.typed, x.status, x.amount.toFixed(2)]));
});

test("the figures of the model answer, calculated again", () => {
  const kept = lines.filter((l, i) => l[3] === "paid" && lines.findIndex((m) => m[0] === l[0]) === i);
  const sum = (rows) => rows.reduce((s, l) => s + Number(l[4]), 0);
  assert.deepEqual([lines.length, kept.length, sum(lines) - sum(kept)], [F.lines, F.counted, F.removed]);
  const weeks = F.weeks.map(([from]) => {
    const rows = kept.filter((l) => day(l[1]) >= day(from) && day(l[1]) < day(from) + 7);
    return [from, sum(rows), rows.length, Math.max(...rows.map((l) => Number(l[4])))];
  });
  assert.deepEqual(weeks, F.weeks);
  for (const [from] of weeks) assert.equal(new Date(from).getUTCDay(), 1, from + " is a Monday");
  const [a, b, c, d] = weeks.slice(0, 4).map((w) => w[1]).sort((x, y) => x - y);
  assert.equal(F.usual, (b + c) / 2);
  assert.ok(a <= b && c <= d);
  assert.deepEqual([FACTS.last, FACTS.now, FACTS.small], [weeks[3][1], weeks[4][1], F.without]);
  assert.equal(F.change, Number(((800 / 610 - 1) * 100).toFixed(1)));
  const text = T.model.join(" ");
  for (const part of ["€800, 31% more", "about €570", "lamps for €400", "we are at €400", "fall of 91%"]) assert.ok(text.includes(part), part);
  assert.equal(Math.round((1 - 75 / 800) * 100), 91);
});

test("template: valid paths, nothing given away, its own test data", () => {
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  assert.equal(T.files["report/weekly.py"].match(/raise NotImplementedError/g).length, 3);
  assert.doesNotMatch(T.modelFiles["report/weekly.py"], /NotImplementedError/);
  assert.doesNotMatch(T.files["tests/test_weekly.py"], /data\//);
  assert.equal(T.grid.length, 8);
  assert.equal(PRACTICE_TEMPLATES[T.id], T);
});

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
test("the program finds these figures; other right ways pass, usual mistakes do not", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const run = (weekly, from = "2026-05-04") => {
    const files = { ...T.files, "data/export.csv": csv, "report/weekly.py": weekly, "config.py": T.files["config.py"].replace("2026-05-04", from) };
    py.globals.set("files", py.toPy(files));
    return JSON.parse(py.runPython(`
import contextlib, importlib, io, json, os, runpy, shutil, sys
shutil.rmtree("/project", ignore_errors=True)
for path, text in files.items():
    os.makedirs(os.path.dirname("/project/" + path), exist_ok=True)
    open("/project/" + path, "w").write(text)
os.chdir("/project")
sys.path[:] = ["/project"] + [p for p in sys.path if p != "/project"]
for name in [n for n in sys.modules if n in ("config", "main") or n.split(".")[0] in ("report", "tests")]:
    del sys.modules[name]
importlib.invalidate_caches()
space = runpy.run_path("tests/test_weekly.py")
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
        written = open("outputs/report.md", encoding="utf-8").read()
    except Exception as e:
        print("stopped:", type(e).__name__)
json.dumps({"failed": failed, "out": out.getvalue(), "written": written})`));
  };
  const model = T.modelFiles["report/weekly.py"];
  const start = run(T.files["report/weekly.py"]);
  assert.equal(start.failed.length, 9);
  assert.match(start.out, /stopped: NotImplementedError/);
  const { failed, written } = run(model);
  assert.deepEqual(failed, []);
  for (const part of ["**€800** for 6 orders, +31.1% against", "A usual week: €570", "€400. Without it: €400", "| 27/04 | €610 | 6 | €150 |", "| search | €490 | €350 |", "Counted: 29 of the 35 lines", "(€935)"]) assert.ok(written.includes(part), part + "\n" + written);
  assert.doesNotMatch(written, /Careful/);
  const early = run(model, "2026-05-11").written;
  assert.ok(early.includes("Careful: the export stops before") && early.includes("**€75** for 1 order, -90.6%"), early);
  // A week before the first order: no crash, and no invented change.
  assert.match(run(model, "2026-04-06").written, /€530\*\* for 5 orders, no week to compare with/);

  const mistakes = [
    ['row["status"] != "paid" or ', ""],
    [' or row["order"] in seen', ""],
    ['row["order"] in seen', 'row["amount"] in seen'],
    ['        seen.add(row["order"])', '        seen.add(row["amount"])'],
    [".strip().lower()", ".lower()"],
    [".strip().lower()", ".strip()"],
    ['kept.append({**row, "channel": row["channel"].strip().lower()})', 'row["channel"] = row["channel"].strip().lower()\n        kept.append(row)'],
    ['<= row["date"] < after', '<= row["date"] <= after'],
    ['monday <= row["date"]', 'monday < row["date"]'],
    ["after = monday + datetime.timedelta(days=7)", "after = monday + datetime.timedelta(days=6)"],
    [", default=0)", ")"],
    ["(-pair[1], pair[0])", "-pair[1]"],
    ["(-pair[1], pair[0])", "pair[0]"],
    ["dict(sorted(channels.items(), key=lambda pair: (-pair[1], pair[0])))", "channels"],
    ['(last["revenue"] / before - 1) * 100, 1)', '(1 - before / last["revenue"]) * 100, 1)'],
    ['(last["revenue"] / before - 1) * 100, 1)', '(last["revenue"] / before - 1) * 100)'],
    [" if before else None", ""],
    ["for week in earlier)", "for week in weeks)"],
    ["statistics.median(week", "statistics.mean(week"],
    [">= last[\"revenue\"] / 2", "> last[\"revenue\"] / 2"],
    ['last["revenue"] > 0 and ', ""],
    ['last["revenue"] - last["largest"]', 'last["revenue"]'],
  ];
  for (const [from, to] of mistakes) {
    assert.ok(model.includes(from), from);
    assert.ok(run(model.replace(from, to)).failed.length, `not caught: ${from} → ${to}`);
  }
  const other = `import datetime


def clean(rows):
    first = {}
    for r in rows:
        if r["status"] == "paid":
            first.setdefault(r["order"], dict(r, channel=r["channel"].lower().strip()))
    return list(first.values())


def week_totals(orders, monday):
    mine = [r for r in orders if (r["date"] - monday).days in range(7)]
    amounts = [r["amount"] for r in mine]
    by = {}
    for name in sorted({r["channel"] for r in mine}):
        by[name] = sum(r["amount"] for r in mine if r["channel"] == name)
    best = sorted(by, key=by.get, reverse=True)
    return {"from": monday, "revenue": sum(amounts), "orders": len(amounts), "largest": max(amounts + [0]), "channels": {n: by[n] for n in best}}


def compare(weeks):
    last, before = weeks[-1], weeks[-2]["revenue"]
    totals = sorted(w["revenue"] for w in weeks[:-1])
    n = len(totals)
    usual = totals[n // 2] if n % 2 else (totals[n // 2 - 1] + totals[n // 2]) / 2
    change = None
    if before != 0:
        change = round(100 * (last["revenue"] - before) / before, 1)
    return {"change": change, "usual": usual, "without_largest": last["revenue"] - last["largest"], "one_order": bool(last["revenue"]) and last["largest"] / last["revenue"] >= 0.5}
`;
  const second = run(other);
  assert.deepEqual(second.failed, []);
  assert.equal(second.written, written);
});
