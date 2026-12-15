// Spreadsheet exercises. Each returns a small sheet (labels and figures),
// the answer cells with their expected values (computed here in plain
// JavaScript, independently of the formula evaluator), and hidden variants:
// the same sheet with other figures, to check that formulas follow the
// cells. Fields have type "formula"; the answer is what the learner types.

import { rng, round2 } from "./kit.mjs";

const formulaField = (cell, label, expected, decimals = 2) => ({ key: cell, label, unit: "", type: "formula", expected: round2(expected), decimals });

// Three hidden variants whose figures differ from the sheet shown (a
// variant equal to the shown sheet would test nothing).
function variantsOf(label, seed, shownCells, make) {
  const out = [];
  for (let k = 1; out.length < 3 && k < 50; k++) {
    const v = make(rng(label + k, seed));
    if (Object.keys(v.cells).some((c) => v.cells[c] !== shownCells[c])) out.push(v);
  }
  return out;
}

export function sheetMargins(seed) {
  const r = rng("sheet.margins", seed);
  const products = ["Backpack", "Bottle", "Cap"];
  const draw = (rr) => products.map(() => {
    const price = rr.pick([18, 24, 30, 36, 45, 60]);
    return { price, cost: round2(price * rr.pick([0.3, 0.4, 0.45, 0.55])) };
  });
  const rows = draw(r);
  const cells = { A1: "Product", B1: "Price", C1: "Unit cost", D1: "Margin %" };
  rows.forEach((p, i) => Object.assign(cells, { [`A${i + 2}`]: products[i], [`B${i + 2}`]: p.price, [`C${i + 2}`]: p.cost }));
  const expected = (rs) => Object.fromEntries(rs.map((p, i) => [`D${i + 2}`, ((p.price - p.cost) / p.price) * 100]));
  const variants = variantsOf("sheet.margins.variant", seed, cells, (rr) => {
    const vs = draw(rr);
    return { cells: Object.fromEntries(vs.flatMap((p, i) => [[`B${i + 2}`, p.price], [`C${i + 2}`, p.cost]])), expected: expected(vs) };
  });
  const e = expected(rows);
  return {
    id: `sheet.margins@1-${seed}`,
    raw: { rows },
    sheet: { cells, variants, inputs: ["B2", "C2", "B3", "C3", "B4", "C4"] },
    context: "Three products in a sheet. Fill column D with each product's gross margin rate, in percent.",
    data: [],
    question: "Type a formula in D2, D3 and D4 (for example starting with =( ).",
    fields: [formulaField("D2", "D2 · margin % of the backpack", e.D2), formulaField("D3", "D3 · margin % of the bottle", e.D3), formulaField("D4", "D4 · margin % of the cap", e.D4)],
    hints: [
      "Each row has its own price (column B) and cost (column C). The formula uses that row's cells.",
      "Margin % = (price − cost) ÷ price × 100. In row 2: (B2 − C2) ÷ B2 × 100.",
      "D2: =(B2-C2)/B2*100, then the same with 3 and 4.",
    ],
    steps: ["D2: =(B2-C2)/B2*100", "D3: =(B3-C3)/B3*100", "D4: =(B4-C4)/B4*100", "Parentheses matter: =B2-C2/B2*100 divides only the cost."],
    takeaway: "One formula per row, written with references, keeps working when a price or a cost changes. That is the whole point of a spreadsheet.",
  };
}

export function sheetTotals(seed) {
  const r = rng("sheet.totals", seed);
  const channels = ["Search", "Social", "Email", "Affiliates"];
  const draw = (rr) => channels.map(() => ({ revenue: rr.step(5000, 40000, 500), spend: rr.step(500, 8000, 100) }));
  const rows = draw(r);
  const cells = { A1: "Channel", B1: "Revenue", C1: "Marketing spend", A6: "Total", D1: "", D6: "MER" };
  rows.forEach((x, i) => Object.assign(cells, { [`A${i + 2}`]: channels[i], [`B${i + 2}`]: x.revenue, [`C${i + 2}`]: x.spend }));
  const expected = (rs) => {
    const rev = rs.reduce((s, x) => s + x.revenue, 0),
      sp = rs.reduce((s, x) => s + x.spend, 0);
    return { B6: rev, C6: sp, E6: rev / sp };
  };
  const variants = variantsOf("sheet.totals.variant", seed, cells, (rr) => {
    const vs = draw(rr);
    return { cells: Object.fromEntries(vs.flatMap((x, i) => [[`B${i + 2}`, x.revenue], [`C${i + 2}`, x.spend]])), expected: expected(vs) };
  });
  const e = expected(rows);
  return {
    id: `sheet.totals@1-${seed}`,
    raw: { rows },
    sheet: { cells, variants, inputs: ["B2", "B3", "B4", "B5", "C2", "C3", "C4", "C5"] },
    context: "Revenue and marketing spend by channel for the month. Total them, then compute the MER.",
    data: [],
    question: "Type formulas in B6 (total revenue), C6 (total spend) and E6 (MER = total revenue ÷ total spend).",
    fields: [formulaField("B6", "B6 · total revenue", e.B6), formulaField("C6", "C6 · total marketing spend", e.C6), formulaField("E6", "E6 · MER", e.E6)],
    hints: [
      "A total adds a whole column. MER then divides one total by the other.",
      "SUM(B2:B5) adds B2 to B5. MER = B6 ÷ C6.",
      "B6: =SUM(B2:B5); C6: =SUM(C2:C5); E6: =B6/C6",
    ],
    steps: ["B6: =SUM(B2:B5)", "C6: =SUM(C2:C5)", "E6: =B6/C6 — it reuses the totals, so it updates with them", "Writing =B2+B3+B4+B5 works too; SUM is safer when rows are added."],
    takeaway: "Building ratios on top of totals keeps one source for each figure. Typing a total by hand breaks the link to the data.",
  };
}

export function sheetBreakEven(seed) {
  const r = rng("sheet.break-even", seed);
  const draw = (rr) => {
    const price = rr.pick([40, 48, 55, 65, 75]);
    return { price, cost: round2(price * rr.pick([0.3, 0.38, 0.45])), shipping: rr.pick([4.5, 5.5, 6.5]), fee: rr.pick([1.5, 2, 2.5]), fixed: rr.step(5000, 20000, 500) };
  };
  const m = draw(r);
  const cells = (x) => ({ A1: "Price", B1: x.price, A2: "Product cost", B2: x.cost, A3: "Shipping", B3: x.shipping, A4: "Payment fee %", B4: x.fee, A5: "Fixed costs", B5: x.fixed, A7: "Contribution per order", A8: "Break-even orders (exact)" });
  const expected = (x) => {
    const unit = x.price - x.cost - x.shipping - (x.price * x.fee) / 100;
    return { B7: unit, B8: x.fixed / unit };
  };
  const variants = variantsOf("sheet.break-even.variant", seed, cells(m), (rr) => {
    const v = draw(rr);
    const { A1, A2, A3, A4, A5, A7, A8, ...nums } = cells(v);
    return { cells: nums, expected: expected(v) };
  });
  const e = expected(m);
  return {
    id: `sheet.break-even@1-${seed}`,
    raw: m,
    sheet: { cells: cells(m), variants, inputs: ["B1", "B2", "B3", "B4", "B5"] },
    context: "A break-even model. The inputs are in B1 to B5; the payment fee is a percentage of the price.",
    data: [],
    question: "Type formulas in B7 (contribution per order) and B8 (break-even orders, before rounding up).",
    fields: [formulaField("B7", "B7 · contribution per order", e.B7), formulaField("B8", "B8 · break-even orders, exact", e.B8)],
    hints: [
      "The fee is a percentage of the price: it needs B1 and B4. Then B8 reuses B7.",
      "Contribution = price − product cost − shipping − price × fee ÷ 100; break-even = fixed costs ÷ contribution.",
      "B7: =B1-B2-B3-B1*B4/100; B8: =B5/B7",
    ],
    steps: ["B7: =B1-B2-B3-B1*B4/100", "B8: =B5/B7", "Round up the result to get whole orders; in this lab's sheet, ROUND only rounds to the nearest."],
    takeaway: "A model like this answers “what if” questions instantly: change the price in B1 and both results follow.",
  };
}
