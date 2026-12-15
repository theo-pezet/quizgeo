// Forecast model (Summit phase 3, slice 2): monthly revenue and profit
// built from cohorts. Each month's advertising buys a new cohort; every
// earlier cohort keeps ordering along the cohort curve (sim/cohort.mjs);
// customers acquired before the forecast add a decaying "base" of repeat
// revenue. It composes the cohort model and never changes it, nor
// world.mjs (SIM_VERSION 1): every published generator stays identical.
//
// Why not a full multi-period simulator yet: budgeting exercises need
// exact, explainable figures (each one recomputable from a table) and
// assumptions the learner can name. A deterministic composition does that.
// A versioned multi-period simulator (with noise, seasonality, stock) is
// planned for statistics and executive cases (see PROGRAM.md §7).
//
// Diminishing returns on advertising (a teaching assumption):
//   new customers(spend) = scale × (spend / 1000)^elasticity, 0 < elasticity < 1
// so doubling the budget less than doubles customers, and the marginal CAC
// (cost of the next customer) rises above the average CAC.

import { cohortWorld, cohortCurve, returnProbability, HORIZON } from "./cohort.mjs";
import { stream, triangular } from "./prng.mjs";

export const FORECAST_ID = "forecast";
export const FORECAST_VERSION = 1;
export const ELASTICITY = { min: 0.55, mode: 0.7, max: 0.85 };

export const customersFor = (spend, r) => (spend <= 0 ? 0 : r.scale * (spend / 1000) ** r.elasticity);
// Cost of one more customer at this spend level (derivative inverse).
// Limit of the model, not an economic fact: as spend → 0 the curve is
// vertical (elasticity < 1), so the marginal CAC tends to 0 — as if the
// first customer were free. Real channels have minimum budgets, set-up and
// creative costs, and a learning phase. The curve is calibrated around the
// shop's usual budget and only meant for budgets of the same order
// (VALID_RANGE × usual spend); the demo and exercises stay inside it.
export const VALID_RANGE = Object.freeze({ min: 0.2, max: 4 });
export const marginalCac = (spend, r) => (spend <= 0 ? 0 : 1000 / (r.scale * r.elasticity * (spend / 1000) ** (r.elasticity - 1)));

// A plan for one shop: unit economics from the cohort model, plus a
// response curve calibrated so that the shop's usual budget buys customers
// at its usual CAC.
export function planFor(archetype, seed, overrides = {}) {
  const cw = cohortWorld(archetype, seed, overrides.cohort ?? {});
  const p = cw.params;
  const elasticity = overrides.elasticity ?? triangular(stream(seed, "forecast.elasticity"), ELASTICITY);
  const usualSpend = overrides.usualSpend ?? 10000;
  const cac = overrides.cac ?? p.cac;
  if (!(elasticity > 0 && elasticity < 1)) throw RangeError("elasticity must be between 0 and 1");
  if (!(cac > 0 && usualSpend > 0)) throw RangeError("cac and usualSpend must be positive");
  // scale × (usualSpend/1000)^e = usualSpend / cac
  const scale = usualSpend / cac / (usualSpend / 1000) ** elasticity;
  return Object.freeze({
    model: { id: FORECAST_ID, version: FORECAST_VERSION },
    archetype,
    seed,
    cohort: cw,
    response: Object.freeze({ scale, elasticity }),
    usualSpend,
    fixedCosts: overrides.fixedCosts ?? Math.round((usualSpend * 1.5) / 500) * 500,
  });
}

// Monthly forecast. `adSpend` is one budget per month (length = months);
// `baseRevenue` is revenue expected from customers acquired before the
// forecast, per month (an assumption, often from history).
export function forecast(plan, adSpend, baseRevenue = []) {
  const months = adSpend.length;
  if (months < 1 || months > HORIZON) throw RangeError("1 to " + HORIZON + " months");
  const p = plan.cohort.params;
  const cohorts = adSpend.map((s) => customersFor(s, plan.response));
  const rows = [];
  for (let m = 0; m < months; m++) {
    const newRevenue = cohorts[m] * p.firstAov;
    let returning = 0;
    for (let c = 0; c < m; c++) returning += cohorts[c] * returnProbability(p, m - c) * p.repeatAov;
    const base = baseRevenue[m] ?? 0;
    const revenue = newRevenue + returning + base;
    const contribution = revenue * p.contributionRate;
    rows.push({
      month: m,
      adSpend: adSpend[m],
      newCustomers: cohorts[m],
      newRevenue,
      returningRevenue: returning,
      baseRevenue: base,
      revenue,
      contribution,
      contributionAfterAds: contribution - adSpend[m],
      fixedCosts: plan.fixedCosts,
      operatingProfit: contribution - adSpend[m] - plan.fixedCosts,
    });
  }
  return rows;
}

export { cohortCurve };
