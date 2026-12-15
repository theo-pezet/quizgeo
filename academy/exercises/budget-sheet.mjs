// Spreadsheet models for Budgeting & Forecasting (Summit phase 3, slice 2):
// a forecast with a growth rate in one cell ($), a layered cohort table, a
// scenario comparison and an actual-vs-budget sheet. Same contract as
// exercises/sheet.mjs: expected values computed here in plain JavaScript,
// hidden variants check that formulas follow the cells.

import { rng, round2, eur, pct, plain } from "./kit.mjs";
import { cohortWorld, returnProbability } from "../sim/cohort.mjs";

const formulaField = (cell, label, expected, decimals = 2) => ({ key: cell, label, unit: "", type: "formula", expected: round2(expected), decimals });
function variantsOf(label, seed, shownCells, make) {
  const out = [];
  for (let k = 1; out.length < 3 && k < 50; k++) {
    const v = make(rng(label + k, seed));
    if (Object.keys(v.cells).some((c) => v.cells[c] !== shownCells[c])) out.push(v);
  }
  return out;
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

// Monthly revenue forecast: B4:B8 = previous month × (1 + growth in $B$1).
export function sheetForecast(seed) {
  const r = rng("sheet.forecast", seed);
  const draw = (rr) => ({ g: rr.pick([2, 3, 4, 5, 6]), start: rr.step(30000, 90000, 1000) });
  const d = draw(r);
  const series = (x) => {
    const out = { B3: x.start };
    for (let row = 4; row <= 8; row++) out["B" + row] = out["B" + (row - 1)] * (1 + x.g / 100);
    return out;
  };
  const cells = { A1: "Monthly growth (%)", B1: d.g, A2: "Month", B2: "Revenue", A3: "Jan (actual)", B3: d.start };
  for (let row = 4; row <= 8; row++) cells["A" + row] = MONTHS[row - 3] + " (forecast)";
  const exp = (x) => Object.fromEntries(Object.entries(series(x)).filter(([k]) => k !== "B3"));
  const e = exp(d);
  const variants = variantsOf("sheet.forecast.variant", seed, cells, (rr) => {
    const x = draw(rr);
    return { cells: { B1: x.g, B3: x.start }, expected: exp(x) };
  });
  return {
    id: `sheet.forecast@1-${seed}`,
    raw: d,
    sheet: { cells, variants, inputs: ["B1", "B3"] },
    context: "A revenue forecast in a sheet. January is observed; February to June apply the growth assumption in B1. Change B1, and the whole forecast should follow.",
    data: [],
    question: "Write the formula in B4, then fill it down to B8. The growth rate must always come from B1.",
    fields: [4, 5, 6, 7, 8].map((row) => formulaField("B" + row, `B${row} · ${MONTHS[row - 3]} forecast`, e["B" + row])),
    hints: [
      "Each month = the month before × (1 + growth). The month before moves down with each row; the growth cell must not.",
      "In B4: =B3*(1+$B$1/100). The $ keeps B1 fixed when you fill down.",
      "B4: =B3*(1+$B$1/100), then Fill down (or Ctrl+D in each cell) to B8.",
    ],
    steps: ["B4: =B3*(1+$B$1/100)", "B5: =B4*(1+$B$1/100) … B8: =B7*(1+$B$1/100)", "Without the $, filling down would read B2, B3… instead of B1: the growth rate would be lost."],
    takeaway: "Assumptions in their own cells, formulas pointing at them: changing one assumption updates the whole plan, and anyone can see what was assumed.",
  };
}

// Layered cohorts: revenue by acquisition cohort (rows) and calendar month
// (columns). Totals per month and per cohort, and the share of April's
// revenue coming from customers acquired before April.
export function sheetCohorts(seed) {
  const r = rng("sheet.cohorts", seed);
  const kind = r.pick(["apparel", "beauty", "homeGoods"]);
  const p = cohortWorld(kind, seed).params;
  const draw = (rr) => {
    const sizes = [0, 1, 2, 3].map(() => rr.step(200, 500, 10));
    const aov = round2(p.firstAov * rr.pick([0.9, 1, 1.1]));
    // Revenue of cohort c in month m (m ≥ c): sizes[c] × share × AOV, rounded to euros.
    const rev = (c, m) => Math.round(sizes[c] * returnProbability(p, m - c) * aov);
    return { sizes, aov, rev };
  };
  const cols = ["B", "C", "D", "E"];
  const fill = (x) => {
    const out = {};
    for (let c = 0; c < 4; c++) for (let m = c; m < 4; m++) out[cols[m] + (c + 2)] = x.rev(c, m);
    return out;
  };
  const expected = (vals) => {
    const out = {};
    for (let c = 0; c < 4; c++) out["F" + (c + 2)] = cols.reduce((s, col) => s + (vals[col + (c + 2)] ?? 0), 0);
    out.E6 = [2, 3, 4, 5].reduce((s, row) => s + (vals["E" + row] ?? 0), 0);
    out.E7 = ((out.E6 - vals.E5) / out.E6) * 100;
    return out;
  };
  const d = draw(r);
  const values = fill(d);
  const cells = { A1: "Cohort \\ month", B1: "Jan", C1: "Feb", D1: "Mar", E1: "Apr", F1: "Cohort total", A2: "Jan cohort", A3: "Feb cohort", A4: "Mar cohort", A5: "Apr cohort", A6: "Month total", A7: "Apr % from earlier cohorts", ...values };
  const e = expected(values);
  const variants = variantsOf("sheet.cohorts.variant", seed, cells, (rr) => {
    const v = fill(draw(rr));
    return { cells: v, expected: expected(v) };
  });
  return {
    id: `sheet.cohorts@1-${seed}`,
    raw: { values },
    simulated: true,
    sheet: { cells, variants, inputs: Object.keys(values) },
    context: "Simulated cohorts (teaching assumptions). Revenue in euros by acquisition cohort (rows) and calendar month (columns). Each cohort starts with its first orders; empty cells are months before it was acquired.",
    data: [],
    question: "Total each cohort in F2:F5 (fill down), total April in E6, and in E7 the share of April's revenue that comes from cohorts acquired before April, in percent.",
    fields: [
      ...[2, 3, 4, 5].map((row) => formulaField("F" + row, `F${row} · ${MONTHS[row - 2]} cohort total`, e["F" + row])),
      formulaField("E6", "E6 · April total", e.E6),
      formulaField("E7", "E7 · April % from earlier cohorts", e.E7),
    ],
    hints: [
      "A row is one cohort over time; a column is one month across cohorts. Empty cells count as nothing in SUM.",
      "F2: =SUM(B2:E2), filled down. E6: =SUM(E2:E5). E7: (April total − April cohort) ÷ April total × 100.",
      "F2: =SUM(B2:E2) … F5: =SUM(B5:E5); E6: =SUM(E2:E5); E7: =(E6-E5)/E6*100",
    ],
    steps: ["F2: =SUM(B2:E2), filled down to F5", "E6: =SUM(E2:E5)", "E7: =(E6-E5)/E6*100 — the April cohort (E5) is new revenue; the rest comes from earlier acquisition."],
    takeaway: "Reading the same table by row (a cohort's life) and by column (a month's mix) is the core of cohort analysis.",
  };
}

// Scenario comparison: same model, three columns of orders; shared
// assumptions held once in column B, read with $.
export function sheetScenarios(seed) {
  const r = rng("sheet.scenarios", seed);
  const draw = (rr) => ({ base: rr.step(2000, 5000, 100), low: rr.pick([0.8, 0.85]), high: rr.pick([1.1, 1.2]), aov: rr.pick([40, 50, 60]), rate: rr.pick([30, 35, 40]), costs: rr.step(20000, 50000, 1000) });
  const d = draw(r);
  const orders = (x) => ({ B2: Math.round(x.base * x.low), C2: x.base, D2: Math.round(x.base * x.high) });
  const inputs = (x) => ({ ...orders(x), B7: x.aov, B8: x.rate, B9: x.costs });
  const expected = (x) => {
    const o = orders(x),
      out = {};
    for (const c of ["B", "C", "D"]) {
      out[c + "4"] = (o[c + "2"] * x.aov * x.rate) / 100;
      out[c + "5"] = out[c + "4"] - x.costs;
    }
    return out;
  };
  const cells = { A1: "Scenario", B1: "Low", C1: "Base", D1: "High", A2: "Orders", A4: "Contribution", A5: "Operating profit", A6: "Assumptions", A7: "AOV (€)", A8: "Contribution rate (%)", A9: "Advertising + fixed (€)", ...inputs(d) };
  const e = expected(d);
  const variants = variantsOf("sheet.scenarios.variant", seed, cells, (rr) => {
    const x = draw(rr);
    return { cells: inputs(x), expected: expected(x) };
  });
  return {
    id: `sheet.scenarios@1-${seed}`,
    raw: d,
    sheet: { cells, variants, inputs: Object.keys(inputs(d)) },
    context: "Three scenarios side by side. Orders differ by scenario (row 2); AOV, contribution rate and costs are shared assumptions in B7:B9.",
    data: [],
    question: "Fill rows 4 and 5 for the three scenarios. Write B4 and B5 once, then fill right (Fill right or Ctrl+R).",
    fields: ["B", "C", "D"].flatMap((c, i) => [formulaField(c + "4", `${c}4 · ${["Low", "Base", "High"][i]} contribution`, e[c + "4"]), formulaField(c + "5", `${c}5 · ${["Low", "Base", "High"][i]} operating profit`, e[c + "5"])]),
    hints: [
      "Orders change with the column; the assumptions do not: fix them with $.",
      "B4: =B2*$B$7*$B$8/100 and B5: =B4-$B$9, then fill right to D.",
      "B4: =B2*$B$7*$B$8/100 → C4: =C2*$B$7*$B$8/100 → D4; B5: =B4-$B$9 → C5, D5",
    ],
    steps: ["B4: =B2*$B$7*$B$8/100, filled right to C4 and D4", "B5: =B4-$B$9, filled right to C5 and D5", "Change B7 (AOV) and every scenario updates: the comparison stays consistent."],
    takeaway: "A scenario table is one model run several times. If each column had its own copy of the assumptions, they would drift apart.",
  };
}

// Actual vs budget: variance in € and in %, filled down.
export function sheetVariance(seed) {
  const r = rng("sheet.variance", seed);
  const lines = ["Revenue", "Advertising", "Fixed costs"];
  const draw = (rr) => {
    const bud = [rr.step(80000, 200000, 5000), rr.step(10000, 30000, 1000), rr.step(15000, 40000, 1000)];
    const act = bud.map((b) => round2(b * rr.pick([0.88, 0.95, 1.03, 1.08, 1.15])));
    return { bud, act };
  };
  const d = draw(r);
  const inputs = (x) => Object.fromEntries(x.bud.flatMap((b, i) => [["B" + (i + 2), b], ["C" + (i + 2), x.act[i]]]));
  const expected = (x) => Object.fromEntries(x.bud.flatMap((b, i) => [["D" + (i + 2), x.act[i] - b], ["E" + (i + 2), ((x.act[i] - b) / b) * 100]]));
  const cells = { A1: "Line", B1: "Budget", C1: "Actual", D1: "Variance (€)", E1: "Variance (%)", ...Object.fromEntries(lines.map((l, i) => ["A" + (i + 2), l])), ...inputs(d) };
  const e = expected(d);
  const variants = variantsOf("sheet.variance.variant", seed, cells, (rr) => {
    const x = draw(rr);
    return { cells: inputs(x), expected: expected(x) };
  });
  return {
    id: `sheet.variance@1-${seed}`,
    raw: d,
    sheet: { cells, variants, inputs: Object.keys(inputs(d)) },
    context: "Last month's budget review. Compute each variance (actual − budget) in euros and as a percentage of budget.",
    data: [],
    question: "Fill D2:D4 and E2:E4. Write row 2, then fill down.",
    fields: [2, 3, 4].flatMap((row) => [formulaField("D" + row, `D${row} · ${lines[row - 2]} variance (€)`, e["D" + row]), formulaField("E" + row, `E${row} · ${lines[row - 2]} variance (%)`, e["E" + row])]),
    hints: ["Variance = actual − budget; in % of the budget.", "D2: =C2-B2; E2: =D2/B2*100; fill both down.", "D2: =C2-B2, E2: =D2/B2*100, then rows 3 and 4 the same way"],
    steps: ["D2: =C2-B2 → D3, D4", "E2: =D2/B2*100 → E3, E4", "Then read each sign with the line: more revenue is favourable, more cost is not."],
    takeaway: "The sheet computes variances; explaining them (volume, price, timing, a decision) is the analyst's job.",
  };
}

// Used by the content tests: the reference solution of each sheet, as
// typed formulas (fill down/right of the first one).
export const SHEET_SOLUTIONS = {
  "sheet.forecast": { B4: "=B3*(1+$B$1/100)", B5: "=B4*(1+$B$1/100)", B6: "=B5*(1+$B$1/100)", B7: "=B6*(1+$B$1/100)", B8: "=B7*(1+$B$1/100)" },
  "sheet.cohorts": { F2: "=SUM(B2:E2)", F3: "=SUM(B3:E3)", F4: "=SUM(B4:E4)", F5: "=SUM(B5:E5)", E6: "=SUM(E2:E5)", E7: "=(E6-E5)/E6*100" },
  "sheet.scenarios": { B4: "=B2*$B$7*$B$8/100", C4: "=C2*$B$7*$B$8/100", D4: "=D2*$B$7*$B$8/100", B5: "=B4-$B$9", C5: "=C4-$B$9", D5: "=D4-$B$9" },
  "sheet.variance": { D2: "=C2-B2", E2: "=D2/B2*100", D3: "=C3-B3", E3: "=D3/B3*100", D4: "=C4-B4", E4: "=D4/B4*100" },
};
export { eur, pct, plain };
