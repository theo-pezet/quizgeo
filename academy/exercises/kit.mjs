// Small toolkit shared by exercise generators.
//
// A generator is a pure function (seed) -> exercise. It is registered with
// an id and a version ("math.percent-of@1"); an attempt stores that
// reference plus a snapshot of what was shown, so a generator can evolve by
// adding a new version without changing any past attempt.
//
// Exercise shape:
// {
//   id,                       case id, e.g. "math.percent-of@1-42"
//   context,                  one or two sentences, plain English
//   data: [{ label, value }], figures shown, already formatted
//   chart?: { title, unit, labels: [], values: [] }   simple bar chart
//   question,                 what to compute or choose
//   fields: [{ key, label, unit: "€"|"%"|"×"|"pp"|"", expected, decimals }]
//           or one { key: "choice", type: "choice", options: [], expected }
//   hints: [method, formula, calculation]   progressive
//   steps: [string]           worked correction, with the real figures
//   diagnose(key, value)      optional: message for a typical mistake
//   takeaway                  professional interpretation
// }

import { stream } from "../sim/prng.mjs";
import { round2 } from "../finance-engine.mjs";

export { round2 };

export function rng(id, seed) {
  const r = stream(seed, id);
  return {
    int: (a, b) => a + Math.floor(r() * (b - a + 1)),
    pick: (list) => list[Math.floor(r() * list.length)],
    // A multiple of `step` between a and b (inclusive).
    step: (a, b, step) => a + step * Math.floor(r() * (Math.floor((b - a) / step) + 1)),
    chance: (p) => r() < p,
    // Options in a seed-dependent order; returns where the right one went.
    shuffle(options, correct) {
      const order = options.map((o, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
      return { options: order.map((i) => options[i]), expected: order.indexOf(correct) };
    },
  };
}

const num = (n, max = 2) =>
  n.toLocaleString("en-GB", { maximumFractionDigits: max, minimumFractionDigits: 0 });
// Money shows cents only when there are some: €48, €43.20.
export const eur = (n) => {
  const a = Math.abs(round2(n));
  const text = a.toLocaleString("en-GB", { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return (n < 0 && a > 0 ? "−€" : "€") + text;
};
export const pct = (n, max = 2) => num(n, max) + "%";
export const times = (n) => num(n) + "×";
export const plain = (n, max = 2) => num(n, max);

// Close to the expected value but not within rounding: usually a figure
// rounded too early in the calculation.
export const roundedTooEarly = (value, expected) =>
  expected !== 0 && Math.abs(value - expected) / Math.abs(expected) < 0.01;
