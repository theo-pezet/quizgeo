// The messages are the real ones of NumPy 2 and pandas 3, taken on right
// solutions where one slip was made.
import assert from "node:assert/strict";
import test from "node:test";
import { explain } from "./errors.mjs";

const HEAD = "import numpy as np\nimport pandas as pd\n";
const advice = (line, error, before = "") => {
  const source = HEAD + before + line + "\n", at = source.split("\n").length - 1;
  return explain(`Traceback (most recent call last):\n  File "main.py", line ${at}, in <module>\n${error}\n`, source).fix;
};
const CASES = [
  ["total = npsum(values)", "NameError: name 'npsum' is not defined", /A dot is missing: np\.sum/],
  ["X = array([1, 2])", "NameError: name 'array' is not defined. Did you forget to import 'array'?", /write np\.array/],
  ["s = std(values)", "NameError: name 'std' is not defined. Did you mean: 'str'?", /write np\.std/],
  ["df = read_csv(path)", "NameError: name 'read_csv' is not defined", /write pd\.read_csv/],
  ["total = orders[price].sum()", "NameError: name 'price' is not defined. Did you mean: 'print'?", /between quotes: \["price"\]/],
  ["total = int(orders[big].sum)", "TypeError: int() argument must be a string, a bytes-like object or a real number, not 'method'", /write \.sum\(\)/],
  ["kind = values.dtype()", "TypeError: 'numpy.dtypes.Int64DType' object is not callable", /\.dtype is a value/],
  ["X = np.array([1.0, 2.0], [3.0, 4.0])", "TypeError: Field elements must be 2- or 3-tuples, got '3.0'", /np\.array\(\[\[1, 2\], \[3, 4\]\]\)/],
  ["big = tp > \"0\"", "TypeError: '>' not supported between instances of 'int' and 'str'", /Between quotes, 0 is a text/],
  ["big = prices >= limit", "numpy._core._exceptions._UFuncNoLoopError: ufunc 'greater_equal' did not contain a loop with signature matching types", /Numbers and texts are mixed/],
  ["import pndas", "ModuleNotFoundError: No module named 'pndas'", /Did you mean pandas\?/],
  ["s = np.std(values, ais=0)", "TypeError: std() got an unexpected keyword argument 'ais'. Did you mean 'axis'?", /Did you mean axis=\?/],
  ["s = names.strstrip()", "AttributeError: 'Series' object has no attribute 'strstrip'", /A dot is missing: \.str\.strip/],
];
for (const [line, error, expected] of CASES) test(line, () => assert.match(advice(line, error), expected));

test("a key written in two ways is shown", () => {
  assert.match(advice('print(row["clcks"])', "KeyError: 'clcks'", 'row = {"clicks": 3}\n'), /writes both "clcks" and "clicks"/);
  assert.doesNotMatch(advice('print(row["price"])', "KeyError: 'price'", 'row = {"clicks": 3}\n'), /writes both/);
});

test("a typing error on a raise line is not a wanted stop", () => {
  assert.match(advice('raise ValueError("empty"', "    raise ValueError(\"empty\"\n                    ^\nSyntaxError: '(' was never closed"), /Add the missing \)/);
  assert.match(advice('raise ValueError("empty")', "ValueError: empty"), /on purpose/);
});

test("without the import, or for a name the program defines, the usual advice stays", () => {
  const plain = explain('  File "main.py", line 1, in <module>\nNameError: name \'mean\' is not defined\n', "print(mean([1, 2]))\n").fix;
  assert.doesNotMatch(plain, /NumPy/);
  assert.match(advice("print(rows[indx])", "NameError: name 'indx' is not defined. Did you mean: 'index'?", "index = 1\n"), /Did you mean index\?/);
});
