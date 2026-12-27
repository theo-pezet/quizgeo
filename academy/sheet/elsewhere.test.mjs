// Formulas from Excel and Google Sheets that this sheet does not have.
import assert from "node:assert/strict";
import test from "node:test";
import { evaluateSheet, isError } from "./formula.mjs";

const BOUNDS = { cols: 13, rows: 30 };
const cells = { A2: "Search", B2: 100, C2: 4, A3: "Social", B3: 60, C3: 5 };
const value = (formula, level = false) => evaluateSheet({ ...cells, F1: formula }, BOUNDS, level).F1;

test("a real function that is not here is told what to write", () => {
  for (const [formula, advice, level] of [
    ["=SUMPRODUCT(B2:B3,C2:C3)", /B2\*C2\+B3\*C3/], ["=SOMMEPROD(B2:B3;C2:C3)", /B2\*C2\+B3\*C3/, "dates"], ["=POWER(B2,2)", /B2\*B2/],
    ["=IFS(B2>50,1,B2>20,2)", /one IF inside the other/], ["=LET(x,B2,x*2)", /no name/, "dates"], ["=SUBTOTAL(9,B2:B3)", /SUM\(/],
    ["=IFERROR(B2/C2,0)", /IF\(C2=0, 0, B2\/C2\)/], ["=AND(B2>1,C2>1)", /one IF inside/], ["=ET(B2>1;C2>1)", /AND\(/, true], ["=NOT(B2>1)", /contrary/],
    ["=TODAY()", /changes every morning/], ["=DAYS(B3,B2)", /Subtract/, "dates"], ["=DATEDIF(B2,B3,1)", /Subtract/, "dates"],
    ["=FILTER(A2:A3,B2:B3)", /several cells at once/], ["=UNIQUE(A2:A3)", /several cells at once/, "dates"], ["=ARRAYFORMULA(B2:B3*2)", /several cells at once/],
    ["=PMT(0.05/12,12,1000)", /step by step/], ["=NPV(0.1,B2:B3)", /step by step/], ["=MEDIAN(B2:B3)", /exists in other spreadsheets/, "dates"], ["=ROUNDUP(B2/3,0)", /exists in other spreadsheets/],
    ["=Sheet1!B2", /write B2 without a sheet name/], ["='My sheet'!$B$2", /write \$B\$2 without a sheet name/, "dates"], ["=B2>50?1:0", /IF\(condition/], ["=SUM(B2:B3)%", /write \/100/],
  ]) {
    const got = value(formula, level ?? false);
    assert.ok(isError(got), formula);
    assert.match(got.message, advice, formula);
    assert.ok(got.message.length < 200, `${formula}: ${got.message.length}`);
  }
});

test("what is written in the advice works in the sheet", () => {
  assert.equal(value("=B2*C2+B3*C3"), 700);
  assert.equal(value("=IF(B2>50, 1, IF(B2>20, 2, 3))"), 1);
  assert.equal(value("=IF(C2=0, 0, B2/C2)"), 25);
  assert.equal(value("=IF(B2>0, IF(C2>0, 1, 0), 0)"), 1);
  assert.equal(value("=IF(B2>0, 1, IF(C2>0, 1, 0))"), 1);
  assert.equal(value("=SUM(B2:B3)/100"), 1.6);
});

test("a spelling slip and a function of this sheet keep their own advice", () => {
  assert.match(value("=SMU(B2:B3)").message, /SUM/);
  assert.match(value("=SOMME(B2:B3)").message, /SUM\(/);
  assert.match(value("=CAC(B2)").message, /Unknown function/);
  assert.equal(value("=IFERROR(B2/0,7)", "dates"), 7);
  assert.match(value("=TODAY()", "dates").message, /changes every morning/);
});
