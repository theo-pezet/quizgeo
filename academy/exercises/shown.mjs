// Later versions of exercises whose correction gave a result without its
// calculation ("Growth: 50%"). Someone who was wrong needs the calculation.
// Same cases, same questions, same expected values: only the steps change.
import { eur, plain as num } from "./kit.mjs";

const n2 = (x) => num(x, 2);
const pct = (x) => `${n2(x)}%`;
const signed = (x) => (x < 0 ? `−${n2(-x)}` : n2(x));
const mean = (xs) => xs.reduce((t, x) => t + x, 0) / xs.length;
const swap = (i, ...lines) => (steps) => [...steps.slice(0, i), ...lines, ...steps.slice(i + 1)];

// follow: a field that can be calculated from other answers, for progress.mjs.
// exercise id -> { from: version it starts from, steps: (raw, expected by key, steps) => new steps }
export const SHOWN_STEPS = {
  "math.successive": { from: 1, steps: (x, f) => swap(1, `Together: ${n2(1 + x.up / 100)} × ${n2(1 - x.down / 100)} = ${num((1 + x.up / 100) * (1 - x.down / 100), 4)}, and ${num((1 + x.up / 100) * (1 - x.down / 100), 4)} − 1 = ${signed(f.net)}% overall`) },
  "cust.churn-change": { from: 1, steps: (x, f) => swap(2, `Increase: ${eur(f.after)} ÷ ${eur(f.before)} − 1 = ${pct(f.change)}, for a churn drop of only ${x.before - x.after} point${x.before - x.after === 1 ? "" : "s"}`) },
  "bud.op-leverage": { from: 1, steps: (x, f) => swap(2, `Growth: ${eur(f.op1)} ÷ ${eur((x.revenue * x.rate) / 100 - x.fixed)} − 1 = ${pct(f.change)}, for ${n2(x.growth)}% more revenue`) },
  "bud.variance": { from: 1, steps: (x, f) => (steps) => swap(0, steps[0].replace(/, .*$/, ""), `In %: ${eur(f.rev)} ÷ ${eur(x.budRev)} of budget = ${signed(f.revPct)}%: ${f.rev < 0 ? "unfavourable" : "favourable"}`)(steps) },
  "bud.variance-split": { from: 1, steps: (x, f) => swap(2, `Total: ${eur(f.volume)} ${f.aov < 0 ? "−" : "+"} ${eur(Math.abs(f.aov))} = ${eur(f.total)}`, `Check: ${eur(x.actOrders * x.actAov)} − ${eur(x.budOrders * x.budAov)} = ${eur(f.total)}`) },
  "exp.lift": {
    from: 2,
    follow: { abs: [{ from: ["a", "b"], value: (v) => v.b - v.a }], rel: [{ from: ["a", "b"], value: (v) => 100 * (v.b / v.a - 1) }, { from: ["a", "abs"], value: (v) => (100 * v.abs) / v.a }] },
    steps: (x, f) =>
      swap(
        1,
        `Absolute: ${pct(f.b)} − ${pct(f.a)} = ${signed(f.abs)} ${Math.abs(f.abs) === 1 ? "point" : "points"}`,
        `Relative: (${num(x.k2, 0)} ÷ ${num(x.n2, 0)}) ÷ (${num(x.k1, 0)} ÷ ${num(x.n1, 0)}) − 1 = ${signed(f.rel)}%. Start from the counts: a rate already rounded moves the result.`,
      ),
  },
  "exp.ztest": {
    from: 2,
    follow: { z: [{ from: ["se"], value: (v, x) => (100 * (x.k2 - x.k1)) / x.n / v.se }] },
    steps: (x, f) => (steps) => swap(2, `Difference: (${num(x.k2, 0)} − ${num(x.k1, 0)}) ÷ ${num(x.n, 0)} = ${num((100 * (x.k2 - x.k1)) / x.n, 3)} ${num((100 * (x.k2 - x.k1)) / x.n, 3) === "1" ? "point" : "points"}`, steps[2])(steps),
  },
  "exp.mde": { from: 2, follow: { rel: [{ from: ["mde"], value: (v, x) => v.mde / x.p }] }, steps: (x, f) => { const mde = 2.8 * Math.sqrt((2 * x.p * (1 - x.p)) / x.n) * 100; return swap(1, `× 2.8 = ${num(mde, 4)} points, so ${n2(f.mde)}`, `Relative: ${num(mde, 4)} ÷ ${n2(100 * x.p)} = ${pct(f.rel)} of the baseline`); } },
  "exp.small-win": { from: 2, steps: (x, f) => (steps) => swap(0, `Relative lift: ${num(x.k2, 0)} ÷ ${num(x.k1, 0)} − 1 = ${pct(f.rel)} (same number of users in both groups)`, `Absolute lift: (${num(x.k2, 0)} − ${num(x.k1, 0)}) ÷ ${num(x.n, 0)} = ${num((100 * (x.k2 - x.k1)) / x.n, 4)} points; ${steps[0].split("; ")[2]}`)(steps) },
  "exp.novelty": { from: 2, steps: (x, f) => swap(0, `Week 1: ${signed(x.weeks[0])}%, read in the table`, `Weeks 3–4: (${x.weeks.slice(2).map(signed).join(" + ")}) ÷ 2 = ${signed(f.late)}%`) },
  "exp.value": {
    from: 1,
    steps: (x, f) =>
      swap(
        1,
        ...[["Low end", x.low, f.gLow], ["Estimate", x.mid, f.gMid], ["High end", x.high, f.gHigh]].map(([name, lift, gain]) => `${name}: ${eur(x.visitors * 12 * 0.01 * x.value)} × ${signed(lift)} = ${eur(gain)}`),
      ),
  },
  "exp.incrementality": { from: 1, steps: (x, f) => swap(1, `Attributed ROAS: ${num(x.attributed, 0)} × ${eur(x.aov)} ÷ ${eur(x.spend)} = ${n2(f.roas)}×`, `Incremental ROAS: ${num(x.incremental, 0)} × ${eur(x.aov)} ÷ ${eur(x.spend)} = ${n2(f.iroas)}×`) },
  "stat.se": { from: 1, follow: { se4: [{ from: ["se"], value: (v) => v.se / 2 }] }, steps: (x, f) => { const se = 100 * Math.sqrt(((x.k / x.n) * (1 - x.k / x.n)) / x.n); return swap(2, `Four times as many visitors: ${num(se, 4)} ÷ √4 = ${n2(f.se4)} points. Halved, not divided by four.`); } },
  "stat.ci": { from: 2, steps: (x, f) => { const p = (100 * x.k) / x.n; return swap(3, `Lower bound: ${pct(p)} − ${n2(f.margin)} = ${pct(f.low)}`, `Upper bound: ${pct(p)} + ${n2(f.margin)} = ${pct(f.high)}`); } },
  "stat.ci-mean": { from: 2, steps: (x, f) => { const m = (1.96 * x.s) / Math.sqrt(x.n); return swap(2, `Lower bound: ${eur(x.m)} − ${eur(m)} = ${eur(f.low)}`, `Upper bound: ${eur(x.m)} + ${eur(m)} = ${eur(f.high)}`); } },
  "stat.selection": { from: 2, steps: (x, f) => swap(0, `How much more: ${eur(x.spendApp)} − ${eur(x.spendOthers)} = ${eur(f.diff)}`, `How many times more: ${eur(x.spendApp)} ÷ ${eur(x.spendOthers)} = ${n2(f.ratio)}×`) },
  "ana.geo": { from: 2, steps: (x, f) => swap(2, `Expected without the campaign: ${num(x.tPre, 0)} × ${num(x.cPost / x.cPre, 4)} = ${n2(f.expected)}`, `Lift: ${num(x.tPost, 0)} ÷ ${n2(f.expected)} − 1 = ${signed(f.lift)}%`) },
  "ana.regression": {
    from: 2,
    follow: {
      a: [{ from: ["b"], value: (v, x) => mean(x.ys) - v.b * mean(x.xs) }],
      pred: [{ from: ["a", "b"], value: (v, x) => v.a + v.b * x.x0 }],
    },
    steps: (x, f) => (steps) => [`${steps[0]}, so ${n2(f.b)}`, `${steps[1]}, so ${signed(f.a)}. Keep four decimals until the end.`, ...steps.slice(2)],
  },
  "ana.rfm-value": {
    from: 1,
    steps: (x, f) => {
      const [a] = x.segs, people = x.segs.reduce((t, s) => t + s.n, 0), revenue = x.segs.reduce((t, s) => t + s.n * s.rev, 0);
      return swap(0, `Customers: ${num(a.n, 0)} ÷ ${num(people, 0)} = ${pct(f.custShare)} are active and loyal`, `Revenue: ${num(a.n, 0)} × ${eur(a.rev)} ÷ ${eur(revenue)} = ${pct(f.revShare)} comes from them`);
    },
  },
  "ana.forecast": {
    from: 1,
    steps: (x, f) => (steps) => {
      const mae = (line, value) => { const errors = /errors ([\d, ]+) →/.exec(line)[1].trim().split(", "); return line.replace(/→ MAE.*$/, `→ MAE = (${errors.join(" + ")}) ÷ ${errors.length} = ${n2(value)}`); };
      return [mae(steps[0], f.naive), mae(steps[1], f.seasonal), ...steps.slice(2)];
    },
  },
  "ana.leakage": {
    from: 2,
    steps: (x, f) => {
      const errors = x.actual.map((a, i) => Math.abs(a - x.fc[i]));
      const shares = errors.map((e, i) => (100 * e) / x.actual[i]);
      return (steps) => [
        `MAE: (${errors.map((e) => num(e, 0)).join(" + ")}) ÷ ${errors.length} = ${n2(f.mae)}`,
        `Each error in % of the actual orders: ${errors.map((e, i) => `${num(e, 0)} ÷ ${num(x.actual[i], 0)} = ${pct(shares[i])}`).join("; ")}`,
        `MAPE: (${shares.map(n2).join(" + ")}) ÷ ${shares.length} = ${pct(f.mape)}`,
        ...steps.slice(2),
      ];
    },
  },
  "exec.missing": { from: 2, steps: (x, f) => swap(0, `Revenue: ${eur(x.rev1)} ÷ ${eur(x.rev0)} − 1 = ${pct(f.rev)}`, `Ads: ${eur(x.ads1)} ÷ ${eur(x.ads0)} − 1 = ${pct(f.ads)}`) },
};

export function showSteps(id, make) {
  const { from, steps, follow } = SHOWN_STEPS[id];
  return (seed) => {
    const ex = make(seed);
    const expected = Object.fromEntries(ex.fields.map((f) => [f.key, f.expected]));
    return { ...ex, id: `${id}@${from + 1}-${seed}`, steps: steps(ex.raw, expected)(ex.steps), ...(follow ? { follow } : {}) };
  };
}
