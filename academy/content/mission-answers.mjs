// Mission — Do AI assistants recommend us? An agency says that assistants name
// the shop in more than half of their answers, and sells the rest. Look at the
// questions, at chance, at what these visits bring, then at the price.
// Calculated again in answers-mission.test.mjs.
const r2 = (x) => Math.sign(x) * (Math.round((Math.abs(x) + Number.EPSILON) * 100) / 100);
const r3 = (x) => Math.round(x * 1000) / 1000;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

export const FACTS = Object.freeze({
  asked: [["Is Harbor & Pine a serious shop?", 10, 10], ["Harbor & Pine or Nordhus: which one should I choose?", 10, 10], ["Where can I buy a pine shelf made in Europe?", 10, 1], ["What is a good small lamp for reading?", 10, 0]],
  may: { answers: 200, named: 14 }, june: { answers: 200, named: 20 },
  assistant: { visits: 120, orders: 3 }, search: { visits: 4000, orders: 60 },
  order: 22, price: 400,
});
const F = FACTS, sum = (rows, i) => rows.reduce((s, r) => s + r[i], 0), open = F.asked.slice(2);
const all = (sum(F.asked, 2) / sum(F.asked, 1)) * 100, real = (sum(open, 2) / sum(open, 1)) * 100;
const p1 = F.may.named / F.may.answers, p2 = F.june.named / F.june.answers, rise = r2((p2 - p1) * 100);
const error = Math.sqrt((p1 * (1 - p1)) / F.may.answers + (p2 * (1 - p2)) / F.june.answers) * 100, low = r2(rise - 1.96 * error), high = r2(rise + 1.96 * error);
const value = (g) => r2((g.orders * F.order) / g.visits), month = F.assistant.orders * F.order;
const need = Math.ceil(F.price / F.order), rate = (F.assistant.orders / F.assistant.visits) * 100, visits = need / (rate / 100), times = r2((F.assistant.visits + visits) / F.assistant.visits);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const points = (key, label, expected) => ({ key, label: label + " (points)", unit: "", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.answers.asked@1": () => ({
    ...base,
    id: "mission.answers.asked@1",
    context: "The agency asked an AI assistant four questions, ten times each, and counted the answers that name the shop. Its report says: “You are in more than half of the answers.”",
    table: { caption: "What the agency asked", columns: ["Question", "Answers", "Answers that name the shop"], rows: F.asked.map(([q, n, k]) => [q, n0(n), n0(k)]) },
    question: "Which share of the 40 answers names the shop? And which share, with only the questions of people who do not know the shop yet?",
    fields: [
      percent("all", "Share, all the questions", all),
      percent("real", "Share, questions without the name of the shop", real),
      choice("Why must the two groups be kept apart?", ["An answer that names a competitor should not count", "An answer to a question that names the shop almost always names it too", "Ten answers are too many for such simple questions", "The assistant knows the agency, and gives it better answers"], 1),
    ],
    hints: ["Share = answers that name the shop ÷ answers × 100.", "Two of the four questions already contain “Harbor & Pine”. Leave them out of the second share.", `The two others: (${open[0][2]} + ${open[1][2]}) ÷ (${open[0][1]} + ${open[1][1]}) × 100.`],
    steps: [
      `All the questions: ${sum(F.asked, 2)} ÷ ${sum(F.asked, 1)} = ${all}%`,
      `Without the name of the shop: ${sum(open, 2)} ÷ ${sum(open, 1)} = ${real}%`,
      `The first two questions make ${sum(F.asked, 2) - sum(open, 2)} of the ${sum(F.asked, 2)} mentions. They say what people read about you once they know you. It is worth reading, and it is another subject.`,
    ],
    takeaway: "Whoever chooses the questions chooses the result. Before you read a share, read the list of what was counted.",
  }),
  "mission.answers.chance@1": () => ({
    ...base,
    id: "mission.answers.chance@1",
    context: "You write ten questions that a real customer could ask, without the name of the shop. The same question can get another answer each time, so you ask each one 20 times, in May and again in June. Nothing changed on the site in between.",
    table: { caption: "Your own count", columns: ["Month", "Answers", "Answers that name the shop"], rows: [["May", n0(F.may.answers), n0(F.may.named)], ["June", n0(F.june.answers), n0(F.june.named)]] },
    data: [
      { label: "Error of one share p", value: "√(p × (1 − p) ÷ answers)" },
      { label: "Error of a difference", value: "√(error of May² + error of June²)" },
      { label: "95% interval", value: "difference ± 1.96 × error" },
    ],
    question: "How many points did the share gain? Between which two values is the real change, with 95% confidence?",
    fields: [
      points("rise", "Gain from May to June", rise),
      points("low", "Lowest value of the change", low),
      points("high", "Highest value of the change", high),
      choice("What do you write in your notes?", ["The shop is becoming better known: the share is up by 43%", "Assistants do not know the shop, the work is lost", "The method is wrong, as the two months differ", "Chance alone can make such a gap: keep counting"], 3),
    ],
    hints: [`May: ${F.may.named} ÷ ${F.may.answers} = ${r2(p1 * 100)}%. June: ${F.june.named} ÷ ${F.june.answers} = ${r2(p2 * 100)}%. Subtract.`, `Work with shares such as ${p1}: the error of May is √(${p1} × ${r2(1 - p1)} ÷ ${F.may.answers}). Do the same for June, then join the two. Keep all the decimals until the end.`, `The error of the difference is ${r3(error)} points. The interval is ${rise} ± 1.96 × ${r3(error)}, and its lowest value is below zero.`],
    steps: [
      `May: ${r2(p1 * 100)}%. June: ${r2(p2 * 100)}%. The gain is ${rise} points`,
      `Error of the difference: √(${p1} × ${r2(1 - p1)} ÷ ${F.may.answers} + ${p2} × ${r2(1 - p2)} ÷ ${F.june.answers}) = ${r3(error)} points`,
      `${rise} ± 1.96 × ${r3(error)}: between ${String(low).replace("-", "−")} and ${high} points. Zero is inside`,
      "The real doubt is even larger: 20 answers to the same question look like each other, so they count for fewer than 20.",
    ],
    takeaway: "An assistant draws its answer again each time. One screenshot proves nothing. Keep the same questions, ask them many times, and compare over several months.",
  }),
  "mission.answers.brings@1": () => ({
    ...base,
    id: "mission.answers.brings@1",
    context: `Some answers contain a link to the shop. In your measuring tool, these visits have their own line. Once the product, the parcel and the payment are paid, an order leaves ${eur(F.order)}.`,
    table: { caption: "June, on the site", columns: ["Where the visit came from", "Visits", "Orders"], rows: [["Links in AI assistants", n0(F.assistant.visits), n0(F.assistant.orders)], ["Search engines", n0(F.search.visits), n0(F.search.orders)]] },
    question: "What does one visit leave on average, in each line? What do the assistants leave in the month?",
    fields: [
      money("assistant", "One visit from an assistant", value(F.assistant)),
      money("search", "One visit from a search engine", value(F.search)),
      money("month", "All the visits from assistants, in June", month),
      choice("Which sentence is true?", ["These visits look better, but three orders are too few to be sure", "Assistants already bring more money than search engines", "Visits from assistants are worth nothing, so stop looking at them", "Search engines should be left, as each visit brings less"], 0),
    ],
    hints: [`What the orders leave: orders × ${eur(F.order)}.`, `Divide by the visits of the same line: ${F.assistant.orders} × ${eur(F.order)} ÷ ${F.assistant.visits}.`, "For the month, do not divide: three orders, and what each one leaves."],
    steps: [
      `Assistants: ${F.assistant.orders} × ${eur(F.order)} = ${eur(month)} in the month, and ${eur(month)} ÷ ${F.assistant.visits} = ${eur(value(F.assistant))} for a visit`,
      `Search engines: ${F.search.orders} × ${eur(F.order)} ÷ ${n0(F.search.visits)} = ${eur(value(F.search))} for a visit`,
      "With two orders and not three, the first figure would be €0.37, almost the same as search. Do not build a plan on one order.",
      "The tool misses people who read the name in an answer and then type it. Ask new customers how they heard of the shop: one question at the end of the order is enough.",
    ],
    takeaway: "A small line can hold good visits. Say both: what one visit is worth, and how few there are.",
  }),
  "mission.answers.price@1": () => ({
    ...base,
    id: "mission.answers.price@1",
    context: `The agency sells a subscription at ${eur(F.price)} a month. It promises “80% of the answers in three months”. Take the figures of June: an order leaves ${eur(F.order)}, and ${rate}% of the visits from assistants become an order.`,
    question: "How many more orders a month pay for the subscription? How many more visits is that? By how much must the visits of June be multiplied?",
    fields: [
      count("orders", "More orders each month, rounded up", need),
      count("visits", "More visits each month", visits),
      { key: "times", label: `All the visits needed, compared with the ${F.assistant.visits} of June (×)`, unit: "×", expected: times, decimals: 2 },
      choice("What do you answer the agency?", ["Yes for one year, because this channel is the future of shopping", "Yes, if it promises 90% in writing", "No: improve your own pages, and count again every quarter", "No, and block the assistants from the site"], 2),
    ],
    hints: [`${eur(F.price)} ÷ ${eur(F.order)}, rounded up to a whole order.`, `${rate}% of the visits give an order: divide the orders by ${rate / 100}.`, `(${F.assistant.visits} + the visits you found) ÷ ${F.assistant.visits}.`],
    steps: [
      `${F.price} ÷ ${F.order} = ${r2(F.price / F.order)}: ${need} more orders`,
      `${need} ÷ ${rate}% = ${n0(visits)} more visits`,
      `(${F.assistant.visits} + ${n0(visits)}) ÷ ${F.assistant.visits} = ${times}. The visits must be multiplied by more than 7, month after month.`,
      "Nobody outside the company that makes an assistant decides what it answers. A promise of 80% can only be kept with questions chosen for that, as in step 1.",
    ],
    takeaway: "Turn a promise into orders, then into visits. When the visits must grow seven times, ask for a proof before you sign, and not after.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.answers." + id, version: 1 }, skillOf });
const PERCENT = "math.percentage.apply", UNIT = "finance.unit-economics.apply";

export const MISSIONS = [
  {
    id: "mission.answers",
    kind: "mission",
    chapter: "statistics",
    title: "Mission: Do AI assistants recommend us?",
    summary: "An agency says that the shop is in half of the answers of AI assistants, and sells the other half. Check the questions, the luck and the price.",
    minutes: 45,
    prerequisites: ["stat.confidence", "acq.click-value"],
    brief: [
      "Harbor & Pine is a fictional shop. More and more people ask an AI assistant what to buy, and the owner wonders if the shop is in the answers.",
      "An agency sends a report: “You are named in more than half of the answers. With us, it will be 80% in three months, for €400 a month.” The owner writes: “It looks serious. Shall I sign?”",
      "Step 1 reads the questions of the agency. Step 2 counts again, properly. Step 3 looks at what these visits bring. Step 4 turns the price into orders. Then you answer the owner.",
      "This channel is young, and its rules change. What you learn here does not: who chose the questions, what chance can do, and what must be true for the price to be fair.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Questions asked by the agency", "4, ten times each"], ["Your own count", "10 questions, 20 times each, in May and in June"], ["What an order leaves", eur(F.order)], ["Visits from assistants in June", n0(F.assistant.visits)], ["Subscription", `${eur(F.price)} a month`]],
    },
    exercises: [
      step("asked", 1, "The questions of the agency", { all: PERCENT, real: PERCENT, choice: "stats.sampling.interpret" }),
      step("chance", 2, "Count again, properly", { rise: "math.percentage-points.apply", low: "stats.confidence.apply", high: "stats.confidence.apply", choice: "stats.confidence.interpret" }),
      step("brings", 3, "What these visits bring", { assistant: UNIT, search: UNIT, month: UNIT, choice: "stats.sampling.interpret" }),
      step("price", 4, "What the price asks for", { orders: UNIT, visits: PERCENT, times: "math.fraction-ratio.apply", choice: "math.fraction-ratio.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Should the owner sign? Answer first.",
        "Why is “more than half of the answers” not the figure to look at?",
        "What do these visits bring today, and what would the subscription need?",
        "What should the shop do for free, and when will you look again?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Explains that two of the four questions already contain the name of the shop.",
        "Gives the share for real questions, between 5% and 10%, and says that it moves by chance.",
        "Says what the visits bring in a month, next to the price.",
        "Does not say that the channel is useless.",
        "Does not promise a share of the answers.",
        "Proposes actions on the shop's own pages, and a date to count again.",
      ],
      modelAnswer: [
        "Do not sign: the report does not show what it seems to show.",
        `Two of its four questions already contain our name, so the assistant repeats it. With questions from people who do not know us, we are in 5% of the answers of the agency, and in 7% to 10% of ours. This share moves by itself from one month to the next.`,
        `In June, assistants brought ${F.assistant.visits} visits and ${F.assistant.orders} orders, which left ${eur(month)}. The subscription costs ${eur(F.price)}. It would need ${need} more orders a month, so seven times as many visits. And nobody can promise what an assistant will answer.`,
        "The channel still deserves some work. Our pages should give plain facts that can be quoted: sizes, wood, delivery time, price, where things are made. This helps search engines and customers too.",
        "Let us also ask new customers how they heard of us. I will put the same ten questions again in September, and show you the figures with their doubt.",
      ],
      alternatives: [
        "Buy one day of work, and not a subscription: a review of the ten best product pages, with a list that the shop keeps.",
        "Ask the agency for a client whose orders grew, with the questions it used, before any other talk.",
        "Wait three months and do nothing special, if the shop has more urgent work: 120 visits are not an emergency.",
      ],
    },
    professional: "New channels bring new reports, and few people ask how the figures were made. One calm question, “may I see the list of what you asked?”, is often enough.",
  },
];
