// Customers: carts that nobody pays for. Where people stop, what a reminder
// really adds, and what a discount in it costs. Each case returns `raw`.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

const STEPS = ["From the cart to the form", "From the form to the delivery", "From the delivery to the payment"];

// Four counts, three steps: the one that loses the largest part.
export function cartSteps(seed) {
  const r = rng("cust.cart-steps", seed);
  const weak = r.pick([0, 1, 1, 2, 2]), usual = [[68, 77], [78, 88], [80, 92]], poor = [[34, 44], [46, 58], [48, 60]];
  const carts = r.step(1000, 4000, 200), counts = [carts];
  for (let i = 0; i < 3; i++) counts.push(Math.round((counts[i] * r.int(...(i === weak ? poor : usual)[i])) / 100));
  const kept = [1, 2, 3].map((i) => counts[i] / counts[i - 1]), paid = counts[3];
  // Ten more people out of 100 pass the weak step; the next steps keep their rates.
  const more = (counts[weak] / 10) * kept.slice(weak + 1).reduce((a, b) => a * b, 1);
  const names = ["Put a product in the cart", "Opened the form", "Chose a delivery", "Paid"];
  return {
    id: `cust.cart-steps@1-${seed}`,
    raw: { counts },
    context: "Last month, many people put a lamp in their cart and never paid. The shop counts how many of them reach each step.",
    table: { caption: "The month, step by step", columns: ["Step", "People"], rows: names.map((n, i) => [n, plain(counts[i])]) },
    data: [],
    question: "Out of 100 people with a product in the cart, how many do not pay? Which step loses the largest part of the people who reach it? If ten more people out of 100 passed this step, and the next steps kept the same rates, how many more orders would the month have, to the nearest whole number?",
    fields: [
      percent("lost", "Carts without an order", (1 - paid / carts) * 100),
      { key: "choice", type: "choice", label: "The step that loses the largest part", options: STEPS, expected: weak },
      count("more", "Orders more in the month", Math.round(more)),
    ],
    hints: [
      `People who paid ÷ people with a cart, then the rest up to 100%: 100 − ${plain(paid)} ÷ ${plain(carts)} × 100.`,
      "For each step, divide the people who go on by the people who reached the step before. The lowest result is the weakest step.",
      `Ten out of 100 of the ${plain(counts[weak])} people who reach this step, ${weak === 2 ? "and it is the last one" : "then multiply by the rate of each next step"}.`,
    ],
    steps: [
      `Paid: ${plain(paid)} ÷ ${plain(carts)} = ${pct((paid / carts) * 100)}, so ${pct(round2((1 - paid / carts) * 100))} do not pay`,
      ...STEPS.map((n, i) => `${n}: ${plain(counts[i + 1])} ÷ ${plain(counts[i])} = ${pct(kept[i] * 100)} go on`),
      `Orders more: ${plain(counts[weak])} × 10%${kept.slice(weak + 1).map((k) => ` × ${pct(k * 100)}`).join("")} = ${plain(more)}, so about ${Math.round(more)}`,
    ],
    takeaway: `${STEPS[weak]}: this is where to look first. ${["Is the price of the delivery shown early enough?", "Read the form on a phone. What does it ask that the shop does not need?", "Which ways to pay are missing? Does the total go up at the last moment?"][weak]} Many carts will never be orders: people also use them as a list of ideas.`,
  };
}

// Half of the people receive a reminder: the difference, and not the clicks.
export function cartReminder(seed) {
  const r = rng("cust.cart-reminder", seed);
  const group = r.step(500, 2000, 100), without = Math.round((group * r.int(40, 80)) / 1000), added = Math.max(4, Math.round((group * r.int(10, 30)) / 1000)), withIt = without + added;
  const claimed = added + Math.round(without * r.pick([0.3, 0.4, 0.5])), leaves = r.pick([9, 12, 14.5, 18]);
  const cost = r.pick([0.3, 0.45, 0.6, 1.2]) * added * leaves, tool = Math.max(20, Math.round(cost / 5) * 5);
  const result = added * leaves - tool, sign = (x) => (x < 0 ? "−" : "") + eur(Math.abs(x));
  return {
    id: `cust.cart-reminder@1-${seed}`,
    raw: { group, without, withIt, claimed, leaves, tool },
    context: `The shop tries a reminder: “Your lamp is still in your cart.” Of the ${plain(2 * group)} people who left a cart and agreed to receive e-mails, one half, chosen by chance, receives it. The tool that sends it says: “${plain(claimed)} orders after a click!”`,
    table: { caption: "One month later", columns: ["Group", "People", "Orders"], rows: [["With the reminder", plain(group), plain(withIt)], ["Without it", plain(group), plain(without)]] },
    data: [{ label: "One order leaves, after its costs", value: eur(leaves) }, { label: "Price of the tool, a month", value: eur(tool) }],
    question: "Out of 100 people without the reminder, how many order anyway? How many orders does the reminder add in the month? What does it leave after the price of the tool? Write a minus sign for a loss.",
    fields: [percent("anyway", "Order without the reminder", (without / group) * 100), count("added", "Orders that the reminder adds", added), money("result", "Left after the price of the tool", result)],
    hints: [
      "The group without the reminder shows what happens on its own: some people come back.",
      `The two groups have the same size, so compare their orders: ${plain(withIt)} and ${plain(without)}.`,
      `Orders added × ${eur(leaves)}, then take away ${eur(tool)}.`,
    ],
    steps: [
      `Without the reminder: ${plain(without)} ÷ ${plain(group)} = ${pct(round2((without / group) * 100))} order anyway`,
      `The reminder adds ${plain(withIt)} − ${plain(without)} = ${plain(added)} orders, and not ${plain(claimed)}`,
      `${plain(added)} × ${eur(leaves)} − ${eur(tool)} = ${sign(result)}`,
    ],
    takeaway: `${plain(claimed - added)} of the orders that the tool counts would have come without it. ${result < 0 ? "At this price, the reminder costs more than it brings: look for a cheaper tool, or stop." : "The reminder is worth its price."} With so few orders, a part of the difference can be chance: go on for a second month before you decide for good.`,
  };
}

// The same reminder, with a discount inside.
export function cartDiscount(seed) {
  const r = rng("cust.cart-discount", seed);
  const group = r.step(800, 2000, 200), order = r.pick([40, 50, 60, 80]), leaves = (order * r.pick([30, 35, 40, 45])) / 100, off = r.pick([10, 15, 20]);
  const plainOrders = Math.round((group * r.int(60, 100)) / 1000), left = leaves - (order * off) / 100;
  // The number of orders where both ways are equal, then clearly more or fewer.
  const equal = (plainOrders * leaves) / left, better = r.chance(0.35), couponOrders = better ? Math.ceil(equal * 1.12) : Math.max(plainOrders + 2, Math.floor(plainOrders + (equal - plainOrders) * r.pick([0.3, 0.5, 0.7])));
  const a = plainOrders * leaves, b = couponOrders * left;
  return {
    id: `cust.cart-discount@1-${seed}`,
    raw: { group, order, leaves, off, plainOrders, couponOrders },
    context: `Two reminders are sent, each to ${plain(group)} people chosen by chance. The first one says “Your lamp is still in your cart.” The second one adds: “${pct(off)} off if you order today.”`,
    table: { caption: "Orders after each reminder", columns: ["Reminder", "People", "Orders"], rows: [["Without a discount", plain(group), plain(plainOrders)], [`With ${pct(off)} off`, plain(group), plain(couponOrders)]] },
    data: [{ label: "Average order, at the usual price", value: eur(order) }, { label: "One order leaves, at the usual price", value: eur(leaves) }],
    question: "What do the orders leave in each group? Which reminder do you keep?",
    fields: [
      money("without", "Left without a discount", a),
      money("coupon", `Left with ${pct(off)} off`, b),
      { key: "choice", type: "choice", label: "The reminder to keep", options: ["With the discount", "Without a discount"], expected: b > a ? 0 : 1 },
    ],
    hints: [
      "Without a discount: orders × what one order leaves.",
      `The discount is ${pct(off)} of ${eur(order)}, for each order: ${eur((order * off) / 100)}. All of it comes out of what the order leaves.`,
      `With the discount, one order leaves ${eur(leaves)} − ${eur((order * off) / 100)} = ${eur(left)}.`,
    ],
    steps: [
      `Without a discount: ${plain(plainOrders)} × ${eur(leaves)} = ${eur(a)}`,
      `With ${pct(off)} off, one order leaves ${eur(leaves)} − ${eur((order * off) / 100)} = ${eur(left)}`,
      `${plain(couponOrders)} × ${eur(left)} = ${eur(b)}`,
      `The discount brings ${plain(couponOrders - plainOrders)} orders more, and ${b > a ? `${eur(b - a)} more` : `${eur(a - b)} less`}`,
    ],
    takeaway: `${b > a ? "This month, the discount wins." : "More orders, and less money."} There is also a cost that this table does not show: customers learn to leave their cart, and to wait for the code. ${b > a ? "Give it only from time to time, and count again." : "A clear price for the delivery often does more, for nothing."}`,
  };
}
