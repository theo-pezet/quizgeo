// Three places where the sheet of the lab and a real spreadsheet differed.
// Found by comparing formulas drawn at random with LibreOffice 24.2.
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSheet } from "./formula.mjs";

const CELLS = { A1: "Search", A2: "Email", B1: 10, B2: 20, C1: "x", F1: 0, F2: 10 };
const value = (formula, level = "dates") => {
  const v = evaluateSheet({ ...CELLS, D1: formula }, undefined, level, ["D1"]).D1;
  return v?.code ?? v;
};

test("an empty cell is equal to an empty text and to 0", () => {
  for (const [formula, wanted] of [
    ['=IF(A3="","to fill in","done")', "to fill in"],
    ['=IF(""=A3,"to fill in","done")', "to fill in"],
    ['=IF(A3<>"","done","to fill in")', "to fill in"],
    ['=IF(A1="","to fill in","done")', "done"],
    ['=IF(A3=0,"zero","other")', "zero"],
    ['=IF(A3=A4,"same","other")', "same"],
    ['=IF(A3="Email","yes","no")', "no"],
    ['=IF(B3<1,"low","high")', "low"],
    ['=IF(IFERROR(A3,"none")="","to fill in","done")', "to fill in"],
  ]) for (const level of [true, "texts", "dates"]) assert.equal(value(formula, level), wanted, formula);
  assert.equal(value('=IF(ISNUMBER(B3),"a number","not a number")'), "not a number");
});

test("an empty cell stays empty through IF, IFERROR and a lookup", () => {
  for (const [formula, wanted] of [
    ['=IFERROR(A3,"none")&"-"', "-"],
    ['=IF(B1>5,A3,A1)&"-"', "-"],
    ['=VLOOKUP("Email",A1:C2,3,FALSE)&"-"', "-"],
    ['=XLOOKUP("Email",A1:A2,C1:C2)&"-"', "-"],
    ["=B1+IFERROR(B3,5)", 10],
    ["=IF(B1>5,B3,B1)", 0], // alone in a cell, it shows 0
    ['=VLOOKUP("Email",A1:C2,3,FALSE)', 0],
    ['=LEN(IFERROR(A3,"none"))', 0],
  ]) assert.equal(value(formula), wanted, formula);
});

test("AVERAGE, MIN and MAX skip an empty cell given alone", () => {
  for (const level of [false, true, "dates"]) {
    assert.equal(value("=AVERAGE(B1,B2,B3)", level), 15);
    assert.equal(value("=AVERAGE(B1:B2,B3)", level), 15);
    assert.equal(value("=MIN(B1,B3)", level), 10);
    assert.equal(value("=SUM(B1,B3)", level), 10);
    assert.equal(value("=MIN(B1,0)", level), 0, "a typed 0 counts");
    assert.equal(value("=MIN(B1,F1)", level), 0, "a cell with 0 counts");
    assert.equal(value("=AVERAGE(B3,B4)", level), "#DIV/0!");
  }
});

test("ROUND sends a last 5 up, whatever the computer stores", () => {
  for (const [formula, wanted] of [["=ROUND(8.325,2)", 8.33], ["=ROUND(1.005,2)", 1.01], ["=ROUND(-8.325,2)", -8.33], ["=ROUND(1234.565,2)", 1234.57], ["=ROUND(2.5,0)", 3], ["=ROUND(8.3249,2)", 8.32], ["=ROUND(0,2)", 0], ["=ROUND(45.5*0.05,2)", 2.28]])
    assert.equal(value(formula, false), wanted, formula);
  // Every price in cents and a half between 0 and 100 euros.
  for (let cents = 0; cents < 10000; cents++) {
    const text = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}5`;
    assert.equal(value(`=ROUND(${text},2)`, false), (cents + 1) / 100, text);
  }
});
