// Mathematical Foundations: exercise generators.
// Each returns `raw` (the numbers drawn) so tests can recompute every
// expected answer independently of the generator.

import { rng, round2, eur, pct, plain, roundedTooEarly } from "./kit.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });

// ---------- Fractions and ratios ----------

export function shareOfTotal(seed) {
  const r = rng("math.share", seed);
  const total = r.pick([80, 120, 160, 200, 240, 400, 500, 800]);
  const k = r.pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.45, 0.6, 0.75]);
  const part = Math.round(total * k);
  const share = part / total;
  return {
    id: `math.share@1-${seed}`,
    raw: { part, total },
    context: `A small online shop received ${total} orders last week. ${part} of them came from returning customers.`,
    data: [
      { label: "All orders", value: plain(total) },
      { label: "Orders from returning customers", value: plain(part) },
    ],
    question: "What share of orders came from returning customers? Give a decimal between 0 and 1.",
    fields: [{ key: "share", label: "Share (decimal)", unit: "", expected: round2(share), decimals: 2 }],
    hints: [
      "A share compares a part with the whole it belongs to: the part goes on top.",
      "Share = part ÷ total.",
      `${part} ÷ ${total} = ${plain(share, 4)}`,
    ],
    steps: [`Share = ${part} ÷ ${total} = ${plain(share, 4)}`, `As a percentage: ${pct(share * 100)}`],
    diagnose: (key, v) =>
      Math.abs(v - total / part) < 0.01
        ? "You divided the whole by the part. Put the part on top: part ÷ total."
        : Math.abs(v - share * 100) < 0.01
          ? "That is the percentage. The question asks for the decimal (between 0 and 1)."
          : null,
    takeaway: "Shares are how dashboards describe a mix: share of returning customers, share of revenue by channel, share of mobile traffic.",
  };
}

export function costPerUnit(seed) {
  const r = rng("math.per-unit", seed);
  const clicks = r.step(200, 2000, 40);
  const cpc = r.pick([0.35, 0.45, 0.6, 0.75, 0.8, 1.2, 1.25, 1.5]);
  const spend = round2(clicks * cpc);
  return {
    id: `math.per-unit@1-${seed}`,
    raw: { spend, clicks },
    context: `An advertiser spent ${eur(spend)} and received ${plain(clicks)} clicks.`,
    data: [
      { label: "Spend", value: eur(spend) },
      { label: "Clicks", value: plain(clicks) },
    ],
    question: "How much did one click cost on average?",
    fields: [{ key: "perUnit", label: "Cost per click (€)", unit: "€", expected: round2(spend / clicks), decimals: 2 }],
    hints: [
      "“Per click” means you share the money equally between all clicks.",
      "Cost per unit = total cost ÷ number of units.",
      `${eur(spend)} ÷ ${plain(clicks)} = ${eur(spend / clicks)}`,
    ],
    steps: [`Cost per click = ${eur(spend)} ÷ ${plain(clicks)} = ${eur(spend / clicks)}`],
    diagnose: (key, v) =>
      Math.abs(v - clicks / spend) < 0.01 ? "That is clicks per euro. Divide the euros by the clicks to get euros per click." : null,
    takeaway: "This is exactly how cost per click (CPC) is computed in advertising reports.",
  };
}

export function compareRatios(seed) {
  const r = rng("math.compare", seed);
  const a = { spend: r.step(2000, 9000, 500), customers: r.step(40, 200, 10) };
  let b;
  do b = { spend: r.step(2000, 9000, 500), customers: r.step(40, 200, 10) };
  while (Math.abs(a.spend / a.customers - b.spend / b.customers) < 1);
  const ca = a.spend / a.customers,
    cb = b.spend / b.customers;
  return {
    id: `math.compare@1-${seed}`,
    raw: { a, b },
    context: "Two campaigns brought new customers last month.",
    data: [
      { label: "Campaign A spend", value: eur(a.spend) },
      { label: "Campaign A new customers", value: plain(a.customers) },
      { label: "Campaign B spend", value: eur(b.spend) },
      { label: "Campaign B new customers", value: plain(b.customers) },
    ],
    question: "Compute the cost per new customer of each campaign, then say which one is cheaper per customer.",
    fields: [
      { key: "a", label: "Campaign A (€ per customer)", unit: "€", expected: round2(ca), decimals: 2 },
      { key: "b", label: "Campaign B (€ per customer)", unit: "€", expected: round2(cb), decimals: 2 },
      choice("Cheaper per customer", ["Campaign A", "Campaign B"], ca < cb ? 0 : 1),
    ],
    hints: [
      "Total spend alone does not tell you which campaign is efficient: bring both to the same unit, one customer.",
      "Cost per customer = spend ÷ customers, for each campaign.",
      `A: ${eur(a.spend)} ÷ ${a.customers} = ${eur(ca)}; B: ${eur(b.spend)} ÷ ${b.customers} = ${eur(cb)}`,
    ],
    steps: [
      `A: ${eur(a.spend)} ÷ ${a.customers} = ${eur(ca)} per customer`,
      `B: ${eur(b.spend)} ÷ ${b.customers} = ${eur(cb)} per customer`,
      `${ca < cb ? "A" : "B"} is cheaper per customer, whatever the total spend.`,
    ],
    takeaway: "Comparing campaigns on totals is a classic trap. Ratios put them on the same scale.",
  };
}

// ---------- Percentages ----------

export function percentOf(seed) {
  const r = rng("math.percent-of", seed);
  const base = r.step(800, 9000, 50);
  const rate = r.pick([5, 8, 12, 15, 18, 20, 25, 30, 35, 40]);
  const value = (base * rate) / 100;
  return {
    id: `math.percent-of@1-${seed}`,
    raw: { base, rate },
    context: `A supplier charges a ${rate}% commission on sales. Sales this week: ${eur(base)}.`,
    data: [
      { label: "Sales", value: eur(base) },
      { label: "Commission rate", value: pct(rate) },
    ],
    question: "How much is the commission?",
    fields: [{ key: "value", label: "Commission (€)", unit: "€", expected: round2(value), decimals: 2 }],
    hints: [
      `“${rate}%” means ${rate} for every 100.`,
      "Amount = base × rate ÷ 100.",
      `${eur(base)} × ${rate} ÷ 100 = ${eur(value)}`,
    ],
    steps: [`${eur(base)} × ${rate} ÷ 100 = ${eur(value)}`],
    diagnose: (key, v) =>
      Math.abs(v - base * rate) < 0.01 ? "You multiplied by the rate but forgot to divide by 100." : null,
    takeaway: "Fees, commissions and payment costs are often a percentage of sales: they grow with revenue.",
  };
}

export function rateFromCounts(seed) {
  const r = rng("math.rate", seed);
  const visitors = r.step(1000, 20000, 250);
  const rate = r.pick([0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.2, 4]);
  const buyers = Math.round((visitors * rate) / 100);
  const exact = (buyers / visitors) * 100;
  return {
    id: `math.rate@1-${seed}`,
    raw: { buyers, visitors },
    context: `${plain(visitors)} people visited an online shop; ${plain(buyers)} of them bought something.`,
    data: [
      { label: "Visitors", value: plain(visitors) },
      { label: "Buyers", value: plain(buyers) },
    ],
    question: "What is the conversion rate, in percent?",
    fields: [{ key: "rate", label: "Conversion rate (%)", unit: "%", expected: round2(exact), decimals: 2 }],
    hints: [
      "A rate in percent is a share multiplied by 100.",
      "Conversion rate = buyers ÷ visitors × 100.",
      `${plain(buyers)} ÷ ${plain(visitors)} × 100 = ${pct(exact)}`,
    ],
    steps: [`${plain(buyers)} ÷ ${plain(visitors)} = ${plain(buyers / visitors, 4)}`, `× 100 = ${pct(exact)}`],
    diagnose: (key, v) =>
      Math.abs(v - buyers / visitors) < 0.006
        ? "That is the decimal share. Multiply by 100 to express it in percent."
        : null,
    takeaway: "Conversion rate is one of the most watched e-commerce metrics. A small change in it moves revenue a lot.",
  };
}

export function reversePercent(seed) {
  const r = rng("math.reverse", seed);
  const discount = r.pick([10, 15, 20, 25, 30, 40]);
  const original = r.step(20, 200, 4);
  const sale = (original * (100 - discount)) / 100;
  return {
    id: `math.reverse@1-${seed}`,
    raw: { sale, discount },
    context: `After a ${discount}% discount, a product sells for ${eur(sale)}.`,
    data: [
      { label: "Price after discount", value: eur(sale) },
      { label: "Discount", value: pct(discount) },
    ],
    question: "What was the price before the discount?",
    fields: [{ key: "original", label: "Original price (€)", unit: "€", expected: round2(original), decimals: 2 }],
    hints: [
      `The sale price is what remains after removing ${discount}%: it is ${100 - discount}% of the original price, not of itself.`,
      `Original = sale price ÷ (1 − ${discount / 100}).`,
      `${eur(sale)} ÷ ${plain(1 - discount / 100)} = ${eur(original)}`,
    ],
    steps: [
      `The sale price is ${100 - discount}% of the original: ${eur(sale)} = original × ${plain(1 - discount / 100)}`,
      `Original = ${eur(sale)} ÷ ${plain(1 - discount / 100)} = ${eur(original)}`,
      `Check: ${eur(original)} − ${discount}% = ${eur(sale)}`,
    ],
    diagnose: (key, v) =>
      Math.abs(v - sale * (1 + discount / 100)) < 0.01
        ? `Adding ${discount}% to the sale price does not undo the discount: the ${discount}% was taken from a bigger number.`
        : null,
    takeaway: "Going back from a discounted price, or from a price including tax, is a division, never an addition.",
  };
}

// ---------- Percentage change ----------

export function percentChange(seed) {
  const r = rng("math.change", seed);
  const before = r.step(20000, 90000, 1000);
  const change = r.pick([-20, -12, -8, -5, 4, 6, 10, 15, 25, 30]);
  const after = (before * (100 + change)) / 100;
  const exact = ((after - before) / before) * 100;
  return {
    id: `math.change@1-${seed}`,
    raw: { before, after },
    context: `Monthly revenue went from ${eur(before)} to ${eur(after)}.`,
    data: [
      { label: "Previous month", value: eur(before) },
      { label: "This month", value: eur(after) },
    ],
    question: "By how many percent did revenue change? Use a minus sign for a decrease.",
    fields: [{ key: "change", label: "Change (%)", unit: "%", expected: round2(exact), decimals: 2 }],
    hints: [
      "Compare the difference with the starting value, not the final one.",
      "Change % = (new − old) ÷ old × 100.",
      `(${eur(after)} − ${eur(before)}) ÷ ${eur(before)} × 100 = ${pct(exact)}`,
    ],
    steps: [
      `Difference: ${eur(after)} − ${eur(before)} = ${eur(after - before)}`,
      `÷ ${eur(before)} × 100 = ${pct(exact)}`,
    ],
    diagnose: (key, v) => {
      if (Math.abs(v - ((after - before) / after) * 100) < 0.01) return "You divided by the new value. A change is measured from the starting value.";
      if (Math.abs(v + exact) < 0.01) return "Right size, wrong direction: new minus old, so a decrease is negative.";
      return null;
    },
    takeaway: "Month-on-month changes are everywhere in reporting. Always check which value is the starting point.",
  };
}

export function successiveChanges(seed) {
  const r = rng("math.successive", seed);
  const up = r.pick([10, 20, 25, 50]);
  const down = r.pick([10, 20, 25, 50]);
  const factor = (1 + up / 100) * (1 - down / 100);
  const exact = (factor - 1) * 100;
  return {
    id: `math.successive@1-${seed}`,
    raw: { up, down },
    context: `A product's price rises by ${up}%, then a month later falls by ${down}%.`,
    data: [
      { label: "First change", value: "+" + pct(up) },
      { label: "Second change", value: "−" + pct(down) },
    ],
    question: "What is the overall change compared with the starting price, in percent?",
    fields: [{ key: "net", label: "Overall change (%)", unit: "%", expected: round2(exact), decimals: 2 }],
    hints: [
      "The second change applies to the new price, not to the original one, so percentages do not simply add up.",
      "Multiply the factors: (1 + first) × (1 − second), then subtract 1.",
      `${plain(1 + up / 100)} × ${plain(1 - down / 100)} = ${plain(factor, 4)} → ${pct(exact)}`,
    ],
    steps: [
      `Factors: ×${plain(1 + up / 100)} then ×${plain(1 - down / 100)}`,
      `Together: ×${plain(factor, 4)}, so ${pct(exact)} overall`,
    ],
    diagnose: (key, v) =>
      Math.abs(v - (up - down)) < 0.01 ? "Percent changes do not add: the second one is applied to a different base." : null,
    takeaway: "A fall of x% needs a rise of more than x% to recover. This matters for prices, traffic and budgets alike.",
  };
}

// ---------- Percentage points ----------

export function pointsVsPercent(seed) {
  const r = rng("math.points", seed);
  const before = r.pick([1.5, 2, 2.4, 3, 4, 5, 20, 30, 40, 50]);
  // Small moves for small rates, so a rate never becomes negative.
  const deltaPp = before < 10 ? r.pick([-1, -0.5, 0.5, 1, 1.5]) : r.pick([-5, -4, -2, 2, 4, 5]);
  const after = round2(before + deltaPp);
  const relative = ((after - before) / before) * 100;
  const subject = before < 10 ? "conversion rate" : "gross margin rate";
  return {
    id: `math.points@1-${seed}`,
    raw: { before, after },
    context: `The ${subject} went from ${pct(before)} to ${pct(after)}.`,
    data: [
      { label: "Before", value: pct(before) },
      { label: "After", value: pct(after) },
    ],
    question: "Give the change in percentage points, then the relative change in percent.",
    fields: [
      { key: "pp", label: "Change (percentage points)", unit: "pp", expected: round2(after - before), decimals: 2 },
      { key: "rel", label: "Relative change (%)", unit: "%", expected: round2(relative), decimals: 2 },
    ],
    hints: [
      "Two different questions: how far did the rate move (points), and how big is that move compared with where it started (percent)?",
      "Points = new rate − old rate. Relative change = (new − old) ÷ old × 100.",
      `${plain(after)} − ${plain(before)} = ${plain(after - before)} pp; ÷ ${plain(before)} × 100 = ${pct(relative)}`,
    ],
    steps: [
      `Points: ${plain(after)} − ${plain(before)} = ${plain(after - before)} percentage points`,
      `Relative: ${plain(after - before)} ÷ ${plain(before)} × 100 = ${pct(relative)}`,
    ],
    diagnose: (key, v) =>
      key === "rel" && Math.abs(v - (after - before)) < 0.01
        ? "That is the change in points. The relative change divides it by the starting rate."
        : key === "pp" && Math.abs(v - relative) < 0.01
          ? "That is the relative change. Points are the simple difference between the two rates."
          : null,
    takeaway: `“Up ${plain(Math.abs(relative), 1)}%” and “up ${plain(Math.abs(after - before))} points” describe the same move. Say which one you mean.`,
  };
}

export function headlineCheck(seed) {
  const r = rng("math.headline", seed);
  const before = r.pick([2, 4, 5, 10]);
  const after = before * r.pick([1.5, 2]);
  const relative = ((after - before) / before) * 100;
  const options = [
    `Up ${plain(after - before)} percentage points, which is +${plain(relative)}%`,
    `Up ${plain(relative)} percentage points`,
    `Up ${plain(after - before)}%`,
  ];
  return {
    id: `math.headline@1-${seed}`,
    raw: { before, after },
    context: `A report says: “Our click-through rate went from ${pct(before)} to ${pct(after)}.”`,
    data: [
      { label: "Before", value: pct(before) },
      { label: "After", value: pct(after) },
    ],
    question: "Which sentence describes this change correctly?",
    fields: [(() => {
      const o = r.shuffle(options, 0);
      return choice("Correct description", o.options, o.expected);
    })()],
    hints: [
      "Separate the move of the rate (points) from its size relative to the start (percent).",
      "Points = after − before. Percent = (after − before) ÷ before × 100.",
      `${plain(after)} − ${plain(before)} = ${plain(after - before)} points; relative change +${plain(relative)}%`,
    ],
    steps: [
      `Points: ${plain(after)} − ${plain(before)} = ${plain(after - before)}`,
      `Relative: ${plain(after - before)} ÷ ${plain(before)} × 100 = ${plain(relative)}%`,
    ],
    takeaway: "Mixing points and percent is the most common reporting error in marketing reviews. It can make a change look ten times bigger.",
  };
}

// ---------- Averages ----------

export function simpleAverage(seed) {
  const r = rng("math.mean", seed);
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const values = days.map(() => r.int(20, 80));
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return {
    id: `math.mean@1-${seed}`,
    raw: { values },
    context: "Orders received each weekday:",
    data: days.map((d, i) => ({ label: d, value: plain(values[i]) })),
    question: "What is the average number of orders per day?",
    fields: [{ key: "mean", label: "Average orders per day", unit: "", expected: round2(mean), decimals: 2 }],
    hints: [
      "An average shares the total equally between the days.",
      "Average = sum of values ÷ number of values.",
      `(${values.join(" + ")}) ÷ ${values.length} = ${plain(mean)}`,
    ],
    steps: [`Sum: ${values.join(" + ")} = ${values.reduce((a, b) => a + b, 0)}`, `÷ ${values.length} = ${plain(mean)}`],
    takeaway: "Averages hide variation: a quiet Monday and a busy Friday can average out to an ordinary day.",
  };
}

export function weightedAverage(seed) {
  const r = rng("math.weighted", seed);
  const a = { orders: r.step(100, 600, 50), aov: r.step(30, 60, 5) };
  const b = { orders: r.step(50, 300, 50), aov: r.step(70, 140, 5) };
  const total = a.orders * a.aov + b.orders * b.aov;
  const weighted = total / (a.orders + b.orders);
  const naive = (a.aov + b.aov) / 2;
  return {
    id: `math.weighted@1-${seed}`,
    raw: { a, b },
    context: "A shop sells to two customer groups with different basket sizes.",
    data: [
      { label: "New customers: orders", value: plain(a.orders) },
      { label: "New customers: average order", value: eur(a.aov) },
      { label: "Returning customers: orders", value: plain(b.orders) },
      { label: "Returning customers: average order", value: eur(b.aov) },
    ],
    question: "What is the average order value across all orders?",
    fields: [{ key: "aov", label: "Average order value (€)", unit: "€", expected: round2(weighted), decimals: 2 }],
    hints: [
      "The two groups do not have the same number of orders, so they should not count equally.",
      "Weighted average = total revenue ÷ total orders.",
      `(${a.orders} × ${eur(a.aov)} + ${b.orders} × ${eur(b.aov)}) ÷ ${a.orders + b.orders} = ${eur(weighted)}`,
    ],
    steps: [
      `Revenue: ${a.orders} × ${eur(a.aov)} + ${b.orders} × ${eur(b.aov)} = ${eur(total)}`,
      `Orders: ${a.orders} + ${b.orders} = ${a.orders + b.orders}`,
      `Average order value: ${eur(total)} ÷ ${a.orders + b.orders} = ${eur(weighted)}`,
    ],
    diagnose: (key, v) =>
      Math.abs(v - naive) < 0.01
        ? "You averaged the two averages. Each group must weigh as much as its number of orders."
        : roundedTooEarly(v, weighted)
          ? "Very close: round only at the end."
          : null,
    takeaway: "Average order value, blended CAC and average margin are all weighted averages. Averaging averages is a frequent error.",
  };
}

// ---------- Reading data and charts ----------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

export function chartRead(seed) {
  const r = rng("math.chart", seed);
  const values = MONTHS.map(() => r.step(20000, 60000, 1000));
  const max = Math.max(...values),
    min = Math.min(...values);
  const best = values.indexOf(max);
  return {
    id: `math.chart@1-${seed}`,
    raw: { values },
    context: "Monthly revenue of a small online shop, first half of the year.",
    chart: { title: "Revenue by month (€)", unit: "€", labels: MONTHS, values },
    data: [],
    question: "Which month had the highest revenue, and how much more than the lowest month?",
    fields: [
      choice("Best month", MONTHS, best),
      { key: "gap", label: "Best month minus lowest month (€)", unit: "€", expected: max - min, decimals: 2 },
    ],
    hints: [
      "Read the value written on each bar rather than judging heights by eye.",
      "Gap = highest value − lowest value.",
      `${eur(max)} − ${eur(min)} = ${eur(max - min)}`,
    ],
    steps: [`Highest: ${MONTHS[best]} with ${eur(max)}`, `Lowest: ${MONTHS[values.indexOf(min)]} with ${eur(min)}`, `Gap: ${eur(max - min)}`],
    takeaway: "Before interpreting a chart, read its title, unit and scale. Many misreadings come from skipping that step.",
  };
}

export function tableShare(seed) {
  const r = rng("math.table", seed);
  const channels = ["Search ads", "Social ads", "Email", "Organic"];
  const revenue = channels.map(() => r.step(5000, 40000, 500));
  const total = revenue.reduce((a, b) => a + b, 0);
  const top = revenue.indexOf(Math.max(...revenue));
  const share = (revenue[top] / total) * 100;
  return {
    id: `math.table@1-${seed}`,
    raw: { revenue },
    context: "Revenue by acquisition channel last month:",
    data: channels.map((c, i) => ({ label: c, value: eur(revenue[i]) })),
    question: "Which channel brought the most revenue, and what share of total revenue is that?",
    fields: [
      choice("Top channel", channels, top),
      { key: "share", label: "Its share of total revenue (%)", unit: "%", expected: round2(share), decimals: 2 },
    ],
    hints: [
      "First find the total of all channels: the share is measured against it.",
      "Share = channel revenue ÷ total revenue × 100.",
      `${eur(revenue[top])} ÷ ${eur(total)} × 100 = ${pct(share)}`,
    ],
    steps: [`Total: ${revenue.map(eur).join(" + ")} = ${eur(total)}`, `${channels[top]}: ${eur(revenue[top])} ÷ ${eur(total)} × 100 = ${pct(share)}`],
    diagnose: (key, v) => (key === "share" && Math.abs(v - revenue[top] / total) < 0.006 ? "That is the decimal share; multiply by 100." : null),
    takeaway: "Channel tables report credited revenue. Whether a channel caused that revenue is a separate question (see attribution).",
  };
}
