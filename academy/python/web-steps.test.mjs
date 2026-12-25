// First steps with web data: other right ways of writing pass. Solutions,
// starters and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { WEB_STEPS } from "./content/web-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);

const OTHERS = {
  "json-answer": [`import json\ndef totals(text):\n    return [dict(id=o["id"], total=sum([l["price"] * l["quantity"] for l in o.get("lines", [])])) for o in json.loads(text)["orders"]]`],
  "missing-field": [
    `import json\ndef contacts(text):\n    out = []\n    for o in json.loads(text)["orders"]:\n        try:\n            email = o["customer"]["email"]\n        except (KeyError, TypeError):\n            email = None\n        out.append((o["id"], email))\n    return out`,
  ],
  "build-address": [
    `from urllib.parse import quote\ndef search_url(base, filters):\n    parts = [f"{n}={quote(str(v))}" for n, v in filters.items() if v is not None]\n    return base + ("?" + "&".join(parts) if parts else "")`,
  ],
  status: [`import json\ndef read_answer(status, text):\n    match status:\n        case 200:\n            return json.loads(text)\n        case 404:\n            return None\n    raise RuntimeError("HTTP " + str(status))`],
  "all-pages": [
    `def all_items(fetch):\n    answer = fetch(1)\n    items = list(answer["items"])\n    while answer["next"]:\n        answer = fetch(answer["next"])\n        items += answer["items"]\n    return items`,
    `def all_items(fetch, page=1):\n    answer = fetch(page)\n    return answer["items"] + (all_items(fetch, answer["next"]) if answer["next"] else [])`,
  ],
  "page-titles": [
    `from html.parser import HTMLParser\nclass T(HTMLParser):\n    text = None\n    def handle_starttag(self, tag, attrs):\n        if tag == "h2": self.text = []\n    def handle_data(self, d):\n        if self.text is not None: self.text.append(d)\n    def handle_endtag(self, tag):\n        if tag == "h2":\n            self.out.append(" ".join("".join(self.text).split())); self.text = None\ndef product_names(page):\n    t = T(); t.out = []; t.feed(page); return t.out`,
  ],
  catalogue: [
    `import json\ndef catalogue(fetch):\n    page, seen = 1, {}\n    while page:\n        status, text = fetch(page)\n        if status != 200:\n            raise RuntimeError("HTTP %s on page %s" % (status, page))\n        data = json.loads(text)\n        for x in data["items"]:\n            seen.setdefault(x["id"], (x["name"], x.get("price")))\n        page = data["next"]\n    return {"products": sorted((p for p in seen.values() if p[1] is not None), key=lambda p: (p[1], p[0])), "to_check": [i for i, p in seen.items() if p[1] is None]}`,
  ],
};

test("other right ways of writing pass", { timeout: 120_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  py.runPython("import os\nos.makedirs('/data', exist_ok=True)");
  for (const x of WEB_STEPS.exercises) {
    if (x.kind === "questions") continue;
    for (const [name, text] of Object.entries(x.files ?? {})) py.FS.writeFile("/data/" + name, text);
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of others) for (const seed of [1, 7, 12345]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
});

test("the steps come just before the module that needs them", () => {
  const at = MODULES.indexOf(WEB_STEPS);
  assert.equal(MODULES[at - 1].id, "sql-questions");
  assert.equal(MODULES[at + 1].title, "Web & Data Engineering");
});
