// First steps with files: other right ways of writing pass, and the three steps come
// just before the exercise that needs them all. Solutions, starters and wrong answers
// are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COMPUTER_STEPS } from "./content/computer-steps.mjs";
import { FILE_EXPORTS, FILE_STEPS } from "./content/file-steps.mjs";
import { EXERCISES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const OTHERS = {
  "file-lines": [
    `from pathlib import Path\ndef read_messages(path):\n    return [t.strip() for t in Path(path).read_text(encoding="utf-8").splitlines() if t.strip()]`,
    `def read_messages(path):\n    f = open(path)\n    lines = f.readlines()\n    f.close()\n    out = []\n    for l in lines:\n        if l.strip() == "":\n            continue\n        out.append(l.strip())\n    return out`,
  ],
  "file-rows": [
    `import csv\ndef revenue(path):\n    with open(path) as f:\n        return sum(float(r["quantity"]) * float(r["price"]) for r in csv.DictReader(f))`,
    `import csv\ndef revenue(path):\n    rows = list(csv.reader(open(path, encoding="utf-8")))\n    q, p = rows[0].index("quantity"), rows[0].index("price")\n    total = 0.0\n    for r in rows[1:]:\n        total = total + int(r[q]) * float(r[p])\n    return round(total, 2)`,
  ],
  "file-write": [
    `import csv\ndef save_prices(path, prices):\n    with open(path, "w", newline="") as f:\n        w = csv.writer(f)\n        w.writerow(["product", "price"])\n        w.writerows((k, "%.2f" % v) for k, v in prices.items())\n    return path`,
    `import csv\ndef save_prices(path, prices):\n    f = open(path, mode="w", encoding="utf-8")\n    w = csv.DictWriter(f, ["product", "price"], quoting=csv.QUOTE_ALL, lineterminator="\\n")\n    w.writeheader()\n    w.writerows([{"price": format(prices[k], ".2f"), "product": k} for k in prices])\n    f.close()`,
  ],
  "file-walk": [
    `import os.path\ndef go(here, path):\n    return os.path.normpath(os.path.join(here, path))\ndef opens(here, path, files):\n    if go(here, path) in files:\n        return go(here, path)`,
    `def go(here, path):\n    if not path.startswith("/"):\n        path = here + "/" + path\n    out = []\n    for n in path.split("/"):\n        if n == "..":\n            if out:\n                out.pop()\n        elif n and n != ".":\n            out.append(n)\n    return "/" + "/".join(out)\ndef opens(here, path, files):\n    return next((f for f in files if f == go(here, path)), None)`,
  ],
  "file-french": [
    `import csv\ndef revenue_by_product(path):\n    out = {}\n    text = open(path, encoding="utf-8").read().lstrip("\\ufeff")\n    for r in csv.DictReader(text.splitlines(), delimiter=";"):\n        n = "".join(c for c in r["Montant"] if c in "0123456789,-").replace(",", ".")\n        out[r["Produit"]] = round(out.get(r["Produit"], 0) + float(n), 2)\n    return out`,
    `import csv, re\nfrom collections import defaultdict\ndef revenue_by_product(path):\n    out = defaultdict(float)\n    with open(path, encoding="utf-8-sig") as f:\n        rows = list(csv.reader(f, delimiter=";"))\n    for name, _, amount in rows[1:]:\n        out[name] += float(re.sub(r"\\s", "", amount).replace(",", "."))\n    return out`,
  ],
};

test("the three steps come just before the exercise that needs them", () => {
  const ids = EXERCISES.map((e) => e.id), at = ids.indexOf("py1.csv-totals");
  assert.deepEqual(ids.slice(at - 3, at), FILE_STEPS.map((e) => e.id));
  assert.deepEqual(ids.slice(at + 1, at + 2), FILE_EXPORTS.map((e) => e.id));
});

test("other right ways of writing pass", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  py.runPython("import os\nos.makedirs('/data', exist_ok=True)");
  for (const ex of [...FILE_STEPS, ...FILE_EXPORTS, COMPUTER_STEPS[0]]) for (const code of OTHERS[ex.id.slice(4)]) for (const seed of [1, 7, 99, 12345]) {
    for (const [name, text] of Object.entries(ex.files ?? {})) py.FS.writeFile("/data/" + name, text);
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, ex.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${ex.id}\n${code}`);
  }
});
