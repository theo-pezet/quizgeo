// Cohort model (Summit phase 3): what one month's new customers do over the
// following months. Separate from world.mjs (SIM_VERSION 1), which stays
// unchanged for every published generator.
//
// Expected values, not random customers: a cohort of 1,000 customers where
// "12% return in month 3" means exactly 120 orders that month. Real cohorts
// are noisy; this keeps exercises exact and the lesson says so.
//
// E-commerce (repeat purchases):
//   p(m) = probability that a customer orders in month m (m ≥ 1)
//        = firstReturn × m^(−decay)   — returns fade with time
//   one order at most per customer and month; first order in month 0.
// Subscription: a constant monthly churn c; share still subscribed after
//   m months = (1 − c)^m. Each active subscriber pays every month.
//
// All parameters are teaching assumptions (basis "pedagogical"), chosen to
// give contrasted, readable cases. They are not sector benchmarks.

import { stream, triangular } from "./prng.mjs";
import { createWorld, simulateMonth, observe } from "./world.mjs";

export const COHORT_ID = "cohort";
export const COHORT_VERSION = 1;
export const HORIZON = 24;

export const RETENTION = {
  apparel: { firstReturn: { min: 0.06, mode: 0.12, max: 0.2 }, decay: { min: 0.3, mode: 0.5, max: 0.8 }, repeatAovRatio: { min: 0.8, mode: 0.95, max: 1.1 } },
  beauty: { firstReturn: { min: 0.1, mode: 0.18, max: 0.28 }, decay: { min: 0.2, mode: 0.4, max: 0.7 }, repeatAovRatio: { min: 0.8, mode: 0.9, max: 1.05 } },
  homeGoods: { firstReturn: { min: 0.02, mode: 0.05, max: 0.1 }, decay: { min: 0.4, mode: 0.7, max: 1 }, repeatAovRatio: { min: 0.6, mode: 0.8, max: 1 } },
};

export const SUBSCRIPTION = {
  monthlyPrice: { min: 19, mode: 29, max: 49 },
  contributionRate: { min: 0.45, mode: 0.6, max: 0.75 },
  churn: { min: 0.03, mode: 0.07, max: 0.14 },
  cac: { min: 40, mode: 90, max: 180 },
};

const draw = (seed, name, range) => triangular(stream(seed, "cohort." + name), range);

// An e-commerce cohort world: the shop from world.mjs (AOV, margins, CAC)
// plus retention assumptions. `overrides` set any parameter on purpose
// (e.g. an over-optimistic return rate).
export function cohortWorld(archetype, seed, overrides = {}) {
  const r = RETENTION[archetype];
  if (!r) throw RangeError("Unknown archetype " + archetype);
  const world = createWorld(archetype, seed);
  const month = observe(simulateMonth(world), "finance-kpis");
  const p = world.params;
  const params = {
    firstAov: p.averageOrderValue,
    repeatAov: p.averageOrderValue * draw(seed, "repeatAovRatio", r.repeatAovRatio),
    contributionRate: p.grossMargin - p.variableCostShare,
    cac: month.newCustomers > 0 ? month.adSpend / month.newCustomers : null,
    firstReturn: draw(seed, "firstReturn", r.firstReturn),
    decay: draw(seed, "decay", r.decay),
    ...overrides,
  };
  for (const [k, v] of Object.entries(params))
    if (k !== "cac" && !(Number.isFinite(v) && v >= 0)) throw RangeError(`Invalid ${k}`);
  if (params.firstReturn > 1) throw RangeError("firstReturn is a probability");
  return Object.freeze({ model: { id: COHORT_ID, version: COHORT_VERSION, kind: "ecommerce" }, archetype, seed, params: Object.freeze(params) });
}

export const returnProbability = (params, m) => (m === 0 ? 1 : Math.min(1, params.firstReturn * m ** -params.decay));

// Month-by-month figures per customer of the cohort, months 0..horizon−1.
export function cohortCurve(cw, horizon = 12) {
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > HORIZON) throw RangeError("Horizon 1–" + HORIZON);
  const p = cw.params;
  const rows = [];
  let cumRevenue = 0,
    cumOrders = 0,
    noRepeat = 1;
  for (let m = 0; m < horizon; m++) {
    const active = returnProbability(p, m);
    const revenue = m === 0 ? p.firstAov : active * p.repeatAov;
    cumRevenue += revenue;
    cumOrders += active;
    if (m > 0) noRepeat *= 1 - active;
    rows.push({
      month: m,
      activeShare: active, // share of the cohort ordering this month
      ordersPerCustomer: active,
      revenuePerCustomer: revenue,
      cumOrdersPerCustomer: cumOrders,
      cumRevenuePerCustomer: cumRevenue,
      cumContributionPerCustomer: cumRevenue * p.contributionRate,
      // Share who ordered at least twice so far IF each month's purchases were
      // independent draws for every customer. Real cohorts are mixed (a few
      // loyal customers buy again and again, many never return), so the true
      // repeat rate is LOWER: e.g. 15% ordering every month gives 83% under
      // independence but 49% if half the cohort buys at 30% and half never.
      // An upper bound for teaching, never shown as a measured repeat rate;
      // no exercise uses it. Orders per customer (cumOrdersPerCustomer) does
      // not depend on this assumption. Summit phase 3, slice 2.
      repeatRateIfIndependent: 1 - noRepeat,
    });
  }
  return rows;
}

// First month (0 = the first order itself) where cumulative contribution
// per customer covers the CAC; null if not within the horizon.
export function paybackMonth(rows, cac) {
  if (!(cac > 0)) return null;
  const hit = rows.find((r) => r.cumContributionPerCustomer >= cac);
  return hit ? hit.month : null;
}

// Subscription cohort with constant churn.
export function subscriptionWorld(seed, overrides = {}) {
  const params = {
    monthlyPrice: draw(seed, "monthlyPrice", SUBSCRIPTION.monthlyPrice),
    contributionRate: draw(seed, "subContributionRate", SUBSCRIPTION.contributionRate),
    churn: draw(seed, "churn", SUBSCRIPTION.churn),
    cac: draw(seed, "subCac", SUBSCRIPTION.cac),
    ...overrides,
  };
  if (!(params.churn > 0 && params.churn < 1)) throw RangeError("churn must be between 0 and 1");
  return Object.freeze({ model: { id: COHORT_ID, version: COHORT_VERSION, kind: "subscription" }, seed, params: Object.freeze(params) });
}

export function subscriptionCurve(sw, horizon = 12) {
  const p = sw.params;
  const rows = [];
  let cum = 0;
  for (let m = 0; m < horizon; m++) {
    const active = (1 - p.churn) ** m; // paying in month m (month 0 = first payment)
    cum += active * p.monthlyPrice;
    rows.push({ month: m, activeShare: active, revenuePerCustomer: active * p.monthlyPrice, cumRevenuePerCustomer: cum, cumContributionPerCustomer: cum * p.contributionRate });
  }
  return rows;
}

// Constant-churn lifetime and LTV without a horizon (geometric series):
// expected months paid = 1 / churn; LTV = monthly contribution / churn.
export const expectedLifetime = (churn) => 1 / churn;
