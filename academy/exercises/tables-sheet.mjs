// Spreadsheet exercises on tables (sheet-tables@1): totals by category,
// lookups, and checks before a sheet is trusted. Same shape as sheet.mjs:
// expected values are computed here in plain JavaScript, never with the
// formula evaluator, and hidden variants change the figures, the labels and
// their order, so that nothing typed inside a formula can pass.

import { rng, round2 } from "./kit.mjs";

const field = (cell, label, expected, decimals = 2) =>
  typeof expected === "string" // the text wanted is the only option (sheet/grade.mjs)
    ? { key: cell, label: `${cell} · ${label}`, unit: "", type: "formula", expected: 0, options: [expected], decimals }
    : { key: cell, label: `${cell} · ${label}`, unit: "", type: "formula", expected: round2(expected), decimals };
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const CHANNELS = ["Search", "Social", "Email", "Affiliates"];

// A few items in a random order, always the same for a seed.
export function mixed(r, list) {
  const left = [...list], out = [];
  while (left.length) out.push(...left.splice(r.int(0, left.length - 1), 1));
  return out;
}
export const grid = (headers, rows, firstCol = "A", firstRow = 2) => {
  const at = (c, row) => String.fromCharCode(firstCol.charCodeAt(0) + c) + row;
  const cells = {};
  headers.forEach((h, c) => (cells[at(c, firstRow - 1)] = h));
  rows.forEach((row, i) => row.forEach((v, c) => v !== null && (cells[at(c, firstRow + i)] = v)));
  return cells;
};

// On a short list, a wrong formula is often right by luck: a line left out may
// hold another word. So a sheet has nine variants, and `draw(r, k)` places in
// variant k the case that gives the slip away, on each line in turn.
const VARIANTS = 9;
const swap = (list, i, k) => ([list[i], list[k]] = [list[k], list[i]]);

// One exercise: draw → cells and expected values, for the sheet and for
// its variants. A figure of the sheet that a variant does not have is
// emptied, so a variant is a whole sheet and not a mixture.
export function build(id, seed, { draw, cells, expected, labels, decimals = {}, texts = false, dates = null, ...text }) {
  const d = draw(rng(id, seed), 0);
  const shown = cells(d);
  const variants = [];
  for (let k = 1; variants.length < VARIANTS && k < 60; k++) {
    const v = draw(rng(`${id}.variant${k}`, seed), k); // k lets a variant hold a given case
    const all = { ...Object.fromEntries(Object.keys(shown).map((c) => [c, null])), ...cells(v) };
    const changed = Object.fromEntries(Object.entries(all).filter(([c, x]) => x !== shown[c]));
    if (Object.keys(changed).length && JSON.stringify(expected(v)) !== JSON.stringify(expected(d))) variants.push({ cells: changed, expected: expected(v) });
  }
  const e = expected(d);
  return {
    id: `${id}@1-${seed}`,
    raw: d,
    sheet: { tables: true, ...(texts ? { texts } : {}), ...(dates ? { dates: true, formats: Object.fromEntries(dates(d).map((c) => [c, "date"])) } : {}), cells: shown, variants, inputs: Object.keys(shown).filter((c) => typeof shown[c] === "number") },
    data: [],
    ...text,
    fields: Object.entries(e).map(([cell, v]) => field(cell, labels(cell, d), v, decimals[cell[0]] ?? 2)),
  };
}
export const down = (col, from, to, make) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`${col}${from + i}`, make(from + i, i)]));

// ---------- The first formulas ----------

const GOODS = ["Oak lamp", "Oak box", "Pine shelf", "Desk lamp", "Cork board", "Wine rack"];
export function sheetFirstAmounts(seed) {
  return build("sheet.first-amounts", seed, {
    draw: (r) => ({ rows: mixed(r, GOODS).slice(0, 4).map((name) => ({ name, price: r.int(8, 60), quantity: r.int(2, 9) })) }),
    cells: ({ rows }) => ({ ...grid(["Product", "Price", "Quantity"], rows.map((x) => [x.name, x.price, x.quantity])), D1: "Amount" }),
    expected: ({ rows }) => down("D", 2, 5, (_, i) => rows[i].price * rows[i].quantity),
    labels: (cell, { rows }) => `amount of the ${rows[cell[1] - 2].name.toLowerCase()} line`,
    context: "Four lines of an order: a product, its price and how many pieces. The last column is empty.",
    question: "In D2, multiply the price of line 2 by its quantity. Then do the same in D3, D4 and D5.",
    hints: ["A formula starts with =. The price of line 2 is in B2, its quantity in C2.", "The sign that multiplies is the star: *.", "D2: =B2*C2, D3: =B3*C3, and so on. Fill down does the last three for you."],
    steps: ["D2: =B2*C2", "D3: =B3*C3, D4: =B4*C4, D5: =B5*C5", "Fill down writes them for you: it moves the line number."],
    takeaway: "One formula, four lines, and later four hundred. The formula names the cells, so it follows when a price changes.",
  });
}

export function sheetFirstBudget(seed) {
  return build("sheet.first-budget", seed, {
    draw: (r, k) => {
      const costs = Array.from({ length: 5 }, () => r.step(40, 400, 10));
      const sum5 = sum(costs);
      // In some variants, too much was spent.
      return { costs, budget: k % 3 === 1 ? sum5 - r.step(10, 100, 10) : sum5 + r.step(20, 500, 10) };
    },
    cells: ({ costs, budget }) => ({ ...grid(["Cost", "Amount"], costs.map((x, i) => [["Photos", "Printing", "Stand", "Travel", "Samples"][i], x])), A8: "Total", A9: "Budget", B9: budget, A10: "Left" }),
    expected: ({ costs, budget }) => ({ B8: sum(costs), B10: budget - sum(costs) }),
    labels: (cell) => ({ B8: "total of the five costs", B10: "what is left of the budget" })[cell],
    context: "The shop has a stand at a fair. The five costs are in B2 to B6, the budget is in B9.",
    question: "In B8, add up the five costs. In B10, take this total away from the budget.",
    hints: ["SUM adds up several cells at once. Between the parentheses: the first cell, a colon, the last cell.", "B10 uses the total you have just made: B8.", "B8: =SUM(B2:B6) and B10: =B9-B8"],
    steps: ["B8: =SUM(B2:B6)", "B10: =B9-B8", "If B10 is below 0, the shop has spent more than its budget."],
    takeaway: "Use your own result, B8, in the next formula. If a cost changes, the total changes, and what is left changes too.",
  });
}

export function sheetFirstFee(seed) {
  return build("sheet.first-fee", seed, {
    draw: (r) => ({ fee: r.int(3, 12), orders: Array.from({ length: 5 }, () => r.int(15, 120)) }),
    cells: ({ fee, orders }) => ({ A1: "Delivery", B1: fee, ...grid(["Order", "Products"], orders.map((x, i) => [`#${1001 + i}`, x]), "A", 4), C3: "To pay" }),
    expected: ({ fee, orders }) => ({ ...down("C", 4, 8, (_, i) => orders[i] + fee), C10: sum(orders) + 5 * fee }),
    labels: (cell) => (cell === "C10" ? "total to pay for the five orders" : `to pay for order #${997 + Number(cell[1])}`),
    context: "Five orders. Each customer pays the products plus the delivery. The price of the delivery is written once, in B1.",
    question: "In C4 to C8, add the delivery to the products. In C10, add up the five results.",
    hints: ["C4 is the products of its line, B4, plus the delivery, B1.", "If you fill down =B4+B1, the next line reads B2, which is empty. The signs $ keep B1 in its place: $B$1.", "C4: =B4+$B$1, filled down to C8. C10: =SUM(C4:C8)"],
    steps: ["C4: =B4+$B$1", "Filled down: =B5+$B$1, =B6+$B$1… B4 moves, B1 stays", "C10: =SUM(C4:C8)"],
    takeaway: "Write a price once, in its own cell, and fix it with $. To change the delivery everywhere, you change one cell.",
  });
}

// ---------- Totals by category ----------

const orderRows = (r, n, channels, amounts) => {
  // Every channel appears at least once.
  const list = mixed(r, [...channels, ...Array.from({ length: n - channels.length }, () => r.pick(channels))]);
  return list.map((channel) => ({ channel, amount: r.pick(amounts) }));
};
export function sheetSumif(seed) {
  return build("sheet.sumif", seed, {
    // The first and the last line belong to each channel in turn.
    draw: (r, k) => {
      const channels = mixed(r, CHANNELS).slice(0, 3);
      const rows = orderRows(r, 10, channels, [20, 35, 40, 55, 60, 75, 80, 95, 120, 150]);
      if (k) swap(rows, 9, rows.findIndex((x) => x.channel === channels[k % 3])), (rows[0].channel = channels[(k + 1) % 3]);
      return { channels, rows };
    },
    cells: ({ channels, rows }) => ({
      ...grid(["Order", "Channel", "Amount"], rows.map((x, i) => [`#${1001 + i}`, x.channel, x.amount])),
      ...grid(["Channel", "Revenue", "Orders"], channels.map((c) => [c, null, null]), "E"),
    }),
    expected: ({ channels, rows }) => ({
      ...down("F", 2, 4, (_, i) => sum(rows.filter((x) => x.channel === channels[i]).map((x) => x.amount))),
      ...down("G", 2, 4, (_, i) => rows.filter((x) => x.channel === channels[i]).length),
    }),
    labels: (cell, { channels }) => `${cell[0] === "F" ? "revenue" : "number of orders"} of ${channels[cell[1] - 2]}`,
    context: "Ten orders on the left, one line per order. The small table on the right sums them up by channel.",
    question: "Write one formula in F2 for the revenue of the channel in E2, and one in G2 for its number of orders. Fix the lists with $, then fill down.",
    hints: [
      "SUMIF needs three things, in this order: where to look, what to look for, what to add.",
      "Look in the channels B2:B11, for the channel written in E2, and add the amounts C2:C11. COUNTIF only needs the first two.",
      "F2: =SUMIF($B$2:$B$11,E2,$C$2:$C$11)   G2: =COUNTIF($B$2:$B$11,E2)",
    ],
    steps: ["F2: =SUMIF($B$2:$B$11,E2,$C$2:$C$11), filled down to F4", "G2: =COUNTIF($B$2:$B$11,E2), filled down to G4", "The lists keep their $ because they never move. E2 has none: it becomes E3, then E4."],
    takeaway: "One formula, filled down, replaces sorting the list and adding by hand. A new order in the list changes the right line by itself.",
  });
}

export function sheetThreshold(seed) {
  return build("sheet.threshold", seed, {
    draw: (r) => ({ from: r.pick([80, 100, 120, 150]), amounts: mixed(r, [80, 100, 120, 150, ...Array.from({ length: 4 }, () => r.step(20, 75, 5)), ...Array.from({ length: 2 }, () => r.step(160, 300, 10))]) }),
    cells: ({ from, amounts }) => ({
      ...grid(["Order", "Amount"], amounts.map((x, i) => [`#${2001 + i}`, x])),
      D1: "Large order from", E1: from, D3: "Large orders", D4: "Revenue of large orders", D5: "Share of revenue, %", D6: "Average of the other orders",
    }),
    expected: ({ from, amounts }) => {
      const large = amounts.filter((x) => x >= from), small = amounts.filter((x) => x < from);
      return { E3: large.length, E4: sum(large), E5: (sum(large) / sum(amounts)) * 100, E6: sum(small) / small.length };
    },
    labels: (cell) => ({ E3: "number of large orders", E4: "revenue of the large orders", E5: "their share of all revenue, in percent", E6: "average amount of the other orders" })[cell],
    context: "The shop calls an order “large” from the amount written in E1, that amount included.",
    question: "Fill E3 to E6. Every formula must follow E1: tomorrow the limit may change.",
    hints: [
      "A criterion with a sign is a text between quotes. To use the figure of a cell, join them: the sign, then &, then the cell.",
      "“From E1” is \">=\"&E1. The other orders are the ones below: \"<\"&E1.",
      "E3: =COUNTIF(B2:B11,\">=\"&E1)   E4: =SUMIF(B2:B11,\">=\"&E1)   E5: =E4/SUM(B2:B11)*100   E6: =AVERAGEIF(B2:B11,\"<\"&E1)",
    ],
    steps: ["E3: =COUNTIF(B2:B11,\">=\"&E1)", "E4: =SUMIF(B2:B11,\">=\"&E1). Without a third part, SUMIF adds the cells it looks at.", "E5: =E4/SUM(B2:B11)*100", "E6: =AVERAGEIF(B2:B11,\"<\"&E1)", "\">=E1\" between quotes would be the text E1, not the figure of the cell."],
    takeaway: "Keep a limit in its own cell and join it to the sign. The sheet then answers “what if we said 150?” in one keystroke.",
  });
}

const MONTHS = ["Jan", "Feb", "Mar"];
export function sheetPivot(seed) {
  return build("sheet.pivot", seed, {
    // The last line belongs to each of the nine cells in turn, and the first.
    draw: (r, k) => {
      const channels = mixed(r, CHANNELS).slice(0, 3);
      const months = mixed(r, MONTHS);
      const rows = Array.from({ length: 14 }, (_, i) => ({ month: MONTHS[i % 3], channel: r.pick(channels), amount: r.step(100, 900, 50) }));
      const list = mixed(r, rows);
      const place = (i, n) => Object.assign(list[i], { month: months[n % 3], channel: channels[Math.floor(n / 3) % 3] });
      if (k) place(13, k), place(0, k + 4);
      return { channels, months, rows: list };
    },
    cells: ({ channels, months, rows }) => ({
      ...grid(["Month", "Channel", "Revenue"], rows.map((x) => [x.month, x.channel, x.amount])),
      ...grid(["", ...channels], months.map((m) => [m, null, null, null]), "E"),
    }),
    expected: ({ channels, months, rows }) =>
      Object.fromEntries(months.flatMap((m, i) => channels.map((c, k) => ["FGH"[k] + (i + 2), sum(rows.filter((x) => x.month === m && x.channel === c).map((x) => x.amount))]))),
    labels: (cell, { channels, months }) => `${channels["FGH".indexOf(cell[0])]} in ${months[cell[1] - 2]}`,
    decimals: { F: 0, G: 0, H: 0 },
    context: "A list of revenues on the left. On the right, a table with one line per month and one column per channel.",
    question: "Write one formula in F2 that works in the nine cells, then use Fill down and Fill right.",
    hints: [
      "Two conditions at once: SUMIFS. Here what to add comes first, then each list with what to look for in it.",
      "The month is always in column E, the channel always in row 1. A $ fixes only what must stay: $E2 keeps the column, F$1 keeps the row.",
      "F2: =SUMIFS($C$2:$C$15,$A$2:$A$15,$E2,$B$2:$B$15,F$1)",
    ],
    steps: ["F2: =SUMIFS($C$2:$C$15,$A$2:$A$15,$E2,$B$2:$B$15,F$1)", "Fill F2 down to F4, then fill each line right to column H.", "$E2: the month stays in column E and changes with the line. F$1: the channel stays in row 1 and changes with the column.", "0 means that no line of the list has this month and this channel."],
    takeaway: "This is a pivot table, written by hand: one formula for the whole table, and every figure can be explained.",
  });
}

// ---------- Lookups ----------

const PRODUCTS = [["M10", "Mug"], ["B20", "Bottle"], ["C30", "Cap"], ["T40", "Tote bag"], ["N50", "Notebook"]];
export function sheetLookup(seed) {
  return build("sheet.lookup", seed, {
    draw: (r) => {
      const products = mixed(r, PRODUCTS).map(([code]) => ({ code, cost: r.step(3, 9, 0.5), price: r.step(12, 40, 1) }));
      return { products, lines: Array.from({ length: 5 }, () => ({ code: r.pick(products).code, qty: r.int(1, 9) })) };
    },
    cells: ({ products, lines }) => ({
      ...grid(["Code", "Quantity", "Price", "Amount"], lines.map((x) => [x.code, x.qty, null, null])),
      ...grid(["Code", "Unit cost", "Price"], products.map((p) => [p.code, p.cost, p.price]), "F"),
    }),
    expected: ({ products, lines }) => {
      const price = (code) => products.find((p) => p.code === code).price;
      return { ...down("C", 2, 6, (_, i) => price(lines[i].code)), ...down("D", 2, 6, (_, i) => price(lines[i].code) * lines[i].qty) };
    },
    labels: (cell, { lines }) => `${cell[0] === "C" ? "price of" : "amount of the line"} ${lines[cell[1] - 2].code}`,
    context: "An order on the left gives codes and quantities. The price list on the right gives the price of each code, in another order.",
    question: "Bring back each price in column C, then the amount of each line in column D. Write C2 and D2, then fill down.",
    hints: [
      "XLOOKUP answers one question: for this value, found in this list, what stands on the same line of that list?",
      "Look for A2 in the codes F2:F6 and bring back the prices H2:H6. The price list never moves: it needs its $.",
      "C2: =XLOOKUP(A2,$F$2:$F$6,$H$2:$H$6)   D2: =B2*C2",
    ],
    steps: ["C2: =XLOOKUP(A2,$F$2:$F$6,$H$2:$H$6), filled down to C6", "D2: =B2*C2, filled down to D6", "Older spreadsheets do not have XLOOKUP. The same with VLOOKUP: =VLOOKUP(A2,$F$2:$H$6,3,FALSE). 3 is the third column of the table, and FALSE asks for exactly the same code."],
    takeaway: "A price lives in one place, the price list. Every sheet that needs it looks it up, so a price never has two values.",
  });
}

export function sheetBands(seed) {
  return build("sheet.bands", seed, {
    draw: (r) => {
      const [a, b] = [r.pick([100, 150]), r.pick([250, 300])], c = r.pick([500, 600]);
      const [x, y, z] = [r.pick([3, 5]), r.pick([8, 10]), r.pick([12, 15])];
      // Always one basket exactly on a limit, one just under, one in the first band.
      const amounts = mixed(r, [r.pick([a, b, c]), r.pick([a, b, c]) - 1, r.step(20, a - 10, 5), r.step(b + 10, c - 10, 10), r.step(c + 10, c + 300, 10)]);
      return { bands: [[0, 0], [a, x], [b, y], [c, z]], amounts };
    },
    cells: ({ bands, amounts }) => ({ ...grid(["Order", "Basket", "Discount %", "To pay"], amounts.map((x, i) => [`#${3001 + i}`, x, null, null])), ...grid(["From", "Discount %"], bands, "F") }),
    expected: ({ bands, amounts }) => {
      const rate = (x) => bands.filter(([from]) => from <= x).at(-1)[1];
      return { ...down("C", 2, 6, (_, i) => rate(amounts[i])), ...down("D", 2, 6, (_, i) => amounts[i] * (1 - rate(amounts[i]) / 100)) };
    },
    labels: (cell, { amounts }) => `${cell[0] === "C" ? "discount, in percent, for" : "amount to pay for"} the basket of €${amounts[cell[1] - 2]}`,
    context: "The bigger the basket, the bigger the discount. The table on the right says from which amount each discount starts.",
    question: "Find the discount of each basket in column C, then the amount to pay in column D. Write C2 and D2, then fill down.",
    hints: [
      "A basket of €180 is not written in the table. You want the last band that starts at €180 or below.",
      "That is the one good use of VLOOKUP with TRUE at the end. The first column must go from the smallest to the largest: it does.",
      "C2: =VLOOKUP(B2,$F$2:$G$5,2,TRUE)   D2: =B2*(1-C2/100)",
    ],
    steps: ["C2: =VLOOKUP(B2,$F$2:$G$5,2,TRUE), filled down to C6", "D2: =B2*(1-C2/100), filled down to D6", "A basket exactly on a limit gets the new discount: the band starts there.", "With FALSE, only a basket exactly on a limit would be found, and the others would show #N/A."],
    takeaway: "TRUE finds a band; FALSE finds a thing. For a code, a name or a product, it is always FALSE.",
  });
}

export function sheetMissing(seed) {
  return build("sheet.missing", seed, {
    // Whatever the line, one of the variants has its code missing.
    draw: (r, k) => {
      const all = mixed(r, PRODUCTS).map(([code]) => ({ code, stock: r.int(5, 60), cost: r.step(3, 9, 0.5) }));
      const without = (k ? [all[(2 * k - 2) % 5], all[(2 * k - 1) % 5]] : mixed(r, all).slice(0, r.int(1, 2))).map((p) => p.code);
      // The list always has four lines: with two codes missing, it has one
      // that the shop does not sell.
      const other = without.length > 1 ? [{ code: "Z90", cost: r.step(3, 9, 0.5) }] : [];
      return { stock: all, costs: mixed(r, [...all.filter((p) => !without.includes(p.code)), ...other]) };
    },
    cells: ({ stock, costs }) => ({
      ...grid(["Code", "In stock", "Unit cost", "Value"], stock.map((p) => [p.code, p.stock, null, null])),
      ...grid(["Code", "Unit cost"], costs.map((p) => [p.code, p.cost]), "F"),
      A8: "Total value", A9: "Codes without a cost",
    }),
    expected: ({ stock, costs }) => {
      const cost = (code) => costs.find((p) => p.code === code)?.cost ?? 0;
      return { ...down("C", 2, 6, (_, i) => cost(stock[i].code)), ...down("D", 2, 6, (_, i) => cost(stock[i].code) * stock[i].stock), D8: sum(stock.map((p) => p.stock * cost(p.code))), D9: stock.filter((p) => !cost(p.code)).length };
    },
    labels: (cell, { stock }) => (cell === "D8" ? "total value of the stock" : cell === "D9" ? "number of codes whose cost is missing" : `${cell[0] === "C" ? "unit cost" : "value"} of ${stock[cell[1] - 2].code}`),
    context: "The stock is on the left. The supplier's cost list, on the right, does not have every code.",
    question: "Bring back each cost in column C, with 0 when the code is missing. Then the value of each line in D, the total in D8, and in D9 how many codes have no cost.",
    hints: [
      "A code that is not in the list gives #N/A, and one #N/A breaks the whole total. Say what to show instead.",
      "XLOOKUP takes it as a fourth part. IFERROR(formula, 0) does the same around any formula.",
      "C2: =XLOOKUP(A2,$F$2:$F$5,$G$2:$G$5,0)   D2: =B2*C2   D8: =SUM(D2:D6)   D9: =COUNTIF(C2:C6,0)",
    ],
    steps: ["C2: =XLOOKUP(A2,$F$2:$F$5,$G$2:$G$5,0), filled down to C6. Or =IFERROR(XLOOKUP(A2,$F$2:$F$5,$G$2:$G$5),0).", "D2: =B2*C2, filled down to D6", "D8: =SUM(D2:D6)", "D9: =COUNTIF(C2:C6,0). The total is only a minimum as long as D9 is not 0."],
    takeaway: "Replacing an error with 0 hides a hole. Always show, next to the total, how many lines are missing.",
  });
}

// ---------- Checks ----------

export function sheetTextAmounts(seed) {
  return build("sheet.text-amounts", seed, {
    draw: (r) => {
      const amounts = Array.from({ length: 9 }, () => r.step(20, 200, 5));
      const texts = mixed(r, [0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, r.int(1, 3));
      const empty = r.pick([null, null, ...[0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !texts.includes(i))]);
      return { amounts, texts, empty };
    },
    cells: ({ amounts, texts, empty }) => ({
      ...grid(["Order", "Amount"], amounts.map((x, i) => [`#${4001 + i}`, i === empty ? null : texts.includes(i) ? `${x} EUR` : x])),
      D1: "Total given by the shop", E1: sum(amounts.filter((_, i) => i !== empty)),
      D3: "Filled cells", D4: "Real numbers", D5: "Amounts stored as text", D6: "Missing from the sum",
    }),
    expected: ({ amounts, texts, empty }) => {
      const filled = amounts.length - (empty === null ? 0 : 1);
      return { E3: filled, E4: filled - texts.length, E5: texts.length, E6: sum(texts.map((i) => amounts[i])) };
    },
    labels: (cell) => ({ E3: "how many cells of B2:B10 are filled", E4: "how many of them are real numbers", E5: "how many are text", E6: "shop total minus the sum of column B" })[cell],
    context: "This export came with some amounts written as text, such as “45 EUR”. SUM skips them without a word. An order may also have no amount at all.",
    question: "Measure the problem before you use the sheet: fill E3 to E6.",
    hints: [
      "Two functions count: COUNTA counts every filled cell, COUNT only the numbers.",
      "The texts are the filled cells that are not numbers. What the sum misses is the shop's total minus SUM.",
      "E3: =COUNTA(B2:B10)   E4: =COUNT(B2:B10)   E5: =E3-E4   E6: =E1-SUM(B2:B10)",
    ],
    steps: ["E3: =COUNTA(B2:B10)", "E4: =COUNT(B2:B10)", "E5: =E3-E4", "E6: =E1-SUM(B2:B10)", "The amounts as text explain the whole difference. Correct them in the list, and E6 becomes 0."],
    takeaway: "A sum never complains about what it skips. Compare COUNTA and COUNT on every export, before the first total.",
  });
}

export function sheetDuplicates(seed) {
  return build("sheet.duplicates", seed, {
    // The first of two repeated lines takes each place in turn.
    draw: (r, k) => {
      const ids = mixed(r, ["P11", "P12", "P13", "P14", "P15", "P16"]).slice(0, 5).map((id) => ({ id, amount: r.step(20, 150, 5) }));
      const twice = r.pick(ids);
      const again = !k && r.pick([0, 1]) ? twice : r.pick(ids.filter((x) => x !== twice));
      const rows = mixed(r, [...ids, twice, again]);
      if (k) swap(rows, 6, rows.lastIndexOf(twice)), swap(rows, (k - 1) % 6, rows.indexOf(twice));
      return { rows };
    },
    cells: ({ rows }) => ({ ...grid(["Payment", "Amount", "Times seen", "Keep (1 or 0)"], rows.map((x) => [x.id, x.amount, null, null])), A10: "Total without repeats", A11: "Lines repeated" }),
    expected: ({ rows }) => {
      const first = rows.map((x, i) => (rows.findIndex((y) => y.id === x.id) === i ? 1 : 0));
      return { ...down("C", 2, 8, (_, i) => rows.filter((x) => x.id === rows[i].id).length), ...down("D", 2, 8, (_, i) => first[i]), B10: sum(rows.map((x, i) => x.amount * first[i])), B11: first.filter((x) => !x).length };
    },
    labels: (cell) => (cell === "B10" ? "total, each payment counted once" : cell === "B11" ? "number of lines to ignore" : `${cell[0] === "C" ? "how many times this payment is in the list" : "1 for its first line, 0 for a repeat"}, line ${cell.slice(1)}`),
    context: "The same payment can be in this export two or three times. A plain SUM would count it each time.",
    question: "Count in C how many times each payment is seen. In D, write 1 on its first line and 0 on the others. Then the right total in B10 and the number of repeated lines in B11.",
    hints: [
      "C2 counts A2 in the whole list. D2 counts it only from the top of the list down to this line: the first time, the count is 1.",
      "A range can grow: in $A$2:A2 the start is fixed and the end moves when you fill down.",
      "C2: =COUNTIF($A$2:$A$8,A2)   D2: =IF(COUNTIF($A$2:A2,A2)=1,1,0)   B10: =SUMIF(D2:D8,1,B2:B8)   B11: =COUNTIF(D2:D8,0)",
    ],
    steps: ["C2: =COUNTIF($A$2:$A$8,A2), filled down to C8", "D2: =IF(COUNTIF($A$2:A2,A2)=1,1,0), filled down to D8. In D5 the range is $A$2:A5: only the lines above, and this one.", "B10: =SUMIF(D2:D8,1,B2:B8)", "B11: =COUNTIF(D2:D8,0)"],
    takeaway: "Do not delete lines by eye. Mark them with a formula: the reason stays visible, and next month's export is ready.",
  });
}

export function sheetReconcile(seed) {
  return build("sheet.reconcile", seed, {
    // Each order is the unpaid one in turn. Another is paid too little, and in
    // the first variant, one is paid too much.
    draw: (r, k) => {
      const orders = mixed(r, ["O21", "O22", "O23", "O24", "O25", "O26"]).map((id) => ({ id, amount: r.step(30, 200, 5) }));
      const unpaid = (k ? orders[(k - 1) % 6] : r.pick(orders)).id;
      const [partial, ...rest] = mixed(r, orders.map((o) => o.id).filter((id) => id !== unpaid));
      const part = r.pick([5, 10, 15]), more = k === 1 || r.pick([true, false]);
      const paid = orders.filter((o) => o.id !== unpaid).map((o) => ({ id: o.id, amount: o.id === partial ? o.amount - part : more && o.id === rest[0] ? o.amount + 5 : o.amount }));
      return { orders, paid: mixed(r, paid) };
    },
    cells: ({ orders, paid }) => ({
      ...grid(["Order", "Sold", "Received", "Gap"], orders.map((o) => [o.id, o.amount, null, null])),
      ...grid(["Order", "Bank"], paid.map((o) => [o.id, o.amount]), "F"),
      A9: "Total gap", A10: "Orders with a gap", A11: "Orders never paid",
    }),
    expected: ({ orders, paid }) => {
      const got = orders.map((o) => paid.find((p) => p.id === o.id)?.amount ?? 0), gap = orders.map((o, i) => o.amount - got[i]);
      return { ...down("C", 2, 7, (_, i) => got[i]), ...down("D", 2, 7, (_, i) => gap[i]), D9: sum(gap), D10: gap.filter(Boolean).length, D11: got.filter((x) => !x).length };
    },
    labels: (cell, { orders }) => ({ D9: "total still to receive", D10: "number of orders with a gap", D11: "number of orders with nothing received" })[cell] ?? `${cell[0] === "C" ? "amount received for" : "sold minus received for"} ${orders[cell[1] - 2].id}`,
    context: "The shop's orders are on the left, the bank's payments on the right. One order was never paid, and at least one other was not paid for the right amount.",
    question: "Bring back what was received in C, 0 if nothing was. Write the gap in D, then sum up in D9, D10 and D11.",
    hints: [
      "First the same table for both sides: look up each order in the bank's list, with 0 when it is not there.",
      "A gap is any amount that is not 0. As a criterion, “not equal to 0” is \"<>0\".",
      "C2: =XLOOKUP(A2,$F$2:$F$6,$G$2:$G$6,0)   D2: =B2-C2   D9: =SUM(D2:D7)   D10: =COUNTIF(D2:D7,\"<>0\")   D11: =COUNTIF(C2:C7,0)",
    ],
    steps: ["C2: =XLOOKUP(A2,$F$2:$F$6,$G$2:$G$6,0), filled down to C7", "D2: =B2-C2, filled down to D7", "D9: =SUM(D2:D7)", "D10: =COUNTIF(D2:D7,\"<>0\")", "D11: =COUNTIF(C2:C7,0)", "An order never paid and a wrong amount need two different actions: that is why D10 and D11 are apart. \"<>0\" also sees the customers who paid too much; \">0\" does not."],
    takeaway: "Two totals that do not match say nothing about the reason. Line by line, the gap shows which order to look at.",
  });
}

// ---------- The Monday report ----------

export function sheetMonths(seed) {
  return build("sheet.months", seed, {
    // One channel is new: it has no line last month. Each one in turn. Another
    // one stopped: it is only in last month's list.
    draw: (r, k) => {
      const names = mixed(r, [...CHANNELS, "Marketplace"]);
      const now = names.slice(0, 4).map((channel) => ({ channel, revenue: r.step(1000, 9000, 100) }));
      const fresh = k ? (k - 1) % 4 : r.int(0, 3);
      const before = names.filter((_, i) => i !== fresh).map((channel) => ({ channel, revenue: r.step(1000, 9000, 100) }));
      return { now, before: mixed(r, before) };
    },
    cells: ({ now, before }) => ({
      ...grid(["Channel", "This month", "Last month", "Change", "Change %"], now.map((x) => [x.channel, x.revenue, null, null, null])),
      ...grid(["Channel", "Last month"], before.map((x) => [x.channel, x.revenue]), "G"),
      A7: "Whole shop",
    }),
    expected: ({ now, before }) => {
      const old = now.map((x) => before.find((y) => y.channel === x.channel)?.revenue ?? 0);
      const [all, was] = [sum(now.map((x) => x.revenue)), sum(before.map((x) => x.revenue))];
      return {
        ...down("C", 2, 5, (_, i) => old[i]),
        ...down("D", 2, 5, (_, i) => now[i].revenue - old[i]),
        ...down("E", 2, 5, (_, i) => (old[i] ? ((now[i].revenue - old[i]) / old[i]) * 100 : 0)),
        B7: all, C7: was, D7: all - was, E7: ((all - was) / was) * 100,
      };
    },
    labels: (cell, { now }) => `${{ B: "this month", C: "last month", D: "change in euros", E: "change in percent" }[cell[0]]}, ${cell[1] === "7" ? "whole shop" : now[cell[1] - 2].channel}`,
    context: "This month is on the left, last month on the right, in another order. One channel is new. Another one stopped: it is only in last month's list.",
    question: "Fill the table: last month (0 if the channel is new), the change in euros, and the change in percent, with 0 for a new channel. In C7, the whole shop counts every channel of last month, the one that stopped too.",
    hints: [
      "Bring last month back with a lookup that gives 0 when the channel is new. Then a percentage of 0 cannot be computed: say what to show.",
      "The whole shop last month is the sum of last month's list, not of column C: column C does not have the channel that stopped.",
      "C2: =XLOOKUP(A2,$G$2:$G$5,$H$2:$H$5,0)   D2: =B2-C2   E2: =IF(C2=0,0,D2/C2*100)   B7: =SUM(B2:B5)   C7: =SUM(H2:H5)   D7: =B7-C7   E7: =D7/C7*100",
    ],
    steps: ["C2: =XLOOKUP(A2,$G$2:$G$5,$H$2:$H$5,0), filled down to C5", "D2: =B2-C2, filled down to D5", "E2: =IF(C2=0,0,D2/C2*100), filled down to E5", "B7: =SUM(B2:B5)   C7: =SUM(H2:H5)   D7: =B7-C7   E7: =D7/C7*100", "With =SUM(C2:C5) in C7, the channel that stopped disappears, and the month looks better than it was."],
    takeaway: "A table that starts from today's list never shows what stopped. Take each total from its own list.",
  });
}

const reportProducts = (r) => mixed(r, PRODUCTS).slice(0, 4).map(([code]) => ({ code, price: r.step(15, 60, 5), cost: r.step(4, 14, 1) }));

export function sheetMargins2(seed) {
  return build("sheet.margin-report", seed, {
    draw: (r, k) => {
      const channels = mixed(r, CHANNELS).slice(0, 3);
      const products = reportProducts(r);
      const lines = mixed(r, [...channels, ...Array.from({ length: 5 }, () => r.pick(channels))]).map((channel) => ({ channel, code: r.pick(products).code, qty: r.int(1, 9) }));
      // The last line belongs to each channel in turn.
      if (k) swap(lines, 7, lines.findIndex((x) => x.channel === channels[k % 3]));
      return { channels, products, lines };
    },
    cells: ({ channels, products, lines }) => ({
      ...grid(["Channel", "Code", "Quantity", "Revenue", "Cost"], lines.map((x) => [x.channel, x.code, x.qty, null, null])),
      ...grid(["Code", "Price", "Unit cost"], products.map((p) => [p.code, p.price, p.cost]), "G"),
      ...grid(["Channel", "Revenue", "Margin %"], channels.map((c) => [c, null, null]), "K"),
    }),
    expected: ({ channels, products, lines }) => {
      const of = (code) => products.find((p) => p.code === code);
      const revenue = lines.map((x) => x.qty * of(x.code).price), cost = lines.map((x) => x.qty * of(x.code).cost);
      const total = (list, c) => sum(list.filter((_, i) => lines[i].channel === c));
      return {
        ...down("D", 2, 9, (_, i) => revenue[i]), ...down("E", 2, 9, (_, i) => cost[i]),
        ...down("L", 2, 4, (_, i) => total(revenue, channels[i])),
        ...down("M", 2, 4, (_, i) => (1 - total(cost, channels[i]) / total(revenue, channels[i])) * 100),
      };
    },
    labels: (cell, { channels, lines }) => (cell[0] === "D" || cell[0] === "E" ? `${cell[0] === "D" ? "revenue" : "cost"} of line ${cell.slice(1)}: ${lines[cell[1] - 2].qty} × ${lines[cell[1] - 2].code}` : `${cell[0] === "L" ? "revenue" : "margin in percent"} of ${channels[cell[1] - 2]}`),
    context: "The sales are on the left, with quantities only. The price list is in the middle. The report, by channel, is on the right: slide the sheet.",
    question: "Complete columns D and E with the price list, then the report in L and M. Four formulas are enough: write them in D2, E2, L2 and M2, and fill down.",
    hints: [
      "Go from the lines to the groups: first the revenue and the cost of each line, then their totals by channel.",
      "The margin of a channel is computed from its totals: (revenue − cost) ÷ revenue × 100. The average of the lines' margins would be wrong.",
      "D2: =C2*XLOOKUP(B2,$G$2:$G$5,$H$2:$H$5)   E2: =C2*XLOOKUP(B2,$G$2:$G$5,$I$2:$I$5)   L2: =SUMIF($A$2:$A$9,K2,$D$2:$D$9)   M2: =(L2-SUMIF($A$2:$A$9,K2,$E$2:$E$9))/L2*100",
    ],
    steps: ["D2: =C2*XLOOKUP(B2,$G$2:$G$5,$H$2:$H$5), filled down to D9", "E2: =C2*XLOOKUP(B2,$G$2:$G$5,$I$2:$I$5), filled down to E9", "L2: =SUMIF($A$2:$A$9,K2,$D$2:$D$9), filled down to L4", "M2: =(L2-SUMIF($A$2:$A$9,K2,$E$2:$E$9))/L2*100, filled down to M4"],
    takeaway: "Two more columns next to the data make the report simple, and anyone can follow a figure back to its line.",
  });
}

export function sheetReport(seed) {
  return build("sheet.report-checks", seed, {
    // From one variant to the next, the repeated order, its copy and the
    // unknown code take different lines, and there may be two of each.
    draw: (r, k) => {
      const names = mixed(r, CHANNELS), channels = names.slice(0, 3);
      const products = reportProducts(r);
      const any = mixed(r, [0, 1, 2, 3, 4, 5, 6, 7]);
      const [first, copy, unknown] = !k ? [Math.min(any[0], any[1]), Math.max(any[0], any[1]), any[2]] : k < 8 ? [k - 1, 7, (k + 1) % 7] : [k % 6, (k % 6) + 1, 7];
      const free = any.filter((i) => ![first, copy, unknown].includes(i));
      const again = [copy, ...(k % 3 === 0 && r.chance(k ? 1 : 0.3) ? free.filter((i) => i > first).slice(0, 1) : [])];
      const strange = [unknown, ...((k ? k % 2 : r.chance(0.4)) ? free.filter((i) => !again.includes(i)).slice(-1) : [])];
      const who = mixed(r, [...names, ...Array.from({ length: 4 }, () => r.pick(channels))]), ids = mixed(r, ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"]);
      const lines = any.map((_, i) => ({ id: ids[i], channel: who[i], code: strange.includes(i) ? ["Z90", "Y80"][strange.indexOf(i)] : r.pick(products).code, qty: r.int(1, 6) }));
      for (const i of again) lines[i] = { ...lines[first] };
      return { channels, products, lines };
    },
    cells: ({ channels, products, lines }) => ({
      ...grid(["Order", "Channel", "Code", "Quantity", "Keep (1 or 0)", "Revenue"], lines.map((x) => [x.id, x.channel, x.code, x.qty, null, null])),
      ...grid(["Code", "Price"], products.map((p) => [p.code, p.price]), "H"),
      ...grid(["Channel", "Revenue"], channels.map((c) => [c, null]), "K"),
      K6: "Total of column F", K7: "Not in the table above", K8: "Lines repeated", K9: "Orders without a price",
    }),
    expected: ({ channels, products, lines }) => {
      const keep = lines.map((x, i) => (lines.findIndex((y) => y.id === x.id) === i ? 1 : 0));
      const revenue = lines.map((x, i) => keep[i] * x.qty * (products.find((p) => p.code === x.code)?.price ?? 0));
      const by = channels.map((c) => sum(revenue.filter((_, i) => lines[i].channel === c)));
      return { ...down("E", 2, 9, (_, i) => keep[i]), ...down("F", 2, 9, (_, i) => revenue[i]), ...down("L", 2, 4, (_, i) => by[i]), L6: sum(revenue), L7: sum(revenue) - sum(by), L8: keep.filter((x) => !x).length, L9: lines.filter((x, i) => keep[i] && !products.some((p) => p.code === x.code)).length };
    },
    labels: (cell, { channels, lines }) => ({ L6: "total of column F", L7: "revenue that no channel of the table has", L8: "number of repeated lines", L9: "number of orders whose code has no price" })[cell] ?? (cell[0] === "L" ? `revenue of ${channels[cell[1] - 2]}` : `${cell[0] === "E" ? "1 for the first line of an order, 0 for a repeat" : "revenue"}, line ${cell.slice(1)} (${lines[cell[1] - 2].id})`),
    context: "The raw export of the week. Some orders are there twice, some codes are not in the price list, and one channel is not in the report. The report is on the right: slide the sheet.",
    question: "In E, 1 for the first line of an order and 0 for a repeat. In F, the revenue: 0 for a repeat or an unknown code. Then the report in L2:L4 and the four checks in L6:L9.",
    hints: [
      "Each column answers one question: keep this line? how much does it bring? Then the report adds up column F.",
      "Multiply by column E: a repeated line then brings 0. L7 is the total of F minus the three channels.",
      "E2: =IF(COUNTIF($A$2:A2,A2)=1,1,0)   F2: =E2*D2*XLOOKUP(C2,$H$2:$H$5,$I$2:$I$5,0)   L2: =SUMIF($B$2:$B$9,K2,$F$2:$F$9)   L6: =SUM(F2:F9)   L7: =L6-SUM(L2:L4)   L8: =COUNTIF(E2:E9,0)   L9: =COUNTIFS(F2:F9,0,E2:E9,1)",
    ],
    steps: ["E2: =IF(COUNTIF($A$2:A2,A2)=1,1,0), filled down to E9", "F2: =E2*D2*XLOOKUP(C2,$H$2:$H$5,$I$2:$I$5,0), filled down to F9", "L2: =SUMIF($B$2:$B$9,K2,$F$2:$F$9), filled down to L4", "L6: =SUM(F2:F9)   L7: =L6-SUM(L2:L4)", "L8: =COUNTIF(E2:E9,0)", "L9: =COUNTIFS(F2:F9,0,E2:E9,1). A kept line that brings 0 is a line whose code has no price."],
    takeaway: "The report is three lines. The four checks under it are what makes people trust it: say what is missing before someone asks.",
  });
}

export const SHEET_SOLUTIONS = {
  "sheet.first-amounts": down("D", 2, 5, (r) => `=B${r}*C${r}`),
  "sheet.first-budget": { B8: "=SUM(B2:B6)", B10: "=B9-B8" },
  "sheet.first-fee": { ...down("C", 4, 8, (r) => `=B${r}+$B$1`), C10: "=SUM(C4:C8)" },
  "sheet.sumif": { ...down("F", 2, 4, (r) => `=SUMIF($B$2:$B$11,E${r},$C$2:$C$11)`), ...down("G", 2, 4, (r) => `=COUNTIF($B$2:$B$11,E${r})`) },
  "sheet.threshold": { E3: '=COUNTIF(B2:B11,">="&E1)', E4: '=SUMIF(B2:B11,">="&E1)', E5: "=E4/SUM(B2:B11)*100", E6: '=AVERAGEIF(B2:B11,"<"&E1)' },
  "sheet.pivot": Object.fromEntries([2, 3, 4].flatMap((r) => ["F", "G", "H"].map((c) => [c + r, `=SUMIFS($C$2:$C$15,$A$2:$A$15,$E${r},$B$2:$B$15,${c}$1)`]))),
  "sheet.lookup": { ...down("C", 2, 6, (r) => `=XLOOKUP(A${r},$F$2:$F$6,$H$2:$H$6)`), ...down("D", 2, 6, (r) => `=B${r}*C${r}`) },
  "sheet.bands": { ...down("C", 2, 6, (r) => `=VLOOKUP(B${r},$F$2:$G$5,2,TRUE)`), ...down("D", 2, 6, (r) => `=B${r}*(1-C${r}/100)`) },
  "sheet.missing": { ...down("C", 2, 6, (r) => `=XLOOKUP(A${r},$F$2:$F$5,$G$2:$G$5,0)`), ...down("D", 2, 6, (r) => `=B${r}*C${r}`), D8: "=SUM(D2:D6)", D9: "=COUNTIF(C2:C6,0)" },
  "sheet.text-amounts": { E3: "=COUNTA(B2:B10)", E4: "=COUNT(B2:B10)", E5: "=E3-E4", E6: "=E1-SUM(B2:B10)" },
  "sheet.duplicates": { ...down("C", 2, 8, (r) => `=COUNTIF($A$2:$A$8,A${r})`), ...down("D", 2, 8, (r) => `=IF(COUNTIF($A$2:A${r},A${r})=1,1,0)`), B10: "=SUMIF(D2:D8,1,B2:B8)", B11: "=COUNTIF(D2:D8,0)" },
  "sheet.reconcile": { ...down("C", 2, 7, (r) => `=XLOOKUP(A${r},$F$2:$F$6,$G$2:$G$6,0)`), ...down("D", 2, 7, (r) => `=B${r}-C${r}`), D9: "=SUM(D2:D7)", D10: '=COUNTIF(D2:D7,"<>0")', D11: "=COUNTIF(C2:C7,0)" },
  "sheet.months": { ...down("C", 2, 5, (r) => `=XLOOKUP(A${r},$G$2:$G$5,$H$2:$H$5,0)`), ...down("D", 2, 5, (r) => `=B${r}-C${r}`), ...down("E", 2, 5, (r) => `=IF(C${r}=0,0,D${r}/C${r}*100)`), B7: "=SUM(B2:B5)", C7: "=SUM(H2:H5)", D7: "=B7-C7", E7: "=D7/C7*100" },
  "sheet.margin-report": { ...down("D", 2, 9, (r) => `=C${r}*XLOOKUP(B${r},$G$2:$G$5,$H$2:$H$5)`), ...down("E", 2, 9, (r) => `=C${r}*XLOOKUP(B${r},$G$2:$G$5,$I$2:$I$5)`), ...down("L", 2, 4, (r) => `=SUMIF($A$2:$A$9,K${r},$D$2:$D$9)`), ...down("M", 2, 4, (r) => `=(L${r}-SUMIF($A$2:$A$9,K${r},$E$2:$E$9))/L${r}*100`) },
  "sheet.report-checks": { ...down("E", 2, 9, (r) => `=IF(COUNTIF($A$2:A${r},A${r})=1,1,0)`), ...down("F", 2, 9, (r) => `=E${r}*D${r}*XLOOKUP(C${r},$H$2:$H$5,$I$2:$I$5,0)`), ...down("L", 2, 4, (r) => `=SUMIF($B$2:$B$9,K${r},$F$2:$F$9)`), L6: "=SUM(F2:F9)", L7: "=L6-SUM(L2:L4)", L8: "=COUNTIF(E2:E9,0)", L9: "=COUNTIFS(F2:F9,0,E2:E9,1)" },
};
