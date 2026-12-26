// What a shop will be known for: sort the facts, compare with the others on what
// customers want, then read a test of two messages. Each case returns `raw`.
import { rng, round2, pct, plain } from "./kit.mjs";

const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const number = (key, label, expected) => ({ key, label, unit: "", expected: round2(expected), decimals: 2 });

// One bank for each box. "S" and "W" are inside the shop, "O" and "T" outside.
const FACTS = {
  S: ["The workshop repairs any lamp in three days", "Four customers in ten order again within a year", "All the wood comes from less than 100 km", "The shop has 9,000 subscribers who open its e-mails"],
  W: ["Nobody in the team can make a video", "The site takes six seconds to open on a phone", "One person alone knows how the stock is counted", "A parcel takes nine days, and the others take four"],
  O: ["More and more people look for furniture that can be repaired", "The largest shop of the region closes in June", "A magazine prepares an issue about small workshops", "A new law asks offices to buy furniture that lasts"],
  T: ["The price of oak has gone up by 20% in a year", "A large company starts to sell the same kind of lamp for less", "The advertising platform has become 30% more expensive", "Families spend less on their homes this year"],
};
const WHY = { S: "Strengths (inside, helps)", W: "Weaknesses (inside, harms)", O: "Opportunities (outside, helps)", T: "Threats (outside, harms)" };
export function positionSwot(seed) {
  const r = rng("exec.position-swot", seed);
  const many = r.pick([{ S: 2, W: 1, O: 2, T: 1 }, { S: 1, W: 2, O: 1, T: 2 }, { S: 3, W: 1, O: 1, T: 1 }, { S: 1, W: 1, O: 3, T: 1 }, { S: 2, W: 2, O: 1, T: 1 }, { S: 1, W: 1, O: 2, T: 2 }]);
  const chosen = Object.entries(many).flatMap(([box, n]) => {
    const from = r.int(0, 3);
    return Array.from({ length: n }, (_, k) => ({ box, text: FACTS[box][(from + k) % 4] }));
  });
  const facts = r.shuffle(chosen, 0).options;
  return {
    id: `exec.position-swot@1-${seed}`,
    raw: { facts, ...many },
    context: "Before it decides what to promise, Harbor Pine writes down six facts. Sort them into four boxes: a strength or a weakness is inside the shop, and an opportunity or a threat comes from outside.",
    data: facts.map((f, i) => ({ label: `Fact ${i + 1}`, value: f.text })),
    question: "How many facts go in each box?",
    fields: [count("s", "Strengths", many.S), count("w", "Weaknesses", many.W), count("o", "Opportunities", many.O), count("t", "Threats", many.T)],
    hints: [
      "Ask two questions for each fact. Can the shop change it by its own work? Then it is inside. Does it help or harm?",
      "First count the facts that are inside: the strengths and the weaknesses together. The others would be true even if the shop did not exist.",
      `${plain(many.S + many.W)} facts are inside the shop, and ${plain(many.O + many.T)} outside. Now separate what helps from what harms.`,
    ],
    steps: Object.entries(WHY).map(([box, why]) => `${why}: ${many[box]}. ${facts.flatMap((f, i) => (f.box === box ? [`Fact ${i + 1}, “${f.text}”`] : [])).join("; ")}`),
    takeaway: "The boxes are only a start. The useful sentence joins two of them: with this strength, we can take this opportunity. A list that leads to no decision can go in the bin.",
  };
}

// Importance × our lead, for three qualities.
const QUALITIES = ["Can be repaired", "Fast delivery", "Low price", "Local wood", "Advice before buying", "Free returns"];
export function positionLead(seed) {
  const r = rng("exec.position-lead", seed);
  const from = r.int(0, 5), names = [0, 1, 2].map((k) => QUALITIES[(from + k) % 6]);
  // The most wanted quality is one where the other shop leads; the largest lead is on something few people want.
  const order = r.shuffle([
    { want: r.int(8, 9), us: r.int(4, 5), them: r.int(7, 8) },
    { want: r.int(6, 7), us: r.int(8, 9), them: r.int(4, 5) },
    { want: r.int(1, 2), us: 9, them: r.int(2, 3) },
  ], 1);
  const rows = order.options.map((x, i) => ({ name: names[i], ...x }));
  return {
    id: `exec.position-lead@1-${seed}`,
    raw: { rows },
    context: "Harbor Pine asked its customers how much each quality counts when they choose a lamp, and which mark they give to two shops. All the marks go from 0 to 10.",
    data: rows.map((x) => ({ label: x.name, value: `counts ${x.want} · Harbor Pine ${x.us} · the other shop ${x.them}` })),
    question: "For each quality, calculate: how much it counts × (mark of Harbor Pine − mark of the other shop). Write a minus sign when the other shop is ahead. Which quality should the first sentence of the site promise?",
    fields: [
      ...rows.map((x, i) => number("q" + i, x.name, x.want * (x.us - x.them))),
      { key: "choice", type: "choice", label: "First promise", options: rows.map((x) => x.name), expected: order.expected },
    ],
    hints: [
      "First the difference between the two shops, then multiply by how much it counts.",
      "A quality that everybody wants does not help if the other shop is better. A quality where you lead does not help if nobody wants it.",
      `${rows[0].name}: ${rows[0].want} × (${rows[0].us} − ${rows[0].them}). Do the same for the two others, and take the largest result.`,
    ],
    steps: rows.map((x) => `${x.name}: ${x.want} × (${x.us} − ${x.them}) = ${plain(x.want * (x.us - x.them))}`),
    takeaway: "A position is something that people want, that you do better, and that you can prove. The quality that counts most still needs work: be good enough there, so that nobody leaves for this reason.",
  };
}

// Five seconds on the page, then two questions.
export function positionMessage(seed) {
  const r = rng("exec.position-message", seed);
  const people = r.pick([200, 400]);
  // One message is understood by many; the other is remembered better by the few who understand it.
  const plainOne = { share: r.pick([70, 75, 80]), kept: r.pick([50, 60]) }, clever = { share: r.pick([25, 30, 35]), kept: r.pick([70, 80]) };
  const first = r.chance(0.5), [a, b] = (first ? [plainOne, clever] : [clever, plainOne]).map((m) => ({ understood: (people * m.share) / 100, kept: Math.round((people * m.share * m.kept) / 10000) }));
  const say = (m) => `${plain(m.understood)} said what the shop sells, and ${plain(m.kept)} of them also said why to buy here`;
  return {
    id: `exec.position-message@1-${seed}`,
    raw: { people, a, b },
    context: `Two first sentences are ready for the site. Each one is shown for five seconds to ${plain(people)} people who do not know the shop. Then they are asked: what does this shop sell, and why buy here?`,
    data: [{ label: "Sentence A", value: say(a) }, { label: "Sentence B", value: say(b) }],
    question: "For each sentence, which part of all the people could say both? Which sentence do you put on the site?",
    fields: [
      { key: "a", label: "Could say both, sentence A (%)", unit: "%", expected: round2((100 * a.kept) / people), decimals: 2 },
      { key: "b", label: "Could say both, sentence B (%)", unit: "%", expected: round2((100 * b.kept) / people), decimals: 2 },
      { key: "choice", type: "choice", label: "On the site", options: ["Sentence A", "Sentence B"], expected: a.kept > b.kept ? 0 : 1 },
    ],
    hints: [
      `Divide by all the people who saw the sentence, ${plain(people)}, and not only by those who understood it.`,
      `Sentence A: ${plain(a.kept)} ÷ ${plain(people)}. Sentence B: ${plain(b.kept)} ÷ ${plain(people)}.`,
      "Among those who understood, one sentence is remembered better. But it lost most of the visitors before that.",
    ],
    steps: [
      `Sentence A: ${plain(a.kept)} ÷ ${plain(people)} = ${pct((100 * a.kept) / people)}`,
      `Sentence B: ${plain(b.kept)} ÷ ${plain(people)} = ${pct((100 * b.kept) / people)}`,
      `Among those who understood: A ${pct(round2((100 * a.kept) / a.understood))}, B ${pct(round2((100 * b.kept) / b.understood))}. This is another question.`,
    ],
    takeaway: "A visitor does not stay to solve a riddle. Say first what it is and for whom, then why it is better. This test says what people understand, and not what they buy: then compare the orders.",
  };
}
