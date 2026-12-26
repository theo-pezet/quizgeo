// Professional mission 2 — Experimentation Review (Summit phase 4, slice 2).
// A fictional company's test dossier: four experiments with contrasted
// lessons (significant but not worth it; promising but uncertain; broken by
// a sample ratio mismatch; significant, valuable, with a guardrail cost).
// Four graded analysis steps, then an open recommendation assessed with a
// grid and a model answer — never auto-graded. Figures computed here with
// academy/stats/num.mjs and recomputed independently in content.test.mjs.

import * as S from "../stats/num.mjs";
import { texts, wording } from "../exercises/revised.mjs";

const fmt = (x, d = 2) => (x < 0 ? "−" : "") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: d });
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(Math.round(x)).toLocaleString("en-GB");
const r = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

export const DOSSIER = Object.freeze({
  company: "Brightleaf Home",
  E1: { name: "Recommendation engine (product pages)", k1: 9600, n1: 400000, k2: 10080, n2: 400000, usersPerYear: 4800000, value: 25, cost: 240000 },
  E2: { name: "New landing page (garden range)", k1: 48, n1: 1500, k2: 63, n2: 1500, usersPerYear: 240000, value: 60, cost: 5000 },
  E3: { name: "Email subject line (spring sale)", n1: 50600, n2: 49400, open1: 0.21, open2: 0.223 },
  E4: { name: "Free shipping from €39 instead of €49", k1: 2100, n1: 60000, k2: 2400, n2: 60000, usersPerYear: 1500000, value: 22, shipping: 1.2 },
});
const D = DOSSIER;
const lifts = (e) => ({ a: e.k1 / e.n1, b: e.k2 / e.n2, abs: 100 * (e.k2 / e.n2 - e.k1 / e.n1), rel: 100 * (e.k2 / e.n2 / (e.k1 / e.n1) - 1) });
export const FIG = (() => {
  const out = {};
  for (const k of ["E1", "E2", "E4"]) {
    const e = D[k];
    out[k] = { ...lifts(e), test: S.twoPropZTest(e.k1, e.n1, e.k2, e.n2), ci: S.newcombeInterval(e.k1, e.n1, e.k2, e.n2) };
  }
  out.E3 = S.srmTest(D.E3.n1, D.E3.n2);
  out.E2.n = S.sampleSizeTwoProp(0.032, 0.037); // smallest worthwhile: +0.5 points
  out.E1.gain = D.E1.usersPerYear * (out.E1.test.diff) * D.E1.value;
  out.E1.gainLow = D.E1.usersPerYear * out.E1.ci.low * D.E1.value;
  out.E1.gainHigh = D.E1.usersPerYear * out.E1.ci.high * D.E1.value;
  const net4 = (lift) => D.E4.usersPerYear * lift * D.E4.value - D.E4.usersPerYear * (D.E4.k1 / D.E4.n1 + lift) * D.E4.shipping;
  out.E4.net = net4(out.E4.test.diff);
  out.E4.netLow = net4(out.E4.ci.low);
  out.E2.gain = D.E2.usersPerYear * out.E2.test.diff * D.E2.value;
  return out;
})();
const F = FIG;

const pts = (key, label, expected) => ({ key, label: label + " (points)", unit: "pp", expected: r(expected), decimals: 2 });
const pc = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: r(expected), decimals: 2 });
const num = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals ? r(expected, decimals) : expected, decimals });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: r(expected), decimals: 2 });
const base = { data: [], hints: [], steps: [], takeaway: "" };
const resultsTable = {
  caption: "Results (users randomised; durations fixed in advance)",
  columns: ["Experiment", "Control: conversions / users", "Treatment: conversions / users"],
  rows: ["E1", "E2", "E4"].map((k) => [`${k} · ${D[k].name}`, `${fmt(D[k].k1, 0)} / ${fmt(D[k].n1, 0)}`, `${fmt(D[k].k2, 0)} / ${fmt(D[k].n2, 0)}`]),
};

export const STEPS = {
  "mission.exp.effects@1": () => ({
    ...base,
    id: "mission.exp.effects@1",
    raw: {},
    context: "Three experiments measured conversion (orders per user).",
    table: resultsTable,
    question: "For E1, E2 and E4: the absolute lift (points) and the relative lift (%).",
    fields: ["E1", "E2", "E4"].flatMap((k) => [pts(k + "abs", `${k} absolute lift`, F[k].abs), pc(k + "rel", `${k} relative lift`, F[k].rel)]),
    hints: ["Rates first, then their difference and the difference relative to control.", "Absolute = treatment rate − control rate; relative = (treatment ÷ control − 1) × 100.", ["E1", "E2", "E4"].map((k) => `${k}: ${fmt(F[k].abs, 3)} points, ${fmt(F[k].rel)}%`).join("; ")],
    steps: ["E1", "E2", "E4"].map((k) => `${k}: ${fmt(100 * F[k].a, 3)}% → ${fmt(100 * F[k].b, 3)}%: ${fmt(F[k].abs, 3)} points (${fmt(F[k].rel)}%)`),
    takeaway: "E2's relative lift is the largest, on the smallest sample: keep both numbers in mind.",
  }),
  "mission.exp.tests@1": () => ({
    ...base,
    id: "mission.exp.tests@1",
    raw: {},
    context: "Same three experiments. Every count is at least 10, so the pooled two-proportion z-test applies.",
    table: resultsTable,
    question: "Compute z for E1, E2 and E4. Which are significant at 5% (|z| > 1.96)?",
    fields: [num("E1z", "E1 z", F.E1.test.z), num("E2z", "E2 z", F.E2.test.z), num("E4z", "E4 z", F.E4.test.z), { key: "choice", type: "choice", label: "Significant at 5%", options: ["E1 and E4", "E2 only", "All three", "None"], expected: 0 }],
    hints: ["Pooled rate, SE = √(p(1 − p)(1/n₁ + 1/n₂)), z = difference ÷ SE.", "Do it once per experiment.", ["E1", "E2", "E4"].map((k) => `${k}: z = ${fmt(F[k].test.z)} (p = ${fmt(F[k].test.pValue, 4)})`).join("; ")],
    steps: ["E1", "E2", "E4"].map((k) => `${k}: pooled ${fmt(100 * F[k].test.pooled, 3)}%, SE ${fmt(100 * F[k].test.se, 3)} points, z = ${fmt(F[k].test.z)}, p = ${fmt(F[k].test.pValue, 4)}`).concat(["E2 is not significant — which does not mean the landing page has no effect."]),
    takeaway: "Significance sorts E1 and E4 from E2; it says nothing yet about value or test quality.",
  }),
  "mission.exp.quality@1": () => ({
    ...base,
    id: "mission.exp.quality@1",
    raw: {},
    context: `E3 compared two email subject lines with a planned 50/50 random split: ${fmt(D.E3.n1, 0)} recipients in control, ${fmt(D.E3.n2, 0)} in treatment; open rates ${fmt(100 * D.E3.open1, 1)}% vs ${fmt(100 * D.E3.open2, 1)}%. For E2, the team considers +0.5 points (3.2% → 3.7%) the smallest lift worth acting on.`,
    question: "E3: compute χ² for the split (1 degree of freedom: χ² > 10.83 means p < 0.001). Is the result usable? E2: how many users per group would detect +0.5 points with 80% power at 5%?",
    fields: [num("chi2", "E3 χ²", F.E3.chi2), { key: "choice", type: "choice", label: "E3 usable?", options: ["No: sample ratio mismatch; find the cause and rerun", "Yes: the treatment wins"], expected: 0 }, num("n", "E2 users per group needed", F.E2.n, 0)],
    hints: ["E3: expected 50,000 per group. E2: the sample-size formula for two rates.", "χ² = Σ (observed − expected)² ÷ expected; n = (1.96√(2p̄q̄) + 0.8416√(p₁q₁ + p₂q₂))² ÷ (p₂ − p₁)².", `χ² = ${fmt(F.E3.chi2)} (p = ${fmt(F.E3.pValue, 5)}); n = ${fmt(F.E2.n, 0)}`],
    steps: [`E3: (600² ÷ 50,000) × 2 = ${fmt(F.E3.chi2)}; p = ${fmt(F.E3.pValue, 5)}: mismatch`, `E2: ${fmt(F.E2.n, 0)} users per group for +0.5 points; the test had 1,500: it could not detect the lift worth having.`],
    takeaway: "Quality checks come before conclusions: a broken split invalidates E3, and E2 was too small to answer its question.",
  }),
  "mission.exp.value@1": () => ({
    ...base,
    id: "mission.exp.value@1",
    raw: {},
    context: `E1's engine costs ${eur(D.E1.cost)} a year (licence); ${fmt(D.E1.usersPerYear, 0)} users a year would see it; each extra order brings ${eur(D.E1.value)} of contribution. E4: ${fmt(D.E4.usersPerYear, 0)} users a year; each extra order brings ${eur(D.E4.value)}; the lower threshold costs €1.20 of extra shipping on every order under the new rule (all orders at the treatment rate). 95% Newcombe intervals for the lift: E1 ${fmt(100 * F.E1.ci.low, 3)} to ${fmt(100 * F.E1.ci.high, 3)} points; E4 ${fmt(100 * F.E4.ci.low, 3)} to ${fmt(100 * F.E4.ci.high, 3)} points.`,
    question: "E1: yearly contribution at the estimated lift, against its cost. E4: net yearly gain at the estimate and at the low end of the interval.",
    fields: [money("e1gain", "E1 yearly contribution (estimate)", F.E1.gain), money("e4net", "E4 net gain (estimate)", F.E4.net), money("e4low", "E4 net gain (low end)", F.E4.netLow)],
    hints: ["Gain = users per year × lift (share) × contribution per order. For E4, subtract the shipping cost on all orders at the new rate.", "E4 net = users × lift × €22 − users × (3.5% + lift) × €1.20.", `E1 ${eur(F.E1.gain)} vs ${eur(D.E1.cost)}; E4 ${eur(F.E4.net)}, low end ${eur(F.E4.netLow)}`],
    steps: [`E1: ${fmt(D.E1.usersPerYear, 0)} × ${fmt(F.E1.test.diff, 5)} × €25 = ${eur(F.E1.gain)} (interval ${eur(F.E1.gainLow)} to ${eur(F.E1.gainHigh)}) vs ${eur(D.E1.cost)}`, `E4: ${fmt(D.E4.usersPerYear, 0)} × ${fmt(F.E4.test.diff, 4)} × €22 − ${fmt(D.E4.usersPerYear, 0)} × ${fmt(D.E4.k1 / D.E4.n1 + F.E4.test.diff, 4)} × €1.20 = ${eur(F.E4.net)}`, `E4 at the low end: ${eur(F.E4.netLow)}`],
    takeaway: "E1 is real but does not pay for its licence even at the top of its interval; E4 pays across its interval once shipping is counted.",
  }),
};


// ---------- Version 2 of two steps (Summit phase 5 review) ----------
// @1 expected the E4 low-end value from the interval at full precision,
// while the interval is displayed with three decimals (in points): a
// learner using the displayed figures was off by about €23 and marked
// wrong. @2 computes every expected value from the figures shown. The
// quality step's sample size now uses the constants the lesson gives
// (1.96 and 0.8416). @1 stays published unchanged.
const shownPts = (x) => Math.round(x * 100 * 1000) / 1000; // a share → points, 3 decimals, as displayed
export const SHOWN = Object.freeze({
  e1: { low: shownPts(F.E1.ci.low), high: shownPts(F.E1.ci.high) },
  e4: { low: shownPts(F.E4.ci.low), high: shownPts(F.E4.ci.high) },
});
const net4 = (liftPts) => D.E4.usersPerYear * (liftPts / 100) * D.E4.value - D.E4.usersPerYear * (D.E4.k1 / D.E4.n1 + liftPts / 100) * D.E4.shipping;
export const FIG2 = Object.freeze({
  e1gain: D.E1.usersPerYear * (F.E1.abs / 100) * D.E1.value,
  e1low: D.E1.usersPerYear * (SHOWN.e1.low / 100) * D.E1.value,
  e1high: D.E1.usersPerYear * (SHOWN.e1.high / 100) * D.E1.value,
  e4net: net4(F.E4.abs),
  e4low: net4(SHOWN.e4.low),
  n: (() => {
    const p1 = 0.032, p2 = 0.037, pb = (p1 + p2) / 2;
    return Math.ceil((1.96 * Math.sqrt(2 * pb * (1 - pb)) + 0.8416 * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2 - 1e-9);
  })(),
});
STEPS["mission.exp.quality@2"] = () => {
  const e = STEPS["mission.exp.quality@1"]();
  return { ...e, id: "mission.exp.quality@2", fields: e.fields.map((f) => (f.key === "n" ? { ...f, expected: FIG2.n } : f)), hints: [e.hints[0], "χ² = Σ (observed − expected)² ÷ expected; n = (1.96 × √(2p̄q̄) + 0.8416 × √(p₁q₁ + p₂q₂))² ÷ (p₂ − p₁)², rounded up.", e.hints[2]] };
};
// Version 2: "1 point", and "p < 0.0001" instead of "p = 0".
for (const step of ["effects", "tests"])
  STEPS[`mission.exp.${step}@2`] = () => ({ ...texts(STEPS[`mission.exp.${step}@1`](), wording), id: `mission.exp.${step}@2` });
STEPS["mission.exp.value@2"] = () => {
  const e = STEPS["mission.exp.value@1"]();
  return {
    ...e,
    id: "mission.exp.value@2",
    context: `Projections, not promises: they assume the measured effect stays the same after deployment, that traffic and contribution per order stay as planned, and that costs are as quoted. E1's engine costs ${eur(D.E1.cost)} a year (licence); ${fmt(D.E1.usersPerYear, 0)} users a year would see it; each extra order brings ${eur(D.E1.value)} of contribution. E4: ${fmt(D.E4.usersPerYear, 0)} users a year; each extra order brings ${eur(D.E4.value)}; the lower threshold costs €1.20 of extra shipping on every order under the new rule (all orders at the treatment rate). 95% Newcombe intervals for the lift: E1 ${fmt(SHOWN.e1.low, 3)} to ${fmt(SHOWN.e1.high, 3)} points; E4 ${fmt(SHOWN.e4.low, 3)} to ${fmt(SHOWN.e4.high, 3)} points. Use the figures as displayed.`,
    fields: [money("e1gain", "E1 yearly contribution (estimate)", FIG2.e1gain), money("e4net", "E4 net gain (estimate)", FIG2.e4net), money("e4low", "E4 net gain (low end of the interval)", FIG2.e4low)],
    hints: [e.hints[0], e.hints[1], `E1 ${eur(FIG2.e1gain)} vs ${eur(D.E1.cost)}; E4 ${eur(FIG2.e4net)}, low end ${eur(FIG2.e4low)}`],
    steps: [`E1: ${fmt(D.E1.usersPerYear, 0)} × ${fmt(F.E1.abs / 100, 5)} × €25 = ${eur(FIG2.e1gain)} (with the interval: ${eur(FIG2.e1low)} to ${eur(FIG2.e1high)}) vs ${eur(D.E1.cost)}`, `E4: ${fmt(D.E4.usersPerYear, 0)} × ${fmt(F.E4.abs / 100, 4)} × €22 − ${fmt(D.E4.usersPerYear, 0)} × ${fmt(D.E4.k1 / D.E4.n1 + F.E4.abs / 100, 4)} × €1.20 = ${eur(FIG2.e4net)}`, `E4 at the low end (${fmt(SHOWN.e4.low, 3)} points): ${eur(FIG2.e4low)}`, "These are projections under the stated assumptions: an effect can fade (novelty), traffic and costs can change."],
    takeaway: "Under these assumptions E1 does not pay for its licence even at the top of its interval, and E4 pays across its interval once shipping is counted. Check the assumptions again after deployment.",
  };
};

// Version 3: the correction shows the two calculations it only gave the result of.
STEPS["mission.exp.value@3"] = () => {
  const e = STEPS["mission.exp.value@2"](), low = SHOWN.e4.low / 100, users = fmt(D.E4.usersPerYear, 0);
  return { ...e, id: "mission.exp.value@3", steps: [e.steps[0], e.steps[1], `E4 at the low end (${fmt(SHOWN.e4.low, 3)} points): ${users} × ${fmt(low, 5)} × €22 − ${users} × ${fmt(D.E4.k1 / D.E4.n1 + low, 5)} × €1.20 = ${eur(FIG2.e4low)}`, e.steps[3]] };
};
STEPS["mission.exp.effects@3"] = () => {
  const e = STEPS["mission.exp.effects@2"]();
  const line = (k) => { const x = D[k], a = (100 * x.k1) / x.n1, b = (100 * x.k2) / x.n2; return `${k}: ${fmt(b)}% − ${fmt(a)}% = ${fmt(b - a)} ${fmt(b - a) === "1" ? "point" : "points"}; relative: ${fmt(b - a)} ÷ ${fmt(a)} = ${fmt((100 * (b - a)) / a)}%`; };
  return { ...e, id: "mission.exp.effects@3", steps: ["Each rate is conversions ÷ users: for E1, 9,600 ÷ 400,000 = 2.4% and 10,080 ÷ 400,000 = 2.52%", line("E1"), line("E2"), line("E4")] };
};
STEPS["mission.exp.quality@3"] = () => {
  const e = STEPS["mission.exp.quality@2"]();
  return { ...e, id: "mission.exp.quality@3", steps: [e.steps[0], "E2: p̄ = (0.032 + 0.037) ÷ 2 = 0.0345; n = (1.96 × √(2 × 0.0345 × 0.9655) + 0.8416 × √(0.032 × 0.968 + 0.037 × 0.963))² ÷ 0.005², rounded up", e.steps[1]] };
};

// The right answer was the first one in both steps, and the longest.
STEPS["mission.exp.tests@3"] = () => {
  const e = STEPS["mission.exp.tests@2"]();
  return { ...e, id: "mission.exp.tests@3", fields: e.fields.map((f) => (f.key === "choice" ? { ...f, options: ["E2 only", "All three", "E1 and E4", "None"], expected: 2 } : f)) };
};
STEPS["mission.exp.quality@4"] = () => {
  const e = STEPS["mission.exp.quality@3"]();
  return { ...e, id: "mission.exp.quality@4", fields: e.fields.map((f) => (f.key === "choice" ? { ...f, options: ["Yes: the treatment wins by 1.3 points, on many emails", "No: sample ratio mismatch; find the cause, then rerun"], expected: 1 } : f)) };
};

export const MISSIONS = [
  {
    id: "mission.exp",
    kind: "mission",
    chapter: "experimentation",
    title: "Mission: Experimentation Review",
    summary: "A home-goods shop's test dossier: four experiments, four different verdicts. Check, compute, value, recommend.",
    minutes: 60,
    prerequisites: ["exp.business", "exp.srm", "exp.holdout"],
    brief: [
      `You are the analyst of ${D.company}, an online home-goods shop (a fictional company; all figures are invented for training). Before the quarterly product review, the team hands you the results of four experiments and asks what to do with each.`,
      "Work through the four analysis steps (graded like any exercise), then write your recommendation for each experiment: deploy, continue or extend the test, run a new test, or abandon — with your reasons.",
      "The recommendation is not graded automatically. Several answers can be defensible depending on the company's priorities and risk appetite; assess yours with the grid, then compare it with a model answer.",
    ],
    dossier: {
      caption: "Experiment dossier",
      columns: ["Experiment", "Change", "Primary metric", "Notes from the team"],
      rows: [
        ["E1", D.E1.name, "Conversion", "“Clear winner, significant.” Licence €240,000 a year."],
        ["E2", D.E2.name, "Conversion", "“Not significant, so it does not work?” Cheap to keep (€5,000)."],
        ["E3", D.E3.name, "Open rate", "“Treatment wins: 22.3% vs 21%.”"],
        ["E4", D.E4.name, "Conversion; guardrail: shipping cost per order", "“Customers love it.”"],
      ],
    },
    exercises: [
      { id: "effects", level: 1, title: "Effects", generator: { id: "mission.exp.effects", version: 3 }, skillOf: Object.fromEntries(["E1", "E2", "E4"].flatMap((k) => [[k + "abs", "experiment.metrics.apply"], [k + "rel", "experiment.metrics.apply"]])) },
      { id: "tests", level: 2, title: "Significance", generator: { id: "mission.exp.tests", version: 3 }, skillOf: { E1z: "experiment.ztest.apply", E2z: "experiment.ztest.apply", E4z: "experiment.ztest.apply", choice: "experiment.ztest.interpret" } },
      { id: "quality", level: 3, title: "Quality checks", generator: { id: "mission.exp.quality", version: 4 }, skillOf: { chi2: "experiment.pitfalls.apply", choice: "experiment.pitfalls.interpret", n: "experiment.power.apply" } },
      { id: "value", level: 4, title: "Economic value", generator: { id: "mission.exp.value", version: 3 }, skillOf: { e1gain: "experiment.business.apply", e4net: "experiment.business.apply", e4low: "experiment.business.apply" } },
    ],
    recommendation: {
      prompt: [
        "For each experiment: deploy, continue or extend, new test, or abandon.",
        "The two or three figures behind each decision (effect, interval, value, quality checks).",
        "What you would tell the team about their notes (“clear winner”, “not significant so it does not work”…).",
        "The next test you would run first, and why.",
      ],
      limit: 300,
      criteria: [
        "Gives a decision for each of the four experiments.",
        "Separates statistical significance from economic value (E1).",
        "Does not treat E2's non-significant result as proof of no effect; uses its interval or its sample size.",
        "Does not extend E2 opportunistically: an extension must be planned in the protocol, use a sequential method, or be a new independent test.",
        "Refuses to read E3's result because of the sample ratio mismatch, and asks for the cause.",
        "Values E4 including its guardrail cost, at the estimate and at the low end of the interval.",
        "Uses intervals, not only point estimates or p-values.",
        "Proposes a concrete next test (what, sample size or duration, primary metric).",
        "Corrects the team's misreadings tactfully and clearly.",
        "Readable by a product manager in about 300 words.",
      ],
      modelAnswer: [
        `E1 — Recommendation engine: do not deploy at this price. Under the test's assumptions (random assignment, independent users, no sample ratio mismatch), a lift of zero would be very surprising (z = ${fmt(F.E1.test.z)}, p ≈ ${fmt(F.E1.test.pValue, 4)}), but the estimated lift is small: +${fmt(F.E1.abs, 2)} points (+${fmt(F.E1.rel, 1)}%). If it held after deployment, it would be worth about ${eur(FIG2.e1gain)} a year (${eur(FIG2.e1low)} to ${eur(FIG2.e1high)} across the interval) against a ${eur(D.E1.cost)} licence. Statistically significant is not the same as worth it; a licence below about ${eur(FIG2.e1low)} would change the answer.`,
        `E2 — Landing page: neither deploy nor abandon on this test. A lift of ${fmt(F.E2.abs, 1)} point (+${fmt(F.E2.rel, 0)}%), not significant (z = ${fmt(F.E2.test.z)}), interval ${fmt(100 * F.E2.ci.low, 2)} to ${fmt(100 * F.E2.ci.high, 2)} points: compatible with no effect and with a large gain. The test had 1,500 users per group where about ${fmt(FIG2.n, 0)} were needed to detect the +0.5 points worth having. Do not simply keep it running because the result looked promising: an extension decided after seeing the results inflates false positives. Valid options: an extension only if the protocol planned it (or with a sequential method designed for interim looks); otherwise a new, independent test planned for about ${fmt(FIG2.n, 0)} users per group (about two months at current traffic), analysed on its own. The page is cheap, so that test is worth running.`,
        `E3 — Email subject: new test. The split (${fmt(D.E3.n1, 0)} vs ${fmt(D.E3.n2, 0)}) gives χ² = ${fmt(F.E3.chi2)}, p < 0.001: a sample ratio mismatch. Something removed treatment recipients unevenly (filters, bounces, tracking). The 22.3% vs 21% cannot be read. Find the cause, then rerun.`,
        `E4 — Free shipping from €39: deploy, with monitoring. +${fmt(F.E4.abs, 1)} points (+${fmt(F.E4.rel, 1)}%), z = ${fmt(F.E4.test.z)}. If the effect, traffic and shipping costs hold, it would be worth about ${eur(FIG2.e4net)} a year net of the extra shipping, and still ${eur(FIG2.e4low)} at the low end of the interval. Monitor margin per order, return rates and the effect itself for a quarter: a novelty effect or a cost change would alter the case.`,
        "First next steps: rerun E3 once the split is fixed (cheap and fast), and plan E2's new test with its sample size and stopping rule written down. For the team: “significant” answers “is a zero effect surprising?”, not “is it worth it?”; “not significant” is not “no effect”; check the split before the results; projected gains are conditional on the effect lasting.",
      ],
      alternatives: [
        "E1: a staged rollout to a small share of traffic can be defended if the licence is priced per user — then cost scales with value.",
        "E2: deploying now can be defended because the page is cheap and plausibly better — if the team accepts the risk of a small loss and measures it with a planned follow-up test (not by extending this one).",
        "E4: deploying only to new customers first is defensible if margin pressure is the main concern.",
      ],
    },
    professional: "Test programmes are judged on the decisions they change, not on the number of “winners”. A clear dossier review is the analyst's most visible output.",
  },
];
