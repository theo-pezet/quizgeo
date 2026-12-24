// The advice shown for beginner mistakes, on messages from a real Python.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { explain } from "./errors.mjs";

const real = spawnSync("python3", ["-c", "import sys; print(sys.version_info >= (3, 12))"], { encoding: "utf8" }).stdout?.trim() === "True";
const run = (code) => {
  const made = spawnSync("python3", ["-I", "-c", "import sys, traceback\ntry:\n    exec(compile(sys.stdin.read(), 'main.py', 'exec'), {})\nexcept BaseException:\n    traceback.print_exc()"], { input: code, encoding: "utf8" });
  return made.stderr;
};

test("a common mistake gets its own advice", { skip: real ? false : "needs Python 3.12" }, () => {
  for (const [code, advice] of [
    ["clicks = 3\nprint(click)", "Did you mean clicks?"],
    ["Print(3)", "Did you mean print?"],
    ["[].apend(3)", "Did you mean append?"],
    ["print((1 + 2)", "Add the missing )"],
    ["a = [1, 2", "Add the missing ]"],
    ["print(3))", "one closing bracket too many"],
    ['print("hello)', "add the missing quote"],
    ["print(“hello”)", "curly"],
    ["a = 6 ÷ 2", "Use / to divide"],
    ["a = 6\nb = a / 2 x 100", "write * and not x"],
    ["for i in range(3)\n    print(i)", "Add a colon"],
    ["a = 3\nif a = 3:\n    print(a)", "write =="],
    ["for i in range(3):\nprint(i)", "4 more spaces"],
    ["a = 3\n  b = 4", "spaces it does not need"],
    ["if True:\n        a = 1\n    b = 2", "between two levels"],
    ["a = 07", "Write 7, not 07"],
    ["2nd = 4", "cannot start with a digit"],
    ['print("a" 3)', "missing comma"],
    ["a = 3\nb = a(4)", "missing * or comma"],
    ["def f(a):\n    return a\nf(1, 2)", "more arguments"],
    ["def f(a):\n    return a\nf()", "fewer arguments"],
    ["a = '3' + 4", "Convert the text"],
    ["round(...)", "placeholder"],
  ]) {
    const found = explain(run(code));
    assert.ok(found?.fix.includes(advice), `${code}\n→ ${found?.type}: ${found?.message}\n→ ${found?.fix}`);
  }
});

test("an unclear message keeps the general advice", () => {
  const found = explain('  File "main.py", line 2\n    a b\n      ^\nSyntaxError: invalid syntax\n');
  assert.match(found.fix, /missing colon/);
  assert.match(explain("NameError: name 'zzz' is not defined").fix, /Check the spelling/);
});
