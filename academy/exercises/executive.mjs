// Executive Decision-Making: exercise generators (Summit phase 5).
// Numbers support the judgement; the open recommendation is never graded.
// Every answer is recomputed independently in content.test.mjs.

import { rng, round2, eur, pct, plain } from "./kit.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals === 2 ? round2(expected) : decimals ? Math.round(expected * 10 ** decimals) / 10 ** decimals : expected, decimals });
const shuffled = (r, label, options, correct = 0) => {
  const o = r.shuffle(options, correct);
  return choice(label, o.options, o.expected);
};

// ---------- Dashboards ----------

const OBJECTIVES = [
  { goal: "grow profitably: more customers, but each must pay back within 6 months", kpi: "New customers and CAC payback (months), together", others: ["Website sessions", "Total revenue alone", "Social media followers"] },
  { goal: "survive the next six months on the cash available", kpi: "Months of cash runway and monthly cash burn", others: ["Brand awareness", "Number of new products", "Average order value alone"] },
  { goal: "raise the value of existing customers", kpi: "Repeat purchase rate and 12-month contribution per customer", others: ["New customer count", "Impressions", "Cost per click"] },
];
export function kpi(seed) {
  const r = rng("exec.kpi", seed);
  const o = r.pick(OBJECTIVES);
  const cash = r.step(200000, 800000, 10000),
    burn = r.step(30000, 120000, 5000);
  const newCust = r.step(800, 3000, 50),
    cac = r.step(30, 80, 5),
    monthlyContrib = r.step(6, 20, 1);
  return {
    id: `exec.kpi@1-${seed}`,
    raw: { cash, burn, cac, monthlyContrib },
    context: `The board's objective this quarter: ${o.goal}. Current figures: cash ${eur(cash)}, monthly cash burn ${eur(burn)}, ${plain(newCust)} new customers a month at a CAC of ${eur(cac)}, each bringing about ${eur(monthlyContrib)} of contribution a month.`,
    data: [
      { label: "Cash", value: eur(cash) },
      { label: "Monthly cash burn", value: eur(burn) },
      { label: "CAC", value: eur(cac) },
      { label: "Monthly contribution per new customer", value: eur(monthlyContrib) },
    ],
    question: "Compute the cash runway (months) and the CAC payback (months, ignoring churn). Which headline indicator fits the board's objective?",
    fields: [number("runway", "Cash runway (months)", cash / burn), number("payback", "CAC payback (months)", cac / monthlyContrib), shuffled(r, "Headline indicator", [o.kpi, ...o.others])],
    hints: ["Runway = how long the cash lasts at the current burn; payback = months of contribution to repay the CAC.", "Runway = cash ÷ monthly burn; payback = CAC ÷ monthly contribution per customer.", `${plain(cash / burn)} months; ${plain(cac / monthlyContrib)} months`],
    steps: [`Runway: ${eur(cash)} ÷ ${eur(burn)} = ${plain(cash / burn)} months`, `Payback: ${eur(cac)} ÷ ${eur(monthlyContrib)} = ${plain(cac / monthlyContrib)} months (longer with churn)`, `Indicator: ${o.kpi}.`],
    takeaway: "An executive dashboard starts from the objective: three to five indicators that would change a decision, each with a target and an owner — not every metric available.",
  };
}

export function missingInfo(seed) {
  const r = rng("exec.missing", seed);
  const rev0 = r.step(400000, 900000, 10000);
  const growth = r.pick([12, 18, 25, 35]);
  const rev1 = Math.round(rev0 * (1 + growth / 100));
  const ads0 = Math.round(rev0 * r.pick([0.1, 0.12])),
    ads1 = Math.round(ads0 * r.pick([1.5, 1.8, 2.2]));
  return {
    id: `exec.missing@1-${seed}`,
    raw: { rev0, rev1, ads0, ads1 },
    context: "A slide for the board says: “Revenue up strongly — marketing is working.” It shows:",
    data: [
      { label: "Revenue, last quarter", value: eur(rev0) },
      { label: "Revenue, this quarter", value: eur(rev1) },
      { label: "Ad spend, last quarter", value: eur(ads0) },
      { label: "Ad spend, this quarter", value: eur(ads1) },
    ],
    question: "Compute the revenue growth and the ad-spend growth, and the extra revenue per extra euro of ads. What is the most important missing information before agreeing with the slide?",
    fields: [percent("rev", "Revenue growth", 100 * (rev1 / rev0 - 1)), percent("ads", "Ad-spend growth", 100 * (ads1 / ads0 - 1)), number("ratio", "Extra revenue per extra € of ads", (rev1 - rev0) / (ads1 - ads0)), shuffled(r, "Most important missing information", ["Contribution margin and what revenue would have been without the extra spend (seasonality, incrementality)", "The colour scheme of the dashboard", "The number of slides in the deck", "Last year's office costs"])],
    hints: ["Growth = this ÷ last − 1. Then compare extra revenue with extra spend.", "Ratio = (revenue this − last) ÷ (ads this − last).", `Revenue ${pct(100 * (rev1 / rev0 - 1))}; ads ${pct(100 * (ads1 / ads0 - 1))}; ${plain((rev1 - rev0) / (ads1 - ads0))} € per extra €`],
    steps: [`Revenue: ${pct(100 * (rev1 / rev0 - 1))}; ads: ${pct(100 * (ads1 / ads0 - 1))}`, `Extra revenue ${eur(rev1 - rev0)} ÷ extra ads ${eur(ads1 - ads0)} = ${plain((rev1 - rev0) / (ads1 - ads0))}`, "Revenue is not contribution, and the change mixes ads with season and other factors."],
    takeaway: "Before agreeing with a conclusion, ask: compared with what, net of which costs, and caused by what?",
  };
}

// ---------- Strategic allocation ----------

export function strategies(seed) {
  const r = rng("exec.strategies", seed);
  const cash0 = r.step(60000, 260000, 10000);
  const fixed = r.step(60000, 120000, 5000);
  const plans = [
    { name: "Growth", spend: r.step(150000, 250000, 10000), cac: r.pick([45, 50, 55]) },
    { name: "Balanced", spend: r.step(80000, 140000, 10000), cac: r.pick([35, 40]) },
    { name: "Profit", spend: r.step(30000, 70000, 5000), cac: r.pick([28, 30, 32]) },
  ];
  const firstContrib = r.pick([20, 25, 30]); // first-quarter contribution per new customer
  const base = r.step(150000, 300000, 10000); // quarterly contribution from existing customers
  for (const p of plans) {
    p.customers = Math.round(p.spend / p.cac);
    p.op = base + p.customers * firstContrib - p.spend - fixed;
    p.cashEnd = cash0 + p.op; // simplified: profit and cash move together this quarter
  }
  const floor = r.step(100000, 220000, 10000);
  const feasible = plans.filter((p) => p.cashEnd >= floor);
  const best = feasible.length ? plans.indexOf(feasible.reduce((a, b) => (b.customers > a.customers ? b : a))) : 3;
  return {
    id: `exec.strategies@1-${seed}`,
    raw: { cash0, fixed, base, firstContrib, floor, plans: plans.map(({ name, spend, cac }) => ({ name, spend, cac })) },
    context: `Three quarterly plans. Existing customers bring ${eur(base)} of contribution a quarter; each new customer brings ${eur(firstContrib)} in the first quarter (more later); fixed costs ${eur(fixed)}; cash today ${eur(cash0)}. The board wants as many new customers as possible while keeping at least ${eur(floor)} of cash at the end of the quarter. (Simplification: this quarter's operating profit changes cash one for one.)`,
    data: [],
    table: { caption: "Plans", columns: ["Plan", "Ad spend", "Expected CAC"], rows: plans.map((p) => [p.name, eur(p.spend), eur(p.cac)]) },
    question: "For each plan, the new customers and the cash at the end of the quarter. Which plan meets the cash floor with the most new customers?",
    fields: [...plans.flatMap((p, i) => [number("c" + i, `${p.name}: new customers`, p.customers, 0), money("e" + i, `${p.name}: cash at end`, p.cashEnd)]), choice("Plan to choose", [...plans.map((p) => p.name), "None meets the floor"], best)],
    hints: ["Customers = spend ÷ CAC (rounded); operating profit = existing contribution + new customers × first-quarter contribution − spend − fixed.", "Cash at end = cash today + operating profit; keep plans at or above the floor, then pick the most customers.", plans.map((p) => `${p.name}: ${plain(p.customers)} customers, cash ${eur(p.cashEnd)}`).join("; ")],
    steps: [...plans.map((p) => `${p.name}: ${eur(p.spend)} ÷ ${eur(p.cac)} = ${plain(p.customers)}; profit ${eur(base)} + ${plain(p.customers)} × ${eur(firstContrib)} − ${eur(p.spend)} − ${eur(fixed)} = ${eur(p.op)}; cash ${eur(p.cashEnd)}`), best < 3 ? `Choose ${plans[best].name}: the most customers among plans keeping ${eur(floor)}.` : "No plan keeps the floor: the board must change the floor or the plans."],
    takeaway: "Growth, profit and cash pull in different directions; a constraint (here the cash floor) turns the trade-off into a decision. New customers also bring contribution in later quarters, which this one-quarter view leaves out.",
  };
}

// ---------- Risk and uncertainty ----------

export function expectedValue(seed) {
  const r = rng("exec.ev", seed);
  const a = { win: r.step(200, 600, 20), lose: -r.step(100, 400, 20), p: r.pick([0.4, 0.5, 0.6]) };
  const b = { sure: r.step(60, 200, 10) };
  const ev = a.p * a.win + (1 - a.p) * a.lose;
  const maxLoss = r.step(100, 400, 50);
  const ok = -a.lose <= maxLoss;
  return {
    id: `exec.ev@1-${seed}`,
    raw: { a, b, maxLoss },
    context: `Option A (a new market): ${pct(100 * a.p)} chance of +€${a.win}k, otherwise ${a.lose < 0 ? "−" : ""}€${Math.abs(a.lose)}k. Option B (optimise the existing market): a fairly sure +€${b.sure}k. The company cannot absorb a loss above €${maxLoss}k this year.`,
    data: [],
    question: "What is option A's expected value (€k), and its worst case? Which option fits the company's constraint?",
    fields: [number("ev", "Expected value of A (€k)", ev), number("worst", "Worst case of A (€k)", a.lose), choice("Option", ["A: its worst case is within what the company can absorb, and its expected value is higher", "B: A's worst case exceeds what the company can absorb (or A's expected value is lower)"], ok && ev > b.sure ? 0 : 1)],
    hints: ["Expected value = Σ probability × outcome. It is an average over many repetitions, not what will happen once.", `EV = ${plain(a.p)} × ${a.win} + ${plain(1 - a.p)} × (${a.lose}); compare the worst case with the €${maxLoss}k limit.`, `EV ${plain(ev)}; worst ${a.lose}; ${ok ? "within" : "beyond"} the limit`],
    steps: [`EV(A) = ${plain(a.p)} × ${a.win} + ${plain(1 - a.p)} × (${a.lose}) = ${plain(ev)} (€k) vs B ${b.sure}`, `Worst case of A: ${a.lose} (€k) ${ok ? "≤" : ">"} the €${maxLoss}k the company can absorb`, ok && ev > b.sure ? "A: higher expected value and a survivable downside." : "B: " + (ok ? "A's expected value is lower." : "A's downside could not be survived, whatever its expected value.")],
    takeaway: "Decide on expected value only when the downside is survivable. A one-off bet that can sink the company is judged on its worst case first.",
  };
}

export function scenarioTree(seed) {
  const r = rng("exec.tree", seed);
  const outcomes = [
    { name: "Strong demand", p: r.pick([0.2, 0.25, 0.3]), op: r.step(150, 400, 10) },
    { name: "Expected demand", p: 0, op: r.step(20, 120, 10) },
    { name: "Weak demand", p: r.pick([0.2, 0.25, 0.3]), op: -r.step(50, 250, 10) },
  ];
  outcomes[1].p = round2(1 - outcomes[0].p - outcomes[2].p);
  const ev = outcomes.reduce((s, o) => s + o.p * o.op, 0);
  const pLoss = outcomes.filter((o) => o.op < 0).reduce((s, o) => s + o.p, 0);
  return {
    id: `exec.tree@1-${seed}`,
    raw: { outcomes },
    context: "Three demand scenarios for next year's plan, with probabilities estimated by the team (judgement, not data):",
    data: [],
    table: { caption: "Scenarios", columns: ["Scenario", "Probability", "Operating profit (€k)"], rows: outcomes.map((o) => [o.name, pct(100 * o.p), plain(o.op)]) },
    question: "What is the probability-weighted operating profit, and the probability of a loss? How should the probabilities be presented to the board?",
    fields: [number("ev", "Weighted operating profit (€k)", ev), percent("pLoss", "Probability of a loss", 100 * pLoss), shuffled(r, "Presenting the probabilities", ["As the team's judgement, with the reasoning behind them and what would change them", "As measured facts", "Leave them out: boards dislike uncertainty"])],
    hints: ["Weight each outcome by its probability.", "EV = Σ p × profit; P(loss) = sum of the probabilities of negative outcomes.", `EV ${plain(ev)}; P(loss) ${pct(100 * pLoss)}`],
    steps: [`EV = ${outcomes.map((o) => `${plain(o.p)} × ${plain(o.op)}`).join(" + ")} = ${plain(ev)}`, `P(loss) = ${pct(100 * pLoss)}`],
    takeaway: "Scenario probabilities are judgements: show them, explain them, and show the result in each scenario, not only the weighted average.",
  };
}

// ---------- Reporting ----------

export function headline(seed) {
  const r = rng("exec.headline", seed);
  const plan = r.step(100000, 300000, 5000);
  const actual = Math.round(plan * r.pick([0.88, 0.93, 1.06, 1.12]));
  const v = actual - plan;
  return {
    id: `exec.headline@1-${seed}`,
    raw: { plan, actual },
    context: `Quarterly contribution after marketing: plan ${eur(plan)}, actual ${eur(actual)}. The driver analysis shows the gap comes mostly from conversion rate on mobile.`,
    data: [
      { label: "Plan", value: eur(plan) },
      { label: "Actual", value: eur(actual) },
    ],
    question: "What is the variance in € and %? Which headline would you put at the top of the report?",
    fields: [money("v", "Variance (actual − plan)", v), percent("vp", "Variance (% of plan)", (100 * v) / plan), shuffled(r, "Headline", [`Contribution ${v >= 0 ? "above" : "below"} plan by ${pct(Math.abs((100 * v) / plan))}, driven by mobile conversion; we propose one action and a decision by Friday`, "Q3 marketing performance overview", "Many metrics moved this quarter; see the 24 charts below", "Everything is on track"])],
    hints: ["A headline states the result, its main cause, and what you want from the reader.", "Variance = actual − plan; % = variance ÷ plan.", `${eur(v)} (${pct((100 * v) / plan)})`],
    steps: [`${eur(actual)} − ${eur(plan)} = ${eur(v)} = ${pct((100 * v) / plan)} of plan`, "Lead with the conclusion and the decision needed; put the supporting charts after."],
    takeaway: "Executives read the first line. Make it the answer: result, cause, decision requested.",
  };
}

export function honestChart(seed) {
  const r = rng("exec.chart", seed);
  const a = r.step(950, 1050, 5),
    b = a + r.step(10, 60, 5);
  const axisMin = Math.floor(a * 0.98 / 10) * 10;
  return {
    id: `exec.chart@1-${seed}`,
    raw: { a, b, axisMin },
    context: `A bar chart compares weekly orders: ${plain(a)} last week, ${plain(b)} this week. Its axis starts at ${plain(axisMin)}.`,
    data: [],
    question: "What is the real change in %, and how many times taller does this week's bar look than last week's on that axis? What should the chart do?",
    fields: [percent("real", "Real change", 100 * (b / a - 1)), number("looks", "Height ratio on the chart (×)", (b - axisMin) / (a - axisMin)), shuffled(r, "Fix", ["Start bar axes at zero, or show the change as a number with its context", "Use 3D bars", "Remove the axis labels"])],
    hints: ["Bar heights are drawn from the axis start, not from zero.", "Real = b ÷ a − 1; on the chart: (b − axis start) ÷ (a − axis start).", `${pct(100 * (b / a - 1))} real; ${plain((b - axisMin) / (a - axisMin))}× on the chart`],
    steps: [`Real: ${plain(b)} ÷ ${plain(a)} − 1 = ${pct(100 * (b / a - 1))}`, `Chart: (${plain(b)} − ${plain(axisMin)}) ÷ (${plain(a)} − ${plain(axisMin)}) = ${plain((b - axisMin) / (a - axisMin))}×`],
    takeaway: "Truncated bar axes exaggerate small changes. Every chart in this lab starts at zero for that reason.",
  };
}

// ---------- Decision quality ----------

export function decisionQuality(seed) {
  const r = rng("exec.quality", seed);
  const p = r.pick([0.6, 0.7, 0.8]);
  const win = r.step(100, 300, 10),
    lose = -r.step(40, 120, 10);
  const ev = p * win + (1 - p) * lose;
  const outcomeBad = r.chance(0.5);
  return {
    id: `exec.quality@1-${seed}`,
    raw: { p, win, lose },
    context: `Last quarter you launched a campaign judged to have a ${pct(100 * p)} chance of +€${win}k and otherwise ${lose < 0 ? "−" : ""}€${Math.abs(lose)}k, a loss the company could absorb. The information and the analysis were sound. The outcome: ${outcomeBad ? `the ${lose < 0 ? "−" : ""}€${Math.abs(lose)}k case` : `the +€${win}k case`}.`,
    data: [],
    question: "What was the decision's expected value (€k)? How should it be judged?",
    fields: [number("ev", "Expected value (€k)", ev), shuffled(r, "Judgement", [outcomeBad ? "A good decision with a bad outcome: judge the process and the information, not only the result" : "A good decision with a good outcome: credit the process, not luck alone", outcomeBad ? "A bad decision, because it lost money" : "A great decision, because it made money", "Impossible to judge"])],
    hints: ["Outcomes mix decision quality and luck.", "EV = p × win + (1 − p) × loss.", `EV = ${plain(ev)}`],
    steps: [`EV = ${plain(p)} × ${win} + ${plain(1 - p)} × (${lose}) = ${plain(ev)} (€k)`, "Judge a decision by what was known, the options considered, the reasoning and the risk taken — then learn from the outcome without letting it rewrite the past."],
    takeaway: "Rewarding outcomes alone teaches people to take hidden risks and to avoid good bets that might fail. Review decisions, not just results.",
  };
}

export function valueOfInformation(seed) {
  const r = rng("exec.voi", seed);
  const p = r.pick([0.4, 0.5, 0.6]);
  const gain = r.step(200, 500, 20),
    loss = -r.step(150, 400, 10);
  const evLaunch = p * gain + (1 - p) * loss;
  const evNow = Math.max(evLaunch, 0);
  const evPerfect = p * gain; // launch only if good
  const testCost = r.step(10, 120, 5);
  return {
    id: `exec.voi@1-${seed}`,
    raw: { p, gain, loss, testCost },
    context: `A launch has a ${pct(100 * p)} chance of +€${gain}k and otherwise ${loss < 0 ? "−" : ""}€${Math.abs(loss)}k; not launching gives €0. A market test (cost €${testCost}k) would reveal which case is true before deciding (assume a perfect test).`,
    data: [],
    question: "What is the best expected value deciding now, and with the test's information (before its cost)? Is the test worth it?",
    fields: [number("now", "Best EV deciding now (€k)", evNow), number("info", "EV with perfect information (€k)", evPerfect), choice("Run the test?", ["Yes: the information is worth more than it costs", "No: it costs more than it is worth"], evPerfect - evNow > testCost ? 0 : 1)],
    hints: ["Without the test: launch or not, whichever has the higher EV. With it: launch only in the good case.", "EV now = max(p × gain + (1 − p) × loss, 0); with information = p × gain. The difference is the value of information.", `Now ${plain(evNow)}; with information ${plain(evPerfect)}; worth ${plain(evPerfect - evNow)} vs cost ${testCost}`],
    steps: [`Launch now: ${plain(p)} × ${gain} + ${plain(1 - p)} × (${loss}) = ${plain(evLaunch)} → best now ${plain(evNow)}`, `With information: ${plain(p)} × ${gain} = ${plain(evPerfect)}`, `Value of information ${plain(evPerfect - evNow)} vs cost ${testCost}: ${evPerfect - evNow > testCost ? "test" : "decide now"}`],
    takeaway: "Information is worth buying when it could change the decision and costs less than the expected improvement. Real tests are imperfect, so their value is lower than this upper bound.",
  };
}
