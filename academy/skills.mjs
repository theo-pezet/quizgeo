// Competency registry shared by every Academy lab, designed to become the
// common registry of Skilltrail mobile and Academy.
//
// Id format: <domain>.<concept>.<facet>
//   facet: recall (knows the definition), apply (computes it),
//          interpret (explains what a value means), decide (uses it to choose).
// Ids never change once published, even if a label, a lab or a lesson
// changes. A renamed or merged skill keeps its old id in `aliases`.

export const registryVersion = 1;

export const skills = {
  "finance.gross-profit.apply": { label: "Calculate gross profit", facet: "apply" },
  "finance.gross-margin-rate.apply": { label: "Calculate gross margin rate", facet: "apply" },
  "finance.paid-media-cac.apply": { label: "Calculate paid-media CAC", facet: "apply" },
  "finance.roas.apply": { label: "Calculate ROAS", facet: "apply" },
  "finance.gross-profit-less-ads.apply": { label: "Calculate gross profit less ads", facet: "apply" },
  "finance.paid-media-cac.interpret": { label: "Interpret paid-media CAC against contribution", facet: "interpret" },
  "finance.ad-budget.decide": { label: "Recommend an advertising budget decision", facet: "decide" },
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
