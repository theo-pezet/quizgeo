// Mission — The best month ever. Sales are up by half, the owner wants to do it
// again. What did this month really leave, and what do we do in December?
// No code. Every figure is calculated again independently in record-mission.test.mjs.
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

export const MONTHS = Object.freeze({
  october: Object.freeze({ name: "October", orders: 500, basket: 80, rate: 10, adverts: 3000 }),
  november: Object.freeze({ name: "November", orders: 900, basket: 68, adverts: 6000 }),
});
export const COSTS = Object.freeze({ order: 56, back: 14 });
export const WEEKS = Object.freeze([[200, 44], [200, 36], [200, 18], [300, 6]].map(([sent, back], i) => Object.freeze({ name: `Week ${i + 1}`, sent, back })));
export const CLAIMS = Object.freeze([["Search adverts", 420], ["Social adverts", 380], ["E-mail", 240]]);
export const DECEMBER = Object.freeze({ usual: 125, now: 70 });
const { october: O, november: N } = MONTHS, C = COSTS, D = DECEMBER;
const revO = O.orders * O.basket, revN = N.orders * N.basket, growth = r2((revN / revO - 1) * 100), leavesO = O.basket - C.order, leavesN = N.basket - C.order;
const soFar = WEEKS.reduce((n, w) => n + w.back, 0), rate = (100 * WEEKS[0].back) / WEEKS[0].sent, back = (N.orders * rate) / 100, backO = (O.orders * O.rate) / 100;
const keptO = (O.orders - backO) * leavesO - backO * C.back, keptN = (N.orders - back) * leavesN - back * C.back;
const endO = keptO - O.adverts, endN = keptN - N.adverts, claimed = CLAIMS.reduce((n, [, x]) => n + x, 0);
const perO = r2(keptO / O.orders), perN = r2(keptN / N.orders), needed = Math.ceil((endO + N.adverts) / perN);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: r2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const share = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: r2(expected), decimals: 2 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.record.sales@1": () => ({
    ...base,
    id: "mission.record.sales@1",
    context: `In November, everything was sold with 15% off. For one order, the products, the parcel and the payment cost ${eur(C.order)}, in October as in November. Forget the returns and the adverts for now.`,
    table: { caption: "What the owner has seen", columns: ["Month", "Orders", "Average order"], rows: [O, N].map((m) => [m.name, n0(m.orders), eur(m.basket)]) },
    question: "By how much did the revenue go up? What do the orders of each month leave, once their own costs are paid?",
    fields: [
      share("growth", "Growth of the revenue", growth), money("october", "Left by the orders of October", O.orders * leavesO), money("november", "Left by the orders of November", N.orders * leavesN),
      choice("The price went down by 15%. What happened to the money that one order leaves?", ["It went down by 15% too", "It was divided by two", "It stayed the same, since the costs did not move"], 1),
    ],
    hints: ["Revenue = orders × average order.", `One order of October leaves ${eur(O.basket)} − ${eur(C.order)}.`, "Growth = (November − October) ÷ October."],
    steps: [
      `October: ${n0(O.orders)} × ${eur(O.basket)} = ${eur(revO)}`, `November: ${n0(N.orders)} × ${eur(N.basket)} = ${eur(revN)}`, `Growth: ${eur(revN - revO)} ÷ ${eur(revO)} = ${growth}%`,
      `October leaves ${n0(O.orders)} × ${eur(leavesO)} = ${eur(O.orders * leavesO)}`, `November leaves ${n0(N.orders)} × ${eur(leavesN)} = ${eur(N.orders * leavesN)}`,
      `One order went from ${eur(leavesO)} to ${eur(leavesN)}. The discount is taken from the part that is left, and not from the costs.`,
    ],
    takeaway: "A record of revenue says that people came. It does not say that the shop earned more.",
  }),
  "mission.record.returns@1": () => ({
    ...base,
    id: "mission.record.returns@1",
    context: `We are on 4 December. Customers have 30 days to send a parcel back, so only the first week of November is almost complete. In October, ${O.rate}% of the orders came back. An order that comes back leaves nothing, and costs the shop ${eur(C.back)}.`,
    table: { caption: "November: what has come back until today", columns: ["Sent in", "Orders", "Came back"], rows: WEEKS.map((w) => [w.name, n0(w.sent), n0(w.back)]) },
    question: "Which share of the November orders has come back until today? If all the weeks end like the first one, how many orders will come back? What do the orders of each month then leave?",
    fields: [
      share("today", "Came back until today", (100 * soFar) / N.orders), count("back", "November orders that will come back", back), money("october", "Left by October, returns paid", keptO), money("november", "Left by November, returns paid", keptN),
      choice(`Only ${n0(WEEKS[3].back)} parcels of week 4 have come back. Why?`, ["These parcels have only just arrived", "People liked the products of week 4 better", "The post has lost some of these parcels"], 0),
    ],
    hints: ["Until today: add the four weeks, then divide by all the orders.", `The first week: ${WEEKS[0].back} ÷ ${WEEKS[0].sent} = ${rate}%. Apply it to the ${n0(N.orders)} orders.`, `Left = orders kept × what one leaves − orders that came back × ${eur(C.back)}.`],
    steps: [
      `Until today: ${WEEKS.map((w) => w.back).join(" + ")} = ${soFar}, and ${soFar} ÷ ${n0(N.orders)} = ${r2((100 * soFar) / N.orders)}%`, `In the end: ${n0(N.orders)} × ${rate}% = ${n0(back)}`,
      `October: ${n0(O.orders - backO)} × ${eur(leavesO)} − ${n0(backO)} × ${eur(C.back)} = ${eur(keptO)}`, `November: ${n0(N.orders - back)} × ${eur(leavesN)} − ${n0(back)} × ${eur(C.back)} = ${eur(keptN)}`,
      "This supposes that the four weeks behave in the same way. The last week had the most orders of the month: look at it again in January.",
    ],
    takeaway: "A discount brings people who are less sure. Compare weeks of the same age, or you will always find that the last one is the best.",
  }),
  "mission.record.adverts@1": () => ({
    ...base,
    id: "mission.record.adverts@1",
    context: `The adverts and the e-mails cost ${eur(O.adverts)} in October and ${eur(N.adverts)} in November. The agency writes: “${n0(claimed)} orders thanks to us!” The till has ${n0(N.orders)}. Returns paid, the orders left ${eur(keptO)} in October and ${eur(keptN)} in November.`,
    table: { caption: "November, says each tool", columns: ["Tool", "Orders"], rows: CLAIMS.map(([name, n]) => [name, n0(n)]) },
    question: "How many more orders do the tools claim than the till has? What is left at the end of each month, once the adverts are paid? Below zero, write a minus sign.",
    fields: [
      count("extra", "Orders claimed and not in the till", claimed - N.orders), money("october", "Left at the end of October", endO), money("november", "Left at the end of November", endN),
      choice("What do we answer to the agency?", ["The till must have missed some orders", "The tools have invented these orders", "The same order is in several reports"], 2),
    ],
    hints: [`Claimed: ${CLAIMS.map(([, n]) => n).join(" + ")}. Then take the orders of the till away.`, "Left at the end = left by the orders − adverts.", "The rent and the salaries are not in these figures. They are the same in both months."],
    steps: [
      `Claimed: ${CLAIMS.map(([, n]) => n).join(" + ")} = ${n0(claimed)}, and ${n0(claimed)} − ${n0(N.orders)} = ${claimed - N.orders}`, `October: ${eur(keptO)} − ${eur(O.adverts)} = ${eur(endO)}`, `November: ${eur(keptN)} − ${eur(N.adverts)} = ${eur(endN)}`,
      "And this is before the rent and the salaries.",
    ],
    takeaway: "The best month in revenue is the worst one in money. Nobody lied: each person looked at one figure, and stopped there.",
  }),
  "mission.record.december@1": () => ({
    ...base,
    id: "mission.record.december@1",
    context: `The owner proposes: “The same offer in December, with more orders this time!” Suppose that the adverts stay at ${eur(N.adverts)}, and that an order sent leaves the same as in November, returns paid. In the first week of December, without the offer, the shop had ${D.now} orders. A usual week has ${D.usual}.`,
    data: [{ label: "October: left by the orders, returns paid", value: `${eur(keptO)} for ${n0(O.orders)} orders` }, { label: "November: left by the orders, returns paid", value: `${eur(keptN)} for ${n0(N.orders)} orders` }, { label: "Left at the end of October, adverts paid", value: eur(endO) }],
    question: "What does one order sent leave, in October and in November? With the same offer, how many orders does December need to end like October? Round up.",
    fields: [
      money("october", "One order sent in October", perO), money("november", "One order sent in November", perN), count("needed", "Orders needed in December", needed),
      choice("What do you propose for December?", ["The same offer, with twice the adverts", "The normal price, and a few small offers", "A larger discount, to reach this number of orders"], 1),
    ],
    hints: ["Divide what the orders left by the orders sent, those that came back too.", `December must pay ${eur(N.adverts)} of adverts, and leave ${eur(endO)}.`, `(${eur(endO)} + ${eur(N.adverts)}) ÷ what one order leaves in November.`],
    steps: [
      `October: ${eur(keptO)} ÷ ${n0(O.orders)} = ${eur(perO)}`, `November: ${eur(keptN)} ÷ ${n0(N.orders)} = ${eur(perN)}`, `To reach: ${eur(endO)} + ${eur(N.adverts)} = ${eur(endO + N.adverts)}`, `Orders: ${eur(endO + N.adverts)} ÷ ${eur(perN)} = ${(r2((endO + N.adverts) / perN)).toLocaleString("en-GB")}, so ${n0(needed)}`,
      `This is more than twice November. And the weak week, ${D.now} orders in place of ${D.usual}, may mean that some people only bought earlier.`,
    ],
    takeaway: "Before you repeat an offer, ask how many orders it needs to do as well as a normal month. The answer often ends the discussion.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.record." + id, version: 1 }, skillOf });
const RET = "customer.returns.apply", RETI = "customer.returns.interpret", UE = "finance.unit-economics.apply", TOOL = "analytics.tools.apply", TOOLR = "analytics.tools.recall";

export const MISSIONS = [
  {
    id: "mission.record",
    kind: "mission",
    chapter: "customer",
    title: "Mission: The best month ever",
    summary: "The shop has never sold so much, and the owner wants to do it again. Find what the month really left, once the returns and the adverts are paid, then say what to do in December.",
    minutes: 45,
    keywords: "black friday cyber monday sale discount promotion record revenue growth profit returns peak season christmas adverts agency soldes",
    prerequisites: ["fin.promotions", "cust.returns"],
    brief: [
      "Harbor & Pine is a fictional shop. In November, everything was 15% cheaper. The owner shows you a curve that goes up, and a message of the agency with three little rockets. They want to buy a cake for the team, and to do the same in December.",
      "The accountant has written only one line: “There is less money in the bank than in October. Why?”",
      "Step 1 looks at the orders. Step 2 adds the returns that have not arrived yet. Step 3 adds the adverts. Step 4 looks at December. Then you write to the owner. You need no code.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Orders", `${n0(O.orders)} in October, ${n0(N.orders)} in November`], ["Average order", `${eur(O.basket)}, then ${eur(N.basket)}`], ["Products, parcel and payment of one order", eur(C.order)], ["One return costs", eur(C.back)], ["Time to send a parcel back", "30 days"], ["Adverts and e-mails", `${eur(O.adverts)}, then ${eur(N.adverts)}`], ["Today", "4 December"]],
    },
    exercises: [
      step("sales", 1, "What did the orders leave?", { growth: "math.percent-change.apply", october: UE, november: UE, choice: "finance.promotion.interpret" }),
      step("returns", 2, "The parcels still on their way back", { today: "math.percentage.apply", back: RET, october: RET, november: RET, choice: RETI }),
      step("adverts", 3, "Once the adverts are paid", { extra: TOOL, october: UE, november: UE, choice: TOOLR }),
      step("december", 4, "Shall we do it again?", { october: RET, november: RET, needed: UE, choice: "finance.promotion.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Write to the owner, who is happy and proud of the team. Begin with your answer about December.",
        "Give the three figures that explain why there is less money.",
        "Say what was good in November, and what we can keep.",
        "What do you not know yet, and when will you know it?",
      ],
      limit: 200,
      criteria: [
        "Says clearly, at the start, not to repeat the same offer.",
        "Compares what is left in October and in November, and not only the revenue.",
        "Explains the discount: one order leaves half as much.",
        "Counts the returns still to come, and says that it is an estimate.",
        "Does not add the orders claimed by the tools.",
        "Proposes something precise for December.",
        "Thanks the team, and accuses nobody.",
        "Gives a date for the final figures.",
      ],
      modelAnswer: [
        "I propose not to repeat the November offer in December.",
        `We sold ${growth}% more, and the team sent ${n0(N.orders)} parcels: thank you to all of them. But the month left almost nothing. After the returns and the adverts, October left ${eur(endO)}. November should end around ${eur(endN)}, before the rent and the salaries.`,
        `Three reasons. With 15% off, an order leaves ${eur(leavesN)} and not ${eur(leavesO)}. About ${rate}% of the orders come back, against ${O.rate}% before. And we paid twice as much for the adverts.`,
        `With the same offer, December would need ${n0(needed)} orders to do as well as October.`,
        "For December: the normal price, gift boxes, and an offer on the three products that we have too many of. The adverts go back to their October level.",
        "What we can keep: many people discovered the shop. I will see in March how many of them have come back.",
        "The returns are an estimate, made with the first week. I will have the real figure on 5 January, and I will send it to you, good or bad.",
      ],
      alternatives: [
        "Keep a public offer, but smaller and only for orders above €100: it can pay for the parcel.",
        "Keep the offer only for people who have never bought, if we can recognise them without asking too much.",
        "Repeat it only to empty a warehouse, and say that this is the aim: the money of the stock comes back.",
      ],
    },
    professional: "Before each promotion, write one line and have it signed: “It is a success if it leaves more than … euros on such a date”. After a record, nobody wants to hear this line for the first time.",
  },
];
