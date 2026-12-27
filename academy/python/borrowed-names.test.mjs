// Habits from JavaScript, SQL or a spreadsheet, and names of another type. The
// messages are the real ones of Python.
import assert from "node:assert/strict";
import test from "node:test";
import { explain } from "./errors.mjs";

const advice = (code, message, head = "") =>
  explain(`Traceback (most recent call last):\n  File "main.py", line 9, in <module>\n    ${code}\nAttributeError: ${message}\n`, `${head}${code}\n`).fix;
const no = (kind, name, near) => `'${kind}' object has no attribute '${name}'${near ? `. Did you mean: '${near}'?` : ""}`;
const CASES = [
  ["n = items.length", no("list", "length"), "len(items)"],
  ["n = order['tags'].length", no("list", "length"), "len(order['tags'])"],
  ["n = row.length", no("dict", "length"), "len(row)"],
  ["n = read_all().length", no("list", "length"), "len(x)"],
  ["name = name.toUpperCase()", no("str", "toUpperCase"), "name.upper()"],
  ["ok = name.startsWith('A')", no("str", "startsWith", "startswith"), "name.startswith("],
  ["if email.includes('@'):", no("str", "includes"), '"word" in email'],
  ["day = order_date.year", no("str", "year"), "date.fromisoformat(order_date)"],
  ["if path.exists():", no("str", "exists"), "Path(path).exists"],
  ["line = names.join(', ')", no("list", "join"), '", ".join(names)'],
  ["total = prices.sum()", no("list", "sum"), "sum(prices)"],
  ["names.push('Lamp')", no("list", "push"), "names.append("],
  ["row.push(3)", no("dict", "push"), 'row["name"] = value'],
  ["pair.append(3)", no("tuple", "append"), "list(pair)"],
  ["seen.append(3)", no("set", "append"), "seen.add("],
  ["text = price.toFixed(2)", no("float", "toFixed"), "round(price, 2)"],
  ["low = math.min(a, b)", "module 'math' has no attribute 'min'. Did you mean: 'sin'?", "without math"],
  ["data = json.parse(text)", "module 'json' has no attribute 'parse'", "json.loads(text)"],
  ["n = gap.hours", no("datetime.timedelta", "hours"), "gap.total_seconds() / 3600"],
  ["parts = f.split(',')", no("_io.TextIOWrapper", "split"), "f.read().split("],
];
for (const [code, message, expected] of CASES) test(code, () => assert.ok(advice(code, message).includes(expected), advice(code, message)));

test("a key read with a dot is still a key", () => {
  assert.match(advice("n = row.count", no("dict", "count")), /row|d\["count"\]/);
  assert.doesNotMatch(advice("n = row.size", no("dict", "size")), /len\(/);
});

test("with NumPy in the program, the advice about arrays stays", () => {
  assert.match(advice("m = values.mean()", no("list", "mean"), "import numpy as np\n"), /array/);
});

test("the objects of the learner and right suggestions keep the usual advice", () => {
  assert.doesNotMatch(advice("n = basket.length", no("Basket", "length")), /len\(/);
  assert.match(advice("items.appendd(3)", no("list", "appendd", "append")), /Did you mean append\?/);
});
