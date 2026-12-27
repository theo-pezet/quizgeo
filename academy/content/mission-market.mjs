// Mission — The marketplace wants all our products. The trial sold 400 things
// and left €2,500. One product loses money, and some sales only changed place.
// No code. Every figure is calculated again independently in market-mission.test.mjs.
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

export const TRIAL = Object.freeze({ part: 15, month: 55, months: 2 });
export const GOODS = Object.freeze({
  lamp: Object.freeze({ name: "Floor lamp", price: 90, cost: 50, sold: 60, ads: 300, before: 100, during: 75, own: 36 }),
  shelf: Object.freeze({ name: "Shelf", price: 60, cost: 34, sold: 100, ads: 200, before: 60, during: 47, own: 24 }),
  box: Object.freeze({ name: "Small box", price: 20, cost: 14, sold: 240, ads: 900, before: 40, during: 38, own: 4 }),
});
export const OTHERS = Object.freeze({ before: 800, during: 760 });
const G = GOODS, list = Object.values(G);
const fee = (g) => r2((g.price * TRIAL.part) / 100), left = (g) => r2(g.price - fee(g) - g.cost), result = (g) => r2(g.sold * left(g) - g.ads);
const sold = list.reduce((sum, g) => sum + g.sold, 0), rent = TRIAL.month * TRIAL.months;
const total = r2(list.reduce((sum, g) => sum + result(g), 0) - rent);
const season = OTHERS.during / OTHERS.before, moved = (g) => r2(g.before * season - g.during), lost = (g) => r2(moved(g) * g.own);
const gone = lost(G.lamp) + lost(G.shelf) + lost(G.box), added = r2(total - gone);
const plan = r2(result(G.lamp) - lost(G.lamp) + result(G.shelf) - lost(G.shelf) - rent), year = plan * 6;
const spare = r2((result(G.lamp) - lost(G.lamp)) / G.lamp.sold), limit = r2(TRIAL.part + (100 * spare) / G.lamp.price);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const base = { data: [], raw: {} };
const trade = `The marketplace takes ${TRIAL.part}% of the price`;

export const STEPS = {
  "mission.market.sale@1": () => ({
    ...base,
    id: "mission.market.sale@1",
    context: `Three products were tried for two months. ${trade}. The cost holds the product, its box and its delivery. All the amounts are without VAT.`,
    table: { caption: "One sale on the marketplace", columns: ["Product", "Price", "Cost", "Sold in two months"], rows: list.map((g) => [g.name, eur(g.price), eur(g.cost), n0(g.sold)]) },
    question: "What does one sale of each product leave, after the commission and the cost?",
    fields: [
      money("lamp", "One floor lamp", left(G.lamp)), money("shelf", "One shelf", left(G.shelf)), money("box", "One small box", left(G.box)),
      { key: "choice", type: "choice", label: `The message says: “${sold} sales in two months!” What does this figure hide?`, options: ["Most are small boxes, which leave little", "The shop also sells on its own site", "The commission, which is paid only by large shops", "The number of people who saw the products"], expected: 0 },
    ],
    hints: [`The commission is ${TRIAL.part}% of the price, and not of what is left.`, `Floor lamp: ${eur(G.lamp.price)} × ${TRIAL.part}% = ${eur(fee(G.lamp))} of commission.`, "One sale = price − commission − cost."],
    steps: [
      ...list.map((g) => `${g.name}: ${eur(g.price)} − ${eur(fee(g))} − ${eur(g.cost)} = ${eur(left(g))}`),
      `${G.box.sold} of the ${sold} sales are small boxes: ${r2((100 * G.box.sold) / sold)}%. One floor lamp leaves almost as much as nine boxes.`,
    ],
    takeaway: "A number of sales adds a lamp and a box as if they were the same thing. Ask what each sale leaves before you are happy with the total.",
  }),
  "mission.market.trial@1": () => ({
    ...base,
    id: "mission.market.trial@1",
    context: `To be seen on the marketplace, the shop also paid for adverts there. The subscription is ${eur(TRIAL.month)} a month, for all the products together, during ${TRIAL.months} months.`,
    table: { caption: "The two months of the trial", columns: ["Product", "Sold", "One sale leaves", "Adverts there"], rows: list.map((g) => [g.name, n0(g.sold), eur(left(g)), eur(g.ads)]) },
    question: "What did each product bring, after its adverts? What did the whole trial bring, after the subscription? If an amount is below zero, write a minus sign.",
    fields: [
      money("lamp", "The floor lamps", result(G.lamp)), money("shelf", "The shelves", result(G.shelf)), money("box", "The small boxes", result(G.box)), money("total", "The whole trial", total),
      { key: "choice", type: "choice", label: `Each small box leaves ${eur(left(G.box))}. Why do the boxes lose money?`, options: ["Too few of them were sold", "One sale costs more in adverts than it leaves", "The subscription is paid by the small boxes only", "Their price is lower than their cost"], expected: 1 },
    ],
    hints: ["For each product: number sold × what one sale leaves, minus its adverts.", `The subscription is paid once for all: ${TRIAL.months} × ${eur(TRIAL.month)}. Take it away at the end only.`, `Small boxes: ${G.box.sold} × ${eur(left(G.box))} = ${eur(G.box.sold * left(G.box))}, and the adverts cost ${eur(G.box.ads)}.`],
    steps: [
      ...list.map((g) => `${g.name}: ${g.sold} × ${eur(left(g))} − ${eur(g.ads)} = ${eur(result(g))}`),
      `The trial: ${eur(result(G.lamp))} + ${eur(result(G.shelf))} − ${eur(-result(G.box))} − ${eur(rent)} = ${eur(total)}`,
      `For one box, the adverts cost ${eur(G.box.ads)} ÷ ${G.box.sold} = ${eur(G.box.ads / G.box.sold)}, and the sale leaves ${eur(left(G.box))}. Selling more boxes in this way loses more.`,
    ],
    takeaway: "A good total can hide one product that loses money. Look line by line before you say “it works, let us do it with everything”.",
  }),
  "mission.market.moved@1": () => ({
    ...base,
    id: "mission.market.moved@1",
    context: `During the trial, our own site sold fewer of these three products. But it was also a quieter season: the products that are not on the marketplace went from ${OTHERS.before} to ${OTHERS.during} sales. We suppose that the three would have moved in the same way without the trial.`,
    table: { caption: "Sales on our own site, two months before and two months during the trial", columns: ["Product", "Before", "During", "One sale leaves"], rows: list.map((g) => [g.name, n0(g.before), n0(g.during), eur(g.own)]) },
    question: `How many floor lamps and shelves only changed place? What would these sales have left on our site? The trial brought ${eur(total)}: how much did it really add?`,
    fields: [
      count("lamps", "Floor lamps that changed place", moved(G.lamp)), count("shelves", "Shelves that changed place", moved(G.shelf)), money("lost", "Left on our site by these sales", gone), money("added", "Really added by the trial", added),
      { key: "choice", type: "choice", label: "Why do we look at the products that are not on the marketplace?", options: ["To choose the next products of the trial", "To sell more of them on our own site", "To know what the season did alone", "To check that nobody made a mistake"], expected: 2 },
    ],
    hints: [`The season: ${OTHERS.during} ÷ ${OTHERS.before} = ${r2(100 * season)}%. Our site would have kept this part of its sales.`, `Floor lamps without the trial: ${G.lamp.before} × ${r2(100 * season)}% = ${r2(G.lamp.before * season)}. There were ${G.lamp.during}.`, "Multiply the sales that changed place by what each one leaves on our own site, then take the total away from the result of the trial."],
    steps: [
      `The season: ${OTHERS.during} ÷ ${OTHERS.before} = ${r2(100 * season)}%`,
      ...list.map((g) => `${g.name}: ${g.before} × ${r2(100 * season)}% − ${g.during} = ${moved(g)} changed place`),
      `On our site, they would have left ${moved(G.lamp)} × ${eur(G.lamp.own)} + ${moved(G.shelf)} × ${eur(G.shelf.own)} = ${eur(gone)}`,
      `Really added: ${eur(total)} − ${eur(gone)} = ${eur(added)}`,
      "These are small numbers. Ten shelves more or less can be luck: read the order of size, and look again after a longer time.",
    ],
    takeaway: "Before and after is not enough, as the season moves too. Something that did not change place tells you what would have happened anyway.",
  }),
  "mission.market.plan@1": () => ({
    ...base,
    id: "mission.market.plan@1",
    context: `Another plan: keep the floor lamp and the shelf there, and take the small box away. In two months, after the sales that changed place, the lamps added ${eur(result(G.lamp) - lost(G.lamp))} and the shelves ${eur(result(G.shelf) - lost(G.shelf))}. The subscription stays at ${eur(rent)} for two months. The contract also says that the commission can change, with 30 days of notice.`,
    question: `What does this plan add in two months? And in a year, if every two months are the same? For the floor lamp alone, with the same sales, from which commission does it add nothing?`,
    fields: [
      money("two", "The plan, in two months", plan), money("year", "The plan, in a year", year), { key: "limit", label: "Commission where the lamp adds nothing (%)", unit: "%", expected: limit, decimals: 2 },
      { key: "choice", type: "choice", label: "What does this plan leave out?", options: ["The adverts on the marketplace", "The sales that only changed place, from our own site", "The subscription of the marketplace", "The second orders: these customers are not ours"], expected: 3 },
    ],
    hints: ["Add the lamps and the shelves, then take the subscription away.", "There are six times two months in a year.", `One lamp adds ${eur(result(G.lamp) - lost(G.lamp))} ÷ ${G.lamp.sold} = ${eur(spare)}. Which part of ${eur(G.lamp.price)} is it? Add it to the ${TRIAL.part}% of today.`],
    steps: [
      `Two months: ${eur(result(G.lamp) - lost(G.lamp))} + ${eur(result(G.shelf) - lost(G.shelf))} − ${eur(rent)} = ${eur(plan)}`,
      `A year: ${eur(plan)} × 6 = ${eur(year)}`,
      `One lamp adds ${eur(result(G.lamp) - lost(G.lamp))} ÷ ${G.lamp.sold} = ${eur(spare)}, and ${eur(spare)} ÷ ${eur(G.lamp.price)} = ${r2((100 * spare) / G.lamp.price)}%`,
      `The limit: ${TRIAL.part}% + ${r2((100 * spare) / G.lamp.price)}% = ${limit}%`,
      `The plan adds ${eur(plan)}, and the trial with the boxes ${eur(added)}: one product less, and ${eur(plan - added)} more.`,
    ],
    takeaway: "Know your limit before the other side changes the price. With this figure in your pocket, you know when to discuss, and when to leave.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.market." + id, version: 1 }, skillOf });
const APPLY = "acquisition.resale.apply", JUDGE = "acquisition.resale.interpret", UE = "finance.unit-economics.apply", INC = "acquisition.incrementality.apply";

export const MISSIONS = [
  {
    id: "mission.market",
    kind: "mission",
    chapter: "acquisition",
    title: "Mission: The marketplace wants all our products",
    summary: "The trial sold 400 things in two months, and the marketplace asks for the whole catalogue. Find what each product leaves, which sales are really new, then answer.",
    minutes: 45,
    keywords: "marketplace amazon etsy commission catalogue channel cannibalisation cannibalization difference in differences trial negotiation reseller",
    prerequisites: ["acq.resale", "acq.incrementality"],
    brief: [
      "Harbor & Pine is a fictional shop. For two months, it has tried to sell three products on a large marketplace: a floor lamp, a shelf and a small box.",
      `The person from the marketplace writes: “${sold} sales in two months! Shops that bring their whole catalogue sell three times more. Shall we start on Monday?” The owner likes the figure, and asks you: “Shall we put everything there?”`,
      "Step 1 looks at one sale. Step 2 counts the trial, product by product. Step 3 looks at our own site. Step 4 prepares another plan. Then you write to the owner. You need no code.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["The trial", `${TRIAL.months} months, 3 products`], ["Commission", `${TRIAL.part}% of the price`], ["Subscription", `${eur(TRIAL.month)} a month`], ["Sales on the marketplace", n0(sold)], ["Adverts paid there", eur(list.reduce((sum, g) => sum + g.ads, 0))], ["Address of the customers", "Kept by the marketplace"], ["The commission can change", "With 30 days of notice"]],
    },
    exercises: [
      step("sale", 1, "What one sale leaves", { lamp: APPLY, shelf: APPLY, box: APPLY, choice: JUDGE }),
      step("trial", 2, "The trial, product by product", { lamp: UE, shelf: UE, box: UE, total: UE, choice: "finance.unit-economics.interpret" }),
      step("moved", 3, "The sales that are really new", { lamps: INC, shelves: INC, lost: APPLY, added: INC, choice: "acquisition.incrementality.interpret" }),
      step("plan", 4, "Another plan, and its limit", { two: APPLY, year: UE, limit: APPLY, choice: JUDGE }),
    ],
    recommendation: {
      prompt: [
        "Should the shop put its whole catalogue on the marketplace? Answer first.",
        "What do you keep there, what do you take away, and what does it add?",
        `“${sold} sales in two months.” What is right in this sentence, and what is missing?`,
        "What do you ask of the marketplace, and when do you look at the figures again?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Counts in euros, and not in number of sales.",
        "Names the product that loses money, and says why.",
        "Takes away the sales that only changed place.",
        "Does not trust “three times more” without a proof.",
        "Gives a limit for the commission.",
        "Says that the customers of the marketplace are not ours.",
        "Admits that two months and small numbers can be partly luck.",
      ],
      modelAnswer: [
        "No, not everything. Let us keep the floor lamp and the shelf there, and take the small box away.",
        `The ${sold} sales are real, and ${G.box.sold} of them are small boxes. Each box leaves ${eur(left(G.box))} and costs ${eur(G.box.ads / G.box.sold)} in adverts: we lost ${eur(-result(G.box))} on them.`,
        `The trial brought ${eur(total)}. But about ${moved(G.lamp)} lamps and ${moved(G.shelf)} shelves would have been sold on our own site, for ${eur(gone)}. So it really added ${eur(added)}.`,
        `Without the box, the same two months would have added ${eur(plan)}, or about ${eur(year)} in a year.`,
        "“Three times more” may be true for other shops. It speaks of sales, and not of what is left. We can try two more products, chosen because they leave enough.",
        `The marketplace can change its commission with 30 days of notice. Above ${Math.floor(limit)}%, the lamp adds nothing, and we should leave. I would also ask if we may put a card with our address in the parcels.`,
        "These numbers are small. I will count again in four months.",
      ],
      alternatives: [
        "Keep the small box there without adverts: each sale leaves a little, and few people will see it.",
        "Sell a model on the marketplace that our site does not have. Then no sale can change place.",
        "Stop, and spend the same time on our own site, where each customer can come back without a commission.",
      ],
    },
    professional: "When somebody shows you a number of sales, ask three things: what does one leave, which ones are new, and who keeps the customer?",
  },
];
