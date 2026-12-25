// First steps with errors and tests: other right ways of writing pass, and the
// questions show what Python really says. Solutions, starters and wrong answers
// are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TEST_STEPS } from "./content/test-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const byId = Object.fromEntries(TEST_STEPS.exercises.map((e) => [e.id.slice(4), e]));
const given = (id) => byId[id].solution.split("\n\n\ndef test_")[0] + "\n\n\n";
const OTHERS = {
  "fix-print": ["def order_total(lines, shipping):\n    return sum(q * p for q, p in lines) + shipping", "def order_total(lines, shipping):\n    total = shipping\n    for q, p in lines:\n        total += q * p\n        print(q, p, total)\n    return total"],
  "fix-first-test": [
    given("fix-first-test") + "def test_all():\n    for price, percent, expected in [(50, 20, 40), (19.99, 10, 17.99)]:\n        assert discounted(price, percent) == expected, price\n\ndef test_free():\n    assert discounted(30, 100) == 0",
    given("fix-first-test") + "def check(got, expected):\n    if got != expected:\n        raise AssertionError(got)\n\ndef test_a():\n    check(discounted(200, 10), 180)\n\ndef test_b():\n    check(discounted(80, 25), 60)",
  ],
  "fix-edge": [given("fix-edge") + "LIMIT = 50\n\ndef test_limit():\n    assert shipping(LIMIT) == 0\n\ndef test_before():\n    assert shipping(LIMIT - 0.01) == 5 and shipping(1) == 5\n\ndef test_after():\n    assert not shipping(400)"],
  "fix-odd-cases": [given("fix-odd-cases") + "def test_last():\n    assert best_seller({'a': 1, 'b': 2}) == 'b'\n\ndef test_empty():\n    assert best_seller(dict()) == None\n\ndef test_equal():\n    day = {'x': 4, 'y': 7, 'z': 7}\n    assert best_seller(day) == 'y'"],
  "fix-empty-tests": [given("fix-empty-tests") + "def test_two_words():\n    result = initials('Ada Lovelace')\n    assert result == 'AL'\n\ndef test_small_letters():\n    expected = 'ML'\n    assert expected == initials('mei lin'), 'capital letters'\n\ndef test_extra_spaces():\n    assert initials('  Omar   Haddad ') == initials('Omar Haddad') == 'OH'"],
  "fix-bug-first": [
    "def split_bill(total, people):\n    cents = round(total * 100)\n    share = round(total / people, 2)\n    rest = cents - round(share * 100) * (people - 1)\n    return [rest / 100] + [share] * (people - 1)\n\ndef test_four_people():\n    assert split_bill(100, 4) == [25, 25, 25, 25]\n\ndef test_cent():\n    assert split_bill(10, 3) == [3.34, 3.33, 3.33]",
  ],
  "fix-hidden-error": ["def read_quantities(texts):\n    good, bad = [], []\n    for text in texts:\n        try:\n            number = int(text)\n        except ValueError as error:\n            print(text, error)\n            bad.append(text)\n        else:\n            good.append(number)\n    return good, bad"],
};

async function python(t) {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  return loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
}

test("other right ways of writing pass", { timeout: 60_000 }, async (t) => {
  const py = await python(t);
  if (!py) return;
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of TEST_STEPS.exercises) {
    if (x.kind === "questions") continue;
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of [x.solution, ...others]) for (const seed of [1, 7, 12345]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
});

test("the errors to read are the ones Python gives", { timeout: 60_000 }, async (t) => {
  const py = await python(t);
  if (!py) return;
  const shown = byId["fix-read"].code.replace(/\s+/g, " ");
  for (const code of ['total = 3\nprint("Total: " + total)', 'prices = {"Lamp": 24}\nprint(prices["lamp"])', "def average(v):\n    return sum(v) / len(v)\nprint(average([]))"]) {
    const said = py.runPython(`try:\n    exec(${JSON.stringify(code)}, {})\n    said = ""\nexcept Exception as e:\n    said = f"{type(e).__name__}: {e}"\nsaid`);
    assert.ok(said && shown.includes(said), said);
  }
});

test("the steps come just before the errors and tests module", () => {
  assert.equal(MODULES[MODULES.indexOf(TEST_STEPS) + 1].id, "errors-debugging-tests");
});
