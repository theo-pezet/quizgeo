// Selling through somebody else: a marketplace, a shop that resells, and the
// sales that only change place. Each case returns `raw`.
import { rng, round2, plain, pct, eur } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });

// Only cases with a clear answer, and never exactly on the limit.
const PLACES = [];
for (const price of [60, 80, 90, 120]) for (const part of [10, 12, 15]) for (const cost of [30, 35, 45]) for (const ads of [6, 9, 18, 24]) for (const month of [39, 59, 89]) {
  const fee = (price * part) / 100, left = price - fee - cost, own = price - cost - ads;
  if (left >= 8 && own >= 5 && Math.abs(fee - ads) >= 3 && (month * 100) % Math.round(left * 100) !== 0) PLACES.push({ price, part, cost, ads, month });
}
export function resalePlace(seed) {
  const r = rng("acq.resale-place", seed);
  const c = r.pick(PLACES), { price, part, cost, ads, month } = c;
  const fee = (price * part) / 100, left = price - fee - cost, own = price - cost - ads, needed = Math.ceil(month / left);
  return {
    id: `acq.resale-place@1-${seed}`,
    raw: { ...c },
    context: "A marketplace is a large site where many shops sell. It asks Harbor & Pine for a part of each sale, and for a subscription. All the amounts are without VAT.",
    data: [
      { label: "Price of the lamp, on both sites", value: eur(price) }, { label: "Lamp, box and delivery", value: eur(cost) },
      { label: "Commission of the marketplace", value: `${part}% of the price` }, { label: "Subscription", value: `${eur(month)} a month` },
      { label: "On our own site", value: `${eur(ads)} of adverts for each sale` },
    ],
    question: "What commission is paid on one lamp? What does this sale leave, before the subscription? How many lamps must be sold in a month to pay the subscription? Before the subscription, where does one sale leave more?",
    fields: [
      money("fee", "Commission on one lamp (€)", fee), money("left", "Left by a sale on the marketplace (€)", left),
      { key: "needed", label: "Lamps that pay the subscription", unit: "", expected: needed, decimals: 0 },
      { key: "choice", type: "choice", label: "One sale leaves more", options: ["On the marketplace", "On our own site"], expected: left > own ? 0 : 1 },
    ],
    hints: [
      "A sale leaves the price, minus everything that this sale costs. On the marketplace, the commission takes the place of the adverts.",
      `Commission: ${eur(price)} × ${part}%. Then take away the lamp, its box and its delivery.`,
      `${plain(month)} ÷ ${plain(left)} = ${plain(month / left)}. A part of a lamp cannot be sold: take the next whole number.`,
    ],
    steps: [
      `Commission: ${eur(price)} × ${part}% = ${eur(fee)}`, `Marketplace: ${eur(price)} − ${eur(fee)} − ${eur(cost)} = ${eur(left)}`,
      `Subscription: ${plain(month)} ÷ ${plain(left)} = ${plain(month / left)}, so ${needed} ${needed === 1 ? "lamp" : "lamps"}`, `Our own site: ${eur(price)} − ${eur(cost)} − ${eur(ads)} = ${eur(own)}`,
    ],
    takeaway: "A commission is an advert that you pay only when you sell. That makes it safe, and not always cheap. On your own site you also keep the address of the customer, and the second order may need no advert at all.",
  };
}

const SHOPS = [];
for (const shown of [60, 72, 84, 96, 108, 120, 144]) for (const part of [40, 45, 50]) for (const cost of [18, 24, 30, 36, 42]) {
  const net = shown / 1.2, paid = (net * (100 - part)) / 100, left = paid - cost;
  if (Math.abs(left) >= 3 && Math.abs(left) <= 25) SHOPS.push({ shown, part, cost });
}
export function resaleShop(seed) {
  const r = rng("acq.resale-shop", seed);
  const good = r.chance(0.5), list = SHOPS.filter((s) => (s.shown / 1.2) * (1 - s.part / 100) > s.cost === good);
  const c = r.pick(list), { shown, part, cost } = c;
  const net = shown / 1.2, paid = (net * (100 - part)) / 100, left = paid - cost;
  return {
    id: `acq.resale-shop@1-${seed}`,
    raw: { ...c },
    context: "A furniture shop in Lyon wants to buy lamps from Harbor & Pine and sell them again. It keeps a part of the price for its rent, its team and its risk. It is free to choose its price, and thinks of selling at the same one as our site.",
    data: [
      { label: "Price that the customer sees, with 20% VAT", value: eur(shown) }, { label: "The shop keeps", value: `${part}% of the price without VAT` },
      { label: "Cost of one lamp for us, delivered to the shop, without VAT", value: eur(cost) },
    ],
    question: "What is the price without VAT? What does the shop pay us for one lamp, without VAT? What does this lamp leave us? Do we earn money on these terms? If an amount is below zero, write a minus sign.",
    fields: [
      money("net", "Price without VAT (€)", net), money("paid", "Paid to us by the shop (€)", paid), money("left", "Left for us by one lamp (€)", left),
      { key: "choice", type: "choice", label: "On these terms", options: ["Each lamp leaves money", "Each lamp loses money"], expected: left > 0 ? 0 : 1 },
    ],
    hints: [
      "Go down from the price of the customer: first the VAT goes to the state, then the shop takes its part. The rest is for us.",
      `To take away 20% of VAT, divide by 1.2. Then keep ${100 - part}% of the result.`,
      `${eur(shown)} ÷ 1.2 = ${eur(net)}, and ${eur(net)} × ${100 - part}% = ${eur(paid)}.`,
    ],
    steps: [
      `Without VAT: ${eur(shown)} ÷ 1.2 = ${eur(net)}`, `The shop keeps ${part}%, so it pays us ${eur(net)} × ${100 - part}% = ${eur(paid)}`,
      `${eur(paid)} − ${eur(cost)} = ${eur(left)} for one lamp`,
    ],
    takeaway: "A price that works on your own site may leave no place for a shop. Think of it on the day you choose the price: later, the customers know it. And a large order that loses money on each lamp only loses it faster.",
  };
}

const MOVES = [];
for (const sales of [80, 100, 120, 150, 200]) for (const left of [12, 14, 16, 18]) for (const own of [24, 28, 30, 35]) for (const month of [60, 90, 150]) for (const moved of [20, 30, 40, 50, 60, 70]) {
  const gain = sales * left - (sales * moved * own) / 100 - month, limit = ((sales * left - month) / (sales * own)) * 100;
  if ((sales * moved) % 100 === 0 && Math.abs(moved - limit) >= 6 && Math.abs(gain) >= 150) MOVES.push({ sales, left, own, month, moved });
}
export function resaleMoved(seed) {
  const r = rng("acq.resale-moved", seed);
  const good = r.chance(0.5), list = MOVES.filter((m) => m.sales * m.left - (m.sales * m.moved * m.own) / 100 - m.month > 0 === good);
  const c = r.pick(list), { sales, left, own, month, moved } = c;
  const gone = (sales * moved) / 100, lost = gone * own, gain = sales * left - lost - month, limit = ((sales * left - month) / (sales * own)) * 100;
  return {
    id: `acq.resale-moved@1-${seed}`,
    raw: { ...c },
    context: `The lamps are now on the marketplace too. The team is happy with the sales there. But during this month, our own site has sold less. In a short survey, about ${pct(moved)} of the customers of the marketplace say that they knew our site and would have bought there.`,
    data: [
      { label: "Sales on the marketplace, this month", value: String(sales) }, { label: "One sale there leaves", value: eur(left) }, { label: "The same sale on our site leaves", value: eur(own) },
      { label: "Subscription", value: `${eur(month)} a month` }, { label: "Would have bought on our site", value: pct(moved) },
    ],
    question: "How much would the sales that only changed place have left on our own site? What does the marketplace really add in this month? From which share of customers who changed place does it add nothing? If an amount is below zero, write a minus sign.",
    fields: [
      money("lost", "Left on our site by these sales (€)", lost), money("gain", "Really added in the month (€)", gain),
      { key: "limit", label: "Share where nothing is added (%)", unit: "%", expected: round2(limit), decimals: 2 },
      { key: "choice", type: "choice", label: "This month, the marketplace", options: ["Adds money", "Costs money"], expected: gain > 0 ? 0 : 1 },
    ],
    hints: [
      "Two kinds of customers are mixed: the new ones, and those who only changed place. For the second kind, we lose what our own site would have left.",
      `${sales} × ${pct(moved)} = ${plain(gone)} sales changed place. The marketplace leaves ${sales} × ${eur(left)}, minus the subscription.`,
      `Nothing is added when the loss equals ${eur(sales * left)} − ${eur(month)} = ${eur(sales * left - month)}. If all the sales had changed place, we would lose ${sales} × ${eur(own)} = ${eur(sales * own)}.`,
    ],
    steps: [
      `Changed place: ${sales} × ${pct(moved)} = ${plain(gone)} sales`, `On our site: ${plain(gone)} × ${eur(own)} = ${eur(lost)}`,
      `Marketplace: ${sales} × ${eur(left)} − ${eur(month)} = ${eur(sales * left - month)}`, `Really added: ${eur(sales * left - month)} − ${eur(lost)} = ${eur(gain)}`,
      `Limit: ${eur(sales * left - month)} ÷ ${eur(sales * own)} = ${pct(limit)}`,
    ],
    takeaway: "A new place to sell is judged by what it adds, and not by what it sells. A survey gives only an idea of the share. For a better answer, put some lamps on the marketplace and keep others out for two months, then compare the total of both sites.",
  };
}
