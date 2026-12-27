// Hiring one person: the real cost of the first year, a choice made with the
// same scale for everybody, and what the job must bring. Returns `raw`.
import { rng, round2, plain, eur } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });

export function hiringCost(seed) {
  const r = rng("exec.hiring-cost", seed);
  const salary = r.pick([2400, 2600, 2800, 3000, 3200]), charges = r.pick([25, 30, 40]), start = r.pick([3000, 4500, 6000]), learn = r.pick([2, 4, 6]);
  const month = salary * (1 + charges / 100), year = month * 12 + start, useful = 12 - learn / 2;
  return {
    id: `exec.hiring-cost@1-${seed}`,
    raw: { salary, charges, start, learn },
    context: `The shop wants to hire a person for its marketing. During the first ${learn} months, a new person learns the products, the tools and the customers: count half of a month of work for each of them.`,
    data: [
      { label: "Salary written in the contract", value: `${eur(salary)} a month, 12 months` }, { label: "Charges paid by the shop on top", value: `${charges}% of the salary` },
      { label: "Paid once", value: `${eur(start)} (advert, computer, training)` },
    ],
    question: "What does one month cost the shop? What does the whole first year cost? How many full months of work does the shop get in this year? What does one of them cost?",
    fields: [
      money("month", "One month, with the charges (€)", month), money("year", "The first year (€)", year),
      { key: "useful", label: "Full months of work in the first year", unit: "", expected: useful, decimals: 0 }, money("each", "One full month of work, in the first year (€)", year / useful),
    ],
    hints: [
      "Start with one month: the salary, and the charges on top. Then add what is paid once.",
      `One month: ${eur(salary)} + ${charges}% = ${eur(month)}. A month of learning counts for a half.`,
      `Full months: 12 − ${learn} ÷ 2. Then divide the cost of the year by this number.`,
    ],
    steps: [
      `One month: ${eur(salary)} × ${plain(1 + charges / 100)} = ${eur(month)}`, `First year: 12 × ${eur(month)} + ${eur(start)} = ${eur(year)}`,
      `Full months: 12 − ${learn} ÷ 2 = ${useful}`, `One of them: ${eur(year)} ÷ ${useful} = ${eur(round2(year / useful))}`,
    ],
    takeaway: `The contract says ${eur(salary)}, and a full month of work costs ${eur(round2(year / useful))} in the first year. The second year is cheaper. This is why keeping a good person is worth more than finding a new one.`,
  };
}

const NEEDS = ["Writes clear texts", "Reads the figures", "Works with others", "Knows our tools"];
const PAIRS = [];
for (const weights of [[4, 3, 2, 1], [3, 4, 2, 1], [4, 2, 3, 1]]) for (const a of [[5, 4, 3, 1], [4, 5, 3, 1], [5, 4, 4, 1], [4, 4, 4, 2]]) for (const b of [[2, 3, 5, 5], [3, 2, 5, 5], [3, 3, 4, 5], [2, 4, 4, 5]]) {
  const total = (s) => s.reduce((sum, x, i) => sum + x * weights[i], 0), simple = (s) => s.reduce((sum, x) => sum + x, 0);
  if (total(a) - total(b) >= 4 && simple(b) >= simple(a)) PAIRS.push({ weights, strong: a, liked: b });
}
export function hiringScore(seed) {
  const r = rng("exec.hiring-score", seed);
  const { weights, strong, liked } = r.pick(PAIRS), first = r.chance(0.5), a = first ? strong : liked, b = first ? liked : strong;
  const total = (s) => s.reduce((sum, x, i) => sum + x * weights[i], 0), most = 5 * weights.reduce((x, y) => x + y, 0);
  const line = (s) => s.map((x, i) => `${x} × ${weights[i]}`).join(" + ");
  return {
    id: `exec.hiring-score@1-${seed}`,
    raw: { weights: [...weights], a: [...a], b: [...b] },
    context: "Before the first interview, the shop wrote what the job needs, and how much each need weighs. Then both people had the same questions, and did the same small paid task. Two members of the team gave the points alone, before they spoke together. Here are the points that they agree on, out of 5.",
    data: NEEDS.map((label, i) => ({ label: `${label} (weight ${weights[i]})`, value: `Person A: ${a[i]} · Person B: ${b[i]}` })),
    question: `What is the total of each person, with the weights? Out of ${most}, who fits this job better?`,
    fields: [
      { key: "a", label: "Total of person A", unit: "", expected: total(a), decimals: 0 }, { key: "b", label: "Total of person B", unit: "", expected: total(b), decimals: 0 },
      { key: "choice", type: "choice", label: "Fits this job better", options: ["Person A", "Person B"], expected: total(a) > total(b) ? 0 : 1 },
    ],
    hints: ["Multiply each number of points by the weight of its line, then add the four results.", `Person A: ${line(a)}.`, `Person B: ${line(b)}.`],
    steps: [
      `Person A: ${line(a)} = ${total(a)}`, `Person B: ${line(b)} = ${total(b)}`,
      `Without the weights, person ${first ? "B" : "A"} has ${liked.reduce((x, y) => x + y, 0)} points and person ${first ? "A" : "B"} ${strong.reduce((x, y) => x + y, 0)}: the last line counts there as much as the first`,
    ],
    takeaway: "A tool is learnt in a few weeks. Writing clearly takes years. The weights say it before you meet anybody: once you like a person, it is too late to choose them honestly.",
  };
}

const JOBS = [];
for (const cost of [3000, 3600, 4200]) for (const left of [20, 26, 32]) for (const low of [0.5, 0.6, 1.25, 1.4, 0.4]) for (const high of [0.75, 0.8, 1.5, 1.8, 2]) {
  const need = cost / left, careful = Math.round((need * low) / 5) * 5, hopeful = Math.round((need * high) / 5) * 5;
  if (hopeful > careful * 1.2 && Math.abs(careful * left - cost) > 0.1 * cost && Math.abs(hopeful * left - cost) > 0.1 * cost) JOBS.push({ cost, left, careful, hopeful, kind: careful * left > cost ? 0 : hopeful * left > cost ? 1 : 2 });
}
export function hiringWorth(seed) {
  const r = rng("exec.hiring-worth", seed);
  const kind = r.pick([0, 1, 1, 2]), c = r.pick(JOBS.filter((j) => j.kind === kind)), { cost, left, careful, hopeful } = c;
  const need = Math.ceil(cost / left), low = careful * left - cost, high = hopeful * left - cost;
  return {
    id: `exec.hiring-worth@1-${seed}`,
    raw: { cost, left, careful, hopeful },
    context: "The new person would write to the customers and repair the pages that sell badly. The team made two guesses for the orders that this work adds in a month, once the person knows the shop.",
    data: [
      { label: "The person, with the charges", value: `${eur(cost)} a month` }, { label: "Left by one order, before this cost", value: eur(left) },
      { label: "Orders added, careful guess", value: `${careful} a month` }, { label: "Orders added, hopeful guess", value: `${hopeful} a month` },
    ],
    question: "How many added orders pay for the person? What is left in a month with the careful guess, and with the hopeful one? If an amount is below zero, write a minus sign.",
    fields: [
      { key: "need", label: "Added orders that pay for the person", unit: "", expected: need, decimals: 0 }, money("low", "Left, with the careful guess (€)", low), money("high", "Left, with the hopeful guess (€)", high),
      { key: "choice", type: "choice", label: "What do you advise on these figures?", options: ["Hire: even the careful guess pays", "Try the work for three months before hiring", "Do not hire for this work now"], expected: c.kind },
    ],
    hints: [
      "Divide the cost of the person by what one order leaves. Take the next whole number if needed.",
      `Careful guess: ${careful} × ${eur(left)}, then take ${eur(cost)} away. Do the same with the hopeful one.`,
      "Look at the two signs. Both above zero, both below, or one of each?",
    ],
    steps: [
      `Orders needed: ${eur(cost)} ÷ ${eur(left)} = ${plain(cost / left)}${Number.isInteger(cost / left) ? "" : `, so ${need}`}`,
      `Careful: ${careful} × ${eur(left)} − ${eur(cost)} = ${eur(low)}`, `Hopeful: ${hopeful} × ${eur(left)} − ${eur(cost)} = ${eur(high)}`,
      kind === 0 ? "Both are above zero: the job pays, even if the team is too hopeful." : kind === 1 ? "One is below zero and the other above: nobody knows yet. A test with a freelancer, or with the hours of the team, costs less than a wrong contract." : "Both are below zero. The work may still be useful, but these orders do not pay for a person.",
    ],
    takeaway: "Not every job brings orders: somebody must also answer the customers and keep the accounts. But when a job is defended with a figure, the figure must hold with the careful guess too.",
  };
}
