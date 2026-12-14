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
export const SIM_VERSION = 0;

export function createWorld(archetype, seed, overrides = {}) {
  const spec = ARCHETYPES[archetype];
  if (!spec) throw RangeError("Unknown archetype " + archetype);
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw RangeError("Invalid seed");
  const params = {};
  for (const [name, range] of Object.entries(spec)) {
    if (name === "label") continue;
    params[name] = name in overrides ? overrides[name] : triangular(stream(seed, name), range);
  }
  return Object.freeze({
    sim: { id: SIM_ID, version: SIM_VERSION, archetypesVersion: ARCHETYPES_VERSION },
    archetype,
    seed,
    params: Object.freeze(params),
  });
}

const round = (n, step = 1) => Math.round(n / step) * step;

export function cpcFor(p, budget) {
  return p.baseCpc * (1 + budget / p.saturationBudget) ** p.cpcElasticity;
}

export function simulateMonth(world, budget = world.params.adBudget) {
  const p = world.params;
  if (!(budget >= 0)) throw RangeError("Invalid budget");
  const cpc = cpcFor(p, budget);
  const paidClicks = budget / cpc;
  const paidConversion = p.organicConversion * p.paidConversionRatio;
  const paidOrders = paidClicks * paidConversion;
  const incrementalOrders = paidOrders * p.incrementality;
  const organicOrders = p.organicVisits * p.organicConversion;
  const orders = organicOrders + paidOrders;
  const attributedOrders = Math.min(orders, paidOrders * (1 + p.attributionBias));
  const revenue = orders * p.averageOrderValue;
  const cogs = revenue * (1 - p.grossMargin);
  const attributedRevenue = attributedOrders * p.averageOrderValue;
  const attributedNewCustomers = attributedOrders * p.newCustomerShare;
  return {
    world: { sim: world.sim, archetype: world.archetype, seed: world.seed },
    adSpend: budget,
    truth: {
      cpc,
      paidClicks,
      paidOrders,
      incrementalOrders,
      incrementalRevenue: incrementalOrders * p.averageOrderValue,
      organicOrders,
      orders,
      repeatRate12m: p.repeatRate12m,
    },
    reported: {
      revenue,
      cogs,
      adSpend: budget,
      attributedOrders,
      attributedRevenue,
      attributedNewCustomers,
    },
  };
}

// Learner-facing views. "finance-kpis" has the same shape as a finance@1
// case, so a future generator finance@2 can reuse every existing exercise.
export function observe(month, view = "finance-kpis") {
  const r = month.reported;
  if (view === "finance-kpis")
    return {
      revenue: round(r.revenue, 10),
      cogs: round(r.cogs, 10),
      adSpend: round(r.adSpend, 100),
      attributedRevenue: round(r.attributedRevenue, 10),
      newCustomers: Math.max(1, round(r.attributedNewCustomers)),
    };
  if (view === "holdout-test")
    // What a well-run holdout test would reveal: the orders ads really caused.
    return { adSpend: round(r.adSpend, 100), incrementalOrders: round(month.truth.incrementalOrders) };
  throw RangeError("Unknown view " + view);
}
