// Practice project "Which pages should we improve first?": the figures of the
// model answer, calculated again without Python, then the program itself.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { HARBOR_SEARCH_TEMPLATE as T, SEARCH_FIGURES as F } from "./content/harbor-search.mjs";
import { STEPS as SEO_STEPS } from "../content/mission-seo.mjs";
import { checkPath } from "./projects.mjs";

const read = (name) => readFileSync(new URL("./datasets/harbor-search/" + name, import.meta.url), "utf8");
const lines = read("search.csv").trim().split("\n").slice(1).map((l) => l.split(","));
const pages = JSON.parse(read("pages.json"));
const catalogue = JSON.parse(readFileSync(new URL("./datasets/harbor-pine/catalogue.json", import.meta.url), "utf8"));
const isBrand = (q) => /harbou?r *(and|&) *pine/i.test(q);

test("the report: two months, no repeated line, a rate that agrees with its line", () => {
  assert.equal(lines.length, 64);
  assert.equal(new Set(lines.map(([month, query, page]) => month + query + page)).size, 64);
  for (const [month, , page, clicks, shown, ctr, position] of lines) {
    assert.match(month, /^2026-1[01]$/);
    assert.ok(pages[page], page);
    assert.ok(Math.abs((100 * clicks) / shown - parseFloat(ctr)) < 0.051 && position >= 1 && +clicks < +shown);
  }
  // A name that looks like the brand and is not: the usual trap.
  assert.ok(lines.some(([, q]) => /pine harbor/.test(q)));
});

test("what one order brings follows the rules of the shop", () => {
  const order = (id, n) => {
    const p = catalogue[id], products = p.price * n, delivery = products < 50 ? 5 : 0;
    return Math.round(100 * (products + delivery - p.cost * n - p.shipping - 0.02 * (products + delivery))) / 100;
  };
  for (const [page, id, n] of [["/lamps/oak-lamp", "L1", 1], ["/lamps/desk-light", "D5", 1], ["/shelves/pine-shelf", "S2", 2], ["/tables/harbor-table", "T3", 1], ["/boxes/oak-box", "B4", 1]])
    assert.equal(pages[page].order_result, order(id, n), page);
});

test("November holds the three searches of the Finance mission", () => {
  const text = JSON.stringify(SEO_STEPS) + readFileSync(new URL("../content/mission-seo.mjs", import.meta.url), "utf8");
  for (const [query, page, clicks, shown, position] of [["oak desk lamp", "/lamps/oak-lamp", "120", "6000", "8.0"], ["pine wall shelves", "/shelves/pine-shelf", "90", "9000", "11.0"], ["solid wood dining table", "/tables/harbor-table", "60", "12000", "14.0"]]) {
    const line = lines.find((l) => l[0] === "2026-11" && l[1] === query && l[2] === page);
    assert.deepEqual([line[3], line[4], line[6]], [clicks, shown, position]);
    assert.ok(text.includes(query), query);
  }
});

test("the model answer rests on recomputed figures", () => {
  const totals = {};
  let clicks = 0, brand = 0;
  for (const [, query, page, c, n, , position] of lines) {
    clicks += +c;
    if (isBrand(query)) { brand += +c; continue; }
    const t = (totals[page] ??= { c: 0, n: 0, w: 0 });
    t.c += +c; t.n += +n; t.w += n * position;
  }
  const rows = Object.entries(totals).map(([page, t]) => {
    const more = Math.max(0, (t.n / 2) * 0.06 - t.c / 2);
    return { page, clicks: t.c, impressions: t.n, ctr: +((100 * t.c) / t.n).toFixed(2), position: +(t.w / t.n).toFixed(1), more: Math.round(more), gain: +((more * pages[page].orders_per_100 * pages[page].order_result) / 100).toFixed(2) };
  }).sort((a, b) => b.gain - a.gain);
  assert.deepEqual({ clicks, brand, pages: rows }, F);
  const text = T.model.join(" "), by = Object.fromEntries(rows.map((r) => [r.page, r]));
  const [shelf, lamp] = rows;
  assert.deepEqual([shelf.page, lamp.page], ["/shelves/pine-shelf", "/lamps/oak-lamp"]);
  for (const part of [`€${Math.round(shelf.gain)} and €${Math.round(lamp.gain)} more`, "3,468 clicks of 7,875", "loses €5.40", `about €${-Math.round(by["/tables/harbor-table"].gain)} a month`, `€${Math.round(by["/lamps/desk-light"].gain)}, but its page is at position ${Math.round(by["/lamps/desk-light"].position)} `, `the shelves (${Math.round(shelf.position)}) and the lamp (${Math.round(lamp.position)})`]) assert.ok(text.includes(part), part);
  assert.ok(650 / shelf.gain > 3 && 650 / shelf.gain < 3.3 && Math.round(650 / lamp.gain) === 7);
  // Three rankings, three different pages: the question of the README.
  const first = (key) => [...rows].sort((a, b) => b[key] - a[key])[0].page;
  assert.equal(new Set([first("impressions"), first("clicks"), first("gain")]).size, 3);
  assert.ok(by["/guides/clean-oak-wood"].ctr > 6 && by["/guides/clean-oak-wood"].gain === 0);
});

test("template: valid paths, nothing given away, its own test data", () => {
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  for (const p of Object.values(T.dataFiles)) assert.ok(existsSync(new URL("./" + p, import.meta.url)), p);
  assert.equal(T.files["search/report.py"].match(/raise NotImplementedError/g).length, 3);
  assert.doesNotMatch(T.modelFiles["search/report.py"], /NotImplementedError/);
  assert.doesNotMatch(T.files["tests/test_report.py"], /data\//);
  assert.equal(T.grid.length, 8);
  assert.equal(PRACTICE_TEMPLATES[T.id], T);
});

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
test("the program gives these figures; other right ways pass, usual mistakes do not", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const run = (report) => {
    const files = { ...T.files, ...Object.fromEntries(Object.entries(T.dataFiles).map(([p, from]) => [p, readFileSync(new URL("./" + from, import.meta.url), "utf8")])), "search/report.py": report };
    py.globals.set("files", py.toPy(files));
    return JSON.parse(py.runPython(`
import contextlib, importlib, io, json, os, runpy, shutil, sys
shutil.rmtree("/project", ignore_errors=True)
for path, text in files.items():
    os.makedirs(os.path.dirname("/project/" + path), exist_ok=True)
    open("/project/" + path, "w").write(text)
os.chdir("/project")
sys.path[:] = ["/project"] + [p for p in sys.path if p != "/project"]
for name in [n for n in sys.modules if n in ("config", "main") or n.split(".")[0] in ("search", "tests")]:
    del sys.modules[name]
importlib.invalidate_caches()
space = runpy.run_path("tests/test_report.py")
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
        written = json.load(open("outputs/pages.json"))
    except Exception as e:
        print("stopped:", type(e).__name__)
json.dumps({"failed": failed, "out": out.getvalue(), "written": written})`));
  };
  const model = T.modelFiles["search/report.py"];
  const start = run(T.files["search/report.py"]);
  assert.equal(start.failed.length, 6);
  assert.match(start.out, /stopped: NotImplementedError/);
  const { failed, out, written } = run(model);
  assert.deepEqual(failed, []);
  assert.deepEqual(written.pages, F.pages.map(({ page, more, gain }) => ({ page, more_clicks: more, gain })));
  assert.ok(out.includes(`64 lines, 2 months, ${F.clicks} clicks.`) && out.includes(`${F.brand} clicks come from`), out);
  for (const p of F.pages) assert.match(out, new RegExp(`${p.page} +${p.impressions} shown +${p.clicks} clicks +${p.ctr.toFixed(2)} %  position +${p.position.toFixed(1)}`));
  assert.match(out, /pine-shelf +743 clicks more +207\.42 €  work paid back in 3\.1 months/);
  assert.match(out, /harbor-table +1671 clicks more +-72\.20 €  never paid back/);

  const mistakes = [
    ["letters(name) in letters(query)", "name in query"],
    ["letters(name) in letters(query)", "name in query.lower()"],
    ["letters(name) in letters(query)", "all(w in query.lower() for w in name.split())"],
    ["any(letters(name)", "all(letters(name)"],
    ['        if is_brand(row["query"], names):\n            continue\n', ""],
    ['round(t["weighted"] / t["impressions"], 1)', "10.0"],
    ['row["position"] * row["impressions"]', 'row["position"] * row["clicks"]'],
    ["key=lambda row: -row[\"impressions\"]", "key=lambda row: row[\"impressions\"]"],
    ["key=lambda row: -row[\"impressions\"]", "key=lambda row: -row[\"clicks\"]"],
    ["max(0, row", "abs(row"],
    ["max(0, row", "(row"],
    ['row["impressions"] / months', 'row["impressions"]'],
    ['ctr = 100 * row["clicks"] / row["impressions"]', 'ctr = row["ctr"]'],
    ['"more_clicks": round(more), "gain": round(gain, 2)', '"more_clicks": round(more), "gain": round(round(more) * page["orders_per_100"] / 100 * page["order_result"], 2)'],
    ['(-row["gain"], row["page"])', '-row["more_clicks"]'],
    ['(-row["gain"], row["page"])', '-row["gain"]'],
    ['/ 100 * page["order_result"]', '* page["order_result"]'],
  ];
  for (const [from, to] of mistakes) {
    assert.ok(model.includes(from), from);
    assert.ok(run(model.replace(from, to)).failed.length, "not caught: " + to);
  }
  const other = `import re


def is_brand(query, names):
    plain = re.sub(r"[^a-z0-9]", "", query.lower().replace("&", " and "))
    for name in names:
        if re.sub(r"[^a-z0-9]", "", name.lower().replace("&", " and ")) in plain:
            return True
    return False


def page_totals(rows, names):
    kept = [r for r in rows if not is_brand(r["query"], names)]
    out = []
    for page in {r["page"] for r in kept}:
        mine = [r for r in kept if r["page"] == page]
        shown = sum(r["impressions"] for r in mine)
        clicks = sum(r["clicks"] for r in mine)
        place = sum(r["position"] * r["impressions"] / shown for r in mine)
        out.append(dict(page=page, clicks=clicks, impressions=shown, ctr=round(clicks / shown * 100, 2), position=round(place, 1)))
    out.sort(key=lambda r: r["impressions"], reverse=True)
    return out


def page_gains(totals, pages, months, target_ctr):
    out = []
    for r in totals:
        wanted = r["impressions"] * target_ctr / 100
        more = (wanted - r["clicks"]) / months if wanted > r["clicks"] else 0
        info = pages[r["page"]]
        out.append(dict(page=r["page"], more_clicks=round(more), gain=round(more / 100 * info["orders_per_100"] * info["order_result"], 2)))
    out.sort(key=lambda r: r["page"])
    out.sort(key=lambda r: r["gain"], reverse=True)
    return out
`;
  const second = run(other);
  assert.deepEqual(second.failed, []);
  assert.equal(second.out, out);
});
