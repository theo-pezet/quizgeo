// Two choices of each month: which price to ask, and what to publish without
// paying for adverts. Returns `raw`.
import { rng, round2, plain, eur, pct } from "./kit.mjs";
import { cases, whole, far } from "./after-sale.mjs";

const money = (key, label, expected) => ({ key, label, unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const percent = (key, label, expected) => ({ key, label, unit: "%", expected: round2(expected), decimals: 2 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const best = (list) => list.indexOf(Math.max(...list));
// The first one is ahead of the second by a clear part.
const clearly = (list, part) => { const [a, b] = [...list].sort((x, y) => y - x); return a - b >= part * Math.abs(a); };

// ---- A price ------------------------------------------------------------------

export function priceFloor(seed) {
  const r = rng("fin.price-floor", seed);
  const product = r.step(12, 30, 1), parcel = r.pick([5, 6, 7]), adverts = r.pick([4, 5, 6, 8, 10]), want = r.pick([8, 10, 12, 15]), cost = product + parcel + adverts;
  // A price of the market, close to the one wanted, that divides well by 1.2.
  const target = (cost + want) * 1.2;
  let asked = Math.round(target / 6) * 6 + r.pick([-12, -6, 6]);
  if (Math.abs(asked - target) < 2) asked += 6;
  const left = round2(asked / 1.2 - cost);
  return {
    id: `fin.price-floor@1-${seed}`,
    raw: { product, parcel, adverts, want, asked },
    context: `A new vase. The shop pays three things for each one sold. It wants ${eur(want)} to be left for the rent, the salaries and the profit. The price on the page includes 20% of VAT, which goes to the state.`,
    data: [{ label: "The vase", value: eur(product) }, { label: "The parcel", value: eur(parcel) }, { label: "The adverts of one order", value: eur(adverts) }, { label: "A similar vase, in another shop", value: `${eur(asked)}, VAT included` }],
    question: "Below which price on the page does the shop lose money on each vase? Which price leaves what it wants? And at the price of the other shop, what is left? Below zero, write a minus sign.",
    fields: [money("floor", "Lowest price on the page (€)", cost * 1.2), money("price", "Price on the page that leaves enough (€)", target), money("left", "Left at the price of the other shop (€)", left)],
    hints: ["Add the three costs. This is a price without VAT.", "From a price without VAT to the price on the page: × 1.2.", `The other way, for the last question: ${eur(asked)} ÷ 1.2, then take the costs away.`],
    steps: [
      `Costs: ${eur(product)} + ${eur(parcel)} + ${eur(adverts)} = ${eur(cost)}, and ${eur(cost)} × 1.2 = ${eur(cost * 1.2)}`, `With what the shop wants: (${eur(cost)} + ${eur(want)}) × 1.2 = ${eur(target)}`,
      `The price of the other shop: ${eur(asked)} ÷ 1.2 − ${eur(cost)} = ${eur(left)}`,
      left < want ? "At this price, less is left than the shop wants. Can a cost go down, or can the page show why this vase is worth more?" : "The market accepts a higher price than the one the costs ask for. The costs say the lowest price, and not the right one.",
    ],
    takeaway: "The costs tell you the price under which you must not go. They do not tell you how much people are ready to pay.",
  };
}

const THREE = [[39, 49, 59], [29, 35, 42], [45, 55, 65], [24, 29, 36]];
export function priceThree(seed) {
  const r = rng("fin.price-three", seed), goal = r.int(0, 2);
  let prices, cost, orders, left;
  do {
    prices = r.pick(THREE); cost = Math.round(prices[0] * r.pick([0.5, 0.55, 0.6, 0.65]));
    const first = r.step(80, 160, 5), second = Math.round(first * r.pick([0.6, 0.7, 0.8, 0.9])), third = Math.round(second * r.pick([0.5, 0.6, 0.7, 0.85, 0.9]));
    orders = [first, second, third]; left = orders.map((n, i) => n * (prices[i] - cost));
  } while (best(left) !== goal || !clearly(left, 0.08));
  const revenue = orders.map((n, i) => n * prices[i]), same = best(revenue) === goal;
  return {
    id: `fin.price-three@1-${seed}`,
    raw: { prices, cost, orders },
    context: `Three towns of about the same size, and the same page. Only the price of the lamp changes, for one month. Each lamp costs the shop ${eur(cost)} in all. The prices are written without VAT.`,
    table: { caption: "Orders of the month, for the same number of visitors", columns: ["Price", "Orders"], rows: prices.map((p, i) => [eur(p), plain(orders[i])]) },
    data: [],
    question: "What do the orders leave at each price, once the lamps are paid? Which price leaves the most?",
    fields: [...prices.map((p, i) => money(["low", "middle", "high"][i], `Left at ${eur(p)} (€)`, left[i])), choice("Which price do you choose?", prices.map((p) => eur(p)), goal)],
    hints: [`One lamp at ${eur(prices[0])} leaves ${eur(prices[0])} − ${eur(cost)}.`, "Multiply by the orders at this price.", "The most orders is not the question. Compare the three amounts."],
    steps: [
      ...prices.map((p, i) => `${eur(p)}: ${plain(orders[i])} × (${eur(p)} − ${eur(cost)}) = ${eur(left[i])}`),
      same ? `This price also brings the most revenue, ${eur(revenue[goal])}. It is not always so.` : `The most revenue is at ${eur(prices[best(revenue)])}, with ${eur(Math.max(...revenue))}. It is not the price that leaves the most.`,
    ],
    takeaway: "Towns are not exactly the same, and one month is short. Change the prices between the towns and measure again, before you change the price for everybody.",
  };
}

const PACKS = cases(
  { orders: [300, 400, 500, 600], lamp: [16, 18, 20, 24], bulb: [5, 6, 8, 9], off: [2, 3, 4], before: [10, 15, 20, 25], after: [30, 35, 40, 45, 50] },
  (c) => c.off < c.bulb - 1 && whole((c.orders * c.before) / 100) && whole((c.orders * c.after) / 100) && whole((c.orders * c.before * c.bulb) / 100 / (c.bulb - c.off)) && far(c.before * c.bulb, c.after * (c.bulb - c.off), 0.12),
);
export function pricePack(seed) {
  const r = rng("fin.price-pack", seed), good = r.chance(0.5);
  const { orders, lamp, bulb, off, before, after } = r.pick(PACKS.filter((c) => (c.after * (c.bulb - c.off) > c.before * c.bulb) === good));
  const n1 = Math.round((orders * before) / 100), n2 = Math.round((orders * after) / 100), was = orders * lamp + n1 * bulb, is = orders * lamp + n2 * (bulb - off), needed = Math.round((n1 * bulb) / (bulb - off));
  return {
    id: `fin.price-pack@1-${seed}`,
    raw: { orders, lamp, bulb, off, n1, n2 },
    context: `${plain(orders)} people buy the lamp each month, before and after. The shop now offers a pack: the lamp and its bulb together, for ${eur(off)} less than the two prices. More people take the bulb, but those who took it already pay less too.`,
    data: [{ label: "A lamp leaves", value: eur(lamp) }, { label: "A bulb at its normal price leaves", value: eur(bulb) }, { label: "Bulbs sold with the lamp, before", value: plain(n1) }, { label: "Packs sold, after", value: plain(n2) }],
    question: "What did the month leave before the pack? And with it? How many packs are needed to leave as much as before?",
    fields: [money("before", "Left before the pack (€)", was), money("after", "Left with the pack (€)", is), count("needed", "Packs needed to leave the same", needed), choice("The pack…", ["leaves more money", "leaves less money"], good ? 0 : 1)],
    hints: ["The lamps leave the same in both cases. Look at the bulbs.", `In a pack, the bulb leaves ${eur(bulb)} − ${eur(off)}.`, `Before, the bulbs left ${plain(n1)} × ${eur(bulb)}. How many packs leave this?`],
    steps: [
      `Before: ${plain(orders)} × ${eur(lamp)} + ${plain(n1)} × ${eur(bulb)} = ${eur(was)}`, `With the pack: ${plain(orders)} × ${eur(lamp)} + ${plain(n2)} × ${eur(bulb - off)} = ${eur(is)}`,
      `To leave the same: ${plain(n1)} × ${eur(bulb)} ÷ ${eur(bulb - off)} = ${plain(needed)} packs`, good ? "Enough new people take the bulb to pay for the discount given to the others." : "Many more bulbs are sold, but not enough to pay for the discount given to those who already took one.",
    ],
    takeaway: "Before you make a pack, count the people who already buy the two things. They get the discount first, and they bring nothing new.",
  };
}

// ---- Posts without adverts ------------------------------------------------------

const POSTS = cases(
  { seenA: [2000, 2500, 3000, 4000, 5000], rateA: [2, 3, 4], seenB: [400, 500, 600, 800], rateB: [5, 6, 8, 10] },
  (c) => (c.seenA * c.rateA) / 100 > 1.2 * ((c.seenB * c.rateB) / 100),
);
export function socialSeen(seed) {
  const r = rng("acq.social-seen", seed), { seenA, rateA, seenB, rateB } = r.pick(POSTS), first = r.chance(0.5);
  const followers = r.step(8000, 20000, 2000), A = { seen: seenA, did: (seenA * rateA) / 100 }, B = { seen: seenB, did: (seenB * rateB) / 100 }, [one, two] = first ? [A, B] : [B, A];
  const part = (100 * one.seen) / followers, rate = (p) => (100 * p.did) / p.seen;
  return {
    id: `acq.social-seen@1-${seed}`,
    raw: { followers, one: [one.seen, one.did], two: [two.seen, two.did] },
    context: `The shop has ${plain(followers)} followers. Last week it published two posts. The network showed them to very different numbers of people. It decides this alone, and it does not explain why.`,
    table: { caption: "Two posts", columns: ["Post", "Saw it", "Reacted, saved or answered"], rows: [["The lamp being made", plain(one.seen), plain(one.did)], ["Three ways to place a rug", plain(two.seen), plain(two.did)]] },
    data: [],
    question: "How many people saw the first post, as a share of the followers? Among the people who saw each post, which share did something? Which post interested its readers the most?",
    fields: [percent("part", "Saw the first post, compared with the followers", part), percent("one", "The lamp being made: did something", rate(one)), percent("two", "Three ways to place a rug: did something", rate(two)), choice("Which post interested its readers the most?", ["The lamp being made", "Three ways to place a rug"], first ? 1 : 0)],
    hints: [`Saw the first post ÷ ${plain(followers)} followers.`, "For each post: reacted, saved or answered ÷ saw it.", "The number of reactions depends on how many people the network chose. The share does not."],
    steps: [
      `First post: ${plain(one.seen)} ÷ ${plain(followers)} = ${pct(round2(part))}`, `The lamp being made: ${plain(one.did)} ÷ ${plain(one.seen)} = ${pct(rate(one))}`, `Three ways to place a rug: ${plain(two.did)} ÷ ${plain(two.seen)} = ${pct(rate(two))}`,
      "The post with the fewest reactions is the one that people liked best, among those who saw it. Publish this subject again, in another form.",
    ],
    takeaway: "Always say “… % of what?”. One tool divides by the followers, another by the people who saw the post, and the two rates cannot be compared.",
  };
}

const HOURS = cases(
  { posts: [8, 10, 12, 16], hours: [1.5, 2, 2.5, 3], hour: [28, 30, 35], orders: [15, 20, 24, 30, 40, 50], leaves: [18, 20, 22, 25] },
  (c) => { const cost = c.posts * c.hours * c.hour; return whole((cost / c.orders) * 100) && far(cost, c.orders * c.leaves, 0.12); },
);
export function socialCost(seed) {
  const r = rng("acq.social-cost", seed), good = r.chance(0.5);
  const { posts, hours, hour, orders, leaves } = r.pick(HOURS.filter((c) => (c.orders * c.leaves > c.posts * c.hours * c.hour) === good)), cost = posts * hours * hour, left = orders * leaves - cost;
  return {
    id: `acq.social-cost@1-${seed}`,
    raw: { posts, hours, hour, orders, leaves },
    context: `“Social networks are free.” A person of the team published ${posts} posts last month. Each one took ${plain(hours)} hours, from the idea to the answers. New customers were asked how they found the shop: ${orders} of them said “your posts”.`,
    data: [{ label: "One hour of the team", value: eur(hour) }, { label: "First orders that came from the posts", value: plain(orders) }, { label: "One order leaves", value: eur(leaves) }],
    question: "What did the posts cost? What does one of these orders cost? What is left at the end? Below zero, write a minus sign.",
    fields: [money("cost", "Cost of the posts (€)", cost), money("each", "Cost of one order (€)", cost / orders), money("left", "Left at the end (€)", left), choice("With these orders alone, do the posts pay for themselves?", ["Yes", "No"], good ? 0 : 1)],
    hints: ["No invoice arrives, but the hours are paid.", `Hours: ${posts} × ${plain(hours)}. Then the price of an hour.`, "Left = orders × what one leaves − the cost of the posts."],
    steps: [
      `The posts: ${posts} × ${plain(hours)} × ${eur(hour)} = ${eur(cost)}`, `One order: ${eur(cost)} ÷ ${orders} = ${eur(cost / orders)}`, `Left: ${orders} × ${eur(leaves)} − ${eur(cost)} = ${eur(left)}`,
      "Some people saw a post, said nothing, and will buy in three months. Others say “your posts” and came from a friend. It is an estimate.",
    ],
    takeaway: "Free means that there is no invoice. Count the hours, then compare with the other ways to win a customer.",
  };
}

export function socialKeep(seed) {
  const r = rng("acq.social-keep", seed), goal = r.int(0, 2), names = ["Short video", "Photo", "Guide in five pictures"];
  let rows, per;
  do {
    rows = [[r.pick([3, 4, 5]), r.pick([6, 8, 10])], [r.pick([8, 10, 12]), r.pick([0.5, 1])], [r.pick([3, 4, 6]), r.pick([2, 3, 4])]].map(([posts, hours]) => ({ posts, hours, rate: r.pick([6, 9, 12, 15, 18, 20, 24, 30]) }));
    per = rows.map((x) => x.rate);
  } while (best(per) !== goal || !clearly(per, 0.15) || new Set(per).size < 3 || rows.some((x) => !whole(x.hours * x.rate)) || best(rows.map((x) => x.hours * x.rate)) === goal && r.chance(0.7));
  const data = rows.map((x) => ({ posts: x.posts, hours: x.hours, visits: Math.round(x.posts * x.hours * x.rate) }));
  return {
    id: `acq.social-keep@1-${seed}`,
    raw: { rows: data.map((x) => [x.posts, x.hours, x.visits]) },
    context: "The team has twenty hours a month for its posts, and cannot do everything. Here are three months of work: how many posts of each kind, how long one takes, and how many visits of the site all of them brought.",
    table: { caption: "Three months of posts", columns: ["Kind", "Posts", "Hours for one", "Visits in all"], rows: data.map((x, i) => [names[i], plain(x.posts), plain(x.hours), plain(x.visits)]) },
    data: [],
    question: "How many visits does one hour of work bring, for each kind? Which kind gets more time next month?",
    fields: [...["video", "photo", "guide"].map((key, i) => count(key, `${names[i]}: visits for one hour`, per[i])), choice("Which kind gets more time?", names, goal)],
    hints: ["First the hours of each kind: posts × hours for one.", `${names[0]}: ${plain(data[0].posts)} × ${plain(data[0].hours)} = ${plain(data[0].posts * data[0].hours)} hours.`, "Then visits in all ÷ hours in all."],
    steps: [
      ...data.map((x, i) => `${names[i]}: ${plain(x.visits)} ÷ (${plain(x.posts)} × ${plain(x.hours)}) = ${plain(per[i])}`),
      `Visits for one post say something else: ${data.map((x, i) => `${names[i].toLowerCase()} ${plain(x.hours * per[i])}`).join(", ")}. The hours are what the team does not have.`,
    ],
    takeaway: "Give more time to what works, and keep a small part for something new. Look again in two months: the networks change what they show.",
  };
}
