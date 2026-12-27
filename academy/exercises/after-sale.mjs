// After the sale: parcels that come back, customers who write, and tools that
// do not count the same orders. Returns `raw`.
import { rng, round2, plain, eur, pct } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const percent = (key, label, expected) => ({ key, label, unit: "%", expected: round2(expected), decimals: 2 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
// Every combination of the lists that keeps the figures whole and the answer clear.
export function cases(lists, ok) {
  let all = [{}];
  for (const [key, values] of Object.entries(lists)) all = all.flatMap((c) => values.map((v) => ({ ...c, [key]: v })));
  return all.filter(ok);
}
export const whole = (x) => Math.abs(x - Math.round(x)) < 1e-9;
// Never exactly between two cents: everybody rounds it the same way.
export const clear = (x) => Math.abs((Math.abs(x) * 1000) % 10 - 5) > 0.05;
export const far = (a, b, part) => Math.abs(a - b) >= part * Math.max(Math.abs(a), Math.abs(b));

// ---- Returns ----------------------------------------------------------------

export function returnCost(seed) {
  const r = rng("cust.return-cost", seed);
  const orders = r.step(200, 800, 100), rate = r.pick([10, 15, 20, 25, 30]), leaves = r.step(18, 34, 2);
  const out = r.int(5, 7), label = r.int(4, 6), work = r.int(2, 4), lost = r.int(1, 4);
  const each = out + label + work + lost, back = (orders * rate) / 100, kept = orders - back, left = kept * leaves - back * each;
  return {
    id: `cust.return-cost@1-${seed}`,
    raw: { orders, rate, leaves, out, label, work, lost },
    context: `The shop sent ${plain(orders)} orders last month, and ${rate}% of them came back whole. The customers got their money back. An order that the customer keeps leaves ${eur(leaves)}.`,
    data: [
      { label: "Parcel to the customer", value: eur(out) }, { label: "Parcel back, paid by the shop", value: eur(label) },
      { label: "Time to open, check and pack again", value: eur(work) }, { label: "Value lost, on average", value: eur(lost) },
    ],
    question: "How many orders came back? What does one of them cost the shop? What is left for the month, and on average for each order sent?",
    fields: [count("back", "Orders that came back", back), money("each", "Cost of one order that comes back (€)", each), money("left", "Left for the month (€)", left), money("per", "Left for each order sent (€)", left / orders)],
    hints: ["An order that comes back brings nothing. Its four costs have been paid all the same.", `Kept: ${plain(orders)} − ${plain(back)} orders. Each one leaves ${eur(leaves)}.`, "For the last answer, divide by all the orders sent, and not by those that were kept."],
    steps: [
      `Came back: ${plain(orders)} × ${rate}% = ${plain(back)}`, `One of them: ${eur(out)} + ${eur(label)} + ${eur(work)} + ${eur(lost)} = ${eur(each)}`,
      `The month: ${plain(kept)} × ${eur(leaves)} − ${plain(back)} × ${eur(each)} = ${eur(left)}`, `Each order sent: ${eur(left)} ÷ ${plain(orders)} = ${eur(left / orders)}`,
    ],
    takeaway: `The report says that an order leaves ${eur(leaves)}. With the returns, it is ${eur(left / orders)}. Use this one when you decide what a new customer may cost.`,
  };
}

const PAIRS = cases(
  { soldA: [400, 500, 600, 800], rateA: [8, 10, 12], costA: [8, 9, 10, 12], soldB: [40, 60, 80, 100], rateB: [25, 30, 35, 40], costB: [10, 15, 20, 30] },
  (c) => whole((c.soldB * c.rateB) / 100) && far(c.soldA * c.rateA * c.costA, c.soldB * c.rateB * c.costB, 0.25),
);
export function returnWhy(seed) {
  const r = rng("cust.return-why", seed), rug = r.chance(0.5);
  const { soldA, rateA, costA, soldB, rateB, costB } = r.pick(PAIRS.filter((c) => (c.soldB * c.rateB * c.costB > c.soldA * c.rateA * c.costA) === rug));
  const backA = (soldA * rateA) / 100, backB = (soldB * rateB) / 100;
  return {
    id: `cust.return-why@1-${seed}`,
    raw: { soldA, backA, costA, soldB, backB, costB },
    context: "Two products come back more often than the others. The team has the time to work on one page this week: new photos, the size next to a chair, the colour in daylight.",
    table: { caption: "The last three months", columns: ["Product", "Sold", "Came back", "Cost of one return"], rows: [["Quay lamp", plain(soldA), plain(backA), eur(costA)], ["Dune rug", plain(soldB), plain(backB), eur(costB)]] },
    data: [],
    question: "Which share of each product came back? What did the returns of each one cost? Which page do you work on first?",
    fields: [percent("rateA", "Quay lamps that came back", rateA), percent("rateB", "Dune rugs that came back", rateB), money("costA", "Returns of the lamp (€)", backA * costA), money("costB", "Returns of the rug (€)", backB * costB), choice("If a better page avoids the same share of returns for both, start with…", ["the lamp", "the rug"], rug ? 1 : 0)],
    hints: ["Share = came back ÷ sold, for each product.", "What the returns cost: how many came back × the cost of one.", "The same share avoided gives the most euros where the returns cost the most."],
    steps: [
      `Lamp: ${plain(backA)} ÷ ${plain(soldA)} = ${pct(rateA)}`, `Rug: ${plain(backB)} ÷ ${plain(soldB)} = ${pct(rateB)}`,
      `Lamp: ${plain(backA)} × ${eur(costA)} = ${eur(backA * costA)}`, `Rug: ${plain(backB)} × ${eur(costB)} = ${eur(backB * costB)}`,
      rug ? "Here the rug has the highest share and the highest cost." : "The rug comes back more often, but the lamp costs more: so many are sold.",
    ],
    takeaway: "The share says that something is wrong with a product. The amount says where to start. Then read the reasons that people give, one by one.",
  };
}

const RULES = cases(
  { n1: [400, 500, 600], r1: [20, 24, 25, 30], c1: [10, 12, 14], drop: [4, 6, 10, 15, 20], r2: [12, 15, 16, 18], c2: [6, 7, 8], leaves: [18, 20, 24, 28] },
  (c) => {
    const n2 = (c.n1 * (100 - c.drop)) / 100, b1 = (c.n1 * c.r1) / 100, b2 = (n2 * c.r2) / 100;
    return whole(n2) && whole(b1) && whole(b2) && far((c.n1 - b1) * c.leaves - b1 * c.c1, (n2 - b2) * c.leaves - b2 * c.c2, 0.05);
  },
);
const ruleLeft = (n, rate, cost, leaves) => { const back = Math.round((n * rate) / 100); return (n - back) * leaves - back * cost; };
export function returnFree(seed) {
  const r = rng("cust.return-free", seed), free = r.chance(0.5);
  const { n1, r1, c1, drop, r2, c2, leaves } = r.pick(RULES.filter((c) => (ruleLeft(c.n1, c.r1, c.c1, c.leaves) > ruleLeft((c.n1 * (100 - c.drop)) / 100, c.r2, c.c2, c.leaves)) === free));
  const n2 = Math.round((n1 * (100 - drop)) / 100), b1 = Math.round((n1 * r1) / 100), b2 = Math.round((n2 * r2) / 100);
  const left1 = ruleLeft(n1, r1, c1, leaves), left2 = ruleLeft(n2, r2, c2, leaves);
  return {
    id: `cust.return-free@1-${seed}`,
    raw: { n1, r1, c1, n2, r2, c2, leaves },
    context: `For one month, half of the visitors, chosen at random, read “Free returns”. The others read “A return costs you €5”. An order that is kept leaves ${eur(leaves)}.`,
    table: { caption: "The same number of visitors on each side", columns: ["Returns", "Orders", "Came back", "Cost of one for the shop"], rows: [["Free", plain(n1), pct(r1), eur(c1)], ["Paid by the customer", plain(n2), pct(r2), eur(c2)]] },
    data: [],
    question: "How many orders are kept with free returns? What is left on each side, once the returns are paid? Which rule do you keep?",
    fields: [count("kept", "Orders kept with free returns", n1 - b1), money("free", "Left with free returns (€)", left1), money("paid", "Left when the customer pays (€)", left2), choice("Which rule leaves the most?", ["Free returns", "Returns paid by the customer"], free ? 0 : 1)],
    hints: [`Free: ${pct(r1)} of ${plain(n1)} orders came back. Take them away.`, "Left = orders kept × what one leaves − orders that came back × what one costs.", `Paid by the customer: ${plain(b2)} orders came back, and ${plain(n2 - b2)} were kept.`],
    steps: [
      `Free: ${plain(n1)} × ${pct(r1)} = ${plain(b1)} came back, so ${plain(n1 - b1)} were kept`, `Free: ${plain(n1 - b1)} × ${eur(leaves)} − ${plain(b1)} × ${eur(c1)} = ${eur(left1)}`,
      `Paid: ${plain(n2 - b2)} × ${eur(leaves)} − ${plain(b2)} × ${eur(c2)} = ${eur(left2)}`,
      free ? "Free returns cost more, and the orders that they bring pay for it." : "Free returns bring more orders, but too many of them come back.",
    ],
    takeaway: "Neither rule is right for every shop. Test it, count the orders that are kept, and wait until the parcels are back before you read the result.",
  };
}

// ---- Help -------------------------------------------------------------------

const HELP = cases({ per: [8, 10, 12, 15, 20], minutes: [5, 6, 8, 10, 12], hour: [21, 24, 27, 30] }, (c) => whole((c.hour * c.minutes * c.per) / 60));
export function helpCost(seed) {
  const r = rng("cust.help-cost", seed);
  const { per, minutes, hour } = r.pick(HELP), orders = r.step(1000, 4000, 500), messages = Math.round((orders * per) / 100), each = round2((hour * minutes) / 60);
  return {
    id: `cust.help-cost@1-${seed}`,
    raw: { orders, messages, minutes, hour },
    context: `The shop received ${plain(messages)} messages last month, for ${plain(orders)} orders. A person needs ${minutes} minutes for one message, from the reading to the answer. One hour of work costs ${eur(hour)}, with the charges.`,
    data: [{ label: "Orders", value: plain(orders) }, { label: "Messages", value: plain(messages) }, { label: "Time for one message", value: `${minutes} minutes` }, { label: "One hour of work", value: eur(hour) }],
    question: "How many messages arrive for 100 orders? What does one message cost? How much is it for each order of the shop?",
    fields: [count("per", "Messages for 100 orders", per), money("each", "Cost of one message (€)", each), money("order", "Help for each order (€)", (each * per) / 100)],
    hints: ["Messages ÷ orders × 100.", `${minutes} minutes are a part of an hour: ${minutes} ÷ 60.`, "All the messages together, divided by all the orders."],
    steps: [`${plain(messages)} ÷ ${plain(orders)} × 100 = ${per}`, `${eur(hour)} × ${minutes} ÷ 60 = ${eur(each)}`, `${plain(messages)} × ${eur(each)} ÷ ${plain(orders)} = ${eur((each * per) / 100)}`],
    takeaway: "Follow the number of messages for 100 orders. If the shop grows and this number goes up, something on the site or in the parcels has become worse.",
  };
}

const REASONS = cases(
  { parcel: [120, 150, 180, 210, 240, 300], m1: [4, 5], other: [40, 50, 60, 80], broken: [24, 36, 48, 60, 72], m3: [20, 25, 30] },
  (c) => clear((100 * c.parcel) / (c.parcel + c.other + c.broken)) && far(c.parcel * c.m1, c.broken * c.m3, 0.2),
);
export function helpReasons(seed) {
  const r = rng("cust.help-reasons", seed), late = r.chance(0.5);
  const { parcel, m1, other, broken, m3 } = r.pick(REASONS.filter((c) => (c.parcel * c.m1 > c.broken * c.m3) === late));
  const all = parcel + other + broken, h1 = round2((parcel * m1) / 60), h3 = round2((broken * m3) / 60);
  return {
    id: `cust.help-reasons@1-${seed}`,
    raw: { parcel, m1, other, broken, m3 },
    context: "One person has read all the messages of the month, and put each one in a group. They also noted the time of an answer.",
    table: { caption: "Why do people write?", columns: ["Reason", "Messages", "Minutes for one"], rows: [["Where is my parcel?", plain(parcel), String(m1)], ["Which bulb do I need?", plain(other), "6"], ["My lamp arrived broken", plain(broken), String(m3)]] },
    data: [],
    question: "Which share of the messages asks where the parcel is? How many hours go to these messages, and how many to the broken lamps? Where do you act first?",
    fields: [percent("share", "Messages about the parcel", (100 * parcel) / all), { key: "parcel", label: "The parcel (hours)", unit: "hours", expected: h1, decimals: 2 }, { key: "broken", label: "Broken lamps (hours)", unit: "hours", expected: h3, decimals: 2 }, choice("What takes the most time?", ["The parcel: send the tracking link before people ask", "The broken lamps: change the packing"], late ? 0 : 1)],
    hints: ["Add the three lines first, to know how many messages there are.", "Hours = messages × minutes ÷ 60.", "Compare the hours, and not the number of messages."],
    steps: [`${plain(parcel)} ÷ ${plain(all)} = ${pct(round2((100 * parcel) / all))}`, `The parcel: ${plain(parcel)} × ${m1} ÷ 60 = ${plain(h1)} hours`, `Broken lamps: ${plain(broken)} × ${m3} ÷ 60 = ${plain(h3)} hours`, late ? "Here the most frequent reason also takes the most time." : "Fewer messages, and more hours: each broken lamp asks for photos, a new parcel and an apology."],
    takeaway: "The best answer to a message is that nobody needs to write it. Each month, take the reason that costs the most, and remove its cause.",
  };
}

const BOTS = cases(
  { messages: [400, 500, 600, 800, 1000], person: [3, 3.5, 4], solved: [50, 60, 70], wrong: [2, 4, 5, 10, 20], worth: [20, 30, 40] },
  (c) => { const answered = (c.messages * c.solved) / 100, bad = (answered * c.wrong) / 100, before = c.messages * c.person, after = c.messages * 0.1 + (c.messages - answered) * c.person + bad * c.worth; return whole(bad) && far(before, after, 0.1); },
);
const botAfter = ({ messages, person, solved, wrong, worth }) => { const answered = (messages * solved) / 100; return { pay: round2(messages * 0.1 + (messages - answered) * person), lost: Math.round((answered * wrong) / 100) * worth }; };
export function helpBot(seed) {
  const r = rng("cust.help-bot", seed), saves = r.chance(0.5);
  const c = r.pick(BOTS.filter((b) => (b.messages * b.person > botAfter(b).pay + botAfter(b).lost) === saves)), { messages, person, solved, wrong, worth } = c;
  const { pay, lost } = botAfter(c), before = messages * person, answered = (messages * solved) / 100, bad = Math.round((answered * wrong) / 100);
  return {
    id: `cust.help-bot@1-${seed}`,
    raw: { messages, person, solved, wrong, worth },
    context: `An AI assistant reads the ${plain(messages)} messages of the month first. It answers ${solved}% of them alone, and gives the others to a person. The team then read its answers: ${wrong}% of them were wrong, and these customers left.`,
    data: [
      { label: "A message answered by a person", value: eur(person) }, { label: "Each message read by the assistant", value: eur(0.1) },
      { label: "Wrong answers, among those given alone", value: pct(wrong) }, { label: "What a customer who leaves would have brought", value: eur(worth) },
    ],
    question: "What did the help cost before, with people only? What is paid now, for the assistant and for the people? What do the wrong answers lose?",
    fields: [money("before", "Before, with people only (€)", before), money("pay", "Paid now (€)", pay), money("lost", "Lost with the wrong answers (€)", lost), choice("All counted, the assistant…", ["costs less than before", "costs more than before"], saves ? 0 : 1)],
    hints: [`Paid now: ${plain(messages)} × ${eur(0.1)}, plus the messages given to a person.`, `Answered alone: ${solved}% of ${plain(messages)} = ${plain(answered)}. The others go to a person.`, `Wrong answers: ${wrong}% of ${plain(answered)}.`],
    steps: [
      `Before: ${plain(messages)} × ${eur(person)} = ${eur(before)}`, `Paid now: ${plain(messages)} × ${eur(0.1)} + ${plain(messages - answered)} × ${eur(person)} = ${eur(pay)}`,
      `Wrong: ${plain(answered)} × ${wrong}% = ${plain(bad)}, and ${plain(bad)} × ${eur(worth)} = ${eur(lost)}`, `All counted: ${eur(pay)} + ${eur(lost)} = ${eur(pay + lost)}, and it was ${eur(before)}`,
    ],
    takeaway: "The invoice shows what you save. The wrong answers do not appear on any invoice: somebody must read a part of them each week, and count.",
  };
}

// ---- Tools that do not agree ------------------------------------------------

export function toolGap(seed) {
  const r = rng("ana.tool-gap", seed);
  const site = r.step(500, 1000, 100), phone = r.step(30, 90, 10), share = r.pick([70, 75, 80, 85, 90]), real = r.step(60, 200, 20), shown = Math.round((real * share) / 100), seen = Math.round((site * share) / 100);
  return {
    id: `ana.tool-gap@1-${seed}`,
    raw: { orders: site + phone, phone, seen, shown },
    context: "The till of the shop and the analytics tool never give the same number of orders. Some visitors refuse the cookies, and others block the tool. The orders taken by phone never go through the site.",
    data: [{ label: "Orders in the till", value: plain(site + phone) }, { label: "Among them, by phone", value: plain(phone) }, { label: "Orders seen by the tool", value: plain(seen) }, { label: "Orders of the spring campaign, in the tool", value: plain(shown) }],
    question: "How many orders were made on the site? Which share of them does the tool see? If it sees the same share for the campaign, how many orders did the campaign really have?",
    fields: [count("site", "Orders made on the site", site), percent("share", "Orders of the site seen by the tool", share), count("real", "Orders of the campaign, about", real)],
    hints: ["Take the phone orders away first: the tool had no chance to see them.", "Share = seen by the tool ÷ made on the site.", `The ${plain(shown)} orders are this share of the real number: divide, do not multiply.`],
    steps: [`On the site: ${plain(site + phone)} − ${plain(phone)} = ${plain(site)}`, `Seen: ${plain(seen)} ÷ ${plain(site)} = ${pct(share)}`, `The campaign: ${plain(shown)} ÷ ${pct(share)} = ${plain(real)}`],
    takeaway: "It is an estimate: people who came from this campaign may refuse the cookies more or less often than the others. For the money, use the till. For the comparison between pages, use the tool.",
  };
}

const CLAIMS = cases(
  { search: [240, 280, 320, 360], social: [180, 220, 260], email: [90, 120, 150], till: [400, 440, 480, 520, 560], spend: [6000, 7500, 9000, 12000] },
  (c) => { const sum = c.search + c.social + c.email; return sum - c.till >= 40 && sum < 1.6 * c.till && clear(c.spend / sum) && clear(c.spend / c.till); },
);
export function toolSum(seed) {
  const r = rng("ana.tool-sum", seed), { search, social, email, till, spend } = r.pick(CLAIMS), sum = search + social + email;
  return {
    id: `ana.tool-sum@1-${seed}`,
    raw: { search, social, email, till, spend },
    context: `Each tool sends its own report, and each one counts the orders that it touched. The till has ${plain(till)} orders for the month. All the adverts and e-mails together cost ${eur(spend)}.`,
    table: { caption: "“Our” orders, says each tool", columns: ["Tool", "Orders"], rows: [["Search adverts", plain(search)], ["Social adverts", plain(social)], ["E-mail", plain(email)]] },
    data: [],
    question: "How many orders do the tools claim together? How many more than the till? What does an order cost with the figures of the tools, and with those of the till?",
    fields: [count("sum", "Orders claimed by the three tools", sum), count("extra", "More than the till", sum - till), money("claimed", "Cost of an order, says the sum of the tools (€)", spend / sum), money("real", "Cost of an order, says the till (€)", spend / till)],
    hints: ["Add the three lines.", "The till knows how many orders exist. The rest was counted more than once.", `Divide ${eur(spend)} by each of the two numbers of orders.`],
    steps: [`Claimed: ${plain(search)} + ${plain(social)} + ${plain(email)} = ${plain(sum)}`, `Too many: ${plain(sum)} − ${plain(till)} = ${plain(sum - till)}`, `With the tools: ${eur(spend)} ÷ ${plain(sum)} = ${eur(spend / sum)}`, `With the till: ${eur(spend)} ÷ ${plain(till)} = ${eur(spend / till)}`],
    takeaway: "One person saw the advert, clicked in the search, then opened the e-mail: three tools, one order. And some of these orders would have come without any of them. Never add the reports of the tools.",
  };
}

const DROPS = cases(
  { till1: [500, 800, 1000, 1200], share1: [80, 84, 85, 88], change: [-25, -20, -15, -2, 1, 2, 3], share2: [56, 60, 62, 65, 80, 84, 85, 88] },
  (c) => {
    const till2 = (c.till1 * (100 + c.change)) / 100, seen1 = (c.till1 * c.share1) / 100, seen2 = (till2 * c.share2) / 100, tool = c.share2 < 70;
    return tool === c.change > -10 && (tool || Math.abs(c.share2 - c.share1) <= 1) && [till2, seen1, seen2].every(whole) && clear((seen2 / seen1 - 1) * 100);
  },
);
export function toolDrop(seed) {
  const r = rng("ana.tool-drop", seed), tool = r.chance(0.5), { till1, share1, change, share2 } = r.pick(DROPS.filter((c) => c.share2 < 70 === tool));
  const till2 = Math.round((till1 * (100 + change)) / 100), seen1 = Math.round((till1 * share1) / 100), seen2 = Math.round((till2 * share2) / 100), fall = round2((seen2 / seen1 - 1) * 100);
  const signed = (x) => (x < 0 ? "−" : "") + pct(Math.abs(x));
  return {
    id: `ana.tool-drop@1-${seed}`,
    raw: { till1, seen1, till2, seen2 },
    context: "Monday, 9:00. Somebody writes: “Our orders are falling!” They have read the analytics tool. You open the till too. The banner about cookies was changed on the first day of the month.",
    table: { caption: "Orders made on the site", columns: ["Month", "In the till", "Seen by the tool"], rows: [["Last month", plain(till1), plain(seen1)], ["This month", plain(till2), plain(seen2)]] },
    data: [],
    question: "By how much did the orders seen by the tool change? And those of the till? Which share does the tool see this month? For a fall, write a minus sign.",
    fields: [percent("seen", "Change in the tool", fall), percent("till", "Change in the till", change), percent("share", "Orders seen by the tool this month", share2), choice("What do you answer?", ["The tool sees fewer orders: look at the banner", "The shop sells less: look for the cause today"], tool ? 0 : 1)],
    hints: ["Change = (new − old) ÷ old, once for each column.", "Share seen = the tool ÷ the till, in the same month.", `Last month, the tool saw ${pct(share1)} of the orders. Compare.`],
    steps: [`The tool: (${plain(seen2)} − ${plain(seen1)}) ÷ ${plain(seen1)} = ${signed(fall)}`, `The till: (${plain(till2)} − ${plain(till1)}) ÷ ${plain(till1)} = ${signed(change)}`, `Seen: ${plain(seen2)} ÷ ${plain(till2)} = ${pct(share2)}, and it was ${pct(share1)}`, tool ? "The shop sells about the same. More visitors refuse, or the new banner stops the tool even after a yes." : "The tool sees the same share as before. The fall is real."],
    takeaway: "Before you explain a fall, check that the ruler has not changed. Two sources that move together tell the truth more often than one alone.",
  };
}
