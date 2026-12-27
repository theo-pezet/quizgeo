// Signs of Python, JavaScript, SQL or paper, typed in a formula. Each one stays
// refused; the advice says what to write, and that formula is calculated too.
import assert from "node:assert/strict";
import test from "node:test";
import { evaluateSheet, isError } from "./formula.mjs";

const value = (formula, level = false) => evaluateSheet({ B2: 20, B3: 4, C2: 4, F1: formula }, { cols: 13, rows: 30 }, level).F1;

const SIGNS = [
  // [typed, the advice, level, written as the advice says, result]
  ["=IF(B2>0 and C2>0,1,0)", "IF(B2>0, IF(C2>0, 1, 0), 0)", false, "=IF(B2>0, IF(C2>0, 1, 0), 0)", 1],
  ["=IF(B2>0 && C2>0,1,0)", "IF(B2>0, IF(C2>0, 1, 0), 0)", false, "=IF(B2>0, IF(C2>0, 1, 0), 0)", 1],
  ["=IF(B2>0 or C2>0,1,0)", "IF(B2>0, 1, IF(C2>0, 1, 0))", false, "=IF(B2>0, 1, IF(C2>0, 1, 0))", 1],
  ["=IF(B2>2 and C2>2,1,0)", "AND(B2>2, C2>2)", true, "=IF(AND(B2>2, C2>2),1,0)", 1],
  ["=IF(B2>2 || C2>2,1,0)", "OR(B2>2, C2>2)", "dates", "=IF(OR(B2>2, C2>2),1,0)", 1],
  ["=IF(B2==C2,1,0)", "IF(B2=C2, 1, 0)", false, "=IF(B2=C2, 1, 0)", 0],
  ["=IF(B2!=C2,1,0)", "IF(B2<>C2, 1, 0)", false, "=IF(B2<>C2, 1, 0)", 1],
  ["=IF(B2=>C2,1,0)", ">=.", false, "=IF(B2>=C2,1,0)", 1],
  ["=IF(10<B2<30,1,0)", "IF(B2>10, IF(B2<30, 1, 0), 0)", false, "=IF(B2>10, IF(B2<30, 1, 0), 0)", 1],
  ["=IF(10<B2<30,1,0)", "AND(B2>10, B2<30)", true, "=IF(AND(B2>10, B2<30),1,0)", 1],
  ["=B2²", "B2*B2", false, "=B2*B2", 400],
  ["=√C2", "SQRT(B2)", false, "=SQRT(C2)", 2],
  ["=B2//C2", "one / only", false, "=B2/C2", 5],
  ["=Math.round(B2)", "ROUND(B2, 2)", false, "=ROUND(B2, 2)", 20],
  ["=B2.toFixed(2)", "ROUND(B2, 2)", false, "=ROUND(B2, 2)", 20],
  ["=1,234.5+B2", "1234.5", false, "=1234.5+B2", 1254.5],
  ["=1.234,5+B2", "1234.5", false, "=1234.5+B2", 1254.5],
  ["=IF(B2>2,,1)", "even 0", false, "=IF(B2>2,0,1)", 0],
  ["=SUM(2:3)", "B2:B5", false, "=SUM(B2:B5)", 24],
  ["=SUM(B2:3)", "B2:B5", false, "=SUM(B2:B5)", 24],
  ["=AVERAGE(B2 B3)", "with a comma", false, "=AVERAGE(B2, B3)", 12],
];
for (const [typed, words, level, right, result] of SIGNS)
  test(`${typed} (${level || "numbers"})`, () => {
    const got = value(typed, level);
    assert.ok(isError(got), "still refused");
    assert.ok(got.message.includes(words), got.message);
    assert.equal(value(right, level), result);
  });

test("a text that holds one of these signs is not concerned", () => {
  assert.equal(value('=IF(B2>2,"this and that == 1","no")', "dates"), "this and that == 1");
  assert.doesNotMatch(value('=IF(B2>2,"a and b")', "dates").message, /AND/);
});
