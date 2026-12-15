// Economic simulator, v0 skeleton — NOT wired to any exercise.
//
// "Hidden world, visible observations":
//   createWorld(archetype, seed)   draws the true parameters of a shop.
//   simulateMonth(world, budget)   computes one month with one paid channel,
//                                  through a causal chain (below).
//   observe(month, view)           returns only what a learner may see.
//
// Causal chain: budget → CPC (rises with budget) → paid clicks → paid
// orders → (incremental share) → orders that ads really caused. Organic
// visits → organic orders. Orders × AOV → revenue → COGS (margin). The ad
// platform reports more orders than ads caused (attribution bias), which is
// exactly what the Academy teaches learners to question.

import { stream, triangular } from "./prng.mjs";
import { ARCHETYPES, ARCHETYPES_VERSION } from "./archetypes.mjs";

export const SIM_ID = "ecommerce-month";
export const SIM_VERSION = 1;
// Largest monthly ad budget the model accepts. Beyond it the CPC curve has
// never been checked against anything and results would be meaningless.
export const MAX_BUDGET = 1_000_000;

// Physical bounds for overrides (intentional scenarios may leave the
// archetype's usual range, never these bounds).
const SHARE = [0, 1];
export const PARAM_BOUNDS = {
  organicConversion: SHARE,
  paidConversionRatio: [0, 5],
  incrementality: SHARE,
  attributionBias: [0, 3],
  cpcElasticity: [0, 2],
  organicVisits: [0, 1e8],
  adBudget: [0, MAX_BUDGET],
  saturationBudget: [1, 1e8],
  variableCostShare: SHARE,
  grossMargin: [-1, 1],
  averageOrderValue: [0.01, 1e6],
  baseCpc: [0.01, 1000],
  newCustomerShare: SHARE,
  repeatRate12m: SHARE,
};

export function createWorld(archetype, seed, overrides = {}) {
  const spec = ARCHETYPES[archetype];
  if (!spec) throw RangeError("Unknown archetype " + archetype);
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw RangeError("Invalid seed");
  for (const [name, value] of Object.entries(overrides)) {
    const b = PARAM_BOUNDS[name];
    if (!b) throw RangeError("Unknown parameter " + name);
    if (!Number.isFinite(value) || value < b[0] || value > b[1])
      throw RangeError(`${name} must be between ${b[0]} and ${b[1]}`);
  }
  const params = {};
  for (const [name, range] of Object.entries(spec)) {
    if (name === "label") continue;
    params[name] = name in overrides ? overrides[name] : triangular(stream(seed, name), range);
  }
  return Object.freeze({
    sim: { id: SIM_ID, version: SIM_VERSION, archetypesVersion: ARCHETYPES_VERSION },
    archetype,
    seed,
    overrides: Object.freeze({ ...overrides }),
    params: Object.freeze(params),
  });
}

const round = (n, step = 1) => Math.round(n / step) * step;

export function cpcFor(p, budget) {
  return p.baseCpc * (1 + budget / p.saturationBudget) ** p.cpcElasticity;
}

// Counterfactual (what the month looks like with no advertising):
//   baselineOrders = organicVisits × organicConversion.
// With a budget, ads bring paidOrders. Only the incremental share is new
// business; the rest are customers who would have bought anyway and simply
// came through an ad instead (cannibalised from the baseline). Hence:
//   orders(budget) = baselineOrders + incrementalOrders(budget)
// and simulateMonth(world, 0) is exactly the no-ads month.
export function simulateMonth(world, budget = world.params.adBudget) {
  const p = world.params;
  if (!Number.isFinite(budget) || budget < 0 || budget > MAX_BUDGET)
    throw RangeError(`Budget must be between 0 and ${MAX_BUDGET}`);
  const cpc = cpcFor(p, budget);
  const paidClicks = budget / cpc;
  const paidConversion = Math.min(1, p.organicConversion * p.paidConversionRatio);
  const paidOrders = paidClicks * paidConversion;
  const baselineOrders = p.organicVisits * p.organicConversion;
  // Cannot cannibalise more orders than would have existed without ads.
  const cannibalised = Math.min(paidOrders * (1 - p.incrementality), baselineOrders);
  const incrementalOrders = paidOrders - cannibalised;
  const organicOrders = baselineOrders - cannibalised;
  const orders = baselineOrders + incrementalOrders;
  const attributedOrders = Math.min(orders, paidOrders * (1 + p.attributionBias));
  const revenue = orders * p.averageOrderValue;
  const cogs = revenue * (1 - p.grossMargin);
  const variableCosts = revenue * p.variableCostShare;
  const contributionRate = p.grossMargin - p.variableCostShare;
  const attributedRevenue = attributedOrders * p.averageOrderValue;
  const incrementalRevenue = incrementalOrders * p.averageOrderValue;
  return {
    world: { sim: world.sim, archetype: world.archetype, seed: world.seed, overrides: world.overrides },
    adSpend: budget,
    truth: {
      cpc,
      paidClicks,
      paidOrders,
      baselineOrders,
      cannibalised,
      incrementalOrders,
      incrementalRevenue,
      // What the ads really earned on first orders, after all variable costs.
      incrementalContribution: incrementalRevenue * contributionRate - budget,
      organicOrders,
      orders,
      repeatRate12m: p.repeatRate12m,
    },
    reported: {
      revenue,
      cogs,
      variableCosts,
      adSpend: budget,
      attributedOrders,
      attributedRevenue,
      attributedNewCustomers: attributedOrders * p.newCustomerShare,
    },
  };
}

export const counterfactual = (world) => simulateMonth(world, 0);

// Learner-facing views. "finance-kpis" has the same shape as a finance@1
// case, so a future generator finance@2 can reuse every existing exercise.
// precision "cent" (default, first lessons): amounts to the cent;
// "report": rounded like a monthly report (advanced missions).
export function observe(month, view = "finance-kpis", { precision = "cent" } = {}) {
  const r = month.reported;
  const money = precision === "report" ? (n, step) => round(n, step) : (n) => Math.round(n * 100) / 100;
  if (!["cent", "report"].includes(precision)) throw RangeError("Unknown precision " + precision);
  if (view === "finance-kpis")
    return {
      revenue: money(r.revenue, 10),
      cogs: money(r.cogs, 10),
      adSpend: money(r.adSpend, 100),
      attributedRevenue: money(r.attributedRevenue, 10),
      // Can be 0 (no budget, or too few orders): see kpis() for ratios.
      newCustomers: round(r.attributedNewCustomers),
    };
  if (view === "holdout-test")
    // What a well-run holdout test would reveal: the orders ads really caused.
    return { adSpend: money(r.adSpend, 100), incrementalOrders: round(month.truth.incrementalOrders) };
  throw RangeError("Unknown view " + view);
}

// Ratios from observed figures. A ratio whose denominator is 0 is not a
// number but an explicit "undefined" with its reason, never 0 or Infinity.
export function kpis(o) {
  const ratio = (num, den, reason) => (den === 0 ? { value: null, reason } : { value: num / den });
  const grossProfit = o.revenue - o.cogs;
  return {
    grossProfit: { value: grossProfit },
    grossMarginRate: ratio(grossProfit * 100, o.revenue, "No revenue this month."),
    paidMediaCAC: ratio(o.adSpend, o.newCustomers, o.adSpend === 0 ? "No advertising this month." : "No new customers credited to ads."),
    roas: ratio(o.attributedRevenue, o.adSpend, "No advertising spend this month."),
    grossProfitLessAds: { value: grossProfit - o.adSpend },
  };
}
