// Later versions of exercises whose published version stays unchanged. Two
// reasons, and nothing else changes:
//
// - exact figures: the published version rounds an amount to the cent in the
//   middle of the calculation. With 1,000 orders, half a cent becomes €5, so
//   a learner who rounds only at the end was marked wrong. The later version
//   only shows cases where every step falls on a whole cent, or where the
//   figures printed in the correction give the printed result.
// - wording: "1 points", "a 80% margin", and "p = 0", which no p-value is.

const whole = (x) => Math.abs(x - Math.round(x)) < 1e-6;
const to = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
// Prices are in euros and rates in percent, so price × rate is in cents.
const month = (x) => whole(x.price * x.feeRate);

// exercise id -> { from: version it starts from, exact?: raw figures => boolean,
//                  text?: (text, raw figures) => text }
export const REVISED = {
  "fin.contribution": { from: 1, exact: month },
  "fin.month": { from: 1, exact: month },
  "fin.price-cut": { from: 1, exact: (x) => month(x) && whole(x.price * (100 - x.cut)) && whole((x.price * (100 - x.cut) * x.feeRate) / 100) },
  "acq.max-cac": { from: 1, exact: (x) => whole(x.aov * x.feeRate) },
  "acq.chain": {
    from: 1,
    exact: (x) => whole((10 * x.cpmValue) / x.ctrRate),
    // The published correction shows a 2.5% rate as 0.03.
    text: (t, x) => (x.cvr === 2.5 ? t.replace("÷ 0.03 =", "÷ 0.025 =") : t),
  },
  "cust.churn-compound": {
    from: 1,
    exact: (x) => {
      const share = (1 - x.churn / 100) ** x.months;
      return Math.round(x.start * to(share, 4)) === Math.round(x.start * share);
    },
  },
  "ana.geo": { from: 1, exact: (x) => to(x.tPre * to(x.cPost / x.cPre, 4), 2) === to((x.tPre * x.cPost) / x.cPre, 2) },
  "exp.small-win": { from: 1, exact: (x) => to((x.k2 - x.k1) / x.n, 5) === to((x.k2 - x.k1) / x.n, 9) },
  "cust.aov-freq": { from: 1, text: (t) => t.replace("Three different denominators: per order, per customer.", "Look at what is below the line each time: orders, or customers.") },
  "math.percent-of": { from: 1 },
  "math.points": { from: 1 },
  "math.headline": { from: 2 },
  "fin.margin-markup": { from: 1 },
  "fin.price-markup": { from: 1 },
  "stat.mode": { from: 1 },
  "stat.binomial-spread": { from: 1 },
  "stat.n": { from: 1 },
  "exp.lift": { from: 1 },
  "exp.newcombe": { from: 2 },
  "exp.ztest": { from: 1 },
  "exp.srm": { from: 2 },
  // A quarter of ten regions was "2.5 regions".
  "ana.geo-design": { from: 2, exact: (x) => whole(x.regions * x.share) },
  "ana.rfm": { from: 1 },
  "exec.quality": { from: 2 },
};

export const wording = (text) =>
  text
    .replace(/(^|[^\d.,])1 (percentage point|point|order|conversion)s\b/g, (_, before, word) => `${before}1 ${word}`)
    .replace(/\bp = 0(?![.\d])/g, "p < 0.0001")
    .replace(/\b(a|A) (?=(?:8\d?|11|18)(?:\.\d+)?%)/g, "$1n ");

// Applies `change` to every text of a value, whatever its shape.
export const texts = (x, change) =>
  typeof x === "string"
    ? change(x)
    : Array.isArray(x)
      ? x.map((v) => texts(v, change))
      : x && typeof x === "object"
        ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, texts(v, change)]))
        : x;

const STEP = 1_000_003;
export function revise(id, make) {
  const { from, exact, text = (t) => t } = REVISED[id];
  return (seed) => {
    let ex = make(seed);
    // The next cases of the same series, until one has exact figures.
    for (let k = 1; exact && !exact(ex.raw) && k < 200; k++) ex = make(seed + k * STEP);
    const { raw, diagnose, id: _shown, ...rest } = ex;
    return {
      ...texts(rest, (t) => wording(text(t, raw))),
      id: `${id}@${from + 1}-${seed}`,
      ...(raw === undefined ? {} : { raw }),
      ...(diagnose ? { diagnose: (key, value) => { const m = diagnose(key, value); return m && wording(m); } } : {}),
    };
  };
}
