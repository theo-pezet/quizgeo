// Going further with functions: other right ways of writing pass, and the questions say
// what Python gives. Solutions, starters and wrong answers: content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FUNCTION_STEPS } from "./content/function-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const of = (id) => FUNCTION_STEPS.exercises.find((e) => e.id === "py9.fn-" + id);
const OTHERS = {
  key: [
    `def top(products, by, n):\n    rest, best = list(products), []\n    while rest and len(best) < n:\n        first = max(rest, key=by)\n        best.append(first)\n        rest.remove(first)\n    return best`,
    `def top(products, by, n):\n    return sorted(products, key=lambda p: -by(p))[0:n]`,
  ],
  yield: [
    `def large_orders(lines, limit):\n    pairs = (line.split(";") for line in lines)\n    return ((n, float(a)) for n, a in pairs if float(a) >= limit)`,
    `import csv\ndef large_orders(lines, limit):\n    for number, amount in csv.reader(lines, delimiter=";"):\n        amount = float(amount)\n        if amount < limit:\n            continue\n        yield (number, amount)`,
  ],
  wrap: [
    `from functools import cache\ndef remember(function):\n    return cache(function)`,
    `from functools import wraps\ndef remember(function):\n    answers = {}\n    @wraps(function)\n    def again(value):\n        try:\n            return answers[value]\n        except KeyError:\n            answers[value] = result = function(value)\n            return result\n    return again`,
    `class remember:\n    def __init__(self, function):\n        self.function, self.known = function, {}\n    def __call__(self, value):\n        if value not in self.known:\n            self.known[value] = self.function(value)\n        return self.known[value]`,
  ],
  once: [
    `FREE_FROM = 50\nMEMBER_PART = 0.9\ndef to_pay(total, member):\n    left = total * (MEMBER_PART if member else 1)\n    if left < FREE_FROM:\n        left += 5\n    return round(left, 2)\ndef text(amount):\n    return f"€{amount:.2f}"\ndef basket_line(total, member):\n    return "To pay: " + text(to_pay(total, member))\ndef letter(name, total, member):\n    amount = to_pay(total, member)\n    return "Hello " + name + ", we have received your payment of " + text(amount) + "."\ndef invoice(number, total, member):\n    amount = to_pay(total, member)\n    return dict(number=number, amount=amount)`,
  ],
};

test("the module closes the first part of the course", () => {
  const at = MODULES.indexOf(FUNCTION_STEPS);
  assert.deepEqual([MODULES[at - 1].id, MODULES[at + 1].id], ["objects-first-steps", "first-charts"]);
});

test("other right ways of writing pass, and the questions tell the truth", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of FUNCTION_STEPS.exercises.filter((e) => e.kind !== "questions")) for (const code of OTHERS[x.id.slice(7)]) for (const seed of [1, 7, 12345]) {
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
  }
  const got = py.runPython(of("read").code + "\nrepr((A, B, C, first, second))", { globals: py.globals.get("dict")() });
  assert.equal(got, "(155, 310, 179, [120, 48, 190], [])");
});
