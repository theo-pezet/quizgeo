// The advice for the mistakes a beginner makes in the first steps with dates,
// chance, patterns, tests and arrays. The errors come from the workspace's own
// Python; NumPy is not in the general CI, so its messages are recorded here.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { explain } from "./errors.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const D = "from datetime import date, datetime, timedelta, timezone\n";
const R = "import random\nrng = random.Random(1)\n";
const X = "import re\n";
const REAL = [
  [D + 'date.fromisoformat("28/02/2026")', /strptime/],
  [D + "date(2026, 3, 2) + 30", /timedelta\(days=30\)/],
  [D + "date(2026, 3, 2) - 30", /timedelta\(days=30\)/],
  [D + "timedelta(days=3) > 2", /\.days/],
  ['ordered = "2026-02-26"\nprint("2026-03-02" - ordered)', /date\.fromisoformat/],
  ['a = "3"\nprint(a - "2")', /int\(\) or float\(\)/],
  [D + "datetime(2026, 1, 1) < datetime.now(timezone.utc)", /time zone/],
  [D + "datetime.now(timezone.utc).astimezone(1)", /timezone\(timedelta\(hours=1\)\)/],
  [D + "date.fromisoformat(date(2026, 1, 1))", /already be a date/],
  [D + "timedelta(months=1)", /same length/],
  [D + 'datetime.strptime("%d/%m/%Y", "28/02/2026")', /wrong order/],
  [D + 'datetime.strptime("28/02/2026 10:00", "%d/%m/%Y")', /10:00/],
  [D + "date(2026, 1, 1).astimezone(timezone.utc)", /without a time/],
  ['import datetime\ndatetime.fromisoformat("2026-03-02")', /from datetime import/],
  ["import datetime\ndatetime(2026, 1, 1)", /from datetime import/],
  [D + "date(2026, 3, 2).weekday >= 5", /Add \( \)/],
  [D + "(date(2026, 3, 2) - date(2026, 3, 1)).days()", /\.days is a value/],
  ["import random\nrandom()", /random\.random\(\)/],
  ["import random\nrandom.random(7)", /random\.Random\(7\)/],
  [R + "rng.choice([])", /empty/],
  [R + "rng.sample([1, 2], 3)", /choices/],
  [R + "b = rng.shuffle([1, 2])\nlen(b)", /shuffle\(values\)/],
  ["(-4) ** 0.5 < 1", /negative/],
  [X + 're.search("a", "b")[0]', /if match:/],
  [X + 're.findall(r"\\d", 123)', /str\(\)/],
  [X + 're.findall(r"\\d", ["1"])', /for loop/],
  [X + 're.search("a", "a").group(1)', /pair of \( \)/],
  [X + 're.findall("a", "a").group()', /already gives the texts/],
  ["try:\n    int('two')\nexcept ValueError\n    pass", /colon/],
  ["try:\n    int('2')\nprint(1)", /except just after/],
  ["try:\n    int('two')\nexcept 'ValueError':\n    pass", /without quotes/],
  ["if True:\n    pass\nelse if 2 > 1:\n    pass", /elif/],
  ["def test_a():\n\ndef test_b():\n    assert 1", /4 more spaces/],
  ["import pytest", /test_/],
  ["values = [1]\nvalues.sum()", /sum\(values\)/],
  ["values = [1.234]\nvalues.round(2)", /np\.array\(values\)/],
  ["values = [24, 12]\nvalues * 1.2", /np\.array\(values\)/],
  ["values = [1, 2]\nvalues.mean()", /np\.array\(values\)/],
];

test("each real mistake gets advice about its own cause", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {}, stderr: () => {} });
  py.runPython(`import traceback, linecache
def _fail(src):
    linecache.cache["main.py"] = (len(src), None, src.splitlines(True), "main.py")
    try:
        exec(compile(src, "main.py", "exec"), {"__name__": "__main__"})
    except Exception as e:
        return "".join(traceback.format_exception(e))
    return ""`);
  const fail = py.globals.get("_fail");
  for (const [code, advice] of REAL) {
    const said = explain(fail(code));
    assert.ok(said, "no error: " + code);
    assert.ok(said.fix.length < 240, said.fix);
    assert.match(said.fix, advice, `${code}\n→ ${said.type}: ${said.message}\n→ ${said.fix}`);
  }
});

test("the messages of NumPy get advice too", () => {
  for (const [message, advice] of [
    ["numpy.exceptions.AxisError: axis 2 is out of bounds for array of dimension 2", /axis=0 goes down the rows/],
    ["IndexError: index 4 is out of bounds for axis 1 with size 4", /last one is 3, .*no column 4/],
    ["IndexError: index 0 is out of bounds for axis 0 with size 0", /empty/],
    ["IndexError: too many indices for array: array is 1-dimensional, but 2 were indexed", /one position/],
    ["IndexError: boolean index did not match indexed array along axis 0; size of axis is 3 but size of corresponding boolean axis is 2", /same length/],
    ["ValueError: cannot reshape array of size 12 into shape (5,2)", /rows × columns = 12/],
    ["ValueError: setting an array element with a sequence. The requested array has an inhomogeneous shape after 1 dimensions.", /same length/],
    ["numpy._core._exceptions._UFuncOutputCastingError: Cannot cast ufunc 'multiply' output from dtype('float64') to dtype('int32') with casting rule 'same_kind'", /new array/],
    ["TypeError: the resolved dtypes are not compatible with add.reduce. Resolved (dtype('<U2'), dtype('<U2'), dtype('<U4'))", /astype\(float\)/],
    ["TypeError: only integer scalar arrays can be converted to a scalar index", /np\.array\(values\)\[mask\]/],
    ["TypeError: 'numpy.ndarray' object is not callable", /with \[ \]/],
    ["AttributeError: 'numpy.ndarray' object has no attribute 'append'", /list first/],
  ]) assert.match(explain(message)?.fix ?? "", advice, message);
});

test("the function a project leaves to write is named as such, not as a fault", () => {
  const said = explain('Traceback (most recent call last):\n  File "/project/search/report.py", line 11, in is_brand\n    raise NotImplementedError\nNotImplementedError\n');
  assert.match(said.what ?? JSON.stringify(said), /still to write/);
  assert.match(said.fix, /Replace the line raise NotImplementedError/);
});

test("the error names the learner's own file and line, never a library's", () => {
  const at = (stderr) => explain(stderr).at;
  const trace = (...frames) => `Traceback (most recent call last):\n${frames.map(([f, l]) => `  File "${f}", line ${l}, in f\n    code\n`).join("")}ValueError: bad\n`;
  assert.deepEqual(at(trace(["main.py", 3])), { file: "main.py", line: 3 });
  assert.deepEqual(at(trace(["/project/main.py", 8], ["/project/search/report.py", 11])), { file: "search/report.py", line: 11 });
  assert.deepEqual(at(trace(["/project/main.py", 8], ["/lib/python3.14/csv.py", 120])), { file: "main.py", line: 8 });
  assert.equal(at("ValueError: bad\n"), null);
});
