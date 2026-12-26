// “From a question to a number”: someone asks in their own words, and the
// measure is never named before the correction. All cases read the same report,
// where most figures are not needed. Answers are recomputed independently in
// content.test.mjs from `raw`.
import { rng, round2, eur, pct, times, plain } from "./kit.mjs";

function month(id, seed) {
  const r = rng(id, seed);
  const orders = r.step(800, 2400, 100), aov = r.step(45, 90, 5);
  const goods = Math.round(aov * r.pick([0.3, 0.35, 0.4, 0.45])), parcel = r.int(5, 9);
  const fresh = orders * r.pick([0.3, 0.4, 0.5]), fromAds = Math.round(fresh * r.pick([0.5, 0.6, 0.7]));
  const cac = r.int(18, Math.min(42, Math.floor(aov * 0.6))), other = r.step(1000, 2500, 500);
  const newcomers = Math.round(fresh), marketing = cac * newcomers, ads = marketing - other;
  const back = r.step(1000, 3000, 100);
  const m = {
    visits: orders * r.pick([25, 32, 40, 50]), orders, revenue: orders * aov, lastYear: orders * aov - r.pick([1, 1, 1, -1]) * r.step(2000, 9000, 500),
    goods: orders * goods, parcels: orders * parcel, fixed: r.step(9000, 20000, 500), ads, other, newcomers, fromAds,
    claimed: Math.round((fromAds * aov * r.pick([1.2, 1.4, 1.6])) / 100) * 100, monthly: r.pick([4, 5, 6, 8]), past: back, returned: Math.round(back * r.pick([0.18, 0.22, 0.27, 0.31])),
    cash: r.step(60000, 240000, 6000), burn: r.pick([8000, 10000, 12000, 15000]),
  };
  return { r, m };
}

const ROWS = {
  visits: ["Visits", plain], orders: ["Orders", plain], revenue: ["Sales, without VAT", eur], lastYear: ["Sales, same month last year", eur],
  goods: ["Cost of the goods sold", eur], parcels: ["Shipping and card fees", eur], fixed: ["Rent, salaries and tools", eur],
  ads: ["Ads", eur], other: ["Other marketing", eur], newcomers: ["New customers, from anywhere", plain], fromAds: ["New customers brought by the ads", plain],
  claimed: ["Sales claimed by the ad platform", eur], monthly: ["What a customer leaves each month, after costs", eur],
  past: ["Customers who bought last quarter", plain], returned: ["The same customers, buying again this quarter", plain], cash: ["Cash in the bank", eur], burn: ["Cash that goes down each month", eur],
};
const table = (m, keys = Object.keys(ROWS)) => ({ caption: "One month at Harbor & Pine", columns: ["Figure", "Amount"], rows: Object.keys(ROWS).filter((k) => keys.includes(k)).map((k) => [ROWS[k][0], ROWS[k][1](m[k])]) });

const keeps = (m) => m.revenue - m.goods - m.parcels;
// key: ask (never names the measure), unit, near (other measures, for the choice),
// clue, rule, value, line (the calculation) and slips [value, what it is].
export const SITUATIONS = {
  contribution: {
    who: "Nora, finance", ask: "An order leaves the warehouse. Once the goods, the parcel and the card fee are paid, how much do we keep?", unit: "€", name: "Contribution per order", near: ["Average order value", "Gross margin rate", "Blended CAC"], needs: ["orders", "revenue", "goods", "parcels", "fixed"],
    clue: "Sales, minus the costs that come with each order. Then for one order.", rule: "(sales − goods − shipping and card fees) ÷ orders", value: (m) => keeps(m) / m.orders,
    line: (m) => [`What stays: ${eur(m.revenue)} − ${eur(m.goods)} − ${eur(m.parcels)} = ${eur(keeps(m))}`, `For one order: ${eur(keeps(m))} ÷ ${plain(m.orders)} = ${eur(keeps(m) / m.orders)}`],
    slips: (m) => [[m.revenue / m.orders, "This is what a customer pays for an order. Take away the costs that come with it."], [(m.revenue - m.goods) / m.orders, "Only the goods are paid here. The parcel and the card fee are missing."], [keeps(m), "This is for all the orders of the month. The question is about one order."]],
  },
  margin: {
    who: "Nora, finance", ask: "Take €100 of sales. The goods are paid, and only the goods. What share is left?", unit: "%", name: "Gross margin rate", near: ["Markup", "Contribution per order", "Conversion rate"], needs: ["orders", "revenue", "goods", "parcels", "fixed"],
    clue: "“Out of €100 of sales” asks for a share of the sales.", rule: "(sales − goods) ÷ sales", value: (m) => (100 * (m.revenue - m.goods)) / m.revenue,
    line: (m) => [`(${eur(m.revenue)} − ${eur(m.goods)}) ÷ ${eur(m.revenue)} = ${pct((100 * (m.revenue - m.goods)) / m.revenue)}`],
    slips: (m) => [[(100 * m.goods) / m.revenue, "This is the share of the goods. The question asks what is left."], [(100 * (m.revenue - m.goods)) / m.goods, "You divided by the cost: that is a markup. “Out of €100 of sales” divides by the sales."], [(100 * keeps(m)) / m.revenue, "Shipping and card fees are taken away too. The question says: only the goods."]],
  },
  breakEven: {
    who: "Sam, the owner", ask: "Rent, salaries and tools come back every month. Before any marketing, how many orders pay for them?", unit: "orders", name: "Break-even orders", near: ["Orders per visit", "Retention rate", "Months of cash left"], needs: ["orders", "revenue", "goods", "parcels", "fixed"],
    clue: "Each order leaves a little money. How many of these do you need to fill the fixed costs?", rule: "fixed costs ÷ what one order leaves, rounded up", value: (m) => Math.ceil(m.fixed / (keeps(m) / m.orders) - 1e-9), decimals: 0,
    line: (m) => [`One order leaves (${eur(m.revenue)} − ${eur(m.goods)} − ${eur(m.parcels)}) ÷ ${plain(m.orders)} = ${eur(keeps(m) / m.orders)}`, `${eur(m.fixed)} ÷ ${eur(keeps(m) / m.orders)} ≈ ${plain(m.fixed / (keeps(m) / m.orders))}, so ${plain(Math.ceil(m.fixed / (keeps(m) / m.orders) - 1e-9))} orders`],
    slips: (m) => [[Math.ceil(m.fixed / (m.revenue / m.orders)), "You divided by the price of an order. Most of that price pays the goods and the parcel."], [Math.ceil(m.fixed / ((m.revenue - m.goods) / m.orders)), "Shipping and card fees are missing: an order leaves less than that."], [Math.floor(m.fixed / (keeps(m) / m.orders)), "One order short: with this number, a part of the costs is not paid. Round up."]],
  },
  runway: {
    who: "Sam, the owner", ask: "If nothing changes, for how many months can we still pay everyone?", unit: "months", name: "Months of cash left", near: ["CAC payback", "Break-even orders", "Sales growth"], needs: ["cash", "burn", "revenue", "fixed", "monthly"],
    clue: "What we have, divided by what goes out each month.", rule: "cash ÷ cash that goes down each month", value: (m) => m.cash / m.burn, line: (m) => [`${eur(m.cash)} ÷ ${eur(m.burn)} = ${plain(m.cash / m.burn)} months`],
    slips: (m) => [[m.cash / m.fixed, "Rent and salaries are partly paid by the sales. Use the cash that really goes down each month."]],
  },
  blended: {
    who: "Lee, marketing", ask: "All our marketing together: what did one new customer cost us, wherever they came from?", unit: "€", name: "Blended CAC", near: ["Paid-media CAC", "Cost per order", "Contribution per order"], needs: ["ads", "other", "newcomers", "fromAds", "orders"],
    clue: "“All” appears twice: all the marketing costs, all the new customers.", rule: "(ads + other marketing) ÷ all new customers", value: (m) => (m.ads + m.other) / m.newcomers,
    line: (m) => [`All marketing: ${eur(m.ads)} + ${eur(m.other)} = ${eur(m.ads + m.other)}`, `${eur(m.ads + m.other)} ÷ ${plain(m.newcomers)} = ${eur((m.ads + m.other) / m.newcomers)}`],
    slips: (m) => [[m.ads / m.fromAds, "These are the ads alone, for the customers they brought. The question says “all our marketing” and “wherever they came from”."], [m.ads / m.newcomers, "The other marketing costs are missing."], [(m.ads + m.other) / m.orders, "You divided by all the orders. Many of them come from people who had already bought."], [(m.ads + m.other) / m.fromAds, "All the marketing, but only the customers brought by the ads. “Wherever they came from” counts everyone."]],
  },
  paid: {
    who: "Lee, marketing", ask: "Look at the ads alone. What did we pay for each new customer they brought?", unit: "€", name: "Paid-media CAC", near: ["Blended CAC", "Cost per order", "Average order value"], needs: ["ads", "other", "newcomers", "fromAds", "orders"],
    clue: "Only the ads above, only their customers below.", rule: "ads ÷ new customers that the ads brought", value: (m) => m.ads / m.fromAds, line: (m) => [`${eur(m.ads)} ÷ ${plain(m.fromAds)} = ${eur(m.ads / m.fromAds)}`],
    slips: (m) => [[m.ads / m.newcomers, "You divided by all the new customers. The ads did not bring everyone."], [(m.ads + m.other) / m.fromAds, "Other marketing is counted too. The question looks at the ads alone."], [(m.ads + m.other) / m.newcomers, "This is the cost with all the marketing and all the new customers. The question looks at the ads alone."]],
  },
  payback: {
    who: "Sam, the owner", ask: "Count all our marketing. After how many months has a new customer paid back what we spent to win them?", unit: "months", name: "CAC payback", near: ["Months of cash left", "Blended CAC", "Retention rate"], needs: ["ads", "other", "newcomers", "monthly", "cash"],
    clue: "First find what a new customer cost. Then see how long their monthly money takes to repay it.", rule: "(all marketing ÷ all new customers) ÷ what a customer leaves each month", value: (m) => (m.ads + m.other) / m.newcomers / m.monthly,
    line: (m) => [`One new customer cost (${eur(m.ads)} + ${eur(m.other)}) ÷ ${plain(m.newcomers)} = ${eur((m.ads + m.other) / m.newcomers)}`, `${eur((m.ads + m.other) / m.newcomers)} ÷ ${eur(m.monthly)} = ${plain((m.ads + m.other) / m.newcomers / m.monthly)} months`],
    slips: (m) => [[(m.ads + m.other) / m.newcomers, "This is what a new customer cost, in euros. How many months of their money repay it?"], [m.ads / m.newcomers / m.monthly, "The other marketing costs are missing: “count all our marketing”."]],
  },
  conversion: {
    who: "Ada, the website", ask: "A hundred visits to the shop. How many of them end with an order?", unit: "%", name: "Conversion rate", near: ["Retention rate", "Gross margin rate", "Sales growth"], needs: ["visits", "orders", "newcomers", "past", "returned"],
    clue: "“Out of a hundred visits” puts the visits below the line.", rule: "orders ÷ visits", value: (m) => (100 * m.orders) / m.visits, line: (m) => [`${plain(m.orders)} ÷ ${plain(m.visits)} = ${pct((100 * m.orders) / m.visits)}`],
    slips: (m) => [[(100 * m.newcomers) / m.visits, "Only the new customers are counted. An order from a regular customer is an order too."], [m.visits / m.orders, "Upside down: this is the number of visits for one order."]],
  },
  roas: {
    who: "Lee, marketing", ask: "By its own count, how many euros of sales does the ad platform bring for one euro of ads?", unit: "×", name: "ROAS", near: ["MER", "Paid-media CAC", "Conversion rate"], needs: ["ads", "other", "claimed", "revenue", "fromAds"],
    clue: "“By its own count” is the figure that the platform claims.", rule: "sales claimed by the platform ÷ ads", value: (m) => m.claimed / m.ads, line: (m) => [`${eur(m.claimed)} ÷ ${eur(m.ads)} = ${times(m.claimed / m.ads)}`],
    slips: (m) => [[m.revenue / m.ads, "You used all the sales of the shop. The platform claims only a part of them."], [m.claimed / (m.ads + m.other), "Other marketing is counted too. The question is about one euro of ads."]],
  },
  mer: {
    who: "Nora, finance", ask: "Forget who claims what. For one euro of marketing, how many euros does the whole shop sell?", unit: "×", name: "MER", near: ["ROAS", "Gross margin rate", "Blended CAC"], needs: ["ads", "other", "claimed", "revenue", "fromAds"],
    clue: "The whole shop above, all the marketing below.", rule: "all sales ÷ all marketing", value: (m) => m.revenue / (m.ads + m.other), line: (m) => [`${eur(m.revenue)} ÷ (${eur(m.ads)} + ${eur(m.other)}) = ${times(m.revenue / (m.ads + m.other))}`],
    slips: (m) => [[m.claimed / m.ads, "This uses what the platform claims. The question asks for the whole shop."], [m.revenue / m.ads, "Only the ads are below the line. Add the other marketing."], [(m.ads + m.other) / m.revenue, "Upside down: this is the marketing for one euro of sales."]],
  },
  growth: {
    who: "Sam, the owner", ask: "Compared with the same month last year, how fast do our sales go up or down?", unit: "%", name: "Sales growth", near: ["Conversion rate", "Gross margin rate", "MER"], needs: ["revenue", "lastYear", "orders", "claimed", "goods"],
    clue: "The starting point is last year, so last year is below the line.", rule: "(sales now − sales last year) ÷ sales last year", value: (m) => 100 * (m.revenue / m.lastYear - 1), line: (m) => [`(${eur(m.revenue)} − ${eur(m.lastYear)}) ÷ ${eur(m.lastYear)} = ${pct(100 * (m.revenue / m.lastYear - 1))}`],
    slips: (m) => [[100 * (1 - m.lastYear / m.revenue), "You divided by the sales of this year. A change is measured from where you started: last year."], [(100 * m.revenue) / m.lastYear, "This is this year as a share of last year. Take away 100 to get the change."]],
  },
  repeat: {
    who: "Ada, the website", ask: "Think of everyone who bought last quarter. What share came back this quarter?", unit: "%", name: "Retention rate", near: ["Conversion rate", "Sales growth", "Gross margin rate"], needs: ["past", "returned", "newcomers", "orders", "visits"],
    clue: "“Everyone who bought last quarter” is the group below the line.", rule: "those who bought again ÷ customers of last quarter", value: (m) => (100 * m.returned) / m.past, line: (m) => [`${plain(m.returned)} ÷ ${plain(m.past)} = ${pct((100 * m.returned) / m.past)}`],
    slips: (m) => [[100 - (100 * m.returned) / m.past, "This is the share that did not come back."], [(100 * m.returned) / m.orders, "You divided by the orders of this month. The question starts from the customers of last quarter."]],
  },
};
const box = (key, m, name, number = "") => {
  const s = SITUATIONS[name], sign = { "€": " (€)", "%": " (%)", "×": " (€ for €1)", months: " (months)", orders: " (whole number)" }[s.unit];
  return { key, label: `${number}${s.who}: “${s.ask}”${sign}`, unit: ["€", "%", "×"].includes(s.unit) ? s.unit : "", expected: s.decimals === 0 ? s.value(m) : round2(s.value(m)), decimals: s.decimals ?? 2 };
};
// The mistake typed, unless it is also the right answer of this case.
const slipOf = (m, name, value) => {
  const s = SITUATIONS[name], round = (v) => (s.decimals === 0 ? Math.round(v) : round2(v));
  if (Math.abs(value - round(s.value(m))) < 0.011) return null;
  return s.slips(m).find(([wrong]) => Math.abs(round(wrong) - value) < 0.006)?.[1] ?? null;
};
const answered = (m, name) => { const s = SITUATIONS[name], v = s.value(m); return s.unit === "€" ? eur(v) : s.unit === "%" ? pct(v) : s.unit === "×" ? times(v) : `${plain(v)} ${s.unit}`; };

// Level 1: name the measure, then compute it, with five figures only.
export function whichMeasure(seed) {
  const { r, m } = month("exec.which", seed);
  const name = r.pick(Object.keys(SITUATIONS)), s = SITUATIONS[name];
  const o = r.shuffle([s.name, ...s.near], 0);
  return {
    id: `exec.which@1-${seed}`, raw: { ask: name, ...m },
    context: `${s.who.split(",")[0]} stops you in the corridor with a question. They do not use the name of a measure: people rarely do.`,
    data: [], table: table(m, s.needs),
    question: "Which measure answers the question? Then give the figure. You do not need every line of the report.",
    fields: [{ key: "choice", type: "choice", label: `${s.who}: “${s.ask}”`, options: o.options, expected: o.expected }, { ...box("value", m, name), label: `Your figure${{ "€": " (€)", "%": " (%)", "×": " (€ for €1)", months: " (months)", orders: " (whole number)" }[s.unit]}` }],
    hints: [s.clue, `${s.name} = ${s.rule}`, s.line(m).at(-1)],
    steps: [`The question describes: ${s.name}. ${s.clue}`, `${s.name} = ${s.rule}`, ...s.line(m)],
    diagnose: (key, value) => (key === "value" ? slipOf(m, name, value) : null),
    takeaway: "Say the question again as “what, divided by what?”. The name of the measure comes after, and sometimes you never need it.",
  };
}

// Level 2: the whole report, one question, no list of measures.
export function askedOnce(seed) {
  const { r, m } = month("exec.asked", seed);
  const name = r.pick(Object.keys(SITUATIONS)), s = SITUATIONS[name];
  return {
    id: `exec.asked@1-${seed}`, raw: { ask: name, ...m },
    context: "You have the monthly report open. Someone asks one question, and waits for one figure.",
    data: [], table: table(m), question: "Find the lines that you need, and answer.",
    fields: [box("value", m, name)],
    hints: [s.clue, `The figure is: ${s.rule}`, s.line(m).at(-1)],
    steps: [`This is the ${/^(ROAS|MER|CAC)/.test(s.name) ? s.name : s.name[0].toLowerCase() + s.name.slice(1)}: ${s.rule}.`, ...s.line(m), `Answer: ${answered(m, name)}`],
    diagnose: (key, value) => slipOf(m, name, value),
    takeaway: "Give the figure with its unit and what it counts: “€27 per new customer, all marketing included”. Two people can then not understand two different things.",
  };
}

// Level 3: three questions from three parts of the business.
const PARTS = [["contribution", "margin", "breakEven", "runway"], ["blended", "paid", "payback", "roas", "mer"], ["conversion", "growth", "repeat"]];
export function threeQuestions(seed) {
  const { r, m } = month("exec.three", seed);
  const names = PARTS.map((part) => r.pick(part)), keys = ["a", "b", "c"];
  return {
    id: `exec.three@1-${seed}`, raw: { asks: names, ...m },
    context: "Monday meeting. Three people ask you a question about the same month, one after the other.",
    data: [], table: table(m), question: "Answer the three questions with the report.",
    fields: keys.map((key, i) => box(key, m, names[i], `${i + 1}. `)),
    hints: [names.map((n, i) => `${i + 1}. ${SITUATIONS[n].clue}`).join(" "), names.map((n, i) => `${i + 1}. ${SITUATIONS[n].rule}`).join("; "), names.map((n, i) => `${i + 1}. ${answered(m, n)}`).join("; ")],
    steps: names.flatMap((n, i) => [`${i + 1}. ${SITUATIONS[n].name}: ${SITUATIONS[n].rule}`, ...SITUATIONS[n].line(m)]),
    diagnose: (key, value) => slipOf(m, names[keys.indexOf(key)], value),
    takeaway: "One report answers many questions, and each uses a few lines of it. Knowing which lines to leave out is a part of the work.",
  };
}
