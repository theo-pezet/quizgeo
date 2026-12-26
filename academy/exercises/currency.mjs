// Selling in another currency: what arrives in euros, what a move of the rate does
// to the profit, and whether growth comes from the customers or from the rate.
// `per` is always the number of pounds for one euro. Each case returns `raw`.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const gbp = (n) => eur(n).replace("€", "£");
const rate = (per) => `1 euro = ${per.toFixed(2)} pounds`;
const money = (key, label, expected, unit = "€") => ({ key, label: `${label} (${unit})`, unit: "", expected: round2(expected), decimals: 2 });
const part = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });

// From the price in pounds to the euros in the bank.
export function currencyReceive(seed) {
  const r = rng("fin.currency-receive", seed);
  const per = r.pick([0.8, 0.84, 0.85, 0.88, 0.9]), euros = r.step(20, 120, 20), fee = r.pick([1, 2, 3]);
  const up = r.chance(0.5), next = round2(per + (up ? 0.05 : -0.05)), price = round2(euros * per);
  return {
    id: `fin.currency-receive@1-${seed}`,
    raw: { price, per, fee, next },
    context: `Harbor Pine sells a lamp in the United Kingdom for ${gbp(price)}. The bank account of the shop is in euros. The payment service changes the pounds into euros, and keeps ${pct(fee)} of the euros for this.`,
    data: [
      { label: "Rate today", value: rate(per) },
      { label: "Rate feared or hoped for next month", value: rate(next) },
    ],
    question: "How many euros is the price worth today? How many arrive in the bank? With the rate of next month and the same price, does the shop receive more or less?",
    fields: [
      money("euros", "The price in euros, today", euros),
      money("net", "What arrives in the bank", (euros * (100 - fee)) / 100),
      { key: "choice", type: "choice", label: "Next month, for the same price in pounds", options: ["More euros", "Fewer euros"], expected: up ? 1 : 0 },
    ],
    hints: [
      `${rate(per)}. So one pound is worth more than one euro, and the price in euros is the larger number.`,
      `Divide the pounds by ${per.toFixed(2)}. Then take off ${pct(fee)}.`,
      `${plain(price)} ÷ ${per.toFixed(2)}, then × ${plain((100 - fee) / 100)}. For next month, divide by ${next.toFixed(2)} and compare.`,
    ],
    steps: [
      `In euros: ${plain(price)} ÷ ${per.toFixed(2)} = ${eur(euros)}`,
      `The service keeps ${eur(euros)} × ${pct(fee)} = ${eur((euros * fee) / 100)}`,
      `In the bank: ${eur((euros * (100 - fee)) / 100)}`,
      `Next month: ${plain(price)} ÷ ${next.toFixed(2)} = ${eur(price / next)}, before the service`,
    ],
    takeaway: `When one euro buys ${up ? "more" : "fewer"} pounds, the pound has become ${up ? "weaker" : "stronger"}, and each pound brings ${up ? "fewer" : "more"} euros. Nothing changed for the customer.`,
  };
}

// The price stays in pounds, the costs stay in euros.
const MOVES = [[0.8, 0.9, 72], [0.8, 0.96, 48], [0.84, 0.9, 63], [0.75, 0.9, 45], [0.9, 0.8, 72], [0.88, 0.8, 70.4], [0.9, 0.84, 63], [0.96, 0.8, 48]];
export function currencyProfit(seed) {
  const r = rng("fin.currency-profit", seed);
  const [per, next, price] = r.pick(MOVES), was = price / per, is = price / next;
  const cost = Math.round(Math.min(was, is) * r.pick([0.5, 0.6, 0.7, 0.75]));
  return {
    id: `fin.currency-profit@1-${seed}`,
    raw: { price, per, next, cost },
    context: `A lamp is sold for ${gbp(price)} in the United Kingdom. The lamp, the parcel and the payment cost ${eur(cost)}, always paid in euros. The price in pounds did not move for a year.`,
    data: [
      { label: "Rate a year ago", value: rate(per) },
      { label: "Rate today", value: rate(next) },
    ],
    question: "What did one lamp bring a year ago, after its costs? And today? Which price in pounds would bring as much as a year ago?",
    fields: [
      money("before", "Profit on one lamp, a year ago", was - cost),
      money("now", "Profit on one lamp, today", is - cost),
      money("price", "Price that brings the same profit as a year ago", was * next, "£"),
    ],
    hints: [
      "Pounds and euros cannot be subtracted. Change the price into euros first, then take off the costs.",
      `A year ago: ${plain(price)} ÷ ${per.toFixed(2)}, then − ${plain(cost)}. Today: the same price ÷ ${next.toFixed(2)}, then − ${plain(cost)}.`,
      `The shop needs ${eur(was)} for one lamp, as a year ago. Turn this into pounds with the rate of today: × ${next.toFixed(2)}.`,
    ],
    steps: [
      `A year ago: ${plain(price)} ÷ ${per.toFixed(2)} = ${eur(was)}, and ${eur(was)} − ${eur(cost)} = ${eur(was - cost)}`,
      `Today: ${plain(price)} ÷ ${next.toFixed(2)} = ${eur(is)}, and ${eur(is)} − ${eur(cost)} = ${eur(is - cost)}`,
      `Same profit: ${eur(was)} × ${next.toFixed(2)} = ${gbp(was * next)}`,
    ],
    takeaway: next > per
      ? "Nobody decided to earn less, and no invoice shows it. Look at the profit in euros each month, and decide in advance from which rate the price changes."
      : "The shop earns more without any work. It can keep the difference for the day when the rate turns, or use it for a lower price. It should not call it a success of the team.",
  };
}

// Growth in pounds and growth in euros.
export function currencyGrowth(seed) {
  const r = rng("fin.currency-growth", seed);
  const g = r.pick([-8, -6, -5, 5, 6, 8]), apart = r.chance(0.6);
  const euro = (per, next) => ((1 + g / 100) * per) / next * 100 - 100;
  // A change such as 6.875% has two fair roundings: leave it out.
  const clear = (n) => Math.abs(n) >= 1.5 && Math.abs(((Math.abs(n) * 100) % 1) - 0.5) > 0.02;
  const pairs = [[0.8, 0.9], [0.84, 0.92], [0.85, 0.9], [0.9, 0.85], [0.9, 0.8], [0.92, 0.84]].filter(([a, b]) => clear(euro(a, b)) && (euro(a, b) * g < 0) === apart);
  const [per, next] = r.pick(pairs), last = r.step(40000, 90000, 5000), now = Math.round((last * (100 + g)) / 100);
  return {
    id: `fin.currency-growth@1-${seed}`,
    raw: { last, now, per, next },
    context: "The report of the year says how the sales in the United Kingdom have changed. The customers pay in pounds, and the report is in euros. For each year, use the average rate of that year.",
    data: [
      { label: "Sales last year", value: gbp(last) },
      { label: "Sales this year", value: gbp(now) },
      { label: "Average rate last year", value: rate(per) },
      { label: "Average rate this year", value: rate(next) },
    ],
    question: "How much did the sales change in pounds? And in euros? Write a minus sign for a fall. What did the British customers do?",
    fields: [
      part("pounds", "Change in pounds", g),
      part("euros", "Change in euros", euro(per, next)),
      { key: "choice", type: "choice", label: "Compared with last year, the British customers", options: ["Spent more", "Spent less"], expected: g > 0 ? 0 : 1 },
    ],
    hints: [
      "Change = (this year − last year) ÷ last year. Do it once with the pounds.",
      "Then turn each year into euros with its own rate, and calculate the change again.",
      `${plain(last)} ÷ ${per.toFixed(2)} for last year, and ${plain(now)} ÷ ${next.toFixed(2)} for this year. The customers only see pounds.`,
    ],
    steps: [
      `In pounds: (${plain(now)} − ${plain(last)}) ÷ ${plain(last)} = ${pct(g)}`,
      `Last year in euros: ${plain(last)} ÷ ${per.toFixed(2)} = ${eur(last / per)}`,
      `This year in euros: ${plain(now)} ÷ ${next.toFixed(2)} = ${eur(now / next)}`,
      `Change in euros: ${pct(euro(per, next))}`,
    ],
    takeaway: apart
      ? "The two numbers go in opposite directions. In pounds, you see what the customers do. In euros, you see what the shop receives. Write both, and say which one is due to the rate."
      : "Both numbers go in the same direction, but not by the same amount: the difference comes from the rate. Write both in the report.",
  };
}
