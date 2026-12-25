// The very first lines: they come first, they earn nothing before the learner
// writes, other right ways of writing pass, and they prove one skill only.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FIRST_LINES } from "./content/first-lines.mjs";
import { MODULES } from "./content/index.mjs";
import { objectivesOf } from "./skills.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);

test("the first lines open the programme, and prove one skill only", () => {
  const ids = MODULES[0].exercises.map((e) => e.id);
  assert.deepEqual(ids.slice(0, FIRST_LINES.length), FIRST_LINES.map((e) => e.id));
  assert.equal(ids[FIRST_LINES.length], "py0.ctr", "the exercises already published follow, in their order");
  for (const e of FIRST_LINES) assert.deepEqual([...new Set(Object.values(objectivesOf(e)))], ["python.python-programs.write"], e.id);
});

test("short programs and short instructions: one screen on a phone", () => {
  for (const e of FIRST_LINES) {
    assert.ok(e.solution.trim().split("\n").length <= 10, e.id);
    assert.ok(e.solution.split("\n").every((l) => l.length <= 50), e.id + ": no line wider than a phone");
    assert.ok(e.instructions.join(" ").split(/\s+/).length <= 95, `${e.id}: ${e.instructions.join(" ").split(/\s+/).length} words`);
  }
});

const OTHERS = {
  "first-print": [`print('Harbor & Pine is open')`, `print("Harbor & Pine", "is open")`],
  "first-order": [`print("Order received", "Order packed", "Order sent", sep="\\n")`],
  "first-name": [`price=24\nquantity=3\ntotal=quantity*price\nprint(total)`],
  "first-quotes": [`shop = "Harbor & Pine"\nstock = 12\nprint( shop )\nprint( stock )`],
  "first-error": [`price = 24\nquantity = 3\ntotal = quantity * price\nprint(total)`],
  "first-change": [`stock = 20\nstock = stock - 3\nprint(stock)\nstock -= 5\nprint(stock)`],
  "first-sentence": [`name = "Oak lamp"\nprice = 24\nprint(name, "costs", price, "euros")`, `name = "Oak lamp"\nprice = 24\nprint(name + " costs " + str(price) + " euros")`],
  "first-list": [`products = ["Oak lamp", "Oak box", "Pine shelf"]\nfor p in products:\n  print(p)\nprint("Done")`],
  "first-total": [`orders = [24, 12, 35]\ntotal = 0\nfor order in orders:\n    total += order\nprint(total)`, `orders = [24, 12, 35]\ntotal = sum(orders)\nprint(total)`],
  "first-choice": [`stocks = [12, 3, 5, 0]\nfor stock in stocks:\n    if stock >= 5:\n        print(stock, "fine")\n    else:\n        print(stock, "order more")`],
  "first-function": [`def delivery(total):\n    if total < 50:\n        return 5\n    return 0`, `def delivery(total):\n    return 0 if total >= 50 else 5`],
};

test("start codes earn nothing, other right ways pass", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  let out = "";
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: (line) => (out += line + "\n") });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  const grade = async (e, code) => {
    out = "";
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    return harness.get("run_tests")(ns, e.tests, 7, out).toJs({ dict_converter: Object.fromEntries });
  };
  for (const e of FIRST_LINES) {
    const name = e.id.slice(4);
    if (name === "first-error") await assert.rejects(grade(e, e.starter), /SyntaxError/);
    else assert.deepEqual((await grade(e, e.starter)).filter((r) => r.ok), [], e.id);
    assert.ok(OTHERS[name]?.length, name);
    for (const code of OTHERS[name]) assert.deepEqual((await grade(e, code)).filter((r) => !r.ok).map((r) => r.message), [], `${e.id}\n${code}`);
  }
});
