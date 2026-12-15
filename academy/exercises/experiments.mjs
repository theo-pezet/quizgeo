// Marketing Experimentation: exercise generators (Summit phase 4, slice 2).
// Statistics from academy/stats/num.mjs (checked against SciPy); every
// answer is recomputed independently in content.test.mjs. Data fictional.
// Wording rules: a p-value is never "the probability that H0 is true"; a
// non-significant result is never "proof of no effect"; significance is
// kept apart from business value.

import { rng, round2, eur, pct, plain } from "./kit.mjs";
import * as S from "../stats/num.mjs";
import { peeking } from "../sim/stats.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals === 2 ? round2(expected) : decimals ? Math.round(expected * 10 ** decimals) / 10 ** decimals : expected, decimals });
const points = (key, label, expected) => ({ key, label: label + " (percentage points)", unit: "pp", expected: round2(expected), decimals: 2 });
const near = (a, b) => Math.abs(a - b) < 0.011;
const shuffled = (r, label, options, correct = 0) => {
  const o = r.shuffle(options, correct);
  return choice(label, o.options, o.expected);
};
const Z95 = 1.96,
  Z80 = 0.8416;

// ---------- A. Design ----------

const UNITS = [
  { test: "a new price for a subscription plan", right: "Users (logged-in accounts)", why: "a person must see one price, whatever device or session" },
  { test: "two email subject lines", right: "Recipients", why: "each recipient receives one email" },
  { test: "a redesigned checkout", right: "Users (logged-in accounts)", why: "a customer may come back several times before buying" },
  { test: "a regional TV campaign", right: "Regions", why: "people in a region cannot be split: contamination between neighbours" },
];
export function experimentalUnit(seed) {
  const r = rng("exp.unit", seed);
  const u = r.pick(UNITS);
  const users = r.step(20000, 80000, 1000);
  const sessions = Math.round(users * r.pick([1.4, 1.8, 2.3, 2.9]));
  const pageviews = Math.round(sessions * r.pick([3, 4, 5]));
  const others = ["Sessions", "Page views", "Users (logged-in accounts)", "Recipients", "Regions"].filter((x) => x !== u.right);
  const o = r.shuffle([u.right, ...others.slice(0, 3)], 0);
  return {
    id: `exp.unit@1-${seed}`,
    raw: { users, sessions, pageviews, right: u.right, options: o.options },
    context: `You are planning to test ${u.test}. Last month: ${plain(users)} users, ${plain(sessions)} sessions, ${plain(pageviews)} page views.`,
    data: [
      { label: "Users", value: plain(users) },
      { label: "Sessions", value: plain(sessions) },
      { label: "Page views", value: plain(pageviews) },
    ],
    question: "How many sessions does a user have on average? Which experimental unit should be randomised?",
    fields: [number("spu", "Sessions per user", sessions / users), choice("Unit to randomise", o.options, o.expected)],
    hints: ["If one user can land in both groups, the groups are no longer independent.", "Sessions per user = sessions ÷ users. Randomise the unit that receives one version for the whole test.", `${plain(sessions)} ÷ ${plain(users)} = ${plain(sessions / users)}; unit: ${u.right}`],
    steps: [`${plain(sessions)} ÷ ${plain(users)} = ${plain(sessions / users)} sessions per user`, `Unit: ${u.right} — ${u.why}.`, "Analyse at the same level you randomised: counting sessions when users were randomised treats repeat visits as independent and makes results look more certain than they are."],
    takeaway: "Choose the unit first (user, recipient, region), then count and analyse in that unit.",
  };
}

export function allocation(seed) {
  const r = rng("exp.allocation", seed);
  const daily = r.step(4000, 20000, 500);
  const share = r.pick([50, 20, 10]); // % in treatment
  const days = r.pick([14, 21, 28]);
  const treat = Math.round((daily * days * share) / 100);
  return {
    id: `exp.allocation@1-${seed}`,
    raw: { daily, share, days },
    context: `A test runs ${days} days on ${plain(daily)} new users a day. ${pct(share)} are assigned at random to the treatment, the rest to control.`,
    data: [
      { label: "New users per day", value: plain(daily) },
      { label: "Treatment share", value: pct(share) },
      { label: "Duration (days)", value: plain(days) },
    ],
    question: "How many users will each group have? Why assign them at random rather than letting marketing choose?",
    fields: [number("treat", "Treatment users", treat, 0), number("control", "Control users", daily * days - treat, 0), shuffled(r, "Why random?", ["So that the groups differ only by chance and by the treatment, not by who chose them", "To make the groups the same size", "Because it is faster"])],
    hints: ["Total users × share.", "Treatment = daily × days × share; control = total − treatment.", `${plain(daily * days)} users: ${plain(treat)} treatment, ${plain(daily * days - treat)} control`],
    steps: [`Total: ${plain(daily)} × ${days} = ${plain(daily * days)}`, `Treatment: × ${pct(share)} = ${plain(treat)}; control: ${plain(daily * days - treat)}`, "Randomisation balances everything else — known or unknown — on average. Hand-picked groups mix the treatment with whatever guided the choice."],
    takeaway: "Unequal splits are fine (they limit risk) but cost power: the smaller group sets the precision.",
  };
}

export function lift(seed) {
  const r = rng("exp.lift", seed);
  const n1 = r.step(4000, 20000, 500),
    n2 = n1 + r.step(-300, 300, 50);
  const p1 = r.pick([0.02, 0.03, 0.04, 0.05]);
  const k1 = Math.round(n1 * p1),
    k2 = Math.round(n2 * p1 * r.pick([0.95, 1.08, 1.12, 1.2]));
  const a = k1 / n1,
    b = k2 / n2;
  return {
    id: `exp.lift@1-${seed}`,
    raw: { k1, n1, k2, n2 },
    context: "A product-page test (users randomised):",
    data: [],
    table: { caption: "Results", columns: ["Group", "Users", "Conversions"], rows: [["Control", plain(n1), plain(k1)], ["Treatment", plain(n2), plain(k2)]] },
    question: "Compute both conversion rates, the absolute lift (percentage points) and the relative lift (%).",
    fields: [percent("a", "Control rate", 100 * a), percent("b", "Treatment rate", 100 * b), points("abs", "Absolute lift", 100 * (b - a)), percent("rel", "Relative lift", 100 * (b / a - 1))],
    hints: ["Rates first; then their difference, and the difference as a share of the control rate.", "Absolute lift = treatment − control (points); relative lift = (treatment ÷ control − 1) × 100.", `${pct(100 * a)} → ${pct(100 * b)}: ${plain(100 * (b - a))} points, ${pct(100 * (b / a - 1))}`],
    steps: [`Control: ${plain(k1)} ÷ ${plain(n1)} = ${pct(100 * a)}; treatment: ${plain(k2)} ÷ ${plain(n2)} = ${pct(100 * b)}`, `Absolute: ${plain(100 * (b - a))} points; relative: ${pct(100 * (b / a - 1))}`],
    diagnose: (k, v) => (k === "rel" && near(v, 100 * (b - a)) ? "That is the absolute lift. Relative = absolute ÷ control rate." : null),
    takeaway: "Report both: “+0.5 points (+12%)”. A big relative lift on a tiny base rate can be worth little; check the absolute one.",
  };
}

export function guardrail(seed) {
  const r = rng("exp.guardrail", seed);
  const conv1 = r.pick([3, 3.5, 4]),
    conv2 = round2(conv1 * r.pick([1.06, 1.1, 1.15]));
  const ret1 = r.pick([8, 10, 12]),
    ret2 = round2(ret1 + r.pick([0.2, 2.5, 4]));
  const limit = 1; // tolerated rise in return rate, in points
  return {
    id: `exp.guardrail@1-${seed}`,
    raw: { conv1, conv2, ret1, ret2, limit },
    context: `A “buy now, decide later” option is tested. Primary metric: conversion rate. Guardrail metric, set before the test: the return rate must not rise by more than ${limit} point.`,
    data: [],
    table: { caption: "Results", columns: ["Metric", "Control", "Treatment"], rows: [["Conversion rate (primary)", pct(conv1), pct(conv2)], ["Return rate (guardrail)", pct(ret1), pct(ret2)]] },
    question: "What are the changes in conversion and in return rate (points)? Can the change be shipped as is?",
    fields: [points("conv", "Conversion change", conv2 - conv1), points("ret", "Return-rate change", ret2 - ret1), choice("Ship as is?", ["Yes: the guardrail holds", "No: the guardrail is breached; investigate before shipping"], ret2 - ret1 > limit ? 1 : 0)],
    hints: ["The primary metric decides if it works; the guardrail, if it harms something else.", "Change = treatment − control, in points, for each metric; compare the return-rate change with the limit.", `Conversion ${plain(conv2 - conv1)} points; returns ${plain(ret2 - ret1)} points vs limit ${limit}`],
    steps: [`Conversion: ${pct(conv2)} − ${pct(conv1)} = ${plain(conv2 - conv1)} points`, `Returns: ${pct(ret2)} − ${pct(ret1)} = ${plain(ret2 - ret1)} points ${ret2 - ret1 > limit ? "> " + limit + ": breached" : "≤ " + limit + ": holds"}`],
    takeaway: "Guardrails are chosen before the test so that a winning primary metric cannot hide damage elsewhere (returns, unsubscribes, margin, load time).",
  };
}

export function mdeApprox(seed) {
  const r = rng("exp.mde", seed);
  const p = r.pick([0.02, 0.03, 0.05, 0.1]);
  const n = r.pick([2000, 5000, 10000, 20000]);
  const mde = (Z95 + Z80) * Math.sqrt((2 * p * (1 - p)) / n);
  return {
    id: `exp.mde@1-${seed}`,
    raw: { p, n },
    context: `Planned test: baseline conversion ${pct(100 * p)}, ${plain(n)} users per group, 5% significance (two-sided) and 80% power. Use the approximation MDE ≈ (1.96 + 0.84) × √(2p(1 − p) ÷ n).`,
    data: [
      { label: "Baseline rate p", value: pct(100 * p) },
      { label: "Users per group n", value: plain(n) },
    ],
    question: "What is the minimum detectable effect, in points and relative to the baseline? Would a +5% relative lift be reliably detected?",
    fields: [points("mde", "MDE (absolute)", 100 * mde), percent("rel", "MDE (relative)", (100 * mde) / p), choice("+5% relative reliably detected?", ["Yes", "No: smaller than the MDE, the test would often miss it"], 0.05 * p >= mde ? 0 : 1)],
    hints: ["The MDE is the smallest true effect the test has an 80% chance to detect.", "MDE ≈ 2.8 × √(2p(1 − p) ÷ n); relative = MDE ÷ p.", `2.8 × √(2 × ${plain(p)} × ${plain(1 - p)} ÷ ${plain(n)}) = ${plain(100 * mde)} points = ${pct((100 * mde) / p)} of the baseline`],
    steps: [`√(2 × ${plain(p)} × ${plain(1 - p)} ÷ ${plain(n)}) = ${plain(Math.sqrt((2 * p * (1 - p)) / n), 5)}`, `× 2.8 = ${plain(100 * mde)} points (${pct((100 * mde) / p)} relative)`, `A +5% relative lift is ${plain(5 * p)} points: ${0.05 * p >= mde ? "above" : "below"} the MDE.`],
    takeaway: "Compute the MDE before testing. If the effects you care about are below it, the test cannot answer your question: get more traffic, a bigger change, or a different metric.",
  };
}

export function duration(seed) {
  const r = rng("exp.duration", seed);
  const need = r.step(8000, 40000, 500);
  const daily = r.step(1500, 6000, 100);
  const raw = Math.ceil((2 * need) / daily);
  const weeks = Math.ceil(raw / 7) * 7;
  return {
    id: `exp.duration@1-${seed}`,
    raw: { need, daily },
    context: `The sample size calculation asks for ${plain(need)} users per group (two groups). The page receives ${plain(daily)} eligible users a day.`,
    data: [
      { label: "Users needed per group", value: plain(need) },
      { label: "Eligible users per day", value: plain(daily) },
    ],
    question: "How many days are needed (round up), and how long should the test run if you keep whole weeks? What is the stopping rule?",
    fields: [number("days", "Days needed", raw, 0), number("weeks", "Days, in whole weeks", weeks, 0), shuffled(r, "Stopping rule", ["Fix the duration in advance and analyse once at the end", "Stop as soon as the result is significant", "Stop when the manager is convinced"])],
    hints: ["Both groups together need 2 × the per-group size.", "Days = 2 × n ÷ daily users, rounded up; then round up to a multiple of 7.", `2 × ${plain(need)} ÷ ${plain(daily)} = ${plain((2 * need) / daily)} → ${raw} days → ${weeks} days`],
    steps: [`2 × ${plain(need)} ÷ ${plain(daily)} = ${plain((2 * need) / daily)} → ${raw} days`, `Whole weeks: ${weeks} days, so each weekday is equally represented`, "Decide the duration before starting; looking repeatedly and stopping at the first significant result inflates false positives (lesson “Peeking”)."],
    takeaway: "Run full weeks: Monday shoppers are not Saturday shoppers.",
  };
}

// ---------- B. Reading ----------

export function pValues(seed) {
  const r = rng("exp.pvalues", seed);
  const ps = Array.from({ length: 6 }, () => r.pick([0.001, 0.012, 0.03, 0.049, 0.051, 0.08, 0.2, 0.47, 0.9]));
  const sig = ps.filter((p) => p < 0.05).length;
  return {
    id: `exp.pvalues@1-${seed}`,
    raw: { ps },
    context: "Six independent tests, each pre-registered with α = 5% (two-sided):",
    data: ps.map((p, i) => ({ label: `Test ${i + 1}`, value: "p = " + plain(p, 3) })),
    question: "How many are statistically significant at 5%? What does a p-value of 0.03 mean?",
    fields: [number("sig", "Significant tests", sig, 0), shuffled(r, "p = 0.03 means", ["If there were no true difference, data at least this extreme would occur about 3% of the time", "There is a 3% probability that there is no difference", "There is a 97% probability that the treatment works", "The effect is 3%"])],
    hints: ["Significant at 5%: p below 0.05.", "Count the p-values below 0.05. The p-value is computed assuming no difference (H0).", `${ps.map((p) => plain(p, 3)).join(", ")} → ${sig} below 0.05`],
    steps: [`p-values below 0.05: ${ps.filter((p) => p < 0.05).map((p) => plain(p, 3)).join(", ") || "none"} → ${sig}`, "A p-value is a statement about the data assuming H0, not about the probability of H0. 0.049 and 0.051 are practically the same evidence."],
    takeaway: "Significance is a threshold on a continuous measure of surprise. Report the effect and its interval, not only “significant or not”.",
  };
}

export function falsePositives(seed) {
  const r = rng("exp.false-positives", seed);
  const k = r.pick([10, 15, 20, 25, 30, 40, 50]);
  const a = r.pick([0.01, 0.05, 0.1]);
  return {
    id: `exp.false-positives@1-${seed}`,
    raw: { k, a },
    context: `A team runs ${k} A/A tests (both groups get the same experience, so there is no true difference) at α = ${pct(100 * a)}.`,
    data: [
      { label: "A/A tests", value: plain(k) },
      { label: "Significance level α", value: pct(100 * a) },
    ],
    question: "How many “significant” results should they expect, and what is the probability of at least one?",
    fields: [number("expected", "Expected significant results", k * a), percent("atLeast", "P(at least one)", 100 * (1 - (1 - a) ** k))],
    hints: ["With no true difference, each test is a false positive with probability α.", `Expected = ${k} × α; P(at least one) = 1 − (1 − α)^${k}.`, `${k} × ${plain(a)} = ${plain(k * a)}; 1 − ${plain(1 - a)}^${k} = ${pct(100 * (1 - (1 - a) ** k))}`],
    steps: [`Expected: ${k} × ${plain(a)} = ${plain(k * a)}`, `P(at least one) = 1 − ${plain(1 - a)}^${k} = ${pct(100 * (1 - (1 - a) ** k))}`, "A type I error (false positive) is declaring a difference that does not exist; α is its rate per test."],
    diagnose: (key, v) => (key === "atLeast" && near(v, 100 * k * a) ? "Probabilities of “at least one” do not add up: use 1 − (1 − α)^k." : null),
    takeaway: "Run enough tests and some will “win” by chance. That is why tests are planned, and why A/A tests are a good health check.",
  };
}

export function zTest(seed) {
  const r = rng("exp.ztest", seed);
  const n = r.step(3000, 15000, 500);
  const p1 = r.pick([0.03, 0.04, 0.05, 0.08]);
  const k1 = Math.round(n * p1),
    k2 = Math.round(n * p1 * r.pick([1, 1.05, 1.1, 1.18, 1.25]));
  const t = S.twoPropZTest(k1, n, k2, n);
  return {
    id: `exp.ztest@1-${seed}`,
    raw: { k1, k2, n },
    context: "A/B test, users randomised, the duration fixed in advance:",
    data: [],
    table: { caption: "Results", columns: ["Group", "Users", "Conversions"], rows: [["Control", plain(n), plain(k1)], ["Treatment", plain(n), plain(k2)]] },
    question: "Compute the pooled rate, the standard error of the difference, and z. Is the difference significant at 5% (two-sided, |z| > 1.96)?",
    fields: [percent("pooled", "Pooled rate", 100 * t.pooled), points("se", "Standard error of the difference", 100 * t.se), number("z", "z", t.z), choice("Significant at 5%?", ["Yes", "No"], Math.abs(t.z) > Z95 ? 0 : 1)],
    hints: [
      "Under H0 both groups share one rate: pool the conversions.",
      "Pooled p = (k1 + k2) ÷ (n1 + n2); SE = √(p(1 − p)(1/n1 + 1/n2)); z = (rate2 − rate1) ÷ SE.",
      `Pooled ${pct(100 * t.pooled)}; SE ${plain(100 * t.se, 3)} points; z = ${plain(100 * t.diff, 3)} ÷ ${plain(100 * t.se, 3)} = ${plain(t.z)}`,
    ],
    steps: [`Pooled: (${plain(k1)} + ${plain(k2)}) ÷ ${plain(2 * n)} = ${pct(100 * t.pooled)}`, `SE = √(${plain(t.pooled, 4)} × ${plain(1 - t.pooled, 4)} × 2 ÷ ${plain(n)}) = ${plain(100 * t.se, 3)} points`, `z = ${plain(100 * t.diff, 3)} ÷ ${plain(100 * t.se, 3)} = ${plain(t.z)} → two-sided p = ${plain(t.pValue, 4)}`, Math.abs(t.z) > Z95 ? "Significant at 5%: the data would be surprising if there were no difference." : "Not significant: the data are compatible with no difference — and with a real effect too small for this test to see. Not significant ≠ no effect."],
    takeaway: "Conditions: random assignment, independent units, at least about 10 conversions and 10 non-conversions per group. Otherwise, use Fisher's exact test.",
  };
}

export function newcombe(seed) {
  const r = rng("exp.newcombe", seed);
  const n1 = r.step(300, 1500, 50),
    n2 = r.step(300, 1500, 50);
  const k1 = Math.round(n1 * r.pick([0.04, 0.06, 0.08])),
    k2 = Math.round(n2 * r.pick([0.05, 0.07, 0.09, 0.11]));
  const a = S.wilsonInterval(k1, n1),
    b = S.wilsonInterval(k2, n2),
    ci = S.newcombeInterval(k1, n1, k2, n2);
  const f = (x) => pct(100 * x, 3);
  return {
    id: `exp.newcombe@1-${seed}`,
    raw: { k1, n1, k2, n2, a: [a.low, a.high], b: [b.low, b.high] },
    context: "To give a range for the difference, combine each group's Wilson interval (Newcombe's method).",
    data: [],
    table: { caption: "Each group's rate and 95% Wilson interval", columns: ["Group", "Conversions / users", "Rate", "Wilson low", "Wilson high"], rows: [["Control", `${k1} / ${n1}`, f(a.p), f(a.low), f(a.high)], ["Treatment", `${k2} / ${n2}`, f(b.p), f(b.low), f(b.high)]] },
    question: "Compute the 95% interval for the difference (treatment − control) in points. Does it include 0?",
    fields: [points("low", "Lower bound", 100 * ci.low), points("high", "Upper bound", 100 * ci.high), choice("Includes 0?", ["Yes: no difference is among the plausible values", "No: all plausible differences are on one side of 0"], ci.low <= 0 && ci.high >= 0 ? 0 : 1)],
    hints: [
      "Start from the observed difference d = treatment − control; each bound adds the uncertainty of both groups in the relevant direction.",
      "Low = d − √((p₂ − l₂)² + (u₁ − p₁)²); High = d + √((u₂ − p₂)² + (p₁ − l₁)²), with (l, u) each group's Wilson bounds.",
      `d = ${plain(100 * ci.diff, 3)} points → ${plain(100 * ci.low)} to ${plain(100 * ci.high)} points`,
    ],
    steps: [`d = ${f(b.p)} − ${f(a.p)} = ${plain(100 * ci.diff, 3)} points`, `Low: d − √((${f(b.p)} − ${f(b.low)})² + (${f(a.high)} − ${f(a.p)})²) = ${plain(100 * ci.low)} points`, `High: d + √((${f(b.high)} − ${f(b.p)})² + (${f(a.p)} − ${f(a.low)})²) = ${plain(100 * ci.high)} points`],
    takeaway: "An interval answers the business question better than a p-value: how big could the effect plausibly be, at worst and at best?",
  };
}

export function sampleSize(seed) {
  const r = rng("exp.n", seed);
  const p1 = r.pick([0.02, 0.04, 0.05, 0.1]);
  const relLift = r.pick([10, 15, 20, 30]);
  const p2 = p1 * (1 + relLift / 100);
  const pbar = (p1 + p2) / 2;
  const n = Math.ceil(((Z95 * Math.sqrt(2 * pbar * (1 - pbar)) + Z80 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2) / (p2 - p1) ** 2 - 1e-9);
  return {
    id: `exp.n@1-${seed}`,
    raw: { p1, relLift },
    context: `Before a test: baseline ${pct(100 * p1)}; the smallest lift worth detecting is +${relLift}% relative. Target: 5% significance (z = 1.96), 80% power (z = 0.8416).`,
    data: [
      { label: "Baseline p₁", value: pct(100 * p1) },
      { label: "Target p₂", value: pct(100 * p2, 3) },
    ],
    question: "How many users per group are needed (round up)? With 10% less lift to detect, would you need more or fewer?",
    fields: [number("n", "Users per group", n, 0), choice("Smaller lift to detect", ["More users", "Fewer users", "The same"], 0)],
    hints: ["n = (1.96·√(2p̄(1 − p̄)) + 0.8416·√(p₁(1 − p₁) + p₂(1 − p₂)))² ÷ (p₂ − p₁)², with p̄ the average of p₁ and p₂.", "Work step by step: p̄, the two square roots, the sum, its square, then divide.", `p̄ = ${plain(pbar, 5)}; n = ${plain(n)}`],
    steps: [`p₂ = ${plain(p2, 5)}; p̄ = ${plain(pbar, 5)}`, `Numerator: (1.96 × ${plain(Math.sqrt(2 * pbar * (1 - pbar)), 5)} + 0.8416 × ${plain(Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 5)})²`, `÷ (${plain(p2 - p1, 5)})² → ${plain(n)} users per group`, "Halving the lift multiplies the sample by about 4."],
    takeaway: "Sample size is decided before the test from the effect worth detecting — not from the effect you hope to see, nor afterwards from the effect observed.",
  };
}

export function powerRead(seed) {
  const r = rng("exp.power-read", seed);
  const tests = r.pick([10, 20, 40]);
  const power = r.pick([0.3, 0.5, 0.8]);
  return {
    id: `exp.power-read@1-${seed}`,
    raw: { tests, power },
    context: `A team ran ${tests} tests last year, each designed with ${pct(100 * power)} power for the effect it targeted. Suppose every one of those changes truly had exactly that effect.`,
    data: [
      { label: "Tests", value: plain(tests) },
      { label: "Planned power", value: pct(100 * power) },
    ],
    question: "How many would you expect to come out significant, and how many real effects missed (type II errors)? After a non-significant test, what does “observed power” computed from the observed effect add?",
    fields: [number("hits", "Expected significant", tests * power), number("misses", "Expected missed", tests * (1 - power)), shuffled(r, "Post-hoc “observed power”", ["Nothing new: it is a re-expression of the p-value, not extra evidence", "It proves there was no effect", "It shows the test was well designed"])],
    hints: ["Power = probability of detecting a true effect of the planned size.", "Expected significant = tests × power; missed = tests × (1 − power).", `${tests} × ${plain(power)} = ${plain(tests * power)}; ${plain(tests * (1 - power))} missed`],
    steps: [`Significant: ${tests} × ${plain(power)} = ${plain(tests * power)}`, `Missed (type II): ${plain(tests * (1 - power))}`, "Power belongs to the design, computed before the test. “Observed power” from the observed effect only restates the p-value; it cannot rescue or confirm a result."],
    takeaway: "Low-powered programmes miss most real improvements — and the few “wins” they find tend to exaggerate the effect.",
  };
}

export function fisher(seed) {
  const r = rng("exp.fisher", seed);
  const n1 = r.int(12, 20),
    n2 = r.int(12, 20);
  const k1 = r.int(1, 4),
    k2 = r.int(4, 9);
  const N = n1 + n2,
    c = k1 + k2;
  const lo = Math.max(0, n2 + c - N),
    hi = Math.min(n2, c);
  const support = [];
  for (let x = lo; x <= hi; x++) support.push([x, S.hyperPmf(x, N, n2, c)]);
  const obs = S.hyperPmf(k2, N, n2, c);
  const shown = support.map(([x, q]) => [x, Math.round(q * 1e6) / 1e6]);
  const obsShown = shown.find(([x]) => x === k2)[1];
  const pShown = shown.filter(([, q]) => q <= obsShown).reduce((s, [, q]) => s + q, 0);
  return {
    id: `exp.fisher@1-${seed}`,
    raw: { k1, n1, k2, n2, shown },
    context: `A B2B landing page test with very few visitors: control ${k1}/${n1} sign-ups, treatment ${k2}/${n2}. Too few for the z-test. Fisher's exact test keeps the totals fixed (${c} sign-ups among ${N} visitors) and lists how likely each split would be if the page made no difference (hypergeometric).`,
    data: [],
    table: { caption: `If no difference: probability that the treatment group gets x of the ${c} sign-ups`, columns: ["x (treatment sign-ups)", "Probability"], rows: shown.map(([x, q]) => [String(x) + (x === k2 ? " (observed)" : ""), plain(q, 6)]) },
    question: "What is the probability of the observed split, and the two-sided p-value (sum of the probabilities of all splits no more likely than the observed one)?",
    fields: [number("obs", "P(observed split)", obsShown, 4), number("p", "Two-sided p-value", pShown, 4)],
    hints: ["Find the observed row, then add every row whose probability is at most that value (both tails).", "Two-sided p = Σ P(x) over all x with P(x) ≤ P(observed).", `P(observed) = ${plain(obsShown, 6)}; p = ${plain(pShown, 4)}`],
    steps: [`Observed: x = ${k2}, probability ${plain(obsShown, 6)}`, `Rows with probability ≤ ${plain(obsShown, 6)}: ${shown.filter(([, q]) => q <= obsShown).map(([x]) => x).join(", ")}`, `p = ${plain(pShown, 4)} (exact value ${plain(S.fisherExact(k1, n1, k2, n2).pValue, 4)})`, "This “sum of less likely tables” rule is the two-sided convention used by R and SciPy; other conventions exist (doubling one tail) and can differ slightly."],
    takeaway: "With small counts, exact tests avoid the normal approximation — but cannot create precision: tiny tests can only detect huge effects.",
  };
}

export function whichTest(seed) {
  const r = rng("exp.which-test", seed);
  const small = r.chance(0.5);
  const n1 = small ? r.int(20, 60) : r.step(2000, 9000, 500),
    n2 = small ? r.int(20, 60) : r.step(2000, 9000, 500);
  const k1 = Math.max(1, Math.round(n1 * r.pick([0.04, 0.06, 0.1]))),
    k2 = Math.max(1, Math.round(n2 * r.pick([0.05, 0.08, 0.12])));
  const cells = [k1, n1 - k1, k2, n2 - k2];
  const ok = cells.every((x) => x >= 10);
  return {
    id: `exp.which-test@1-${seed}`,
    raw: { cells },
    context: "Before analysing, check the counts:",
    data: [],
    table: { caption: "Results", columns: ["Group", "Converted", "Did not convert"], rows: [["Control", plain(k1), plain(n1 - k1)], ["Treatment", plain(k2), plain(n2 - k2)]] },
    question: "What is the smallest of the four counts? Which test fits?",
    fields: [number("min", "Smallest count", Math.min(...cells), 0), choice("Test", ["Two-proportion z-test (every count ≥ 10)", "Fisher's exact test (some counts below 10)"], ok ? 0 : 1)],
    hints: ["The z-test relies on a normal approximation that needs enough conversions and non-conversions in each group.", "Common rule: every one of the four counts at least 10 for the z-test; otherwise Fisher.", `Smallest count: ${Math.min(...cells)} → ${ok ? "z-test" : "Fisher"}`],
    steps: [`Counts: ${cells.map((x) => plain(x)).join(", ")}; smallest ${Math.min(...cells)}`, ok ? "All at least 10: the z-test's approximation is reasonable." : "Below 10: use Fisher's exact test (and expect little power)."],
    takeaway: "Check the conditions before choosing the method, and write which method you used.",
  };
}

export function businessValue(seed) {
  const r = rng("exp.value", seed);
  const visitors = r.step(100000, 600000, 10000); // per month
  const low = r.pick([-0.1, 0.02, 0.05]),
    mid = low + r.pick([0.15, 0.2, 0.3]),
    high = mid + (mid - low);
  const value = r.pick([20, 30, 45]); // contribution per extra conversion
  const cost = r.step(20000, 150000, 5000); // first-year cost
  const annual = (lift) => (visitors * 12 * lift * value) / 100;
  return {
    id: `exp.value@1-${seed}`,
    raw: { visitors, low, mid, high, value, cost },
    context: `A test estimated the conversion lift at +${plain(mid)} points (95% interval ${plain(low)} to ${plain(high)} points). Deploying costs ${eur(cost)} in the first year (development, licence). Each extra conversion brings ${eur(value)} of contribution.`,
    data: [
      { label: "Visitors per month", value: plain(visitors) },
      { label: "Contribution per extra conversion", value: eur(value) },
      { label: "First-year cost", value: eur(cost) },
    ],
    question: "What first-year contribution does the lift bring at the low end, the estimate and the high end of the interval? What is the net gain at the estimate?",
    fields: [money("gLow", "Gain at the low end", annual(low)), money("gMid", "Gain at the estimate", annual(mid)), money("gHigh", "Gain at the high end", annual(high)), money("net", "Net gain at the estimate", annual(mid) - cost)],
    hints: ["Extra conversions per year = visitors × 12 × lift (as a share).", "Gain = visitors × 12 × lift ÷ 100 × contribution; net = gain − cost.", `Low ${eur(annual(low))}, estimate ${eur(annual(mid))}, high ${eur(annual(high))}; net ${eur(annual(mid) - cost)}`],
    steps: [`Per point of lift: ${plain(visitors * 12)} × 1% × ${eur(value)} = ${eur(annual(1))}`, `Low ${eur(annual(low))}; estimate ${eur(annual(mid))}; high ${eur(annual(high))}`, `Net at the estimate: ${eur(annual(mid))} − ${eur(cost)} = ${eur(annual(mid) - cost)}${annual(low) < cost ? "; at the low end the cost is not covered" : ""}`],
    takeaway: "Translate the whole interval into money. A decision that is right only at the optimistic end needs a reason (strategy, learning) — or more data.",
  };
}

export function significantSmall(seed) {
  const r = rng("exp.small-win", seed);
  const n = r.step(400000, 1200000, 50000);
  const p1 = r.pick([0.02, 0.03]);
  const k1 = Math.round(n * p1),
    k2 = Math.round(n * p1 * r.pick([1.02, 1.025, 1.03]));
  const t = S.twoPropZTest(k1, n, k2, n);
  const value = r.pick([4, 6, 8]);
  const cost = r.step(80000, 200000, 10000);
  const monthly = r.step(300000, 900000, 50000);
  const gain = (monthly * 12 * t.diff * value) ;
  return {
    id: `exp.small-win@1-${seed}`,
    raw: { k1, k2, n, value, cost, monthly },
    context: `A huge test of a new search ranking: ${plain(n)} users per group. The change costs ${eur(cost)} a year to run (computing, licence). Each extra conversion is worth ${eur(value)} of contribution; ${plain(monthly)} users a month would see it.`,
    data: [],
    table: { caption: "Results", columns: ["Group", "Users", "Conversions"], rows: [["Control", plain(n), plain(k1)], ["Treatment", plain(n), plain(k2)]] },
    question: "What is the relative lift and its p-value's verdict (|z| > 1.96)? What yearly contribution does it bring, and is it worth its cost?",
    fields: [percent("rel", "Relative lift", 100 * (k2 / k1 - 1)), { ...choice("Significant at 5%?", ["Yes", "No"], Math.abs(t.z) > Z95 ? 0 : 1), key: "sig" }, money("gain", "Yearly contribution", gain), { ...choice("Worth the cost?", ["Yes", "No"], gain > cost ? 0 : 1), key: "worth" }],
    hints: ["With a million users, tiny differences become significant.", "Relative lift = k2 ÷ k1 − 1; gain = monthly users × 12 × absolute lift × value.", `z = ${plain(t.z)}; gain ${eur(gain)} vs cost ${eur(cost)}`],
    steps: [`Relative lift: ${pct(100 * (k2 / k1 - 1))}; absolute ${plain(100 * t.diff, 3)} points; z = ${plain(t.z)}`, `Gain: ${plain(monthly * 12)} × ${plain(t.diff, 5)} × ${eur(value)} = ${eur(gain)} vs cost ${eur(cost)}`, gain > cost ? "Worth it — and the significance makes the estimate reliable." : "Statistically significant, economically not worth it."],
    takeaway: "Statistical significance says the effect is probably not zero; it says nothing about whether it is big enough to matter.",
  };
}

// ---------- C. When tests go wrong ----------

export function multiple(seed) {
  const r = rng("exp.multiple", seed);
  const k = r.pick([3, 4, 5, 6, 8, 10, 12, 20]);
  const a = r.pick([0.05, 0.1]);
  return {
    id: `exp.multiple@1-${seed}`,
    raw: { k, a },
    context: `A test compares ${k} variants against the control (or ${k} metrics), each at α = ${pct(100 * a)}, with no true difference anywhere.`,
    data: [{ label: "Comparisons", value: plain(k) }],
    question: "What is the probability of at least one false positive? With Bonferroni's correction, what threshold should each comparison use?",
    fields: [percent("fwer", "P(at least one false positive)", 100 * (1 - (1 - a) ** k)), percent("bonf", "Bonferroni threshold per comparison", (100 * a) / k)],
    hints: ["Each comparison is another chance to be fooled.", `P = 1 − ${plain(1 - a)}^${k}; Bonferroni: α ÷ ${k}.`, `${pct(100 * (1 - (1 - a) ** k))}; ${pct((100 * a) / k)}`],
    steps: [`1 − ${plain(1 - a)}^${k} = ${pct(100 * (1 - (1 - a) ** k))}`, `Bonferroni: ${pct(100 * a)} ÷ ${k} = ${pct((100 * a) / k)} per comparison (simple, conservative)`, "Better still: choose one primary metric before the test, and treat the rest as exploratory."],
    takeaway: "The more you compare, the more “winners” chance gives you. Decide what counts before looking.",
  };
}

export function peekingRead(seed) {
  const r = rng("exp.peek", seed);
  const looks = [1, 5, 10, 20];
  // 100 runs × 1,000 users per group per setting: small enough to stay fast,
  // large enough to show the inflation.
  const rates = looks.map((l) => Math.round(1000 * peeking(seed, 0.1, 1000, l, 100).anyLook) / 10);
  return {
    id: `exp.peek@1-${seed}`,
    raw: { rates },
    simulated: true,
    context: "Simulated A/A tests (no true difference; 100 runs per row, 1,000 users per group, 10% conversion). The analyst checks the p-value after every batch and stops at the first p < 0.05. Without peeking, about 5% of A/A tests would be “significant”.",
    data: [],
    table: { caption: "Share of A/A tests declared “significant”", columns: ["Looks during the test", "False positives"], rows: looks.map((l, i) => [String(l), pct(rates[i], 1)]) },
    question: "How many times the nominal 5% is the false-positive rate with 20 looks? What fixes it?",
    fields: [number("ratio", "False positives with 20 looks ÷ 5%", rates[3] / 5), shuffled(r, "Fix", ["Fix the sample size in advance, or use a sequential method designed for repeated looks", "Look more often", "Lower the sample size"])],
    hints: ["Each look is another chance for noise to cross the line.", "Ratio = rate with 20 looks ÷ 5%.", `${pct(rates[3], 1)} ÷ 5% = ${plain(rates[3] / 5)}`],
    steps: [`${pct(rates[3], 1)} ÷ 5% = ${plain(rates[3] / 5)} (with 1 look the simulation gave ${pct(rates[0], 1)}, close to 5% as expected; 100 runs leave a few points of noise)`, "Stopping at the first significant look turns a 5% error rate into several times that. Sequential tests (e.g. alpha-spending) allow early stopping with a controlled error rate."],
    takeaway: "Watching a dashboard is fine; acting on it before the planned end is not, unless the method was built for it.",
  };
}

export function srm(seed) {
  const r = rng("exp.srm", seed);
  const N = r.step(20000, 200000, 1000);
  const shift = r.pick([0, 0.002, 0.01, 0.02]);
  const n1 = Math.round(N * (0.5 + shift)),
    n2 = N - n1;
  const t = S.srmTest(n1, n2);
  return {
    id: `exp.srm@1-${seed}`,
    raw: { n1, n2 },
    context: "An email test planned a 50/50 random split. Users counted in each group:",
    data: [
      { label: "Control", value: plain(n1) },
      { label: "Treatment", value: plain(n2) },
    ],
    question: "Compute the χ² statistic against a 50/50 split. With 1 degree of freedom, χ² > 3.84 means p < 0.05 and χ² > 10.83 means p < 0.001. Is there a sample ratio mismatch?",
    fields: [number("chi2", "χ²", t.chi2), choice("Sample ratio mismatch?", ["Yes: the split is very unlikely under a working 50/50 assignment; investigate before reading results", "No: the split is compatible with chance"], t.chi2 > 10.83 ? 0 : 1)],
    hints: ["Expected per group = total ÷ 2.", "χ² = Σ (observed − expected)² ÷ expected over both groups.", `Expected ${plain(N / 2)}; χ² = ${plain(t.chi2)} (p = ${plain(t.pValue, 6)})`],
    steps: [`Expected: ${plain(N)} ÷ 2 = ${plain(N / 2)} per group`, `χ² = (${plain(n1)} − ${plain(N / 2)})² ÷ ${plain(N / 2)} × 2 = ${plain(t.chi2)}; p = ${plain(t.pValue, 6)}`, t.chi2 > 10.83 ? "Mismatch: something removed or added users unevenly (a bug, bots, a redirect, an email filter). The comparison may be biased: fix and rerun." : "No evidence of mismatch."],
    takeaway: "Check the split before the results. Many teams use a strict threshold (p < 0.001) because the check is run on every test.",
  };
}

export function novelty(seed) {
  const r = rng("exp.novelty", seed);
  const start = r.pick([12, 15, 20]);
  const settle = r.pick([2, 3, 4]);
  const weeks = [start, round2((start + settle) / 2), round2(settle + 1), settle];
  return {
    id: `exp.novelty@1-${seed}`,
    raw: { weeks },
    context: "A redesigned homepage was tested for four weeks. Relative lift in clicks, week by week:",
    data: weeks.map((w, i) => ({ label: `Week ${i + 1}`, value: "+" + pct(w) })),
    question: "What is the average lift of week 1 versus weeks 3–4? What is the likely explanation?",
    fields: [percent("w1", "Week 1 lift", weeks[0]), percent("late", "Average lift, weeks 3–4", (weeks[2] + weeks[3]) / 2), shuffled(r, "Explanation", ["A novelty effect: returning users click the new design out of curiosity, then settle", "The test is broken", "Seasonality in week 1 only"])],
    hints: ["Compare the start with the end, when habits have settled.", "Late lift = (week 3 + week 4) ÷ 2.", `${pct(weeks[0])} vs ${pct((weeks[2] + weeks[3]) / 2)}`],
    steps: [`Week 1: +${pct(weeks[0])}; weeks 3–4: +${pct((weeks[2] + weeks[3]) / 2)}`, "Decide on the settled effect, and check new users separately: they have no habits to be surprised out of."],
    takeaway: "Run tests long enough for novelty (or change aversion) to fade, and in full weeks to cover weekly seasonality.",
  };
}

export function holdout(seed) {
  const r = rng("exp.holdout", seed);
  const exposed = r.step(50000, 200000, 5000),
    held = Math.round(exposed * r.pick([0.1, 0.2]));
  const base = r.pick([0.02, 0.03, 0.04]);
  const upl = r.pick([1.05, 1.1, 1.2]);
  const kh = Math.round(held * base),
    ke = Math.round(exposed * base * upl);
  const aov = r.pick([50, 60, 80]),
    spend = r.step(10000, 60000, 1000);
  const inc = ke - (exposed * kh) / held;
  return {
    id: `exp.holdout@1-${seed}`,
    raw: { exposed, held, ke, kh, aov, spend },
    context: `A retargeting campaign was shown to a random ${plain(exposed)} customers; a random holdout of ${plain(held)} saw no ads. Spend: ${eur(spend)}; average order value ${eur(aov)}.`,
    data: [],
    table: { caption: "Results", columns: ["Group", "Customers", "Purchases"], rows: [["Exposed", plain(exposed), plain(ke)], ["Holdout", plain(held), plain(kh)]] },
    question: "How many purchases did the campaign add (incremental)? What incremental revenue and incremental ROAS (iROAS) does that give?",
    fields: [number("inc", "Incremental purchases", inc), money("rev", "Incremental revenue", inc * aov), number("iroas", "iROAS (×)", (inc * aov) / spend)],
    hints: ["The holdout shows what exposed customers would have bought anyway.", "Incremental = exposed purchases − exposed customers × holdout rate; revenue = incremental × AOV; iROAS = revenue ÷ spend.", `Holdout rate ${pct((100 * kh) / held, 3)}; incremental ${plain(inc)}; revenue ${eur(inc * aov)}; iROAS ${plain((inc * aov) / spend)}`],
    steps: [`Holdout rate: ${plain(kh)} ÷ ${plain(held)} = ${pct((100 * kh) / held, 3)}`, `Expected without ads: ${plain(exposed)} × that rate = ${plain((exposed * kh) / held)}`, `Incremental: ${plain(ke)} − ${plain((exposed * kh) / held)} = ${plain(inc)}; × ${eur(aov)} = ${eur(inc * aov)}; ÷ ${eur(spend)} = ${plain((inc * aov) / spend)}×`],
    takeaway: "Platforms attribute every exposed purchase to the ads; the holdout keeps only the ones the ads caused.",
  };
}

export function incrementality(seed) {
  const r = rng("exp.incrementality", seed);
  const attributed = r.step(800, 4000, 50);
  const share = r.pick([0.15, 0.25, 0.4, 0.6]);
  const incremental = Math.round(attributed * share);
  const spend = r.step(10000, 40000, 1000),
    aov = r.pick([50, 70]);
  return {
    id: `exp.incrementality@1-${seed}`,
    raw: { attributed, incremental, spend, aov },
    context: `The ad platform attributes ${plain(attributed)} purchases to a campaign. A holdout test estimates that ${plain(incremental)} of them would not have happened without the ads.`,
    data: [
      { label: "Attributed purchases", value: plain(attributed) },
      { label: "Incremental purchases (holdout)", value: plain(incremental) },
      { label: "Spend", value: eur(spend) },
      { label: "AOV", value: eur(aov) },
    ],
    question: "What share of attributed purchases is incremental? Compare attributed ROAS with incremental ROAS.",
    fields: [percent("share", "Incremental share", (100 * incremental) / attributed), number("roas", "Attributed ROAS (×)", (attributed * aov) / spend), number("iroas", "Incremental ROAS (×)", (incremental * aov) / spend)],
    hints: ["Attributed counts every purchase after an ad; incremental counts only those caused by it.", "Share = incremental ÷ attributed; ROAS = purchases × AOV ÷ spend for each.", `${pct((100 * incremental) / attributed)}; ${plain((attributed * aov) / spend)}× vs ${plain((incremental * aov) / spend)}×`],
    steps: [`Share: ${plain(incremental)} ÷ ${plain(attributed)} = ${pct((100 * incremental) / attributed)}`, `Attributed ROAS: ${plain(attributed * aov)} ÷ ${plain(spend)} = ${plain((attributed * aov) / spend)}×; incremental: ${plain((incremental * aov) / spend)}×`],
    takeaway: "Budget decisions should use incremental results; attributed ROAS mixes the ads' effect with what loyal customers would have bought anyway.",
  };
}
