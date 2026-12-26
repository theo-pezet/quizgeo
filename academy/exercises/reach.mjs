// Being known: people reached and not times shown, two media that overlap, and
// a rise that a survey can or cannot prove. Each case returns `raw`.
import { rng, round2, pct, plain, eur } from "./kit.mjs";

const share = (key, label, expected, unit = "%") => ({ key, label, unit, expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

export function reachPeople(seed) {
  const r = rng("acq.reach-people", seed);
  const budget = r.pick([1200, 1800, 2400, 3000]), cpm = r.pick([4, 5, 6]), often = r.pick([2.5, 4, 5]);
  const shown = (budget / cpm) * 1000, people = shown / often, heavy = 12;
  return {
    id: `acq.reach-people@1-${seed}`,
    raw: { budget, cpm, people, heavy },
    context: "A video says who the shop is. It sells nothing directly. The tool shows how many times it was shown, and how many different people saw it.",
    data: [
      { label: "Spent", value: eur(budget) }, { label: "Price for 1,000 times shown", value: eur(cpm) }, { label: "Different people who saw it", value: plain(people) },
      { label: "One of these people in ten saw it", value: `${heavy} times` },
    ],
    question: "How many times was the video shown? How many times did one person see it, on average? Which part of all the times shown went to the one person in ten who saw it 12 times?",
    fields: [count("shown", "Times shown", shown), share("often", "Times for one person, on average", often, ""), share("heavy", "Part for one person in ten (%)", (10 * heavy) / often)],
    hints: [
      "The price is for 1,000 times shown. The average then divides the times shown by the people.",
      `Times shown: ${eur(budget)} ÷ ${eur(cpm)} × 1,000. One person in ten: ${plain(people / 10)} people.`,
      `${plain(people / 10)} people × ${heavy} = ${plain((people / 10) * heavy)} times. Divide by all the times shown.`,
    ],
    steps: [
      `Times shown: ${plain(budget)} ÷ ${cpm} × 1,000 = ${plain(shown)}`, `For one person: ${plain(shown)} ÷ ${plain(people)} = ${plain(often)}`,
      `One person in ten: ${plain(people / 10)} × ${heavy} = ${plain((people / 10) * heavy)} times, and ${plain((people / 10) * heavy)} ÷ ${plain(shown)} = ${pct(round2((10 * heavy) / often))}`,
    ],
    takeaway: "An average hides those who saw it twelve times and those who saw it once. Most tools let you set a limit for each person: the money then goes to people who have not seen it yet.",
  };
}

export function reachTwo(seed) {
  const r = rng("acq.reach-two", seed);
  const town = r.pick([100000, 200000]), a = r.pick([40, 50, 60]), b = r.pick([20, 30, 40]);
  const both = a + b - (a * b) / 100, added = (town * b * (100 - a)) / 10000, again = Math.round((added * r.pick([0.5, 0.6, 1.4, 1.5])) / 1000) * 1000;
  return {
    id: `acq.reach-two@1-${seed}`,
    raw: { town, a, b, again },
    context: `The shop wants to be known in a town of ${plain(town)} adults. The posters are already paid. There is money for one more thing: the local radio, or more posters. Suppose that listening to the radio has nothing to do with seeing the posters.`,
    data: [
      { label: "Adults who see the posters", value: `${a}%` }, { label: "Adults who hear the radio", value: `${b}%` },
      { label: "More posters, at the price of the radio", value: `${plain(again)} adults who have seen none` },
    ],
    question: "With the posters and the radio, which share of the adults is reached at least once? How many adults does the radio add? What do you buy to reach more people?",
    fields: [
      share("both", "Reached by one or both (%)", both), count("added", "Adults added by the radio", added),
      { key: "choice", type: "choice", label: "Buy", options: ["The radio", "More posters"], expected: added > again ? 0 : 1 },
    ],
    hints: [
      `${a}% + ${b}% counts some people twice: those who see the posters and hear the radio.`,
      `${100 - a}% of the adults do not see the posters. The radio reaches ${b}% of them.`,
      `Added by the radio: ${plain(town)} × ${100 - a}% × ${b}%. Then compare with ${plain(again)}.`,
    ],
    steps: [
      `Without the posters: 100 − ${a} = ${100 - a}%. The radio reaches ${b}% of them: ${plain((b * (100 - a)) / 100)}% of the adults`, `Together: ${a} + ${plain((b * (100 - a)) / 100)} = ${pct(both)}`,
      `Added: ${plain(town)} × ${plain((b * (100 - a)) / 100)}% = ${plain(added)} adults, against ${plain(again)} with more posters`,
    ],
    takeaway: "Judge a second medium by the people it adds, and not by all its audience. In real life, the overlap is often larger than this calculation: the same people go out and listen. Ask for a measured figure.",
  };
}

export function reachKnown(seed) {
  const r = rng("acq.reach-known", seed);
  const adults = r.pick([200000, 300000, 400000]), before = r.pick([10, 12, 15]), other = before + r.pick([-1, 1, 2]), season = r.pick([1, 2]), effect = r.pick([1, 2, 7, 8]);
  const after = before + season + effect, otherAfter = other + season, asked = 1000;
  const margin = round2(1.96 * Math.sqrt([before, after, other, otherAfter].reduce((n, p) => n + (p * (100 - p)) / asked, 0)));
  return {
    id: `acq.reach-known@1-${seed}`,
    raw: { adults, before, after, other, otherAfter, asked, margin },
    context: `The campaign ran in the north, and not in the south. Before and after, ${plain(asked)} adults of each region were asked which lamp shops they know. The agency writes: “In the north, ${after}% of the adults now name the shop!”`,
    data: [
      { label: "North, with the campaign", value: `${before}% before, ${after}% after` }, { label: "South, without it", value: `${other}% before, ${otherAfter}% after` },
      { label: "Adults in the north", value: plain(adults) }, { label: "Margin of the comparison of the two regions", value: `${plain(margin)} points on each side` },
    ],
    question: "By how many points did the north rise? How many of these points come from the campaign, at best guess? How many adults of the north is that? What do you write?",
    fields: [
      share("rise", "Rise in the north (points)", after - before, "points"), share("effect", "Because of the campaign (points)", effect, "points"), count("people", "Adults of the north", (adults * effect) / 100),
      { key: "choice", type: "choice", label: "Your sentence", options: ["The campaign made the shop better known", "It may be only chance: we cannot say yet"], expected: effect > margin ? 0 : 1 },
    ],
    hints: [
      "The south had no campaign, and it moved too. What moved it also moved the north.",
      `North: ${after} − ${before}. South: ${otherAfter} − ${other}. Take the second away from the first.`,
      `${effect === 1 ? "1 point" : `${effect} points`} of ${plain(adults)} adults. Then compare with the margin of ${plain(margin)} points.`,
    ],
    steps: [
      `North: ${after} − ${before} = ${after - before} ${after - before === 1 ? "point" : "points"}. South: ${otherAfter} − ${other} = ${season} ${season === 1 ? "point" : "points"}`,
      `Because of the campaign: ${after - before} − ${season} = ${effect} ${effect === 1 ? "point" : "points"}`, `${plain(adults)} × ${effect}% = ${plain((adults * effect) / 100)} adults`,
      effect > margin ? `${effect} is more than the margin of ${plain(margin)} points: chance alone rarely does this` : `${effect} is less than the margin of ${plain(margin)} points: chance alone can do this`,
    ],
    takeaway: "Being known is not a sale. It is worth money only if some of these people buy one day. Keep the same question and the same two regions, and look at the orders of both in the next months.",
  };
}
