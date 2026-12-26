// Words that sell: tell a benefit from an empty sentence, count who reads far
// enough, then compare two promises on the orders that stay. Each case returns `raw`.
import { rng, round2, pct, plain } from "./kit.mjs";

const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

const LINES = {
  F: ["The shade is linen, 30 cm wide", "The lamp uses 6 watts", "Each lamp is made in our workshop", "The parcel leaves within two days"],
  B: ["You can read at night without waking anybody", "Your desk stays free: the lamp hangs on the wall", "You change the bulb yourself, without a tool", "You can read in the garden, far from any plug"],
  E: ["You will love it", "Quality without compromise", "The lamp of a new generation", "An experience you will never forget"],
};
const WHAT = { F: "Facts about the lamp", B: "What it changes for the reader", E: "Empty sentences" };
export function copyLines(seed) {
  const r = rng("acq.copy-lines", seed);
  const many = r.pick([{ F: 2, B: 1, E: 3 }, { F: 1, B: 2, E: 3 }, { F: 3, B: 1, E: 2 }, { F: 1, B: 3, E: 2 }, { F: 3, B: 2, E: 1 }, { F: 2, B: 3, E: 1 }]);
  const chosen = Object.entries(many).flatMap(([kind, n]) => {
    const from = r.int(0, 3);
    return Array.from({ length: n }, (_, k) => ({ kind, text: LINES[kind][(from + k) % 4] }));
  });
  const lines = r.shuffle(chosen, 0).options;
  return {
    id: `acq.copy-lines@1-${seed}`,
    raw: { lines, ...many },
    context: "Six sentences are ready for the page of a lamp. Before you keep any of them, sort them: a fact about the lamp, what it changes for the reader, or an empty sentence that any shop could write.",
    data: lines.map((l, i) => ({ label: `Sentence ${i + 1}`, value: l.text })),
    question: "How many sentences of each kind?",
    fields: [count("facts", "Facts about the lamp", many.F), count("benefits", "What it changes for the reader", many.B), count("empty", "Empty sentences", many.E)],
    hints: [
      "Put each sentence on the page of another product, a chair for example. If it still works, it says nothing.",
      "“You” is not enough: “You will love it” promises nothing that somebody could check.",
      `${plain(many.E)} ${many.E === 1 ? "sentence is" : "sentences are"} empty. Of the ${plain(many.F + many.B)} others, which ones describe the lamp, and which ones describe the day of the reader?`,
    ],
    steps: Object.entries(WHAT).map(([kind, what]) => `${what}: ${many[kind]}. ${lines.flatMap((l, i) => (l.kind === kind ? [`Sentence ${i + 1}, “${l.text}”`] : [])).join("; ")}`),
    takeaway: "Keep the facts and the benefits together: the benefit says why it matters, and the fact makes it believable. Take the empty sentences out, and nobody will miss them.",
  };
}

export function copyDepth(seed) {
  const r = rng("acq.copy-depth", seed);
  const people = r.pick([2000, 3000, 4000, 5000]), s2 = r.pick([70, 80, 90]), s3 = r.pick([50, 60]), s4 = r.pick([40, 50, 70]);
  const second = (people * s2) / 100, third = (second * s3) / 100, fourth = (third * s4) / 100;
  return {
    id: `acq.copy-depth@1-${seed}`,
    raw: { people, s2, s3, s4 },
    context: "The page of the lamp has four blocks. The two-year guarantee, the first question that customers ask, is in block 4.",
    data: [
      { label: "People who open the page and see block 1", value: plain(people) },
      { label: "Go on from block 1 to block 2", value: `${s2}%` }, { label: "Go on from block 2 to block 3", value: `${s3}%` }, { label: "Go on from block 3 to block 4", value: `${s4}%` },
    ],
    question: "How many people reach the guarantee today? Which share of all the visitors never reaches it? How many would reach it in block 2?",
    fields: [
      count("now", "Reach block 4", fourth),
      { key: "missed", label: "Never reach block 4 (%)", unit: "%", expected: round2(100 - (100 * fourth) / people), decimals: 2 },
      count("moved", "Reach block 2", second),
    ],
    hints: [
      "Go down the page one block at a time. Each percentage applies to the people who reached the block before.",
      `Block 2: ${plain(people)} × ${s2}%. Block 3: this result × ${s3}%.`,
      `${plain(third)} people reach block 3. Multiply by ${s4}% for block 4, then divide by ${plain(people)} for the share that reaches it.`,
    ],
    steps: [
      `Block 2: ${plain(people)} × ${s2}% = ${plain(second)}`, `Block 3: ${plain(second)} × ${s3}% = ${plain(third)}`, `Block 4: ${plain(third)} × ${s4}% = ${plain(fourth)}`,
      `Reach it: ${plain(fourth)} ÷ ${plain(people)} = ${pct((100 * fourth) / people)}. Never reach it: 100% − ${pct((100 * fourth) / people)} = ${pct(100 - (100 * fourth) / people)}`,
    ],
    takeaway: "What answers the first doubt goes at the top. When a block moves, people may also stop at another place: measure the page again after the change.",
  };
}

export function copyPromise(seed) {
  const r = rng("acq.copy-promise", seed);
  const shown = r.pick([2000, 5000]);
  const loud = { clicks: r.int(140, 180), orders: r.int(28, 34), back: r.int(14, 18) }, honest = { clicks: r.int(80, 110), orders: r.int(24, 27), back: r.int(1, 2) };
  const first = r.chance(0.5), [a, b] = first ? [loud, honest] : [honest, loud];
  const words = (m) => (m === loud ? "“Your lamp tomorrow”" : "“Your lamp in four days”"), kept = (m) => m.orders - m.back;
  const rate = (m) => round2((1000 * kept(m)) / shown);
  const say = (m) => `${words(m)}: ${plain(m.clicks)} clicks, ${plain(m.orders)} orders, ${plain(m.back)} cancelled`;
  return {
    id: `acq.copy-promise@1-${seed}`,
    raw: { shown, a, b },
    context: `Two texts for the same advert. Each one is shown ${plain(shown)} times. A lamp really takes four days to arrive, and some people cancel when they learn it.`,
    data: [{ label: "Text A", value: say(a) }, { label: "Text B", value: say(b) }],
    question: "For each text, how many orders stay for 1,000 times shown? Which text do you keep?",
    fields: [
      { key: "a", label: "Orders that stay for 1,000, text A", unit: "", expected: rate(a), decimals: 2 },
      { key: "b", label: "Orders that stay for 1,000, text B", unit: "", expected: rate(b), decimals: 2 },
      { key: "choice", type: "choice", label: "Keep", options: ["Text A", "Text B"], expected: kept(a) > kept(b) ? 0 : 1 },
    ],
    hints: [
      "First take the cancelled orders away. The clicks do not pay for anything.",
      `Text A: (${plain(a.orders)} − ${plain(a.back)}) ÷ ${plain(shown)} × 1,000.`,
      "Clicks and orders point to one text, and the orders that stay to the other. Which figure pays the shop?",
    ],
    steps: [["A", a], ["B", b]].flatMap(([k, m]) => [`Text ${k}: ${plain(m.orders)} − ${plain(m.back)} = ${plain(kept(m))} orders stay`, `${plain(kept(m))} ÷ ${plain(shown)} × 1,000 = ${plain(rate(m))}`]),
    takeaway: "A promise that the shop does not keep brings clicks, then work, bad reviews and lost customers. The best text says the true thing that people want most. With so few orders, run the test longer before you decide for good.",
  };
}
