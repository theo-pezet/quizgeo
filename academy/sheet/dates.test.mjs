// Sheets for dates (sheet-dates@1): a date is a number of days, the calendar is
// right, and every slip is refused with the reason.
import assert from "node:assert/strict";
import test from "node:test";
import { EXERCISES } from "../exercises/registry.mjs";
import { DATE_SOLUTIONS } from "../exercises/date-sheet.mjs";
import { DATE_FUNCTIONS, dateText, isDay, serial } from "./dates.mjs";
import { evaluateSheet, isError, parse, shiftFormula, toCSV } from "./formula.mjs";
import { gradeSheet } from "./grade.mjs";

const value = (formula, cells = {}, level = "dates") => {
  const v = evaluateSheet({ ...cells, D9: formula }, { cols: 5, rows: 9 }, level).D9;
  return isError(v) ? v.code : v;
};
const refusal = (formula, level = "dates") => {
  try {
    parse(formula, level);
  } catch (e) {
    return e.message;
  }
  return "";
};

test("the other sheets still refuse these functions", () => {
  for (const name of DATE_FUNCTIONS) for (const level of [false, true, "texts"]) assert.ok(refusal(`=${name}(A1)`, level), `${name} ${level}`);
});

test("the calendar is the one of JavaScript, day by day", () => {
  assert.equal(serial(2026, 5, 4), 46146); // the number written in the lesson
  assert.equal(dateText(46174), "2026-06-01");
  for (let n = serial(1999, 12, 1); n < serial(2033, 1, 1); n += 1) {
    const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000), cells = { A1: n };
    if (n % 13 && d.getUTCDate() > 1 && d.getUTCDate() < 28) continue; // the ends of months, and others from time to time
    assert.equal(dateText(n), d.toISOString().slice(0, 10));
    assert.deepEqual([value("=YEAR(A1)", cells), value("=MONTH(A1)", cells), value("=DAY(A1)", cells), value("=WEEKDAY(A1,2)", cells)], [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCDay() || 7]);
    assert.equal(value("=EOMONTH(A1,0)+1", cells), serial(d.getUTCFullYear(), d.getUTCMonth() + 2, 1));
  }
});

test("months, weeks and refusals", () => {
  const jan31 = serial(2024, 1, 31);
  for (const [formula, expected] of [
    ["=EDATE(A1,1)", serial(2024, 2, 29)], ["=EDATE(A1,13)", serial(2025, 2, 28)], ["=EDATE(A1,-2)", serial(2023, 11, 30)], ["=EOMONTH(A1,1)", serial(2024, 2, 29)],
    ["=DATE(2026,13,1)", serial(2027, 1, 1)], ["=DATE(2026,3,0)", serial(2026, 2, 28)], ["=ISOWEEKNUM(DATE(2027,1,1))", 53], ["=ISOWEEKNUM(DATE(2024,12,31))", 1],
    ["=WEEKDAY(DATE(2026,5,4))", 2], ["=WEEKDAY(DATE(2026,5,4),3)", 0], ["=WEEKDAY(A1,9)", "#VALUE!"], ["=YEAR(B1)", "#VALUE!"], ["=YEAR(12)", "#VALUE!"], ["=DATE(26,5,4)", "#VALUE!"], ["=MONTH(A1:A2)", "#VALUE!"], ["=EDATE(A1,99999)", "#VALUE!"],
  ]) assert.equal(value(formula, { A1: jan31 }), expected, formula);
  assert.match(refusal("=TODAY()"), /changes every morning/);
  assert.match(refusal("=FIN.MOIS(A1,0)"), /EOMONTH/);
  assert.match(refusal("=JOURSEM(A1,2)"), /WEEKDAY/);
  assert.ok(!isDay(60) && !isDay("2026-05-04") && isDay(46146.5));
});

test("every exercise: the reference passes on 200 cases, a typed number never does", () => {
  for (const [id, answers] of Object.entries(DATE_SOLUTIONS))
    for (let seed = 1; seed <= 200; seed++) {
      const ex = EXERCISES[id + "@1"](seed);
      assert.equal(ex.sheet.variants.length, 9, id);
      assert.deepEqual(Object.keys(answers).sort(), ex.fields.map((f) => f.key).sort(), id);
      const { items } = gradeSheet(ex.sheet, ex.fields, answers);
      assert.ok(items.every((i) => i.status === "correct"), `${id} ${seed} ${JSON.stringify(items.filter((i) => i.status !== "correct"))}`);
      const first = ex.fields[0];
      for (const typed of [String(first.expected), `=${first.expected}`, dateText(46146)]) assert.equal(gradeSheet(ex.sheet, ex.fields, { ...answers, [first.key]: typed }).items[0].status, "incorrect", typed);
    }
});

const graded = (id, seed, [from, last, first]) => {
  const ex = EXERCISES[`sheet.${id}@1`](seed), answers = { ...DATE_SOLUTIONS["sheet." + id] }, line = (key) => Number(key.slice(1));
  const mine = (key) => key[0] === from[0] && line(key) >= line(from) && line(key) <= last;
  for (const f of ex.fields) if (mine(f.key)) answers[f.key] = shiftFormula(first, line(f.key) - line(from), 0, "dates");
  return gradeSheet(ex.sheet, ex.fields, answers).items.filter((i) => mine(i.key));
};

test("other right ways are accepted", () => {
  for (const [id, ...way] of [
    ["month-totals", "D3", 5, "=EOMONTH(D2,0)+1"], ["month-totals", "D3", 5, "=DATE(YEAR(D2),MONTH(D2)+1,1)"],
    ["month-totals", "E2", 4, '=SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D2,$A$2:$A$11,"<="&EOMONTH(D2,0))'], ["month-totals", "E2", 4, '=SUMIF($A$2:$A$11,">="&D2,$B$2:$B$11)-SUMIF($A$2:$A$11,">="&D3,$B$2:$B$11)'],
    ["weekdays", "C2", 15, "=WEEKDAY(A2,3)+1"], ["weekdays", "F2", 2, '=(SUM(B2:B15)-SUMIF(C2:C15,">5",B2:B15))/COUNTIF(C2:C15,"<6")'],
    ["delivery-days", "G4", 4, '=COUNT(D2:D8)-COUNTIF(D2:D8,"<="&G1)'], ["delivery-days", "G5", 5, "=G4/COUNTA(A2:A8)*100"],
  ])
    for (let seed = 1; seed <= 60; seed++) assert.ok(graded(id, seed, way).every((i) => i.status === "correct"), `${way} ${seed}`);
});

test("typical slips fail in every case, with the right advice", () => {
  for (const [id, cell, last, formula, advice] of [
    ["delivery-days", "D2", 8, "=B2-C2", /sign is reversed/], ["delivery-days", "D2", 8, "=C2-B2+1", /one day too many/], ["delivery-days", "D2", 8, "=DAY(C2)-DAY(B2)", /Subtract the dates themselves/], ["delivery-days", "D2", 8, "=C2", /Subtract B2/],
    ["delivery-days", "G4", 4, '=COUNTIF(D2:D8,">="&G1)', /Write > and not >=/], ["delivery-days", "G4", 4, "=COUNTIF(D2:D8,G1)", /">"&G1/], ["delivery-days", "G5", 5, "=G4/COUNT(D2:D8)", /multiply by 100/],
    ["month-totals", "D3", 5, "=D2+30", /28, 29, 30 or 31.*EDATE\(D2,1\)/], ["month-totals", "D3", 5, "=D2+31", /EDATE\(D2,1\)/], ["month-totals", "D3", 5, "=EOMONTH(D2,1)", /EOMONTH gives the last day/], ["month-totals", "D3", 5, "=MONTH(D2)+1", /not a date/],
    ["month-totals", "E2", 4, '=SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D2,$A$2:$A$11,"<="&D3)', /Write < and not <=/], ["month-totals", "E2", 4, '=SUMIFS($B$2:$B$11,$A$2:$A$11,">"&D2,$A$2:$A$11,"<"&D3)', /Write >= and not >/],
    ["weekdays", "C2", 15, "=WEEKDAY(A2)", /starts on Sunday/], ["weekdays", "C2", 15, "=WEEKDAY(A2,1)", /With 2, Monday is 1/], ["weekdays", "F2", 2, '=SUMIF(C2:C15,"<6",B2:B15)', /This is the total.*AVERAGEIF/], ["weekdays", "F6", 6, "=(B15/B7-1)*100", /Use B8/],
  ])
    for (let seed = 1; seed <= 25; seed++) {
      const missed = graded(id, seed, [cell, last, formula]).filter((i) => i.status !== "correct");
      assert.ok(missed.length, `${formula} passes for seed ${seed}`);
      assert.match(missed[0].message ?? "", advice, `${formula} ${seed}`);
    }
});

test("a date is shown and saved as a date, never as a number of days", () => {
  const ex = EXERCISES["sheet.month-totals@1"](1), item = gradeSheet(ex.sheet, ex.fields, { ...DATE_SOLUTIONS["sheet.month-totals"], D3: "=D2+40" }).items[0];
  assert.match(item.expected, /^202[56]-\d\d-01$/);
  assert.match(item.value, /^202[56]-\d\d-\d\d$/);
  assert.ok(ex.fields.every((f) => Number.isFinite(f.expected)));
  const cells = { A1: 46146, B1: "=EDATE(A1,1)" }, bounds = { cols: 2, rows: 1 }, formats = { A1: "date", B1: "date" };
  assert.equal(toCSV(cells, bounds, "values", "dates", formats), "2026-05-04,2026-06-04\r\n");
  assert.equal(toCSV(cells, bounds, "formulas", "dates", formats), '2026-05-04,"=EDATE(A1,1)"\r\n');
});
