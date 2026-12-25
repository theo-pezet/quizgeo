// One small slip in right code, on messages of a real Python: the advice must
// name that slip. Python itself often says only "invalid syntax".
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { explain } from "./errors.mjs";

const real = spawnSync("python3", ["-c", "import sys; print(sys.version_info >= (3, 12))"], { encoding: "utf8" }).stdout?.trim() === "True";
const PROGRAM = "import sys, traceback\ntry:\n    exec(compile(sys.stdin.read(), 'main.py', 'exec'), {})\nexcept BaseException:\n    traceback.print_exc()";
const fix = (code) => {
  const shown = spawnSync("python3", ["-I", "-c", PROGRAM], { input: code, encoding: "utf8" }).stderr;
  // exec has no source file: put the learner's line back, as the workspace does.
  const said = /File "main\.py", line \d+.*\n {4}/.test(shown) ? shown : shown.replace(/(File "main\.py", line (\d+).*)\n/g, (_, head, n) => `${head}\n    ${code.split("\n")[n - 1].trim()}\n`);
  return explain(said)?.fix ?? "";
};
const CASES = [
  ["a = 1\nif a > 0 && a < 3:\n    pass", /write and, or: not &&/],
  ["n = 1\nn++", /count \+= 1/],
  ["rows = [1, 2]\nkept = [r for r in rows if r = 1]", /write ==/],
  ["def f():\n    Return 2", /writes return without a capital/],
  ["def f():\n    retrn 2", /Did you mean return/],
  ["from math impot sqrt", /from module import name/],
  ["for a b in [(1, 2)]:\n    pass", /for a, b in/],
  ["stock = 1\nprint(stock \"left\")", /stock and a text follow each other/],
  ["a = 3\nb = a / 2 x 100", /write \* and not x/],
  ["def f(a, b):\n    return a b", /a and b follow each other/],
  ["d = {\"a\": \"1\" \"b\": \"2\"}", /comma is missing between two pairs/],
  ["d = {\"a\": 1}\nx = int(d[\"a\")", /The \[ opened before it is still open\. Add \]/],
  ["name = \" a \"\nok = name.strip( == \"a\"", /one \) is missing/],
  ["x = \"_\"join([\"a\"])", /dot is missing before join/],
  ["rows = []\nrowsappend(1)", /dot is missing: rows\.append/],
  ["price = 3\nprint(Total: €\", price)", /quote is missing on this line/],
  ["a = 1\nif (a > 0) {\n    print(a)\n}", /no \{ \} around a block/],
  ["x = 025", /decimal needs its dot: 0\.25/],
];
for (const [code, expected] of CASES) test(code.split("\n").at(-1), { skip: real ? false : "needs Python 3.12" }, () => assert.match(fix(code), expected));

test("right writing is not blamed", { skip: real ? false : "needs Python 3.12" }, () => {
  assert.doesNotMatch(fix("print(round(2.5, ndigits=1) 3)"), /write ==/);
  assert.doesNotMatch(fix("datefromisoformat(\"2026-01-01\")"), /dot is missing/);
  assert.match(fix("else if 2 > 1:\n    pass"), /elif/);
});

test("an error while running reads its line in the code that ran", () => {
  const stderr = 'Traceback (most recent call last):\n  File "main.py", line 2, in <module>\nNameError: name \'rowsappend\' is not defined\n';
  assert.match(explain(stderr, "rows = []\nrowsappend(1)").fix, /dot is missing: rows\.append/);
  assert.match(explain(stderr).fix, /Check the spelling/);
});
