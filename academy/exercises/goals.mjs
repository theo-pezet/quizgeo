// A quarter of work: how far a goal is, which idea comes first, and what does not
// fit in the weeks of the team. Each case returns `raw`.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const count = (key, label, expected, decimals = 0) => ({ key, label, unit: "", expected: round2(expected), decimals });
const share = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });

const RESULTS = [
  ["We can talk to people without paying for adverts", "Subscribers to the newsletter", [2000, 6000, 500], [1000, 4000, 1000]],
  ["People who bought once come back", "Orders from former customers, per month", [200, 600, 50], [100, 400, 100]],
  ["People who hesitate see real homes", "Reviews with a photo", [40, 200, 20], [100, 300, 100]],
];

// Progress counts from the start of the quarter, and not from zero.
export function goalProgress(seed) {
  const r = rng("exec.goal-progress", seed);
  const [goal, name, a, b] = r.pick(RESULTS);
  const start = r.step(...a), road = r.step(...b), week = r.pick([3, 6, 9]), time = (week * 100) / 12;
  const late = r.chance(0.6), done = time + (late ? -1 : 1) * r.pick([10, 15, 20]);
  const now = start + (road * done) / 100, target = start + road;
  return {
    id: `exec.goal-progress@1-${seed}`,
    raw: { start, now, target, week },
    context: `The goal of the quarter is: “${goal}.” To know if it is reached, the team follows one result: ${name.toLowerCase()}. The quarter has 12 weeks, and week ${week} has just ended.`,
    data: [{ label: "At the start of the quarter", value: plain(start) }, { label: "Now", value: plain(now) }, { label: "Wanted at the end", value: plain(target) }],
    question: "Which part of the way is done? Which part of the time has passed? Is the team ahead or late?",
    fields: [
      share("done", "Part of the way done", done),
      share("time", "Part of the time passed", time),
      { key: "choice", type: "choice", label: "Compared with a steady pace", options: ["Ahead", "Late"], expected: done > time ? 0 : 1 },
    ],
    hints: [
      `The way starts at ${plain(start)}, and not at 0.`,
      `The whole way: ${plain(target)} − ${plain(start)} = ${plain(road)}. Done until now: ${plain(now)} − ${plain(start)}.`,
      `Divide the part done by the whole way. For the time: ${week} ÷ 12.`,
    ],
    steps: [
      `Whole way: ${plain(target)} − ${plain(start)} = ${plain(road)}`,
      `Done: ${plain(now)} − ${plain(start)} = ${plain(now - start)}, so ${plain(now - start)} ÷ ${plain(road)} = ${pct(round2(done))}`,
      `Time: ${week} ÷ 12 = ${pct(round2(time))}`,
      `${pct(round2(done))} of the way for ${pct(round2(time))} of the time: ${late ? "late" : "ahead"}`,
    ],
    takeaway: late
      ? "Being late is information, and not a fault. Say it now, with what you will do or give up: in week 11 nobody can help any more."
      : "Ahead of a steady pace. Not every result moves steadily, though: a large campaign in week 2 can explain it all. Look at the last two weeks too.",
  };
}

const IDEAS = ["A reminder for carts", "A guide to choose a lamp", "A video for the desks", "A page in German", "A quiz to find a desk", "A new welcome e-mail"];

// What is expected ÷ the weeks of work.
export function ideaRank(seed) {
  const r = rng("exec.idea-rank", seed);
  const names = r.shuffle(IDEAS, 0).options.slice(0, 3);
  const values = r.shuffle(r.pick([[300, 600, 1000], [400, 700, 1200], [250, 500, 900]]), 0).options;
  const weeks = r.shuffle([2, 4, 8], 0).options;
  const chances = r.shuffle([25, 50, 80], 0).options;
  const ideas = names.map((name, i) => ({ name, weeks: weeks[i], chance: chances[i], gain: (values[i] * weeks[i] * 100) / chances[i] }));
  return {
    id: `exec.idea-rank@1-${seed}`,
    raw: { ideas },
    context: "Three ideas are on the table, and everybody has a favourite. For each one, the team wrote the profit that it would bring in a year if it works, the chance that it works, and the weeks of work for one person.",
    table: { caption: "The three ideas", columns: ["Idea", "Profit if it works", "Chance", "Weeks of work"], rows: ideas.map((x) => [x.name, eur(x.gain), pct(x.chance), plain(x.weeks)]) },
    data: [],
    question: "For each idea, what is the expected profit for one week of work? Which one do you start with?",
    fields: [
      ...ideas.map((x, i) => ({ key: "i" + i, label: `${x.name}, for one week (€)`, unit: "€", expected: round2(values[i]), decimals: 2 })),
      { key: "choice", type: "choice", label: "Start with", options: names, expected: values.indexOf(Math.max(...values)) },
    ],
    hints: [
      "First the expected profit: profit × chance. An idea that often fails is worth less than it promises.",
      "Then divide by the weeks: a week given to one idea is taken from the others.",
      `${ideas[0].name}: ${eur(ideas[0].gain)} × ${pct(ideas[0].chance)} ÷ ${plain(ideas[0].weeks)}.`,
    ],
    steps: ideas.map((x, i) => `${x.name}: ${eur(x.gain)} × ${pct(x.chance)} = ${eur((x.gain * x.chance) / 100)}, ÷ ${plain(x.weeks)} = ${eur(values[i])} for one week`),
    takeaway: "The chances and the profits are guesses, so the order matters more than the euros. If the first two are close, start with the one that you can test in a few days.",
  };
}

// The weeks that the team really has.
export function quarterWeeks(seed) {
  const r = rng("exec.quarter-weeks", seed);
  const names = r.shuffle(IDEAS, 0).options.slice(0, 4);
  const people = r.int(2, 4), off = r.int(2, 5), daily = r.pick([25, 50]);
  const total = people * 12, present = total - off - ((total - off) % 4), away = total - present;
  const free = present * (1 - daily / 100);
  const perWeek = r.shuffle([200, 500, 800, 1100], 0), low = perWeek.expected;
  const missing = free > 9 ? r.int(1, 2) : 1, sizes = [0, 0, 0, 0].map(() => 1);
  // Every idea takes at least the missing weeks, so any single one would free enough.
  sizes.fill(missing + 1);
  let rest = free + missing - sizes.reduce((s, x) => s + x, 0);
  for (let i = 0; rest > 0; i = (i + 1) % 4) { const add = Math.min(rest, r.int(1, 3)); sizes[i] += add; rest -= add; }
  const wanted = sizes.reduce((s, x) => s + x, 0);
  const ideas = names.map((name, i) => ({ name, weeks: sizes[i], perWeek: perWeek.options[i] }));
  return {
    id: `exec.quarter-weeks@1-${seed}`,
    raw: { people, away, daily, ideas },
    context: `The team has ${people} people, and the quarter 12 weeks. Holidays and training take ${away} weeks in all. Of the weeks that are left, ${pct(daily)} go to daily work: answering customers, the newsletter, the reports.`,
    table: { caption: "The ideas that everybody wants", columns: ["Idea", "Weeks of work", "Expected profit for one week"], rows: ideas.map((x) => [x.name, plain(x.weeks), eur(x.perWeek)]) },
    data: [],
    question: "How many weeks are free for the ideas? How many weeks do the four ideas ask for? If you must leave out one idea, which one?",
    fields: [
      count("free", "Weeks free for the ideas", free, 1),
      count("wanted", "Weeks that the four ideas ask for", wanted),
      { key: "choice", type: "choice", label: "The idea to leave out", options: names, expected: low },
    ],
    hints: [
      `${people} people × 12 weeks, less ${away} weeks away.`,
      `Then take off the daily work: ${pct(daily)} of what is left.`,
      "Leaving out any one of the four is enough here. Keep those that bring the most for one week.",
    ],
    steps: [
      `In all: ${people} × 12 = ${plain(total)} weeks, less ${plain(away)} = ${plain(present)}`,
      `Free: ${plain(present)} × ${pct(100 - daily)} = ${plain(free)}`,
      `Asked for: ${ideas.map((x) => plain(x.weeks)).join(" + ")} = ${plain(wanted)}, so ${plain(wanted - free)} too many`,
      `Least for one week: ${ideas[low].name}, ${eur(ideas[low].perWeek)}`,
    ],
    takeaway: "Give up one idea now, aloud, with the reason. If you keep all four, one will still not be finished, and it will not be the one that you would have chosen.",
  };
}
