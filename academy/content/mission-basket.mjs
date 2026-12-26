// Mission — The bigger basket. The average order rose from €50 to €61, and the
// owner wants to pay for the block that “did it”. Look at the order that moves
// the average, at chance, at what a visitor brings, then at the size of the test
// that would settle it. Calculated again in basket-mission.test.mjs.
const r2 = (x) => Math.sign(x) * (Math.round((Math.abs(x) + Number.EPSILON) * 100) / 100);
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 3 });

export const FACTS = Object.freeze({
  october: { orders: 400, revenue: 20000, median: 46 }, november: { orders: 401, revenue: 24400, median: 47 }, restaurant: 3600, sd: 30,
  test: { visitors: 5000, block: { orders: 88, revenue: 5280 }, plain: { orders: 108, revenue: 5400 } },
  price: 600, months: 6, left: 40, visitors: 10000, sdVisitor: 8,
});
const F = FACTS, T = F.test;
const usual = { orders: F.november.orders - 1, revenue: F.november.revenue - F.restaurant };
const before = F.october.revenue / F.october.orders, shown = r2(F.november.revenue / F.november.orders), after = usual.revenue / usual.orders;
const one = F.sd / Math.sqrt(usual.orders), both = Math.sqrt(one ** 2 * 2), margin = 1.96 * both, low = r2(after - before - margin), high = r2(after - before + margin);
const per = (g) => r2(g.revenue / T.visitors), order = (g) => g.revenue / g.orders;
const month = F.price / F.months, thousand = (month / F.visitors) * 1000, need = thousand / (F.left / 100), gain = need / 1000;
const group = Math.ceil(2 * ((1.96 * F.sdVisitor) / gain) ** 2), wait = Math.ceil((2 * group) / F.visitors);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: r2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.basket.order@1": () => ({
    ...base,
    id: "mission.basket.order@1",
    context: `The block “Goes well with” appeared on 1 November. In November, a restaurant also ordered lamps for all its tables: one order of ${eur(F.restaurant)}.`,
    table: { caption: "Orders of the shop", columns: ["Month", "Orders", "Revenue", "Middle order (median)"], rows: [["October", n0(F.october.orders), eur(F.october.revenue), eur(F.october.median)], ["November", n0(F.november.orders), eur(F.november.revenue), eur(F.november.median)]] },
    question: "What is the average order in October, in November, and in November without the restaurant?",
    fields: [
      money("before", "October", before),
      money("shown", "November, every order", shown),
      money("after", "November, without the restaurant", after),
      choice("Why did the median only move by €1?", ["It leaves the November orders out", "It is always lower than the average", "One order, even huge, is still one order in the line", "The restaurant paid its lamps later, so the order is not there yet"], 2),
    ],
    hints: ["Average order = revenue ÷ orders.", "Take the restaurant out of the revenue and out of the number of orders.", `(${eur(F.november.revenue)} − ${eur(F.restaurant)}) ÷ (${F.november.orders} − 1).`],
    steps: [
      `October: ${eur(F.october.revenue)} ÷ ${F.october.orders} = ${eur(before)}`,
      `November: ${eur(F.november.revenue)} ÷ ${F.november.orders} = ${eur(shown)}`,
      `Without the restaurant: ${eur(usual.revenue)} ÷ ${usual.orders} = ${eur(after)}`,
      `One order out of ${F.november.orders} makes €${r2(shown - after)} of the €${r2(shown - before)} rise. It is good news for the shop, but the block did not bring it.`,
    ],
    takeaway: "Before you explain an average, look at the largest orders. Keep them in the revenue, and name them. Leave them out when you ask what usual customers do.",
  }),
  "mission.basket.chance@1": () => ({
    ...base,
    id: "mission.basket.chance@1",
    context: `Without the restaurant, the average went from ${eur(before)} to ${eur(after)}, with ${usual.orders} orders in each month. From one order to another, the amounts vary a lot: the standard deviation is ${eur(F.sd)} in both months.`,
    data: [
      { label: "Error of one average", value: "standard deviation ÷ √orders" },
      { label: "Error of a difference", value: "√(error of October² + error of November²)" },
      { label: "95% interval", value: "difference ± 1.96 × error" },
    ],
    question: "What is the error of one average? Between which two values is the real change, with 95% confidence?",
    fields: [
      money("one", "Error of one average", one),
      money("low", "Lowest value of the change", low),
      money("high", "Highest value of the change", high),
      choice("What does this interval say about the €2?", ["The average order rose, by €2 exactly", "The rise may be chance: a fall is possible too", "The average order did not change at all", "95% of the customers spent between these two values more"], 1),
    ],
    hints: [`The error of one average: ${F.sd} ÷ √${usual.orders}, and √${usual.orders} = ${Math.sqrt(usual.orders)}.`, `The error of the difference: √(${one}² + ${one}²).`, `${eur(after - before)} − 1.96 × ${eur(r2(both))}, then ${eur(after - before)} + 1.96 × ${eur(r2(both))}. The first one is below zero.`],
    steps: [
      `Error of one average: ${F.sd} ÷ ${Math.sqrt(usual.orders)} = ${eur(one)}`,
      `Error of the difference: √(${one}² + ${one}²) = ${eur(r2(both))}`,
      `1.96 × ${eur(r2(both))} = ${eur(r2(margin))}. The change is between ${eur(low)} and ${eur(high)}`,
      "Zero is inside. With the same customers and no block at all, two months can easily differ by €2.",
    ],
    takeaway: "“It may be chance” does not mean “nothing happened”. It means that these two months cannot tell you.",
  }),
  "mission.basket.visitor@1": () => ({
    ...base,
    id: "mission.basket.visitor@1",
    context: "You ask for a fair comparison. In January, every other visitor sees the block, chosen at random. Both groups come in the same weeks, with the same prices.",
    table: { caption: "January", columns: ["Group", "Visitors", "Orders", "Revenue"], rows: [["With the block", n0(T.visitors), n0(T.block.orders), eur(T.block.revenue)], ["Without the block", n0(T.visitors), n0(T.plain.orders), eur(T.plain.revenue)]] },
    question: "What is the average order in each group? How much revenue does one visitor bring in each group?",
    fields: [
      money("orderBlock", "Average order, with the block", order(T.block)),
      money("orderPlain", "Average order, without the block", order(T.plain)),
      money("visitBlock", "Revenue per visitor, with the block", per(T.block)),
      money("visitPlain", "Revenue per visitor, without the block", per(T.plain)),
      choice("What can you tell the owner?", ["The block works: customers spend 20% more", "The block makes the shop lose money, this is proved", "The groups cannot be compared, as they have different orders", "Nothing shows that the shop earns more with the block"], 3),
    ],
    hints: ["Two different questions: revenue ÷ orders, then revenue ÷ visitors.", `With the block: ${eur(T.block.revenue)} ÷ ${T.block.orders}, then ${eur(T.block.revenue)} ÷ ${n0(T.visitors)}.`, "The average order only looks at the people who ordered. Some visitors may have left without ordering."],
    steps: [
      `Average order: ${eur(T.block.revenue)} ÷ ${T.block.orders} = ${eur(order(T.block))} with the block, ${eur(T.plain.revenue)} ÷ ${T.plain.orders} = ${eur(order(T.plain))} without it`,
      `Per visitor: ${eur(T.block.revenue)} ÷ ${n0(T.visitors)} = ${eur(per(T.block))} with the block, ${eur(T.plain.revenue)} ÷ ${n0(T.visitors)} = ${eur(per(T.plain))} without it`,
      `The orders are larger, and there are fewer of them: ${T.block.orders} and not ${T.plain.orders}. For the shop, both groups are worth the same, or almost.`,
      "The gap of 20 orders may be chance as well. So do not say that the block chases customers away: say that no gain is visible.",
    ],
    takeaway: "An average order can rise because the small orders have disappeared. Divide by the visitors: everyone who came is counted, buyer or not.",
  }),
  "mission.basket.worth@1": () => ({
    ...base,
    id: "mission.basket.worth@1",
    context: `The developer asks ${eur(F.price)} to put a better block on every page. The owner wants this money back in ${F.months} months. The shop has ${n0(F.visitors)} visitors a month, and ${F.left}% of the revenue is left after the costs. The revenue of one visitor varies a lot, as most of them buy nothing: its standard deviation is ${eur(F.sdVisitor)}.`,
    data: [{ label: "Visitors needed in each group, at least", value: "2 × (1.96 × standard deviation ÷ smallest useful gain)²" }],
    question: "How much more revenue must 1,000 visitors bring? To see such a gain in a test, how many visitors does each group need, and how many months does it take?",
    fields: [
      money("need", "Extra revenue for 1,000 visitors", need),
      count("group", "Visitors in each group, rounded up", group),
      count("wait", "Whole months of test", wait),
      choice("What do you advise?", ["Sign: such a small gain must be there", `Run the test until it is finished, for ${wait} months`, `Do not pay ${eur(F.price)} on this evidence, and keep a free version`, "Look at the average order again next month"], 2),
    ],
    hints: [`In one month: ${eur(F.price)} ÷ ${F.months} = ${eur(month)} must be left after the costs, for ${n0(F.visitors)} visitors.`, `For 1,000 visitors, ${eur(thousand)} must be left. Only ${F.left}% of the revenue is left: divide by 0.4.`, `One visitor must bring ${eur(gain)} more. 1.96 × ${F.sdVisitor} ÷ ${gain} = ${r2((1.96 * F.sdVisitor) / gain)}. Square it, then double it. The two groups share the ${n0(F.visitors)} visitors of a month.`],
    steps: [
      `Each month: ${eur(F.price)} ÷ ${F.months} = ${eur(month)}. For 1,000 visitors: ${eur(month)} ÷ ${F.visitors / 1000} = ${eur(thousand)} after the costs, so ${eur(thousand)} ÷ ${F.left}% = ${eur(need)} of revenue`,
      `Each group: 2 × (1.96 × ${F.sdVisitor} ÷ ${gain})² = ${n0(group)} visitors`,
      `Two groups: ${n0(2 * group)} visitors, at ${n0(F.visitors)} a month: ${wait} months, more than ${Math.floor(wait / 12)} years`,
      "This shop is too small to see a gain of this size. It is normal: decide with the price, the risk and good sense, and do not pretend that a test has answered.",
    ],
    takeaway: "Before a test, ask if your traffic can answer. When it cannot, choose what is cheap and easy to undo, and keep your tests for large changes.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.basket." + id, version: 1 }, skillOf });
const MEAN = "stats.centre.apply", CI = "stats.confidence.apply", READ = "stats.confidence.interpret";

export const MISSIONS = [
  {
    id: "mission.basket",
    kind: "mission",
    chapter: "statistics",
    title: "Mission: The bigger basket",
    summary: "The average order rose by €11, and the owner is ready to pay for more. Find what really moved, and what a small shop can prove.",
    minutes: 50,
    prerequisites: ["stat.outliers", "stat.confidence"],
    brief: [
      "Harbor & Pine is a fictional shop. In November, it added a block “Goes well with” under each product: a bulb with the lamp, a tray with the table. The average order went from €50 to €61.",
      "The owner writes: “Customers buy more, it is obvious! The developer can make a better block for €600. Shall I say yes?”",
      "Step 1 looks at the orders behind the average. Step 2 asks what chance can do. Step 3 reads a fair comparison. Step 4 asks what this shop can prove, and at what price. Then you write to the owner.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Average order in the tool", `October ${eur(before)}, November €61`], ["The block", "On every product page since 1 November"], ["Price of a better block", eur(F.price)], ["Visitors in a month", n0(F.visitors)], ["Left after the costs", `${F.left}% of the revenue`]],
    },
    exercises: [
      step("order", 1, "The orders behind the average", { before: MEAN, shown: MEAN, after: MEAN, choice: "stats.outlier.interpret" }),
      step("chance", 2, "What chance can do", { one: "stats.standard-error.apply", low: CI, high: CI, choice: READ }),
      step("visitor", 3, "A fair comparison", { orderBlock: MEAN, orderPlain: MEAN, visitBlock: MEAN, visitPlain: MEAN, choice: READ }),
      step("worth", 4, "What this shop can prove", { need: "finance.unit-economics.apply", group: CI, wait: CI, choice: "stats.sampling.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Should the owner pay for the better block? Answer first.",
        "Where do the €11 come from?",
        "What did the comparison of January show, and what did it not show?",
        "What should the shop do now, and what would change your mind?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Names the order of the restaurant, and still counts it as good news.",
        "Says that the €2 left may be chance.",
        "Uses the revenue per visitor, and not only the average order.",
        "Does not say that the block is proved bad.",
        "Explains without technical words why a test cannot settle a gain so small in this shop.",
        "Proposes something cheap that can be undone.",
      ],
      modelAnswer: [
        `Not yet: nothing shows that the block brings money, so I would not pay ${eur(F.price)} for a better one.`,
        `Most of the €11 comes from one order: the restaurant, ${eur(F.restaurant)}. This is excellent news, and it has nothing to do with the block. Without it, the average goes from ${eur(before)} to ${eur(after)}, and two ordinary months can differ by that much.`,
        `In January, half of the visitors saw the block. Their orders were larger, ${eur(order(T.block))} and not ${eur(order(T.plain))}, but there were fewer of them. In the end, a visitor brings ${eur(per(T.block))} with the block and ${eur(per(T.plain))} without it. This does not prove that the block does harm. It shows no gain.`,
        `To pay back ${eur(F.price)} in ${F.months} months, a visitor must bring 2.5 cents more. With our traffic, a test would need about ${Math.floor(wait / 12)} years to see it.`,
        "So keep the simple block on the ten best products, where it costs nothing. And call the restaurant: other restaurants may need lamps. One such order is worth more than the block.",
      ],
      alternatives: [
        "Take the block away everywhere: with no visible gain, a shorter page is a good reason too.",
        `Offer the developer a smaller job, at a price that the shop can lose without regret.`,
        "Test a much larger change, such as a ready-made set at one price. A large effect can be seen with little traffic.",
      ],
    },
    professional: "A manager who says “our shop is too small to prove this” saves more money than one who always finds a winner. Say it early, and say what you would do instead.",
  },
];
