// Acquisition: pay a creator for a video. What people really see, what the days
// after the video add, and a fee or a commission. Each case returns `raw`.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const sign = (x) => (x < 0 ? "−" : "") + eur(Math.abs(x));

// Many followers, or many people who watch?
export function creatorViews(seed) {
  const r = rng("acq.creator-views", seed);
  const lampCost = r.pick([18, 20, 24, 30]);
  const make = (followers, share, per) => {
    const views = (followers * share) / 100;
    return { followers, share, views, fee: Math.round(((views * per) / 1000 - lampCost) / 10) * 10 };
  };
  const cheap = r.int(20, 30), dear = cheap * r.pick([1.5, 1.8, 2.2]), smallWins = r.chance(0.65);
  const large = make(r.step(120, 400, 20) * 1000, r.pick([4, 5, 6, 8]), smallWins ? dear : cheap);
  const small = make(r.step(20, 50, 5) * 1000, r.pick([20, 25, 30, 40]), smallWins ? cheap : dear);
  const each = (c) => ((c.fee + lampCost) / c.views) * 1000;
  return {
    id: `acq.creator-views@1-${seed}`,
    raw: { large, small, lampCost },
    context: `Two people who make videos about homes can show the oak lamp. Each one asks for a fee, and also keeps a lamp, which costs the shop ${eur(lampCost)}. They gave the shop the number of times that their last ten videos were seen.`,
    table: { caption: "Two offers for one video", columns: ["Creator", "Followers", "Usual views of a video", "Fee"], rows: [["Large account", plain(large.followers), plain(large.views), eur(large.fee)], ["Small account", plain(small.followers), plain(small.views), eur(small.fee)]] },
    data: [{ label: "The lamp given, cost for the shop", value: eur(lampCost) }],
    question: "With each creator, how much does the shop pay for 1,000 views, the lamp included? Which one is cheaper for the same number of views?",
    fields: [
      money("large", "Large account, for 1,000 views", each(large)),
      money("small", "Small account, for 1,000 views", each(small)),
      { key: "choice", type: "choice", label: "Cheaper for the same number of views", options: ["The large account", "The small account"], expected: each(small) < each(large) ? 1 : 0 },
    ],
    hints: [
      "The number of followers is not needed. A person can follow an account and never see the video.",
      `What the shop pays is the fee and the lamp: for the large account, ${eur(large.fee)} + ${eur(lampCost)}.`,
      `Divide it by the views, then multiply by 1,000: ${eur(large.fee + lampCost)} ÷ ${plain(large.views)} × 1,000.`,
    ],
    steps: [
      `Large account: (${eur(large.fee)} + ${eur(lampCost)}) ÷ ${plain(large.views)} × 1,000 = ${eur(each(large))}`,
      `Small account: (${eur(small.fee)} + ${eur(lampCost)}) ÷ ${plain(small.views)} × 1,000 = ${eur(each(small))}`,
      `${pct(large.share)} of the followers of the large account see a video, against ${pct(small.share)} for the small one`,
    ],
    takeaway: "Ask for the views of the last ten videos, and not for the best one. Then look at who watches: a cheap view by someone who lives where you do not deliver is still too expensive.",
  };
}

// The days before, the days after, and the code.
export function creatorDays(seed) {
  const r = rng("acq.creator-days", seed);
  const usual = r.int(8, 25), days = 7, added = r.int(20, 90), after = usual * days + added;
  const code = r.chance(0.6) ? Math.round(added * r.pick([0.4, 0.5, 0.6])) : Math.round(added * r.pick([1.2, 1.4]));
  const leaves = r.pick([11, 12.5, 14, 16]), off = r.pick([2, 2.4, 3]);
  const even = added * leaves - code * off, fee = Math.max(100, Math.round((even * r.pick([0.5, 0.7, 1.3, 1.6])) / 10) * 10);
  const result = even - fee;
  return {
    id: `acq.creator-days@1-${seed}`,
    raw: { before: usual * 14, after, code, leaves, off, fee },
    context: `The video is online. It gives a code, with ${eur(off)} off. In the two weeks before the video, the shop had ${plain(usual * 14)} orders. In the ${days} days after it, ${plain(after)} orders, and ${plain(code)} of them with the code. Nothing else changed in the shop.`,
    data: [
      { label: "One order leaves, without the code", value: eur(leaves) },
      { label: "Price of the video, all included", value: eur(fee) },
    ],
    question: "How many orders would these seven days have had without the video? How many orders does the video add? What does it leave, after the codes and the price of the video? Write a minus sign for a loss.",
    fields: [count("usual", "Orders in seven usual days", usual * days), count("added", "Orders that the video adds", added), money("result", "What the video leaves", result)],
    hints: [
      "Two weeks are 14 days. Seven usual days are one half of them.",
      `Orders added = ${plain(after)} − the orders of seven usual days. The code is another thing: some people forget it, and others would have ordered anyway.`,
      `Orders added × ${eur(leaves)}, then take away ${plain(code)} codes × ${eur(off)}, then ${eur(fee)}.`,
    ],
    steps: [
      `Seven usual days: ${plain(usual * 14)} ÷ 2 = ${plain(usual * days)} orders`,
      `The video adds ${plain(after)} − ${plain(usual * days)} = ${plain(added)} orders. The code says ${plain(code)}`,
      `${plain(added)} × ${eur(leaves)} − ${plain(code)} × ${eur(off)} − ${eur(fee)} = ${sign(result)}`,
    ],
    takeaway: `${code < added ? "The code counts too few orders: people see the video, and come back later without it." : "The code counts too many orders: regular customers found it, and used it too."} The days before give a better idea, if nothing else changed: no other advert, no holiday, no other price. ${result < 0 ? "This video cost more than it brought in seven days. Look again after a month, but do not promise it." : "This video paid for itself in seven days."}`,
  };
}

// A fee, or a part of each sale?
export function creatorDeal(seed) {
  const r = rng("acq.creator-deal", seed);
  const order = r.pick([40, 50, 60, 80]), part = r.pick([5, 10, 15]), equal = r.step(20, 80, 5), each = (order * part) / 100, fee = equal * each;
  const more = r.chance(0.5), expected = Math.round(equal * (more ? r.pick([1.3, 1.5, 1.8]) : r.pick([0.4, 0.6, 0.75])));
  return {
    id: `acq.creator-deal@1-${seed}`,
    raw: { order, part, fee, expected },
    context: `The creator offers two contracts: a fee of ${eur(fee)}, paid in all cases, or ${pct(part)} of the price of each order that comes with their link. An average order is ${eur(order)}. The shop expects ${plain(expected)} orders.`,
    data: [
      { label: "Fee", value: eur(fee) },
      { label: "Part of each order", value: pct(part) },
      { label: "Average order", value: eur(order) },
      { label: "Orders expected", value: plain(expected) },
    ],
    question: "With how many orders do the two contracts cost the same? What does the second one cost if the orders come as expected? Which contract is then cheaper?",
    fields: [
      count("equal", "Orders where the two contracts are equal", equal),
      money("part", "Part of each order, with the orders expected", expected * each),
      { key: "choice", type: "choice", label: "The cheaper contract, if the orders come as expected", options: ["The fee", "A part of each order"], expected: expected > equal ? 0 : 1 },
    ],
    hints: [
      `For one order, the creator receives ${pct(part)} of ${eur(order)}: ${eur(each)}.`,
      `How many times does ${eur(each)} go into ${eur(fee)}?`,
      `With ${plain(expected)} orders: ${plain(expected)} × ${eur(each)}. Compare it with the fee.`,
    ],
    steps: [
      `One order gives the creator ${eur(order)} × ${pct(part)} = ${eur(each)}`,
      `Equal: ${eur(fee)} ÷ ${eur(each)} = ${plain(equal)} orders`,
      `${plain(expected)} orders × ${eur(each)} = ${eur(expected * each)}, against ${eur(fee)}`,
    ],
    takeaway: `${expected > equal ? "The fee is cheaper if the orders come." : "A part of each order is cheaper here."} But the two contracts do not share the risk in the same way: with the fee, the shop loses if nobody orders; with a part, the creator works for nothing. A small fee and a small part is often the fair answer.`,
  };
}
