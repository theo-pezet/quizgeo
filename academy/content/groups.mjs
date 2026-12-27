// The lessons of a long chapter, in groups: a list of fifteen titles does not
// say where to begin. Only the display changes; the order inside a group is
// the order of the programme. A chapter that is not here is shown as one list.
export const GROUPS = {
  business: [
    ["From a sale to what is left", ["fin.revenue", "fin.cogs", "fin.gross-profit", "fin.gross-margin", "fin.markup", "fin.cost-behaviour", "fin.contribution", "fin.break-even", "fin.month"]],
    ["Prices and offers", ["fin.promotions", "fin.pricing", "fin.currency"]],
    ["The same work in a spreadsheet", ["fin.sheet-first", "fin.sheet", "fin.sheet-totals", "fin.sheet-lookup", "fin.sheet-check", "fin.sheet-text", "fin.sheet-dates", "fin.sheet-report"]],
  ],
  acquisition: [
    ["What a customer costs, and brings", ["acq.funnel", "acq.costs", "acq.cac", "acq.blended", "acq.roas-mer", "acq.first-order", "acq.incrementality"]],
    ["Buy clicks and videos", ["acq.click-value", "acq.creators", "acq.bidding"]],
    ["Be seen without buying each click", ["acq.copy", "acq.reach", "acq.images", "acq.social", "acq.local"]],
    ["Sell to companies, or through others", ["acq.leads", "acq.resale"]],
  ],
  customer: [
    ["What a customer is worth", ["cust.basics", "cust.retention", "cust.cohorts", "cust.ltv", "cust.ltv-cac", "cust.subscription"]],
    ["Bring people back", ["cust.email", "cust.carts", "cust.referrals", "cust.trial", "cust.inbox"]],
    ["After the order", ["cust.returns", "cust.help"]],
  ],
  budgeting: [
    ["Build a budget, then compare", ["bud.pnl", "bud.operating", "bud.marketing-budget", "bud.revenue-forecast", "bud.cost-forecast", "bud.variance"]],
    ["Choose where the money goes", ["bud.allocation", "bud.marginal", "bud.scenarios", "bud.sensitivity"]],
    ["Cash, stock and large purchases", ["bud.cash", "bud.stock", "bud.invest", "bud.finance-words", "bud.balance"]],
  ],
  statistics: [
    ["Describe a list of figures", ["stat.centre", "stat.quantiles", "stat.spread", "stat.sample", "stat.outliers"]],
    ["Chance", ["stat.probability", "stat.alarm", "stat.binomial", "stat.normal"]],
    ["From a few people to everybody", ["stat.sampling", "stat.standard-error", "stat.confidence", "stat.correlation"]],
    ["Ask people", ["stat.survey", "stat.interviews"]],
  ],
  experimentation: [
    ["Prepare a test", ["exp.design", "exp.metrics", "exp.hypotheses"]],
    ["Read the result", ["exp.significance", "exp.ztest", "exp.power", "exp.fisher", "exp.business"]],
    ["When a test goes wrong, or is not possible", ["exp.peeking", "exp.srm", "exp.holdout"]],
  ],
  executive: [
    ["Answer, decide, report", ["exec.question", "exec.dashboard", "exec.allocation", "exec.risk", "exec.reporting", "exec.decision"]],
    ["Choose a market", ["exec.market", "exec.position", "exec.launch"]],
    ["Work with people", ["exec.goals", "exec.agency", "exec.benchmark", "exec.hiring", "exec.flow", "exec.incident"]],
  ],
};
export const groupsOf = (chapter) => GROUPS[chapter.id] ?? [[null, chapter.lessons]];

// The first lesson of the chapter without any answer, once something was
// practised here. Nothing for a new learner: the list begins at the beginning.
export function nextHere(chapter, started) {
  const order = groupsOf(chapter).flatMap(([, ids]) => ids);
  return order.some(started) ? order.find((id) => !started(id)) ?? null : null;
}
