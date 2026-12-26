// Applied Statistics: the score that customers give, who did not answer, and
// whether a change is more than chance. Each case returns `raw`, so that tests
// can compute it again.
import { rng, round2, pct, plain } from "./kit.mjs";

const points = (key, label, expected) => ({ key, label: label + " (points)", unit: "pp", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const signed = (n, max = 2) => (n < 0 ? "−" : "") + plain(Math.abs(round2(n)), max);

// From the answers to the score.
export function surveyScore(seed) {
  const r = rng("stat.survey-score", seed);
  const n = r.step(80, 400, 20), high = Math.round((n * r.int(30, 60)) / 100), low = Math.round((n * r.int(8, 35)) / 100), middle = n - high - low;
  const sent = Math.round((n * 100) / r.int(6, 30) / 50) * 50;
  const p = (high / n) * 100, d = (low / n) * 100;
  return {
    id: `stat.survey-score@1-${seed}`,
    raw: { sent, high, middle, low },
    context: `The shop asked ${plain(sent)} customers: “Would you recommend us to a friend, from 0 to 10?” Here are the answers.`,
    data: [
      { label: "Customers who got the question", value: plain(sent) },
      { label: "Answers 9 or 10", value: plain(high) },
      { label: "Answers 7 or 8", value: plain(middle) },
      { label: "Answers from 0 to 6", value: plain(low) },
    ],
    question: "Which part of the customers answered? Which part of the answers is 6 or less? What is the score (NPS)? Write a minus sign if it is below zero.",
    fields: [percent("rate", "Customers who answered", (n / sent) * 100), percent("low", "Answers of 6 or less", d), points("score", "Score", p - d)],
    hints: [
      "Add the three lines first: it is the number of answers. The shares of the score are shares of the answers, not of the customers.",
      `${plain(high)} + ${plain(middle)} + ${plain(low)} = ${plain(n)} answers.`,
      "Score = share of 9 and 10 − share of 0 to 6. The answers 7 and 8 count in the total, and nowhere else.",
    ],
    steps: [
      `${plain(high)} + ${plain(middle)} + ${plain(low)} = ${plain(n)} answers, and ${plain(n)} ÷ ${plain(sent)} = ${pct((n / sent) * 100)}`,
      `9 or 10: ${plain(high)} ÷ ${plain(n)} = ${pct(p)}`,
      `0 to 6: ${plain(low)} ÷ ${plain(n)} = ${pct(d)}`,
      `Score: ${plain(round2(p))} − ${plain(round2(d))} = ${signed(p - d)}`,
    ],
    takeaway: `${pct(100 - (n / sent) * 100, 0)} of the customers said nothing. Always write this figure next to the score.`,
  };
}

// The happy ones answer more.
export function surveySilent(seed) {
  const r = rng("stat.survey-silent", seed);
  const loyal = r.step(200, 600, 50), once = r.step(1400, 3000, 100);
  const a = Math.round((loyal * r.int(30, 45)) / 100), b = Math.round((once * r.int(4, 8)) / 100), high = r.step(40, 65, 5), low = r.step(-20, 10, 5);
  const heard = (a * high + b * low) / (a + b), all = (loyal * high + once * low) / (loyal + once);
  const { options, expected } = r.shuffle(["Too good: the regular customers answered more", "Right: enough people answered", "Too bad: people who are not happy complain more"], 0);
  return {
    id: `stat.survey-silent@1-${seed}`,
    raw: { loyal, once, a, b, high, low },
    context: "The shop separates its regular customers from those who bought once. The two groups do not have the same score, and they did not answer as often.",
    table: {
      caption: "Customers, answers and scores",
      columns: ["Group", "Customers", "Answers", "Score of the group"],
      rows: [["Regular customers", plain(loyal), plain(a), signed(high)], ["Bought once", plain(once), plain(b), signed(low)]],
    },
    data: [],
    question: "What is the score of all the answers together? What would it be if everybody had answered, with the same score in each group? What do you say about the first one?",
    fields: [points("heard", "Score of all the answers", heard), points("all", "Score of all the customers", all), { key: "choice", type: "choice", label: "The score of all the answers is…", options, expected }],
    hints: [
      "It is a weighted average. Each group counts with its weight.",
      `For the answers, the weights are ${plain(a)} and ${plain(b)}. For the customers, they are ${plain(loyal)} and ${plain(once)}.`,
      `(${plain(loyal)} × ${signed(high)} + ${plain(once)} × ${signed(low)}) ÷ ${plain(loyal + once)}.`,
    ],
    steps: [
      `Regular customers: ${pct((a / loyal) * 100, 0)} answered. Bought once: ${pct((b / once) * 100, 0)}`,
      `All the answers: (${plain(a)} × ${signed(high)} + ${plain(b)} × ${signed(low)}) ÷ ${plain(a + b)} = ${signed(heard)}`,
      `All the customers: (${plain(loyal)} × ${signed(high)} + ${plain(once)} × ${signed(low)}) ÷ ${plain(loyal + once)} = ${signed(all)}`,
    ],
    takeaway: `Regular customers are ${pct((loyal / (loyal + once)) * 100, 0)} of the customers and ${pct((a / (a + b)) * 100, 0)} of the answers. More answers of the same kind would not repair it: look at each group alone, and count with the size of the groups. It supposes that, inside a group, those who are silent think like the others.`,
  };
}

// Is this change more than chance?
export function surveyChange(seed) {
  const r = rng("stat.survey-change", seed);
  const n = r.step(100, 500, 20), p = r.int(35, 60), d = r.int(10, 30), now = p - d;
  const margin = (196 * Math.sqrt((p + d) / 100 - (now / 100) ** 2)) / Math.sqrt(n);
  const before = r.step(60, 120, 5) / 10, both = Math.hypot(margin, before);
  // Half of the changes are clearly larger than their margin, half clearly smaller.
  const real = seed % 2 === 1, size = Math.max(2, Math.round((both * (real ? r.int(140, 190) : r.int(25, 65))) / 100)), change = r.chance(0.5) ? size : -size, last = now - change;
  const { options, expected } = r.shuffle(["Customers changed their mind: look for the reason", "It may be only chance: do not explain it", "Nothing changed, and these figures prove it"], real ? 0 : 1);
  return {
    id: `stat.survey-change@1-${seed}`,
    raw: { n, p, d, last, before },
    context: `Last quarter, the score was ${signed(last)}, with a margin of ${plain(before)} points on each side. This quarter, it is ${signed(now)}. The team ${change > 0 ? "opens a bottle" : "is worried"}.`,
    data: [
      { label: "Answers this quarter", value: plain(n) },
      { label: "Answers 9 or 10", value: pct(p) },
      { label: "Answers from 0 to 6", value: pct(d) },
      { label: "Margin of last quarter", value: `${plain(before)} points` },
    ],
    question: "What is the margin of this quarter, at 95%? What is the margin of the change between the two quarters? What do you say to the team?",
    fields: [points("margin", "Margin of this quarter", margin), points("both", "Margin of the change", both), { key: "choice", type: "choice", label: "What do you say?", options, expected }],
    hints: [
      "Margin = 1.96 × √((P + D − (P − D)²) ÷ answers). Take P and D as decimals, then multiply by 100 to have points.",
      `P + D − (P − D)² = ${plain(p / 100)} + ${plain(d / 100)} − ${plain(now / 100)}². The margin of a change is √(first margin² + second margin²).`,
      "Then compare the size of the change with its margin. Smaller: chance can explain it alone.",
    ],
    steps: [
      `√((${plain(p / 100)} + ${plain(d / 100)} − ${plain(now / 100)}²) ÷ ${plain(n)}) × 1.96 × 100 = ${plain(margin)} points`,
      `Margin of the change: √(${plain(round2(margin))}² + ${plain(before)}²) = ${plain(both)} points`,
      `Change: ${signed(now)} − ${last < 0 ? `(${signed(last)})` : signed(last)} = ${signed(change)} points`,
      real ? `${plain(size)} is larger than ${plain(both)}: chance alone would rarely do that` : `${plain(size)} is smaller than ${plain(both)}: the same customers could give this change without any reason`,
    ],
    takeaway: real ? "Something moved. The score does not say what: read the sentences that people wrote, and look at which group moved." : `With ${plain(n)} answers, a score moves by several points alone. Decide before the next quarter which change you will act on.`,
  };
}
