// Customer Economics: exercise generators. Amounts exclude VAT.
// Generators marked "simulated" read the cohort model (sim/cohort.mjs,
// COHORT_VERSION 1): teaching assumptions, not sector statistics. Answers to
// table-based exercises are computed from the rounded figures displayed,
// so a learner using the table gets exactly the expected answer.

import { rng, round2, eur, pct, plain, times } from "./kit.mjs";
import { cohortWorld, cohortCurve, paybackMonth, subscriptionWorld, subscriptionCurve } from "../sim/cohort.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals ? round2(expected) : expected, decimals });
const ratio = (key, label, expected) => ({ key, label: label + " (×)", unit: "×", expected: round2(expected), decimals: 2 });
const near = (a, b) => Math.abs(a - b) < 0.011;
const shuffled = (r, label, options, correct = 0) => {
  const o = r.shuffle(options, correct);
  return choice(label, o.options, o.expected);
};
const KINDS = ["apparel", "beauty", "homeGoods"];
const LABEL = { apparel: "clothing", beauty: "beauty", homeGoods: "home goods" };
const SIMULATED = "Simulated cohort (teaching assumptions, not sector statistics).";
const r1 = (n) => Math.round(n * 10) / 10;

// ---------- Customers, orders and revenue ----------

export function aovFrequency(seed) {
  const r = rng("cust.aov-freq", seed);
  const customers = r.step(800, 6000, 50);
  const freq = r.pick([1.2, 1.4, 1.5, 1.8, 2, 2.5]);
  const orders = Math.round(customers * freq);
  const aov = r.pick([38, 45, 52.5, 64, 75]);
  const revenue = round2(orders * aov);
  return {
    id: `cust.aov-freq@1-${seed}`,
    raw: { customers, orders, revenue },
    context: "Last year at an online shop (excluding VAT):",
    data: [
      { label: "Customers who ordered", value: plain(customers) },
      { label: "Orders", value: plain(orders) },
      { label: "Revenue", value: eur(revenue) },
    ],
    question: "Compute the average order value, the purchase frequency, and the revenue per customer.",
    fields: [money("aov", "Average order value", revenue / orders), number("freq", "Orders per customer", orders / customers), money("perCustomer", "Revenue per customer", revenue / customers)],
    hints: [
      "Three different denominators: per order, per customer. Customers place several orders.",
      "AOV = revenue ÷ orders; frequency = orders ÷ customers; revenue per customer = revenue ÷ customers.",
      `${eur(revenue)} ÷ ${plain(orders)} = ${eur(revenue / orders)}; ${plain(orders)} ÷ ${plain(customers)} = ${plain(orders / customers)}; ${eur(revenue)} ÷ ${plain(customers)} = ${eur(revenue / customers)}`,
    ],
    steps: [
      `AOV: ${eur(revenue)} ÷ ${plain(orders)} = ${eur(revenue / orders)}`,
      `Frequency: ${plain(orders)} ÷ ${plain(customers)} = ${plain(orders / customers)} orders per customer`,
      `Revenue per customer: ${eur(revenue)} ÷ ${plain(customers)} = ${eur(revenue / customers)} (= AOV × frequency)`,
    ],
    diagnose: (k, v) => (k === "perCustomer" && near(v, revenue / orders) ? "That is per order. A customer may order several times: divide by customers." : null),
    takeaway: "Revenue per customer = AOV × frequency. Two shops with the same AOV can earn very different amounts per customer.",
  };
}

export function growthDriver(seed) {
  const r = rng("cust.driver", seed);
  const driver = r.int(0, 2); // 0 customers, 1 frequency, 2 AOV
  const c0 = r.step(2000, 6000, 100),
    f0 = r.pick([1.3, 1.5, 1.6]),
    a0 = r.pick([40, 50, 60]);
  const up = r.pick([1.2, 1.25, 1.3]);
  const small = r.pick([0.98, 1, 1.02]);
  const c1 = Math.round(c0 * (driver === 0 ? up : small));
  const f1 = round2(f0 * (driver === 1 ? up : 1));
  const a1 = round2(a0 * (driver === 2 ? up : 1));
  const o0 = Math.round(c0 * f0),
    o1 = Math.round(c1 * f1);
  const rev0 = round2(o0 * a0),
    rev1 = round2(o1 * a1);
  return {
    id: `cust.driver@1-${seed}`,
    raw: { c0, o0, rev0, c1, o1, rev1, driver },
    context: "Revenue grew this year. The shop wants to know why.",
    data: [
      { label: "Customers last year", value: plain(c0) },
      { label: "Orders last year", value: plain(o0) },
      { label: "Revenue last year", value: eur(rev0) },
      { label: "Customers this year", value: plain(c1) },
      { label: "Orders this year", value: plain(o1) },
      { label: "Revenue this year", value: eur(rev1) },
    ],
    question: "Compute this year's AOV and orders per customer, then say what mainly drove the growth.",
    fields: [
      money("aov", "AOV this year", rev1 / o1),
      number("freq", "Orders per customer this year", o1 / c1),
      choice("Main driver", ["More customers", "More orders per customer", "Bigger orders (AOV)"], driver),
    ],
    hints: [
      "Revenue = customers × orders per customer × AOV. Compare each factor between the two years.",
      "AOV = revenue ÷ orders; frequency = orders ÷ customers. Do it for both years.",
      `Last year: AOV ${eur(rev0 / o0)}, frequency ${plain(o0 / c0)}, ${plain(c0)} customers. This year: AOV ${eur(rev1 / o1)}, frequency ${plain(o1 / c1)}, ${plain(c1)} customers.`,
    ],
    steps: [
      `Customers: ${plain(c0)} → ${plain(c1)} (${pct((c1 / c0 - 1) * 100, 1)})`,
      `Orders per customer: ${plain(o0 / c0)} → ${plain(o1 / c1)} (${pct(((o1 / c1) / (o0 / c0) - 1) * 100, 1)})`,
      `AOV: ${eur(rev0 / o0)} → ${eur(rev1 / o1)} (${pct(((rev1 / o1) / (rev0 / o0) - 1) * 100, 1)})`,
    ],
    takeaway: "Splitting revenue into customers × frequency × AOV tells marketing which lever worked: acquisition, retention or basket size.",
  };
}

export function contributionPerCustomer(seed) {
  const r = rng("cust.contrib-customer", seed);
  const aov = r.pick([40, 55, 62, 80]);
  const freq = r.pick([1.3, 1.6, 2, 2.4, 3]);
  const rate = r.pick([25, 30, 35, 40]);
  const value = aov * freq * (rate / 100);
  return {
    id: `cust.contrib-customer@1-${seed}`,
    raw: { aov, freq, rate },
    context: "An average customer over one year:",
    data: [
      { label: "Average order value", value: eur(aov) },
      { label: "Orders per customer per year", value: plain(freq) },
      { label: "Contribution margin rate", value: pct(rate) },
    ],
    question: "What contribution does an average customer bring in a year?",
    fields: [money("value", "Contribution per customer per year", value)],
    hints: [
      "First revenue per customer, then keep only the contribution share.",
      "Contribution per customer = AOV × orders per customer × contribution rate.",
      `${eur(aov)} × ${plain(freq)} × ${pct(rate)} = ${eur(value)}`,
    ],
    steps: [`Revenue per customer: ${eur(aov)} × ${plain(freq)} = ${eur(aov * freq)}`, `Contribution: ${eur(aov * freq)} × ${pct(rate)} = ${eur(value)}`],
    diagnose: (k, v) => (near(v, aov * freq) ? "That is revenue. Keep only the contribution share." : null),
    takeaway: "This is the money a customer leaves each year to pay for marketing and fixed costs: the building block of LTV.",
  };
}

// ---------- Repeat purchase, retention, churn ----------

export function repeatRate(seed) {
  const r = rng("cust.repeat", seed);
  const customers = r.step(500, 4000, 50);
  const repeaters = Math.round(customers * r.pick([0.15, 0.22, 0.3, 0.38, 0.45]));
  const extra = Math.round(repeaters * r.pick([1.3, 1.6, 2]));
  const orders = customers + extra;
  return {
    id: `cust.repeat@1-${seed}`,
    raw: { customers, repeaters, orders },
    context: "Customers acquired in January, followed for twelve months:",
    data: [
      { label: "Customers acquired", value: plain(customers) },
      { label: "…of whom ordered at least twice", value: plain(repeaters) },
      { label: "Total orders from these customers", value: plain(orders) },
    ],
    question: "What is the repeat purchase rate, and how many orders did a customer place on average?",
    fields: [percent("rate", "Repeat purchase rate", (repeaters / customers) * 100), number("perCustomer", "Orders per customer", orders / customers)],
    hints: [
      "The repeat rate counts customers, not orders: who came back at least once?",
      "Repeat rate = customers with 2+ orders ÷ customers × 100; orders per customer = orders ÷ customers.",
      `${plain(repeaters)} ÷ ${plain(customers)} × 100 = ${pct((repeaters / customers) * 100)}; ${plain(orders)} ÷ ${plain(customers)} = ${plain(orders / customers)}`,
    ],
    steps: [`Repeat rate: ${plain(repeaters)} ÷ ${plain(customers)} × 100 = ${pct((repeaters / customers) * 100)}`, `Orders per customer: ${plain(orders)} ÷ ${plain(customers)} = ${plain(orders / customers)}`],
    diagnose: (k, v) => (k === "rate" && near(v, ((orders - customers) / customers) * 100) ? "That counts extra orders, not customers who came back. Some customers order many times." : null),
    takeaway: "A few very loyal customers can raise orders per customer while the repeat rate stays low. Look at both.",
  };
}

export function retentionChurn(seed) {
  const r = rng("cust.retention", seed);
  const start = r.step(1000, 8000, 100);
  const retained = Math.round(start * r.pick([0.86, 0.9, 0.92, 0.95]));
  const added = r.step(100, 1200, 10);
  const end = retained + added;
  return {
    id: `cust.retention@1-${seed}`,
    raw: { start, added, end },
    context: "A subscription box service, one month:",
    data: [
      { label: "Subscribers at the start of the month", value: plain(start) },
      { label: "New subscribers during the month", value: plain(added) },
      { label: "Subscribers at the end of the month", value: plain(end) },
    ],
    question: "What are the monthly retention rate and churn rate of the subscribers present at the start?",
    fields: [percent("retention", "Retention rate", ((end - added) / start) * 100), percent("churn", "Churn rate", (1 - (end - added) / start) * 100)],
    hints: [
      "New subscribers were not there at the start: they cannot be “retained”. Remove them first.",
      "Retained = end − new; retention = retained ÷ start × 100; churn = 100 − retention.",
      `${plain(end)} − ${plain(added)} = ${plain(end - added)} retained; ÷ ${plain(start)} × 100 = ${pct(((end - added) / start) * 100)}`,
    ],
    steps: [`Retained: ${plain(end)} − ${plain(added)} = ${plain(end - added)}`, `Retention: ${plain(end - added)} ÷ ${plain(start)} × 100 = ${pct(((end - added) / start) * 100)}`, `Churn: 100% − ${pct(((end - added) / start) * 100)} = ${pct((1 - (end - added) / start) * 100)}`],
    diagnose: (k, v) => (k === "retention" && near(v, (end / start) * 100) ? "New subscribers are mixed in: growth can hide churn. Subtract them first." : null),
    takeaway: "Strong acquisition can make the subscriber count rise while many customers leave. Churn reveals it.",
  };
}

export function churnCompound(seed) {
  const r = rng("cust.churn-compound", seed);
  const start = r.step(1000, 5000, 100);
  const churn = r.pick([3, 5, 6, 8, 10]);
  const months = r.pick([6, 12]);
  const share = (1 - churn / 100) ** months;
  const active = Math.round(start * share);
  return {
    id: `cust.churn-compound@1-${seed}`,
    raw: { start, churn, months },
    context: `${plain(start)} people subscribe in January. Each month, ${churn}% of those still subscribed cancel.`,
    data: [
      { label: "Subscribers in the January cohort", value: plain(start) },
      { label: "Monthly churn", value: pct(churn) },
      { label: "Months later", value: plain(months) },
    ],
    question: `How many of them are still subscribed after ${months} months (whole number), and what share is that?`,
    fields: [number("active", "Still subscribed", active, 0), percent("share", "Share still subscribed", share * 100)],
    hints: [
      `Each month keeps ${100 - churn}% of the previous month, not of January.`,
      `Share after n months = (1 − churn)^n; subscribers = ${plain(start)} × share.`,
      `${plain(1 - churn / 100)}^${months} = ${plain(share, 4)}; × ${plain(start)} ≈ ${plain(active)}`,
    ],
    steps: [`Kept each month: ${plain(1 - churn / 100)}`, `After ${months} months: ${plain(1 - churn / 100)}^${months} = ${pct(share * 100)}`, `${plain(start)} × ${plain(share, 4)} ≈ ${plain(active)} subscribers`],
    diagnose: (k, v) =>
      k === "share" && near(v, (1 - (churn * months) / 100) * 100)
        ? "Churn compounds: it applies to fewer people each month, so you cannot multiply it by the number of months."
        : null,
    takeaway: "A small monthly churn adds up: 5% a month loses almost half of a cohort in a year.",
  };
}

// ---------- Cohorts (simulated) ----------

function cohortTable(rows, { months, cumulative = false }) {
  const shown = rows.slice(0, months).map((x) => ({ month: x.month, active: r1(x.activeShare * 100), revenue: round2(x.revenuePerCustomer) }));
  let cum = 0;
  for (const x of shown) x.cum = round2((cum += x.revenue));
  return {
    shown,
    table: {
      caption: "Per customer of the cohort",
      columns: ["Month", "Customers ordering (%)", "Revenue per customer (€)", ...(cumulative ? ["Cumulative revenue per customer (€)"] : [])],
      rows: shown.map((x) => [x.month === 0 ? "0 (first order)" : String(x.month), pct(x.active, 1), eur(x.revenue), ...(cumulative ? [eur(x.cum)] : [])]),
    },
  };
}

export function cohortRead(seed) {
  const r = rng("cust.cohort-read", seed);
  const kind = r.pick(KINDS);
  const cw = cohortWorld(kind, seed);
  const { shown, table } = cohortTable(cohortCurve(cw, 7), { months: 7 });
  const m = r.pick([2, 3, 4]);
  return {
    id: `cust.cohort-read@1-${seed}`,
    raw: { shown, m },
    simulated: true,
    context: `${SIMULATED} 1,000 people placed their first order at an online ${LABEL[kind]} shop in January. The table follows them for six more months.`,
    data: [],
    table,
    question: `What share of the cohort ordered in month ${m}, and how much revenue did an average cohort customer bring in total over months 0 to 6?`,
    fields: [percent("active", `Customers ordering in month ${m}`, shown[m].active), money("total", "Revenue per customer, months 0–6", shown[6].cum)],
    hints: [
      "Each row is one month after the first order. Revenue per customer already accounts for those who did not order.",
      "Read the percentage in the right row; add up the revenue column from month 0 to month 6.",
      `Month ${m}: ${pct(shown[m].active, 1)}; total: ${shown.map((x) => eur(x.revenue)).join(" + ")} = ${eur(shown[6].cum)}`,
    ],
    steps: [`Month ${m}: ${pct(shown[m].active, 1)} of the cohort ordered`, `Revenue per customer, months 0–6: ${shown.map((x) => eur(x.revenue)).join(" + ")} = ${eur(shown[6].cum)}`],
    diagnose: (k, v) => (k === "total" && near(v, shown[0].revenue) ? "Month 0 is only the first order: add the repeat months too." : null),
    takeaway: "A cohort table answers three questions at once: how many come back, when, and how much they spend.",
  };
}

export function cohortCompare(seed) {
  const r = rng("cust.cohort-compare", seed);
  const kind = r.pick(["apparel", "beauty"]);
  // Two acquisition sources: a discount campaign (many early returns, fast
  // fade) and search ads (fewer early returns, slow fade). Overrides make
  // the contrast deliberate.
  const promo = cohortWorld(kind, seed, { firstReturn: r.pick([0.22, 0.25, 0.28]), decay: r.pick([1.1, 1.3]) });
  const search = cohortWorld(kind, seed, { firstReturn: r.pick([0.12, 0.14, 0.16]), decay: r.pick([0.25, 0.35]) });
  const a = cohortTable(cohortCurve(promo, 7), { months: 7 }).shown;
  const b = cohortTable(cohortCurve(search, 7), { months: 7 }).shown;
  const diff = round2(b[6].active - a[6].active);
  return {
    id: `cust.cohort-compare@1-${seed}`,
    raw: { a, b },
    simulated: true,
    context: `${SIMULATED} Two January cohorts of the same ${LABEL[kind]} shop: one acquired with a discount campaign, one with search ads.`,
    data: [],
    table: {
      caption: "Customers ordering each month (% of the cohort)",
      columns: ["Month", "Discount campaign", "Search ads"],
      rows: a.slice(1).map((x, i) => [String(x.month), pct(x.active, 1), pct(b[i + 1].active, 1)]),
    },
    chart: { type: "line", title: "Customers ordering each month (%)", unit: "%", labels: a.slice(1).map((x) => "M" + x.month), series: [{ name: "Discount campaign", values: a.slice(1).map((x) => x.active) }, { name: "Search ads", values: b.slice(1).map((x) => x.active) }] },
    question: "By how many percentage points does the search cohort beat the discount cohort in month 6, and which cohort looks better for the long run?",
    fields: [
      { key: "pp", label: "Month 6 gap (percentage points, search − discount)", unit: "pp", expected: diff, decimals: 1 },
      shuffled(r, "Better for the long run", ["The search-ads cohort: its customers keep coming back", "The discount cohort: it has more returns in month 1", "No difference"]),
    ],
    hints: [
      "Month 1 flatters the discount cohort. Look at how each curve fades.",
      "Gap = search % − discount %, in the month 6 row.",
      `${pct(b[6].active, 1)} − ${pct(a[6].active, 1)} = ${plain(diff, 1)} points`,
    ],
    steps: [`Month 1: discount ${pct(a[1].active, 1)} vs search ${pct(b[1].active, 1)}`, `Month 6: discount ${pct(a[6].active, 1)} vs search ${pct(b[6].active, 1)}: gap ${plain(diff, 1)} points`, "The discount brought bargain hunters who faded quickly; search customers kept ordering."],
    takeaway: "Judge acquisition channels on their cohorts, not on the first month. A cheap first order can bring customers who never return.",
  };
}

// ---------- LTV ----------

export function ltvRevenue(seed) {
  const r = rng("cust.ltv-revenue", seed);
  const first = r.pick([45, 55, 60, 72, 85]);
  const repeatOrders = r.pick([0.4, 0.6, 0.8, 1.2, 1.5]);
  const repeatAov = round2(first * r.pick([0.8, 0.9, 1]));
  const value = first + repeatOrders * repeatAov;
  return {
    id: `cust.ltv-revenue@1-${seed}`,
    raw: { first, repeatOrders, repeatAov },
    context: "Over the first 12 months after acquisition, an average new customer of this shop:",
    data: [
      { label: "First order value", value: eur(first) },
      { label: "Expected repeat orders (months 1–11)", value: plain(repeatOrders) },
      { label: "Average repeat order value", value: eur(repeatAov) },
    ],
    question: "What is the 12-month revenue LTV of a new customer?",
    fields: [money("ltv", "12-month revenue LTV", value)],
    hints: [
      "LTV adds what one customer is expected to spend over the horizon, first order included.",
      "Revenue LTV = first order + expected repeat orders × repeat order value.",
      `${eur(first)} + ${plain(repeatOrders)} × ${eur(repeatAov)} = ${eur(value)}`,
    ],
    steps: [`Repeat revenue: ${plain(repeatOrders)} × ${eur(repeatAov)} = ${eur(repeatOrders * repeatAov)}`, `Revenue LTV (12 months): ${eur(first)} + ${eur(repeatOrders * repeatAov)} = ${eur(value)}`],
    diagnose: (k, v) => (near(v, repeatOrders * repeatAov) ? "Include the first order: it is part of what the customer brings." : null),
    takeaway: "“Lifetime” value is always over a horizon you choose. Say it: “12-month LTV”, not just “LTV”.",
  };
}

export function ltvContribution(seed) {
  const r = rng("cust.ltv-contribution", seed);
  const revenueLtv = r.pick([68, 84, 96, 110, 135]);
  const rate = r.pick([25, 30, 35, 40]);
  const cac = r.pick([20, 28, 35, 45]);
  const value = (revenueLtv * rate) / 100;
  return {
    id: `cust.ltv-contribution@1-${seed}`,
    raw: { revenueLtv, rate, cac },
    context: "A new customer's expected 12-month revenue, the shop's contribution rate, and its CAC:",
    data: [
      { label: "12-month revenue LTV", value: eur(revenueLtv) },
      { label: "Contribution margin rate", value: pct(rate) },
      { label: "CAC", value: eur(cac) },
    ],
    question: "What is the 12-month contribution LTV, and which LTV should be compared with the CAC?",
    fields: [money("ltv", "12-month contribution LTV", value), shuffled(r, "Compare with CAC", ["The contribution LTV: CAC is paid out of contribution", "The revenue LTV: it is larger", "Either: they are the same"])],
    hints: [
      "Revenue still has to pay for products, shipping and fees before it can pay for acquisition.",
      "Contribution LTV = revenue LTV × contribution rate.",
      `${eur(revenueLtv)} × ${pct(rate)} = ${eur(value)}`,
    ],
    steps: [`${eur(revenueLtv)} × ${pct(rate)} = ${eur(value)}`, `Against a CAC of ${eur(cac)}: ${value >= cac ? "covered" : "not covered"} within 12 months`],
    diagnose: (k, v) => (k === "ltv" && near(v, revenueLtv) ? "That is revenue. Apply the contribution rate." : null),
    takeaway: "Comparing a revenue LTV with a CAC is the most common way to overestimate what acquisition is worth.",
  };
}

export function ltvFromCohort(seed) {
  const r = rng("cust.ltv-cohort", seed);
  const kind = r.pick(KINDS);
  const cw = cohortWorld(kind, seed);
  const months = 12;
  const { shown, table } = cohortTable(cohortCurve(cw, months), { months, cumulative: true });
  const rate = Math.round(cw.params.contributionRate * 100);
  const value = (shown[months - 1].cum * rate) / 100;
  return {
    id: `cust.ltv-cohort@1-${seed}`,
    raw: { cum: shown[months - 1].cum, rate },
    simulated: true,
    context: `${SIMULATED} An online ${LABEL[kind]} shop's January cohort over 12 months. Its contribution margin rate is ${rate}%.`,
    data: [{ label: "Contribution margin rate", value: pct(rate) }],
    table,
    question: "What is the 12-month contribution LTV per customer of this cohort?",
    fields: [money("ltv", "12-month contribution LTV", value)],
    hints: [
      "The last cumulative figure is the 12-month revenue per customer.",
      "Contribution LTV = cumulative revenue per customer at month 11 × contribution rate.",
      `${eur(shown[months - 1].cum)} × ${pct(rate)} = ${eur(value)}`,
    ],
    steps: [`12-month revenue per customer (months 0–11): ${eur(shown[months - 1].cum)}`, `× ${pct(rate)} = ${eur(value)}`],
    diagnose: (k, v) => (near(v, shown[months - 1].cum) ? "That is revenue: apply the contribution rate." : null),
    takeaway: "A cohort-based LTV is measured, not assumed — but only for the months observed. Beyond them, it is a forecast.",
  };
}

export function ltvCacRatio(seed) {
  const r = rng("cust.ltv-cac", seed);
  const ltv = r.pick([45, 60, 75, 90, 120, 150]);
  const cac = r.pick([20, 30, 40, 50, 60]);
  const value = ltv / cac;
  return {
    id: `cust.ltv-cac@1-${seed}`,
    raw: { ltv, cac },
    context: "One acquisition channel, 12-month view:",
    data: [
      { label: "12-month contribution LTV", value: eur(ltv) },
      { label: "CAC", value: eur(cac) },
    ],
    question: "What is the LTV/CAC ratio, and what does it mean?",
    fields: [ratio("ratio", "LTV/CAC", value), shuffled(r, "Meaning", ["Each euro of acquisition comes back as this many euros of contribution over 12 months, if the estimate holds", "The channel is guaranteed to be profitable", "The customer will stay this many years"])],
    hints: [
      "The ratio compares what a customer brings (contribution, over the horizon) with what it cost to win them.",
      "LTV/CAC = contribution LTV ÷ CAC.",
      `${eur(ltv)} ÷ ${eur(cac)} = ${times(value)}`,
    ],
    steps: [`${eur(ltv)} ÷ ${eur(cac)} = ${times(value)}`, "It is an estimate over a horizon: it says nothing about when the money comes back (payback), and it still has to pay fixed costs."],
    diagnose: (k, v) => (k === "ratio" && near(v, cac / ltv) ? "LTV goes on top." : null),
    takeaway: "There is no universal “good” LTV/CAC. A ratio of 3 is a common rule of thumb, not a law: the right level depends on payback, cash, fixed costs and how reliable the LTV estimate is.",
  };
}

export function paybackFromCohort(seed) {
  const r = rng("cust.payback", seed);
  const kind = r.pick(KINDS);
  // A cohort that loses money on the first order but pays back later:
  // CAC set between the first order's contribution and the 12-month one.
  const cw0 = cohortWorld(kind, seed, { firstReturn: r.pick([0.14, 0.18, 0.22]), decay: r.pick([0.3, 0.4]) });
  const rows0 = cohortCurve(cw0, 12);
  const first = rows0[0].cumContributionPerCustomer,
    last = rows0[11].cumContributionPerCustomer;
  const cac = round2(first + (last - first) * r.pick([0.25, 0.4, 0.55, 0.7]));
  const rate = Math.round(cw0.params.contributionRate * 100);
  const cum = cohortTable(rows0, { months: 12, cumulative: true }).shown.map((x) => round2((x.cum * rate) / 100));
  const month = cum.findIndex((c) => c >= cac);
  return {
    id: `cust.payback@1-${seed}`,
    raw: { cum, cac },
    simulated: true,
    context: `${SIMULATED} Cumulative contribution per customer of an online ${LABEL[kind]} shop's cohort (contribution rate ${rate}%). The CAC of this cohort was ${eur(cac)}.`,
    data: [{ label: "CAC", value: eur(cac) }],
    table: { caption: "Cumulative contribution per customer", columns: ["Month", "Cumulative contribution (€)"], rows: cum.map((c, i) => [i === 0 ? "0 (first order)" : String(i), eur(c)]) },
    chart: { type: "line", title: "Cumulative contribution per customer vs CAC (€)", unit: "€", labels: cum.map((_, i) => "M" + i), series: [{ name: "Cumulative contribution", values: cum }], reference: { name: "CAC", value: cac } },
    question: "What is the first-order result per customer (minus sign for a loss), and in which month is the CAC paid back?",
    fields: [money("first", "First-order result per customer", cum[0] - cac), number("month", "Payback month", month, 0)],
    hints: [
      "Compare the cumulative contribution with the CAC, month by month.",
      "First-order result = month-0 contribution − CAC; payback month = first month where the cumulative contribution reaches the CAC.",
      `${eur(cum[0])} − ${eur(cac)} = ${eur(cum[0] - cac)}; reached in month ${month} (${eur(cum[month])})`,
    ],
    steps: [`First order: ${eur(cum[0])} − ${eur(cac)} = ${eur(cum[0] - cac)}`, `Month ${month - 1}: ${eur(cum[month - 1])} < ${eur(cac)}; month ${month}: ${eur(cum[month])} ≥ ${eur(cac)}`, `Payback in month ${month}`],
    diagnose: (k, v) => (k === "month" && v === month + 1 ? "The month where the cumulative figure first reaches the CAC is the payback month itself." : null),
    takeaway: "Unprofitable on the first order, profitable later: acceptable if the cash to wait is available and the cohort really behaves like this.",
  };
}

export function optimisticRetention(seed) {
  const r = rng("cust.optimistic", seed);
  const kind = r.pick(["apparel", "homeGoods"]);
  const observed = cohortWorld(kind, seed, { firstReturn: r.pick([0.04, 0.06, 0.08]), decay: 0.7 });
  const assumed = cohortWorld(kind, seed, { firstReturn: r.pick([0.25, 0.3]), decay: 0.3 });
  const rate = Math.round(observed.params.contributionRate * 100);
  const ltvA = round2((round2(cohortCurve(assumed, 12)[11].cumRevenuePerCustomer) * rate) / 100);
  const ltvO = round2((round2(cohortCurve(observed, 12)[11].cumRevenuePerCustomer) * rate) / 100);
  const cac = round2(ltvO * r.pick([1.1, 1.3, 1.6]));
  return {
    id: `cust.optimistic@1-${seed}`,
    raw: { ltvA, ltvO, cac },
    simulated: true,
    context: `${SIMULATED} A ${LABEL[kind]} shop planned a campaign assuming customers would return often. Three months later, the real cohort returns much less.`,
    data: [
      { label: "12-month contribution LTV in the plan", value: eur(ltvA) },
      { label: "12-month contribution LTV projected from the real cohort", value: eur(ltvO) },
      { label: "CAC of the campaign", value: eur(cac) },
    ],
    question: "Compute LTV/CAC with the plan and with the real cohort. Should the campaign be scaled up?",
    fields: [ratio("planned", "LTV/CAC in the plan", ltvA / cac), ratio("real", "LTV/CAC from the real cohort", ltvO / cac), shuffled(r, "Scale it up?", ["No: on real retention, each customer costs more than they bring in 12 months", "Yes: the plan shows a good ratio", "Yes: CAC is low"])],
    hints: ["Same CAC, two LTVs: an assumption and an observation.", "LTV/CAC = LTV ÷ CAC, twice.", `${eur(ltvA)} ÷ ${eur(cac)} = ${times(ltvA / cac)}; ${eur(ltvO)} ÷ ${eur(cac)} = ${times(ltvO / cac)}`],
    steps: [`Plan: ${eur(ltvA)} ÷ ${eur(cac)} = ${times(ltvA / cac)}`, `Real cohort: ${eur(ltvO)} ÷ ${eur(cac)} = ${times(ltvO / cac)}, below 1`, "The optimistic retention assumption hid an acquisition that does not pay back."],
    takeaway: "LTV built on hoped-for retention can justify almost any CAC. Replace assumptions with cohort data as soon as it exists.",
  };
}

// ---------- Subscriptions ----------

export function subscriptionLtv(seed) {
  const r = rng("cust.sub-ltv", seed);
  const price = r.pick([19, 25, 29, 35, 45]);
  const rate = r.pick([50, 60, 70]);
  const churn = r.pick([4, 5, 8, 10]);
  const monthly = (price * rate) / 100;
  return {
    id: `cust.sub-ltv@1-${seed}`,
    raw: { price, rate, churn },
    context: "A subscription service with a constant monthly churn (a simplifying assumption):",
    data: [
      { label: "Monthly price (excl. VAT)", value: eur(price) },
      { label: "Contribution margin rate", value: pct(rate) },
      { label: "Monthly churn", value: pct(churn) },
    ],
    question: "What is the expected lifetime of a subscriber in months, and the contribution LTV?",
    fields: [number("lifetime", "Expected lifetime (months)", 100 / churn), money("ltv", "Contribution LTV", monthly / (churn / 100))],
    hints: [
      `If ${churn}% leave each month, a subscriber stays on average 1 ÷ ${plain(churn / 100)} months.`,
      "Lifetime = 1 ÷ churn; LTV = monthly contribution ÷ churn (monthly contribution = price × rate).",
      `1 ÷ ${plain(churn / 100)} = ${plain(100 / churn)} months; ${eur(monthly)} ÷ ${plain(churn / 100)} = ${eur(monthly / (churn / 100))}`,
    ],
    steps: [`Monthly contribution: ${eur(price)} × ${pct(rate)} = ${eur(monthly)}`, `Lifetime: 1 ÷ ${plain(churn / 100)} = ${plain(100 / churn)} months`, `LTV: ${eur(monthly)} × ${plain(100 / churn)} = ${eur(monthly / (churn / 100))}`],
    diagnose: (k, v) => (k === "ltv" && near(v, price / (churn / 100)) ? "That is revenue: use the monthly contribution." : null),
    takeaway: "The 1 ÷ churn formula assumes churn never changes and no horizon. Real churn is often high early and lower later: treat this as a first estimate.",
  };
}

export function churnSensitivity(seed) {
  const r = rng("cust.churn-change", seed);
  const monthly = r.pick([12, 15, 18, 21]);
  const before = r.pick([6, 8, 10]);
  const after = before - r.pick([1, 2]);
  const a = monthly / (before / 100),
    b = monthly / (after / 100);
  return {
    id: `cust.churn-change@1-${seed}`,
    raw: { monthly, before, after },
    context: `A subscription brings ${eur(monthly)} of contribution per subscriber per month. A better onboarding lowers monthly churn from ${before}% to ${after}%.`,
    data: [
      { label: "Monthly contribution per subscriber", value: eur(monthly) },
      { label: "Churn before", value: pct(before) },
      { label: "Churn after", value: pct(after) },
    ],
    question: "What are the LTVs before and after, and by how many percent does LTV rise?",
    fields: [money("before", "LTV before", a), money("after", "LTV after", b), percent("change", "LTV increase", (b / a - 1) * 100)],
    hints: ["LTV = monthly contribution ÷ churn: a smaller churn divides by less.", "Compute both LTVs, then (after − before) ÷ before × 100.", `${eur(a)} → ${eur(b)}: +${pct((b / a - 1) * 100)}`],
    steps: [`Before: ${eur(monthly)} ÷ ${plain(before / 100)} = ${eur(a)}`, `After: ${eur(monthly)} ÷ ${plain(after / 100)} = ${eur(b)}`, `Increase: ${pct((b / a - 1) * 100)}, for a churn drop of only ${before - after} point${before - after > 1 ? "s" : ""}`],
    diagnose: (k, v) => (k === "change" && near(v, ((before - after) / before) * 100) ? "That is the relative fall in churn. LTV rises by more: compare the two LTVs." : null),
    takeaway: "Small churn improvements raise LTV a lot. That is why retention work often pays more than extra acquisition.",
  };
}

export function subscriptionPayback(seed) {
  const r = rng("cust.sub-payback", seed);
  const sw = subscriptionWorld(seed, { churn: r.pick([0.06, 0.08, 0.1]), contributionRate: r.pick([0.5, 0.6]), monthlyPrice: r.pick([25, 30, 40]) });
  const monthly = sw.params.monthlyPrice * sw.params.contributionRate;
  const cac = round2(monthly * r.pick(sw.params.churn >= 0.1 ? [5.5, 6.5] : [5.5, 6.5, 7.5])); // pays back within 12 months
  const cum = subscriptionCurve(sw, 12).map((x) => round2(x.cumContributionPerCustomer));
  const naive = Math.ceil(cac / monthly - 1e-9) - 1; // months 0..n paid
  const month = cum.findIndex((c) => c >= cac);
  return {
    id: `cust.sub-payback@1-${seed}`,
    raw: { cac, monthly, cum },
    simulated: true,
    context: `${SIMULATED} Each subscriber pays from month 0. Monthly contribution per active subscriber: ${eur(monthly)}; monthly churn ${pct(sw.params.churn * 100)}; CAC ${eur(cac)}.`,
    data: [
      { label: "Monthly contribution per active subscriber", value: eur(monthly) },
      { label: "CAC", value: eur(cac) },
    ],
    table: { caption: "Cumulative contribution per subscriber acquired (churn included)", columns: ["Month", "Cumulative contribution (€)"], rows: cum.map((c, i) => [String(i), eur(c)]) },
    question: "Ignoring churn, in which month would the CAC be paid back? And with churn, from the table?",
    fields: [number("naive", "Payback month ignoring churn", naive, 0), number("real", "Payback month with churn", month === -1 ? 99 : month, 0)],
    hints: [
      "Ignoring churn, every subscriber pays every month. With churn, fewer pay each month.",
      "Ignoring churn: first month m where (m + 1) × monthly contribution ≥ CAC. With churn: first row where the cumulative figure ≥ CAC.",
      `Ignoring churn: month ${naive}; with churn: month ${month}`,
    ],
    steps: [`Ignoring churn: ${eur(cac)} ÷ ${eur(monthly)} = ${plain(cac / monthly)} payments → month ${naive} (months 0 to ${naive})`, `With churn: month ${month} is the first where the cumulative contribution reaches ${eur(cac)} (${eur(cum[month])})`],
    takeaway: "Ignoring churn makes payback look sooner than it is, and the gap grows with churn and with the CAC.",
  };
}
