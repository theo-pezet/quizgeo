// Three subjects of growth: adverts whose bids are set by a machine, a new
// product, and a free trial or a free version. Returns `raw`.
import { rng, round2, plain, eur, pct, times } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const ratio = (key, label, expected) => ({ key, label, unit: "×", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label, unit: "%", expected: round2(expected), decimals: 2 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });

// ---- Adverts: the machine sets the bids ----------------------------------

export function bidTarget(seed) {
  const r = rng("acq.bid-target", seed);
  const [margin, keep] = r.pick([[40, 15], [40, 20], [45, 20], [45, 25], [50, 10], [50, 25], [50, 30], [60, 20], [60, 35], [60, 40], [35, 10], [35, 15]]);
  const order = r.pick([60, 80, 100, 120, 160]), free = margin - keep;
  return {
    id: `acq.bid-target@1-${seed}`,
    raw: { margin, keep, order },
    context: `An order of the shop is ${eur(order)} on average. Once the product, the parcel and the payment are paid, ${margin}% of it is left. The shop wants to keep ${keep}% of the order for itself. The rest may go to the adverts.`,
    data: [{ label: "Average order", value: eur(order) }, { label: "Left before the adverts", value: pct(margin) }, { label: "The shop keeps", value: pct(keep) }],
    question: "Below which ROAS does the shop lose money on an order? How much may the adverts of one order cost, if the shop keeps its share? Which ROAS do you ask of the machine?",
    fields: [ratio("zero", "ROAS where nothing is left", 100 / margin), money("most", "Adverts for one order, at most (€)", (order * free) / 100), ratio("target", "ROAS to ask of the machine", 100 / free)],
    hints: ["ROAS = revenue ÷ adverts. Start with the adverts that one order can pay.", `Nothing left: the adverts take all the ${margin}%, so ${eur((order * margin) / 100)} for an order of ${eur(order)}.`, `With the share of the shop: ${margin}% − ${keep}% = ${free}% of the order may go to the adverts.`],
    steps: [
      `Nothing left: ${eur(order)} ÷ ${eur((order * margin) / 100)} = ${times(round2(100 / margin))}`,
      `For the adverts: ${margin}% − ${keep}% = ${free}%, so ${eur(order)} × ${free}% = ${eur((order * free) / 100)}`,
      `Target: ${eur(order)} ÷ ${eur((order * free) / 100)} = ${times(round2(100 / free))}`,
    ],
    takeaway: `Many tools write this target as a percentage: ${times(round2(100 / free))} is ${plain(round2(100 / free) * 100)}%. The size of the order is not in the target: only the two shares are.`,
  };
}

export function bidLower(seed) {
  const r = rng("acq.bid-lower", seed);
  const margin = r.pick([40, 50]), good = r.chance(0.5), next = good ? r.pick([3, 3.2, 3.5]) : r.pick([1.2, 1.4, 1.6]);
  const spend = r.step(2000, 4000, 500), more = r.step(1000, 2500, 500), revenue = spend * r.pick([5, 6]), revenue2 = round2(revenue + more * next);
  const strict = (revenue * margin) / 100 - spend, lower = (revenue2 * margin) / 100 - spend - more;
  return {
    id: `acq.bid-lower@1-${seed}`,
    raw: { margin, spend, revenue, spend2: spend + more, revenue2 },
    context: `Last month, the machine had a strict target, and it refused many searches. This month the shop asked for a lower ROAS, and the machine bought more clicks. Before the adverts, ${margin}% of the revenue is left.`,
    table: { caption: "Two months, two targets", columns: ["Target", "Adverts", "Revenue"], rows: [["Strict", eur(spend), eur(revenue)], ["Lower", eur(spend + more), eur(revenue2)]] },
    data: [],
    question: "What is left after the adverts, each month? What is the ROAS of the added money alone? Which target do you keep?",
    fields: [money("strict", "Left with the strict target (€)", strict), money("lower", "Left with the lower target (€)", lower), ratio("next", "ROAS of the added money", next), choice("Which target do you keep?", ["The strict one", "The lower one"], good ? 1 : 0)],
    hints: [`Left: ${margin}% of the revenue, less the adverts.`, `Added money: ${eur(spend + more)} − ${eur(spend)}. Added revenue: ${eur(revenue2)} − ${eur(revenue)}.`, "Keep the target that leaves the most euros, and not the one with the finest ROAS."],
    steps: [
      `Strict: ${eur(revenue)} × ${margin}% − ${eur(spend)} = ${eur(strict)}`, `Lower: ${eur(revenue2)} × ${margin}% − ${eur(spend + more)} = ${eur(lower)}`,
      `Added: ${eur(revenue2 - revenue)} ÷ ${eur(more)} = ${times(next)}. Nothing is left below ${times(100 / margin)}`,
      good ? "The ROAS of the month went down, and the shop earns more." : "The added clicks cost more than they leave, and the ROAS of the whole month hides it.",
    ],
    takeaway: "The highest ROAS is easy to get: buy very few clicks. Move the target by small steps, wait two or three weeks, and judge what the last step added.",
  };
}

export function bidBrand(seed) {
  const r = rng("acq.bid-brand", seed);
  const margin = r.pick([40, 50]), good = r.chance(0.4), roas = good ? r.pick([3, 3.2, 3.6]) : r.pick([1.2, 1.5, 1.8]);
  const spend = r.step(2000, 5000, 500), name = r.pick([300, 400, 500, 600]), revenue = round2(spend * roas), nameRevenue = Math.ceil((spend * 2.2 + name * 15) / 500) * 500;
  const left = (revenue * margin) / 100 - spend;
  return {
    id: `acq.bid-brand@1-${seed}`,
    raw: { margin, spend, revenue, name, nameRevenue },
    context: `A campaign where the machine chooses everything: the searches, the places and the bids. Its report shows one ROAS only. After a request, the shop receives the detail. Before the adverts, ${margin}% of the revenue is left.`,
    table: { caption: "Who saw the advert?", columns: ["People", "Adverts", "Revenue"], rows: [["Typed the name of the shop", eur(name), eur(nameRevenue)], ["All the others", eur(spend), eur(revenue)]] },
    data: [],
    question: "Which ROAS does the report show? What is the ROAS of the others alone? What do these others leave after their adverts? If it is below zero, write a minus sign.",
    fields: [ratio("all", "ROAS of the report", (revenue + nameRevenue) / (spend + name)), ratio("others", "ROAS of the others", revenue / spend), money("left", "Left by the others (€)", left), choice("Does the campaign find new customers at a profit?", ["Yes: the others also leave money", "No: the name of the shop hides a loss"], good ? 0 : 1)],
    hints: ["The report puts the two lines together: add the revenues, add the adverts, then divide.", `The others: ${eur(revenue)} ÷ ${eur(spend)}.`, `Left by the others: ${eur(revenue)} × ${margin}% − ${eur(spend)}.`],
    steps: [
      `Report: ${eur(revenue + nameRevenue)} ÷ ${eur(spend + name)} = ${times(round2((revenue + nameRevenue) / (spend + name)))}`, `The others: ${eur(revenue)} ÷ ${eur(spend)} = ${times(roas)}`,
      `Left: ${eur(revenue)} × ${margin}% − ${eur(spend)} = ${eur(left)}`,
      "Most people who type the name of the shop were coming anyway. Their orders are real, but the advert did not win them.",
    ],
    takeaway: "A machine looks for the easiest orders, because this is what you ask for. Take the name of the shop out of the campaign, or put it in another one, and then read the ROAS.",
  };
}

// ---- A new product --------------------------------------------------------

export function launchNet(seed) {
  const r = rng("exec.launch-net", seed);
  let c;
  do { c = { sold: r.step(100, 400, 20), share: r.pick([20, 25, 40, 50, 60]), leaves: r.pick([14, 16, 18, 20]), old: r.pick([24, 28, 32, 36]) }; }
  while (Math.abs(c.leaves - (c.share * c.old) / 100) < 1.5);
  const { sold, share, leaves, old } = c, taken = (sold * share) / 100, net = sold * leaves - taken * old;
  return {
    id: `exec.launch-net@1-${seed}`,
    raw: { sold, share, leaves, old },
    context: "The shop has a new lamp, smaller and cheaper. It sells well from the first month. But the sales of the large lamp have gone down. The shop asked the buyers of the small one what they would have done without it.",
    data: [
      { label: "Small lamps sold in the month", value: plain(sold) }, { label: "Buyers who would have taken the large lamp", value: pct(share) },
      { label: "Left by one small lamp", value: eur(leaves) }, { label: "Left by one large lamp", value: eur(old) },
    ],
    question: "How many sales of the large lamp were taken? What do the small lamps leave? What did the launch really change in the month? If it is below zero, write a minus sign.",
    fields: [count("taken", "Large lamps not sold", taken), money("gross", "Left by the small lamps (€)", sold * leaves), money("net", "What the launch changed (€)", net), choice("The launch…", ["adds money each month", "takes more than it brings"], net > 0 ? 0 : 1)],
    hints: [`Not sold: ${pct(share)} of ${plain(sold)} buyers.`, `The small lamps: ${plain(sold)} × ${eur(leaves)}. The large lamps not sold: ${plain(taken)} × ${eur(old)}.`, "What changed is the first amount less the second one."],
    steps: [`Large lamps not sold: ${plain(sold)} × ${pct(share)} = ${plain(taken)}`, `Small lamps: ${plain(sold)} × ${eur(leaves)} = ${eur(sold * leaves)}`, `Lost on the large ones: ${plain(taken)} × ${eur(old)} = ${eur(taken * old)}`, `Change: ${eur(sold * leaves)} − ${eur(taken * old)} = ${eur(net)}`],
    takeaway: `The report of the small lamp says ${eur(sold * leaves)}. The till of the shop says ${eur(net)}. A new product is judged on the whole shop, and not on its own line.`,
  };
}

const ORDERS = [];
for (const visitors of [400, 800, 1200, 2000]) for (const rate of [2, 2.5, 3, 4]) for (const later of [8000, 10000, 12000, 16000]) for (const made of [200, 300, 400, 500]) {
  const paid = (visitors * rate) / 100, expected = (later * rate) / 200;
  if (Number.isInteger(paid) && Number.isInteger(expected) && made - expected >= 40 && made < expected * 3.5) ORDERS.push({ visitors, paid, rate, later, made, expected });
}
export function launchFirst(seed) {
  const r = rng("exec.launch-first", seed);
  const { visitors, paid, rate, later, made, expected } = r.pick(ORDERS), cost = r.pick([12, 15, 18, 24]);
  return {
    id: `exec.launch-first@1-${seed}`,
    raw: { visitors, paid, later, made, cost },
    context: `Before it makes the lamp, the shop shows it on a page and takes paid orders in advance, sent only to its best customers. The workshop makes at least ${plain(made)} lamps at once.`,
    data: [
      { label: "Visitors of the page", value: plain(visitors) }, { label: "Orders paid in advance", value: plain(paid) },
      { label: "Visitors expected in the first three months", value: plain(later) }, { label: "Made at once", value: `${plain(made)} lamps, ${eur(cost)} each` },
    ],
    question: "Which share of the visitors paid? Ordinary visitors buy less often than the best customers: count half of this share. How many lamps does the shop sell in three months? How many are left, and how much money sleeps in them?",
    fields: [percent("rate", "Share of visitors who paid (%)", rate), count("sold", "Lamps sold in three months", expected), count("left", "Lamps left", made - expected), money("asleep", "Money in the lamps left (€)", (made - expected) * cost)],
    hints: ["Start with the share: orders ÷ visitors.", `Half of ${pct(rate)} is ${pct(rate / 2)}. Apply it to ${plain(later)} visitors.`, `Left: ${plain(made)} less the lamps sold. Then multiply by ${eur(cost)}.`],
    steps: [`Share: ${plain(paid)} ÷ ${plain(visitors)} = ${pct(rate)}`, `Sold: ${plain(later)} × ${pct(rate / 2, 3)} = ${plain(expected)}`, `Left: ${plain(made)} − ${plain(expected)} = ${plain(made - expected)}`, `Money: ${plain(made - expected)} × ${eur(cost)} = ${eur((made - expected) * cost)}`],
    takeaway: "A payment says more than “I would buy it”. And half is a guess, not a law: write it down, then compare it with the first month. Lamps left are not lost, but this money cannot pay for anything else.",
  };
}

export function launchPay(seed) {
  const r = rng("exec.launch-pay", seed);
  let c;
  do { c = { once: r.step(4000, 9000, 500), first: r.pick([1800, 2400, 3000]), later: r.pick([250, 300, 400, 600, 900]) }; }
  while (Math.abs(c.first + 11 * c.later - c.once) < 400);
  const { once, first, later } = c, year = first + 11 * later - once, months = 1 + Math.ceil((once - first) / later);
  return {
    id: `exec.launch-pay@1-${seed}`,
    raw: { once, first, later },
    context: "The amounts below are what the new lamp adds to the shop, once the sales taken from the other lamps are counted. In the first month, the shop writes to all its customers and many are curious. Then the sales settle.",
    data: [{ label: "Paid once (drawings, mould, photos, launch)", value: eur(once) }, { label: "Added in the first month", value: eur(first) }, { label: "Added in each later month", value: eur(later) }],
    question: "After how many months is everything paid back, with the first one? Where is the shop after 12 months? If it is below zero, write a minus sign.",
    fields: [count("months", "Months until all is paid back", months), money("year", "After 12 months (€)", year), choice("The shop wants its money back within a year. What do you say?", ["Launch it", "Not like this: lower the costs, or find more sales first"], year > 0 ? 0 : 1)],
    hints: ["Take the first month alone, then see what is still to pay.", `Still to pay after one month: ${eur(once)} − ${eur(first)}. Divide by ${eur(later)}, and take the next whole number if needed.`, `After 12 months: ${eur(first)} + 11 × ${eur(later)} − ${eur(once)}.`],
    steps: [`After the first month: ${eur(once)} − ${eur(first)} = ${eur(once - first)} still to pay`, `Later months: ${eur(once - first)} ÷ ${eur(later)} = ${plain((once - first) / later)}, so ${months - 1} more`, `Months: 1 + ${months - 1} = ${months}`, `After 12 months: ${eur(first)} + 11 × ${eur(later)} − ${eur(once)} = ${eur(year)}`],
    takeaway: `If the first month became the rule, the shop would have ${eur(first * 12 - once)} after a year. It almost never does: decide with the ordinary months.`,
  };
}

// ---- Free first -----------------------------------------------------------

const TRIALS = [];
for (const started of [500, 800, 1000, 2000]) for (const rate of [5, 8, 10, 12, 20]) for (const cost of [1.5, 2, 3, 4]) for (const worth of [60, 90, 120, 150]) if ((cost * 100) / rate < worth * 0.8 && (cost * 100) / rate > worth * 0.1) TRIALS.push({ started, rate, cost, worth });
export function trialCost(seed) {
  const r = rng("cust.trial-cost", seed);
  const { started, rate, cost, worth } = r.pick(TRIALS), customers = (started * rate) / 100;
  return {
    id: `cust.trial-cost@1-${seed}`,
    raw: { started, customers, cost, worth },
    context: "Harbor & Pine sells an application to draw a room and choose its lamps. The first 14 days are free. During this time, each person costs the shop some help and some computing.",
    data: [{ label: "People who started the free trial", value: plain(started) }, { label: "People who paid at the end", value: plain(customers) }, { label: "Cost of one trial", value: eur(cost) }, { label: "Left by a paying customer, in all", value: eur(worth) }],
    question: "Which share of the trials ends with a payment? How much do the trials cost for one paying customer? What do all the trials leave in the end? How much could one trial cost, at most?",
    fields: [percent("rate", "Trials that end with a payment (%)", rate), money("each", "Trials, for one paying customer (€)", (cost * 100) / rate), money("left", "Left in the end (€)", customers * worth - started * cost), money("most", "One trial, at most (€)", (worth * rate) / 100)],
    hints: ["Those who do not pay also cost money. Their trials are paid by the customers.", `All the trials: ${plain(started)} × ${eur(cost)}. Share it among ${plain(customers)} customers.`, `At most: all that the customers leave, ${plain(customers)} × ${eur(worth)}, shared among ${plain(started)} trials.`],
    steps: [`Share: ${plain(customers)} ÷ ${plain(started)} = ${pct(rate)}`, `For one customer: ${eur(started * cost)} ÷ ${plain(customers)} = ${eur(round2((cost * 100) / rate))}`, `Left: ${plain(customers)} × ${eur(worth)} − ${eur(started * cost)} = ${eur(customers * worth - started * cost)}`, `At most: ${eur(customers * worth)} ÷ ${plain(started)} = ${eur((worth * rate) / 100)}`],
    takeaway: "A free trial is an advert, paid in help and in computing. Add the price of bringing people to the page: it is shared among the same customers.",
  };
}

const CARDS = [];
for (const visitors of [5000, 10000]) for (const s1 of [8, 10, 12]) for (const p1 of [5, 8, 10]) for (const k1 of [80, 90]) for (const s2 of [3, 4, 5]) for (const p2 of [40, 50, 60]) for (const k2 of [40, 50, 60]) {
  const paid1 = (visitors * s1 * p1) / 1e4, kept1 = (paid1 * k1) / 100, paid2 = (visitors * s2 * p2) / 1e4, kept2 = (paid2 * k2) / 100;
  if ([paid1, kept1, paid2, kept2].every(Number.isInteger) && paid2 > paid1 * 1.1 && Math.abs(kept1 - kept2) > 0.12 * Math.max(kept1, kept2)) CARDS.push({ visitors, s1, p1, k1, s2, p2, k2, kind: kept1 > kept2 ? 0 : 1 });
}
export function trialCard(seed) {
  const r = rng("cust.trial-card", seed);
  const kind = r.pick([0, 1]), { visitors, s1, p1, k1, s2, p2, k2 } = r.pick(CARDS.filter((c) => c.kind === kind));
  const start1 = (visitors * s1) / 100, start2 = (visitors * s2) / 100, paid1 = (start1 * p1) / 100, paid2 = (start2 * p2) / 100, kept1 = (paid1 * k1) / 100, kept2 = (paid2 * k2) / 100;
  return {
    id: `cust.trial-card@1-${seed}`,
    raw: { visitors, s1, p1, k1, s2, p2, k2 },
    context: `Two ways to start the trial were shown to visitors chosen at random, ${plain(visitors)} for each. The first asks for an e-mail address. The second also asks for a bank card, and the payment starts by itself on day 15.`,
    table: { caption: "The two ways", columns: ["", "E-mail only", "With the card"], rows: [["Start the trial", pct(s1), pct(s2)], ["Of these, pay once", pct(p1), pct(p2)], ["Of these, still there after 3 months", pct(k1), pct(k2)]] },
    data: [],
    question: "How many people pay once with the card? After three months, how many customers does each way have? Which one do you keep?",
    fields: [count("once", "Pay once, with the card", paid2), count("mail", "After 3 months, e-mail only", kept1), count("card", "After 3 months, with the card", kept2), choice("Which way do you keep?", ["E-mail only", "With the card"], kind)],
    hints: ["Follow the visitors line after line: each share is a share of the line above.", `With the card: ${plain(visitors)} × ${pct(s2)} = ${plain(start2)} trials, then ${pct(p2)} of them.`, `E-mail only: ${plain(visitors)} × ${pct(s1)} = ${plain(start1)}, then ${pct(p1)}, then ${pct(k1)}.`],
    steps: [`Card: ${plain(start2)} trials, ${plain(paid2)} pay once, ${plain(kept2)} are still there`, `E-mail: ${plain(start1)} trials, ${plain(paid1)} pay once, ${plain(kept1)} are still there`, kind ? "The card wins, even after the people who left." : "After one payment, the card wins. After three months, it loses: many of these people had forgotten the date."],
    takeaway: "A person who pays because they forgot is not a customer: they ask for their money back, and they tell it. Write to everybody two days before the first payment. Those who stay have then chosen it.",
  };
}

const FREE = [];
for (const people of [5000, 8000, 10000, 20000]) for (const cost of [0.1, 0.12, 0.15, 0.2]) for (const share of [1, 1.5, 2, 3, 4]) for (const price of [5, 6, 8, 10]) {
  const zero = (100 * cost) / price;
  if (Math.abs(share - zero) > 0.3 && Number.isInteger((people * share) / 100) && !(cost === 0.15 && price === 8)) FREE.push({ people, cost, share, price });
}
export function freeVersion(seed) {
  const r = rng("cust.free-version", seed);
  const { people, cost, share, price } = r.pick(FREE), payers = (people * share) / 100, left = payers * price - people * cost;
  return {
    id: `cust.free-version@1-${seed}`,
    raw: { people, cost, share, price },
    context: "Another idea: a version that stays free, for as long as people like, and a complete one for a price each month. Every person who uses the application costs some computing, also those who pay.",
    data: [{ label: "People who use it", value: plain(people) }, { label: "Cost of each person", value: `${eur(cost)} a month` }, { label: "People who pay", value: pct(share) }, { label: "Price of the complete version", value: `${eur(price)} a month` }],
    question: "How much comes in each month? What do all the people cost? What is left? If it is below zero, write a minus sign. Which share of the people must pay, so that nothing is lost?",
    fields: [money("income", "Comes in each month (€)", payers * price), money("cost", "Cost of all the people (€)", people * cost), money("left", "Left each month (€)", left), percent("zero", "Share that must pay (%)", (100 * cost) / price)],
    hints: [`People who pay: ${plain(people)} × ${pct(share)} = ${plain(payers)}.`, `The cost is for everybody: ${plain(people)} × ${eur(cost)}.`, `One person who pays ${eur(price)} covers ${eur(price)} ÷ ${eur(cost)} people. Which share is it?`],
    steps: [`Comes in: ${plain(payers)} × ${eur(price)} = ${eur(payers * price)}`, `Costs: ${plain(people)} × ${eur(cost)} = ${eur(people * cost)}`, `Left: ${eur(payers * price)} − ${eur(people * cost)} = ${eur(left)}`, `Must pay: ${eur(cost)} ÷ ${eur(price)} = ${pct(round2((100 * cost) / price))}`],
    takeaway: left < 0 ? "Twice as many people would lose twice as much: growth does not repair a price. Look at what each free person costs, or at what the free version gives away." : "This works while the cost of a free person stays small. With an assistant that costs money at each question, do this calculation again before you make it free.",
  };
}
