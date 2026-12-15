// Competency registry shared by every Academy lab, designed to become the
// common registry of Skilltrail mobile and Academy.
//
// Id format: <domain>.<concept>.<facet>
//   facet: recall (knows the definition), apply (computes it),
//          interpret (explains what a value means), decide (uses it to choose).
// Ids never change once published, even if a label, a lab or a lesson
// changes. A renamed or merged skill keeps its old id in `aliases`.

export const registryVersion = 7;

export const skills = {
  "finance.gross-profit.apply": { label: "Calculate gross profit", facet: "apply" },
  "finance.gross-margin-rate.apply": { label: "Calculate gross margin rate", facet: "apply" },
  "finance.paid-media-cac.apply": { label: "Calculate paid-media CAC", facet: "apply" },
  "finance.roas.apply": { label: "Calculate ROAS", facet: "apply" },
  "finance.gross-profit-less-ads.apply": { label: "Calculate gross profit less ads", facet: "apply" },
  "finance.paid-media-cac.interpret": { label: "Interpret paid-media CAC against contribution", facet: "interpret" },
  "finance.ad-budget.decide": { label: "Recommend an advertising budget decision", facet: "decide" },
  // Summit — Mathematical Foundations
  "math.fraction-ratio.apply": { label: "Compute shares and per-unit ratios", facet: "apply" },
  "math.fraction-ratio.recall": { label: "Know how to set up a ratio", facet: "recall" },
  "math.fraction-ratio.interpret": { label: "Compare options with ratios", facet: "interpret" },
  "math.percentage.apply": { label: "Compute percentages", facet: "apply" },
  "math.percentage.recall": { label: "Know which base a percentage applies to", facet: "recall" },
  "math.percent-change.apply": { label: "Compute percentage changes", facet: "apply" },
  "math.percent-change.recall": { label: "Know the base of a percentage change", facet: "recall" },
  "math.percentage-points.apply": { label: "Compute changes in percentage points", facet: "apply" },
  "math.percentage-points.interpret": { label: "Tell points from percent", facet: "interpret" },
  "math.average.apply": { label: "Compute a simple average", facet: "apply" },
  "math.weighted-average.apply": { label: "Compute a weighted average", facet: "apply" },
  "math.weighted-average.recall": { label: "Know when to weight an average", facet: "recall" },
  "math.data-reading.apply": { label: "Read values from charts and tables", facet: "apply" },
  "math.data-reading.interpret": { label: "Spot misleading charts", facet: "interpret" },
  // Summit — Business Finance
  "finance.revenue.apply": { label: "Compute net revenue", facet: "apply" },
  "finance.revenue.recall": { label: "Know what revenue includes", facet: "recall" },
  "finance.cogs.apply": { label: "Compute COGS", facet: "apply" },
  "finance.cogs.recall": { label: "Know what COGS includes", facet: "recall" },
  "finance.gross-profit.recall": { label: "Know what gross profit covers", facet: "recall" },
  "finance.gross-margin-rate.recall": { label: "Know what a margin rate means", facet: "recall" },
  "finance.markup.apply": { label: "Compute and convert markup", facet: "apply" },
  "finance.margin-vs-markup.interpret": { label: "Tell margin from markup", facet: "interpret" },
  "finance.contribution-margin.apply": { label: "Compute contribution margin", facet: "apply" },
  "finance.contribution-margin.recall": { label: "Know which costs are variable", facet: "recall" },
  "finance.break-even.apply": { label: "Compute a break-even point", facet: "apply" },
  "finance.break-even.interpret": { label: "Explain what moves break-even", facet: "interpret" },
  // Summit phase 2
  "finance.cost-behaviour.apply": { label: "Compute fixed, variable and average costs", facet: "apply" },
  "finance.cost-behaviour.recall": { label: "Tell fixed from variable costs", facet: "recall" },
  "finance.cost-behaviour.interpret": { label: "Explain how volume changes the average cost", facet: "interpret" },
  "finance.unit-economics.apply": { label: "Build a month from orders to result", facet: "apply" },
  "finance.unit-economics.interpret": { label: "Judge a pricing decision on contribution", facet: "interpret" },
  // Summit phase 2 — Acquisition Economics
  "acquisition.funnel.recall": { label: "Know the ad funnel ratios", facet: "recall" },
  "acquisition.funnel.interpret": { label: "Locate a funnel problem", facet: "interpret" },
  "acquisition.ctr.apply": { label: "Compute CTR and clicks", facet: "apply" },
  "acquisition.conversion-rate.apply": { label: "Compute conversion rate and orders", facet: "apply" },
  "acquisition.cost-metrics.recall": { label: "Know what CPM, CPC and CPA measure", facet: "recall" },
  "acquisition.cost-metrics.interpret": { label: "Explain what moves acquisition costs", facet: "interpret" },
  "acquisition.cpm.apply": { label: "Compute CPM", facet: "apply" },
  "acquisition.cpc.apply": { label: "Compute CPC", facet: "apply" },
  "acquisition.cpa.apply": { label: "Compute CPA", facet: "apply" },
  "acquisition.cac.recall": { label: "Tell CPA from CAC", facet: "recall" },
  "acquisition.cac.interpret": { label: "Compare paid-media and blended CAC", facet: "interpret" },
  "acquisition.blended-cac.apply": { label: "Compute blended CAC", facet: "apply" },
  "acquisition.mer.apply": { label: "Compute MER", facet: "apply" },
  "acquisition.roas-mer.recall": { label: "Know what ROAS and MER compare", facet: "recall" },
  "acquisition.roas-mer.interpret": { label: "Read ROAS against MER", facet: "interpret" },
  "acquisition.first-order.apply": { label: "Compute first-order profit and break-even ROAS", facet: "apply" },
  "acquisition.first-order.recall": { label: "Know the break-even ROAS rule", facet: "recall" },
  "acquisition.first-order.interpret": { label: "Judge a campaign on first-order payback", facet: "interpret" },
  "acquisition.incrementality.apply": { label: "Compute incremental results", facet: "apply" },
  "acquisition.incrementality.recall": { label: "Know what a holdout measures", facet: "recall" },
  "acquisition.incrementality.interpret": { label: "Tell attributed from incremental", facet: "interpret" },
  // Summit phase 2 — spreadsheet
  "analytics.spreadsheet.apply": { label: "Build spreadsheet formulas with references", facet: "apply" },
  "analytics.spreadsheet.recall": { label: "Know formula syntax and order of operations", facet: "recall" },
  "analytics.spreadsheet.interpret": { label: "Explain why references beat typed numbers", facet: "interpret" },
  // Summit phase 3 — Customer Economics
  "customer.metrics.recall": { label: "Tell AOV, frequency and revenue per customer apart", facet: "recall" },
  "customer.metrics.interpret": { label: "Explain revenue by customers, frequency and AOV", facet: "interpret" },
  "customer.revenue-per-customer.apply": { label: "Compute AOV, frequency and value per customer", facet: "apply" },
  "customer.repeat.apply": { label: "Compute the repeat purchase rate", facet: "apply" },
  "customer.churn.apply": { label: "Compute retention and churn", facet: "apply" },
  "customer.retention.recall": { label: "Know how retention and repeat rate are counted", facet: "recall" },
  "customer.retention.interpret": { label: "Read retention, churn and their compounding", facet: "interpret" },
  "customer.cohort.apply": { label: "Read figures from a cohort table", facet: "apply" },
  "customer.cohort.recall": { label: "Know what a cohort table shows", facet: "recall" },
  "customer.cohort.interpret": { label: "Compare cohorts and judge their reliability", facet: "interpret" },
  "customer.ltv.apply": { label: "Compute revenue and contribution LTV", facet: "apply" },
  "customer.ltv.recall": { label: "Know what an LTV figure needs: horizon, contribution", facet: "recall" },
  "customer.ltv.interpret": { label: "Judge LTV assumptions", facet: "interpret" },
  "customer.ltv-cac.apply": { label: "Compute LTV/CAC", facet: "apply" },
  "customer.ltv-cac.recall": { label: "Know what LTV/CAC and payback measure", facet: "recall" },
  "customer.ltv-cac.interpret": { label: "Judge acquisition with LTV/CAC and payback", facet: "interpret" },
  "customer.payback.apply": { label: "Find the payback month", facet: "apply" },
  "customer.subscription.apply": { label: "Compute subscription lifetime and LTV", facet: "apply" },
  "customer.subscription.recall": { label: "Know the constant-churn lifetime rule", facet: "recall" },
  "customer.subscription.interpret": { label: "Tell when the churn formula fits", facet: "interpret" },
  // Summit phase 3, slice 2 — Budgeting & Forecasting
  "budget.pnl.apply": { label: "Build an income statement", facet: "apply" },
  "budget.pnl.recall": { label: "Know the lines of the income statement", facet: "recall" },
  "budget.pnl.interpret": { label: "Pick the right profit line for a question", facet: "interpret" },
  "budget.operating-margin.apply": { label: "Compute operating margin and leverage", facet: "apply" },
  "budget.operating.recall": { label: "Know operating margin and leverage", facet: "recall" },
  "budget.operating.interpret": { label: "Read operating margin and leverage", facet: "interpret" },
  "budget.marketing-budget.apply": { label: "Build a marketing budget top-down and bottom-up", facet: "apply" },
  "budget.marketing-budget.recall": { label: "Know top-down and bottom-up budgeting", facet: "recall" },
  "budget.marketing-budget.interpret": { label: "Reconcile budget and plan", facet: "interpret" },
  "budget.revenue-forecast.apply": { label: "Forecast revenue from trend or drivers", facet: "apply" },
  "budget.forecast.recall": { label: "Tell history, assumptions and results apart", facet: "recall" },
  "budget.forecast.interpret": { label: "Read a forecast as conditional", facet: "interpret" },
  "budget.cost-forecast.apply": { label: "Forecast variable, step and fixed costs", facet: "apply" },
  "budget.cost-forecast.recall": { label: "Know how costs behave with volume", facet: "recall" },
  "budget.cost-forecast.interpret": { label: "Anticipate cost jumps", facet: "interpret" },
  "budget.variance.apply": { label: "Compute and split budget variances", facet: "apply" },
  "budget.variance.recall": { label: "Know how variances are signed", facet: "recall" },
  "budget.variance.interpret": { label: "Explain a budget variance", facet: "interpret" },
  "budget.allocation.apply": { label: "Allocate a budget across channels", facet: "apply" },
  "budget.allocation.recall": { label: "Know allocation criteria", facet: "recall" },
  "budget.allocation.interpret": { label: "Judge an allocation on value and cash", facet: "interpret" },
  "budget.marginal.apply": { label: "Compute marginal CAC and the best spend", facet: "apply" },
  "budget.marginal.recall": { label: "Tell average from marginal CAC", facet: "recall" },
  "budget.marginal.interpret": { label: "Decide budget at the margin", facet: "interpret" },
  "budget.scenario.apply": { label: "Run scenarios through a model", facet: "apply" },
  "budget.scenario.recall": { label: "Know what a scenario is", facet: "recall" },
  "budget.scenario.interpret": { label: "Use scenarios to prepare decisions", facet: "interpret" },
  "budget.sensitivity.apply": { label: "Compute sensitivities and break-even values", facet: "apply" },
  "budget.sensitivity.recall": { label: "Know what sensitivity analysis does", facet: "recall" },
  "budget.sensitivity.interpret": { label: "Rank assumptions by impact", facet: "interpret" },
  "budget.cash.apply": { label: "Forecast a month of cash", facet: "apply" },
  "budget.cash.recall": { label: "Know how cash differs from profit", facet: "recall" },
  "budget.cash.interpret": { label: "Judge whether growth is cash-safe", facet: "interpret" },
};

// Old id -> current id. Empty for now; never delete entries.
export const aliases = {};

// Finance engine metric keys -> skill ids (the "apply" facet).
export const metricSkill = {
  grossProfit: "finance.gross-profit.apply",
  grossMarginRate: "finance.gross-margin-rate.apply",
  paidMediaCAC: "finance.paid-media-cac.apply",
  roas: "finance.roas.apply",
  grossProfitLessAds: "finance.gross-profit-less-ads.apply",
};

export const skillMetric = Object.fromEntries(
  Object.entries(metricSkill).map(([k, v]) => [v, k]),
);

export function resolveSkill(id) {
  let seen = 0;
  while (aliases[id] && seen++ < 10) id = aliases[id];
  return id;
}
