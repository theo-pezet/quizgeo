// E-mail and search adverts, in euros. Amounts exclude VAT unless stated.
// Each case returns `raw`, so that tests can compute every answer again.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });

// ---------- E-mail ----------

export function emailRates(seed) {
  const r = rng("cust.email-rates", seed);
  const sent = r.step(4000, 20000, 500), bounced = Math.round((sent * r.int(5, 40)) / 1000), arrived = sent - bounced;
  const clicked = Math.round((arrived * r.int(12, 45)) / 1000), left = Math.round((arrived * r.int(1, 8)) / 1000);
  return {
    id: `cust.email-rates@1-${seed}`,
    raw: { sent, bounced, clicked, left },
    context: "The shop sent its newsletter on Tuesday. On Thursday, the tool shows these figures.",
    data: [
      { label: "E-mails sent", value: plain(sent) },
      { label: "Not delivered (wrong address, full mailbox)", value: plain(bounced) },
      { label: "People who clicked", value: plain(clicked) },
      { label: "People who left the list", value: plain(left) },
    ],
    question: "How many e-mails arrived? Of those that arrived, what share clicked, and what share left the list?",
    fields: [count("arrived", "E-mails that arrived", arrived), percent("click", "Click rate", (100 * clicked) / arrived), percent("left", "Share who left the list", (100 * left) / arrived)],
    hints: ["An e-mail that never arrived cannot be clicked. Take these away first.", "Rate = people ÷ e-mails that arrived × 100.", `${plain(sent)} − ${plain(bounced)} = ${plain(arrived)}. Then ${plain(clicked)} ÷ ${plain(arrived)}, and ${plain(left)} ÷ ${plain(arrived)}.`],
    steps: [
      `Arrived: ${plain(sent)} − ${plain(bounced)} = ${plain(arrived)}`,
      `Click rate: ${plain(clicked)} ÷ ${plain(arrived)} = ${pct((100 * clicked) / arrived)}`,
      `Left the list: ${plain(left)} ÷ ${plain(arrived)} = ${pct((100 * left) / arrived)}`,
      "Some tools divide by the e-mails sent. The difference is small here: say which one you use, and keep it.",
    ],
    takeaway: "Compare a newsletter with your own last ones, counted in the same way. An average found on a blog mixes other shops and other lists.",
  };
}

export function emailCompare(seed) {
  const r = rng("cust.email-compare", seed);
  const brings = r.pick([18, 20, 24, 25, 30]), large = r.step(12000, 24000, 1000), small = r.step(2000, 5000, 500);
  // The larger list always has more orders in all. Per e-mail, it wins one time out of three.
  const rate = r.int(30, 60) / 10000, wins = seed % 3 === 0;
  const a = Math.round(large * rate), b = Math.max(3, Math.round(small * rate * (wins ? r.int(50, 75) / 100 : r.int(140, 220) / 100)));
  const per = (orders, arrived) => (orders * brings * 1000) / arrived;
  return {
    id: `cust.email-compare@1-${seed}`,
    raw: { brings, large, small, a, b },
    context: `Two e-mails left last week. “New lamps” went to the whole list. “Light for your desk” went only to the customers who had bought a desk. An order brings ${eur(brings)} after its costs.`,
    table: { caption: "Results after five days", columns: ["E-mail", "Arrived", "Orders"], rows: [["New lamps", plain(large), plain(a)], ["Light for your desk", plain(small), plain(b)]] },
    data: [],
    question: "How much did each e-mail bring for 1,000 e-mails that arrived? Which one works better for the people who receive it?",
    fields: [
      money("lamps", "“New lamps”, for 1,000 e-mails", per(a, large)),
      money("desk", "“Light for your desk”, for 1,000 e-mails", per(b, small)),
      choice("Which one works better for the people who receive it?", ["New lamps", "Light for your desk", "Both the same"], per(a, large) > per(b, small) ? 0 : 1),
    ],
    hints: ["The two lists do not have the same size, so the totals cannot be compared.", `First the money: orders × ${eur(brings)}. Then divide by the e-mails that arrived, and multiply by 1,000.`, `New lamps: ${plain(a)} × ${eur(brings)} = ${eur(a * brings)}, for ${plain(large)} e-mails. Light for your desk: ${plain(b)} × ${eur(brings)} = ${eur(b * brings)}, for ${plain(small)}.`],
    steps: [
      `New lamps: ${plain(a)} × ${eur(brings)} = ${eur(a * brings)}. ${eur(a * brings)} ÷ ${plain(large)} × 1,000 = ${eur(per(a, large))}`,
      `Light for your desk: ${plain(b)} × ${eur(brings)} = ${eur(b * brings)}. ${eur(b * brings)} ÷ ${plain(small)} × 1,000 = ${eur(per(b, small))}`,
      `In all, “New lamps” brought more, because it reached many more people. For 1,000 e-mails, ${per(a, large) > per(b, small) ? "it also comes first: the subject interests the whole list" : "“Light for your desk” comes first: it was sent to people it concerns"}.`,
    ],
    takeaway: "A total rewards the longest list. An amount for 1,000 e-mails tells you which message to write again, and to whom.",
  };
}

export function emailMore(seed) {
  const r = rng("cust.email-more", seed);
  const list = r.step(10000, 25000, 1000), brings = r.pick([20, 24, 25, 30]), orders = r.int(12, 60), value = r.pick([6, 8, 10, 12]), tool = r.pick([20, 30, 40, 50]);
  const gain = orders * brings - tool;
  const left = Math.max(5, Math.round(((gain / value) * (seed % 2 ? r.int(30, 75) : r.int(130, 210))) / 100));
  return {
    id: `cust.email-more@1-${seed}`,
    raw: { list, brings, orders, value, tool, left },
    context: `The shop writes once a week to ${plain(list)} people. It tried a second e-mail each week, for one month. The figures below are what this second e-mail added in the month.`,
    data: [
      { label: "Orders added", value: plain(orders) },
      { label: "One order brings", value: eur(brings) },
      { label: "Price of the extra e-mails", value: eur(tool) },
      { label: "More people who left the list", value: plain(left) },
      { label: "What one person on the list brings in a year", value: eur(value) },
    ],
    question: "What did the second e-mail earn this month? What will the people who left no longer bring in a year? What is the result, once both are counted?",
    fields: [money("gain", "Earned this month", gain), money("lost", "Lost over a year", left * value), money("result", "Result, both counted", gain - left * value)],
    hints: ["The orders come now, and the loss comes later, so nobody sees it in the report of the month.", `This month: ${plain(orders)} × ${eur(brings)}, minus the price of the e-mails.`, `${eur(orders * brings)} − ${eur(tool)} = ${eur(gain)}. ${plain(left)} × ${eur(value)} = ${eur(left * value)}. The result can be negative.`],
    steps: [
      `This month: ${plain(orders)} × ${eur(brings)} − ${eur(tool)} = ${eur(gain)}`,
      `People who left: ${plain(left)} × ${eur(value)} = ${eur(left * value)} over a year`,
      `Result: ${eur(gain)} − ${eur(left * value)} = ${eur(gain - left * value)}`,
      "The value of a person on the list is an estimate. Try half of it and twice of it: if the answer stays the same, you can decide.",
    ],
    takeaway: "Each extra e-mail earns a little today and costs some readers for good. Count the readers who leave, and not only the orders.",
  };
}

// ---------- Search adverts ----------

export function clickValue(seed) {
  const r = rng("acq.click-value", seed);
  const per = r.pick([20, 25, 40, 50]), value = r.pick([0.6, 0.8, 1, 1.2, 1.5]), brings = round2(value * per), keep = r.pick([20, 40, 50]);
  const max = value * (1 - keep / 100);
  return {
    id: `acq.click-value@1-${seed}`,
    raw: { brings, per, keep },
    context: `On the search “oak desk lamp”, one click out of ${per} becomes an order. An order brings ${eur(brings)} after its costs, before the adverts. The shop wants to keep ${keep}% of this amount.`,
    data: [
      { label: "Clicks for one order", value: plain(per) },
      { label: "One order brings", value: eur(brings) },
      { label: "Share the shop wants to keep", value: pct(keep) },
    ],
    question: "What is the conversion rate? How much is one click worth, if the shop keeps nothing? What is the highest price of a click that leaves the shop its share?",
    fields: [percent("rate", "Conversion rate", 100 / per), money("value", "One click is worth", value), money("max", "Highest price of a click", max)],
    hints: [`${per} clicks are needed for one order. So the ${eur(brings)} of the order pay for ${per} clicks.`, "One click is worth: what an order brings × the conversion rate.", `${eur(brings)} ÷ ${per} = ${eur(value)}. The shop keeps ${keep}%, so ${100 - keep}% can go to the adverts.`],
    steps: [
      `Conversion rate: 1 ÷ ${per} = ${pct(100 / per)}`,
      `One click is worth ${eur(brings)} ÷ ${per} = ${eur(value)}. At this price, the shop earns nothing on the order`,
      `Highest price: ${eur(value)} × ${100 - keep}% = ${eur(max)}`,
    ],
    takeaway: "This is the price you can pay on average. If the page sells twice as well, a click is worth twice as much: improving the page also gives you more adverts.",
  };
}

const WORDS = { buy: ["oak desk lamp", "buy reading lamp", "wooden lamp shop"], maybe: ["bedroom light", "reading light", "design lamp"], look: ["lamp ideas", "led lamp repair", "how to choose a lamp"] };
export function searchWords(seed) {
  const r = rng("acq.search-words", seed);
  const brings = r.pick([20, 25, 30, 40]);
  // One earns a lot, one a little; the last one has the cheapest click, and loses.
  const line = (words, cpc, per, orders) => ({ word: r.pick(words), cpc, orders, clicks: per * orders, cost: round2(cpc * per * orders) });
  const good = line(WORDS.buy, r.pick([0.8, 0.9, 1, 1.1]), r.pick([10, 12, 15]), r.int(12, 30));
  const cheap = line(WORDS.look, r.pick([0.3, 0.35, 0.4]), r.pick([150, 180, 200]), r.int(2, 5));
  const middle = line(WORDS.maybe, r.pick([0.6, 0.65, 0.7]), r.pick([20, 22, 24]), r.int(5, 12));
  const rows = r.pick([[good, cheap, middle], [cheap, middle, good], [middle, good, cheap]]);
  const results = rows.map((x) => round2(x.orders * brings - x.cost)), worst = results.indexOf(Math.min(...results));
  return {
    id: `acq.search-words@1-${seed}`,
    raw: { brings, rows: rows.map(({ word, clicks, cost, orders }) => ({ word, clicks, cost, orders })) },
    context: `The advert of the shop was shown for three searches this month. An order brings ${eur(brings)} after its costs, before the adverts.`,
    table: { caption: "One month of adverts", columns: ["Search", "Clicks", "One click", "Cost", "Orders"], rows: rows.map((x) => [x.word, plain(x.clicks), eur(x.cpc), eur(x.cost), plain(x.orders)]) },
    data: [],
    question: "What does each search bring, once its clicks are paid? Which one do you stop first?",
    fields: [...rows.map((x, i) => money("r" + (i + 1), `“${x.word}”`, results[i])), choice("Which one do you stop first?", rows.map((x) => x.word), worst)],
    hints: [`For each search: orders × ${eur(brings)}, minus the cost. A result can be negative.`, "The price of one click does not say if a search is good. A cheap click that never buys is expensive.", rows.map((x) => `${plain(x.orders)} × ${eur(brings)} − ${eur(x.cost)}`).join("   ")],
    steps: [
      ...rows.map((x, i) => `“${x.word}”: ${plain(x.orders)} × ${eur(brings)} − ${eur(x.cost)} = ${eur(results[i])}`),
      `“${rows[worst].word}” has the cheapest click (${eur(rows[worst].cpc)}), and it loses the most: ${plain(rows[worst].clicks / rows[worst].orders)} clicks for one order.`,
      "Before you stop a search, look at a longer period: with few orders, two more would change the picture.",
    ],
    takeaway: "Sort your searches by what they bring, and not by the price of the click. The words that people type say what they want: an idea, a repair, or a lamp to buy.",
  };
}

export function higherBid(seed) {
  const r = rng("acq.higher-bid", seed);
  const per = r.pick([20, 25, 40, 50]), brings = per * r.pick([1.2, 1.5, 2]), value = brings / per, low = round2(value * r.pick([0.4, 0.5])), high = round2(low + value * r.pick([0.2, 0.25, 0.3]));
  const orders = r.int(12, 30), more = Math.max(1, Math.round(orders * (seed % 2 ? r.int(12, 28) : r.int(110, 170)) / 100));
  const before = { clicks: orders * per, orders }, after = { clicks: (orders + more) * per, orders: orders + more };
  const cost = round2(after.clicks * high - before.clicks * low), result = round2(more * brings - cost);
  return {
    id: `acq.higher-bid@1-${seed}`,
    raw: { per, brings, low, high, before: before.clicks, after: after.clicks },
    context: `The shop paid ${eur(low)} for a click. It raised its bid, and now pays ${eur(high)} for every click, including those it already had. In both months, one click out of ${per} became an order. An order brings ${eur(brings)} before the adverts.`,
    table: { caption: "Before and after", columns: ["Month", "Clicks", "One click", "Orders"], rows: [["Before", plain(before.clicks), eur(low), plain(before.orders)], ["After", plain(after.clicks), eur(high), plain(after.orders)]] },
    data: [],
    question: "How much more did the shop spend? What did the extra orders bring? What did the higher bid change?",
    fields: [money("cost", "More spent on adverts", cost), money("extra", "Brought by the extra orders", more * brings), money("result", "What the higher bid changed", result)],
    hints: ["The higher price is paid on all the clicks, not only on the new ones.", `Before: ${plain(before.clicks)} × ${eur(low)}. After: ${plain(after.clicks)} × ${eur(high)}. Extra orders: ${plain(after.orders)} − ${plain(before.orders)}.`, `${eur(after.clicks * high)} − ${eur(before.clicks * low)} = ${eur(cost)}. ${plain(more)} × ${eur(brings)} = ${eur(more * brings)}.`],
    steps: [
      `Spent before: ${plain(before.clicks)} × ${eur(low)} = ${eur(before.clicks * low)}. After: ${plain(after.clicks)} × ${eur(high)} = ${eur(after.clicks * high)}`,
      `More spent: ${eur(cost)}, for ${plain(more)} more ${more === 1 ? "order" : "orders"}`,
      `These orders brought ${plain(more)} × ${eur(brings)} = ${eur(more * brings)}`,
      `The change: ${eur(more * brings)} − ${eur(cost)} = ${eur(result)}`,
      `Each click still costs less than it is worth (${eur(value)}). ${result < 0 ? "Yet the shop earns less than before: the average looked fine, the extra clicks did not." : "And the extra clicks also bring more than they cost."}`,
    ],
    takeaway: "Judge a higher bid on what it adds, and on what it adds alone. The old clicks also become more expensive, and the average hides it.",
  };
}
