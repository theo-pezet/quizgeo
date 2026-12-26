// Practice project "The shop moves to a new site": the figures of the model
// answer, calculated again without Python, then the program itself.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { MOVE_FIGURES as F, HARBOR_MOVE_TEMPLATE as T } from "./content/harbor-move.mjs";
import { checkPath } from "./projects.mjs";

// The titles hold commas: only the first and the last fields are cut.
const text = (name) => readFileSync(new URL(`./datasets/harbor-move/${name}.csv`, import.meta.url), "utf8").trim().split("\n").slice(1);
const clean = (t) => t.replace(/^"|"$/g, "");
const old = text("old-pages").map((l) => l.match(/^([^,]+),(.*),(\d+),(\d+)$/)).map(([, address, title, visits, sales]) => ({ address, title: clean(title), visits: +visits, sales: +sales }));
const fresh = text("new-pages").map((l) => l.match(/^([^,]+),(.*)$/)).map(([, address, title]) => ({ address, title: clean(title) }));
const moves = text("old-moves").map((l) => l.split(","));
const alive = new Set(fresh.map((p) => p.address));
const name = (a) => a.match(/([^/?]*)(\?.*)?$/)[1].toLowerCase().replace(/\.html$/, "").replaceAll("_", "-");
const add = (rows) => ({ pages: rows.length, visits: rows.reduce((n, r) => n + r.visits, 0), sales: rows.reduce((n, r) => n + r.sales, 0) });
const namesakes = (a) => fresh.filter((p) => name(p.address) === name(a));

test("the files: each address once, and the traps are there", () => {
  assert.equal(new Set(old.map((p) => p.address)).size, old.length);
  assert.equal(alive.size, fresh.length);
  assert.ok(moves.some(([from]) => alive.has(from)), "an old redirect starts from a page of the new site");
  assert.equal(namesakes("/products/oak.html").length, 2);
  assert.ok(old.some((p) => /[A-Z_]/.test(p.address)) && old.some((p) => p.address.includes("?")));
});

test("the model answer rests on recomputed figures", () => {
  const total = add(old);
  assert.deepEqual([old.length, fresh.length, total.visits, total.sales], [F.old, F.new, F.visits, F.sales]);
  assert.equal(old.filter((p) => alive.has(p.address)).length, F.same);
  const moved = old.filter((p) => !alive.has(p.address));
  assert.equal(moved.filter((p) => namesakes(p.address).length === 1).length, F.matched);
  const waiting = moved.filter((p) => namesakes(p.address).length !== 1);
  assert.deepEqual(add(waiting), F.waiting);
  const first = waiting.reduce((a, b) => (b.sales > a.sales ? b : a));
  assert.deepEqual([first.address, first.visits, first.sales], Object.values(F.first));
  // The decisions cover all that waits, and one page that the name sent to the wrong place.
  assert.deepEqual(Object.keys(F.decided).filter((a) => !waiting.some((p) => p.address === a)), ["/blog/delivery.html"]);
  assert.ok(waiting.every((p) => p.address in F.decided));
  assert.ok(Object.values(F.decided).every((to) => to === null || alive.has(to)));
  assert.deepEqual(add(old.filter((p) => F.decided[p.address] === null)), F.givenUp);
  // Follow each old link by hand.
  const next = Object.fromEntries([...moves, ...moved.filter((p) => namesakes(p.address).length === 1).map((p) => [p.address, namesakes(p.address)[0].address]), ...Object.entries(F.decided)]);
  const arrives = (a) => { for (let i = 0; i < 20 && a; i++) { if (alive.has(a)) return true; a = next[a]; } return false; };
  const dead = moves.filter(([from]) => !arrives(from));
  assert.deepEqual([moves.length, dead.length], [F.oldMoves, F.dead]);
  const kept = moved.filter((p) => arrives(p.address)).length, older = moves.filter(([from]) => !alive.has(from) && arrives(from)).length;
  assert.equal(kept + older, F.redirects);
  const model = T.model.join(" ");
  for (const part of [`changes ${F.old - F.same} of our ${F.old} addresses`, `${kept} for the pages of today, and ${older} for links`, `found ${F.matched} pages`, `${F.waiting.pages} pages had no page with the same name: 8,249 visits and €7,603`, `give up ${F.givenUp.pages} pages`, "1,137 visits and no sale"]) assert.ok(model.includes(part), part);
  assert.ok(Math.abs(F.first.sales / F.waiting.sales - 0.5) < 0.02);
});

test("template: valid paths, nothing given away, its own test data", () => {
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  for (const p of Object.values(T.dataFiles)) assert.ok(existsSync(new URL("./" + p, import.meta.url)), p);
  assert.equal(T.files["move/plan.py"].match(/raise NotImplementedError/g).length, 4);
  assert.doesNotMatch(T.modelFiles["move/plan.py"], /NotImplementedError/);
  assert.doesNotMatch(T.files["tests/test_plan.py"], /data\/|pier/);
  assert.match(T.files["config.py"], /^DECIDED = \{\n\}/m);
  assert.equal(T.grid.length, 8);
  assert.equal(PRACTICE_TEMPLATES[T.id], T);
});

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
test("the program gives these figures; other right ways pass, usual mistakes do not", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const run = (plan, decided = {}) => {
    const chosen = Object.entries(decided).map(([a, b]) => `    ${JSON.stringify(a)}: ${b ? JSON.stringify(b) : "None"},\n`).join("");
    const files = { ...T.files, ...Object.fromEntries(Object.entries(T.dataFiles).map(([p, from]) => [p, readFileSync(new URL("./" + from, import.meta.url), "utf8")])), "move/plan.py": plan, "config.py": T.files["config.py"].replace("DECIDED = {\n", "DECIDED = {\n" + chosen) };
    py.globals.set("files", py.toPy(files));
    return JSON.parse(py.runPython(`
import contextlib, importlib, io, json, os, runpy, shutil, sys
shutil.rmtree("/project", ignore_errors=True)
for path, text in files.items():
    os.makedirs(os.path.dirname("/project/" + path), exist_ok=True)
    open("/project/" + path, "w").write(text)
os.chdir("/project")
sys.path[:] = ["/project"] + [p for p in sys.path if p != "/project"]
for name in [n for n in sys.modules if n in ("config", "main") or n.split(".")[0] in ("move", "tests")]:
    del sys.modules[name]
importlib.invalidate_caches()
space = runpy.run_path("tests/test_plan.py")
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
        written = open("outputs/redirects.csv").read().splitlines()
    except Exception as e:
        print("stopped:", type(e).__name__)
json.dumps({"failed": failed, "out": out.getvalue(), "written": written})`));
  };
  const model = T.modelFiles["move/plan.py"];
  const start = run(T.files["move/plan.py"]);
  assert.equal(start.failed.length, 8);
  assert.match(start.out, /stopped: NotImplementedError/);
  const first = run(model);
  assert.deepEqual(first.failed, []);
  assert.ok(first.out.includes("3 addresses do not change, 28 are found by their name.") && first.out.includes("15 pages wait for your decision: 8249 visits and 7603 €."), first.out);
  assert.equal(first.out.match(/^ {4}-> /gm).length, 1, "one doubtful pair, the van");
  assert.match(first.out, /\/blog\/delivery\.html .*van/);
  const { failed, out, written } = run(model, F.decided);
  assert.deepEqual(failed, []);
  assert.ok(out.includes("0 pages wait") && out.includes("7 pages given up on purpose: 1137 visits and 0 €.") && out.includes("43 redirects written") && out.includes("Of the 14 redirects of the last move, 5 arrive nowhere"), out);
  assert.doesNotMatch(out, /share no long word/);
  assert.equal(written.length, F.redirects + 1);
  assert.ok(written.slice(1).every((l) => alive.has(l.split(",")[1]) && !alive.has(l.split(",")[0])));
  assert.ok(written.includes("/shop/desk2.php,/desks/tide-desk") && written.includes("/guide.php,/guides/which-lamp"));
  assert.match(run(model, { "/products/oak.html": "/sample/oak" }).out, /do not exist: \/products\/oak\.html -> \/sample\/oak/);

  const mistakes = [
    ['.split("?")[0]', ""],
    ['address.split("?")[0].split("/")[-1].lower()', 'address.split("/")[-1].split("?")[0].lower()'],
    [".lower()", ""],
    ['.removesuffix(".html")', '.replace(".html", "").replace("html", "")'],
    ['.replace("_", "-")', ""],
    ["address not in new and len(same) == 1", "len(same) == 1"],
    ["address not in new and len(same) == 1", "address not in new and same"],
    ["        if start in alive:\n            continue\n", ""],
    [" and address not in alive and address not in seen", " and address not in seen"],
    ["while address in moves", "if address in moves"],
    ["        if address in alive:\n            short", "        if address not in moves:\n            short"],
    ["        if address in alive:\n            short", "        if True:\n            short"],
    ['p["address"] not in alive and ', ""],
    [' and p["address"] not in redirects', ""],
    ['(-p["sales"], -p["visits"], p["address"])', '(-p["sales"], p["address"])'],
    ['(-p["sales"], -p["visits"], p["address"])', '(-p["visits"], -p["sales"], p["address"])'],
  ];
  for (const [from, to] of mistakes) {
    assert.ok(model.includes(from), from);
    assert.ok(run(model.replace(from, to)).failed.length, "not caught: " + to);
  }
  const other = `from collections import Counter


def name_of(address):
    path, _, _ = address.partition("?")
    last = path.rpartition("/")[2].lower().replace("_", "-")
    return last[:-5] if last.endswith(".html") else last


def match(old, new):
    many = Counter(name_of(a) for a in new)
    where = {name_of(a): a for a in new}
    return {a: where[name_of(a)] for a in old if a not in new and many[name_of(a)] == 1}


def straight(moves, alive):
    def end(address, steps=0):
        if address in alive:
            return address
        if address not in moves or steps > len(moves):
            return None
        return end(moves[address], steps + 1)

    return {a: end(a) for a in moves if a not in alive and end(a)}


def lost(pages, redirects, alive):
    found = set(redirects) | set(alive)
    out = sorted((p for p in pages if p["address"] not in found), key=lambda p: p["address"])
    out.sort(key=lambda p: (p["sales"], p["visits"]), reverse=True)
    return out
`;
  const second = run(other, F.decided);
  assert.deepEqual(second.failed, []);
  assert.equal(second.out, out);
});
