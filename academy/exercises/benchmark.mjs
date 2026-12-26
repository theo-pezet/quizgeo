// Comparing the shop with others: its share of a market that moves too, a mix
// that hides the answer, and the gap that is worth the most. Returns `raw`.
import { rng, round2, plain, pct, eur } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });
const share = (key, label, expected) => ({ key, label, unit: "%", expected: round2(expected), decimals: 2 });
const million = (n) => `€${plain(n)} million`;

const MARKETS = [];
for (const market of [20, 25, 40, 50]) for (const own of [1, 1.2, 1.5, 2, 2.4]) for (const up of [10, 15, 20, 25]) for (const all of [5, 10, 20, 30, 40]) if (Math.abs(up - all) >= 5 && Number.isInteger(round2(own * (100 + up)))) MARKETS.push({ market, own, up, all });
export function benchmarkShare(seed) {
  const r = rng("exec.benchmark-share", seed);
  const gain = r.chance(0.5), c = r.pick(MARKETS.filter((m) => m.up > m.all === gain)), { market, own, up, all } = c;
  const own2 = round2(own * (1 + up / 100)), market2 = round2(market * (1 + all / 100));
  const before = (100 * own) / market, after = (100 * own2) / market2;
  return {
    id: `exec.benchmark-share@1-${seed}`,
    raw: { market, own, market2, own2 },
    context: "The year was good, says the team: sales went up. A trade group has published the sales of all the shops of wooden lamps in the country, for the same two years.",
    data: [
      { label: "Our sales, last year", value: million(own) }, { label: "Our sales, this year", value: million(own2) },
      { label: "All the shops, last year", value: million(market) }, { label: "All the shops, this year", value: million(market2) },
    ],
    question: "By how many percent did our sales rise? And those of the market? What was our market share last year? What is it this year? Did we win or lose ground?",
    fields: [
      share("up", "Rise of our sales (%)", up), share("all", "Rise of the market (%)", all), share("before", "Market share, last year (%)", before), share("after", "Market share, this year (%)", after),
      { key: "choice", type: "choice", label: "Against the other shops", options: ["We won ground", "We lost ground"], expected: up > all ? 0 : 1 },
    ],
    hints: [
      "Market share is our part of all the sales. It rises only when we grow faster than the market.",
      "Rise = (this year − last year) ÷ last year. Share = our sales ÷ the sales of all the shops, in the same year.",
      `Our rise: ${plain(own2 - own)} ÷ ${plain(own)}. Our share this year: ${plain(own2)} ÷ ${plain(market2)}.`,
    ],
    steps: [
      `Our rise: (${plain(own2)} − ${plain(own)}) ÷ ${plain(own)} = ${pct(up)}`, `The market: (${plain(market2)} − ${plain(market)}) ÷ ${plain(market)} = ${pct(all)}`,
      `Last year: ${plain(own)} ÷ ${plain(market)} = ${pct(before)}`, `This year: ${plain(own2)} ÷ ${plain(market2)} = ${pct(after)}`,
    ],
    takeaway: "“Our sales went up” says nothing about our work as long as we do not know what the market did. The other way round is true as well: in a bad year, a small fall can be a victory. Ask how the trade group counts, and which shops it leaves out.",
  };
}

const MIXES = [];
for (const phone of [70, 75, 80, 85]) for (const theirs of [40, 45, 50, 55]) for (const p of [1.2, 1.4, 1.6, 1.8]) for (const d of [3, 3.4, 3.8]) for (const [dp, dd] of [[0.2, 0.4], [0.2, 0.2], [-0.2, -0.4], [-0.2, -0.2]]) {
  const sp = round2(p - dp), sd = round2(d - dd), ours = (phone * p + (100 - phone) * d) / 100, sector = (theirs * sp + (100 - theirs) * sd) / 100;
  if (sector - ours >= 0.2) MIXES.push({ phone, theirs, p, d, sp, sd });
}
export function benchmarkMix(seed) {
  const r = rng("exec.benchmark-mix", seed);
  const good = r.chance(0.5), c = r.pick(MIXES.filter((m) => m.p > m.sp === good)), { phone, theirs, p, d, sp, sd } = c;
  const ours = (phone * p + (100 - phone) * d) / 100, sector = (theirs * sp + (100 - theirs) * sd) / 100, same = (phone * sp + (100 - phone) * sd) / 100;
  return {
    id: `exec.benchmark-mix@1-${seed}`,
    raw: { ...c },
    context: "A study gives the conversion rate of the shops of our trade: the share of visits that end with an order. Ours looks bad next to it. But our visitors come much more often from a phone, where everybody sells less.",
    data: [
      { label: "Our visits from a phone", value: `${pct(phone)}, the others from a computer` }, { label: "Our conversion", value: `${pct(p)} on a phone, ${pct(d)} on a computer` },
      { label: "Visits from a phone in the study", value: `${pct(theirs)}, the others from a computer` }, { label: "Conversion in the study", value: `${pct(sp)} on a phone, ${pct(sd)} on a computer` },
    ],
    question: "What is our conversion rate, on all our visits? What is the one of the study, on all its visits? What would the shops of the study make with our visitors? With the same visitors, who sells better?",
    fields: [
      share("ours", "Our conversion, all visits (%)", ours), share("sector", "The study, all visits (%)", sector), share("same", "The study, with our visitors (%)", same),
      { key: "choice", type: "choice", label: "With the same visitors", options: ["We sell better", "The others sell better"], expected: ours > same ? 0 : 1 },
    ],
    hints: [
      "Each total is a weighted average: the rate of the phone counts for the share of the phone, and the rate of the computer for the rest.",
      "For the third figure, take the two rates of the study and our own shares of visits.",
      `Ours: ${pct(phone)} × ${pct(p)} + ${pct(100 - phone)} × ${pct(d)}. With our visitors, the study makes ${pct(phone)} × ${pct(sp)} + ${pct(100 - phone)} × ${pct(sd)}.`,
    ],
    steps: [
      `Ours: ${pct(phone)} × ${pct(p)} + ${pct(100 - phone)} × ${pct(d)} = ${pct(ours)}`, `The study: ${pct(theirs)} × ${pct(sp)} + ${pct(100 - theirs)} × ${pct(sd)} = ${pct(sector)}`,
      `The study with our visitors: ${pct(phone)} × ${pct(sp)} + ${pct(100 - phone)} × ${pct(sd)} = ${pct(same)}`, `${pct(ours)} against ${pct(same)}: ${ours > same ? "we sell better" : "the others sell better"}`,
    ],
    takeaway: "Two totals can only be compared when they are made of the same things. Before you explain a difference, cut both figures by device, by country, or by new and old customers. Then compare each part with the same part.",
  };
}

const GAPS = [];
for (const visits of [20000, 30000, 40000]) for (const [conv, theirs] of [[1.6, 2], [1.8, 2.4], [2, 2.4], [2.2, 2.6]]) for (const left of [15, 20, 25]) for (const [back, others] of [[12, 6], [15, 7], [18, 8], [20, 10]]) for (const cost of [20, 30, 40, 55]) {
  const orders = (visits * conv) / 100, a = ((visits * (theirs - conv)) / 200) * left, b = ((orders * (back - others)) / 200) * cost;
  if (Math.abs(a - b) > 0.25 * Math.max(a, b) && Number.isInteger(round2((visits * (theirs - conv)) / 200)) && Number.isInteger(round2((orders * (back - others)) / 200))) GAPS.push({ visits, conv, theirs, left, back, others, cost });
}
export function benchmarkGap(seed) {
  const r = rng("exec.benchmark-gap", seed);
  const value = (g) => [((g.visits * (g.theirs - g.conv)) / 200) * g.left, ((((g.visits * g.conv) / 100) * (g.back - g.others)) / 200) * g.cost];
  const first = r.chance(0.5), c = r.pick(GAPS.filter((g) => value(g)[0] > value(g)[1] === first)), { visits, conv, theirs, left, back, others, cost } = c;
  const orders = round2((visits * conv) / 100), more = round2((visits * (theirs - conv)) / 200), less = round2((orders * (back - others)) / 200);
  const a = more * left, b = less * cost, halfConv = round2((conv + theirs) / 2), halfBack = round2((back + others) / 2);
  return {
    id: `exec.benchmark-gap@1-${seed}`,
    raw: { ...c },
    context: "On two figures, the shop is behind the others. The team has time for one of them only. It thinks that it can close half of the gap in six months, not all of it.",
    data: [
      { label: "Visits in a month", value: plain(visits) }, { label: "Conversion", value: `${pct(conv)} for us, ${pct(theirs)} for the others` }, { label: "One more order leaves", value: eur(left) },
      { label: "Orders sent back", value: `${pct(back)} for us, ${pct(others)} for the others` }, { label: "One order sent back costs", value: eur(cost) },
    ],
    question: "How many orders does the shop get in a month today? What is half of the gap in conversion worth, in a month? What is half of the gap in returns worth, on the orders of today? Which gap do you work on first?",
    fields: [
      { key: "orders", label: "Orders in a month, today", unit: "", expected: orders, decimals: 0 }, money("a", "Half of the conversion gap (€ a month)", a), money("b", "Half of the returns gap (€ a month)", b),
      { key: "choice", type: "choice", label: "First", options: ["The conversion", "The returns"], expected: a > b ? 0 : 1 },
    ],
    hints: [
      "A gap in points cannot be compared with another gap in points. Turn each of them into euros in a month.",
      `Half of the gap brings the conversion from ${pct(conv)} to ${pct(halfConv)}, and the returns from ${pct(back)} to ${pct(halfBack)}.`,
      `Conversion: ${plain(visits)} × ${pct(halfConv - conv)} = ${plain(more)} more orders. Returns: ${plain(orders)} × ${pct(back - halfBack)} = ${plain(less)} fewer orders sent back.`,
    ],
    steps: [
      `Orders today: ${plain(visits)} × ${pct(conv)} = ${plain(orders)}`, `Conversion: ${plain(visits)} × ${pct(halfConv - conv)} = ${plain(more)} orders, and ${plain(more)} × ${eur(left)} = ${eur(a)}`,
      `Returns: ${plain(orders)} × ${pct(back - halfBack)} = ${plain(less)} orders, and ${plain(less)} × ${eur(cost)} = ${eur(b)}`,
    ],
    takeaway: "The largest gap on paper is not always the one that costs the most. And to be like the others is not a goal: some shops accept many returns because this is why people buy there. Ask what the gap costs, then whether you want to close it.",
  };
}
