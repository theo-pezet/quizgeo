// Executive decisions: the size of a market, what “1% of it” asks for, and the
// guess to check first. Each case returns `raw`, so that tests can compute it again.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

// From a whole country to the part that a shop can serve.
export function marketSize(seed) {
  const r = rng("exec.market-size", seed);
  const homes = r.step(4, 40, 1) * 1_000_000, buy = r.int(8, 20), spend = r.step(30, 60, 5), online = r.step(20, 45, 5), wood = r.step(5, 20, 5);
  const market = (homes * buy * spend) / 100, reach = (market * online * wood) / 10_000, revenue = Math.round((reach * r.int(3, 30)) / 1000 / 5000) * 5000 || 5000;
  return {
    id: `exec.market-size@1-${seed}`,
    raw: { homes, buy, spend, online, wood, revenue },
    context: "Harbor & Pine writes a plan for investors. The first line says: “The market for lamps is enormous.” You look for the part that this shop could serve: lamps in wood, sold online.",
    data: [
      { label: "Homes in the country", value: plain(homes) },
      { label: "Homes that buy a lamp in a year", value: pct(buy) },
      { label: "Spent on lamps by one of these homes", value: eur(spend) },
      { label: "Part of this money spent online", value: pct(online) },
      { label: "Part of the online money spent on wooden lamps", value: pct(wood) },
      { label: "Lamps sold by the shop last year", value: eur(revenue) },
    ],
    question: "How much does the country spend on lamps in a year? How much of it is for wooden lamps, online? Which part of that does the shop already have?",
    fields: [money("market", "All lamps, in a year", market), money("reach", "Wooden lamps, online", reach), percent("share", "Part that the shop already has", (revenue / reach) * 100)],
    hints: [
      "Go down step by step: homes, homes that buy, the money they spend. Then keep only the part that this shop could sell.",
      `${plain(homes)} × ${pct(buy)} = ${plain((homes * buy) / 100)} homes, and each spends ${eur(spend)}.`,
      `Take ${pct(online)} of the market, then ${pct(wood)} of the result. The last answer is ${eur(revenue)} ÷ this part.`,
    ],
    steps: [
      `Homes that buy: ${plain(homes)} × ${pct(buy)} = ${plain((homes * buy) / 100)}`,
      `All lamps: ${plain((homes * buy) / 100)} × ${eur(spend)} = ${eur(market)}`,
      `Online: ${eur(market)} × ${pct(online)} = ${eur((market * online) / 100)}. In wood: × ${pct(wood)} = ${eur(reach)}`,
      `The shop: ${eur(revenue)} ÷ ${eur(reach)} = ${pct((revenue / reach) * 100)}`,
    ],
    takeaway: `“A market of ${eur(market)}” is true, and useless: the shop can only win a part of ${eur(reach)}. Show each step, so that people can argue about one number and not about the total.`,
  };
}

// “We only need 1% of the market.”
export function marketOnePercent(seed) {
  const r = rng("exec.market-one", seed);
  const basket = r.pick([40, 50, 60, 80]), conversion = r.pick([1, 1.25, 1.6, 2, 2.5]), now = r.step(3, 15, 1) * 1000;
  // Whole numbers of orders and visits, and a target far above today.
  const orders = Math.round((now * 12 * conversion * r.int(3, 12)) / 100 / 200) * 200, visits = Math.round((orders * 100) / conversion), reach = orders * basket * 100;
  return {
    id: `exec.market-one@1-${seed}`,
    raw: { reach, basket, conversion, now },
    context: `The plan goes on: “Wooden lamps online are worth ${eur(reach)} a year. We only need 1% of it.” It sounds small. You start from the other end: what must happen on the site?`,
    data: [
      { label: "Market that the shop can serve, a year", value: eur(reach) },
      { label: "Average order", value: eur(basket) },
      { label: "Visits that become an order", value: pct(conversion) },
      { label: "Visits today, each month", value: plain(now) },
    ],
    question: "How many orders in a year make 1% of this market? How many visits does it take? By how much must the visits of today be multiplied?",
    fields: [count("orders", "Orders in a year", orders), count("visits", "Visits in a year", visits), { key: "times", label: "Visits needed ÷ visits of today (×)", unit: "×", expected: round2(visits / (now * 12)), decimals: 2 }],
    hints: [
      "1% of the market is an amount in euros. Divide it by the average order.",
      `${eur(reach / 100)} ÷ ${eur(basket)} = ${plain(orders)} orders. Then divide by the part of the visits that buy.`,
      `Today, the shop has ${plain(now)} visits a month: ${plain(now * 12)} a year. Compare the same period.`,
    ],
    steps: [
      `1% of the market: ${eur(reach / 100)}`,
      `Orders: ${eur(reach / 100)} ÷ ${eur(basket)} = ${plain(orders)}`,
      `Visits: ${plain(orders)} ÷ ${pct(conversion)} = ${plain(visits)}`,
      `Today: ${plain(now)} × 12 = ${plain(now * 12)}. ${plain(visits)} ÷ ${plain(now * 12)} = ${plain(visits / (now * 12))}×`,
    ],
    takeaway: `“Only 1%” means ${plain(visits / (now * 12), 1)} times the visits of today, with the same quality. Where would they come from, and at which price? A plan starts from what the shop can do, and uses the market only to check that there is room.`,
  };
}

// Three guesses, and the one to check first.
export function marketRange(seed) {
  const r = rng("exec.market-range", seed);
  const names = ["Shops that would say yes", "Orders of one shop in a year", "Amount of one order"];
  const middle = [r.step(100, 400, 20), r.pick([4, 6, 8]), r.step(200, 600, 50)];
  // One guess is much less sure than the two others.
  const weak = r.int(0, 2), other = (weak + 1 + r.int(0, 1)) % 3;
  const around = [[0.9, 1.1], [0.9, 1.1], [0.9, 1.1]];
  around[weak] = r.pick([[0.5, 2], [0.5, 1.75], [0.5, 1.5]]);
  if (around[other][0] === 0.9) around[other] = [0.75, 1.25];
  const low = middle.map((m, i) => round2(m * around[i][0])), high = middle.map((m, i) => round2(m * around[i][1]));
  const product = (list) => list.reduce((a, b) => a * b, 1), euro = [2], shown = (v, i) => (euro.includes(i) ? eur(v) : plain(v));
  return {
    id: `exec.market-range@1-${seed}`,
    raw: { low, middle, high },
    context: "The shop thinks of selling its lamps to other shops. Nobody knows the figures yet. For each guess, the team writes the best idea, then the lowest and the highest that they find possible.",
    table: { caption: "Three guesses for one year", columns: ["Guess", "Lowest", "Best idea", "Highest"], rows: names.map((n, i) => [n, shown(low[i], i), shown(middle[i], i), shown(high[i], i)]) },
    data: [],
    question: "How much would this bring in a year, with the three best ideas? And with the three lowest ones? You have one week to check one guess: which one first?",
    fields: [
      money("middle", "Revenue in a year, best ideas", product(middle)),
      money("low", "Revenue in a year, lowest ideas", product(low)),
      { key: "choice", type: "choice", label: "The guess to check first", options: names, expected: weak },
    ],
    hints: [
      "The three guesses are multiplied: shops × orders × amount.",
      `Best ideas: ${middle.map(shown).join(" × ")}.`,
      "For the last question, divide the highest by the lowest on each line. The largest result is the guess that moves the total the most.",
    ],
    steps: [
      `Best ideas: ${middle.map(shown).join(" × ")} = ${eur(product(middle))}`,
      `Lowest: ${low.map(shown).join(" × ")} = ${eur(product(low))}`,
      ...names.map((n, i) => `${n}: highest ÷ lowest = ${plain(high[i] / low[i])}`),
    ],
    takeaway: `“${names[weak]}” can move the total by ${plain(high[weak] / low[weak], 1)} times. ${["Call twenty shops before you order anything.", "Ask a few shops how often they order lamps.", "Ask a few shops what they usually order."][weak]} The two others can wait.`,
  };
}
