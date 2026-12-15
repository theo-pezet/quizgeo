// The Finance & Marketing Analytics programme: nine chapters. Only the
// lessons listed in `lessons` exist; `planned` lists what comes next.
export const CHAPTERS = [
  {
    id: "math",
    title: "Mathematical Foundations",
    summary: "Ratios, percentages, changes, points, averages and charts: the arithmetic behind every KPI.",
    lessons: ["math.ratios", "math.percentages", "math.change", "math.points", "math.averages", "math.data"],
    planned: [],
  },
  {
    id: "business",
    title: "Business Finance",
    summary: "From revenue to contribution and break-even: what a sale really brings.",
    lessons: ["fin.revenue", "fin.cogs", "fin.gross-profit", "fin.gross-margin", "fin.markup", "fin.cost-behaviour", "fin.contribution", "fin.break-even", "fin.month", "fin.sheet"],
    planned: ["Income statement", "Net profit"],
  },
  {
    id: "acquisition",
    title: "Acquisition Economics",
    summary: "What it costs to win a customer, and whether it pays back.",
    lessons: ["acq.funnel", "acq.costs", "acq.cac", "acq.blended", "acq.roas-mer", "acq.first-order", "acq.incrementality"],
    planned: [],
  },
  {
    id: "customer",
    title: "Customer Economics",
    summary: "Repeat purchase, retention, cohorts and customer lifetime value: what a customer is worth after the first order.",
    lessons: ["cust.basics", "cust.retention", "cust.cohorts", "cust.ltv", "cust.ltv-cac", "cust.subscription"],
    planned: [],
  },
  {
    id: "budgeting",
    title: "Budgeting & Forecasting",
    summary: "Income statement, marketing budgets, forecasts built from cohorts, variances, allocation at the margin, scenarios and cash.",
    lessons: ["bud.pnl", "bud.operating", "bud.marketing-budget", "bud.revenue-forecast", "bud.cost-forecast", "bud.variance", "bud.allocation", "bud.marginal", "bud.scenarios", "bud.sensitivity", "bud.cash"],
    missions: ["mission.qbr"],
    planned: [],
  },
  {
    id: "statistics",
    title: "Applied Statistics",
    summary: "Centre, spread and shape; probability, the binomial and normal distributions; samples, standard errors, confidence intervals and correlation — all on marketing data.",
    lessons: ["stat.centre", "stat.quantiles", "stat.spread", "stat.sample", "stat.outliers", "stat.probability", "stat.binomial", "stat.normal", "stat.sampling", "stat.standard-error", "stat.confidence", "stat.correlation"],
    planned: [],
  },
  {
    id: "experimentation",
    title: "Marketing Experimentation",
    summary: "Design a test, read it honestly, and recognise when it went wrong: A/B tests, power, exact tests, business value, holdouts and incrementality.",
    lessons: ["exp.design", "exp.metrics", "exp.hypotheses", "exp.significance", "exp.ztest", "exp.power", "exp.fisher", "exp.business", "exp.peeking", "exp.srm", "exp.holdout"],
    missions: ["mission.exp"],
    planned: [],
  },
  {
    id: "advanced",
    title: "Advanced Marketing Analytics",
    summary: "Attribution, simple regression, the ideas of marketing mix modelling, geo experiments, RFM segmentation and forecasting — read and questioned on small data; deeper modelling continues in Python.",
    lessons: ["ana.attribution", "ana.regression", "ana.mmm", "ana.geo", "ana.rfm", "ana.forecast"],
    planned: [],
  },
  {
    id: "executive",
    title: "Executive Decision-Making",
    summary: "Dashboards, strategic allocation, risk and uncertainty, reporting and decision quality — then run a quarter.",
    lessons: ["exec.dashboard", "exec.allocation", "exec.risk", "exec.reporting", "exec.decision"],
    planned: [],
  },
];
