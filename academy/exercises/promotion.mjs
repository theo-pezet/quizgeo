// Business Finance: what a promotion costs. Amounts exclude VAT unless stated.
// Each case returns `raw`, so that tests can compute every answer again.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

// How many orders to earn as much as without the discount?
export function promoVolume(seed) {
  const r = rng("fin.promo-volume", seed);
  const price = r.pick([40, 50, 60, 80, 100, 120]), cost = (price * r.pick([45, 50, 55, 60])) / 100, off = r.pick([10, 15, 20, 25]), orders = r.step(200, 900, 20);
  const paid = (price * (100 - off)) / 100, before = price - cost, after = paid - cost, need = Math.ceil((orders * before) / after - 1e-9);
  return {
    id: `fin.promo-volume@1-${seed}`,
    raw: { price, cost, off, orders },
    context: `The team wants to offer ${off}% off for one week. In a normal week, the shop has ${plain(orders)} orders of one lamp.`,
    data: [
      { label: "Usual price", value: eur(price) },
      { label: "Costs of one order (product and delivery)", value: eur(cost) },
      { label: "Discount", value: pct(off) },
      { label: "Orders in a normal week", value: plain(orders) },
    ],
    question: "What does one order bring now, and with the discount? How many orders does the promotion week need to bring as much as a normal week?",
    fields: [money("before", "One order brings now", before), money("after", "One order brings with the discount", after), count("need", "Orders needed in the promotion week", need)],
    hints: [
      "What an order brings is its price minus its costs. The discount lowers the price. The costs stay the same.",
      `The price becomes ${eur(price)} × ${plain(1 - off / 100)}. A normal week brings ${plain(orders)} × what one order brings now.`,
      `${eur(price)} − ${eur(cost)} = ${eur(before)}, and ${eur(paid)} − ${eur(cost)} = ${eur(after)}. Divide ${eur(orders * before)} by ${eur(after)}, and round up.`,
    ],
    steps: [
      `Now: ${eur(price)} − ${eur(cost)} = ${eur(before)}`,
      `With the discount: ${eur(price)} × ${plain(1 - off / 100)} = ${eur(paid)}, then ${eur(paid)} − ${eur(cost)} = ${eur(after)}`,
      `A normal week: ${plain(orders)} × ${eur(before)} = ${eur(orders * before)}`,
      `Orders needed: ${eur(orders * before)} ÷ ${eur(after)} → ${plain(need)}, that is ${pct((need / orders - 1) * 100, 0)} more than usual`,
    ],
    takeaway: `${off}% off the price takes ${pct((1 - after / before) * 100, 0)} off what each order brings. Ask “how many more orders do we need?” before “how much off?”.`,
  };
}

// The week after a promotion is often quiet: people bought earlier.
export function promoResult(seed) {
  const r = rng("fin.promo-result", seed);
  const normal = r.step(200, 500, 20), full = r.pick([20, 24, 25, 30]), off = r.pick([6, 8, 10]), low = full - off, kind = r.int(0, 2);
  // 0: it pays, even with the quiet week. 1: it pays, then loses it all. 2: it loses from the first week.
  const even = (normal * full) / low;
  const promo = Math.round(kind === 2 ? Math.max(normal * 1.06, even * (r.int(84, 94) / 100)) : even * (r.int(112, 125) / 100));
  const gain = promo * low - normal * full;
  const quiet = kind === 1 ? Math.min(normal * 0.5, (gain * (r.int(150, 220) / 100)) / full) : kind === 0 ? (gain * (r.int(20, 45) / 100)) / full : normal * (r.int(5, 15) / 100);
  const later = normal - Math.max(1, Math.round(quiet));
  const change = gain, both = gain + (later - normal) * full;
  return {
    id: `fin.promo-result@1-${seed}`,
    raw: { normal, full, low, promo, later },
    context: `In a normal week, the shop has ${plain(normal)} orders, and each one brings ${eur(full)} after its costs. During the promotion, an order brought only ${eur(low)}. The team shows the orders of the promotion week.`,
    table: { caption: "Orders by week", columns: ["Week", "Orders", "One order brings"], rows: [["A normal week", plain(normal), eur(full)], ["The promotion week", plain(promo), eur(low)], ["The week after", plain(later), eur(full)]] },
    data: [],
    question: "What did the promotion week change, in euros, against a normal week? And the two weeks together, against two normal weeks?",
    fields: [
      money("change", "Change in the promotion week", change),
      money("both", "Change over the two weeks", both),
      { key: "choice", type: "choice", label: "What do you say about this promotion?", options: ["It earned money, even with the quiet week after", "It earned money, then lost more the week after", "It lost money from the first week"], expected: both > 0 ? 0 : change > 0 ? 1 : 2 },
    ],
    hints: [
      "For each week: orders × what one order brings. Then take away a normal week.",
      `A normal week brings ${plain(normal)} × ${eur(full)} = ${eur(normal * full)}. A result below 0 is a loss: keep its minus sign.`,
      `The promotion week: ${plain(promo)} × ${eur(low)}. The week after: ${plain(later)} × ${eur(full)}. Compare their total with ${eur(2 * normal * full)}.`,
    ],
    steps: [
      `A normal week: ${plain(normal)} × ${eur(full)} = ${eur(normal * full)}`,
      `The promotion week: ${plain(promo)} × ${eur(low)} = ${eur(promo * low)}, so ${eur(change)} against a normal week`,
      `The week after: ${plain(later)} × ${eur(full)} = ${eur(later * full)}, so ${eur((later - normal) * full)}`,
      `Together: ${eur(change)} and ${eur((later - normal) * full)} make ${eur(both)}`,
      "The number of orders went up. Alone, it does not say if the promotion earned money.",
    ],
    takeaway: "Some customers only bought a few days earlier, and paid less. Read a promotion with the weeks that follow, never alone.",
  };
}

// Free delivery above an amount: some add a product, others would have paid.
export function promoDelivery(seed) {
  const r = rng("fin.promo-delivery", seed);
  const from = r.pick([50, 60, 70, 80]), added = r.pick([15, 20, 25]), basket = from - added, margin = r.pick([40, 50, 60]), fee = r.pick([3, 4]);
  const each = (added * margin) / 100 - fee, already = r.step(60, 240, 10);
  // Half of the cases gain, half lose.
  const target = (already * fee) / each, more = Math.max(10, Math.round((target * (seed % 2 ? r.int(125, 170) : r.int(45, 80))) / 100));
  const gained = more * each, given = already * fee;
  return {
    id: `fin.promo-delivery@1-${seed}`,
    raw: { basket, added, margin, fee, already, more },
    context: `Until now, every customer paid ${eur(fee)} for delivery. For a month, the shop offered it from ${eur(from)}. ${plain(more)} customers with a basket of ${eur(basket)} added ${eur(added)} of products to reach this amount. ${plain(already)} others were already above it.`,
    data: [
      { label: "Free delivery from", value: eur(from) },
      { label: "Delivery, no longer paid by the customer", value: eur(fee) },
      { label: "Margin on the products added", value: pct(margin) },
      { label: "Customers who added products", value: plain(more) },
      { label: "Customers already above", value: plain(already) },
    ],
    question: "What does one customer who adds products bring, once the delivery is offered? What does the shop give to those who were already above? What is the result of the month?",
    fields: [money("each", "One customer who adds products", each), money("given", "Given to those already above", given), money("result", "Result of the offer", gained - given)],
    hints: [
      "Only the margin on the products added is a gain. The delivery fee is then lost for these customers too.",
      `${eur(added)} of products bring ${pct(margin)} of ${eur(added)}. Take away ${eur(fee)}. For the others, the shop loses ${eur(fee)} each.`,
      `${eur((added * margin) / 100)} − ${eur(fee)} = ${eur(each)}, for ${plain(more)} customers. Then take away ${plain(already)} × ${eur(fee)}.`,
    ],
    steps: [
      `One customer who adds: ${pct(margin)} of ${eur(added)} = ${eur((added * margin) / 100)}, minus ${eur(fee)} = ${eur(each)}`,
      `All of them: ${plain(more)} × ${eur(each)} = ${eur(gained)}`,
      `Already above: ${plain(already)} × ${eur(fee)} = ${eur(given)} given for nothing`,
      `Result: ${eur(gained)} − ${eur(given)} = ${eur(gained - given)}`,
    ],
    takeaway: "The average basket always goes up with such an offer. Look at how many customers were already above the amount: they decide if it pays.",
  };
}
