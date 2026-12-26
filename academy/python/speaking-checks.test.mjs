// A check without a message says what it saw, as pytest does (harness.py).
// The verdict must stay the one of plain Python: same order, each side once.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { failureHtml, returnedNothing } from "./check-help.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
let env;
async function harness() {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return null;
  if (env) return env;
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const ns = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: ns });
  return (env = { py, ns });
}
async function check({ py, ns }, code, tests) {
  const mine = py.globals.get("dict")();
  await ns.get("run_main")(code, mine);
  return ns.get("run_tests")(mine, tests, 1, "").toJs({ dict_converter: Object.fromEntries });
}
const one = (body) => `def test_it():\n    """it works."""\n${body.split("\n").map((l) => "    " + l).join("\n")}\n`;

test("the message gives the condition, then what each side is", async (t) => {
  const h = await harness();
  if (!h) return t.skip("Pyodide not found");
  const code = "def total(xs, fee=0):\n    return sum(xs) + 1 if xs else None\nclass Odd:\n    def __repr__(self):\n        raise ValueError('no')\n";
  for (const [body, message] of [
    ["assert total([1, 2]) == 3", "total([1, 2]) == 3\ntotal([1, 2]) is: 4"],
    ["orders = [5]\nassert total(orders, fee=2) == 5", "total(orders, fee=2) == 5\ntotal(orders, fee=2) is: 6\norders is: [5]"],
    ["wanted = {'a': 1}\nassert {'a': total([1])}['a'] == wanted['a']", "{'a': total([1])}['a'] == wanted['a']\n{'a': total([1])}['a'] is: 2\nwanted['a'] is: 1"],
    ["assert total([1]) > 0 and total([]) == 0", "total([]) == 0\ntotal([]) is: None"],
    ["assert abs(total([1]) - 1) < 0.01", "abs(total([1]) - 1) < 0.01\ntotal([1]) is: 2"],
    ["assert not total([1])", "not total([1])\ntotal([1]) is: 2"],
    ["assert isinstance(total([1]), str)", "isinstance(total([1]), str)\ntotal([1]) is: 2"],
    ["for n in range(3):\n    assert total([n]) != 2", "total([n]) != 2\ntotal([n]) is: 2"],
    ["assert Odd() == 1", "Odd() == 1\nOdd() is: a value that cannot be shown (ValueError)"],
    ["got = total([1])\nassert got == 1, got", "got == 1\ngot is: 2"],
    ["got = {'n': total([1])}\nassert got['n'] > 0 and got['n'] == 1, got", "got['n'] == 1\ngot['n'] is: 2\ngot is: {'n': 2}"],
    ["day = 5\nassert total([1]) == 1, (day, 3, total([1]))", "total([1]) == 1\ntotal([1]) is: 2\nday is: 5"],
    ["a, b = {'x': {'ctr': 3, 'n': 1}}, {'x': {'n': 1, 'ctr': 4}}\nassert a == b", "a == b\na is: {'x': {'ctr': 3, 'n': 1}}\nb is: {'x': {'n': 1, 'ctr': 4}}\nFirst difference: ['x']['ctr'] is 3 on the left, 4 on the right"],
    ["a = [1]\nassert a == [1, 2]", "a == [1, 2]\na is: [1]\nFirst difference: 1 item on the left, 2 on the right"],
    ["a = {'n': 1}\nassert a == {'n': 1, 'm': 2}", "a == {'n': 1, 'm': 2}\na is: {'n': 1}\nFirst difference: 'm' is missing on the left"],
    ["a = 'x' * 60 + 'end'\nassert a == 'x' * 60 + 'End'", `a == 'x' * 60 + 'End'\na is: '${"x".repeat(60)}end'\n'x' * 60 + 'End' is: '${"x".repeat(60)}End'\nFirst difference: character 61, in 'xxxxxxxxxxend' on the left, 'xxxxxxxxxxEnd' on the right`],
    ["assert total([1]) == 1, 'said by the exercise'", null],
  ]) {
    const [r] = await check(h, code, one(body));
    assert.equal(r.ok, false);
    assert.equal(r.message, message === null ? "said by the exercise" : "This must be true: " + message, body);
  }
  const [long] = await check(h, "def f(n):\n    return ['a long word'] * n", one("n = 5000\nassert f(n) == [f(300), 'x' * 900]"));
  assert.ok(long.message.length < 600 && / …/.test(long.message), String(long.message.length));
});

test("each side is calculated once, from left to right, and only as far as needed", async (t) => {
  const h = await harness();
  if (!h) return t.skip("Pyodide not found");
  const code = "seen = []\ndef f(x):\n    seen.append(x)\n    return x\n";
  for (const [body, seen, ok] of [
    ["assert f(1) == f(2)", [1, 2], false],
    ["assert f(1) == 1 and f(2) == 3 and f(4) == 4", [1, 2], false],
    ["assert f(0) or f(5)", [0, 5], true],
    ["assert 0 < f(1) < f(3)", [1, 3], true],
    ["assert abs(f(3) - f(2)) < f(1)", [3, 2, 1], false],
    ["assert f(1) in [f(1), f(2)]", [1, 1, 2], true],
  ]) {
    const [r, order] = await check(h, code, one(body) + `def test_order():\n    """order."""\n    assert seen == ${JSON.stringify(seen)}, seen\n`);
    assert.deepEqual([r.ok, order.ok], [ok, true], body + " " + order.message);
  }
});

test("the learner's own test files speak too, and stay ordinary modules", async (t) => {
  const h = await harness();
  if (!h) return t.skip("Pyodide not found");
  const files = {
    "/project/shop.py": "def total(xs):\n    assert xs == [1], 'mine'\n    return 5\n",
    "/project/tests/test_shop.py": "from __future__ import annotations\nfrom shop import total\nfrom tests.helper import ONE\n\ndef test_total():\n    assert total(ONE) == 1\n\ndef test_file():\n    assert __name__ == 'tests.test_shop' and __file__.endswith('test_shop.py')\n",
    "/project/tests/helper.py": "ONE = [1]\nassert ONE\n",
    "/project/test_broken.py": "def test_x(:\n",
  };
  h.py.runPython("import os, sys\nos.makedirs('/project/tests', exist_ok=True)\nsys.path.insert(0, '/project')");
  for (const [path, text] of Object.entries(files)) h.py.FS.writeFile(path, text);
  const before = h.py.runPython("len(sys.meta_path)");
  const got = h.ns.get("run_test_files")(h.py.toPy(["tests/test_shop.py", "test_broken.py"])).toJs({ dict_converter: Object.fromEntries });
  assert.deepEqual(got.map((r) => [r.name, r.ok]), [["test_total", false], ["test_file", true], ["test_broken.py", false]]);
  assert.equal(got[0].message, "This must be true: total(ONE) == 1\ntotal(ONE) is: 5\nONE is: [1]");
  assert.match(got[2].message, /^SyntaxError: .*test_broken\.py, line 1/);
  assert.equal(h.py.runPython("len(sys.meta_path)"), before);
});

const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;");
test("on the page: one line for each side, always as text", () => {
  const html = failureHtml(esc, "This must be true: f(x) == 2\nf(x) is: '<b> is: 3'\nx is: [1]", "", "");
  assert.equal(html, `<span class="tiny">This must be true:<br><code>f(x) == 2</code><br>Here:</span><ul class="tiny checksides"><li><code>f(x)</code> is <code>'&lt;b> is: 3'</code></li><li><code>x</code> is <code>[1]</code></li></ul>`);
  assert.equal(failureHtml(esc, "This must be true: any(xs)", "", ""), `<span class="tiny">This must be true:<br><code>any(xs)</code></span>`);
  assert.match(failureHtml(esc, "This must be true: a == b\na is: [1]\nb is: [2]\nFirst difference: [0] is 1 on the left, 2 on the right", "", ""), /<li>First difference: <code>\[0\] is 1 on the left, 2 on the right<\/code><\/li><\/ul>$/);
  const told = new Set();
  const nan = failureHtml(esc, "This must be true: abs(m - 2) < 0.1\nm is: np.float64(nan)", "", "", { told });
  assert.match(nan, /<code>m<\/code> is <code>nan<\/code>.*→ nan is a number that is missing/);
  assert.doesNotMatch(failureHtml(esc, "This must be true: abs(m - 2) < 0.1\nm is: nan", "", "", { told }), /missing/, "said once");
  assert.match(failureHtml(esc, "expected 2, got [np.float64(-1.5e-07), np.int64(3), np.True_]", "", ""), /got \[-1\.5e-07, 3, True\]/);
  assert.ok(returnedNothing("This must be true: f(x) == 2\nf(x) is: None\nx is: [1]"));
  assert.ok(!returnedNothing("This must be true: f(x) == wanted\nf(x) is: 2\nwanted is: None"));
});
