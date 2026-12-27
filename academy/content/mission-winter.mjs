// Mission — The best orders of the year, and nothing to pay them with. Two good
// projects, one bank account, and a hole in November.
// No code. Every figure is calculated again independently in winter-mission.test.mjs.
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

export const MONTHS = Object.freeze([
  Object.freeze({ name: "October", in: 18000, out: 21000 }),
  Object.freeze({ name: "November", in: 20000, out: 24000 }),
  Object.freeze({ name: "December", in: 34000, out: 25000 }),
]);
export const START = 12000;
export const HOTEL = Object.freeze({ lamps: 300, price: 40, make: 22 });
export const ADS = Object.freeze({ spend: 6000, lamps: 240, price: 75, make: 30, parcel: 10 });
export const HELP = Object.freeze({ deposit: 50, floor: 2000, rate: 9 });
const H = HOTEL, A = ADS, X = HELP;
const usual = MONTHS.reduce((list, m) => [...list, (list.at(-1) ?? START) + m.in - m.out], []);
const wood = H.lamps * H.make, order = H.lamps * H.price, hotelProfit = order - wood, novHotel = usual[1] - wood, decHotel = usual[2] - wood;
const stock = A.lamps * A.make, before = A.spend + stock, sales = A.lamps * A.price, parcels = A.lamps * A.parcel, adsProfit = sales - stock - parcels - A.spend;
const novBoth = novHotel - before, decBoth = decHotel - before + sales - parcels;
const deposit = (order * X.deposit) / 100, novHelp = novBoth + deposit + wood, borrow = X.floor - novHelp, interest = r2((borrow * X.rate) / 1200), decHelp = decBoth + deposit;
const decHalf = r2(decHelp - (sales - parcels) / 2 - interest);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.winter.usual@1": () => ({
    ...base,
    id: "mission.winter.usual@1",
    context: `Today is 1 October. There are ${eur(START)} in the bank. The owner has written what usually comes in and goes out, without any new project. All the figures of this mission are without VAT.`,
    table: { caption: "The end of the year, as usual", columns: ["Month", "Received", "Paid"], rows: MONTHS.map((m) => [m.name, eur(m.in), eur(m.out)]) },
    question: "How much is in the bank at the end of each month? Write a minus sign if the account is below zero.",
    fields: [
      ...MONTHS.map((m, i) => money(m.name.toLowerCase(), "End of " + m.name, usual[i])),
      { key: "choice", type: "choice", label: `Over the three months, ${eur(MONTHS.reduce((s, m) => s + m.in, 0))} come in and ${eur(MONTHS.reduce((s, m) => s + m.out, 0))} go out. Why is this total not enough?`, options: ["The receipts of December are only a guess", "It hides the lowest month", "The rent is not in the total"], expected: 1 },
    ],
    hints: ["Closing = opening + received − paid.", "The end of October is the beginning of November.", `October: ${eur(START)} + ${eur(MONTHS[0].in)} − ${eur(MONTHS[0].out)}.`],
    steps: [
      ...MONTHS.map((m, i) => `${m.name}: ${eur(i ? usual[i - 1] : START)} + ${eur(m.in)} − ${eur(m.out)} = ${eur(usual[i])}`),
      `The lowest point is the end of November: ${eur(usual[1])}. Every project that must be paid before December will be paid from there.`,
      "Inside a month, the account can go lower still: the salaries leave before the sales come in. For a real shop, do the same table week by week.",
    ],
    takeaway: "A year can be good and have one impossible week. Look for the lowest point first.",
  }),
  "mission.winter.hotel@1": () => ({
    ...base,
    id: "mission.winter.hotel@1",
    context: `A hotel orders ${H.lamps} lamps at ${eur(H.price)}. To make one costs ${eur(H.make)} of wood and parts, paid to the supplier in November. The lamps are delivered on 10 December, and the hotel pays 60 days later. The rest of the year goes on as usual: ${MONTHS.map((m, i) => `${eur(usual[i])} at the end of ${m.name}`).join(", ")}.`,
    question: "How much does this order earn, before the other costs of the shop? If we accept it as it is, how much is in the bank at the end of November, and at the end of December?",
    fields: [
      money("earn", "The order earns", hotelProfit), money("november", "End of November", novHotel), money("december", "End of December", decHotel),
      { key: "choice", type: "choice", label: "The owner says: “It is our best order of the year.” What do you add?", options: ["The money comes in February, after the bills", "The hotel will probably never pay", "The price is too low, so we lose money on each lamp"], expected: 0 },
    ],
    hints: [`One lamp earns ${eur(H.price)} − ${eur(H.make)}.`, `In November, ${H.lamps} × ${eur(H.make)} leave the account.`, "10 December + 60 days: does the hotel pay before the end of the year?"],
    steps: [
      `Earned: ${H.lamps} × (${eur(H.price)} − ${eur(H.make)}) = ${eur(hotelProfit)}`,
      `Wood and parts: ${H.lamps} × ${eur(H.make)} = ${eur(wood)}`,
      `November: ${eur(usual[1])} − ${eur(wood)} = ${eur(novHotel)}`,
      `December: ${eur(usual[2])} − ${eur(wood)} = ${eur(decHotel)}. The ${eur(order)} of the hotel arrive around 8 February.`,
    ],
    takeaway: "An order that earns money can close a shop. Ask two questions: how much, and when?",
  }),
  "mission.winter.adverts@1": () => ({
    ...base,
    id: "mission.winter.adverts@1",
    context: `You also want to advertise for Christmas: ${eur(A.spend)} in November. You expect ${A.lamps} more lamps sold in December at ${eur(A.price)}, paid at once by the customers. One lamp costs ${eur(A.make)} to make, paid in November, and ${eur(A.parcel)} for the parcel, paid in December. With the hotel, the account would show ${eur(novHotel)} at the end of November and ${eur(decHotel)} at the end of December.`,
    question: "What do the adverts earn, once everything is paid? How much must be paid for them in November? With the two projects, how much is in the bank at the end of November, and at the end of December?",
    fields: [
      money("earn", "The adverts earn", adsProfit), money("need", "To pay in November", before), money("november", "End of November, with both", novBoth), money("december", "End of December, with both", decBoth),
      { key: "choice", type: "choice", label: "Which sentence is right?", options: ["The adverts lose money: we must not do them", "December is above zero, so there is no problem", "Both projects earn money, and together they stop the shop in November"], expected: 2 },
    ],
    hints: [`One lamp leaves ${eur(A.price)} − ${eur(A.make)} − ${eur(A.parcel)}. Then take away the adverts.`, `In November: the adverts, and ${A.lamps} lamps to make.`, `In December: ${A.lamps} × ${eur(A.price)} come in, and ${A.lamps} × ${eur(A.parcel)} go out.`],
    steps: [
      `Earned: ${A.lamps} × ${eur(A.price - A.make - A.parcel)} − ${eur(A.spend)} = ${eur(adsProfit)}`,
      `In November: ${eur(A.spend)} + ${A.lamps} × ${eur(A.make)} = ${eur(before)}`,
      `End of November: ${eur(novHotel)} − ${eur(before)} = ${eur(novBoth)}`,
      `End of December: ${eur(decHotel)} − ${eur(before)} + ${eur(sales)} − ${eur(parcels)} = ${eur(decBoth)}`,
      `Below zero, the bank refuses the payments: the wood, or the salaries. The good December never comes.`,
    ],
    takeaway: "Before you ask for a budget, find the day when it leaves the account and the day when it comes back. The finance team looks at this first.",
  }),
  "mission.winter.help@1": () => ({
    ...base,
    id: "mission.winter.help@1",
    context: `You make some calls. The hotel accepts to pay ${X.deposit}% of its ${eur(order)} in November. The supplier accepts to wait until December for the wood of the hotel, ${eur(wood)}. The bank can lend for one month, at ${X.rate}% a year. The owner never wants less than ${eur(X.floor)} in the account. Without help, it would show ${eur(novBoth)} at the end of November and ${eur(decBoth)} at the end of December.`,
    question: `With the hotel and the supplier, how much is in the bank at the end of November? How much must be borrowed to keep ${eur(X.floor)}, and what does one month cost? Last, the bad case: the adverts bring only half of the lamps sold. Once the loan and its interest are paid back, how much is left at the end of December?`,
    fields: [
      money("november", "End of November, with their help", novHelp), money("borrow", "To borrow", borrow), money("interest", "Interest for one month", interest), money("half", "End of December, in the bad case", decHalf),
      { key: "choice", type: "choice", label: `To halve the adverts would also fill the hole, and give up ${eur(adsProfit / 2)}. What do you propose?`, options: ["Refuse the hotel, which pays too late", "The two calls and a small loan", "Do everything, and hope that November goes well"], expected: 1 },
    ],
    hints: [`Both helps add to November: ${eur(deposit)} and ${eur(wood)}.`, `A year of interest is ${X.rate}% of the loan. One month is a twelfth of it.`, `In December, the deposit of the hotel is there, and the wood is paid: ${eur(decBoth)} + ${eur(deposit)}. In the bad case, ${A.lamps / 2} lamps are not sold: neither their price nor their parcel.`],
    steps: [
      `November: ${eur(novBoth)} + ${eur(deposit)} + ${eur(wood)} = ${eur(novHelp)}`,
      `To borrow: from ${eur(novHelp)} up to ${eur(X.floor)}, so ${eur(borrow)}`,
      `Interest: ${eur(borrow)} × ${X.rate}% ÷ 12 = ${eur(interest)}`,
      `December, as planned: ${eur(decBoth)} + ${eur(deposit)} = ${eur(decHelp)}`,
      `Bad case: ${eur(decHelp)} − ${A.lamps / 2} × (${eur(A.price)} − ${eur(A.parcel)}) − ${eur(interest)} = ${eur(decHalf)}. The loan can be paid back, and ${A.lamps / 2} lamps are still in stock.`,
    ],
    takeaway: "Two phone calls did more than the bank. Ask customers and suppliers first, then borrow the rest, and show the bad case before anybody asks.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.winter." + id, version: 1 }, skillOf });
const CASH = "budget.cash.apply", SAFE = "budget.cash.interpret", UE = "finance.unit-economics.apply", CASE = "budget.scenario.apply";

export const MISSIONS = [
  {
    id: "mission.winter",
    kind: "mission",
    chapter: "budgeting",
    title: "Mission: Good orders, empty account",
    summary: "A hotel wants 300 lamps, and you want adverts for Christmas. Both earn money, and the bank account cannot pay for them. Find the hole, fill it, and convince the owner.",
    minutes: 45,
    keywords: "cash flow treasury liquidity working capital loan bank credit deposit payment terms budget christmas forecast trésorerie bfr acompte",
    prerequisites: ["bud.cash", "bud.balance"],
    brief: [
      "Harbor & Pine is a fictional shop. The end of the year looks very good. A hotel sends the largest order of the year, and your plan for Christmas adverts earns money too.",
      "The owner does the accounts in the evening, and calls you: “I would like to say yes to everything. But I am afraid of November. Can we pay for all this?”",
      "Step 1 finds the lowest point of the account. Step 2 adds the hotel. Step 3 adds the adverts. Step 4 fills the hole and tries the bad case. Then you write to the owner. You need no code.",
    ],
    dossier: {
      caption: "What you know on 1 October",
      columns: ["Fact", "Value"],
      rows: [["In the bank", eur(START)], ["The hotel", `${H.lamps} lamps at ${eur(H.price)}, paid 60 days after 10 December`], ["The adverts", `${eur(A.spend)} in November`], ["The account must never show less than", eur(X.floor)], ["A loan", `${X.rate}% a year, for one month`], ["VAT", "Left out of all the figures"]],
    },
    exercises: [
      step("usual", 1, "Where is the lowest point?", { october: CASH, november: CASH, december: CASH, choice: SAFE }),
      step("hotel", 2, "The largest order of the year", { earn: UE, november: CASH, december: CASH, choice: SAFE }),
      step("adverts", 3, "And your Christmas adverts", { earn: UE, need: CASH, november: CASH, december: CASH, choice: SAFE }),
      step("help", 4, "Fill the hole, then try the bad case", { november: CASH, borrow: CASH, interest: "math.percentage.apply", half: CASE, choice: SAFE }),
    ],
    recommendation: {
      prompt: [
        "Write to the owner. Can we say yes to both? Begin with the answer.",
        "Show the hole: how large, and when.",
        "Say what fills it, who does what, and before which day.",
        "Give the bad case, and the sign that would make you stop.",
      ],
      limit: 200,
      criteria: [
        "Answers in the first sentence.",
        "Gives the hole of November with its figure.",
        "Says why it exists: the payments come before the receipts.",
        "Uses the deposit and the supplier before the loan.",
        "Gives the cost of the loan.",
        "Shows the bad case, with half of the sales.",
        "Asks for a written agreement from the hotel and the supplier before paying anything.",
        "Says when to look again, and what would stop the adverts.",
      ],
      modelAnswer: [
        "Yes to both, if the hotel and the supplier sign this week.",
        `Without help, the account would show ${eur(novBoth)} at the end of November. Both projects earn money, ${eur(hotelProfit)} and ${eur(adsProfit)}, but we pay the wood and the adverts before anybody pays us.`,
        `The hotel agrees to pay half now, ${eur(deposit)}. The supplier agrees to wait until December for ${eur(wood)}. We borrow the last ${eur(borrow)} for one month: it costs ${eur(interest)}.`,
        `If the adverts bring only half of the sales, we pay everything back and still have ${eur(decHalf)} on 31 December.`,
        "I will not order the wood or the adverts before the two agreements are written. I start with a quarter of the adverts, and I look at the account and the orders every Friday. If the orders are under half of the plan after two weeks, I stop the rest and we make fewer lamps.",
      ],
      alternatives: [
        `Halve the adverts and the lamps: no loan is needed, and we give up ${eur(adsProfit / 2)} of profit.`,
        "Ask the hotel to take the lamps in two deliveries: the first one paid before the wood of the second.",
        "Sell the invoice of the hotel to a company that pays at once. It is quick, and often dearer than this loan.",
      ],
    },
    professional: "Finance people do not say no to marketing. They say no to a surprise. Bring the month, the hole and the way to fill it, and the talk changes.",
  },
];
