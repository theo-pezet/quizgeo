// Applied Statistics: talk to a few customers, and watch them. How many people
// are enough to meet a problem, people or mentions, and what to repair first.
import { rng, round2, pct, plain } from "./kit.mjs";

const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

// Will one of them meet the problem?
export function enoughPeople(seed) {
  const r = rng("stat.interviews-enough", seed);
  const share = r.pick([10, 15, 20, 25, 30, 40]), n = r.int(4, 7), more = n + r.int(3, 6);
  const miss = (k) => 100 * (1 - share / 100) ** k;
  return {
    id: `stat.interviews-enough@1-${seed}`,
    raw: { share, n, more },
    context: `On the page of the shop, ${pct(share)} of the customers cannot find the price of the delivery. Nobody in the team knows it yet. They will watch ${n} customers use the page, chosen by chance.`,
    data: [
      { label: "Customers who have the problem", value: pct(share) },
      { label: "Customers watched", value: plain(n) },
    ],
    question: `What is the chance that none of the ${n} has the problem? What is the chance that the team sees it at least once? And with ${more} customers?`,
    fields: [percent("none", `None of the ${n} has it`, miss(n)), percent("seen", `Seen at least once, with ${n}`, 100 - miss(n)), percent("more", `Seen at least once, with ${more}`, 100 - miss(more))],
    hints: [
      `One customer does not have the problem in ${pct(100 - share)} of the cases.`,
      `For ${n} customers, multiply this share by itself: ${plain(1 - share / 100)} to the power of ${n}.`,
      "Seen at least once is all the rest: 100% − the chance that none has it.",
    ],
    steps: [
      `None of ${n}: ${plain(1 - share / 100)}^${n} = ${pct(miss(n))}`,
      `At least once: 100% − ${pct(miss(n))} = ${pct(100 - miss(n))}`,
      `With ${more}: 100% − ${pct(miss(more))} = ${pct(100 - miss(more))}`,
    ],
    takeaway: `A few people are enough to meet the large problems, and not the rare ones. If the ${n} customers have no problem, do not write “no problem”: write “no problem seen with ${n} people”. And choose people who look like your customers: ten colleagues do not count.`,
  };
}

// The person who speaks the most is one person.
export function peopleOrMentions(seed) {
  const r = rng("stat.interviews-people", seed);
  const n = r.pick([8, 10, 12]);
  const loud = { people: r.int(1, 2), times: r.int(14, 24) }, wide = { people: r.int(n / 2 + 1, n - 2) };
  wide.times = wide.people + r.int(1, 3);
  const third = { people: r.int(2, 4), times: r.int(4, 6) };
  const names = r.pick([["The colour of the wood is not the one of the photo", "The date of the delivery comes too late"], ["The photos do not show the size", "The return of a parcel is not explained"], ["There is no telephone number", "The delivery costs appear at the end"]]);
  const wideFirst = r.chance(0.5), [a, b] = wideFirst ? [wide, loud] : [loud, wide];
  const share = (x) => (100 * x.people) / n, said = (x) => `${x.people} ÷ ${n} = ${pct(share(x))} of the people, for ${x.times} mentions`;
  return {
    id: `stat.interviews-people@1-${seed}`,
    raw: { n, first: a, second: b, third },
    context: `The team spoke with ${n} customers, for half an hour each. Then they counted: how many times each problem was said, and by how many people.`,
    table: {
      caption: `What ${n} customers said`,
      columns: ["Problem", "Times said", "People who said it"],
      rows: [[names[0], plain(a.times), plain(a.people)], [names[1], plain(b.times), plain(b.people)], ["The text is too long", plain(third.times), plain(third.people)]],
    },
    data: [],
    question: "Which part of the people spoke of the first problem of the table, and of the second one? Which problem touches more of these customers?",
    fields: [
      percent("first", "People who said the first problem", share(a)),
      percent("second", "People who said the second problem", share(b)),
      { key: "choice", type: "choice", label: "Touches more of these customers", options: ["The first problem", "The second problem", "The text that is too long"], expected: wideFirst ? 0 : 1 },
    ],
    hints: [
      "One person who repeats a problem ten times is one person.",
      `Divide the people who said it by the ${n} people of the interviews.`,
      `First problem: ${a.people} ÷ ${n}. Second problem: ${b.people} ÷ ${n}.`,
    ],
    steps: [`First problem: ${said(a)}`, `Second problem: ${said(b)}`, "Count people, and not sentences"],
    takeaway: `Do not write “${pct(share(wide), 0)} of our customers” in the report: ${n} people cannot give a share for all of them. Write “${wide.people} of the ${n} people”. To know the share, ask one closed question to many customers. The interviews told you which question.`,
  };
}

// What to repair first: how many people arrive there?
export function repairFirst(seed) {
  const r = rng("stat.interviews-repair", seed);
  const n = r.pick([5, 8, 10]);
  const small = { stuck: r.int(1, 2) }, large = { stuck: r.int(Math.ceil(n * 0.5), n - 1) };
  small.visitors = r.step(2400, 6000, 200);
  const busy = r.chance(0.6);
  const equal = (small.visitors * small.stuck) / large.stuck;
  large.visitors = Math.max(40, Math.round((equal * r.pick(busy ? [0.3, 0.5, 0.7] : [1.4, 1.8])) / 40) * 40);
  const stopped = (x) => (x.visitors * x.stuck) / n;
  return {
    id: `stat.interviews-repair@1-${seed}`,
    raw: { n, small, large },
    context: `${n} people tried to buy a lamp on their own telephone, while the team watched in silence. Two places stopped some of them.`,
    table: {
      caption: "Where people were stopped",
      columns: ["Place", `Stopped, out of ${n}`, "Visitors who arrive there in a month"],
      rows: [["Choice of the colour", plain(small.stuck), plain(small.visitors)], ["Form for business customers", plain(large.stuck), plain(large.visitors)]],
    },
    data: [],
    question: "If all visitors are like these people, how many are stopped at each place in a month? Which place do you repair first?",
    fields: [
      count("colour", "Stopped at the choice of the colour", stopped(small)),
      count("form", "Stopped at the form", stopped(large)),
      { key: "choice", type: "choice", label: "Repair first", options: ["The choice of the colour", "The form for business customers"], expected: stopped(small) > stopped(large) ? 0 : 1 },
    ],
    hints: [
      "The number of people stopped in the trial is not enough. Look at how many visitors arrive at each place.",
      `Choice of the colour: ${small.stuck} out of ${n}, for ${plain(small.visitors)} visitors.`,
      `${plain(small.visitors)} × ${small.stuck} ÷ ${n}, then ${plain(large.visitors)} × ${large.stuck} ÷ ${n}.`,
    ],
    steps: [
      `Choice of the colour: ${plain(small.visitors)} × ${small.stuck} ÷ ${n} = ${plain(stopped(small))}`,
      `Form: ${plain(large.visitors)} × ${large.stuck} ÷ ${n} = ${plain(stopped(large))}`,
      `Most people are stopped at ${stopped(small) > stopped(large) ? "the choice of the colour" : "the form"}`,
    ],
    takeaway: `These two figures choose an order, and nothing more: with ${n} people, ${small.stuck} could easily have been ${small.stuck === 1 ? "0 or 3" : "0 or 4"}. Repair, then watch other people. The real figures of the page will say what changed.`,
  };
}
