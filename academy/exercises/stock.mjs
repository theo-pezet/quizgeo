// Budgeting & Forecasting: when to order again, how many, and what an empty
// shelf costs. Each case returns `raw`, so that tests can compute it again.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

// The day when the order must leave.
export function stockPoint(seed) {
  const r = rng("bud.stock-point", seed);
  const day = r.int(4, 14), wait = r.pick([5, 7, 8, 10, 12, 14, 20]), days = r.int(2, 9);
  const usual = day * wait, busy = usual + Math.max(3, Math.round((usual * r.int(20, 60)) / 100)), stock = busy + day * days;
  return {
    id: `bud.stock-point@1-${seed}`,
    raw: { day, wait, busy, stock },
    context: `The shop sells ${plain(day)} lamps on an average day. When it orders again, the lamps arrive ${wait} days later. In the busiest ${wait} days of last year, it sold ${plain(busy)} lamps.`,
    data: [
      { label: "Lamps sold on an average day", value: plain(day) },
      { label: "Days between the order and the delivery", value: plain(wait) },
      { label: `Lamps sold in the busiest ${wait} days`, value: plain(busy) },
      { label: "Lamps in stock this morning", value: plain(stock) },
    ],
    question: "How many lamps does the shop sell on average while it waits? How many more must it keep for a busy period like that one? In how many days must the next order leave?",
    fields: [count("usual", "Lamps sold while waiting, on average", usual), count("safety", "Safety stock", busy - usual), count("days", "Days before the order must leave", days)],
    hints: [
      "While the shop waits, it goes on selling: lamps a day × days of waiting.",
      `The safety stock is the gap between the busiest ${wait} days and ${wait} average days. Together, they make the order point: the shop orders when its stock comes down to that number.`,
      `The order point is ${plain(busy)}. The stock is ${plain(stock)}, and goes down by ${plain(day)} a day: (${plain(stock)} − ${plain(busy)}) ÷ ${plain(day)}.`,
    ],
    steps: [
      `While waiting: ${plain(day)} × ${wait} = ${plain(usual)} lamps`,
      `Safety stock: ${plain(busy)} − ${plain(usual)} = ${plain(busy - usual)} lamps`,
      `Order point: ${plain(usual)} + ${plain(busy - usual)} = ${plain(busy)} lamps`,
      `(${plain(stock)} − ${plain(busy)}) ÷ ${plain(day)} = ${days} days`,
    ],
    takeaway: `The shelf looks full, with ${plain(stock)} lamps. The order must still leave in ${days} days. Look at the order point, not at the shelf.`,
  };
}

// A lower price for a big order, and lamps that stay at the end of the season.
export function stockOrder(seed) {
  const r = rng("bud.stock-order", seed);
  const price = r.pick([20, 24, 30, 40]), off = r.pick([10, 15, 20]), lower = round2((price * (100 - off)) / 100), clear = (price * r.pick([25, 30, 40, 50])) / 100;
  const month = r.step(40, 120, 10), months = r.int(3, 6), need = month * months;
  // Half of the big orders pay, half do not.
  const even = (need * (price - lower)) / (lower - clear);
  const over = Math.max(10, Math.round((even * (seed % 2 ? r.int(35, 70) : r.int(135, 200))) / 1000) * 10), lot = need + over;
  const small = need * price, big = lot * lower - over * clear;
  return {
    id: `bud.stock-order@1-${seed}`,
    raw: { price, lower, clear, month, months, lot },
    context: `The garden lamp sells only in the warm months: ${plain(month)} lamps a month, for ${months} months. The workshop makes them in small batches at ${eur(price)} each, or ${plain(lot)} lamps at once with ${off}% off. In autumn, the lamps that are left go to a discount shop.`,
    data: [
      { label: "Price of a lamp, small batches", value: eur(price) },
      { label: `Price of a lamp, ${plain(lot)} at once`, value: eur(lower) },
      { label: "Paid by the discount shop for a lamp", value: eur(clear) },
      { label: "Lamps sold in the season", value: `${plain(month)} × ${months}` },
    ],
    question: "What does the season cost with small batches, when the shop orders only what it sells? What does it cost with the big order, once the lamps that are left are sold? Which one do you choose?",
    fields: [
      money("small", "Cost of the season, small batches", small),
      money("big", "Cost of the season, big order", big),
      { key: "choice", type: "choice", label: "Which one costs less in the end?", options: ["The big order", "The small batches", "Both the same"], expected: big < small ? 0 : big > small ? 1 : 2 },
    ],
    hints: [
      `The shop needs ${plain(month)} × ${months} = ${plain(need)} lamps. In small batches, it pays ${eur(price)} for each of them.`,
      `The big order has ${plain(lot)} lamps: ${plain(over)} stay in autumn. The shop pays for all of them, then gets ${eur(clear)} for each one that is left.`,
      `${plain(lot)} × ${eur(lower)} = ${eur(lot * lower)}. Take away ${plain(over)} × ${eur(clear)}.`,
    ],
    steps: [
      `Lamps sold: ${plain(month)} × ${months} = ${plain(need)}`,
      `Small batches: ${plain(need)} × ${eur(price)} = ${eur(small)}`,
      `Big order: ${plain(lot)} × ${eur(lower)} = ${eur(lot * lower)}, minus ${plain(over)} × ${eur(clear)} = ${eur(over * clear)} for the lamps left: ${eur(big)}`,
      big < small ? `The big order costs ${eur(small - big)} less, even with ${plain(over)} lamps left` : `The big order costs ${eur(big - small)} more: the ${plain(over)} lamps left take more than the ${off}% off`,
    ],
    takeaway: "A lower price for one lamp says nothing about the season. Count the lamps that nobody will buy at full price. The big order also asks for all the money on the first day.",
  };
}

// An empty shelf while the adverts go on.
export function stockEmpty(seed) {
  const r = rng("bud.stock-empty", seed);
  const day = r.int(8, 30), brings = r.pick([12, 15, 16, 18, 20, 24]), days = r.int(3, 12);
  const ads = r.int(3, 7) * 10 * Math.max(1, Math.floor((day * brings) / 100));
  const lost = day * brings * days;
  return {
    id: `bud.stock-empty@1-${seed}`,
    raw: { day, brings, days, ads },
    context: `The lamp was sold out for ${days} days. The adverts went on, because nobody told the marketing team, and nobody ordered. On a normal day, the shop has ${plain(day)} orders of this lamp and spends ${eur(ads)} on its adverts.`,
    data: [
      { label: "Orders on a normal day", value: plain(day) },
      { label: "What an order brings, before the adverts", value: eur(brings) },
      { label: "Adverts, each day", value: eur(ads) },
      { label: "Days without lamps", value: plain(days) },
    ],
    question: `Against ${days} normal days, how much money is missing? How much would be missing if the adverts had stopped on the first day? How many more lamps in stock would have avoided all this?`,
    fields: [money("missing", "Money missing, adverts going on", lost), money("stopped", "Money missing, adverts stopped at once", lost - ads * days), count("lamps", "Lamps that were missing", day * days)],
    hints: [
      "On a normal day, the shop pays the adverts too. So what is different without lamps is only what the orders would have brought.",
      `Orders lost: ${plain(day)} × ${days}. Each one would have brought ${eur(brings)}.`,
      `Without adverts, the shop also saves ${eur(ads)} a day: take ${eur(ads * days)} away from ${eur(lost)}.`,
    ],
    steps: [
      `Lamps missing: ${plain(day)} × ${days} = ${plain(day * days)}`,
      `A normal day leaves ${plain(day)} × ${eur(brings)} − ${eur(ads)} = ${eur(day * brings - ads)}. A day without lamps costs ${eur(ads)}. The difference is ${eur(day * brings)}`,
      `Adverts going on: ${eur(day * brings)} × ${days} = ${eur(lost)}`,
      `Adverts stopped: ${eur(lost)} − ${eur(ads)} × ${days} = ${eur(lost - ads * days)}`,
    ],
    takeaway: `Stopping the adverts saves ${pct((ads * 100) / (day * brings), 0)} of the loss, in one minute. Marketing must know the stock before each campaign, and a sold-out page should offer another lamp or a message on the day it comes back.`,
  };
}
