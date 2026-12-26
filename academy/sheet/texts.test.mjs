// Sheets for texts (sheet-texts@1): the grammar only opens with its flag, the
// functions answer as a spreadsheet does, and every slip is refused.
import assert from "node:assert/strict";
import test from "node:test";
import { EXERCISES } from "../exercises/registry.mjs";
import { TEXT_SOLUTIONS } from "../exercises/text-sheet.mjs";
import { evaluateSheet, isError, parse, shiftFormula, toCSV } from "./formula.mjs";
import { gradeSheet } from "./grade.mjs";
import { TEXT_FUNCTIONS, numberIn, showSpaces } from "./texts.mjs";

const value = (formula, cells = {}, level = "texts") => {
  const v = evaluateSheet({ ...cells, D9: formula }, { cols: 5, rows: 9 }, level).D9;
  return isError(v) ? v.code : v;
};
const refusal = (formula, level = "texts") => {
  try {
    parse(formula, level);
  } catch (e) {
    return `${e.code} ${e.message}`;
  }
  return "";
};

test("the other sheets still refuse these functions", () => {
  for (const name of [...TEXT_FUNCTIONS, "ISNUMBER", "ISERROR"]) for (const level of [false, true]) assert.match(refusal(`=${name}(A1)`, level), /^#/, `${name} ${level}`);
  // A text made of digits is counted as a number here only.
  assert.equal(value("=A1*2", { A1: "45" }, true), "#VALUE!");
  assert.equal(value("=A1*2", { A1: "45" }), 90);
  assert.equal(value("=A1*2", { A1: "45 EUR" }), "#VALUE!");
});

test("the functions answer as a spreadsheet does", () => {
  const cells = { A1: "  Big   sale ", A2: "FR_search_lamps", A3: "1,290.50 EUR", A4: "Harbor and PINE", B1: 12.5 };
  for (const [formula, expected] of [
    ["=TRIM(A1)", "Big sale"], ["=LEN(A1)", 13], ["=LEN(B1)", 4], ["=LEN(C1)", 0], ["=UPPER(A4)", "HARBOR AND PINE"], ["=PROPER(A4)", "Harbor And Pine"],
    ["=LEFT(A2,2)", "FR"], ["=LEFT(A2)", "F"], ["=LEFT(A2,99)", "FR_search_lamps"], ["=LEFT(A2,0)", ""], ["=RIGHT(A2,5)", "lamps"], ["=RIGHT(A2,0)", ""], ["=LEFT(A2,-1)", "#VALUE!"], ["=LEFT(A2,1.9)", "F"],
    ["=MID(A2,4,6)", "search"], ["=MID(A2,40,6)", ""], ["=MID(A2,0,6)", "#VALUE!"],
    ['=FIND("_",A2)', 3], ['=FIND("_",A2,4)', 10], ['=FIND("pine",A4)', "#VALUE!"], ['=SEARCH("pine",A4)', 12], ['=IFERROR(FIND("z",A4),0)', 0],
    ['=SUBSTITUTE(A2,"_"," ")', "FR search lamps"], ['=SUBSTITUTE(A2,"_"," ",2)', "FR_search lamps"], ['=SUBSTITUTE("a.b","."," ")', "a b"],
    ['=VALUE(SUBSTITUTE(A3," EUR",""))', 1290.5], ["=VALUE(A3)", "#VALUE!"], ['=VALUE("12%")', 0.12], ['=VALUE("1,29")', "#VALUE!"],
    ['=TEXTBEFORE(A2,"_")', "FR"], ['=TEXTAFTER(A2,"_")', "search_lamps"], ['=TEXTAFTER(A2,"_",-1)', "lamps"], ['=TEXTBEFORE(A2,"-")', "#N/A"],
    ['=IF(ISNUMBER(SEARCH("pine",A4)),1,0)', 1], ['=IF(ISNUMBER(FIND("pine",A4)),1,0)', 0], ['=IF(ISERROR(FIND("pine",A4)),1,0)', 1], ["=IF(ISNUMBER(A3),1,0)", 0],
    ['=IF(ISERROR(D9),1,0)', "#CIRC!"],
  ]) assert.equal(value(formula, cells), expected, formula);
  assert.equal(numberIn("45 EUR"), null);
  assert.equal(showSpaces(" a  b "), "␣a␣␣b␣");
});

test("a refused formula says what to write", () => {
  for (const [formula, expected] of [
    ["=GAUCHE(A2,2)", /LEFT/], ["=SUPPRESPACE(A2)", /TRIM/], ["=LEFT A2", /parenthesis after LEFT/], ["=CONCATENATE(A1,A2)", /join texts with &/],
    ["=IF(SEARCH(\"a\",A2),1,0)", /ISNUMBER\(SEARCH/], ["=ISNUMBER(A2)", /first part of IF/], ["=FIND('_',A2)", /double quotes/],
  ]) assert.match(refusal(formula), expected, formula);
  assert.equal(value("=TRIM(A1:A3)", { A1: "a" }), "#VALUE!");
});

test("every exercise: the reference passes on 200 cases, a typed answer never does", () => {
  for (const [id, answers] of Object.entries(TEXT_SOLUTIONS))
    for (let seed = 1; seed <= 200; seed++) {
      const ex = EXERCISES[id + "@1"](seed);
      assert.equal(ex.sheet.variants.length, 9, id);
      assert.deepEqual(Object.keys(answers).sort(), ex.fields.map((f) => f.key).sort(), id);
      const { items } = gradeSheet(ex.sheet, ex.fields, answers);
      assert.ok(items.every((i) => i.status === "correct"), `${id} ${seed} ${JSON.stringify(items.filter((i) => i.status !== "correct"))}`);
      const word = ex.fields[0].options?.[0] ?? String(ex.fields[0].expected);
      for (const typed of [word, `="${word}"`]) assert.equal(gradeSheet(ex.sheet, ex.fields, { ...answers, C2: typed }).items[0].status, "incorrect", typed);
    }
});

test("the texts wanted, worked out another way", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const wanted = (id) => (ex) => Object.fromEntries(ex.fields.filter((f) => f.options).map((f) => [f.key, f.options[f.expected]]));
    const names = EXERCISES["sheet.clean-names@1"](seed), camps = EXERCISES["sheet.campaign-names@1"](seed), costs = EXERCISES["sheet.text-costs@1"](seed);
    for (let r = 2; r <= 7; r++) {
      assert.equal(wanted()(names)["C" + r], names.sheet.cells["A" + r].trim().toLowerCase());
      const [country, kind] = camps.sheet.cells["A" + r].split("_");
      assert.deepEqual([wanted()(camps)["C" + r], wanted()(camps)["D" + r]], [country, kind]);
      assert.equal(wanted()(costs)["D" + r], new RegExp(costs.sheet.cells.G1, "i").test(costs.sheet.cells["A" + r]) ? "Shop" : "Other");
    }
    // Older versions read what is saved: `expected` is always a number.
    for (const ex of [names, camps, costs]) assert.ok(ex.fields.every((f) => Number.isFinite(f.expected)));
  }
});

const graded = (id, seed, way) => {
  const ex = EXERCISES[`sheet.${id}@1`](seed), answers = { ...TEXT_SOLUTIONS["sheet." + id] };
  const [from, first] = way;
  for (const f of ex.fields) if (f.key[0] === from[0] && Number(f.key.slice(1)) <= (from[0] === "F" ? 4 : 7) && Number(f.key.slice(1)) >= Number(from.slice(1))) answers[f.key] = shiftFormula(first, f.key.slice(1) - from.slice(1), 0, "texts");
  return gradeSheet(ex.sheet, ex.fields, answers).items.filter((i) => i.key[0] === from[0]);
};

test("other right ways are accepted", () => {
  for (const [id, ...way] of [
    ["clean-names", "C2", '=LOWER(SUBSTITUTE(A2," ",""))'], ["clean-names", "C2", "=TRIM(LOWER(A2))"],
    ["campaign-names", "C2", '=TEXTBEFORE(A2,"_")'], ["campaign-names", "C2", '=LEFT(A2,FIND("_",A2)-1)'],
    ["campaign-names", "D2", '=TEXTBEFORE(TEXTAFTER(A2,"_"),"_")'], ["campaign-names", "D2", '=MID(A2,FIND("_",A2)+1,FIND("_",A2,FIND("_",A2)+1)-FIND("_",A2)-1)'], ["campaign-names", "D2", '=LEFT(MID(A2,4,99),FIND("_",MID(A2,4,99))-1)'],
    ["text-costs", "C2", "=VALUE(LEFT(B2,LEN(B2)-4))"], ["text-costs", "C2", '=SUBSTITUTE(B2," EUR","")*1'], ["text-costs", "C2", '=VALUE(TEXTBEFORE(B2," "))'],
    ["text-costs", "D2", '=IF(ISERROR(SEARCH($G$1,A2)),"Other","Shop")'], ["text-costs", "D2", '=IF(COUNTIF(A2,"*"&$G$1&"*")>0,"Shop","Other")'], ["text-costs", "D2", '=IF(ISNUMBER(FIND($G$1,LOWER(A2))),"Shop","Other")'],
  ])
    for (let seed = 1; seed <= 60; seed++) assert.ok(graded(id, seed, way).every((i) => i.status === "correct"), `${way} ${seed}`);
});

test("typical slips fail in every case, with the right advice", () => {
  for (const [id, cell, formula, advice] of [
    ["clean-names", "C2", "=LOWER(A2)", /TRIM/], ["clean-names", "C2", "=TRIM(A2)", /LOWER/], ["clean-names", "C2", "=A2", /LOWER.*TRIM/], ["clean-names", "F2", "=SUMIF($A$2:$A$7,E2,$B$2:$B$7)", /Use \$C\$2:\$C\$7/],
    ["campaign-names", "C2", "=LEFT(A2,3)", /1 character too many. Write 2/], ["campaign-names", "C2", "=RIGHT(A2,2)", /Use LEFT/], ["campaign-names", "C2", "=LEFT(A2)", /Here: 2/], ["campaign-names", "C2", '=LEFT(A2,FIND("_",A2))', /Write FIND\("_",A2\)-1/],
    ["campaign-names", "D2", '=MID(A2,4,FIND("_",A2,4))', /not its length/], ["campaign-names", "D2", '=MID(A2,4,FIND("_",A2,4)-3)', /Write FIND\("_",A2,4\)-4/], ["campaign-names", "D2", '=MID(A2,4,FIND("_",A2)-4)', /start looking: 4/],
    ["campaign-names", "D2", '=TEXTAFTER(A2,"_")', /stop before the next/], ["campaign-names", "D2", "=MID(A2,4,6)", /./],
    ["text-costs", "C2", '=SUBSTITUTE(B2," EUR","")', /VALUE\(…\) makes it a number/], ["text-costs", "C2", "=VALUE(B2)", /not a number yet/],
    ["text-costs", "D2", '=IF(ISNUMBER(FIND($G$1,A2)),"Shop","Other")', /SEARCH does not/], ["text-costs", "D2", '=IF(A2=$G$1,"Shop","Other")', /To look inside it/], ["text-costs", "D2", '=IF(ISNUMBER(SEARCH($G$1,A2)),"Other","Shop")', /wrong order/],
    ["text-costs", "D2", '=IF(ISNUMBER(SEARCH("pine",A2)),"Shop","Other")', /Use G1/], ["text-costs", "D2", '=IF(ISNUMBER(SEARCH($G$1,A2)),"shop","other")', /"Shop" and "Other"/],
  ])
    for (let seed = 1; seed <= 25; seed++) {
      const missed = graded(id, seed, [cell, formula]).filter((i) => i.status !== "correct");
      assert.ok(missed.length, `${formula} passes for seed ${seed}`);
      assert.ok(missed.every((i) => i.message), formula);
      assert.match(missed[0].message, advice, `${formula} ${seed}`);
    }
});

test("a text is never a formula in the file, and a long sheet is graded quickly", () => {
  const cells = { A1: "x =1+1", B1: "=MID(A1,3,9)" }, bounds = { cols: 2, rows: 1 };
  assert.match(toCSV(cells, bounds, "formulas", "texts"), /=MID\(A1,3,9\)/);
  assert.doesNotMatch(toCSV(cells, bounds, "values", "texts"), /,"?=1\+1/, "a text cut from another one is protected too");
  const ex = EXERCISES["sheet.campaign-names@1"](1), started = performance.now();
  gradeSheet(ex.sheet, ex.fields, Object.fromEntries(ex.fields.map((f) => [f.key, '=MID(SUBSTITUTE(A3,"_","-"),FIND("_",A3)-LEN(A2),LEN(B2)*2)&RIGHT(A4,3)'])));
  assert.ok(performance.now() - started < 3000, `${performance.now() - started} ms`);
});
