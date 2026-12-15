// Budgeting & Forecasting: exercise generators. Amounts exclude VAT.
// Figures are fictional. Forecasts are built from stated assumptions, never
// presented as certain; generators using sim/forecast.mjs say so.

import { rng, round2, eur, pct, plain, times } from "./kit.mjs";
import { planFor, forecast, customersFor } from "../sim/forecast.mjs";
import { returnProbability } from "../sim/cohort.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals ? round2(expected) : expected, decimals });
const near = (a, b) => Math.abs(a - b) < 0.011;
const shuffled = (r, label, options, correct = 0) => {
  const o = r.shuffle(options, correct);
  return choice(label, o.options, o.expected);
};
const SIMULATED = "Forecast from stated assumptions (a teaching model, not a prediction).";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ---------- Income statement ----------

export function pnlBuild(seed) {
  const r = rng("bud.pnl", seed);
  const revenue = r.step(80000, 300000, 5000);
  const cogs = round2(revenue * r.pick([0.35, 0.4, 0.45, 0.5]));
  const variable = round2(revenue * r.pick([0.08, 0.1, 0.12]));
  const marketing = round2(revenue * r.pick([0.12, 0.15, 0.18, 0.22]));
  const fixed = r.step(15000, 50000, 1000);
  const gp = revenue - cogs,
    contribution = gp - variable,
    op = contribution - marketing - fixed;
  return {
    id: `bud.pnl@1-${seed}`,
    raw: { revenue, cogs, variable, marketing, fixed },
    context: "One quarter of an online shop (excluding VAT):",
    data: [
      { label: "Revenue", value: eur(revenue) },
      { label: "Cost of goods sold", value: eur(cogs) },
      { label: "Shipping and payment fees (variable)", value: eur(variable) },
      { label: "Marketing", value: eur(marketing) },
      { label: "Fixed costs (team, rent, software)", value: eur(fixed) },
    ],
    question: "Build the income statement: gross profit, contribution margin and operating profit (minus sign for a loss).",
    fields: [money("gp", "Gross profit", gp), money("contribution", "Contribution margin", contribution), money("op", "Operating profit", op)],
    hints: [
      "Go down the statement one line at a time: each subtotal removes one kind of cost.",
      "Gross profit = revenue − COGS; contribution = gross profit − variable costs; operating profit = contribution − marketing − fixed costs.",
      `${eur(revenue)} − ${eur(cogs)} = ${eur(gp)}; − ${eur(variable)} = ${eur(contribution)}; − ${eur(marketing)} − ${eur(fixed)} = ${eur(op)}`,
    ],
    steps: [`Gross profit: ${eur(revenue)} − ${eur(cogs)} = ${eur(gp)}`, `Contribution: ${eur(gp)} − ${eur(variable)} = ${eur(contribution)}`, `Operating profit: ${eur(contribution)} − ${eur(marketing)} − ${eur(fixed)} = ${eur(op)}`],
    diagnose: (k, v) => (k === "op" && near(v, contribution - fixed) ? "Marketing is a cost too: subtract it before operating profit." : k === "contribution" && near(v, revenue - variable) ? "Start from gross profit: COGS comes off first." : null),
    takeaway: "Each line answers a different question: gross profit (is the product priced well?), contribution (does each sale pay?), operating profit (does the business pay?).",
  };
}

export function pnlNet(seed) {
  const r = rng("bud.pnl-net", seed);
  const op = r.step(20000, 120000, 1000);
  const interest = r.step(1000, 8000, 500);
  const tax = r.pick([15, 25]);
  const pbt = op - interest;
  const net = pbt * (1 - tax / 100);
  return {
    id: `bud.pnl-net@1-${seed}`,
    raw: { op, interest, tax },
    context: "Below operating profit, a company pays interest on its loan, then corporate tax on the profit before tax.",
    data: [
      { label: "Operating profit", value: eur(op) },
      { label: "Interest", value: eur(interest) },
      { label: "Corporate tax rate (simplified)", value: pct(tax) },
    ],
    question: "What are the profit before tax and the net profit? Which line tells marketing whether its sales pay for themselves?",
    fields: [
      money("pbt", "Profit before tax", pbt),
      money("net", "Net profit", net),
      shuffled(r, "Line for marketing", ["Contribution margin", "Net profit", "Revenue"]),
    ],
    hints: [
      "Interest comes off first; tax is a share of what is left.",
      "Profit before tax = operating profit − interest; net profit = profit before tax × (1 − tax rate).",
      `${eur(op)} − ${eur(interest)} = ${eur(pbt)}; × ${pct(100 - tax)} = ${eur(net)}`,
    ],
    steps: [`Profit before tax: ${eur(op)} − ${eur(interest)} = ${eur(pbt)}`, `Net profit: ${eur(pbt)} × (1 − ${pct(tax)}) = ${eur(net)}`, "Net profit depends on financing and tax: marketing decisions are judged on contribution and operating profit."],
    diagnose: (k, v) => (k === "net" && near(v, op * (1 - tax / 100)) ? "Subtract interest before applying tax." : null),
    takeaway: "Net profit is the owners' result after financing and tax. It is real, but it mixes many decisions that are not marketing's.",
  };
}

// ---------- Operating margin ----------

export function operatingMargin(seed) {
  const r = rng("bud.op-margin", seed);
  const revenue = r.step(100000, 400000, 10000);
  const contribution = round2(revenue * r.pick([0.3, 0.35, 0.4]));
  const marketing = round2(revenue * r.pick([0.1, 0.12, 0.15]));
  const fixed = r.step(10000, 60000, 1000);
  const op = contribution - marketing - fixed;
  return {
    id: `bud.op-margin@1-${seed}`,
    raw: { revenue, contribution, marketing, fixed },
    context: "A year of an online shop:",
    data: [
      { label: "Revenue", value: eur(revenue) },
      { label: "Contribution margin", value: eur(contribution) },
      { label: "Marketing", value: eur(marketing) },
      { label: "Fixed costs", value: eur(fixed) },
    ],
    question: "What are the operating profit and the operating margin?",
    fields: [money("op", "Operating profit", op), percent("margin", "Operating margin", (op / revenue) * 100)],
    hints: ["Operating profit is what is left after every operating cost.", "Operating margin = operating profit ÷ revenue × 100.", `${eur(contribution)} − ${eur(marketing)} − ${eur(fixed)} = ${eur(op)}; ÷ ${eur(revenue)} × 100 = ${pct((op / revenue) * 100)}`],
    steps: [`Operating profit: ${eur(contribution)} − ${eur(marketing)} − ${eur(fixed)} = ${eur(op)}`, `Operating margin: ${eur(op)} ÷ ${eur(revenue)} × 100 = ${pct((op / revenue) * 100)}`],
    diagnose: (k, v) => (k === "margin" && near(v, (op / contribution) * 100) ? "Divide by revenue, not by contribution." : null),
    takeaway: "Operating margin says how many cents of each euro of sales the business keeps after running itself.",
  };
}

export function operatingLeverage(seed) {
  const r = rng("bud.op-leverage", seed);
  const revenue = r.step(100000, 300000, 10000);
  const rate = r.pick([30, 35, 40, 45]);
  const fixed = round2(revenue * (rate / 100) * r.pick([0.6, 0.7, 0.8]));
  const growth = r.pick([10, 15, 20]);
  const op0 = (revenue * rate) / 100 - fixed;
  const rev1 = revenue * (1 + growth / 100);
  const op1 = (rev1 * rate) / 100 - fixed;
  return {
    id: `bud.op-leverage@1-${seed}`,
    raw: { revenue, rate, fixed, growth },
    context: `Revenue is forecast to grow by ${growth}%. Contribution stays at ${rate}% of revenue; fixed costs (marketing included) do not change.`,
    data: [
      { label: "Revenue this year", value: eur(revenue) },
      { label: "Contribution rate", value: pct(rate) },
      { label: "Fixed costs (incl. marketing)", value: eur(fixed) },
      { label: "Revenue growth", value: pct(growth) },
    ],
    question: "What is next year's operating profit, and by how many percent does it grow?",
    fields: [money("op1", "Operating profit next year", op1), percent("change", "Operating profit growth", (op1 / op0 - 1) * 100)],
    hints: ["Fixed costs stay put, so all the extra contribution goes to profit.", "Operating profit = revenue × contribution rate − fixed costs, for both years; then (new − old) ÷ old × 100.", `This year ${eur(op0)}; next year ${eur(rev1)} × ${pct(rate)} − ${eur(fixed)} = ${eur(op1)}: ${pct((op1 / op0 - 1) * 100)}`],
    steps: [`This year: ${eur(revenue)} × ${pct(rate)} − ${eur(fixed)} = ${eur(op0)}`, `Next year: ${eur(rev1)} × ${pct(rate)} − ${eur(fixed)} = ${eur(op1)}`, `Growth: ${pct((op1 / op0 - 1) * 100)}, for ${pct(growth)} more revenue`],
    diagnose: (k, v) => (k === "change" && near(v, growth) ? "Profit does not grow like revenue when costs are fixed: compute both profits." : null),
    takeaway: "Operating leverage: with high fixed costs, profit moves much more than revenue — upwards and downwards. A forecast miss of a few percent on revenue can halve profit.",
  };
}

// ---------- Marketing budget ----------

export function budgetTopDown(seed) {
  const r = rng("bud.budget-topdown", seed);
  const revenue = r.step(400000, 1500000, 50000);
  const share = r.pick([8, 10, 12, 15]);
  const brand = r.pick([20, 25, 30]);
  const budget = (revenue * share) / 100;
  return {
    id: `bud.budget-topdown@1-${seed}`,
    raw: { revenue, share, brand },
    context: `Management sets next year's marketing budget at ${share}% of forecast revenue, and keeps ${brand}% of it for brand work (content, PR), the rest for paid acquisition.`,
    data: [
      { label: "Forecast revenue next year", value: eur(revenue) },
      { label: "Marketing budget (% of revenue)", value: pct(share) },
      { label: "Share kept for brand", value: pct(brand) },
    ],
    question: "What are the total marketing budget, the paid acquisition budget, and the paid budget per month?",
    fields: [money("budget", "Marketing budget", budget), money("paid", "Paid acquisition budget", budget * (1 - brand / 100)), money("monthly", "Paid budget per month", (budget * (1 - brand / 100)) / 12)],
    hints: ["Top-down: start from revenue, then split.", "Budget = revenue × share; paid = budget × (1 − brand share); per month = paid ÷ 12.", `${eur(revenue)} × ${pct(share)} = ${eur(budget)}; × ${pct(100 - brand)} = ${eur(budget * (1 - brand / 100))}; ÷ 12 = ${eur((budget * (1 - brand / 100)) / 12)}`],
    steps: [`Budget: ${eur(revenue)} × ${pct(share)} = ${eur(budget)}`, `Paid: ${eur(budget)} × ${pct(100 - brand)} = ${eur(budget * (1 - brand / 100))}`, `Per month: ÷ 12 = ${eur((budget * (1 - brand / 100)) / 12)} (an even split; real budgets follow seasonality)`],
    diagnose: (k, v) => (k === "paid" && near(v, (budget * brand) / 100) ? "That is the brand share. Paid acquisition gets the rest." : null),
    takeaway: "A percentage of revenue is easy to set and to defend, but it says nothing about what the money buys. Check it bottom-up.",
  };
}

export function budgetBottomUp(seed) {
  const r = rng("bud.budget-bottomup", seed);
  const target = r.step(1000, 6000, 100);
  const cac = r.pick([25, 30, 35, 40, 45]);
  const retention = r.step(2000, 12000, 500);
  const topDown = Math.round((target * cac + retention) * r.pick([0.8, 0.9, 1.1, 1.25]) / 1000) * 1000;
  const need = target * cac + retention;
  return {
    id: `bud.budget-bottomup@1-${seed}`,
    raw: { target, cac, retention, topDown },
    context: "Bottom-up: start from the customers the plan needs, and what each costs.",
    data: [
      { label: "New customers targeted next quarter", value: plain(target) },
      { label: "Expected CAC", value: eur(cac) },
      { label: "Retention spend (email, loyalty)", value: eur(retention) },
      { label: "Budget proposed top-down", value: eur(topDown) },
    ],
    question: "What budget does the plan need, and is the top-down budget enough?",
    fields: [money("need", "Budget needed", need), choice("Top-down budget", ["Enough", "Not enough"], topDown >= need ? 0 : 1)],
    hints: ["Customers × cost per customer, plus what keeping customers costs.", "Budget needed = target × CAC + retention spend; compare with the top-down figure.", `${plain(target)} × ${eur(cac)} + ${eur(retention)} = ${eur(need)} vs ${eur(topDown)}`],
    steps: [`Acquisition: ${plain(target)} × ${eur(cac)} = ${eur(target * cac)}`, `Budget needed: ${eur(target * cac)} + ${eur(retention)} = ${eur(need)}`, `Top-down ${eur(topDown)}: ${topDown >= need ? "enough" : "short by " + eur(need - topDown)}`],
    takeaway: "When top-down and bottom-up disagree, something must give: the target, the CAC assumption or the budget. Say which, explicitly.",
  };
}

// ---------- Revenue forecasting ----------

export function forecastGrowth(seed) {
  const r = rng("bud.forecast-growth", seed);
  const last = r.step(40000, 120000, 1000);
  const g = r.pick([2, 3, 4, 5]);
  const m = r.pick([3, 6]);
  const value = last * (1 + g / 100) ** m;
  return {
    id: `bud.forecast-growth@1-${seed}`,
    raw: { last, g, m },
    context: `Revenue grew by about ${g}% a month over the past year (history). The forecast assumes this continues (an assumption, not a fact).`,
    data: [
      { label: "Revenue last month (observed)", value: eur(last) },
      { label: "Assumed monthly growth", value: pct(g) },
      { label: "Months ahead", value: plain(m) },
    ],
    question: `What revenue does this assumption give in ${m} months?`,
    fields: [money("value", `Revenue in ${m} months`, value)],
    hints: ["Growth compounds: each month grows on the previous one.", `Forecast = last month × (1 + growth)^${m}.`, `${eur(last)} × ${plain(1 + g / 100)}^${m} = ${eur(value)}`],
    steps: [`${eur(last)} × ${plain(1 + g / 100)}^${m} = ${eur(value)}`, "This is calculated from one assumption. If growth slows, so does the forecast: show it as a range."],
    diagnose: (k, v) => (near(v, last * (1 + (g * m) / 100)) ? "Growth compounds: multiply by (1 + growth) once per month." : null),
    takeaway: "A trend forecast is quick and transparent. Its weakness is that it hides why revenue grows: new customers, returning ones or prices.",
  };
}

// Revenue next month = new customers × first order value + returning
// revenue from the cohorts already acquired (read from a table).
export function forecastCohorts(seed) {
  const r = rng("bud.forecast-cohorts", seed);
  const kind = r.pick(["apparel", "beauty", "homeGoods"]);
  const plan = planFor(kind, seed, { usualSpend: 10000 });
  const p = plan.cohort.params;
  const cohorts = [0, 1, 2].map(() => r.step(250, 500, 10));
  const aov = round2(p.firstAov);
  const repeatAov = round2(p.repeatAov);
  // Share of each past cohort expected to order in the forecast month (month 3).
  const shares = cohorts.map((_, c) => Math.round(returnProbability(p, 3 - c) * 1000) / 10);
  const budget = r.step(8000, 14000, 1000);
  const cac = round2(budget / Math.round(customersFor(budget, plan.response)));
  const fresh = Math.round(budget / cac);
  const returningOrders = cohorts.reduce((s, n, c) => s + (n * shares[c]) / 100, 0);
  const revenue = fresh * aov + returningOrders * repeatAov;
  return {
    id: `bud.forecast-cohorts@1-${seed}`,
    raw: { cohorts, shares, aov, repeatAov, budget, cac },
    simulated: true,
    context: `${SIMULATED} An online shop forecasts April revenue. History: the January, February and March cohorts below. Assumptions: April's ad budget, the CAC, and the share of each cohort expected to order in April.`,
    data: [
      { label: "April ad budget (assumption)", value: eur(budget) },
      { label: "CAC (assumption)", value: eur(cac) },
      { label: "First order value", value: eur(aov) },
      { label: "Repeat order value", value: eur(repeatAov) },
    ],
    table: {
      caption: "Earlier cohorts (customers acquired: history; April ordering share: assumption)",
      columns: ["Cohort", "Customers acquired", "Expected to order in April"],
      rows: cohorts.map((n, c) => [MONTHS[c], plain(n), pct(shares[c], 1)]),
    },
    question: "How many new customers does April's budget buy (whole number), how many repeat orders come from earlier cohorts, and what is April's revenue forecast?",
    fields: [number("fresh", "New customers in April", fresh, 0), number("repeat", "Repeat orders from earlier cohorts", returningOrders), money("revenue", "April revenue forecast", revenue)],
    hints: [
      "Two sources: new customers bought by the budget, and customers already acquired who come back.",
      "New customers = budget ÷ CAC; repeat orders = Σ cohort size × share; revenue = new × first order value + repeat orders × repeat order value.",
      `${eur(budget)} ÷ ${eur(cac)} = ${plain(fresh)}; repeat orders ${cohorts.map((n, c) => `${plain(n)} × ${pct(shares[c], 1)}`).join(" + ")} = ${plain(returningOrders)}; revenue ${eur(revenue)}`,
    ],
    steps: [
      `New customers: ${eur(budget)} ÷ ${eur(cac)} = ${plain(fresh)}`,
      `Repeat orders: ${cohorts.map((n, c) => `${plain(n)} × ${pct(shares[c], 1)}`).join(" + ")} = ${plain(returningOrders)}`,
      `Revenue: ${plain(fresh)} × ${eur(aov)} + ${plain(returningOrders)} × ${eur(repeatAov)} = ${eur(revenue)}`,
      `${pct(((returningOrders * repeatAov) / revenue) * 100, 1)} of April's forecast comes from customers acquired before April.`,
    ],
    diagnose: (k, v) => (k === "revenue" && near(v, fresh * aov) ? "Earlier cohorts keep ordering: add their repeat orders." : null),
    takeaway: "Past acquisition keeps paying: cutting this month's budget lowers revenue for months, not only this month. A cohort-based forecast shows it; a trend forecast does not.",
  };
}

// ---------- Cost forecasting ----------

export function costForecast(seed) {
  const r = rng("bud.cost-forecast", seed);
  const revenue = r.step(60000, 200000, 5000);
  const cogsRate = r.pick([35, 40, 45]);
  const varRate = r.pick([8, 10, 12]);
  const orders = Math.round(revenue / r.pick([50, 60, 75]));
  const perStaff = r.pick([1500, 2000, 2500]);
  const staffCost = r.pick([2800, 3000, 3200]);
  const fixed = r.step(10000, 25000, 1000);
  const staff = Math.ceil(orders / perStaff);
  const total = (revenue * (cogsRate + varRate)) / 100 + staff * staffCost + fixed;
  return {
    id: `bud.cost-forecast@1-${seed}`,
    raw: { revenue, cogsRate, varRate, orders, perStaff, staffCost, fixed },
    context: "Next month's cost forecast. Variable costs follow revenue; warehouse staff follow orders in steps (one person per block of orders); the rest is fixed.",
    data: [
      { label: "Forecast revenue", value: eur(revenue) },
      { label: "Forecast orders", value: plain(orders) },
      { label: "COGS (% of revenue)", value: pct(cogsRate) },
      { label: "Shipping and fees (% of revenue)", value: pct(varRate) },
      { label: "One warehouse person per", value: plain(perStaff) + " orders" },
      { label: "Cost per warehouse person", value: eur(staffCost) },
      { label: "Other fixed costs", value: eur(fixed) },
    ],
    question: "How many warehouse staff are needed (whole number), and what are the total forecast costs?",
    fields: [number("staff", "Warehouse staff", staff, 0), money("total", "Total costs", total)],
    hints: ["Three behaviours: variable (a % of revenue), step (whole people), fixed.", "Staff = orders ÷ orders per person, rounded up; total = revenue × (COGS % + variable %) + staff × cost + fixed.", `${plain(orders)} ÷ ${plain(perStaff)} → ${staff}; ${eur((revenue * (cogsRate + varRate)) / 100)} + ${eur(staff * staffCost)} + ${eur(fixed)} = ${eur(total)}`],
    steps: [`Variable: ${eur(revenue)} × ${pct(cogsRate + varRate)} = ${eur((revenue * (cogsRate + varRate)) / 100)}`, `Staff: ${plain(orders)} ÷ ${plain(perStaff)} = ${plain(orders / perStaff)} → ${staff} people (you cannot hire part of a person here) = ${eur(staff * staffCost)}`, `Total: ${eur((revenue * (cogsRate + varRate)) / 100)} + ${eur(staff * staffCost)} + ${eur(fixed)} = ${eur(total)}`],
    diagnose: (k, v) => (k === "staff" && v === Math.floor(orders / perStaff) && orders % perStaff ? "Round up: the extra orders still need someone." : null),
    takeaway: "Step costs jump: one more order can mean one more salary. Forecast volumes before costs.",
  };
}

// ---------- Actual vs budget ----------

export function varianceBasic(seed) {
  const r = rng("bud.variance", seed);
  const budRev = r.step(80000, 200000, 5000);
  const actRev = round2(budRev * r.pick([0.88, 0.94, 1.04, 1.1]));
  const budAds = r.step(10000, 30000, 1000);
  const actAds = round2(budAds * r.pick([0.9, 1.05, 1.12, 1.2]));
  const revVar = actRev - budRev,
    adsVar = actAds - budAds;
  return {
    id: `bud.variance@1-${seed}`,
    raw: { budRev, actRev, budAds, actAds },
    context: "Last month, actual vs budget:",
    data: [],
    table: {
      caption: "Budget and actual",
      columns: ["Line", "Budget", "Actual"],
      rows: [
        ["Revenue", eur(budRev), eur(actRev)],
        ["Advertising", eur(budAds), eur(actAds)],
      ],
    },
    question: "Compute both variances (actual − budget) and the revenue variance in %. Is the advertising variance favourable?",
    fields: [
      money("rev", "Revenue variance", revVar),
      percent("revPct", "Revenue variance", (revVar / budRev) * 100),
      money("ads", "Advertising variance", adsVar),
      choice("Advertising variance", ["Favourable", "Unfavourable"], adsVar <= 0 ? 0 : 1),
    ],
    hints: ["Variance = actual − budget. For revenue, more is favourable; for a cost, more is unfavourable.", "Variance % = variance ÷ budget × 100.", `Revenue ${eur(actRev)} − ${eur(budRev)} = ${eur(revVar)} (${pct((revVar / budRev) * 100)}); advertising ${eur(actAds)} − ${eur(budAds)} = ${eur(adsVar)}`],
    steps: [`Revenue: ${eur(actRev)} − ${eur(budRev)} = ${eur(revVar)}, ${pct((revVar / budRev) * 100)} of budget: ${revVar >= 0 ? "favourable" : "unfavourable"}`, `Advertising: ${eur(actAds)} − ${eur(budAds)} = ${eur(adsVar)}: ${adsVar <= 0 ? "favourable (spent less)" : "unfavourable (spent more)"}`, "A variance is a question, not a verdict: did the extra spend bring the extra revenue?"],
    diagnose: (k, v) => (k === "revPct" && near(v, (revVar / actRev) * 100) ? "Divide by the budget: the variance is measured against what was planned." : null),
    takeaway: "Label every variance favourable or unfavourable for profit, then explain it. A favourable cost variance can be bad news (under-spending on a channel that worked).",
  };
}

export function varianceSplit(seed) {
  const r = rng("bud.variance-split", seed);
  const budOrders = r.step(1500, 5000, 100);
  const budAov = r.pick([45, 50, 55, 60]);
  const actOrders = Math.round(budOrders * r.pick([0.9, 0.95, 1.05, 1.12]));
  const actAov = round2(budAov * r.pick([0.92, 0.96, 1.04, 1.08]));
  const volume = (actOrders - budOrders) * budAov;
  const price = (actAov - budAov) * actOrders;
  return {
    id: `bud.variance-split@1-${seed}`,
    raw: { budOrders, budAov, actOrders, actAov },
    context: "Revenue missed its budget. Was it fewer orders, or smaller orders?",
    data: [
      { label: "Budget orders", value: plain(budOrders) },
      { label: "Budget AOV", value: eur(budAov) },
      { label: "Actual orders", value: plain(actOrders) },
      { label: "Actual AOV", value: eur(actAov) },
    ],
    question: "Split the revenue variance into a volume effect (orders) and an AOV effect.",
    fields: [money("volume", "Volume effect", volume), money("aov", "AOV effect", price), money("total", "Total revenue variance", volume + price)],
    hints: ["Change one factor at a time: first orders at the budget AOV, then the AOV on the actual orders.", "Volume = (actual orders − budget orders) × budget AOV; AOV effect = (actual AOV − budget AOV) × actual orders.", `${plain(actOrders - budOrders)} × ${eur(budAov)} = ${eur(volume)}; ${eur(actAov - budAov)} × ${plain(actOrders)} = ${eur(price)}`],
    steps: [`Volume: (${plain(actOrders)} − ${plain(budOrders)}) × ${eur(budAov)} = ${eur(volume)}`, `AOV: (${eur(actAov)} − ${eur(budAov)}) × ${plain(actOrders)} = ${eur(price)}`, `Total: ${eur(volume + price)} = ${eur(actOrders * actAov)} − ${eur(budOrders * budAov)}`],
    takeaway: "The split points to the owner: volume is usually acquisition and conversion, AOV is pricing, promotions and basket size.",
  };
}

// ---------- Allocation ----------

export function allocation(seed) {
  const r = rng("bud.allocation", seed);
  const names = ["Search", "Social", "Affiliates"];
  const cacs = r.shuffle([28, 36, 48], 0).options.map((x) => x + r.pick([0, 2, 4]));
  const caps = names.map(() => r.step(4000, 10000, 1000));
  const budget = r.step(10000, 20000, 1000);
  // Greedy: cheapest CAC first, up to each cap (constant CAC within the cap).
  const order = [0, 1, 2].sort((a, b) => cacs[a] - cacs[b]);
  let left = budget;
  const spend = [0, 0, 0];
  for (const i of order) {
    spend[i] = Math.min(caps[i], left);
    left -= spend[i];
  }
  const customers = spend.reduce((s, x, i) => s + x / cacs[i], 0);
  return {
    id: `bud.allocation@1-${seed}`,
    raw: { cacs, caps, budget },
    context: `A ${eur(budget)} monthly budget to split across three channels. Each channel keeps its CAC up to a cap, beyond which it cannot spend more (a simplification).`,
    data: [],
    table: { caption: "Channels", columns: ["Channel", "CAC", "Maximum spend"], rows: names.map((n, i) => [n, eur(cacs[i]), eur(caps[i])]) },
    question: "To win the most customers, how much goes to the cheapest channel, and how many customers does the whole budget buy?",
    fields: [money("first", `Spend on ${names[order[0]]}`, spend[order[0]]), number("customers", "Customers bought", customers)],
    hints: ["Fill the cheapest channel first, then the next one.", "Spend = min(cap, budget left), cheapest CAC first; customers = Σ spend ÷ CAC.", order.map((i) => `${names[i]} ${eur(spend[i])} ÷ ${eur(cacs[i])}`).join(" + ") + ` = ${plain(customers)}`],
    steps: [...order.map((i) => `${names[i]} (CAC ${eur(cacs[i])}): ${eur(spend[i])} → ${plain(spend[i] / cacs[i])} customers`), `Total: ${plain(customers)} customers`],
    takeaway: "Allocating by cost per result beats splitting evenly. Real channels have rising costs as they scale: the next lesson replaces caps with marginal CAC.",
  };
}

export function allocationValue(seed) {
  const r = rng("bud.allocation-value", seed);
  const cacA = r.pick([25, 30, 35]),
    cacB = cacA + r.pick([10, 15, 20]);
  const ltvA = round2(cacA * r.pick([1.1, 1.3])),
    ltvB = round2(cacB * r.pick([1.6, 1.9, 2.2]));
  const valueA = ltvA / cacA,
    valueB = ltvB / cacB;
  return {
    id: `bud.allocation-value@1-${seed}`,
    raw: { cacA, cacB, ltvA, ltvB },
    context: "Channel A brings cheap customers who rarely return; channel B costs more per customer, but they come back. 12-month contribution LTV from each channel's cohorts:",
    data: [
      { label: "Channel A CAC", value: eur(cacA) },
      { label: "Channel A 12-month contribution LTV", value: eur(ltvA) },
      { label: "Channel B CAC", value: eur(cacB) },
      { label: "Channel B 12-month contribution LTV", value: eur(ltvB) },
    ],
    question: "How much 12-month contribution does each euro bring in A and in B? Where should the next euro go?",
    fields: [number("a", "Contribution per € in A", valueA), number("b", "Contribution per € in B", valueB), shuffled(r, "Next euro", ["Channel B, if its LTV estimate holds and cash allows the longer payback", "Channel A: its CAC is lower", "Split evenly"])],
    hints: ["Cheapest CAC is not the same as best value.", "Contribution per € = LTV ÷ CAC for each channel.", `A: ${eur(ltvA)} ÷ ${eur(cacA)} = ${plain(valueA)}; B: ${eur(ltvB)} ÷ ${eur(cacB)} = ${plain(valueB)}`],
    steps: [`A: ${eur(ltvA)} ÷ ${eur(cacA)} = ${plain(valueA)} € per €`, `B: ${eur(ltvB)} ÷ ${eur(cacB)} = ${plain(valueB)} € per €`, "B is worth more per euro, but its money comes back later: check payback and the reliability of the LTV."],
    takeaway: "Allocate on value per euro over a stated horizon, then check that the business can wait for it.",
  };
}

// ---------- Marginal returns ----------

function marginalTable(r, seed) {
  const plan = planFor(r.pick(["apparel", "beauty"]), seed, { usualSpend: 10000, elasticity: r.pick([0.6, 0.65, 0.7]) });
  const levels = [5000, 10000, 15000, 20000, 25000];
  const customers = levels.map((s) => Math.round(customersFor(s, plan.response)));
  return { levels, customers };
}

export function marginalCac(seed) {
  const r = rng("bud.marginal", seed);
  const { levels, customers } = marginalTable(r, seed);
  const k = r.int(1, 4);
  const avg = levels[k] / customers[k];
  const marg = (levels[k] - levels[k - 1]) / (customers[k] - customers[k - 1]);
  return {
    id: `bud.marginal@1-${seed}`,
    raw: { levels, customers, k },
    simulated: true,
    context: `${SIMULATED} The paid channel's response to budget: more spend buys more customers, but each extra block buys fewer.`,
    data: [],
    table: { caption: "Monthly spend and new customers", columns: ["Spend", "New customers"], rows: levels.map((s, i) => [eur(s), plain(customers[i])]) },
    chart: { type: "line", title: "New customers by monthly spend", unit: "", labels: levels.map((s) => "€" + s / 1000 + "k"), series: [{ name: "New customers", values: customers }] },
    question: `Going from ${eur(levels[k - 1])} to ${eur(levels[k])}: what is the average CAC at ${eur(levels[k])}, and the marginal CAC of the extra ${eur(levels[k] - levels[k - 1])}?`,
    fields: [money("avg", `Average CAC at ${eur(levels[k])}`, avg), money("marginal", "Marginal CAC of the extra spend", marg)],
    hints: ["Average: all the spend over all the customers. Marginal: only the extra spend over only the extra customers.", "Average CAC = spend ÷ customers; marginal CAC = Δspend ÷ Δcustomers.", `${eur(levels[k])} ÷ ${plain(customers[k])} = ${eur(avg)}; ${eur(levels[k] - levels[k - 1])} ÷ ${plain(customers[k] - customers[k - 1])} = ${eur(marg)}`],
    steps: [`Average CAC: ${eur(levels[k])} ÷ ${plain(customers[k])} = ${eur(avg)}`, `Marginal CAC: (${eur(levels[k])} − ${eur(levels[k - 1])}) ÷ (${plain(customers[k])} − ${plain(customers[k - 1])}) = ${eur(marg)}`, "The marginal CAC is higher: the average hides how expensive the last customers were."],
    diagnose: (k2, v) => (k2 === "marginal" && near(v, avg) ? "That is the average. Use only the extra spend and the extra customers." : null),
    takeaway: "Budget decisions are made at the margin: the question is what the next euro buys, not what the average euro bought.",
  };
}

export function marginalStop(seed) {
  const r = rng("bud.marginal-stop", seed);
  const { levels, customers } = marginalTable(r, seed);
  const margs = levels.slice(1).map((s, i) => (s - levels[i]) / (customers[i + 1] - customers[i]));
  // Contribution per new customer between two marginal CACs, so the answer is inside the table.
  const j = r.int(1, 3);
  const value = Math.round((margs[j - 1] + (margs[j] - margs[j - 1]) * r.pick([0.3, 0.5, 0.7])) * 100) / 100;
  const best = levels[j];
  return {
    id: `bud.marginal-stop@1-${seed}`,
    raw: { levels, customers, value },
    simulated: true,
    context: `${SIMULATED} Each new customer brings ${eur(value)} of contribution over 12 months (an LTV estimate). Which budget gives the most total contribution after advertising?`,
    data: [{ label: "12-month contribution per new customer", value: eur(value) }],
    table: { caption: "Monthly spend and new customers", columns: ["Spend", "New customers", "Marginal CAC of the step"], rows: levels.map((s, i) => [eur(s), plain(customers[i]), i ? eur(margs[i - 1]) : "—"]) },
    question: "Up to which monthly spend is each extra block still worth it (its marginal CAC below the contribution per customer)?",
    fields: [money("best", "Best monthly spend", best), money("profit", "Contribution after advertising at that spend", customers[j] * value - best)],
    hints: ["Keep adding blocks while the next customers cost less than they bring.", "Stop before the first step whose marginal CAC is above the contribution per customer; then customers × contribution − spend.", `Marginal CACs ${margs.map(eur).join(", ")} vs ${eur(value)} → ${eur(best)}; ${plain(customers[j])} × ${eur(value)} − ${eur(best)} = ${eur(customers[j] * value - best)}`],
    steps: [...margs.map((m, i) => `${eur(levels[i])} → ${eur(levels[i + 1])}: marginal CAC ${eur(m)} ${m <= value ? "≤" : ">"} ${eur(value)}`), `Best: ${eur(best)}, contribution after ads ${plain(customers[j])} × ${eur(value)} − ${eur(best)} = ${eur(customers[j] * value - best)}`],
    takeaway: "Spending stops paying when the marginal CAC passes the value of a customer — even if the average CAC still looks fine.",
  };
}

// ---------- Scenarios and sensitivity ----------

export function scenarios(seed) {
  const r = rng("bud.scenarios", seed);
  const orders = r.step(2000, 5000, 100);
  const aov = r.pick([45, 50, 60]);
  const rate = r.pick([30, 35, 40]);
  const ads = r.step(15000, 30000, 1000);
  const fixed = r.step(10000, 25000, 1000);
  const shift = { low: r.pick([-20, -15]), high: r.pick([10, 15, 20]) };
  const op = (o) => (o * aov * rate) / 100 - ads - fixed;
  const low = Math.round(orders * (1 + shift.low / 100)),
    high = Math.round(orders * (1 + shift.high / 100));
  return {
    id: `bud.scenarios@1-${seed}`,
    raw: { orders, low, high, aov, rate, ads, fixed },
    context: "Three scenarios for next month. Only the number of orders differs; AOV, contribution rate, advertising and fixed costs are the same assumptions in each.",
    data: [
      { label: "AOV", value: eur(aov) },
      { label: "Contribution rate", value: pct(rate) },
      { label: "Advertising", value: eur(ads) },
      { label: "Fixed costs", value: eur(fixed) },
    ],
    table: { caption: "Orders by scenario", columns: ["Scenario", "Orders"], rows: [["Low", plain(low)], ["Base", plain(orders)], ["High", plain(high)]] },
    question: "What is the operating profit in each scenario (minus sign for a loss)?",
    fields: [money("low", "Low scenario", op(low)), money("base", "Base scenario", op(orders)), money("high", "High scenario", op(high))],
    hints: ["Same formula, three times: only orders change.", "Operating profit = orders × AOV × contribution rate − advertising − fixed costs.", `Low ${eur(op(low))}, base ${eur(op(orders))}, high ${eur(op(high))}`],
    steps: [`Low: ${plain(low)} × ${eur(aov)} × ${pct(rate)} − ${eur(ads)} − ${eur(fixed)} = ${eur(op(low))}`, `Base: ${plain(orders)} × ${eur(aov)} × ${pct(rate)} − ${eur(ads)} − ${eur(fixed)} = ${eur(op(orders))}`, `High: ${plain(high)} × ${eur(aov)} × ${pct(rate)} − ${eur(ads)} − ${eur(fixed)} = ${eur(op(high))}`],
    takeaway: "Present a plan with its low case: management can then decide whether the downside is acceptable, instead of discovering it.",
  };
}

export function sensitivity(seed) {
  const r = rng("bud.sensitivity", seed);
  const orders = r.step(2000, 5000, 100);
  const aov = r.pick([40, 50, 60]);
  const rate = r.pick([30, 35, 40]);
  const ads = r.step(10000, 25000, 1000);
  const fixed = r.step(10000, 20000, 1000);
  const op = (o, a, rt, ad) => (o * a * rt) / 100 - ad - fixed;
  const base = op(orders, aov, rate, ads);
  const effects = [op(orders * 0.9, aov, rate, ads) - base, op(orders, aov * 0.9, rate, ads) - base, op(orders, aov, rate, ads * 1.1) - base];
  // Orders −10% and AOV −10% both cut contribution by 10%: one option.
  const volumeHurtsMore = effects[0] < effects[2];
  // Break-even advertising: the spend at which operating profit is zero.
  const maxAds = (orders * aov * rate) / 100 - fixed;
  return {
    id: `bud.sensitivity@1-${seed}`,
    raw: { orders, aov, rate, ads, fixed },
    context: "Sensitivity analysis: change one assumption at a time, keep the others, and see how much operating profit moves.",
    data: [
      { label: "Orders", value: plain(orders) },
      { label: "AOV", value: eur(aov) },
      { label: "Contribution rate", value: pct(rate) },
      { label: "Advertising", value: eur(ads) },
      { label: "Fixed costs", value: eur(fixed) },
    ],
    question: "What is the base operating profit, its change if orders fall 10%, and the advertising spend at which profit reaches zero? Which assumption hurts most if it is 10% worse?",
    fields: [
      money("base", "Base operating profit", base),
      money("orders", "Change if orders −10%", effects[0]),
      money("maxAds", "Advertising at zero profit", maxAds),
      shuffled(r, "Hurts most if 10% worse", ["Orders or AOV (the same effect: both cut contribution by 10%)", "Advertising"], volumeHurtsMore ? 0 : 1),
    ],
    hints: ["Recompute profit with one figure changed; the difference is the sensitivity.", "Operating profit = orders × AOV × rate − ads − fixed; zero profit when ads = orders × AOV × rate − fixed.", `Base ${eur(base)}; orders −10%: ${eur(effects[0])}; AOV −10%: ${eur(effects[1])}; ads +10%: ${eur(effects[2])}; zero profit at ads ${eur(maxAds)}`],
    steps: [`Base: ${plain(orders)} × ${eur(aov)} × ${pct(rate)} − ${eur(ads)} − ${eur(fixed)} = ${eur(base)}`, `Orders −10%: ${eur(effects[0])}; AOV −10%: ${eur(effects[1])} (the same: both cut contribution by 10%); advertising +10%: ${eur(effects[2])}`, `Zero profit when advertising = ${eur((orders * aov * rate) / 100)} − ${eur(fixed)} = ${eur(maxAds)}`],
    takeaway: "Sensitivity tells you which assumptions deserve the most checking. Volume and basket size usually matter more than a few percent of ad spend.",
  };
}

// ---------- Cash ----------

export function cashMonth(seed) {
  const r = rng("bud.cash", seed);
  const opening = r.step(20000, 60000, 1000);
  const sales = r.step(50000, 120000, 1000);
  const late = r.pick([10, 15, 20]); // % of B2B sales paid next month
  const lastMonthLate = r.step(3000, 10000, 500);
  const stock = r.step(20000, 60000, 1000);
  const ops = r.step(15000, 40000, 1000);
  const receipts = (sales * (100 - late)) / 100 + lastMonthLate;
  const closing = opening + receipts - stock - ops;
  return {
    id: `bud.cash@1-${seed}`,
    raw: { opening, sales, late, lastMonthLate, stock, ops },
    context: `Cash forecast for one month. ${late}% of this month's sales are wholesale orders paid next month; last month's wholesale orders are paid now. Stock for next season is paid now.`,
    data: [
      { label: "Cash at the start of the month", value: eur(opening) },
      { label: "Sales this month", value: eur(sales) },
      { label: "Paid next month", value: pct(late) },
      { label: "Received from last month's sales", value: eur(lastMonthLate) },
      { label: "Stock purchase paid this month", value: eur(stock) },
      { label: "Other costs paid this month", value: eur(ops) },
    ],
    question: "How much cash comes in this month, and what is the cash at the end of the month (minus sign for an overdraft)?",
    fields: [money("receipts", "Cash received", receipts), money("closing", "Cash at the end of the month", closing)],
    hints: ["Cash counts money when it moves, not when the sale is made.", "Received = sales × share paid now + last month's late payments; closing = opening + received − payments.", `${eur((sales * (100 - late)) / 100)} + ${eur(lastMonthLate)} = ${eur(receipts)}; ${eur(opening)} + ${eur(receipts)} − ${eur(stock)} − ${eur(ops)} = ${eur(closing)}`],
    steps: [`Received: ${eur(sales)} × ${pct(100 - late)} + ${eur(lastMonthLate)} = ${eur(receipts)}`, `Closing cash: ${eur(opening)} + ${eur(receipts)} − ${eur(stock)} − ${eur(ops)} = ${eur(closing)}`],
    diagnose: (k, v) => (k === "receipts" && near(v, sales) ? "Not every sale is paid this month: some is paid next month, and last month's late payments arrive now." : null),
    takeaway: "Profit and cash move at different times. Stock bought ahead and customers paying late can drain cash in a profitable month.",
  };
}

export function cashVsProfit(seed) {
  const r = rng("bud.cash-profit", seed);
  const customers = r.step(500, 2000, 50);
  const cac = r.pick([40, 50, 60]);
  const monthly = round2(cac * r.pick([0.25, 0.3, 0.4]));
  const months = r.pick([3, 6]);
  const cashOut = customers * cac;
  const cashIn = customers * monthly * months;
  return {
    id: `bud.cash-profit@1-${seed}`,
    raw: { customers, cac, monthly, months },
    context: `A subscription business doubles acquisition this month: ${plain(customers)} extra subscribers, each paid for upfront (CAC), each bringing ${eur(monthly)} of contribution per month. Assume nobody cancels in the first ${months} months.`,
    data: [
      { label: "Extra subscribers", value: plain(customers) },
      { label: "CAC (paid this month)", value: eur(cac) },
      { label: "Monthly contribution per subscriber", value: eur(monthly) },
    ],
    question: `What cash goes out this month for them, and how much contribution have they brought back after ${months} months? Is the growth plan cash-safe?`,
    fields: [money("out", "Cash out this month", cashOut), money("in", `Contribution after ${months} months`, cashIn), shuffled(r, "Cash-safe?", [cashIn >= cashOut ? "Yes within this horizon, if the cash to wait is available" : "Not yet: the business must finance the gap until payback", "Always: the customers are profitable", "Never: growth always burns cash"])],
    hints: ["Acquisition is paid now; contribution arrives month by month.", `Out = customers × CAC; in = customers × monthly contribution × ${months}.`, `${plain(customers)} × ${eur(cac)} = ${eur(cashOut)}; ${plain(customers)} × ${eur(monthly)} × ${months} = ${eur(cashIn)}`],
    steps: [`Out: ${plain(customers)} × ${eur(cac)} = ${eur(cashOut)}`, `Back after ${months} months: ${plain(customers)} × ${eur(monthly)} × ${months} = ${eur(cashIn)}`, cashIn >= cashOut ? "Paid back within the horizon — the gap still has to be financed meanwhile." : `Gap of ${eur(cashOut - cashIn)} still to finance.`],
    takeaway: "Growth that is profitable per customer can still run out of cash. Payback period is a cash question.",
  };
}
