// Sheets for tables (sheet-tables@1): criteria, lookups, texts, and the
// advice given on a wrong formula.
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSheet, isError, parse, shiftFormula, toCSV } from "./formula.mjs";
import { criterion, fits } from "./tables.mjs";
import { gradeSheet } from "./grade.mjs";
import { EXERCISES } from "../exercises/registry.mjs";
import { SHEET_SOLUTIONS } from "../exercises/tables-sheet.mjs";

const DATA = {
  A1: "Search", A2: "email", A3: "Email", A4: "Email ", A6: "Social",
  B1: 10, B2: 20, B3: "30 EUR", B4: 40, B5: 50, B6: "60",
  D1: 0, D2: 100, D3: 500, E1: 0, E2: 5, E3: 10,
};
const run = (formula, more = {}) => {
  const v = evaluateSheet({ ...DATA, ...more, H1: formula }, { cols: 8, rows: 10 }, true).H1;
  return isError(v) ? v.code : v;
};
const refusal = (formula) => {
  try {
    parse(formula, true);
  } catch (e) {
    return `${e.code} ${e.message}`;
  }
  return "accepted";
};

test("criteria: words, signs, wildcards, empty cells", () => {
  for (const [formula, expected] of [
    ['=COUNTIF(A1:A6,"Email")', 2], // any case; the space at the end counts
    ['=COUNTIF(A1:A6,"<>Email")', 4], // the empty cell is not Email
    ['=COUNTIF(A1:A6,"*mail*")', 3],
    ['=COUNTIF(A1:A6,"S?????")', 2],
    ['=COUNTIF(A1:A6,"<>")', 5],
    ['=COUNTIF(B1:B6,">=20")', 3], // texts are never compared with a number
    ['=COUNTIF(B1:B6,">"&B2)', 2],
    ['=COUNTIF(B1:B6,60)', 1], // a number stored as text is found, as in Excel
    ['=SUMIF(A1:A6,"Email",B1:B6)', 20], // "30 EUR" is skipped
    ['=SUMIF(B1:B6,">15")', 110],
    ['=SUMIF(A1:A6,"Nobody",B1:B6)', 0],
    ['=AVERAGEIF(B1:B6,"<30")', 15],
    ['=AVERAGEIF(A1:A6,"Nobody",B1:B6)', "#DIV/0!"],
    ['=SUMIFS(B1:B6,A1:A6,"*mail*",B1:B6,">20")', 40],
    ['=COUNTIFS(A1:A6,"Email",B1:B6,20)', 1],
    ['=AVERAGEIFS(B1:B6,A1:A6,"S*",B1:B6,"<>0")', 10],
    ["=COUNTA(B1:B7)", 6],
    ["=COUNT(B1:B7)", 4],
    ["=SUMIF(A1:A6,\"Email\",B1:B5)", "#VALUE!"],
    ['=COUNTIF(B1:B6,">=B2")', "#VALUE!"],
    ['=COUNTIF(A1:A99,"x")', "#REF!"],
    ['=COUNTIF("Email",A1:A6)', "#VALUE!"],
  ]) assert.equal(run(formula), expected, formula);
});

test("a criterion never becomes a pattern that can freeze the page", () => {
  const started = performance.now();
  assert.equal(fits("*a".repeat(28) + "b", "a".repeat(60)), false);
  assert.equal(criterion("(a+)+$")("(a+)+$"), true, "the other signs are only letters");
  assert.ok(performance.now() - started < 50);
});

test("lookups: exact, by band, not found", () => {
  for (const [formula, expected] of [
    ['=XLOOKUP("social",A1:A6,B1:B6)', "60"],
    ['=XLOOKUP("Nobody",A1:A6,B1:B6)', "#N/A"],
    ['=XLOOKUP("Nobody",A1:A6,B1:B6,0)', 0],
    ['=XLOOKUP("Search",A1:A6,B1:B5)', "#VALUE!"],
    ['=XLOOKUP("Search",A1:B6,B1:C6)', "#VALUE!"],
    ['=VLOOKUP("Search",A1:B6,2,FALSE)', 10],
    ['=VLOOKUP("Search",A1:B6,3,FALSE)', "#REF!"],
    ['=VLOOKUP("Search",A1:B6,0,FALSE)', "#VALUE!"],
    ["=VLOOKUP(99,D1:E3,2,TRUE)", 0],
    ["=VLOOKUP(100,D1:E3,2,TRUE)", 5],
    ["=VLOOKUP(9999,D1:E3,2)", 10],
    ["=VLOOKUP(-1,D1:E3,2,TRUE)", "#N/A"],
    ["=VLOOKUP(99,D1:E3,2,FALSE)", "#N/A"],
    ['=VLOOKUP("Email",A1:B6,2,TRUE)', "#N/A"], // not sorted: refused, not guessed
    ['=IFERROR(VLOOKUP("Nobody",A1:B6,2,FALSE),0)', 0],
    ["=IFERROR(B1/D1,-1)", -1],
    ["=IFERROR(H1,0)", "#CIRC!"],
  ]) assert.equal(run(formula), expected, formula);
});

test("texts, &, AND and OR", () => {
  for (const [formula, expected] of [
    ['=IF(A2="EMAIL",1,0)', 1],
    ['=IF(A4="Email",1,0)', 0],
    ['=IF(A1=10,1,0)', 0],
    ['=IF(A1>10,1,0)', "#VALUE!"],
    ["=IF(AND(B1>=10,B2>=30),1,0)", 0],
    ["=IF(OR(B1>=30,AND(B2=20,B4=40)),1,0)", 1],
    ['=A1&"-"&B1', "Search-10"],
    ['=A5&"-"', "-"], // an empty cell joins as nothing
    ["=ABS(B1-B2)", 10],
    ["=A1+1", "#VALUE!"],
    ["=SUMIF(A1:A6,“Search”,B1:B6)", 10], // quotes typed by a phone
    ["=B2−B1", 10],
  ]) assert.equal(run(formula), expected, formula);
  assert.equal(shiftFormula('=COUNTIF($A$1:A1,"A1")', 2, 0, true), '=COUNTIF($A$1:A3,"A1")', "a text never moves");
});

test("a sheet that does not ask for tables reads what it always read", () => {
  for (const text of ['=SUMIF(A1:A6,"Email",B1:B6)', "=COUNTA(B1:B6)", '=IF(B1>1,"a","b")', "=IF(AND(B1>1,B2>1),1,0)", "=B1&B2", "=ABS(B1)", "=VLOOKUP(B1,D1:E3,2,TRUE)"]) {
    assert.throws(() => parse(text), text);
    assert.doesNotThrow(() => parse(text, true), text);
  }
});

test("nothing outside the language gets in, and nothing dangerous gets out", () => {
  for (const text of ['=HYPERLINK("http://a.b","x")', '=WEBSERVICE("http://a.b")', '=cmd|"/c calc"!A1', "=INDIRECT(\"A1\")", "=constructor(1)", '="a', `="${"a".repeat(61)}"`, "=AND(B1>1,B2>1)", "=SUM((B1:B2))", "=COUNTIF(A1:A6,>=2)"]) assert.throws(() => parse(text, true), text);
  const csv = toCSV({ A1: '=COUNTIF(B1:B2,"x")', B1: "=HYPERLINK(\"a\")", B2: "+1" }, { cols: 2, rows: 2 }, "formulas", true);
  assert.equal(csv, '"=COUNTIF(B1:B2,""x"")","\'=HYPERLINK(""a"")"\r\n,\'+1\r\n');
});

test("a refused formula says what to write", () => {
  for (const [text, expected] of [
    ["=SOMME.SI(A1:A6;\"Email\";B1:B6)", /use SUMIF/],
    ["=NB.SI.ENS(A1:A6;\"Email\")", /use COUNTIFS/],
    ["=RECHERCHEV(A1;A1:B6;2;FAUX)", /use VLOOKUP/],
    ["=VLOOKUP(A1,A1:B6,2,FAUX)", /write FALSE/],
    ["=INDEX(A1:A6,2)", /use XLOOKUP/],
    ["=SUMIF(A1:A6,Email,B1:B6)", /between quotes: "Email"/],
    ["=SUMIF(A1:A6,'Email',B1:B6)", /double quotes/],
    ['=SUMIF(A1:A6,"Email,B1:B6)', /starts and ends with a quote/],
    ["=COUNTIF(B1:B6,>=20)", /">=20"/],
    ["=COUNTIF(B1:B6,>=B2)", /">="&B2/],
    ["=COUNTIF A1:A6", /parenthesis after COUNTIF/],
    ["=AND(B1>1,B2>1)", /first part of IF/],
    ["=B1:B6", /inside a function/],
    ["=B1*1,5", /1\.5, not 1,5/],
  ]) assert.match(refusal(text), expected, text);
});

test("every exercise: the reference passes on 200 cases, whatever is typed inside fails", () => {
  for (const [id, answers] of Object.entries(SHEET_SOLUTIONS))
    for (let seed = 1; seed <= 200; seed++) {
      const ex = EXERCISES[id + "@1"](seed);
      assert.equal(ex.sheet.variants.length, 9, id);
      assert.deepEqual(Object.keys(answers).sort(), ex.fields.map((f) => f.key).sort(), id);
      const { items } = gradeSheet(ex.sheet, ex.fields, answers);
      assert.ok(items.every((i) => i.status === "correct"), `${id} ${seed} ${JSON.stringify(items.filter((i) => i.status !== "correct").map((i) => [i.key, i.message]))}`);
      for (const f of ex.fields.slice(0, 1)) assert.equal(gradeSheet(ex.sheet, ex.fields, { ...answers, [f.key]: String(f.expected) }).items[0].status, "incorrect", "a typed number");
    }
});

test("other right ways are accepted", () => {
  const down = (col, from, to, make) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [col + (from + i), make(from + i)]));
  const other = {
    "sheet.sumif": [down("F", 2, 4, (r) => `=SUMIFS(C$2:C$11,B$2:B$11,E${r})`), down("G", 2, 4, (r) => `=COUNTIFS(B$2:B$11,E${r})`), down("F", 2, 4, (r) => `=SUMIF($B$2:$C$11,E${r},$C$2:$D$11)`)],
    "sheet.threshold": [{ E4: '=SUM(B2:B11)-SUMIF(B2:B11,"<"&E1)', E6: '=(SUM(B2:B11)-E4)/(COUNT(B2:B11)-E3)' }, { E3: '=COUNT(B2:B11)-COUNTIF(B2:B11,"<"&E1)' }],
    "sheet.lookup": [down("C", 2, 6, (r) => `=VLOOKUP(A${r},$F$2:$H$6,3,FALSE)`), down("C", 2, 6, (r) => `=SUMIF($F$2:$F$6,A${r},$H$2:$H$6)`)],
    "sheet.bands": [down("C", 2, 6, (r) => `=IF(B${r}>=$F$5,$G$5,IF(B${r}>=$F$4,$G$4,IF(B${r}>=$F$3,$G$3,0)))`), down("C", 2, 6, (r) => `=VLOOKUP(B${r},$F$2:$G$5,2)`)],
    "sheet.missing": [down("C", 2, 6, (r) => `=IFERROR(VLOOKUP(A${r},$F$2:$G$5,2,FALSE),0)`), down("C", 2, 6, (r) => `=IFERROR(XLOOKUP(A${r},$F$2:$F$5,$G$2:$G$5),0)`)],
    "sheet.duplicates": [down("D", 2, 8, (r) => `=IF(COUNTIF($A$2:A${r},A${r})>1,0,1)`), { B11: "=COUNTA(A2:A8)-SUM(D2:D8)" }],
    "sheet.reconcile": [{ D9: "=SUM(B2:B7)-SUM(G2:G6)" }, { D10: "=COUNTA(A2:A7)-COUNTIF(D2:D7,0)" }],
  };
  for (const [id, ways] of Object.entries(other))
    for (const way of ways)
      for (let seed = 1; seed <= 40; seed++) {
        const ex = EXERCISES[id + "@1"](seed);
        const { items } = gradeSheet(ex.sheet, ex.fields, { ...SHEET_SOLUTIONS[id], ...way });
        assert.ok(items.every((i) => i.status === "correct"), `${id} ${seed} ${JSON.stringify(way)} ${JSON.stringify(items.filter((i) => i.status !== "correct").map((i) => i.message))}`);
      }
});

test("typical slips fail in every case, with the right advice", () => {
  const cell = (id, seed, c) => EXERCISES[id + "@1"](seed).sheet.cells[c];
  for (const [id, key, formula, expected] of [
    ["sheet.sumif", "F2", () => "=SUMIF($C$2:$C$11,E2,$B$2:$B$11)", /wrong order: SUMIF\(where to look/],
    ["sheet.sumif", "F2", (s) => `=SUMIF(B2:B11,"${cell("sheet.sumif", s, "E2")}",C2:C11)`, /Use E2, the cell that holds it/],
    ["sheet.sumif", "F2", () => "=COUNTIF(B2:B11,E2)", /COUNTIF counts the lines/],
    ["sheet.sumif", "G2", () => "=SUMIF(B2:B11,E2,C2:C11)", /To count the lines, use COUNTIF/],
    ["sheet.sumif", "F2", () => "=SUMIF(B2:B11,E2)", /third part: C2:C11/],
    ["sheet.sumif", "F2", () => "=SUMIFS(B2:B11,E2,C2:C11)", /order of SUMIF/],
    ["sheet.threshold", "E3", () => '=COUNTIF(B2:B11,">"&E1)', /Write >= and not >/],
    ["sheet.threshold", "E3", () => '=COUNTIF(B2:B11,">=E1")', /only text.*">="&E1/],
    ["sheet.threshold", "E3", (s) => `=COUNTIF(B2:B11,">=${cell("sheet.threshold", s, "E1")}")`, /Join the sign and the cell: ">="&E1/],
    ["sheet.lookup", "C2", () => "=XLOOKUP(A2,H2:H6,F2:F6)", /wrong order: XLOOKUP/],
    ["sheet.lookup", "C2", () => "=XLOOKUP(A2,F2:F6,G2:G6)", /Use H2:H6/],
    ["sheet.lookup", "C2", () => "=VLOOKUP(A2,F2:H6,2,FALSE)", /here, 3/],
    ["sheet.lookup", "C2", () => "=VLOOKUP(A2,F2:H6,3)", /Add FALSE/],
    ["sheet.bands", "C2", () => "=VLOOKUP(B2,F2:G5,2,FALSE)", /end with TRUE/],
    ["sheet.missing", "C4", () => "=XLOOKUP(A4,F2:F5,G2:G5)", /fourth part: 0/],
    ["sheet.text-amounts", "E3", () => "=COUNT(B2:B10)", /COUNTA counts every filled cell/],
    ["sheet.duplicates", "D4", () => "=IF(COUNTIF($A$2:$A$8,A4)=1,1,0)", /Stop at this line: \$A\$2:A4/],
    ["sheet.months", "C3", () => "=XLOOKUP(A3,$G$2:$G$5,$H$2:$H$5)", /fourth part: 0/],
    ["sheet.months", "C7", () => "=SUM(C2:C5)", /not the right list. Use H2:H5/],
    ["sheet.months", "E4", () => "=D4/C4*100", /^/], // refused; no advice of its own
    ["sheet.margin-report", "L2", () => "=SUMIF($A$2:$A$8,K2,$D$2:$D$8)", /same lines everywhere/],
    ["sheet.report-checks", "E5", () => "=IF(COUNTIF($A$2:$A$9,A5)=1,1,0)", /Stop at this line/],
    ["sheet.report-checks", "F6", () => "=D6*XLOOKUP(C6,$H$2:$H$5,$I$2:$I$5,0)", /E6 is missing. Multiply by it too/],
    ["sheet.report-checks", "L9", () => "=COUNTIF(F2:F9,0)", /second condition: E2:E9, then 1/],
    ["sheet.report-checks", "L6", () => "=SUM(L2:L4)", /^/], // refused; no advice of its own
    ["sheet.reconcile", "D10", () => '=COUNTIF(D2:D7,">0")', /Write <> and not >/],
  ])
    for (let seed = 1; seed <= 25; seed++) {
      const ex = EXERCISES[id + "@1"](seed);
      const item = gradeSheet(ex.sheet, ex.fields, { ...SHEET_SOLUTIONS[id], [key]: formula(seed) }).items.find((i) => i.key === key);
      assert.equal(item.status, "incorrect", `${id} ${key} ${formula(seed)} seed ${seed}`);
      assert.match(item.message ?? "", expected, `${id} ${formula(seed)} seed ${seed}`);
    }
});

test("a copy that slides says which $ to write", () => {
  const say = (id, key, first, from, copied) => {
    const ex = EXERCISES[id + "@1"](4);
    return gradeSheet(ex.sheet, ex.fields, { ...SHEET_SOLUTIONS[id], [from]: first, [key]: copied }).items.find((i) => i.key === key).message;
  };
  assert.match(say("sheet.sumif", "F3", "=SUMIF(B2:B11,E2,C2:C11)", "F2", "=SUMIF(B3:B12,E3,C3:C12)"), /Write \$B\$2:\$B\$11, \$C\$2:\$C\$11 in F2/);
  const pivot = "=SUMIFS($C$2:$C$15,$A$2:$A$15,E2,$B$2:$B$15,F1)";
  assert.match(say("sheet.pivot", "G2", pivot, "F2", shiftFormula(pivot, 0, 1, true)), /Write \$E2 in F2/);
  assert.match(say("sheet.pivot", "F3", pivot, "F2", shiftFormula(pivot, 1, 0, true)), /Write F\$1 in F2/);
});

test("a reference outside the sheet is a wrong answer, never a crash", () => {
  for (const id of Object.keys(SHEET_SOLUTIONS)) {
    const ex = EXERCISES[id + "@1"](2);
    for (const f of ex.fields)
      for (const formula of ["=A0", "=SUM(B2:B0)", "=B2+Z99", '=COUNTIF(A0:A9,"x")', "=XLOOKUP(A2,Z1:Z9,B2:B9)", "=1/0", `=${f.key}`]) {
        const item = gradeSheet(ex.sheet, ex.fields, { ...SHEET_SOLUTIONS[id], [f.key]: formula }).items.find((i) => i.key === f.key);
        assert.equal(item.status, "incorrect", `${id} ${f.key} ${formula}`);
        assert.ok(item.message, `${id} ${f.key} ${formula}`);
      }
  }
});

test("a wrong answer is graded quickly, advice included", () => {
  const ex = EXERCISES["sheet.reconcile@1"](1);
  const wrong = Object.fromEntries(ex.fields.map((f) => [f.key, `=IFERROR(XLOOKUP(A2,$G$2:$G$6,$F$2:$F$6),SUMIFS($B$2:$B$7,$A$2:$A$7,"x",$B$2:$B$7,">"&B3))`]));
  const started = performance.now();
  gradeSheet(ex.sheet, ex.fields, wrong);
  assert.ok(performance.now() - started < 1500, `${performance.now() - started} ms`);
});

test("first formulas: the beginner's slips are named", () => {
  const cases = [
    ["sheet.first-amounts", "D2", "B2*C2", /sign = is missing at the start.*Write =B2\*C2/],
    ["sheet.first-amounts", "D3", "=B2*C2", /another row. Here: =B3\*C3/],
    ["sheet.first-amounts", "D2", "=B2+C2", /Write × \(\*\) after B2/],
    ["sheet.first-budget", "B8", "=SUM(B2,B6)", /only reads B2 and B6.*B2:B6/],
    ["sheet.first-budget", "B8", "=SUM(B2-B6)", /takes away one cell.*B2:B6/],
    ["sheet.first-budget", "B8", "=SUM(B2:B5)", /Use B2:B6\./],
    ["sheet.first-budget", "B8", "=SUM(B2:B8)", /circular.*Use B2:B6\./],
    ["sheet.first-budget", "B10", "=B8-B9", /sign is reversed/],
    ["sheet.first-fee", "C5", "=B5+B2", /B2 is empty. Use B1: =B5\+B1/],
    ["sheet.first-fee", "C10", "=SUM(C4:C8)+B1", /B1 is not needed here/],
    ["sheet.first-fee", "C10", "=SUM(B4:B8)", /Use C4:C8/],
  ];
  for (const [id, key, formula, expected] of cases)
    for (let seed = 1; seed <= 20; seed++) {
      const ex = EXERCISES[id + "@1"](seed);
      const item = gradeSheet(ex.sheet, ex.fields, { ...SHEET_SOLUTIONS[id], [key]: formula }).items.find((i) => i.key === key);
      assert.equal(item.status, "incorrect", `${id} ${formula} seed ${seed}`);
      assert.match(item.message ?? "", expected, `${id} ${formula} seed ${seed}`);
    }
  // Filled down without $: the copy says which $ to write.
  const ex = EXERCISES["sheet.first-fee@1"](4);
  const answers = { ...SHEET_SOLUTIONS["sheet.first-fee"], C4: "=B4+B1", C5: "=B5+B2" };
  assert.match(gradeSheet(ex.sheet, ex.fields, answers).items.find((i) => i.key === "C5").message, /\$1.* in C4, then fill again/);
});
