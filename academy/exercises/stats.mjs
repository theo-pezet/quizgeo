// Applied Statistics: exercise generators (Summit phase 4). Every expected
// answer comes from academy/stats/num.mjs, itself checked against SciPy and
// exact arithmetic; content.test.mjs recomputes each one independently.
// Data are fictional. Probabilities are asked as percentages.

import { rng, round2, eur, pct, plain } from "./kit.mjs";
import * as S from "../stats/num.mjs";
import { runningRate } from "../sim/stats.mjs";

const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 2) => ({ key, label, unit: "", expected: decimals ? Math.round(expected * 10 ** decimals) / 10 ** decimals : expected, decimals });
const points = (key, label, expected) => ({ key, label: label + " (percentage points)", unit: "pp", expected: round2(expected), decimals: 2 });
const near = (a, b) => Math.abs(a - b) < 0.011;
const shuffled = (r, label, options, correct = 0) => {
  const o = r.shuffle(options, correct);
  return choice(label, o.options, o.expected);
};
const list = (xs, f = plain) => xs.map((x) => f(x)).join(", ");
// Exact binomial coefficient for the small n used here.
const choose = (n, k) => {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return Math.round(c);
};

// ---------- Centre ----------

export function centreOutlier(seed) {
  const r = rng("stat.centre", seed);
  const base = Array.from({ length: 8 }, () => r.step(40, 90, 1));
  const spike = r.step(400, 900, 10); // a viral day, a marketplace feature…
  const xs = [...base, spike];
  const order = r.shuffle(xs.map((_, i) => i), 0).options; // shuffled display order
  const shown = order.map((i) => xs[i]);
  return {
    id: `stat.centre@1-${seed}`,
    raw: { xs: shown },
    context: "Orders per day over nine days at a small online shop. One day, a social post went viral.",
    data: shown.map((x, i) => ({ label: `Day ${i + 1}`, value: plain(x) })),
    question: "What are the mean and the median number of orders per day? Which better describes a typical day?",
    fields: [number("mean", "Mean", S.mean(shown)), number("median", "Median", S.median(shown)), shuffled(r, "Typical day", ["The median: the viral day pulls the mean up", "The mean: it uses every value", "Neither"])],
    hints: [
      "The mean adds everything and divides; the median is the middle value once the days are sorted.",
      "Mean = sum ÷ 9. Median = the 5th value of the 9 sorted values.",
      `Sorted: ${list([...shown].sort((a, b) => a - b))}. Mean ${plain(S.sum(shown))} ÷ 9 = ${plain(S.mean(shown))}; median ${plain(S.median(shown))}.`,
    ],
    steps: [`Sum: ${plain(S.sum(shown))}; mean = ${plain(S.sum(shown))} ÷ 9 = ${plain(S.mean(shown))}`, `Sorted: ${list([...shown].sort((a, b) => a - b))}; median (5th value) = ${plain(S.median(shown))}`, `The viral day (${plain(spike)}) lifts the mean far above most days; the median ignores how extreme it is.`],
    diagnose: (k, v) => (k === "median" && near(v, shown[4]) ? "Sort the values first: the median is the middle of the sorted list." : null),
    takeaway: "When one value is extreme, report the median for the typical case — and the mean when totals matter (the mean × days gives total orders).",
  };
}

export function modeBasket(seed) {
  const r = rng("stat.mode", seed);
  const top = r.int(1, 3);
  let xs;
  for (let attempt = 0; ; attempt++) {
    xs = Array.from({ length: 12 }, () => (r.chance(0.4) ? top : r.int(1, 6)));
    const m = S.modes(xs);
    if (m.length === 1) break;
  }
  return {
    id: `stat.mode@1-${seed}`,
    raw: { xs },
    context: "Number of items in each of the last 12 orders:",
    data: [{ label: "Items per order", value: list(xs) }],
    question: "What is the mode (the most common basket size), and the mean basket size?",
    fields: [number("mode", "Mode (items)", S.modes(xs)[0], 0), number("mean", "Mean (items)", S.mean(xs))],
    hints: ["Count how often each size appears.", "Mode = the most frequent value; mean = total items ÷ 12.", `Mode ${S.modes(xs)[0]}; mean ${plain(S.sum(xs))} ÷ 12 = ${plain(S.mean(xs))}`],
    steps: [...[1, 2, 3, 4, 5, 6].filter((v) => xs.includes(v)).map((v) => `${v} item${v > 1 ? "s" : ""}: ${xs.filter((x) => x === v).length} orders`), `Mode: ${S.modes(xs)[0]}; mean: ${plain(S.sum(xs))} ÷ 12 = ${plain(S.mean(xs))}`],
    takeaway: "The mode suits counts and categories (the most common basket, the most chosen size). A mean of 2.4 items describes no real basket.",
  };
}

// ---------- Quantiles ----------
// Nine values: with the type-7 method the quartiles fall exactly on the
// 3rd, 5th and 7th sorted values (no interpolation needed by hand).

export function quartiles(seed) {
  const r = rng("stat.quartiles", seed);
  const xs = Array.from({ length: 9 }, () => r.step(20, 140, 1));
  const s = [...xs].sort((a, b) => a - b);
  return {
    id: `stat.quartiles@1-${seed}`,
    raw: { xs },
    context: "Order values (€) of nine orders:",
    data: [{ label: "Order values (€)", value: list(xs) }],
    question: "Find the first quartile, the median, the third quartile and the interquartile range (IQR).",
    fields: [money("q1", "Q1", S.quantile(xs, 0.25)), money("median", "Median", S.median(xs)), money("q3", "Q3", S.quantile(xs, 0.75)), money("iqr", "IQR", S.quantile(xs, 0.75) - S.quantile(xs, 0.25))],
    hints: [
      "Sort the values. With nine values, Q1, the median and Q3 are the 3rd, 5th and 7th.",
      "Position of the q-quantile = 1 + (n − 1) × q: 3, 5 and 7 here. IQR = Q3 − Q1.",
      `Sorted: ${list(s)}. Q1 ${eur(s[2])}, median ${eur(s[4])}, Q3 ${eur(s[6])}, IQR ${eur(s[6] - s[2])}`,
    ],
    steps: [`Sorted: ${list(s)}`, `Q1 = 3rd value = ${eur(s[2])}; median = 5th = ${eur(s[4])}; Q3 = 7th = ${eur(s[6])}`, `IQR = ${eur(s[6])} − ${eur(s[2])} = ${eur(s[6] - s[2])}: the middle half of orders lies in this range.`],
    diagnose: (k, v) => (k === "q1" && near(v, xs[2]) ? "Sort the values before counting positions." : null),
    takeaway: "Quartiles describe the middle half of the data without being moved by extremes. Software uses several methods; on small samples they can differ slightly.",
  };
}

export function percentile(seed) {
  const r = rng("stat.percentile", seed);
  const xs = Array.from({ length: 21 }, () => r.step(1, 9, 1) + (r.chance(0.15) ? r.int(2, 6) : 0));
  const s = [...xs].sort((a, b) => a - b);
  return {
    id: `stat.percentile@1-${seed}`,
    raw: { xs },
    context: "Delivery times (days) of the last 21 parcels, sorted:",
    data: [{ label: "Delivery times (days)", value: list(s) }],
    question: "What is the 90th percentile of delivery time, and what does it mean for customers?",
    fields: [number("p90", "90th percentile (days)", S.quantile(xs, 0.9)), shuffled(r, "Meaning", ["About 90% of parcels arrive within this time; about 10% take longer", "90% of parcels take exactly this time", "The average parcel takes this time"])],
    hints: ["The 90th percentile leaves 90% of values at or below it.", "Position = 1 + (21 − 1) × 0.9 = 19: the 19th sorted value.", `19th value: ${plain(s[18])} days`],
    steps: [`Position 1 + 20 × 0.9 = 19`, `19th sorted value: ${plain(s[18])} days`, "A promise like “delivered within X days” is a percentile, not an average: the average hides the slow tail."],
    takeaway: "Service promises and page-load targets are set on high percentiles (P90, P95), because customers remember the slow cases.",
  };
}

// ---------- Spread ----------

export function spreadTwo(seed) {
  const r = rng("stat.spread", seed);
  const m = r.step(80, 160, 10);
  const dev = (k) => [-2 * k, -k, 0, k, 2 * k];
  const ka = r.pick([2, 3, 4]),
    kb = ka * r.pick([3, 4, 5]);
  const a = r.shuffle(dev(ka).map((d) => m + d), 0).options;
  const b = r.shuffle(dev(kb).map((d) => m + d), 0).options;
  return {
    id: `stat.spread@1-${seed}`,
    raw: { a, b },
    context: "Daily sales of two products over the same five days — the whole period the shop is studying (so these days are the population).",
    data: [
      { label: "Product A", value: list(a) },
      { label: "Product B", value: list(b) },
    ],
    question: "Both have the same mean. Compute each product's population standard deviation. Which is easier to stock for?",
    fields: [number("mean", "Mean daily sales", S.mean(a)), number("sdA", "Standard deviation A", S.sd(a, { sample: false })), number("sdB", "Standard deviation B", S.sd(b, { sample: false })), shuffled(r, "Easier to stock for", ["A: its sales vary much less around the same mean", "B: its sales vary more", "The same: same mean"])],
    hints: [
      "The standard deviation measures how far values typically are from the mean.",
      "Population SD = √(Σ(x − mean)² ÷ N), with N = 5.",
      `A: deviations ${list(a.map((x) => x - m))} → SD ${plain(S.sd(a, { sample: false }))}; B → SD ${plain(S.sd(b, { sample: false }))}`,
    ],
    steps: [`Mean of both: ${plain(m)}`, `A: Σ(x − ${m})² = ${plain(S.sum(a.map((x) => (x - m) ** 2)))}; ÷ 5 = ${plain(S.variance(a, { sample: false }))}; √ = ${plain(S.sd(a, { sample: false }))}`, `B: Σ(x − ${m})² = ${plain(S.sum(b.map((x) => (x - m) ** 2)))}; ÷ 5 = ${plain(S.variance(b, { sample: false }))}; √ = ${plain(S.sd(b, { sample: false }))}`],
    diagnose: (k, v) => (k === "sdA" && near(v, S.variance(a, { sample: false })) ? "That is the variance (squared units): take its square root." : k === "sdA" && near(v, S.sd(a)) ? "That divides by N − 1 (a sample). Here the five days are the whole population: divide by N." : null),
    takeaway: "Same average, very different risk: with B, a safety stock must cover much bigger swings.",
  };
}

// ---------- Population vs sample ----------

export function sampleSd(seed) {
  const r = rng("stat.sample", seed);
  const xs = Array.from({ length: 6 }, () => r.step(20, 80, 2));
  const pop = r.step(5000, 40000, 1000);
  return {
    id: `stat.sample@1-${seed}`,
    raw: { xs },
    context: `Six customers, chosen at random among the shop's ${plain(pop)} customers, report their monthly spend (€). We want to estimate the spread for all customers.`,
    data: [{ label: "Monthly spend (€)", value: list(xs) }],
    question: "Estimate the variance and the standard deviation of monthly spend among all customers.",
    fields: [number("var", "Sample variance (€²)", S.variance(xs)), money("sd", "Sample standard deviation", S.sd(xs))],
    hints: [
      "Six customers are a sample, used to estimate the whole population.",
      "Sample variance = Σ(x − mean)² ÷ (n − 1); SD = √variance.",
      `Mean ${plain(S.mean(xs))}; Σ(x − mean)² = ${plain(S.sum(xs.map((x) => (x - S.mean(xs)) ** 2)))}; ÷ 5 = ${plain(S.variance(xs))}; √ = ${plain(S.sd(xs))}`,
    ],
    steps: [`Mean: ${plain(S.sum(xs))} ÷ 6 = ${plain(S.mean(xs))}`, `Σ(x − mean)² = ${plain(S.sum(xs.map((x) => (x - S.mean(xs)) ** 2)))}`, `Sample variance: ÷ (6 − 1) = ${plain(S.variance(xs))}; SD = ${eur(S.sd(xs))}`, `(Dividing by 6 would give ${eur(S.sd(xs, { sample: false }))}, which underestimates the spread of all customers on average.)`],
    diagnose: (k, v) => (k === "sd" && near(v, S.sd(xs, { sample: false })) ? "That divides by n. Estimating from a sample, divide by n − 1." : k === "var" && near(v, S.variance(xs, { sample: false })) ? "Divide by n − 1 for a sample." : null),
    takeaway: "n − 1 corrects for the fact that a sample's values sit closer to their own mean than to the population's. With large samples the difference vanishes.",
  };
}

export function whichVariance(seed) {
  const r = rng("stat.which", seed);
  const xs = Array.from({ length: 5 }, () => r.step(10, 60, 2));
  const population = r.chance(0.5);
  return {
    id: `stat.which@1-${seed}`,
    raw: { xs, population },
    context: population
      ? "The company has exactly five stores. Last month's sales growth (%) of each store:"
      : "Five stores were picked at random among 400 franchise stores, to estimate how growth varies across the network. Their sales growth (%):",
    data: [{ label: "Growth (%)", value: list(xs) }],
    question: "Is this a population or a sample? Compute the standard deviation that fits the situation.",
    fields: [choice("Population or sample", ["Population: every store of interest is here", "Sample: used to estimate a larger group"], population ? 0 : 1), number("sd", "Standard deviation (percentage points)", S.sd(xs, { sample: !population }))],
    hints: ["Ask: do these values cover everything we want to describe, or do they stand for a larger group?", "Population: divide by N; sample: divide by n − 1. Then take the square root.", `Σ(x − ${plain(S.mean(xs))})² = ${plain(S.sum(xs.map((x) => (x - S.mean(xs)) ** 2)))}; ÷ ${population ? 5 : 4} → √ = ${plain(S.sd(xs, { sample: !population }))}`],
    steps: [population ? "All five stores are the population: divide by N = 5." : "Five stores out of 400: a sample, divide by n − 1 = 4.", `SD = ${plain(S.sd(xs, { sample: !population }))} points`],
    takeaway: "The same five numbers need a different formula depending on what they represent. Write down which one you used.",
  };
}

// ---------- Outliers and shape ----------

export function fencesOutliers(seed) {
  const r = rng("stat.fences", seed);
  const base = Array.from({ length: 8 }, () => r.step(30, 90, 1));
  const big = r.step(200, 500, 5);
  const xs = r.shuffle([...base, big], 0).options;
  const f = S.fences(xs);
  const count = xs.filter((x) => x < f.low || x > f.high).length;
  return {
    id: `stat.fences@1-${seed}`,
    raw: { xs },
    context: "Session lengths (seconds) of nine visits to a product page:",
    data: [{ label: "Session lengths (s)", value: list(xs) }],
    question: "Using the 1.5 × IQR rule, what is the upper fence and how many sessions are flagged as outliers?",
    fields: [number("iqr", "IQR (s)", f.iqr), number("high", "Upper fence (s)", f.high), number("count", "Sessions above the upper fence or below the lower one", count, 0)],
    hints: ["Find Q1 and Q3 (3rd and 7th sorted values of nine), then extend 1.5 IQR beyond them.", "Upper fence = Q3 + 1.5 × IQR; lower fence = Q1 − 1.5 × IQR.", `Q1 ${plain(f.q1)}, Q3 ${plain(f.q3)}, IQR ${plain(f.iqr)}; fences ${plain(f.low)} and ${plain(f.high)}; ${count} outside`],
    steps: [`Sorted: ${list([...xs].sort((a, b) => a - b))}`, `Q1 = ${plain(f.q1)}, Q3 = ${plain(f.q3)}, IQR = ${plain(f.iqr)}`, `Fences: ${plain(f.q1)} − 1.5 × ${plain(f.iqr)} = ${plain(f.low)}; ${plain(f.q3)} + 1.5 × ${plain(f.iqr)} = ${plain(f.high)}`, `${count} session${count === 1 ? "" : "s"} outside the fences`],
    takeaway: "A flagged value is a question, not a mistake: a bot, a tab left open, or a genuinely engaged visitor. Check before removing it, and say if you did.",
  };
}

export function skewShape(seed) {
  const r = rng("stat.skew", seed);
  const median = r.step(30, 80, 5);
  const mean = round2(median * r.pick([1.4, 1.6, 1.9, 2.3]));
  return {
    id: `stat.skew@1-${seed}`,
    raw: { mean, median },
    context: "Annual revenue per customer at an online shop: most customers buy once or twice, a few buy every month.",
    data: [
      { label: "Mean revenue per customer", value: eur(mean) },
      { label: "Median revenue per customer", value: eur(median) },
    ],
    question: "How far is the mean above the median, and what shape does that suggest?",
    fields: [money("gap", "Mean − median", mean - median), shuffled(r, "Shape", ["Right-skewed: a long tail of big spenders", "Symmetric", "Left-skewed: a tail of very small spenders"])],
    hints: ["Big values pull the mean towards them; the median barely moves.", "Gap = mean − median. A mean well above the median signals a long right tail.", `${eur(mean)} − ${eur(median)} = ${eur(mean - median)}`],
    steps: [`${eur(mean)} − ${eur(median)} = ${eur(mean - median)}`, "Mean far above median: right-skewed. Half of customers spend less than the median; a few big spenders lift the mean."],
    takeaway: "Revenue, order values and session lengths are usually right-skewed. Report the median with the mean, or the “typical customer” will look richer than they are.",
  };
}

// ---------- Probability ----------

export function conditional(seed) {
  const r = rng("stat.conditional", seed);
  const mobile = r.step(2000, 8000, 100),
    desktop = r.step(1000, 5000, 100);
  const cm = Math.round(mobile * r.pick([0.01, 0.015, 0.02])),
    cd = Math.round(desktop * r.pick([0.03, 0.035, 0.04]));
  const total = mobile + desktop,
    conv = cm + cd;
  return {
    id: `stat.conditional@1-${seed}`,
    raw: { mobile, desktop, cm, cd },
    context: "Last week's visitors by device:",
    data: [],
    table: { caption: "Visitors", columns: ["Device", "Converted", "Did not convert", "Total"], rows: [["Mobile", plain(cm), plain(mobile - cm), plain(mobile)], ["Desktop", plain(cd), plain(desktop - cd), plain(desktop)], ["Total", plain(conv), plain(total - conv), plain(total)]] },
    question: "What is the probability that a visitor converts? That a mobile visitor converts? That a converting visitor was on mobile?",
    fields: [percent("p", "P(convert)", (100 * conv) / total), percent("pm", "P(convert | mobile)", (100 * cm) / mobile), percent("mc", "P(mobile | convert)", (100 * cm) / conv)],
    hints: [
      "“Given” (|) restricts the table to one row or one column before dividing.",
      "P(convert) = converted ÷ all; P(convert | mobile) = mobile converted ÷ mobile visitors; P(mobile | convert) = mobile converted ÷ all converted.",
      `${plain(conv)} ÷ ${plain(total)}; ${plain(cm)} ÷ ${plain(mobile)}; ${plain(cm)} ÷ ${plain(conv)}`,
    ],
    steps: [`P(convert) = ${plain(conv)} ÷ ${plain(total)} = ${pct((100 * conv) / total)}`, `P(convert | mobile) = ${plain(cm)} ÷ ${plain(mobile)} = ${pct((100 * cm) / mobile)}`, `P(mobile | convert) = ${plain(cm)} ÷ ${plain(conv)} = ${pct((100 * cm) / conv)}: a different question, a different denominator`],
    diagnose: (k, v) => (k === "pm" && near(v, (100 * cm) / conv) ? "That is P(mobile | convert). For P(convert | mobile), divide by mobile visitors." : k === "mc" && near(v, (100 * cm) / mobile) ? "That is P(convert | mobile). Here, divide by all converting visitors." : null),
    takeaway: "P(A | B) and P(B | A) are different: “most buyers are on mobile” does not mean “mobile visitors buy a lot”.",
  };
}

export function independence(seed) {
  const r = rng("stat.independence", seed);
  const total = r.step(2000, 10000, 1000);
  const pa = r.pick([0.2, 0.25, 0.4]); // opened the email
  const pb = r.pick([0.05, 0.1]); // bought
  const indep = r.chance(0.5);
  const a = Math.round(total * pa);
  const both = indep ? Math.round(a * pb) : Math.round(a * pb * r.pick([2, 3]));
  const b = Math.round(total * pb);
  const pab = both / a,
    pB = b / total;
  return {
    id: `stat.independence@1-${seed}`,
    raw: { total, a, b, both },
    context: "An email campaign to all customers:",
    data: [
      { label: "Customers emailed", value: plain(total) },
      { label: "Opened the email", value: plain(a) },
      { label: "Bought this week", value: plain(b) },
      { label: "Opened and bought", value: plain(both) },
    ],
    question: "Compare P(bought) with P(bought | opened). Are opening and buying independent here?",
    fields: [percent("pb", "P(bought)", 100 * pB), percent("pba", "P(bought | opened)", 100 * pab), choice("Independent?", ["Yes: opening does not change the chance of buying", "No: buyers are more common among openers"], Math.abs(pab - pB) < 0.005 ? 0 : 1)],
    hints: ["Independent events: knowing one does not change the probability of the other.", "Compare bought ÷ all with (opened and bought) ÷ opened.", `${plain(b)} ÷ ${plain(total)} = ${pct(100 * pB)}; ${plain(both)} ÷ ${plain(a)} = ${pct(100 * pab)}`],
    steps: [`P(bought) = ${pct(100 * pB)}`, `P(bought | opened) = ${pct(100 * pab)}`, Math.abs(pab - pB) < 0.005 ? "Equal: in these figures, opening tells us nothing about buying." : "Different: openers buy more often. That is dependence — not proof that the email caused the purchases (engaged customers both open and buy)."],
    takeaway: "Dependence is a correlation between events, not a cause. Causal effects of an email are measured with a holdout group (chapter 7).",
  };
}

// ---------- Binomial ----------

export function binomial(seed) {
  const r = rng("stat.binomial", seed);
  const n = r.pick([10, 12, 15, 20]);
  const p = r.pick([0.05, 0.1, 0.15, 0.2]);
  const k = r.int(1, 3);
  return {
    id: `stat.binomial@1-${seed}`,
    raw: { n, p, k },
    context: `A sales rep makes ${n} calls a day. Each call independently ends in a sale with probability ${pct(p * 100)} (an assumption).`,
    data: [
      { label: "Calls (n)", value: plain(n) },
      { label: "P(sale) per call (p)", value: pct(p * 100) },
    ],
    question: `What is the probability of exactly ${k} sale${k > 1 ? "s" : ""} in a day, and of at least one sale?`,
    fields: [percent("exact", `P(exactly ${k})`, 100 * S.binomPmf(k, n, p)), percent("atLeast", "P(at least 1)", 100 * (1 - (1 - p) ** n))],
    hints: [
      "Binomial: n independent tries, the same probability each time.",
      `P(X = k) = C(n, k) × p^k × (1 − p)^(n − k); P(at least 1) = 1 − (1 − p)^n.`,
      `C(${n}, ${k}) = ${choose(n, k)}; ${pct(100 * S.binomPmf(k, n, p))}; 1 − ${plain(1 - p)}^${n} = ${pct(100 * (1 - (1 - p) ** n))}`,
    ],
    steps: [`C(${n}, ${k}) = ${choose(n, k)}; ${choose(n, k)} × ${plain(p)}^${k} × ${plain(1 - p)}^${n - k} = ${pct(100 * S.binomPmf(k, n, p))}`, `P(no sale) = ${plain(1 - p)}^${n} = ${pct(100 * (1 - p) ** n)}; at least one = ${pct(100 * (1 - (1 - p) ** n))}`],
    diagnose: (k2, v) => (k2 === "atLeast" && near(v, 100 * n * p) ? "n × p is the expected number of sales, not a probability: use 1 − P(no sale)." : null),
    takeaway: "Even with a fair chance per call, some days bring nothing. Judging a rep on one day is mostly judging chance.",
  };
}

export function binomialSpread(seed) {
  const r = rng("stat.binomial-spread", seed);
  const n = r.pick([20, 25, 30]);
  const p = r.pick([0.1, 0.2, 0.3]);
  const mu = n * p,
    sigma = Math.sqrt(n * p * (1 - p));
  const k = Math.max(0, Math.floor(mu) - r.int(2, 3));
  return {
    id: `stat.binomial-spread@1-${seed}`,
    raw: { n, p, k },
    context: `A landing page converts ${pct(p * 100)} of visitors (assumed known). Tomorrow morning, ${n} visitors will arrive.`,
    data: [
      { label: "Visitors (n)", value: plain(n) },
      { label: "Conversion probability (p)", value: pct(p * 100) },
    ],
    question: `What are the expected number of conversions and its standard deviation? What is the probability of ${k} conversions or fewer?`,
    fields: [number("mean", "Expected conversions", mu), number("sd", "Standard deviation", sigma), percent("cdf", `P(${k} or fewer)`, 100 * S.binomCdf(k, n, p))],
    hints: ["For a binomial, mean = n × p and SD = √(n × p × (1 − p)).", `P(X ≤ ${k}) = P(0) + P(1) + … + P(${k}), each from the binomial formula.`, `Mean ${plain(mu)}, SD ${plain(sigma)}; P(X ≤ ${k}) = ${pct(100 * S.binomCdf(k, n, p))}`],
    steps: [`Mean: ${n} × ${plain(p)} = ${plain(mu)}`, `SD: √(${n} × ${plain(p)} × ${plain(1 - p)}) = ${plain(sigma)}`, ...Array.from({ length: k + 1 }, (_, i) => `P(${i}) = ${pct(100 * S.binomPmf(i, n, p), 4)}`), `Total: ${pct(100 * S.binomCdf(k, n, p))}`],
    takeaway: "A morning far below average is not rare with small numbers. Before reacting to a dip, ask how likely it is by chance.",
  };
}

// ---------- Normal ----------

const Z_TABLE = [-2, -1.645, -1.5, -1.28, -1, -0.5, 0.5, 1, 1.28, 1.5, 1.645, 2];
const zRow = (z) => ({ label: `P(Z ≤ ${plain(z, 3)})`, value: pct(100 * S.normalCdf(z), 2) });

export function normalBelow(seed) {
  const r = rng("stat.normal", seed);
  const mu = r.step(2000, 6000, 100);
  const sigma = r.step(200, 800, 50);
  const z = r.pick(Z_TABLE);
  const x = mu + z * sigma;
  const shown = [z, ...r.shuffle(Z_TABLE.filter((v) => v !== z), 0).options.slice(0, 3)].sort((a, b) => a - b);
  return {
    id: `stat.normal@1-${seed}`,
    raw: { mu, sigma, x },
    context: `Daily revenue has been roughly bell-shaped around ${eur(mu)} with a standard deviation of ${eur(sigma)}. Assume a normal distribution (an approximation: real revenue has weekly patterns and outliers).`,
    data: [{ label: "Mean", value: eur(mu) }, { label: "Standard deviation", value: eur(sigma) }, ...shown.map(zRow)],
    question: `How many standard deviations is ${eur(x)} from the mean (z-score), and what share of days fall below ${eur(x)}?`,
    fields: [number("z", "z-score (3 decimals)", (x - mu) / sigma, 3), percent("below", `Share of days below ${eur(x)}`, 100 * S.normalCdf((x - mu) / sigma))],
    hints: ["Standardise: how many SDs away is the value?", "z = (x − mean) ÷ SD; then read P(Z ≤ z) in the table.", `z = (${eur(x)} − ${eur(mu)}) ÷ ${eur(sigma)} = ${plain(z, 3)}; P = ${pct(100 * S.normalCdf(z))}`],
    steps: [`z = (${eur(x)} − ${eur(mu)}) ÷ ${eur(sigma)} = ${plain(z, 3)}`, `P(Z ≤ ${plain(z, 3)}) = ${pct(100 * S.normalCdf(z))}`],
    diagnose: (k, v) => (k === "below" && near(v, 100 - 100 * S.normalCdf(z)) ? "That is the share above. “Below” is P(Z ≤ z)." : null),
    takeaway: "The normal model turns a mean and an SD into risks (“how often will a day fall below break-even?”) — only as well as the bell shape fits the data.",
  };
}

export function normalRange(seed) {
  const r = rng("stat.normal-range", seed);
  const mu = r.step(40, 90, 1);
  const sigma = r.step(4, 15, 1);
  const k = r.pick([1, 2, 3]);
  return {
    id: `stat.normal-range@1-${seed}`,
    raw: { mu, sigma, k },
    context: `Average order value is roughly normal with mean ${eur(mu)} and SD ${eur(sigma)} (an assumption).`,
    data: [{ label: "Mean", value: eur(mu) }, { label: "Standard deviation", value: eur(sigma) }, zRow(-k), zRow(k)],
    question: `Between which two values lie orders within ${k} standard deviation${k > 1 ? "s" : ""} of the mean, and what share of orders is that?`,
    fields: [money("low", "Lower bound", mu - k * sigma), money("high", "Upper bound", mu + k * sigma), percent("share", "Share within", 100 * (S.normalCdf(k) - S.normalCdf(-k)))],
    hints: ["Within k SDs: from mean − k × SD to mean + k × SD.", `Share = P(Z ≤ ${k}) − P(Z ≤ −${k}).`, `${eur(mu - k * sigma)} to ${eur(mu + k * sigma)}; ${pct(100 * S.normalCdf(k))} − ${pct(100 * S.normalCdf(-k))} = ${pct(100 * (S.normalCdf(k) - S.normalCdf(-k)))}`],
    steps: [`${eur(mu)} ± ${k} × ${eur(sigma)} → ${eur(mu - k * sigma)} to ${eur(mu + k * sigma)}`, `Share: ${pct(100 * S.normalCdf(k))} − ${pct(100 * S.normalCdf(-k))} = ${pct(100 * (S.normalCdf(k) - S.normalCdf(-k)))} (the 68–95–99.7 rule)`],
    takeaway: "About 68%, 95% and 99.7% of a normal distribution lie within 1, 2 and 3 SDs. Real order values are often skewed: check before relying on it.",
  };
}

// ---------- Sampling, bias, law of large numbers ----------

export function selectionBias(seed) {
  const r = rng("stat.bias", seed);
  const shareSubs = r.pick([20, 25, 30, 40]);
  const satSubs = r.pick([78, 82, 86, 90]);
  const satOthers = r.pick([48, 55, 60, 64]);
  const truth = (shareSubs * satSubs + (100 - shareSubs) * satOthers) / 100;
  return {
    id: `stat.bias@1-${seed}`,
    raw: { shareSubs, satSubs, satOthers },
    context: `A satisfaction survey was sent only to newsletter subscribers, who are ${shareSubs}% of customers. ${satSubs}% of them say they are satisfied. A later phone survey of other customers found ${satOthers}% satisfied.`,
    data: [
      { label: "Subscribers among customers", value: pct(shareSubs) },
      { label: "Satisfied subscribers", value: pct(satSubs) },
      { label: "Satisfied other customers", value: pct(satOthers) },
    ],
    question: "What did the newsletter survey report, and what is the satisfaction of all customers, weighting both groups by their share?",
    fields: [percent("survey", "Newsletter survey result", satSubs), percent("all", "All customers (weighted)", truth), shuffled(r, "What went wrong first", ["Selection bias: the sample was not representative of all customers", "The sample was too small", "Satisfaction cannot be measured"])],
    hints: ["Who could answer the first survey?", "Weighted = share of subscribers × their rate + share of others × their rate.", `${pct(shareSubs)} × ${pct(satSubs)} + ${pct(100 - shareSubs)} × ${pct(satOthers)} = ${pct(truth)}`],
    steps: [`Survey of subscribers only: ${pct(satSubs)}`, `All customers: ${plain(shareSubs / 100)} × ${satSubs} + ${plain(1 - shareSubs / 100)} × ${satOthers} = ${pct(truth)}`, "A bigger survey of subscribers would not fix this: more data from the wrong people stays wrong."],
    takeaway: "Sample size reduces random error, not bias. Ask first who could be in the sample.",
  };
}

export function lawLargeNumbers(seed) {
  const r = rng("stat.lln", seed);
  const p = r.pick([0.02, 0.03, 0.05, 0.08]);
  // Some simulated runs are, by chance, already close after 20 visitors;
  // for a clear first example we take the first run (seed, seed + 1e6, …)
  // where the early gap is at least 1 point and twice the final one. The
  // demo in the lesson shows every run, lucky or not.
  let at;
  for (let k = 0; ; k++) {
    const run = runningRate(seed + k * 1_000_000, p, 5000);
    at = [20, 200, 5000].map((n) => round2(run[n - 1] * 100));
    if (Math.abs(at[0] - p * 100) >= 1 && Math.abs(at[0] - p * 100) >= 2 * Math.abs(at[2] - p * 100)) break;
  }
  return {
    id: `stat.lln@1-${seed}`,
    raw: { p, at },
    simulated: true,
    context: `Simulated visitors arriving one by one on a page whose true conversion rate is ${pct(p * 100)} (known here because we simulated it — never in real life).`,
    data: [],
    table: { caption: "Observed conversion rate so far", columns: ["Visitors so far", "Observed rate"], rows: [["20", pct(at[0])], ["200", pct(at[1])], ["5,000", pct(at[2])]] },
    question: "How far is the observed rate from the true rate after 20 visitors and after 5,000 (in percentage points, as a positive gap)?",
    fields: [points("gap20", "Gap after 20 visitors", Math.abs(at[0] - p * 100)), points("gap5000", "Gap after 5,000 visitors", Math.abs(at[2] - p * 100)), shuffled(r, "What this shows", ["The law of large numbers: the observed rate settles near the true rate as visitors accumulate", "Early visitors convert better", "The true rate changes over time"])],
    hints: ["Gap = |observed − true|.", `True rate ${pct(p * 100)}: compare with each row.`, `|${pct(at[0])} − ${pct(p * 100)}| = ${plain(Math.abs(at[0] - p * 100))}; |${pct(at[2])} − ${pct(p * 100)}| = ${plain(Math.abs(at[2] - p * 100))}`],
    steps: [`After 20: |${pct(at[0])} − ${pct(p * 100)}| = ${plain(Math.abs(at[0] - p * 100))} points`, `After 5,000: |${pct(at[2])} − ${pct(p * 100)}| = ${plain(Math.abs(at[2] - p * 100))} points`, "With 20 visitors, one conversion more or less moves the rate by 5 points."],
    takeaway: "Early numbers jump around; averages over many independent visitors settle. It does not mean that a run of bad luck is “due” to be compensated.",
  };
}

// ---------- Standard error ----------

export function standardError(seed) {
  const r = rng("stat.se", seed);
  const n = r.pick([400, 900, 1600, 2500]);
  const k = Math.round(n * r.pick([0.02, 0.03, 0.04, 0.05]));
  const p = k / n;
  const se = S.seProportion(p, n);
  return {
    id: `stat.se@1-${seed}`,
    raw: { n, k },
    context: `A landing page had ${plain(n)} visitors and ${plain(k)} sign-ups.`,
    data: [
      { label: "Visitors", value: plain(n) },
      { label: "Sign-ups", value: plain(k) },
    ],
    question: "What is the observed rate, its standard error, and the standard error with four times as many visitors (same rate)?",
    fields: [percent("p", "Observed rate", 100 * p), points("se", "Standard error", 100 * se), points("se4", "Standard error with 4 × visitors", 100 * S.seProportion(p, 4 * n))],
    hints: ["The standard error measures how much the observed rate would vary from one sample to another.", "SE = √(p × (1 − p) ÷ n). Four times n divides it by √4 = 2.", `p = ${plain(p, 4)}; SE = √(${plain(p, 4)} × ${plain(1 - p, 4)} ÷ ${plain(n)}) = ${plain(100 * se)} points; with ${plain(4 * n)}: ${plain(100 * S.seProportion(p, 4 * n))}`],
    steps: [`Rate: ${plain(k)} ÷ ${plain(n)} = ${pct(100 * p)}`, `SE = √(${plain(p, 4)} × ${plain(1 - p, 4)} ÷ ${plain(n)}) = ${plain(se, 5)} = ${plain(100 * se)} points`, `×4 visitors: ${plain(100 * S.seProportion(p, 4 * n))} points (halved, not quartered)`],
    diagnose: (k2, v) => (k2 === "se4" && near(v, (100 * se) / 4) ? "SE shrinks with √n: four times the visitors halves it." : null),
    takeaway: "Precision grows slowly: to halve the uncertainty you need four times the traffic.",
  };
}

export function sdVsSe(seed) {
  const r = rng("stat.se-mean", seed);
  const n = r.pick([100, 225, 400, 625]);
  const s = r.step(20, 60, 5);
  const m = r.step(45, 90, 1);
  return {
    id: `stat.se-mean@1-${seed}`,
    raw: { n, s, m },
    context: `A random sample of ${plain(n)} orders: mean order value ${eur(m)}, standard deviation ${eur(s)}.`,
    data: [
      { label: "Orders sampled (n)", value: plain(n) },
      { label: "Mean order value", value: eur(m) },
      { label: "Standard deviation of order values", value: eur(s) },
    ],
    question: "What is the standard error of the mean order value? Which figure describes how different individual orders are?",
    fields: [money("se", "Standard error of the mean", S.seMean(s, n)), shuffled(r, "Spread of individual orders", ["The standard deviation", "The standard error", "Both equally"])],
    hints: ["SD: spread of individual orders. SE: uncertainty of the average.", "SE of the mean = SD ÷ √n.", `${eur(s)} ÷ √${plain(n)} = ${eur(s)} ÷ ${plain(Math.sqrt(n))} = ${eur(S.seMean(s, n))}`],
    steps: [`SE = ${eur(s)} ÷ √${plain(n)} = ${eur(S.seMean(s, n))}`, `Individual orders typically differ by about ${eur(s)} from the mean; the mean itself is known to within about ${eur(S.seMean(s, n))}.`],
    diagnose: (k, v) => (k === "se" && near(v, s / n) ? "Divide by the square root of n, not by n." : null),
    takeaway: "More data shrinks the standard error, not the standard deviation: customers do not become more alike because you sampled more of them.",
  };
}

// ---------- Confidence intervals ----------

const Z95 = 1.96;
export function ciProportion(seed) {
  const r = rng("stat.ci", seed);
  const n = r.pick([500, 800, 1000, 1500, 2000]);
  const k = Math.round(n * r.pick([0.04, 0.05, 0.08, 0.1, 0.12]));
  const p = k / n,
    se = S.seProportion(p, n),
    m = Z95 * se;
  return {
    id: `stat.ci@1-${seed}`,
    raw: { n, k },
    context: `${plain(n)} visitors, ${plain(k)} purchases. Both counts of purchases and of non-purchases are well above 10, so the normal approximation is reasonable. Use z = 1.96 for 95%.`,
    data: [
      { label: "Visitors", value: plain(n) },
      { label: "Purchases", value: plain(k) },
    ],
    question: "Give the 95% confidence interval for the conversion rate, and pick the correct interpretation.",
    fields: [
      points("margin", "Margin of error", 100 * m),
      percent("low", "Lower bound", 100 * (p - m)),
      percent("high", "Upper bound", 100 * (p + m)),
      shuffled(r, "Interpretation", ["The method gives intervals that contain the true rate in about 95% of samples; this one is our estimate of where it lies", "There is a 95% probability that the true rate is in this particular interval, whatever the method", "95% of visitors convert within this range"]),
    ],
    hints: ["Interval = observed rate ± 1.96 × standard error.", "SE = √(p(1 − p) ÷ n); margin = 1.96 × SE.", `p = ${pct(100 * p)}; SE = ${plain(100 * se, 3)} points; margin = ${plain(100 * m)} points → ${pct(100 * (p - m))} to ${pct(100 * (p + m))}`],
    steps: [`p = ${plain(k)} ÷ ${plain(n)} = ${pct(100 * p)}`, `SE = √(${plain(p, 4)} × ${plain(1 - p, 4)} ÷ ${plain(n)}) = ${plain(100 * se, 3)} points`, `Margin = 1.96 × SE = ${plain(100 * m)} points`, `95% CI: ${pct(100 * (p - m))} to ${pct(100 * (p + m))}`],
    takeaway: "The 95% describes the method over repeated samples, not this one interval: a given interval either contains the true rate or not. With few conversions, prefer the Wilson interval.",
  };
}

export function ciMean(seed) {
  const r = rng("stat.ci-mean", seed);
  const n = r.pick([64, 100, 144, 400]);
  const s = r.step(15, 50, 5);
  const m = r.step(40, 95, 1);
  const se = S.seMean(s, n);
  return {
    id: `stat.ci-mean@1-${seed}`,
    raw: { n, s, m },
    context: `A random sample of ${plain(n)} orders: mean ${eur(m)}, standard deviation ${eur(s)}. With n ≥ 30, use z = 1.96 for 95% (small samples need the t distribution, which gives wider intervals).`,
    data: [
      { label: "Orders (n)", value: plain(n) },
      { label: "Mean", value: eur(m) },
      { label: "Standard deviation", value: eur(s) },
    ],
    question: "Give the 95% confidence interval for the mean order value of all orders.",
    fields: [money("low", "Lower bound", m - Z95 * se), money("high", "Upper bound", m + Z95 * se)],
    hints: ["Interval = mean ± 1.96 × SE, with SE = SD ÷ √n.", `SE = ${eur(s)} ÷ √${n}.`, `SE = ${eur(se)}; margin = 1.96 × ${eur(se)} = ${eur(Z95 * se)} → ${eur(m - Z95 * se)} to ${eur(m + Z95 * se)}`],
    steps: [`SE = ${eur(s)} ÷ ${plain(Math.sqrt(n))} = ${eur(se)}`, `Margin = 1.96 × ${eur(se)} = ${eur(Z95 * se)}`, `95% CI: ${eur(m - Z95 * se)} to ${eur(m + Z95 * se)}`],
    diagnose: (k, v) => (k === "low" && near(v, m - Z95 * s) ? "Use the standard error (SD ÷ √n), not the SD: the interval is about the mean, not individual orders." : null),
    takeaway: "This interval is about the average order, not individual orders: most single orders lie far outside it.",
  };
}

export function sampleSize(seed) {
  const r = rng("stat.n", seed);
  const p = r.pick([0.02, 0.03, 0.05, 0.1]);
  const mPts = r.pick([0.5, 1, 2]);
  const raw = (Z95 ** 2 * p * (1 - p)) / (mPts / 100) ** 2;
  const n = Math.ceil(raw - 1e-9);
  return {
    id: `stat.n@1-${seed}`,
    raw: { p, mPts },
    context: `Before a survey or a test, you expect a rate around ${pct(p * 100)} and want a 95% margin of error of ±${plain(mPts)} percentage points.`,
    data: [
      { label: "Expected rate", value: pct(p * 100) },
      { label: "Target margin (±)", value: plain(mPts) + " points" },
    ],
    question: "How many observations are needed (round up)? And for half that margin?",
    fields: [number("n", "Observations needed", n, 0), number("n2", "For half the margin", Math.ceil((Z95 ** 2 * p * (1 - p)) / (mPts / 200) ** 2 - 1e-9), 0)],
    hints: ["Turn the margin formula around: margin = 1.96 × √(p(1 − p) ÷ n).", "n = 1.96² × p(1 − p) ÷ margin², with the margin as a proportion. Round up.", `1.96² × ${plain(p)} × ${plain(1 - p)} ÷ ${plain(mPts / 100, 4)}² = ${plain(raw)} → ${plain(n)}`],
    steps: [`n = 3.8416 × ${plain(p)} × ${plain(1 - p)} ÷ ${plain(mPts / 100, 4)}² = ${plain(raw)} → ${plain(n)}`, `Half the margin: four times as many, ${plain(Math.ceil((Z95 ** 2 * p * (1 - p)) / (mPts / 200) ** 2 - 1e-9))}`],
    takeaway: "Small rates and tight margins need large samples. Decide the precision you need before collecting data, not after.",
  };
}

// ---------- Correlation ----------

export function correlation(seed) {
  const r = rng("stat.correlation", seed);
  const sx = r.step(500, 2000, 100);
  const sy = r.step(2000, 9000, 500);
  const rho = r.pick([0.35, 0.6, 0.82, 0.9]);
  const cov = round2(rho * sx * sy);
  return {
    id: `stat.correlation@1-${seed}`,
    raw: { sx, sy, cov },
    context: "Weekly ad spend and weekly sales over two years. Both rise every November–December.",
    data: [
      { label: "SD of weekly ad spend", value: eur(sx) },
      { label: "SD of weekly sales", value: eur(sy) },
      { label: "Covariance of spend and sales (€²)", value: plain(cov) },
    ],
    question: "What is the correlation coefficient? What does it show?",
    fields: [number("r", "Correlation r", cov / (sx * sy)), shuffled(r, "It shows", ["That spend and sales move together — possibly both driven by the season, so not the effect of ads", "That each euro of ads causes sales", "Nothing: correlation is meaningless"])],
    hints: ["Correlation is the covariance rescaled to lie between −1 and 1.", "r = covariance ÷ (SD of x × SD of y).", `${plain(cov)} ÷ (${plain(sx)} × ${plain(sy)}) = ${plain(cov / (sx * sy))}`],
    steps: [`r = ${plain(cov)} ÷ (${plain(sx)} × ${plain(sy)}) = ${plain(cov / (sx * sy))}`, "Both series peak at Christmas: the season can create the correlation even if ads add little. Only an experiment (or careful modelling) separates the two."],
    takeaway: "Correlation is a clue, not a cause. Look for a third factor (season, promotion, price) that moves both.",
  };
}

export function selfSelection(seed) {
  const r = rng("stat.selection", seed);
  const appUsers = r.step(1000, 5000, 100),
    others = r.step(8000, 30000, 1000);
  const spendApp = r.step(180, 320, 10),
    spendOthers = r.step(70, 140, 5);
  return {
    id: `stat.selection@1-${seed}`,
    raw: { spendApp, spendOthers },
    context: `Customers who installed the mobile app (${plain(appUsers)}) spent more this year than the others (${plain(others)}). The product team says: “the app makes customers spend more”.`,
    data: [
      { label: "Average spend, app users", value: eur(spendApp) },
      { label: "Average spend, others", value: eur(spendOthers) },
    ],
    question: "How much more, and how many times more, do app users spend? Does this prove the app's effect?",
    fields: [money("diff", "Difference", spendApp - spendOthers), number("ratio", "Ratio (×)", spendApp / spendOthers), shuffled(r, "Does it prove the app's effect?", ["No: loyal customers are more likely to install the app (self-selection)", "Yes: the difference is large", "Yes, if the groups are large"])],
    hints: ["Who chooses to install a shop's app?", "Difference = app − others; ratio = app ÷ others.", `${eur(spendApp)} − ${eur(spendOthers)} = ${eur(spendApp - spendOthers)}; ÷ → ${plain(spendApp / spendOthers)}×`],
    steps: [`${eur(spendApp)} − ${eur(spendOthers)} = ${eur(spendApp - spendOthers)}; ratio ${plain(spendApp / spendOthers)}×`, "The groups chose themselves: the most engaged customers install the app. To measure the app's effect, compare randomly assigned groups (e.g. invite a random half to install it)."],
    takeaway: "When people choose their group, differences between groups mix the effect with who chose it.",
  };
}

// ---------- Version 2 (Summit phase 4, slice 2 review) ----------
// Same cases as @1 (same seeds, same figures); wording nuanced: mean vs
// median is a tendency of skewed data, not a theorem, and n ≥ 30 is a
// minimum, not a guarantee of normality. @1 stays published unchanged.
export function skewShape2(seed) {
  const e = skewShape(seed);
  return {
    ...e,
    id: `stat.skew@2-${seed}`,
    hints: [e.hints[0], "Gap = mean − median. A mean well above the median usually signals a long right tail (check with a histogram).", e.hints[2]],
    steps: [e.steps[0], "Mean far above median: most likely right-skewed — usual for revenue. Half of customers spend less than the median; a few big spenders lift the mean. A histogram would confirm the shape."],
  };
}
export function ciMean2(seed) {
  const e = ciMean(seed);
  return {
    ...e,
    id: `stat.ci-mean@2-${seed}`,
    context: e.context.replace("With n ≥ 30, use z = 1.96 for 95% (small samples need the t distribution, which gives wider intervals).", "Use z = 1.96 for 95%. Here n is large and the order values are not extremely skewed; n ≥ 30 alone would not guarantee that the normal approximation holds (small samples need the t distribution, very skewed data many more observations)."),
  };
}
