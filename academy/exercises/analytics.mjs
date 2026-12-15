// Advanced Marketing Analytics: exercise generators (Summit phase 5).
// Small, explainable datasets: the aim is to read and question models,
// not to fit production models (that is for the Python Workspace).
// Every answer is recomputed independently in content.test.mjs.

import { rng, round2, eur, pct, plain } from "./kit.mjs";
import * as S from "../stats/num.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals === 2 ? round2(expected) : decimals ? Math.round(expected * 10 ** decimals) / 10 ** decimals : expected, decimals });
const near = (a, b) => Math.abs(a - b) < 0.011;
const shuffled = (r, label, options, correct = 0) => {
  const o = r.shuffle(options, correct);
  return choice(label, o.options, o.expected);
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ---------- Attribution ----------

const CHANNELS = ["Social", "Search", "Email", "Display"];
export function attribution(seed) {
  const r = rng("ana.attribution", seed);
  const paths = [
    { path: ["Social", "Search"], n: r.step(100, 400, 10) },
    { path: ["Display", "Social", "Email"], n: r.step(50, 300, 10) },
    { path: ["Search"], n: r.step(100, 500, 10) },
    { path: ["Social", "Email", "Search"], n: r.step(50, 300, 10) },
  ];
  const focus = r.pick(["Social", "Search", "Email"]);
  const last = paths.filter((p) => p.path.at(-1) === focus).reduce((s, p) => s + p.n, 0);
  const linear = paths.reduce((s, p) => s + (p.n * p.path.filter((c) => c === focus).length) / p.path.length, 0);
  return {
    id: `ana.attribution@1-${seed}`,
    raw: { paths, focus },
    context: "Conversion paths last month (touchpoints in order, then a purchase):",
    data: [],
    table: { caption: "Paths", columns: ["Path", "Conversions"], rows: paths.map((p) => [p.path.join(" → "), plain(p.n)]) },
    question: `How many conversions does ${focus} get under last-click attribution, and under linear attribution (equal credit to every touchpoint)? Does either show what ${focus} caused?`,
    fields: [number("last", `${focus}, last-click`, last), number("linear", `${focus}, linear`, linear), shuffled(r, "Causal impact?", ["No: both share out credit by a rule; only an experiment (holdout, geo test) measures what the channel caused", "Yes, linear attribution does", "Yes, last-click does"])],
    hints: ["Last-click gives each conversion to the final touchpoint; linear splits it equally across the path.", `Last-click: add paths ending with ${focus}. Linear: for each path, conversions × (touches of ${focus} ÷ path length).`, `Last-click ${plain(last)}; linear ${plain(linear)}`],
    steps: [`Last-click: ${paths.filter((p) => p.path.at(-1) === focus).map((p) => plain(p.n)).join(" + ") || "0"} = ${plain(last)}`, `Linear: ${paths.filter((p) => p.path.includes(focus)).map((p) => `${plain(p.n)} × ${p.path.filter((c) => c === focus).length}/${p.path.length}`).join(" + ")} = ${plain(linear)}`, "Each rule tells a different story; none says what would have happened without the channel."],
    takeaway: "Attribution describes who touched the customer; incrementality asks who changed the outcome. Use attribution to describe journeys, experiments to decide budgets.",
  };
}

export function overCredit(seed) {
  const r = rng("ana.overcredit", seed);
  const rows = [
    { ch: "Brand search", attributed: r.step(800, 1500, 50), incShare: r.pick([0.08, 0.1, 0.12, 0.15]) },
    { ch: "Retargeting", attributed: r.step(400, 900, 50), incShare: r.pick([0.25, 0.3, 0.4]) },
    { ch: "Prospecting social", attributed: r.step(200, 500, 50), incShare: r.pick([0.7, 0.8, 0.9]) },
  ];
  for (const x of rows) x.incremental = Math.round(x.attributed * x.incShare);
  const ratios = rows.map((x) => x.attributed / x.incremental);
  const worst = ratios.indexOf(Math.max(...ratios));
  return {
    id: `ana.overcredit@1-${seed}`,
    raw: { rows: rows.map(({ ch, attributed, incremental }) => ({ ch, attributed, incremental })) },
    context: "Last-click attributed conversions, and incremental conversions measured by holdout tests the same month:",
    data: [],
    table: { caption: "Attributed vs incremental", columns: ["Channel", "Attributed (last click)", "Incremental (holdout)"], rows: rows.map((x) => [x.ch, plain(x.attributed), plain(x.incremental)]) },
    question: "For each channel, how many attributed conversions per incremental one? Which channel does last-click over-credit most?",
    fields: [...rows.map((x, i) => number("r" + i, `${x.ch}: attributed ÷ incremental`, x.attributed / x.incremental)), shuffled(r, "Most over-credited", rows.map((x) => x.ch), worst)],
    hints: ["A ratio of 1 means every attributed conversion was caused by the channel.", "Ratio = attributed ÷ incremental, per channel.", rows.map((x, i) => `${x.ch} ${plain(ratios[i])}`).join("; ")],
    steps: [...rows.map((x, i) => `${x.ch}: ${plain(x.attributed)} ÷ ${plain(x.incremental)} = ${plain(ratios[i])}`), "Channels close to purchase (brand search, retargeting) collect last clicks from customers who would have bought anyway."],
    takeaway: "Calibrate attribution with experiments: multiply each channel's attributed results by its measured incremental share before allocating budget.",
  };
}

// ---------- Regression ----------

function regressionData(r) {
  const n = 6;
  const xs = Array.from({ length: n }, (_, i) => 5 + i * r.pick([2, 3, 4]) + r.int(0, 1));
  const a = r.step(20, 60, 5),
    b = r.pick([2, 2.5, 3, 4]);
  const ys = xs.map((x) => Math.round(a + b * x + r.int(-6, 6)));
  return { xs, ys };
}
export function regression(seed) {
  const r = rng("ana.regression", seed);
  const { xs, ys } = regressionData(r);
  const lr = S.linearRegression(xs, ys);
  const mx = S.mean(xs),
    my = S.mean(ys);
  const sxy = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0),
    sxx = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  const x0 = Math.round((lr.xRange[0] + lr.xRange[1]) / 2);
  const far = lr.xRange[1] * 4;
  return {
    id: `ana.regression@1-${seed}`,
    raw: { xs, ys, x0 },
    context: "Weekly search spend (€ thousands) and orders over six weeks. The sums of squares are given to save time.",
    data: [
      { label: "Mean spend x̄ (€k)", value: plain(mx, 4) },
      { label: "Mean orders ȳ", value: plain(my, 4) },
      { label: "Σ(x − x̄)(y − ȳ)", value: plain(sxy, 4) },
      { label: "Σ(x − x̄)²", value: plain(sxx, 4) },
    ],
    table: { caption: "Weeks", columns: ["Week", "Spend (€k)", "Orders"], rows: xs.map((x, i) => [String(i + 1), plain(x), plain(ys[i])]) },
    question: `Estimate the slope and intercept of orders = a + b × spend, and predict orders at €${x0}k. Is it reasonable to predict orders at €${far}k?`,
    fields: [number("b", "Slope b (orders per €k)", lr.slope), number("a", "Intercept a", lr.intercept), number("pred", `Predicted orders at €${x0}k`, lr.intercept + lr.slope * x0), shuffled(r, `Predict at €${far}k?`, ["No: far outside the spend observed (extrapolation); saturation and other factors may change the relation", "Yes: the line continues", "Yes, if R² is high"])],
    hints: ["Least squares: slope = Σ(x − x̄)(y − ȳ) ÷ Σ(x − x̄)²; the line passes through (x̄, ȳ).", "b = Sxy ÷ Sxx; a = ȳ − b × x̄; prediction = a + b × x.", `b = ${plain(sxy, 4)} ÷ ${plain(sxx, 4)} = ${plain(lr.slope)}; a = ${plain(lr.intercept)}; at ${x0}: ${plain(lr.intercept + lr.slope * x0)}`],
    steps: [`b = ${plain(sxy, 4)} ÷ ${plain(sxx, 4)} = ${plain(lr.slope, 4)}`, `a = ${plain(my, 4)} − ${plain(lr.slope, 4)} × ${plain(mx, 4)} = ${plain(lr.intercept, 4)}`, `At €${x0}k: ${plain(lr.intercept, 4)} + ${plain(lr.slope, 4)} × ${x0} = ${plain(lr.intercept + lr.slope * x0)}`, `Observed spend ranged from €${lr.xRange[0]}k to €${lr.xRange[1]}k: €${far}k is far outside.`],
    takeaway: "A fitted line summarises the weeks observed. It says nothing about spend levels never tried, and the slope is an association — causal only if spend varied for reasons unrelated to demand.",
  };
}

export function rSquared(seed) {
  const r = rng("ana.r2", seed);
  const { xs, ys } = regressionData(r);
  const lr = S.linearRegression(xs, ys);
  const i = r.int(0, 5);
  return {
    id: `ana.r2@1-${seed}`,
    raw: { xs, ys, i },
    context: `Same kind of data: weekly spend (€k) and orders. The fitted line is orders = ${plain(lr.intercept, 4)} + ${plain(lr.slope, 4)} × spend.`,
    data: [
      { label: "Residual sum of squares Σ(y − ŷ)²", value: plain(lr.ssRes, 4) },
      { label: "Total sum of squares Σ(y − ȳ)²", value: plain(lr.ssTot, 4) },
    ],
    table: { caption: "Weeks", columns: ["Week", "Spend (€k)", "Orders"], rows: xs.map((x, k) => [String(k + 1), plain(x), plain(ys[k])]) },
    question: `What is R², and the residual of week ${i + 1} (observed − predicted)? Spend was raised in weeks when a sale was planned: what does that do to the slope's meaning?`,
    fields: [number("r2", "R²", lr.r2, 4), number("res", `Residual, week ${i + 1}`, lr.residuals[i]), shuffled(r, "Effect of planned sales", ["The sale is a confounder: the slope mixes the effect of spend with the effect of the sale", "None: R² is high", "It makes the slope causal"])],
    hints: ["R² = share of the variation in orders that the line accounts for.", "R² = 1 − SSres ÷ SStot; residual = observed − (a + b × x).", `R² = 1 − ${plain(lr.ssRes, 4)} ÷ ${plain(lr.ssTot, 4)} = ${plain(lr.r2, 4)}; residual ${plain(lr.residuals[i])}`],
    steps: [`R² = 1 − ${plain(lr.ssRes, 4)} ÷ ${plain(lr.ssTot, 4)} = ${plain(lr.r2, 4)}`, `Week ${i + 1}: ${plain(ys[i])} − (${plain(lr.intercept, 4)} + ${plain(lr.slope, 4)} × ${xs[i]}) = ${plain(lr.residuals[i])}`, "A high R² says the line fits; it does not say spend caused the orders."],
    takeaway: "Check residuals for patterns, and ask what else moved with the predictor. Multivariate models can adjust for measured confounders — never for unmeasured ones.",
  };
}

// ---------- Marketing mix ideas ----------

export function adstock(seed) {
  const r = rng("ana.adstock", seed);
  const spend = [r.step(10, 40, 5), r.step(10, 40, 5), 0, 0];
  const lambda = r.pick([0.3, 0.5, 0.7]);
  const ad = [];
  spend.forEach((s, t) => ad.push(s + (t ? lambda * ad[t - 1] : 0)));
  return {
    id: `ana.adstock@1-${seed}`,
    raw: { spend, lambda },
    context: `TV spend (€k) over four weeks; the campaign stops after week 2. Adstock models carry-over: part of past advertising still works. Assume adstock_t = spend_t + ${lambda} × adstock_(t−1).`,
    data: [...spend.map((s, t) => ({ label: `Week ${t + 1} spend (€k)`, value: plain(s) })), { label: "Carry-over rate λ", value: plain(lambda) }],
    question: "Compute the adstock of weeks 2, 3 and 4.",
    fields: [number("w2", "Week 2 adstock", ad[1]), number("w3", "Week 3 adstock", ad[2]), number("w4", "Week 4 adstock", ad[3])],
    hints: ["Each week keeps a share λ of last week's adstock and adds its own spend.", "adstock₁ = spend₁; adstock_t = spend_t + λ × adstock_(t−1).", ad.map((a) => plain(round2(a))).join(" → ")],
    steps: ad.map((a, t) => `Week ${t + 1}: ${plain(spend[t])}${t ? ` + ${lambda} × ${plain(round2(ad[t - 1]))}` : ""} = ${plain(round2(a))}`),
    diagnose: (k, v) => (k === "w3" && near(v, 0) ? "No spend in week 3, but last weeks' advertising still carries over." : null),
    takeaway: "Because of carry-over, sales after a campaign are partly its effect — and a model without adstock credits them to whatever ran next.",
  };
}

export function saturation(seed) {
  const r = rng("ana.saturation", seed);
  const max = r.step(500, 2000, 100); // maximum extra orders per week
  const half = r.step(10, 40, 5); // spend (€k) giving half of the maximum
  const x1 = r.step(10, 40, 5),
    x2 = x1 + r.step(10, 30, 5);
  const f = (x) => (max * x) / (x + half);
  return {
    id: `ana.saturation@1-${seed}`,
    raw: { max, half, x1, x2 },
    context: `A saturation curve: extra orders = ${plain(max)} × spend ÷ (spend + ${half}), spend in €k a week (an assumed shape: real curves are estimated, with large uncertainty).`,
    data: [
      { label: "Maximum extra orders", value: plain(max) },
      { label: "Spend for half the maximum (€k)", value: plain(half) },
    ],
    question: `How many extra orders at €${x1}k and at €${x2}k? How many orders per extra €1k between the two?`,
    fields: [number("y1", `Extra orders at €${x1}k`, f(x1)), number("y2", `Extra orders at €${x2}k`, f(x2)), number("marg", "Orders per extra €1k", (f(x2) - f(x1)) / (x2 - x1))],
    hints: ["The curve flattens: each extra euro buys less.", "Plug each spend into max × x ÷ (x + half); marginal = difference ÷ extra €k.", `${plain(f(x1))} and ${plain(f(x2))}: ${plain((f(x2) - f(x1)) / (x2 - x1))} per €k`],
    steps: [`At ${x1}: ${plain(max)} × ${x1} ÷ ${x1 + half} = ${plain(f(x1))}`, `At ${x2}: ${plain(max)} × ${x2} ÷ ${x2 + half} = ${plain(f(x2))}`, `Extra: ${plain(f(x2) - f(x1))} ÷ ${x2 - x1} = ${plain((f(x2) - f(x1)) / (x2 - x1))} orders per €k (vs ${plain(f(x1) / x1)} on average for the first ${x1}k)`],
    takeaway: "Marketing mix models combine adstock, saturation, seasonality and other factors. With few weeks and channels that move together (collinearity), their estimates are fragile: calibrate them with experiments.",
  };
}

// ---------- Geo experiments ----------

export function geoTest(seed) {
  const r = rng("ana.geo", seed);
  const tPre = r.step(800, 2000, 10),
    cPre = r.step(1500, 4000, 10);
  const season = r.pick([1.05, 1.1, 1.2]);
  const lift = r.pick([1.03, 1.06, 1.1]);
  const cPost = Math.round(cPre * season),
    tPost = Math.round(tPre * season * lift);
  const expected = tPre * (cPost / cPre);
  return {
    id: `ana.geo@1-${seed}`,
    raw: { tPre, cPre, tPost, cPost },
    context: "A local radio campaign runs in test regions only; comparable control regions get nothing. Weekly orders, four-week averages:",
    data: [],
    table: { caption: "Orders per week", columns: ["Regions", "Before (reference period)", "During campaign"], rows: [["Test", plain(tPre), plain(tPost)], ["Control", plain(cPre), plain(cPost)]] },
    question: "What does a before/after comparison of the test regions suggest? Using the control regions to remove the common trend, what are the expected test orders without the campaign, and the incremental lift?",
    fields: [percent("naive", "Before/after change in test regions", 100 * (tPost / tPre - 1)), number("expected", "Expected test orders without campaign", expected), percent("lift", "Incremental lift", 100 * (tPost / expected - 1))],
    hints: ["Something else (the season) moved every region: the control shows how much.", "Expected = test before × (control during ÷ control before); lift = test during ÷ expected − 1.", `Naive ${pct(100 * (tPost / tPre - 1))}; expected ${plain(expected)}; lift ${pct(100 * (tPost / expected - 1))}`],
    steps: [`Before/after: ${plain(tPost)} ÷ ${plain(tPre)} − 1 = ${pct(100 * (tPost / tPre - 1))}`, `Control trend: ${plain(cPost)} ÷ ${plain(cPre)} = ${plain(cPost / cPre, 4)}`, `Expected: ${plain(tPre)} × ${plain(cPost / cPre, 4)} = ${plain(expected)}; lift ${pct(100 * (tPost / expected - 1))}`],
    diagnose: (k, v) => (k === "lift" && near(v, 100 * (tPost / tPre - 1)) ? "That is the before/after change, which includes the season. Remove the trend shown by the control regions." : null),
    takeaway: "Geo tests need comparable regions, a reference period, and no spill-over (people commuting, national media). Before/after alone mixes the campaign with everything else that changed.",
  };
}

export function geoDesign(seed) {
  const r = rng("ana.geo-design", seed);
  const regions = r.pick([10, 12, 16, 20]);
  const share = r.pick([0.25, 0.5]);
  const weekly = r.step(5000, 20000, 500);
  return {
    id: `ana.geo-design@1-${seed}`,
    raw: { regions, share, weekly },
    context: `You have ${regions} comparable regions and plan a geo test with ${pct(100 * share)} of them in the test group, ${plain(weekly)} orders a week in total, spread evenly.`,
    data: [
      { label: "Regions", value: plain(regions) },
      { label: "Share in test", value: pct(100 * share) },
      { label: "Weekly orders (all regions)", value: plain(weekly) },
    ],
    question: "How many regions are in the test group, and how many weekly orders do they represent? Which design choice best limits contamination?",
    fields: [number("test", "Test regions", regions * share, 0), number("orders", "Weekly orders in test regions", weekly * share), shuffled(r, "Limits contamination", ["Choose regions far apart, with little commuting or shared media between test and control", "Choose neighbouring cities for test and control", "Use national TV in the test regions"])],
    hints: ["The test group is a share of the regions.", "Test regions = regions × share; orders = weekly orders × share (even spread).", `${regions * share} regions, ${plain(weekly * share)} orders`],
    steps: [`${regions} × ${pct(100 * share)} = ${regions * share} regions`, `${plain(weekly)} × ${pct(100 * share)} = ${plain(weekly * share)} orders a week`, "With few units (regions), randomisation balances less: match regions on past sales, and check the groups tracked each other in the reference period."],
    takeaway: "In geo tests the unit is the region: the sample size is the number of regions, not the number of customers.",
  };
}

// ---------- RFM ----------

const rfmScore = (v, cuts, higherIsBetter) => {
  // cuts [c1, c2]: score 1, 2 or 3
  if (higherIsBetter) return v >= cuts[1] ? 3 : v >= cuts[0] ? 2 : 1;
  return v <= cuts[0] ? 3 : v <= cuts[1] ? 2 : 1;
};
export const RFM_CUTS = { recency: [30, 90], frequency: [2, 5], monetary: [100, 400] };
export function rfm(seed) {
  const r = rng("ana.rfm", seed);
  const c = { recency: r.pick([10, 45, 120, 200]), frequency: r.pick([1, 3, 6, 9]), monetary: r.pick([60, 180, 520, 900]) };
  const R = rfmScore(c.recency, RFM_CUTS.recency, false),
    F = rfmScore(c.frequency, RFM_CUTS.frequency, true),
    M = rfmScore(c.monetary, RFM_CUTS.monetary, true);
  // Segments from R and F: R 3 & F ≥ 2 active loyal; R ≤ 2 & F ≥ 2 at risk
  // (cooling down); F 1 & R ≥ 2 new or occasional; R 1 & F 1 lapsed.
  const segment = F >= 2 ? (R === 3 ? 0 : 1) : R >= 2 ? 2 : 3;
  const segments = ["Active loyal: reward and cross-sell", "At risk: win-back offer before they lapse", "New or occasional: nurture a second purchase", "Lapsed low value: low-cost reactivation only"];
  return {
    id: `ana.rfm@1-${seed}`,
    raw: { c },
    context: "RFM scores customers on Recency (days since last order), Frequency (orders in 12 months) and Monetary value (spend in 12 months), here from 1 to 3 with fixed cut-offs:",
    data: [
      { label: "R: 3 if ≤ 30 days, 2 if ≤ 90, else 1", value: `${c.recency} days` },
      { label: "F: 3 if ≥ 5 orders, 2 if ≥ 2, else 1", value: `${c.frequency} orders` },
      { label: "M: 3 if ≥ €400, 2 if ≥ €100, else 1", value: eur(c.monetary) },
    ],
    question: "Score this customer on R, F and M. Which segment and action fits (segments use R and F)?",
    fields: [number("r", "R score", R, 0), number("f", "F score", F, 0), number("m", "M score", M, 0), choice("Segment and action", segments, segment)],
    hints: ["Recency: fewer days is better. Frequency and monetary: more is better.", "Apply each cut-off; then read the segment from R and F: F ≥ 2 and R 3 → active loyal; F ≥ 2 and R ≤ 2 → at risk; F 1 and R ≥ 2 → new or occasional; F 1 and R 1 → lapsed low value.", `R ${R}, F ${F}, M ${M} → ${segments[segment]}`],
    steps: [`R: ${c.recency} days → ${R}; F: ${c.frequency} orders → ${F}; M: ${eur(c.monetary)} → ${M}`, `Segment: ${segments[segment]}`, "M then sets how much to invest in the action (a win-back offer is worth more for an M-3 customer)."],
    takeaway: "RFM is descriptive and simple: it ranks customers by past behaviour. Whether an action works for a segment is a question for a holdout test.",
  };
}

export function rfmValue(seed) {
  const r = rng("ana.rfm-value", seed);
  const segs = [
    { name: "Active loyal", n: r.step(500, 1500, 50), rev: r.step(300, 600, 10) },
    { name: "At risk", n: r.step(800, 2500, 50), rev: r.step(150, 350, 10) },
    { name: "New or occasional", n: r.step(3000, 8000, 100), rev: r.step(40, 90, 5) },
    { name: "Lapsed low value", n: r.step(4000, 12000, 100), rev: r.step(10, 30, 5) },
  ];
  const total = segs.reduce((s, x) => s + x.n * x.rev, 0),
    cust = segs.reduce((s, x) => s + x.n, 0);
  const winback = r.pick([0.05, 0.1, 0.15]),
    cost = r.pick([8, 12, 15]);
  const risk = segs[1];
  const net = risk.n * winback * risk.rev * 0.35 - risk.n * cost;
  return {
    id: `ana.rfm-value@1-${seed}`,
    raw: { segs, winback, cost },
    context: `Customer base by RFM segment (12-month revenue per customer). A win-back campaign for “At risk” costs ${eur(cost)} per customer contacted; the team assumes it keeps ${pct(100 * winback)} of them who would otherwise lapse, each bringing next year's revenue again at a 35% contribution rate.`,
    data: [],
    table: { caption: "Segments", columns: ["Segment", "Customers", "Revenue per customer"], rows: segs.map((x) => [x.name, plain(x.n), eur(x.rev)]) },
    question: "What share of customers and of revenue does “Active loyal” represent? What net contribution does the win-back campaign bring, under the team's assumption?",
    fields: [percent("custShare", "Active loyal: share of customers", (100 * segs[0].n) / cust), percent("revShare", "Active loyal: share of revenue", (100 * segs[0].n * segs[0].rev) / total), money("net", "Win-back net contribution", net)],
    hints: ["Revenue of a segment = customers × revenue per customer.", "Shares = segment ÷ total; net = customers × saved share × revenue × 35% − customers × cost.", `${pct((100 * segs[0].n) / cust)} of customers, ${pct((100 * segs[0].n * segs[0].rev) / total)} of revenue; net ${eur(net)}`],
    steps: [`Total revenue: ${eur(total)}; Active loyal: ${eur(segs[0].n * segs[0].rev)} = ${pct((100 * segs[0].n * segs[0].rev) / total)}, from ${pct((100 * segs[0].n) / cust)} of customers`, `Win-back: ${plain(risk.n)} × ${pct(100 * winback)} × ${eur(risk.rev)} × 35% − ${plain(risk.n)} × ${eur(cost)} = ${eur(net)}`, "The “saved” share is an assumption: only a holdout within the segment can measure it."],
    takeaway: "A few segments usually hold most of the revenue. Spend accordingly — and test whether the action changes behaviour, rather than rewarding customers who would have stayed.",
  };
}

// ---------- Forecasting ----------

function seasonalSeries(r) {
  const base = r.step(800, 1500, 50),
    trend = r.pick([0, 10, 20]);
  const season = [0.9, 0.85, 0.95, 1, 1.05, 1.1, 1.0, 0.95, 1.0, 1.1, 1.3, 1.6];
  return Array.from({ length: 24 }, (_, t) => Math.round((base + trend * t) * season[t % 12] + r.int(-30, 30)));
}
export function forecastNaive(seed) {
  const r = rng("ana.forecast", seed);
  const ys = seasonalSeries(r);
  const train = ys.slice(0, 21),
    test = ys.slice(21); // Oct–Dec of year 2
  const naive = test.map(() => train.at(-1));
  const seasonal = test.map((_, i) => ys[21 + i - 12]);
  return {
    id: `ana.forecast@1-${seed}`,
    raw: { ys },
    context: "Monthly orders for two years. Hold out the last three months (Oct–Dec of year 2) as the test period; forecasts may use only data up to September of year 2.",
    data: [],
    table: { caption: "Monthly orders", columns: ["Month", "Year 1", "Year 2"], rows: MONTHS.map((m, i) => [m, plain(ys[i]), i < 9 ? plain(ys[12 + i]) : `${plain(ys[12 + i])} (test)`]) },
    question: "Compare two forecasts on the test months: naive (last known value, September, for every month) and seasonal naive (same month last year). What is each one's mean absolute error, and which is better here?",
    fields: [number("naive", "MAE, naive", S.mae(test, naive)), number("seasonal", "MAE, seasonal naive", S.mae(test, seasonal)), choice("Better here", ["Seasonal naive", "Naive"], S.mae(test, seasonal) <= S.mae(test, naive) ? 0 : 1)],
    hints: ["Use only what was known in September of year 2.", "MAE = average of |actual − forecast| over Oct, Nov, Dec.", `Naive ${plain(S.mae(test, naive))}; seasonal ${plain(S.mae(test, seasonal))}`],
    steps: [`Naive: ${plain(train.at(-1))} each month → errors ${test.map((t) => plain(Math.abs(t - train.at(-1)))).join(", ")} → MAE ${plain(S.mae(test, naive))}`, `Seasonal naive: ${seasonal.map((v) => plain(v)).join(", ")} → errors ${test.map((t, i) => plain(Math.abs(t - seasonal[i]))).join(", ")} → MAE ${plain(S.mae(test, seasonal))}`],
    takeaway: "Always compare a model with simple baselines on a later, held-out period. A sophisticated model that cannot beat “same month last year” is not worth its complexity.",
  };
}

export function leakage(seed) {
  const r = rng("ana.leakage", seed);
  const actual = Array.from({ length: 4 }, () => r.step(900, 1600, 10));
  const fc = actual.map((a) => a + r.step(-120, 120, 10));
  if (fc.every((f, i) => f === actual[i])) fc[0] += 50;
  return {
    id: `ana.leakage@1-${seed}`,
    raw: { actual, fc },
    context: "A forecast of weekly orders for the next four weeks, made on Friday with the data available then, and the actual orders afterwards:",
    data: [],
    table: { caption: "Forecast vs actual", columns: ["Week", "Forecast", "Actual"], rows: actual.map((a, i) => [String(i + 1), plain(fc[i]), plain(a)]) },
    question: "What are the MAE and the MAPE? A colleague evaluates models by shuffling all weeks randomly into training and test sets. What is wrong with that for a forecast?",
    fields: [number("mae", "MAE", S.mae(actual, fc)), percent("mape", "MAPE", S.mape(actual, fc)), shuffled(r, "Problem with random splits", ["Leakage: the model learns from weeks after the ones it predicts; test periods must come after training", "None", "It makes the test set too small"])],
    hints: ["Errors are measured against what really happened, after the forecast.", "MAE = mean |actual − forecast|; MAPE = mean |actual − forecast| ÷ actual × 100.", `MAE ${plain(S.mae(actual, fc))}; MAPE ${pct(S.mape(actual, fc))}`],
    steps: [`Errors: ${actual.map((a, i) => plain(Math.abs(a - fc[i]))).join(", ")} → MAE ${plain(S.mae(actual, fc))}`, `Percentage errors: ${actual.map((a, i) => pct((100 * Math.abs(a - fc[i])) / a)).join(", ")} → MAPE ${pct(S.mape(actual, fc))}`, "Forecasts are evaluated in time order: train on the past, test on the future, as they will be used."],
    takeaway: "Leakage makes models look excellent in testing and fail in use. In time series, any information from after the forecast date is leakage.",
  };
}
