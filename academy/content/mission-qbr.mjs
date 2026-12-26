// Professional mission 1 — Quarterly Marketing Budget Review (Summit
// phase 3, slice 2). A fictional company, one fixed dataset, four graded
// analysis steps (ordinary items: same attempts, help and evidence), then
// an open recommendation that is NOT graded automatically: the learner
// assesses it against a grid and compares it with a model answer, knowing
// that other recommendations can be defensible under other assumptions.

const C = Object.freeze({
  company: "Fernhill Outdoor",
  contributionRate: 42, // % of revenue after COGS, shipping and payment fees
  fixed: 38000, // per month
  revenue: 190000, // Q1 average month
  aov: 70, // first-order value
  retentionSpend: 4000,
  channels: [
    { name: "Search", spend: 18000, customers: 600, ltv: 46 },
    { name: "Social", spend: 22000, customers: 500, ltv: 38 },
    { name: "Affiliates", spend: 6000, customers: 150, ltv: 52 },
  ],
  // Budget-split tests run in March (observed, small samples).
  tests: { searchUp: { spend: 24000, customers: 720 }, socialDown: { spend: 14000, customers: 340 } },
  target: { growth: 10, budgetCap: 50000 },
});
export const QBR = C;

const marketing = C.channels.reduce((s, c) => s + c.spend, 0) + C.retentionSpend; // 50,000
const contribution = (C.revenue * C.contributionRate) / 100;
const op = contribution - marketing - C.fixed;
const cac = (c) => c.spend / c.customers;
const ratio = (c) => c.ltv / cac(c);

// Plans for Q2 (per month). Only first-order revenue changes this month;
// the 12-month value counts each new customer's contribution LTV.
const [search, social, aff] = C.channels;
const plan = (s, so) => {
  const customers = s.customers + so.customers + aff.customers;
  const lostRevenue = (search.customers + social.customers - s.customers - so.customers) * C.aov;
  const mkt = s.spend + so.spend + aff.spend + C.retentionSpend;
  const opPlan = ((C.revenue - lostRevenue) * C.contributionRate) / 100 - mkt - C.fixed;
  const value = s.customers * search.ltv + so.customers * social.ltv + aff.customers * aff.ltv - (s.spend + so.spend + aff.spend);
  return { customers, op: opPlan, value, marketing: mkt };
};
export const PLANS = {
  A: plan(search, social),
  B: plan(search, C.tests.socialDown),
  C: plan(C.tests.searchUp, C.tests.socialDown),
};

const eur = (n) => (n < 0 ? "−€" : "€") + Math.abs(Math.round(n * 100) / 100).toLocaleString("en-GB", { maximumFractionDigits: 2 });
const r2 = (n) => Math.round(n * 100) / 100;
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: r2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals ? r2(expected) : expected, decimals });
const ratioField = (key, label, expected) => ({ key, label: label + " (×)", unit: "×", expected: r2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: r2(expected), decimals: 2 });
const channelTable = {
  caption: "Q1, average month (history). LTV: 12-month contribution per new customer, from Q1 cohorts (an estimate on two quarters of data).",
  columns: ["Channel", "Spend", "New customers", "12-month contribution LTV"],
  rows: C.channels.map((c) => [c.name, eur(c.spend), String(c.customers), eur(c.ltv)]),
};
const base = { context: "", data: [], hints: [], steps: [], takeaway: "" };

// Each step is a generator (seed ignored: one professional case).
export const STEPS = {
  "mission.qbr.pnl@1": () => ({
    ...base,
    id: "mission.qbr.pnl@1",
    raw: {},
    context: `${C.company}, Q1 average month (history): revenue ${eur(C.revenue)}, contribution rate ${C.contributionRate}% (after COGS, shipping and fees), marketing ${eur(marketing)} (acquisition plus ${eur(C.retentionSpend)} of email and loyalty), fixed costs ${eur(C.fixed)}.`,
    question: "Where are we? Compute the monthly contribution, operating profit and operating margin (minus sign for a loss).",
    fields: [money("contribution", "Contribution", contribution), money("op", "Operating profit", op), percent("margin", "Operating margin", (op / C.revenue) * 100)],
    hints: ["Income statement order: contribution, then marketing and fixed costs.", "Contribution = revenue × rate; operating profit = contribution − marketing − fixed; margin = operating profit ÷ revenue.", `${eur(C.revenue)} × ${C.contributionRate}% = ${eur(contribution)}; − ${eur(marketing)} − ${eur(C.fixed)} = ${eur(op)}; ÷ ${eur(C.revenue)} = ${r2((op / C.revenue) * 100)}%`],
    steps: [`Contribution: ${eur(C.revenue)} × ${C.contributionRate}% = ${eur(contribution)}`, `Operating profit: ${eur(contribution)} − ${eur(marketing)} − ${eur(C.fixed)} = ${eur(op)}`, `Operating margin: ${r2((op / C.revenue) * 100)}%. The business loses money each month at the current spend.`],
    takeaway: "Start every budget review from the income statement: it frames what the marketing budget must achieve.",
  }),
  "mission.qbr.channels@1": () => ({
    ...base,
    id: "mission.qbr.channels@1",
    raw: {},
    context: "Channel economics, Q1 average month (history).",
    table: channelTable,
    question: "Compute each channel's CAC-based LTV/CAC (12 months). Which channel brings back less contribution than it costs?",
    fields: [
      ratioField("search", "Search LTV/CAC", ratio(search)),
      ratioField("social", "Social LTV/CAC", ratio(social)),
      ratioField("aff", "Affiliates LTV/CAC", ratio(aff)),
      { key: "choice", type: "choice", label: "Below 1 over 12 months", options: ["Search", "Social", "Affiliates", "None"], expected: 1 },
    ],
    hints: ["CAC first (spend ÷ customers), then LTV ÷ CAC.", "LTV/CAC = 12-month contribution LTV ÷ (spend ÷ new customers).", C.channels.map((c) => `${c.name}: ${eur(c.ltv)} ÷ ${eur(cac(c))} = ${r2(ratio(c))}×`).join("; ")],
    steps: [...C.channels.map((c) => `${c.name}: CAC ${eur(c.spend)} ÷ ${c.customers} = ${eur(cac(c))}; LTV/CAC ${eur(c.ltv)} ÷ ${eur(cac(c))} = ${r2(ratio(c))}×`), "Social is below 1×: on average, its customers do not pay back their acquisition within 12 months."],
    takeaway: "Averages per channel are the starting point, not the decision: the next step looks at the margin.",
  }),
  "mission.qbr.margin@1": () => ({
    ...base,
    id: "mission.qbr.margin@1",
    raw: {},
    context: "In March, two budget-split tests (observed, small samples): Search was raised to €24,000 for part of the traffic, scaled to a month: 720 new customers. Social was cut to €14,000: 340 new customers.",
    table: { caption: "Tests, scaled to a month", columns: ["Channel", "Q1 spend", "Q1 customers", "Test spend", "Test customers"], rows: [["Search", eur(search.spend), "600", eur(C.tests.searchUp.spend), "720"], ["Social", eur(social.spend), "500", eur(C.tests.socialDown.spend), "340"]] },
    question: "What is the marginal CAC of Search's extra €6,000, and of the €8,000 Social would stop spending? Is either block worth its cost against the channel's LTV?",
    fields: [
      money("searchM", "Search marginal CAC (extra €6,000)", (C.tests.searchUp.spend - search.spend) / (C.tests.searchUp.customers - search.customers)),
      money("socialM", "Social marginal CAC (last €8,000)", (social.spend - C.tests.socialDown.spend) / (social.customers - C.tests.socialDown.customers)),
      { key: "choice", type: "choice", label: "Worth its cost?", options: ["Neither: both marginal CACs are above the channel's LTV", "Both", "Only Search's extra block", "Only Social's last block"], expected: 0 },
    ],
    hints: ["Marginal CAC = extra spend ÷ extra customers.", "Search: (24,000 − 18,000) ÷ (720 − 600); Social: (22,000 − 14,000) ÷ (500 − 340).", `Search €50 vs LTV €46; Social €50 vs LTV €38`],
    steps: ["Search: €6,000 ÷ 120 = €50, above its €46 LTV: the extra block would not pay back in 12 months.", "Social: €8,000 ÷ 160 = €50, far above its €38 LTV: its last €8,000 destroys value.", "Average CACs (€30, €44) hide both."],
    takeaway: "The tests are small: treat these marginal CACs as estimates with a wide margin of error.",
  }),
  // Version 2: the right answer is neither the first nor the longest.
  "mission.qbr.margin@2": () => {
    const e = STEPS["mission.qbr.margin@1"]();
    const choice = { ...e.fields[2], options: ["Both: each one brings new customers", "Only Search's extra block: it is the best channel", "Neither: both cost more than the channel's LTV", "Only Social's last block: it is already paid for"], expected: 2 };
    return { ...e, id: "mission.qbr.margin@2", fields: [...e.fields.slice(0, 2), choice] };
  },
  "mission.qbr.plans@1": () => ({
    ...base,
    id: "mission.qbr.plans@1",
    raw: {},
    context: `Three plans for Q2 (per month). A: keep Q1 budgets. B: cut Social to €14,000. C: cut Social to €14,000 and raise Search to €24,000. Assumptions: test results hold; each lost or gained new customer changes this month's revenue by one first order (${eur(C.aov)}); returning revenue is unchanged this month. Management wants +${C.target.growth}% new customers (from 1,250) and the budget capped at ${eur(C.target.budgetCap)}.`,
    table: { caption: "Plans (per month)", columns: ["Plan", "Search", "Social", "Affiliates", "Email & loyalty"], rows: [["A", eur(18000), eur(22000), eur(6000), eur(4000)], ["B", eur(18000), eur(14000), eur(6000), eur(4000)], ["C", eur(24000), eur(14000), eur(6000), eur(4000)]] },
    question: "For plans B and C: new customers per month, operating profit this month, and 12-month value of the new customers after acquisition spend (Σ customers × LTV − acquisition spend).",
    fields: [
      number("bCustomers", "B: new customers", PLANS.B.customers, 0),
      money("bOp", "B: operating profit", PLANS.B.op),
      money("bValue", "B: 12-month value after acquisition", PLANS.B.value),
      number("cCustomers", "C: new customers", PLANS.C.customers, 0),
      money("cOp", "C: operating profit", PLANS.C.op),
      money("cValue", "C: 12-month value after acquisition", PLANS.C.value),
    ],
    hints: [
      "Change only what each plan changes: customers from the tests, revenue by first orders, marketing by the budget.",
      "Operating profit = (revenue − lost customers × €70) × 42% − marketing − fixed; value = Σ customers × channel LTV − acquisition spend.",
      `A: ${PLANS.A.customers} customers, ${eur(PLANS.A.op)}, value ${eur(PLANS.A.value)}. B: ${PLANS.B.customers}, ${eur(PLANS.B.op)}, ${eur(PLANS.B.value)}. C: ${PLANS.C.customers}, ${eur(PLANS.C.op)}, ${eur(PLANS.C.value)}.`,
    ],
    steps: [
      `A (reference): ${PLANS.A.customers} customers, operating profit ${eur(PLANS.A.op)}, 12-month value ${eur(PLANS.A.value)}`,
      `B: 600 + 340 + 150 = ${PLANS.B.customers}; revenue −160 × €70 = −€11,200; operating profit ${eur(PLANS.B.op)}; value ${eur(PLANS.B.value)}`,
      `C: 720 + 340 + 150 = ${PLANS.C.customers}; revenue −40 × €70 = −€2,800; operating profit ${eur(PLANS.C.op)}; value ${eur(PLANS.C.value)}`,
      `None reaches +${C.target.growth}% customers (1,375) and none is profitable this month: the target and the budget cap conflict with current channel economics.`,
    ],
    takeaway: "When no plan meets every objective, the analyst's job is to show the trade-off clearly, not to hide it.",
  }),
};

// Version 2: the margin is shown with its division.
STEPS["mission.qbr.pnl@2"] = () => {
  const e = STEPS["mission.qbr.pnl@1"]();
  return { ...e, id: "mission.qbr.pnl@2", steps: [e.steps[0], e.steps[1], `Operating margin: ${eur(op)} ÷ ${eur(C.revenue)} = −${Math.abs(r2((op / C.revenue) * 100))}%. The business loses money each month at the current spend.`] };
};
// Version 2: the figures of step 1 that the plans need are on the page, and the
// correction shows every calculation. Expected values are the same.
STEPS["mission.qbr.plans@2"] = () => {
  const e = STEPS["mission.qbr.plans@1"]();
  const show = (name, p, customers, lost) => {
    const spend = p.customers === PLANS.B.customers ? 38000 : 44000, revenue = C.revenue - lost * C.aov;
    return [
      `${name}, customers: ${customers} = ${p.customers}, which is ${lost} fewer than in Q1`,
      `${name}, revenue: ${eur(C.revenue)} − ${lost} × ${eur(C.aov)} = ${eur(revenue)}; contribution: × ${C.contributionRate}% = ${eur((revenue * C.contributionRate) / 100)}`,
      `${name}, operating profit: ${eur((revenue * C.contributionRate) / 100)} − ${eur(spend + C.retentionSpend)} of marketing − ${eur(C.fixed)} = ${eur(p.op)}`,
      `${name}, 12-month value: ${customers.split(" + ").map((n, i) => `${n} × ${eur(C.channels[i].ltv)}`).join(" + ")} − ${eur(spend)} = ${eur(p.value)}`,
    ];
  };
  return {
    ...e,
    id: "mission.qbr.plans@2",
    context: `${e.context} From the steps before: revenue ${eur(C.revenue)}, contribution rate ${C.contributionRate}%, fixed costs ${eur(C.fixed)}; 12-month LTV ${C.channels.map((c) => `${c.name} ${eur(c.ltv)}`).join(", ")}.`,
    steps: [e.steps[0], ...show("B", PLANS.B, "600 + 340 + 150", 160), ...show("C", PLANS.C, "720 + 340 + 150", 40), e.steps.at(-1)],
  };
};

export const MISSIONS = [
  {
    id: "mission.qbr",
    kind: "mission",
    chapter: "budgeting",
    title: "Mission: Quarterly Marketing Budget Review",
    summary: "A fictional outdoor-gear shop asks for its Q2 marketing budget. Analyse, compare plans, recommend.",
    minutes: 60,
    prerequisites: ["bud.marginal", "bud.scenarios", "cust.ltv-cac"],
    brief: [
      `You are the marketing analyst of ${C.company}, an online shop selling outdoor gear (a fictional company; all figures are invented for training).`,
      `Management asks for a Q2 marketing budget recommendation. Their objectives: ${C.target.growth}% more new customers per month than in Q1, and a marketing budget no higher than ${eur(C.target.budgetCap)} a month. The business currently loses money each month.`,
      "Work through the four analysis steps (they are graded like any exercise), then write your recommendation. The recommendation is not graded automatically: there is more than one defensible answer, depending on the weight you give to growth, profit, cash and the reliability of the data. Assess it with the grid, then compare with a model answer.",
    ],
    exercises: [
      { id: "pnl", level: 1, title: "Where are we?", generator: { id: "mission.qbr.pnl", version: 2 }, skillOf: { contribution: "budget.pnl.apply", op: "budget.pnl.apply", margin: "budget.operating-margin.apply" } },
      { id: "channels", level: 2, title: "Channel economics", generator: { id: "mission.qbr.channels", version: 1 }, skillOf: { search: "customer.ltv-cac.apply", social: "customer.ltv-cac.apply", aff: "customer.ltv-cac.apply", choice: "customer.ltv-cac.interpret" } },
      { id: "margin", level: 3, title: "At the margin", generator: { id: "mission.qbr.margin", version: 2 }, skillOf: { searchM: "budget.marginal.apply", socialM: "budget.marginal.apply", choice: "budget.marginal.interpret" } },
      { id: "plans", level: 4, title: "Three plans", generator: { id: "mission.qbr.plans", version: 2 }, skillOf: { bCustomers: "budget.scenario.apply", bOp: "budget.scenario.apply", bValue: "budget.scenario.apply", cCustomers: "budget.scenario.apply", cOp: "budget.scenario.apply", cValue: "budget.scenario.apply" } },
    ],
    recommendation: {
      prompt: [
        "Your decision: which plan (or variant), and the budget per channel.",
        "Why: the two or three figures that justify it.",
        "The trade-off with management's objectives, stated plainly.",
        "Risks and assumptions, and how you will check them in Q2.",
      ],
      limit: 250,
      criteria: [
        "States a clear decision with a budget per channel.",
        "Uses contribution and LTV, not revenue or attributed ROAS, to judge channels.",
        "Uses marginal CAC (the tests), not only averages.",
        "Compares at least two plans with figures.",
        "States the conflict between the growth target, the budget cap and profitability.",
        "Names the main assumptions and their uncertainty (LTV on two quarters, small tests, possible halo of Social).",
        "Addresses cash and payback, not only 12-month value.",
        "Proposes how to measure in Q2 (holdout, budget test, cohort follow-up).",
        "Fits in about 250 words, readable by a manager.",
      ],
      modelAnswer: [
        "Recommendation: plan B — Social €14,000, Search €18,000, Affiliates €6,000, email & loyalty €4,000: €42,000 a month, €8,000 under the cap.",
        "Why: Social's last €8,000 bought customers at a marginal CAC of about €50 against a 12-month LTV of €38: it lost value. Cutting it improves operating profit from −€8,200 to about −€4,900 a month and raises the 12-month value of new customers from €8,400 to €10,320. Search's extra €6,000 (plan C) also tested at about €50 against a €46 LTV: not worth it yet.",
        "Trade-off: plan B gives about 1,090 new customers a month, 13% fewer than Q1, against a +10% target. With current channel economics, no plan reaches the target without losing more money; reaching it would require better conversion, a higher AOV or a new channel — not more of the same spend. Management must choose between the growth target and the loss.",
        "Profitability: even plan B leaves an operating loss, because fixed costs (€38,000) exceed what contribution can cover at this revenue. Marketing cuts alone will not fix that.",
        "Risks and checks: LTVs come from two quarters of cohorts and the tests were small; Social may also drive searches (halo). Run a geographic holdout on Social in April, follow the Q2 cohorts monthly, and test a €2,000 increase on Affiliates (best LTV/CAC, 1.3×) before scaling it.",
      ],
      alternatives: [
        "Plan C is defensible if management weighs growth more than this quarter's loss and the business has cash to wait: it keeps 1,210 customers a month and loses about €800 less than A.",
        "Keeping Social near Q1 levels can be defensible if a holdout already showed a strong halo on Search: the recommendation should then cite that evidence.",
        "Plan A (no change) is hard to defend: it keeps spending €8,000 where each customer costs more than they bring.",
      ],
    },
    professional: "Real budget reviews rarely have a plan that satisfies every objective. Showing the trade-off with figures is what makes the recommendation useful.",
  },
];
