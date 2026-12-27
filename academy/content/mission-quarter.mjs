// Professional mission 3 — Run a quarter (Summit phase 5, lot C).
// The first dynamic simulation: the learner runs the marketing budget of a
// fictional shop for three months with sim/quarter.mjs (QUARTER_SIM v1).
// Four graded preparation steps on a fixed dossier (calculations are
// assessed here, independently of the game's outcome), then the game
// (decisions saved, results replayed), then a debrief that separates
// decision quality from luck, a self-assessment grid and reference
// strategies. The recommendation (quarter review) is never auto-graded.

const fmt = (x, d = 2) => (x < 0 ? "−" : "") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: d });
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(Math.round(x)).toLocaleString("en-GB");
const r = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

// Preparation dossier: last year's figures (fixed, invented).
export const PREP = Object.freeze({
  company: "Northwind Outdoor",
  aov: 70,
  rate: 0.4,
  month: { Search: { spend: 18000, customers: 520 }, Social: { spend: 20000, customers: 470 }, Affiliates: { spend: 6000, customers: 180 } },
  social: { lowSpend: 20000, lowCustomers: 470, highSpend: 26000, highCustomers: 560 },
  cash: { start: 170000, revenue: 240000, variableRate: 0.6, paidNowShare: 0.3, payableIn: 98000, fixed: 52000, ads: 60000 },
  luck: { observed: 1180, expected: 1090, reference: 1240 },
});
const P = PREP;
export const PREP_FIG = (() => {
  const cac = Object.fromEntries(Object.entries(P.month).map(([k, v]) => [k, v.spend / v.customers]));
  const contrib1 = P.aov * P.rate;
  const s = P.social;
  const marginal = (s.highSpend - s.lowSpend) / (s.highCustomers - s.lowCustomers);
  const c = P.cash;
  const variable = c.revenue * c.variableRate;
  const paidNow = variable * c.paidNowShare;
  const endCash = c.start + c.revenue - paidNow - c.payableIn - c.fixed - c.ads;
  const profit = c.revenue - variable - c.ads - c.fixed;
  const payableOut = variable - paidNow;
  const L = P.luck;
  return { cac, contrib1, marginal, avgHigh: s.highSpend / s.highCustomers, gap: marginal - contrib1, variable, paidNow, endCash, profit, payableOut, luck: L.observed - L.expected, luckPct: 100 * (L.observed / L.expected - 1), decisionGap: L.reference - L.observed };
})();
const F = PREP_FIG;

const num = (key, label, expected, unit = "", decimals = 2) => ({ key, label, unit, expected: r(expected, decimals), decimals });
const money = (key, label, expected) => num(key, label + " (€)", expected, "€");
const base = { data: [], hints: [], steps: [], takeaway: "" };
const monthTable = {
  caption: "One month last year (all figures invented)",
  columns: ["Channel", "Spend", "New customers"],
  rows: Object.entries(P.month).map(([k, v]) => [k, eur(v.spend), fmt(v.customers, 0)]),
};

export const STEPS = {
  "mission.quarter.unit@1": () => ({
    ...base,
    id: "mission.quarter.unit@1",
    raw: {},
    context: `${P.company} sells outdoor gear online. First orders average €${P.aov}; the contribution rate (after product, shipping and payment costs) is ${100 * P.rate}%.`,
    table: monthTable,
    question: "The average CAC of each channel, and the contribution of one first order.",
    fields: [money("Search", "Search CAC", F.cac.Search), money("Social", "Social CAC", F.cac.Social), money("Affiliates", "Affiliates CAC", F.cac.Affiliates), money("contrib1", "Contribution of a first order", F.contrib1)],
    hints: ["CAC = spend ÷ new customers; contribution = order value × contribution rate.", "Do it per channel; one first order does not depend on the channel here.", `Search ${fmt(F.cac.Search)}, Social ${fmt(F.cac.Social)}, Affiliates ${fmt(F.cac.Affiliates)}; first order ${fmt(F.contrib1)}`],
    steps: [...Object.entries(P.month).map(([k, v]) => `${k}: ${eur(v.spend)} ÷ ${fmt(v.customers, 0)} = €${fmt(F.cac[k])}`), `First order: €${P.aov} × ${100 * P.rate}% = €${fmt(F.contrib1)}`],
    takeaway: "Every channel costs more than one first order brings: the business relies on repeat purchases. Averages say nothing yet about the next euro.",
  }),
  "mission.quarter.marginal@1": () => ({
    ...base,
    id: "mission.quarter.marginal@1",
    raw: {},
    context: `Social was raised from ${eur(P.social.lowSpend)} to ${eur(P.social.highSpend)} a month; new customers went from ${fmt(P.social.lowCustomers, 0)} to ${fmt(P.social.highCustomers, 0)} (similar months, no other change).`,
    question: "The marginal CAC of the extra spend, the average CAC at the higher budget, and how much repeat contribution each extra customer must bring to pay back.",
    fields: [money("marginal", "Marginal CAC", F.marginal), money("average", "Average CAC at the higher budget", F.avgHigh), money("gap", "Repeat contribution needed per extra customer", F.gap)],
    hints: ["Marginal = extra spend ÷ extra customers.", "Needed = marginal CAC − contribution of the first order (from step 1).", `Marginal ${fmt(F.marginal)}; average ${fmt(F.avgHigh)}; needed ${fmt(F.gap)}`],
    steps: [`(${eur(P.social.highSpend)} − ${eur(P.social.lowSpend)}) ÷ (${P.social.highCustomers} − ${P.social.lowCustomers}) = €${fmt(F.marginal)}`, `Average: ${eur(P.social.highSpend)} ÷ ${P.social.highCustomers} = €${fmt(F.avgHigh)}`, `Needed: €${fmt(F.marginal)} − €${fmt(F.contrib1)} = €${fmt(F.gap)}`],
    takeaway: "The average barely moved; the extra customers cost far more. Two months are a noisy estimate: treat it as an order of magnitude.",
  }),
  "mission.quarter.cash@1": () => ({
    ...base,
    id: "mission.quarter.cash@1",
    raw: {},
    context: `A month's plan: cash at the start ${eur(P.cash.start)}; revenue ${eur(P.cash.revenue)} (collected in the month); variable costs ${100 * P.cash.variableRate}% of revenue, ${100 * P.cash.paidNowShare}% paid in the month and the rest next month; last month's suppliers to pay now ${eur(P.cash.payableIn)}; fixed costs ${eur(P.cash.fixed)}; ads ${eur(P.cash.ads)} (paid in the month).`,
    question: "Cash at the end of the month, the month's operating profit, and why they move differently.",
    fields: [
      money("cash", "Cash at the end of the month", F.endCash),
      money("profit", "Operating profit", F.profit),
      { key: "choice", type: "choice", label: "Why does cash change by a different amount from profit?", options: [`Suppliers are paid a month later: payables rose by ${eur(F.payableOut - P.cash.payableIn)}`, "Ad spend is not a cost", "Revenue is collected the following month", "Fixed costs are not paid in cash"], expected: 0 },
    ],
    hints: ["Cash: start + receipts − every payment made this month. Profit: revenue − all costs of the month, whenever paid.", `Paid now: ${100 * P.cash.paidNowShare}% of the variable costs, plus last month's suppliers.`, `Cash ${fmt(F.endCash)}; profit ${fmt(F.profit)}`],
    steps: [`Variable costs: ${eur(P.cash.revenue)} × ${100 * P.cash.variableRate}% = ${eur(F.variable)}; paid now ${eur(F.paidNow)}`, `Cash: ${eur(P.cash.start)} + ${eur(P.cash.revenue)} − ${eur(F.paidNow)} − ${eur(P.cash.payableIn)} − ${eur(P.cash.fixed)} − ${eur(P.cash.ads)} = €${fmt(F.endCash)}`, `Profit: ${eur(P.cash.revenue)} − ${eur(F.variable)} − ${eur(P.cash.ads)} − ${eur(P.cash.fixed)} = €${fmt(F.profit)}`, `Suppliers owed rose from ${eur(P.cash.payableIn)} to ${eur(F.payableOut)}: cash fell less than the loss.`],
    takeaway: "A loss with a smaller cash drop is not a good month: the suppliers will be paid next month.",
  }),
  // Version 2: the loss is written “−€16,000”.
  "mission.quarter.cash@2": () => {
    const e = STEPS["mission.quarter.cash@1"]();
    return { ...e, id: "mission.quarter.cash@2", steps: e.steps.map((s, i) => (i === 2 ? `Profit: ${eur(P.cash.revenue)} − ${eur(F.variable)} − ${eur(P.cash.ads)} − ${eur(P.cash.fixed)} = ${eur(F.profit)}` : s)) };
  },
  // Version 3 (and luck 2): the right answer was the first one in every step of
  // this mission, and the longest.
  "mission.quarter.cash@3": () => {
    const e = STEPS["mission.quarter.cash@2"]();
    const choice = { ...e.fields[2], options: ["Ad spend is not a cost of the month", "Revenue is collected the following month", `Suppliers are paid later: payables rose by ${eur(F.payableOut - P.cash.payableIn)}`, "Fixed costs are not paid in cash"], expected: 2 };
    return { ...e, id: "mission.quarter.cash@3", fields: [...e.fields.slice(0, 2), choice] };
  },
  "mission.quarter.luck@2": () => {
    const e = STEPS["mission.quarter.luck@1"]();
    const choice = { ...e.fields[3], options: ["The decision was good, since the results were good", "Part of it was luck: judge the decision without it", "The decision was bad, since the reference did better", "Nothing can be learnt from one month"], expected: 1 };
    return { ...e, id: "mission.quarter.luck@2", fields: [...e.fields.slice(0, 3), choice], steps: [...e.steps, "Judge the decision on the expected figures, and on what was known at the time"] };
  },
  "mission.quarter.luck@1": () => ({
    ...base,
    id: "mission.quarter.luck@1",
    raw: {},
    context: `After a month, the simulator's debrief shows: ${fmt(P.luck.observed, 0)} new customers observed; ${fmt(P.luck.expected, 0)} expected for the same budgets without the month's random demand swings; ${fmt(P.luck.reference, 0)} for a reference allocation with the same total and the same swings.`,
    question: "How many customers came from luck (and as a % of the expected figure), and how far the decision was from the reference?",
    fields: [
      num("luck", "Customers from luck", F.luck, "", 0),
      num("luckPct", "Luck as % of expected (%)", F.luckPct, "%"),
      num("gap", "Customers behind the reference", F.decisionGap, "", 0),
      { key: "choice", type: "choice", label: "What does this good month say about the decision?", options: ["Part of the result was luck: judge the decision on the expected figures and on the reasoning available at the time", "The decision was good, since the results were good", "The decision was bad, since the reference did better", "Nothing can be learnt from one month"], expected: 0 },
    ],
    hints: ["Luck = observed − expected for the same decisions.", "The reference faced the same swings: its gap with you is about the decision, not luck.", `Luck ${fmt(F.luck, 0)} (${fmt(F.luckPct)}%); gap ${fmt(F.decisionGap, 0)}`],
    steps: [`${fmt(P.luck.observed, 0)} − ${fmt(P.luck.expected, 0)} = ${fmt(F.luck, 0)} customers (${fmt(F.luckPct)}% of ${fmt(P.luck.expected, 0)})`, `${fmt(P.luck.reference, 0)} − ${fmt(P.luck.observed, 0)} = ${fmt(F.decisionGap, 0)} customers behind the reference`],
    takeaway: "A good outcome is not proof of a good decision. The reference used knowledge you did not have, so it is a benchmark, not a verdict.",
  }),
};

export const MISSIONS = [
  {
    id: "mission.quarter",
    kind: "mission",
    game: "mission.quarter",
    chapter: "executive",
    title: "Mission: Run a quarter",
    summary: "Take over the marketing budget of an outdoor-gear shop for three months: decide, discover, adapt — then debrief decisions apart from luck.",
    minutes: 90,
    prerequisites: ["bud.marginal", "bud.cash", "exec.allocation", "exec.risk", "exec.decision"],
    brief: [
      `You take over the marketing budget of ${P.company}, an online outdoor-gear shop (a fictional company; every figure is invented and simulated). Each month you allocate the budget across three channels — Search, Social and Affiliates — justify it, validate it, and discover the results before deciding the next month.`,
      "Objectives from the board: grow new customers by about 10% over last quarter, without letting cash fall below €100,000. They can conflict: you will have to arbitrate between growth, profit and cash.",
      "Start with four graded preparation steps on last year's figures. Then play the quarter: your decisions are saved as you validate them and cannot be changed afterwards. Results include random demand swings, so a good decision can have a bad month and the reverse.",
      "What the simulation simplifies (on purpose): three channels with diminishing returns and different customer loyalty; repeat purchases by cohort; revenue collected in the month; variable costs, 70% of them paid to suppliers the following month; fixed costs; no stock, no VAT, no financing, no competitors' reactions, no seasonality. It is a teaching model, not a forecast of any real business.",
    ],
    dossier: {
      caption: "Your mandate",
      columns: ["Rule", "Value"],
      rows: [
        ["Monthly budget cap (all channels)", "€70,000, and never more than the cash available"],
        ["Platform limits per month", "Search €40,000 · Social €50,000 · Affiliates €20,000"],
        ["Board objectives", "+10% new customers vs last quarter · cash ≥ €100,000"],
        ["Fixed costs", "€52,000 a month"],
      ],
    },
    exercises: [
      { id: "unit", level: 1, title: "Unit economics", generator: { id: "mission.quarter.unit", version: 1 }, skillOf: { Search: "acquisition.blended-cac.apply", Social: "acquisition.blended-cac.apply", Affiliates: "acquisition.blended-cac.apply", contrib1: "finance.contribution-margin.apply" } },
      { id: "marginal", level: 2, title: "The next euro", generator: { id: "mission.quarter.marginal", version: 1 }, skillOf: { marginal: "budget.marginal.apply", average: "acquisition.blended-cac.apply", gap: "budget.marginal.interpret" } },
      { id: "cash", level: 3, title: "Cash vs profit", generator: { id: "mission.quarter.cash", version: 3 }, skillOf: { cash: "budget.cash.apply", profit: "budget.operating-margin.apply", choice: "budget.cash.interpret" } },
      { id: "luck", level: 4, title: "Decision vs luck", generator: { id: "mission.quarter.luck", version: 2 }, skillOf: { luck: "executive.decision.apply", luckPct: "executive.decision.apply", gap: "executive.decision.apply", choice: "executive.decision.interpret" } },
    ],
    recommendation: {
      prompt: [
        "Your quarter in three sentences: what you aimed for, what you did, what happened.",
        "Which results came from your decisions and which from luck (use the debrief's expected figures).",
        "What you would change with what you knew at the time — not with hindsight.",
        "Your recommendation to the board for next quarter: budget, allocation, risks, and what you would test.",
      ],
      limit: 300,
      criteria: [
        "States the objective chosen and the trade-off between growth, profit and cash.",
        "Uses marginal (not average) cost to explain allocation choices.",
        "Separates the effect of decisions from luck, with figures.",
        "Distinguishes profit from cash, and mentions supplier timing.",
        "Counts the value of customers acquired beyond the quarter, as an estimate with its uncertainty.",
        "Judges past decisions with the information available at the time.",
        "Proposes a test or a measurement for next quarter (e.g. a holdout or a budget step on one channel).",
        "Names the main risks and a limit (e.g. a cash floor) for next quarter.",
        "Readable by a board member in about 300 words.",
      ],
      modelAnswer: [
        "An example of a good quarter review, for one possible game — your figures will differ, and so may your choices.",
        "Aim: the board asked for growth with a cash floor. I chose moderate growth: about €50,000 a month, shifted towards the channels whose next customers looked cheapest, rather than the full €70,000 cap, because the extra customers of the most expensive channels cost more than their first order and about three months of repeat purchases bring back.",
        "Results: new customers rose about 8%, operating profit was slightly negative and cash stayed above the floor. The debrief shows that month 2 was lucky (about 5% more customers than expected for my budgets) and month 3 unlucky; over the quarter, luck roughly cancelled out. The hindsight allocation, with the same total and the same luck, found about 3% more customers: a benchmark built with knowledge I did not have, not a verdict.",
        "With what I knew: I moved budget towards Search too slowly after month 1, although its marginal cost was already visibly lower; I should have tested a single budget step per channel to measure marginal costs instead of changing all three at once.",
        "Next quarter: keep the total near €50,000, protect the cash floor with a stop rule (cut Social first if cash is projected below €120,000), and run a planned budget step on Affiliates with a holdout region to measure incrementality. Acquired customers are estimated to bring around €60,000 of contribution over the next year — a model estimate that depends on loyalty holding; I would track the repeat rate by channel monthly.",
      ],
      alternatives: [
        "Prioritising growth (spending near the cap) is defensible if the board accepts a quarterly loss and the cash floor holds — the future contribution of acquired customers is the argument, with its uncertainty.",
        "Prioritising profit (cutting the most expensive channel) is defensible if cash is tight or loyalty is doubtful; the cost is missing the growth objective, which should be said explicitly.",
      ],
    },
    professional: "Running a budget is a sequence of decisions under uncertainty. Boards remember outcomes; good operators also keep the record of what they knew, what they decided, and why.",
  },
];
