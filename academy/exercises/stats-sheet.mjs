// Spreadsheet exercises for Applied Statistics (Summit phase 4): spread
// computed step by step (deviations filled down, n − 1, SQRT), and a
// comparison of two channels with MIN, MAX and IF. Same contract as
// exercises/sheet.mjs; expected values from academy/stats/num.mjs.

import { rng } from "./kit.mjs";
import * as S from "../stats/num.mjs";

const roundTo = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
const formulaField = (cell, label, expected, decimals = 2) => ({ key: cell, label, unit: "", type: "formula", expected: roundTo(expected, decimals), decimals });
function variantsOf(label, seed, shownCells, make) {
  const out = [];
  for (let k = 1; out.length < 3 && k < 50; k++) {
    const v = make(rng(label + k, seed));
    if (Object.keys(v.cells).some((c) => v.cells[c] !== shownCells[c])) out.push(v);
  }
  return out;
}

// Daily sign-ups over 8 days: mean, squared deviations, sample variance and
// standard deviation, range.
export function sheetSpread(seed) {
  const r = rng("sheet.stats-spread", seed);
  const draw = (rr) => Array.from({ length: 8 }, () => rr.step(20, 90, 1));
  const xs = draw(r);
  const inputs = (v) => Object.fromEntries(v.map((x, i) => ["B" + (i + 2), x]));
  const expected = (v) => {
    const m = S.mean(v);
    return { B11: m, ...Object.fromEntries(v.map((x, i) => ["C" + (i + 2), (x - m) ** 2])), B12: S.variance(v), B13: S.sd(v), B14: Math.max(...v) - Math.min(...v) };
  };
  const cells = { A1: "Day", B1: "Sign-ups", C1: "(x − mean)²", ...Object.fromEntries(xs.map((_, i) => ["A" + (i + 2), "Day " + (i + 1)])), A11: "Mean", A12: "Sample variance", A13: "Sample SD", A14: "Range (max − min)", ...inputs(xs) };
  const e = expected(xs);
  const variants = variantsOf("sheet.stats-spread.variant", seed, cells, (rr) => {
    const v = draw(rr);
    return { cells: inputs(v), expected: expected(v) };
  });
  return {
    id: `sheet.stats-spread@1-${seed}`,
    raw: { xs },
    sheet: { cells, variants, inputs: Object.keys(inputs(xs)) },
    context: "Daily newsletter sign-ups over eight days, a sample of a typical period. Build the standard deviation step by step.",
    data: [],
    question: "B11: the mean. C2:C9: squared deviations (write C2, fill down; keep the mean fixed with $). B12: sample variance. B13: standard deviation. B14: range.",
    fields: [
      formulaField("B11", "B11 · Mean", e.B11),
      ...xs.map((_, i) => formulaField("C" + (i + 2), `C${i + 2} · Squared deviation, day ${i + 1}`, e["C" + (i + 2)])),
      formulaField("B12", "B12 · Sample variance", e.B12),
      formulaField("B13", "B13 · Sample standard deviation", e.B13),
      formulaField("B14", "B14 · Range", e.B14),
    ],
    hints: [
      "Each squared deviation uses the same mean: fix B11 with $.",
      "C2: =(B2-$B$11)*(B2-$B$11). Sample variance divides the sum by n − 1 = 7. SD = SQRT(variance). Range = MAX − MIN.",
      "B11: =AVERAGE(B2:B9); C2: =(B2-$B$11)*(B2-$B$11) filled to C9; B12: =SUM(C2:C9)/7; B13: =SQRT(B12); B14: =MAX(B2:B9)-MIN(B2:B9)",
    ],
    steps: ["B11: =AVERAGE(B2:B9)", "C2: =(B2-$B$11)*(B2-$B$11), filled down to C9", "B12: =SUM(C2:C9)/7 (n − 1, a sample)", "B13: =SQRT(B12)", "B14: =MAX(B2:B9)-MIN(B2:B9)"],
    takeaway: "The standard deviation is just the typical distance from the mean, built from squared deviations. The range is simpler but depends on only two values.",
  };
}

// Two channels' daily conversion rates (as fractions, shown as %): mean,
// best and worst day, and days below target counted with IF.
export function sheetCompare(seed) {
  const r = rng("sheet.stats-compare", seed);
  const draw = (rr) => {
    const target = rr.pick([0.02, 0.025, 0.03]);
    const a = Array.from({ length: 7 }, () => rr.step(15, 45, 1) / 1000);
    const b = Array.from({ length: 7 }, () => rr.step(5, 55, 1) / 1000);
    return { target, a, b };
  };
  const d = draw(r);
  const inputs = (x) => ({ E1: x.target, ...Object.fromEntries(x.a.flatMap((v, i) => [["B" + (i + 3), v], ["C" + (i + 3), x.b[i]]])) });
  const expected = (x) => ({
    B11: S.mean(x.a), C11: S.mean(x.b), B12: Math.min(...x.a), C12: Math.min(...x.b), B13: Math.max(...x.a), C13: Math.max(...x.b),
    ...Object.fromEntries(x.a.map((v, i) => ["D" + (i + 3), v < x.target ? 1 : 0])),
    D11: x.a.filter((v) => v < x.target).length,
  });
  const cells = { A1: "Channel comparison", D1: "Target", A2: "Day", B2: "Search", C2: "Social", D2: "Search below target?", ...Object.fromEntries(d.a.map((_, i) => ["A" + (i + 3), "Day " + (i + 1)])), A11: "Mean", A12: "Worst day (MIN)", A13: "Best day (MAX)", ...inputs(d) };
  const formats = Object.fromEntries(["E1", ...d.a.flatMap((_, i) => ["B" + (i + 3), "C" + (i + 3)]), "B11", "C11", "B12", "C12", "B13", "C13"].map((c) => [c, "percent"]));
  const e = expected(d);
  const variants = variantsOf("sheet.stats-compare.variant", seed, cells, (rr) => {
    const x = draw(rr);
    return { cells: inputs(x), expected: expected(x) };
  });
  return {
    id: `sheet.stats-compare@1-${seed}`,
    raw: d,
    sheet: { cells, variants, inputs: Object.keys(inputs(d)), formats },
    context: "Daily conversion rates of two channels over a week. Rates are stored as fractions and shown as percentages (0.025 is shown as 2.5%). The target is in E1.",
    data: [],
    question: "Row 11: mean of each channel. Rows 12–13: worst and best day. D3:D9: 1 if Search is below the target that day, else 0 (IF, filled down). D11: number of Search days below target.",
    fields: [
      ...["B", "C"].flatMap((c) => [formulaField(c + "11", `${c}11 · Mean (${c === "B" ? "Search" : "Social"})`, e[c + "11"], 4), formulaField(c + "12", `${c}12 · Worst day`, e[c + "12"], 4), formulaField(c + "13", `${c}13 · Best day`, e[c + "13"], 4)]),
      ...d.a.map((_, i) => formulaField("D" + (i + 3), `D${i + 3} · Below target, day ${i + 1}`, e["D" + (i + 3)], 0)),
      formulaField("D11", "D11 · Search days below target", e.D11, 0),
    ],
    hints: [
      "AVERAGE, MIN and MAX take a range. IF compares, then gives one of two values.",
      "B11: =AVERAGE(B3:B9); B12: =MIN(B3:B9); B13: =MAX(B3:B9). D3: =IF(B3<$E$1, 1, 0). D11: =SUM(D3:D9).",
      "B11 =AVERAGE(B3:B9), C11 =AVERAGE(C3:C9), B12 =MIN(B3:B9), C12 =MIN(C3:C9), B13 =MAX(B3:B9), C13 =MAX(C3:C9), D3 =IF(B3<$E$1,1,0) filled to D9, D11 =SUM(D3:D9)",
    ],
    steps: ["B11/C11: AVERAGE; B12/C12: MIN; B13/C13: MAX", "D3: =IF(B3<$E$1,1,0), filled down: the target stays in E1", "D11: =SUM(D3:D9) counts the days below target", "Similar means can hide very different worst days: compare spread, not only averages."],
    takeaway: "A channel with a similar average but wilder days is riskier to plan on. Seven days are also very few: chapter 7 asks whether a difference is more than noise.",
  };
}

export const SHEET_SOLUTIONS = {
  "sheet.stats-spread": { B11: "=AVERAGE(B2:B9)", ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9].map((r) => ["C" + r, `=(B${r}-$B$11)*(B${r}-$B$11)`])), B12: "=SUM(C2:C9)/7", B13: "=SQRT(B12)", B14: "=MAX(B2:B9)-MIN(B2:B9)" },
  "sheet.stats-compare": { B11: "=AVERAGE(B3:B9)", C11: "=AVERAGE(C3:C9)", B12: "=MIN(B3:B9)", C12: "=MIN(C3:C9)", B13: "=MAX(B3:B9)", C13: "=MAX(C3:C9)", ...Object.fromEntries([3, 4, 5, 6, 7, 8, 9].map((r) => ["D" + r, `=IF(B${r}<$E$1,1,0)`])), D11: "=SUM(D3:D9)" },
};
