// Can a search engine find this page? Other right ways of writing pass. Solutions, starters
// and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SEO_STEPS } from "./content/seo-steps.mjs";
import { exerciseById } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const OTHERS = {
  robots: [
    `def allowed(rules, path):\n    speak = [(len(start), word == "allow") for word, start in rules if path.startswith(start)]\n    return max(speak)[1] if speak else True`,
    `def allowed(rules, path):\n    for word, start in sorted(rules, key=lambda r: (-len(r[1]), r[0])):\n        if path[:len(start)] == start:\n            return word == "allow"\n    return True`,
  ],
  sitemap: [
    `def compare(listed, pages):\n    good = []\n    for p in pages:\n        if p["status"] == 200 and p["noindex"] is False:\n            good.append(p["url"])\n    return [sorted(u for u in good if u not in listed), sorted({u for u in listed if u not in good})]`,
  ],
  "why-hidden": [
    `def why_hidden(page, blocked):\n    if page["path"].startswith(tuple(blocked)):\n        return "blocked by robots.txt"\n    if page["status"] != 200:\n        return "status " + str(page["status"])\n    if "noindex" in page and page["noindex"]:\n        return "noindex"\n    if page.get("canonical", page["path"]) not in (page["path"], None, ""):\n        return "the page names " + page["canonical"] + " instead"`,
  ],
};

test("the closed site of the first activity really closes the lamps", () => {
  assert.match(exerciseById["py9.robots"].instructions[0], /wrote only \/la/);
  assert.match(exerciseById["py9.robots"].starter, /Disallow: \/la\n/);
});

test("other right ways of writing pass", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const { id } of SEO_STEPS) for (const code of OTHERS[id.slice(4)]) for (const seed of [1, 7, 99, 12345, 777, 31]) {
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, exerciseById[id].tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${id}\n${code}`);
  }
});
