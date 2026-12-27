import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, evaluateSheet, references, isError, shiftFormula, toCSV, csvField } from "./formula.mjs";
import { gradeSheet } from "./grade.mjs";
import { EXERCISES } from "../exercises/registry.mjs";
import { SHEET_SOLUTIONS } from "../exercises/budget-sheet.mjs";
import { SHEET_SOLUTIONS as STAT_SOLUTIONS } from "../exercises/stats-sheet.mjs";

const val = (cells, name) => evaluateSheet(cells)[name];

test("arithmetic, precedence, parentheses, unary minus, aliases", () => {
  assert.equal(val({ A1: "=10-4/2" }, "A1"), 8);
  assert.equal(val({ A1: "=(10-4)/2" }, "A1"), 3);
  assert.equal(val({ A1: "=-2*-3+1" }, "A1"), 7);
  assert.equal(val({ A1: "=6×2÷4−1" }, "A1"), 2);
  assert.equal(val({ B2: 40, C2: 16, D2: "=(b2-c2)/B2*100" }, "D2"), 60);
});

test("functions and ranges", () => {
  const cells = { B2: 1, B3: 2, B4: 3, B5: "text", C1: "=SUM(B2:B5)", C2: "=AVERAGE(B2:B4)", C3: "=ROUND(2/3, 2)", C4: "=SUM(B2, 10; B3)", C5: "=ROUND(-2.5)" };
  const v = evaluateSheet(cells);
  assert.equal(v.C1, 6, "text in a range is skipped");
  assert.equal(v.C2, 2);
  assert.equal(v.C3, 0.67);
  assert.equal(v.C4, 13);
  assert.equal(v.C5, -3, "half away from zero");
});

test("errors are values, with explanations", () => {
  const v = evaluateSheet({ A1: "=1/0", A2: "=A1+1", A3: "=A3+1", B1: "=B2", B2: "=B1", A4: "=Z9", A5: "=B9*2", B9: "label", A6: "=AVERAGE(C1:C3)", A7: "=B2:B3" });
  assert.equal(v.A1.code, "#DIV/0!");
  assert.equal(v.A2.code, "#DIV/0!", "errors propagate");
  assert.equal(v.A3.code, "#CIRC!");
  assert.equal(v.B1.code, "#CIRC!");
  assert.equal(v.A4.code, "#REF!");
  assert.equal(v.A5.code, "#VALUE!");
  assert.equal(v.A6.code, "#DIV/0!", "empty cells are skipped by AVERAGE, as in spreadsheets");
  assert.equal(v.A7.code, "#SYNTAX!");
  assert.match(v.A7.message, /only works inside SUM, AVERAGE, MIN or MAX/);
});

test("syntax errors and unknown names are refused by the parser", () => {
  for (const bad of ["1+1", "=", "=1+", "=(1", "=1)", "=2**3", "=FOO(1)", "=alert(1)", "=B2 C2", "=1;2", "=\"x\""])
    assert.throws(() => parse(bad), (e) => isError(e) && /#SYNTAX!|#NAME\?/.test(e.code), bad);
  assert.deepEqual(references(parse("=SUM(B2:B3)+C4")).sort(), ["B2", "B3", "C4"]);
});

test("formulas are never executed as JavaScript", () => {
  for (const file of ["formula.mjs", "grade.mjs", "repair.mjs"]) {
    const src = readFileSync(new URL(file, import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(src, /\beval\s*\(|new\s+Function|Function\s*\(|import\s*\(/, file);
  }
  const v = evaluateSheet({ A1: "=constructor", A2: "=__proto__", A3: "=toString(1)" });
  for (const k of ["A1", "A2", "A3"]) assert.ok(isError(v[k]), k);
});

test("grading: formula, typed value, constant formula, error, not general", () => {
  const ex = EXERCISES["sheet.margins@1"](7);
  const right = { D2: "=(B2-C2)/B2*100", D3: "=(B3-C3)/B3*100", D4: "=(B4-C4)/B4*100" };
  assert.ok(gradeSheet(ex.sheet, ex.fields, right).items.every((i) => i.status === "correct"));
  const typed = String(ex.fields[0].expected);
  const r = gradeSheet(ex.sheet, ex.fields, { ...right, D2: typed, D3: "=" + typed, D4: "=(B4-C4)/C4*100" }).items;
  assert.equal(r[0].method, "value");
  assert.match(r[0].message, /typed in/);
  assert.equal(r[1].method, "constant");
  assert.equal(r[2].method, "formula", "markup instead of margin: wrong value");
  const hard = `=(${ex.raw.rows[0].price}-C2)/B2*100`;
  assert.equal(gradeSheet(ex.sheet, ex.fields, { ...right, D2: hard }).items[0].method, "not-general");
  assert.match(gradeSheet(ex.sheet, ex.fields, { ...right, D2: "=(B2-C2" }).errors.D2, /#SYNTAX!/);
  assert.match(gradeSheet(ex.sheet, ex.fields, { ...right, D2: "" }).errors.D2, /Type a formula/);
  const zero = gradeSheet(ex.sheet, ex.fields, { ...right, D2: "=(B2-C2)/(B2-B2)" }).items[0];
  assert.equal(zero.method, "error");
  assert.match(zero.message, /#DIV\/0!/);
});

test("every sheet exercise: reference formulas pass on 200 seeds, including hidden variants", () => {
  const reference = {
    "sheet.margins@1": { D2: "=(B2-C2)/B2*100", D3: "=(B3-C3)/B3*100", D4: "=(B4-C4)/B4*100" },
    "sheet.totals@1": { B6: "=SUM(B2:B5)", C6: "=C2+C3+C4+C5", E6: "=B6/C6" },
    "sheet.break-even@1": { B7: "=B1-B2-B3-B1*B4/100", B8: "=B5/B7" },
    ...Object.fromEntries(Object.entries({ ...SHEET_SOLUTIONS, ...STAT_SOLUTIONS }).map(([k, v]) => [k + "@1", v])),
  };
  for (const [key, answers] of Object.entries(reference))
    for (let seed = 1; seed <= 200; seed++) {
      const ex = EXERCISES[key](seed);
      assert.equal(ex.sheet.variants.length, 3);
      const items = gradeSheet(ex.sheet, ex.fields, answers).items;
      assert.ok(items.every((i) => i.status === "correct"), `${key} seed ${seed}: ${JSON.stringify(items.map((i) => i.method))}`);
      for (const v of ex.sheet.variants) assert.notDeepEqual(v.cells, Object.fromEntries(Object.keys(v.cells).map((k) => [k, ex.sheet.cells[k]])), "variants differ from the sheet shown");
    }
});

test("a formula built on a wrong answer cell says which one to fix", () => {
  const ex = EXERCISES["sheet.totals@1"](3);
  const items = gradeSheet(ex.sheet, ex.fields, { B6: "=SUM(B2:B5)", C6: "=C2+C3", E6: "=B6/C6" }).items;
  assert.equal(items[1].status, "incorrect");
  assert.match(items[2].message, /uses C6, which is not right yet/);
});

test("phase 3: limits keep every formula cheap; empty cell vs outside the sheet", async () => {
  const { MAX_LENGTH, sheetBounds } = await import("./formula.mjs");
  let t = performance.now();
  assert.deepEqual(references(parse("=SUM(A1:Z99999)")), []);
  assert.ok(performance.now() - t < 50, "huge range is not expanded");
  assert.throws(() => parse("=" + "(".repeat(30) + "1" + ")".repeat(30)), (e) => isError(e) && /nested/.test(e.message));
  assert.throws(() => parse("=" + "-".repeat(30) + "1"), (e) => isError(e) && /nested/.test(e.message));
  assert.throws(() => parse("=" + "1+".repeat(MAX_LENGTH) + "1"), (e) => isError(e) && /limited/.test(e.message));
  assert.throws(() => parse("=" + Array(70).fill("1").join("+")), (e) => isError(e) && /too long/.test(e.message));
  t = performance.now();
  try {
    parse("=" + "(".repeat(20000) + "1" + ")".repeat(20000));
  } catch {}
  assert.ok(performance.now() - t < 100, "deep input refused fast, no stack overflow");
  // Bounds: the sheet shows A1:C3. C3 empty is 0; D1 is outside.
  const cells = { A1: 1, C3: "", B2: "=C3+1", B3: "=D1+1", A3: "=SUM(A1:C3)", A2: "=SUM(A1:Z99999)" };
  const v = evaluateSheet(cells, sheetBounds({ A1: 1, C3: "" }));
  assert.equal(v.B2, 1, "an empty cell inside the sheet counts as 0");
  assert.equal(v.B3.code, "#REF!");
  assert.match(v.B3.message, /outside the sheet shown \(columns A–C, rows 1–3\)/);
  assert.equal(v.A2.code, "#REF!", "a range beyond the sheet is refused, not looped over");
});

// ---------- Summit phase 3, slice 2: $ references, fill down, CSV ----------

test("absolute and mixed references evaluate like plain ones in place", () => {
  const cells = { A1: 10, B1: 4, C1: "=$A$1*B1", C2: "=A$1+$B1", C3: "=$a1" };
  const v = evaluateSheet(cells, { cols: 3, rows: 3 });
  assert.equal(v.C1, 40);
  assert.equal(v.C2, 14);
  assert.equal(v.C3, 10);
  for (const bad of ["=B$$2", "=$$B2", "=SU$M(B1)", "=$SUM(B1)", "=B2$"]) assert.throws(() => parse(bad), bad);
});

test("fill down moves relative parts only, and never outside the sheet", () => {
  assert.equal(shiftFormula("=(B2-C2)/B2*100", 1), "=(B3-C3)/B3*100");
  assert.equal(shiftFormula("=B2*$E$1", 2), "=B4*$E$1");
  assert.equal(shiftFormula("=B$2+$C3", 3), "=B$2+$C6");
  assert.equal(shiftFormula("=SUM(B2:B5)", 0, 1), "=SUM(C2:C5)");
  assert.equal(shiftFormula("=b2 × 2", 1), "=B3 * 2");
  assert.equal(shiftFormula("=ROUND(B2,2)", 1), "=ROUND(B3,2)");
  assert.throws(() => shiftFormula("=B30", 1), /outside/);
  assert.throws(() => shiftFormula("=B2", -2), /outside/);
  assert.throws(() => shiftFormula("=HYPERLINK(B2)", 1));
  // Filled formulas give the same result as typed ones.
  const cells = { A1: "Price", B2: 10, C2: 4, B3: 20, C3: 5, D2: "=(B2-C2)/B2*100" };
  cells.D3 = shiftFormula(cells.D2, 1);
  assert.equal(evaluateSheet(cells, { cols: 4, rows: 3 }).D3, 75);
});

test("CSV export: values vs formulas, quoting, and formula injection neutralised", () => {
  const cells = {
    A1: "Channel", B1: "Spend",
    A2: '=HYPERLINK("http://evil.example","click")', B2: 100,
    A3: "+cmd|' /C calc'!A0", B3: 50,
    A4: "@SUM(1+1)", B4: -20,
    A5: "-2+3", B5: "=SUM(B2:B4)",
    A6: 'Say "hi", then\nleave', B6: "=B5/0",
    A7: "\tTabbed", B7: "=WEBSERVICE(A1)",
  };
  const b = { cols: 2, rows: 7 };
  const values = toCSV(cells, b, "values").split("\r\n");
  assert.equal(values[0], "Channel,Spend");
  // A cell starting with = is a formula for this sheet: refused by the parser,
  // its shown value is the error code, never the text.
  assert.equal(values[1], "#SYNTAX!,100");
  assert.ok(values[2].startsWith("'+cmd"));
  assert.ok(values[3].startsWith("'@SUM") && values[3].endsWith(",-20"), "numbers stay numbers, even negative");
  assert.equal(values[4], "'-2+3,130");
  assert.ok(values.join("\n").includes("#DIV/0!"));
  const formulas = toCSV(cells, b, "formulas");
  assert.ok(formulas.includes(",=SUM(B2:B4)\r\n"), "a safe formula is kept as a formula");
  assert.ok(formulas.includes(`"'=HYPERLINK(`), "an unsafe text never becomes a formula");
  assert.ok(formulas.includes(",'=WEBSERVICE(A1)"), "a formula the parser refuses is written as text");
  assert.ok(formulas.includes(`"'\tTabbed"`) || formulas.includes("'\tTabbed"));
  // No field of either export starts with a formula trigger except safe formulas.
  for (const csv of [toCSV(cells, b, "values"), formulas])
    for (const line of csv.trim().split("\r\n"))
      for (const field of line.match(/("([^"]|"")*"|[^,]*)/g).filter((f, i, a) => f !== "" || a[i - 1] === undefined)) {
        const f = field.replace(/^"|"$/g, "");
        if (/^[=+\-@\t\r]/.test(f)) assert.ok(/^=(SUM|AVERAGE|ROUND|\$?[A-M])/.test(f) || /^-\d/.test(f), "unexpected trigger: " + f);
      }
  assert.throws(() => toCSV(cells, b, "html"));
  // Line feed and full-width forms (OWASP), and cell breakout attempts.
  assert.equal(csvField("\n=1+1"), `"'\n=1+1"`);
  assert.equal(csvField("\uFF1D1+1"), "'\uFF1D1+1");
  assert.equal(csvField('a",=1+1'), `"a"",=1+1"`, "a quote cannot close the field and start a formula cell");
  assert.equal(csvField("a;=1+1"), `"a;=1+1"`, "semicolon separators (European locales) are quoted too");
});

test("phase 3 slice 2: forgetting the $ breaks a filled-down forecast", () => {
  const ex = EXERCISES["sheet.forecast@1"](4);
  const relative = { B4: "=B3*(1+B1/100)" };
  for (let row = 5; row <= 8; row++) relative["B" + row] = shiftFormula(relative["B" + (row - 1)], 1);
  assert.equal(relative.B5, "=B4*(1+B2/100)");
  const items = gradeSheet(ex.sheet, ex.fields, relative).items;
  assert.equal(items[0].status, "correct");
  assert.ok(items.slice(1).every((i) => i.status === "incorrect"), "B2 is a label: #VALUE!, not the growth rate");
  const fixed = { B4: "=B3*(1+$B$1/100)" };
  for (let row = 5; row <= 8; row++) fixed["B" + row] = shiftFormula(fixed["B" + (row - 1)], 1);
  assert.ok(gradeSheet(ex.sheet, ex.fields, fixed).items.every((i) => i.status === "correct"));
});

// ---------- Summit phase 4: MIN, MAX, IF (lazy), SQRT, percentages ----------

test("MIN, MAX, SQRT and percentages", () => {
  const cells = { B1: 4, B2: 9, B3: "label", B4: -2, C1: "=MIN(B1:B4)", C2: "=MAX(B1:B4, 20%)", C3: "=SQRT(B2)", C4: "=SQRT(B4)", C5: "=50%*B2", C6: "=MIN(D1:D3)", C7: "=MAX(B1;B2;100)" };
  const v = evaluateSheet(cells, { cols: 4, rows: 7 });
  assert.equal(v.C1, -2);
  assert.equal(v.C2, 9);
  assert.equal(v.C3, 3);
  assert.equal(v.C4.code, "#VALUE!");
  assert.equal(v.C5, 4.5);
  assert.equal(v.C6.code, "#VALUE!", "MIN of no numbers is an error, not 0");
  assert.equal(v.C7, 100);
  assert.equal(evaluateSheet({ A1: "=SQRT(B1:B2)", B1: 4, B2: 9 }, { cols: 2, rows: 2 }).A1.code, "#VALUE!");
});

test("IF: a limited comparison grammar, and only the selected branch is evaluated", () => {
  const cells = { B1: 120, B2: 0, C1: "=IF(B1>=100, 1, 0)", C2: "=IF(B2<>0, B1/B2, 0)", C3: "=IF(B2=0;-1;B1/B2)", C4: "=IF(B1<B2, B1, B2*2)", C5: "=IF(B1>100, B9, 7)", C6: "=SUM(C1:C4)+IF(B1<=120,1,0)" };
  const v = evaluateSheet(cells, { cols: 3, rows: 6 });
  assert.equal(v.C1, 1);
  assert.equal(v.C2, 0, "the division by zero in the other branch is never evaluated");
  assert.equal(v.C3, -1);
  assert.equal(v.C4, 0);
  assert.equal(v.C5.code, "#REF!", "the selected branch still reports its own error");
  assert.equal(v.C6, 1 + 0 - 1 + 0 + 1);
  for (const bad of ["=B1>2", "=IF(B1, 1, 0)", "=IF(B1>1, 2)", "=IF(B1>1>2, 1, 0)", "=IF(B1>1, 1, 0, 2)", "=1=1", "=IF(B1 > = 1, 1, 0)", "=IF(B1=>1,1,0)", "=SUM(B1:B2>3)"]) assert.throws(() => parse(bad), bad);
  // Filling an IF moves its references like any formula.
  assert.equal(shiftFormula("=IF(B2>=$E$1, 1, 0)", 1), "=IF(B3>=$E$1, 1, 0)");
  // Limits still apply: nesting depth and length.
  let deep = "=1";
  for (let i = 0; i < 25; i++) deep = `=IF(1<2,${deep.slice(1)},0)`;
  assert.throws(() => parse(deep), /nested|limited/);
  let deep2 = "=1";
  for (let i = 0; i < 21; i++) deep2 = `=IF(1<2,${deep2.slice(1)})`.replace(/\)$/, ",0)");
  assert.throws(() => parse(deep2.slice(0, 200).length === deep2.length ? deep2 : "=" + "(".repeat(21) + "1" + ")".repeat(21)), /nested/);
  assert.throws(() => parse("=IF(B1>0," + "1+".repeat(80) + "1,0)"));
  // A safe IF is exported as a formula; CSV stays protected.
  assert.ok(toCSV({ A1: "=IF(B1>0,1,0)" }, { cols: 1, rows: 1 }, "formulas").startsWith('"=IF(B1>0,1,0)"'));
});

test("a comma used for decimals is named", () => {
  assert.throws(() => parse("=B2*1,5"), /decimals use a dot/);
  assert.throws(() => parse("=B2,5"), (e) => !/decimals/.test(e.message));
  assert.doesNotThrow(() => parse("=ROUND(B2*1.5,2)"));
});

test("a refused formula says what to write instead", () => {
  const refusal = (text) => {
    try {
      parse(text);
    } catch (e) {
      return `${e.code} ${e.message}`;
    }
    return "accepted";
  };
  for (const [text, expected] of [
    ["=SOMME(B2:B4)", /#NAME\? .*write SUM\(/],
    ["=MOYENNE(B2:B4)", /write AVERAGE\(/],
    ["=SI(B2>50;1;0)", /write IF\(/],
    ["=SUMM(B2:B4)", /write SUM\(/],
    ["=AVERGE(B2:B4)", /write AVERAGE\(/],
    ["=ROUNDISH(B2)", /Unknown function “ROUNDISH”/],
    ["=units*price", /“UNITS” is not known.*such as B2/],
    ["=B2 x 3", /write \* and not x/],
    ["=B2x3", /write \* and not x/],
    ["=B2xB3", /write \* and not x/],
    ["=SUM B2:B4", /Open a parenthesis after SUM/],
    ["=€3*B2", /without a currency sign/],
    ["=B2*3)", /one \) too many/],
    ["=(B2*3", /add the missing \)/],
    ["=SUM(B2:B4", /add the missing \)/],
    ["=B2*", /missing at the end/],
    ["=B2*(B3+)", /missing just before \)/],
    ["=B2 B3", /sign is missing/],
    ["=B2 100", /sign is missing/],
    ["=2B", /starts with its letter/],
    ["=B2*1 000", /1000, not 1 000/],
    ["=B2*1,2", /1\.5, not 1,5/],
    ["=(B2*1,2)", /1\.5, not 1,5/],
    ["=B2,5", /comma only separates/],
    ["==B2*3", /One = at the start/],
    ["=B2^2", /B2\*B2/],
    ["=B2**2", /B2\*B2/],
    ["=SUM(B2..B4)", /one colon/],
    ['=IF(B2>50,"yes","no")', /without quotes/],
    // Already precise: kept word for word.
    ["=B2:B4", /only works inside SUM/],
    ["=IF(B2)", /IF starts with a comparison/],
    ["=IF(B2>50,1", /IF needs three parts/],
    ["=B2*B3 =", /only works as the first part of IF/],
  ]) assert.match(refusal(text), expected, text);
});

test("a wrong formula says where it goes wrong, proven by the repair", () => {
  const solutions = { "sheet.margins": { D2: "=(B2-C2)/B2*100", D3: "=(B3-C3)/B3*100", D4: "=(B4-C4)/B4*100" }, "sheet.totals": { B6: "=SUM(B2:B5)", C6: "=SUM(C2:C5)", E6: "=B6/C6" }, "sheet.break-even": { B7: "=B1-B2-B3-B1*B4/100", B8: "=B5/B7" }, ...SHEET_SOLUTIONS, ...STAT_SOLUTIONS };
  const say = (name, cell, formula, seed) => {
    const ex = EXERCISES[name + "@1"](seed);
    const item = gradeSheet(ex.sheet, ex.fields, { ...solutions[name], [cell]: formula }).items.find((i) => i.key === cell);
    assert.equal(item.status, "incorrect", `${name} ${cell} ${formula}`);
    return item.message;
  };
  for (const [name, cell, formula, expected] of [
    ["sheet.margins", "D2", "=B2-C2/B2*100", /before \+ and −.*=\(B2-C2\)\/B2\*100/],
    ["sheet.margins", "D2", "=(B2-C2)/B2", /as a fraction.*multiply by 100/],
    ["sheet.margins", "D2", "=(C2-B2)/B2*100", /sign is reversed/],
    ["sheet.margins", "D2", "=C2/B2*100", /100 minus this result/],
    ["sheet.margins", "D3", "=(B2-C2)/B2*100", /another row.*=\(B3-C3\)\/B3\*100/],
    ["sheet.margins", "D2", "=(B2+C2)/B2*100", /One sign is wrong/],
    ["sheet.margins", "D2", "=(B2-C2)/C2*100", /C2 is not the right cell here. Use B2/],
    ["sheet.totals", "B6", "=SUM(B2:B4)", /Use B2:B5/],
    ["sheet.totals", "B6", "=AVERAGE(B2:B5)", /asks for SUM, not AVERAGE/],
    ["sheet.totals", "C6", "=C2+C3+C4", /C5 is missing/],
    ["sheet.totals", "E6", "=C6/B6", /upside down/],
    ["sheet.break-even", "B7", "=B1-B2-B3-B1*B4", /B4 is a percentage/],
    ["sheet.forecast", "B5", "=B4*(1+B2/100)", /#VALUE!.*B1 must not move. Write \$B\$1 in B4/],
    ["sheet.scenarios", "C4", "=C2*C7*C8/100", /B7 and B8 must not move/],
    ["sheet.variance", "E3", "=C3/B3*100", /Subtract 100/],
    ["sheet.cohorts", "F2", "=SUM(B2:D2)", /Use B2:E2/],
    ["sheet.cohorts", "F5", "=SUM(B5:F5)", /#CIRC!.*Use B5:E5/],
    ["sheet.stats-spread", "C2", "=B2-$B$11", /multiply this result by itself/],
    ["sheet.stats-spread", "B13", "=B12", /square root/],
    ["sheet.stats-spread", "B12", "=SUM(C2:C9)/8", /Divide by 7, not by 8/],
  ])
    for (let seed = 1; seed <= 25; seed++) {
      if (name === "sheet.forecast" || name === "sheet.scenarios") {
        const ex = EXERCISES[name + "@1"](seed);
        const items = gradeSheet(ex.sheet, ex.fields, { ...solutions[name], B4: name === "sheet.forecast" ? "=B3*(1+B1/100)" : "=B2*B7*B8/100", [cell]: formula }).items;
        assert.match(items.find((i) => i.key === cell).message, expected, name);
      } else assert.match(say(name, cell, formula, seed), expected, `${formula} seed ${seed}`);
    }
});

test("advice on IF: only the slips it can prove, and nothing at random", () => {
  const ex = EXERCISES["sheet.stats-compare@1"](3);
  const right = STAT_SOLUTIONS["sheet.stats-compare"];
  const all = (make) => gradeSheet(ex.sheet, ex.fields, { ...right, ...Object.fromEntries([3, 4, 5, 6, 7, 8, 9].map((r) => ["D" + r, make(r)])) }).items.filter((i) => /^D[3-9]$/.test(i.key) && i.status === "incorrect");
  const turned = all((r) => `=IF(B${r}>$E$1,1,0)`);
  assert.ok(turned.length && turned.every((i) => /wrong way round|figures/.test(i.message)), JSON.stringify(turned.map((i) => i.message)));
  const swapped = all((r) => `=IF(B${r}<$E$1,0,1)`);
  assert.ok(swapped.length && swapped.every((i) => /wrong order|wrong way round/.test(i.message)), JSON.stringify(swapped.map((i) => i.message)));
});

test("no advice when no small repair is right", () => {
  const ex = EXERCISES["sheet.margins@1"](5);
  assert.equal(gradeSheet(ex.sheet, ex.fields, { D2: "=B2*C2*B3", D3: "=(B3-C3)/B3*100", D4: "=(B4-C4)/B4*100" }).items[0].message, null);
});
