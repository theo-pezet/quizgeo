// "Run a quarter" — the first dynamic business simulation (Summit phase 5).
// QUARTER_SIM_VERSION 1. Composes the existing teaching models without
// changing them: diminishing returns per channel (as sim/forecast.mjs),
// repeat purchases by cohort (sim/cohort.mjs returnProbability), seeded
// noise (sim/prng.mjs). world.mjs (SIM_VERSION 1), cohort v1, forecast v1
// and every published generator are untouched.
//
// Principles (tested):
//  - pure: step(state, decisions, seed) returns a new state; the same seed
//    and decisions always give the same quarter;
//  - common random numbers: month m's luck (demand shocks) depends only on
//    the seed and m, never on decisions — so reference strategies face the
//    same luck, and a later decision cannot change an earlier result;
//  - the hidden world (true response curves, noise) is separate from what
//    the learner observes (observe());
//  - no impossible budget, no non-finite amount: decisions are validated;
//  - losses and cash shortfalls are possible on purpose.
//
// Simplified economy (limits stated in the brief):
//  - three acquisition channels with diminishing returns and different
//    customer quality (repeat behaviour);
//  - revenue = new customers' first orders + repeat orders of customers
//    acquired in this game + a declining base of older customers;
//  - variable costs = revenue × (1 − contribution rate); 70% of them
//    (suppliers) are paid the following month — the only timing
//    difference, which is enough to separate cash from profit; no stock,
//    no VAT, no financing;
//  - fixed costs paid each month; ad spend paid in the month.

import { stream } from "./prng.mjs";
import { normalDraw } from "./stats.mjs";
import { returnProbability } from "./cohort.mjs";

export const QUARTER_SIM_ID = "quarter";
export const QUARTER_SIM_VERSION = 1;
export const MONTHS = 3;
export const CHANNELS = ["Search", "Social", "Affiliates"];
export const SUPPLIER_SHARE = 0.7; // of variable costs, paid next month

const between = (rand, lo, hi) => lo + (hi - lo) * rand();
const round = (x) => Math.round(x * 100) / 100;

// The hidden world, derived from the seed (never shown to the learner).
export function world(seed) {
  if (!Number.isInteger(seed) || seed < 1) throw RangeError("seed must be a positive whole number");
  const r = stream(seed, `quarter.v${QUARTER_SIM_VERSION}.world`);
  const channels = {
    Search: { cac: between(r, 32, 42), elasticity: between(r, 0.55, 0.7), cap: 40000, firstReturn: between(r, 0.14, 0.2), decay: 0.4 },
    Social: { cac: between(r, 36, 50), elasticity: between(r, 0.7, 0.85), cap: 50000, firstReturn: between(r, 0.07, 0.11), decay: 0.8 },
    Affiliates: { cac: between(r, 30, 40), elasticity: between(r, 0.45, 0.6), cap: 20000, firstReturn: between(r, 0.12, 0.18), decay: 0.5 },
  };
  const reference = { Search: 18000, Social: 20000, Affiliates: 6000 }; // last quarter's budgets
  for (const [name, c] of Object.entries(channels)) {
    // customers = scale × (spend/1000)^e, calibrated so that last quarter's
    // budget bought customers at about the channel's CAC.
    c.scale = reference[name] / c.cac / (reference[name] / 1000) ** c.elasticity;
  }
  return Object.freeze({
    seed,
    channels,
    reference,
    firstAov: Math.round(between(r, 62, 78)),
    repeatAov: Math.round(between(r, 55, 70)),
    contributionRate: round(between(r, 0.38, 0.44)),
    fixed: 52000,
    baseRevenue: Math.round(between(r, 150000, 175000)), // older customers, month 0
    baseDecay: 0.96,
    startCash: Math.round(between(r, 150000, 190000) / 1000) * 1000,
    budgetCap: 70000,
    noise: 0.12, // monthly demand shock per channel (log-normal, mean 1)
    objectives: { newCustomersGrowth: 10, cashFloor: 100000 },
  });
}

// Demand shock for month m (1-based in the game, ≤ 0 for history) and a
// channel: depends on the seed and m only (common random numbers).
export function shock(seed, m, channel) {
  const rand = stream(seed, `quarter.v${QUARTER_SIM_VERSION}.shock.${m}.${channel}`);
  const z = normalDraw(rand);
  const s = world(seed).noise;
  return Math.exp(s * z - (s * s) / 2);
}
export function baseShock(seed, m) {
  const rand = stream(seed, `quarter.v${QUARTER_SIM_VERSION}.base.${m}`);
  return Math.exp(0.04 * normalDraw(rand) - 0.0008);
}

export const expectedCustomers = (w, channel, spend) => (spend <= 0 ? 0 : w.channels[channel].scale * (spend / 1000) ** w.channels[channel].elasticity);

// ---------- Decisions ----------
// { budgets: { Search, Social, Affiliates } } in whole euros.
// `cash: false` (counterfactual replays only) skips the cash rule: a
// replay with other luck or another strategy may have less cash than the
// game really had; it is then flagged (result.overdraft), never refused.
export function checkDecisions(w, state, decisions, { cash = true } = {}) {
  const b = decisions?.budgets;
  if (!b || typeof b !== "object") throw RangeError("budgets are required");
  let total = 0;
  for (const ch of CHANNELS) {
    const x = b[ch];
    if (!Number.isInteger(x) || x < 0) throw RangeError(`${ch}: a whole number of euros, 0 or more`);
    if (x > w.channels[ch].cap) throw RangeError(`${ch}: at most €${w.channels[ch].cap.toLocaleString("en-GB")} a month (platform limit)`);
    total += x;
  }
  if (Object.keys(b).some((k) => !CHANNELS.includes(k))) throw RangeError("unknown channel");
  if (total > w.budgetCap) throw RangeError(`total budget at most €${w.budgetCap.toLocaleString("en-GB")} a month`);
  if (cash && total > Math.max(0, state.cash)) throw RangeError("the total budget cannot exceed the cash available at the start of the month");
  return total;
}

// ---------- State ----------
export function initialState(seed) {
  const w = world(seed);
  return Object.freeze({
    model: { id: QUARTER_SIM_ID, version: QUARTER_SIM_VERSION },
    seed,
    month: 0,
    cash: w.startCash,
    payable: Math.round(history(seed).at(-1).variableCosts * SUPPLIER_SHARE),
    cohorts: [], // { month, channel, customers }
    results: [], // one per month played
  });
}

// One month. `noise` = false gives the expected (noise-free) result of the
// same decisions: used to separate luck from decision in the debrief.
// `counterfactual` = true (debrief replays only) flags a budget above the
// cash available instead of refusing it. A played game never uses it, so
// results of recorded games are unchanged.
export function step(state, decisions, seed = state.seed, { noise = true, counterfactual = false } = {}) {
  if (state.seed !== seed) throw RangeError("this game belongs to another seed");
  if (state.month >= MONTHS) throw RangeError("the quarter is over");
  const w = world(seed);
  const total = checkDecisions(w, state, decisions, { cash: !counterfactual });
  const overdraft = counterfactual && total > Math.max(0, state.cash);
  const m = state.month + 1;
  const channels = {};
  let newRevenue = 0;
  const cohorts = [...state.cohorts];
  for (const ch of CHANNELS) {
    const spend = decisions.budgets[ch];
    const customers = Math.round(expectedCustomers(w, ch, spend) * (noise ? shock(seed, m, ch) : 1));
    channels[ch] = { spend, customers, revenue: customers * w.firstAov };
    newRevenue += customers * w.firstAov;
    cohorts.push({ month: m, channel: ch, customers });
  }
  let repeatRevenue = 0;
  for (const c of state.cohorts) {
    const p = w.channels[c.channel];
    repeatRevenue += c.customers * returnProbability({ firstReturn: p.firstReturn, decay: p.decay }, m - c.month) * w.repeatAov;
  }
  repeatRevenue = Math.round(repeatRevenue);
  const baseRevenue = Math.round(w.baseRevenue * w.baseDecay ** m * (noise ? baseShock(seed, m) : 1));
  const revenue = newRevenue + repeatRevenue + baseRevenue;
  const variableCosts = Math.round(revenue * (1 - w.contributionRate));
  const contribution = revenue - variableCosts;
  const operatingProfit = contribution - total - w.fixed;
  const paidNow = variableCosts - Math.round(variableCosts * SUPPLIER_SHARE);
  const cashIn = revenue;
  const cashOut = paidNow + state.payable + total + w.fixed;
  const cash = state.cash + cashIn - cashOut;
  const result = { month: m, budgets: { ...decisions.budgets }, channels, newCustomers: CHANNELS.reduce((s, ch) => s + channels[ch].customers, 0), newRevenue, repeatRevenue, baseRevenue, revenue, variableCosts, contribution, adSpend: total, fixed: w.fixed, operatingProfit, cashIn, cashOut, cash, payableNext: variableCosts - paidNow };
  for (const v of Object.values(result)) if (typeof v === "number" && !Number.isFinite(v)) throw RangeError("non-finite result");
  if (overdraft) result.overdraft = true;
  return Object.freeze({ ...state, month: m, cash, payable: result.payableNext, cohorts, results: [...state.results, result] });
}

// Replays a game from its decisions (the only thing stored).
export function replay(seed, decisionsList, opts) {
  let s = initialState(seed);
  for (const d of decisionsList) s = step(s, d, seed, opts);
  return s;
}

// ---------- What the learner sees ----------
// Last quarter (months −2, −1, 0) at the reference budgets, with noise.
export function history(seed) {
  const w = world(seed);
  return [-2, -1, 0].map((m) => {
    const channels = {};
    let newRevenue = 0;
    for (const ch of CHANNELS) {
      const spend = w.reference[ch];
      const customers = Math.round(expectedCustomers(w, ch, spend) * shock(seed, m, ch));
      channels[ch] = { spend, customers, revenue: customers * w.firstAov };
      newRevenue += customers * w.firstAov;
    }
    const baseRevenue = Math.round(w.baseRevenue * w.baseDecay ** m * baseShock(seed, m));
    const revenue = newRevenue + baseRevenue;
    const variableCosts = Math.round(revenue * (1 - w.contributionRate));
    const adSpend = CHANNELS.reduce((s, ch) => s + w.reference[ch], 0);
    return { month: m, channels, newCustomers: CHANNELS.reduce((s, ch) => s + channels[ch].customers, 0), revenue, variableCosts, contribution: revenue - variableCosts, adSpend, fixed: w.fixed, operatingProfit: revenue - variableCosts - adSpend - w.fixed };
  });
}
// Public facts: prices, rates, limits, objectives, history and results so
// far. Never the response curves, elasticities, return rates or shocks.
export function observe(state) {
  const w = world(state.seed);
  return {
    month: state.month,
    cash: state.cash,
    payable: state.payable,
    firstAov: w.firstAov,
    contributionRate: w.contributionRate,
    fixed: w.fixed,
    budgetCap: w.budgetCap,
    caps: Object.fromEntries(CHANNELS.map((ch) => [ch, w.channels[ch].cap])),
    objectives: w.objectives,
    history: history(state.seed),
    results: state.results,
  };
}

// ---------- Reference strategies (debrief) ----------
// Hindsight: a total shared so that the next customer costs the same in every
// channel, knowing the true curves (unavailable to the learner).
function bestSplit(w, total) {
  const marginal = (ch, x) => 1000 / (w.channels[ch].scale * w.channels[ch].elasticity * (Math.max(x, 1) / 1000) ** (w.channels[ch].elasticity - 1));
  const budgets = Object.fromEntries(CHANNELS.map((ch) => [ch, 0]));
  for (let left = total; left > 0; ) {
    // each €1k (or what is left) where the next customer is cheapest
    const step = Math.min(1000, left);
    const ch = CHANNELS.filter((c) => budgets[c] + step <= w.channels[c].cap).sort((a, b) => marginal(a, budgets[a] + step) - marginal(b, budgets[b] + step))[0];
    budgets[ch] += step;
    left -= step;
  }
  return budgets;
}

// The learner's own monthly totals, shared in hindsight: the only difference
// with the learner's quarter is the split between the channels.
export function ownTotalsBestSplit(seed, months) {
  const w = world(seed);
  return months.map((m) => ({ budgets: bestSplit(w, CHANNELS.reduce((t, ch) => t + m.budgets[ch], 0)) }));
}

// Played with the same luck as the learner (common random numbers).
export function referenceStrategies(seed) {
  const w = world(seed);
  const keep = { budgets: { ...w.reference } };
  // Aggressive: the whole monthly cap, as evenly as the platform limits allow.
  const all = { budgets: { Search: 25000, Social: 25000, Affiliates: 20000 } };
  const budgets = bestSplit(w, CHANNELS.reduce((t, ch) => t + w.reference[ch], 0));
  return [
    { id: "keep", name: "Keep last quarter's budgets", decisions: [keep, keep, keep] },
    { id: "all-in", name: "Full €70k cap each month", decisions: [all, all, all] },
    { id: "hindsight", name: "Hindsight: last quarter's total, best split", decisions: [{ budgets }, { budgets }, { budgets }] },
  ];
}

// Debrief only (uses the hidden world): contribution the customers
// acquired in this game are still expected to bring over the next
// `horizon` months after the quarter. A model estimate, not a promise —
// it shows that acquisition spend is partly an investment.
export function contributionAhead(state, horizon = 12) {
  const w = world(state.seed);
  let total = 0;
  for (const c of state.cohorts) {
    const p = w.channels[c.channel];
    for (let m = state.month + 1; m <= state.month + horizon; m++)
      total += c.customers * returnProbability({ firstReturn: p.firstReturn, decay: p.decay }, m - c.month) * w.repeatAov * w.contributionRate;
  }
  return Math.round(total);
}

// Summary of a finished (or partial) game.
export function summary(state) {
  const r = state.results;
  return {
    newCustomers: r.reduce((s, x) => s + x.newCustomers, 0),
    revenue: r.reduce((s, x) => s + x.revenue, 0),
    contribution: r.reduce((s, x) => s + x.contribution, 0),
    adSpend: r.reduce((s, x) => s + x.adSpend, 0),
    operatingProfit: r.reduce((s, x) => s + x.operatingProfit, 0),
    cash: state.cash,
    minCash: Math.min(...r.map((x) => x.cash)),
    payable: state.payable,
  };
}
