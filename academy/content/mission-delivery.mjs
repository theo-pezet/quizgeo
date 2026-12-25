// Mission — The delivery question. Steps 1 and 4 of the delivery case: a few
// orders by hand, then a decision with the figures of the Python project
// (python/content/harbor-delivery.mjs) and of the ATLAS page (Module 9).
// Everything needed is shown here: the mission also works on its own.
// Every figure is calculated again independently in delivery-case.test.mjs.
import { DELIVERY_ROWS } from "../python/content/harbor-delivery.mjs";

const r2 = (x) => Math.round(x * 100) / 100;
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const row = (limit) => DELIVERY_ROWS.find((r) => r.limit === limit);
const est = (limit, leave) => r2(row(limit).result - (row(limit).new_result * leave) / 100);

export const ORDERS = Object.freeze({
  lamp: { name: "1 oak lamp", products: 24, cost: 11, shipping: 8 },
  shelves: { name: "2 pine shelves", products: 70, cost: 38, shipping: 12 },
  table: { name: "1 Harbor table", products: 120, cost: 78, shipping: 45 },
  mixed: { name: "1 Harbor table and 2 oak lamps", products: 168, cost: 100, shipping: 45 },
});
const pays = (o, limit) => o.products + (o.products < limit ? 5 : 0);
export const brings = (o, limit) => r2(pays(o, limit) * 0.98 - o.cost - o.shipping);
const O = ORDERS;
const now = (k) => brings(O[k], 50);
const then = (k) => brings(O[k], 130);
const line = (k, limit) => `${O[k].name}: the customer pays ${eur(pays(O[k], limit))}, so the fee is ${eur(r2(pays(O[k], limit) * 0.02))}. ${eur(pays(O[k], limit))} − ${eur(O[k].cost)} − ${eur(O[k].shipping)} − ${eur(r2(pays(O[k], limit) * 0.02))} = ${eur(brings(O[k], limit))}`;

const RULES = "Rules of the shop: the customer pays the products, plus €5 of delivery if the products cost less than the limit. The shop pays the products, one parcel, and a payment fee of 2% of everything the customer pays.";
const ordersTable = {
  caption: "Four orders of Harbor & Pine (euros)",
  columns: ["Order", "Products: price", "Products: cost for the shop", "Parcel: cost for the shop"],
  rows: Object.values(O).map((o) => [o.name, eur(o.products), eur(o.cost), eur(o.shipping)]),
};
const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.delivery.today@1": () => ({
    ...base,
    id: "mission.delivery.today@1",
    context: `${RULES} Today, delivery is free from €50 of products.`,
    table: ordersTable,
    question: "What does each order bring to the shop today, once everything is paid? A loss is negative.",
    fields: [money("lamp", "1 lamp", now("lamp")), money("shelves", "2 shelves", now("shelves")), money("table", "1 table", now("table")), money("mixed", "1 table and 2 lamps", now("mixed"))],
    hints: ["Start with what the customer pays. Only one of the four orders is below €50.", "Result = paid by the customer − product cost − parcel − 2% of what the customer paid.", `The lamp: the customer pays €24 + €5 = €29. €29 − €11 − €8 − €0.58 = ${eur(now("lamp"))}.`],
    steps: ["lamp", "shelves", "table", "mixed"].map((k) => line(k, 50)),
    takeaway: "The table has the highest price but a single table loses money: its parcel costs €45, and delivery is free for the customer, not for the shop. Two lamps in the same parcel change the result.",
  }),
  "mission.delivery.limit@1": () => ({
    ...base,
    id: "mission.delivery.limit@1",
    context: `${RULES} The shop thinks of a new limit: free delivery from €130 of products.`,
    table: ordersTable,
    question: "With the €130 limit, what do the two shelves and the table bring? And which orders change nothing for the shop?",
    fields: [
      money("shelves", "2 shelves", then("shelves")),
      money("table", "1 table", then("table")),
      { key: "choice", type: "choice", label: "Orders with the same result as today", options: ["The table and 2 lamps only", "The lamp, and the table with 2 lamps", "None of them"], expected: 1 },
    ],
    hints: ["An order changes only if its products cost at least €50 and less than €130.", "The customer pays €5 more, and the bank keeps 2% of these €5.", `Each order that starts paying brings €5 − €0.10 = €4.90 more. The shelves: ${eur(now("shelves"))} + €4.90.`],
    steps: [line("shelves", 130), line("table", 130), "The lamp already paid delivery. The table with 2 lamps (€168) is still above the limit. Both keep the same result."],
    takeaway: "The new limit brings €4.90 per order that starts paying. It does not repair the table, which still loses 50 cents.",
  }),
  "mission.delivery.leave@1": () => ({
    ...base,
    id: "mission.delivery.leave@1",
    context: `Some customers will not accept to pay delivery. Ten customers each want two shelves (today: ${eur(now("shelves"))} per order; with the new limit: ${eur(then("shelves"))}). Ten others each want one table (today: −€5.40; with the new limit: −€0.50).`,
    question: "How many of the ten shelf customers must stay, at least, for the shop to earn as much as today with them? And what happens if all ten table customers leave?",
    fields: [
      money("today", "The ten shelf orders today", r2(10 * now("shelves"))),
      { key: "stay", label: "Shelf customers who must stay", unit: "", expected: Math.ceil((10 * now("shelves")) / then("shelves")), decimals: 0 },
      { key: "choice", type: "choice", label: "If the ten table customers leave", options: ["The shop earns €1,200 less", "The shop earns €54 less than today", "The shop earns €54 more than today"], expected: 2 },
    ],
    hints: ["Compare totals: ten orders today, and some orders with the new result.", `Divide today's total by ${eur(then("shelves"))}. You cannot keep a part of a customer: round up.`, `10 × ${eur(now("shelves"))} = ${eur(r2(10 * now("shelves")))}. ${eur(r2(10 * now("shelves")))} ÷ ${eur(then("shelves"))} = 7.9.`],
    steps: [
      `Today: 10 × ${eur(now("shelves"))} = ${eur(r2(10 * now("shelves")))}`,
      `${eur(r2(10 * now("shelves")))} ÷ ${eur(then("shelves"))} = 7.9, so 8 customers must stay. With 7, the shop earns ${eur(r2(7 * then("shelves")))}; with 8, ${eur(r2(8 * then("shelves")))}.`,
      "Tables: today, 10 × −€5.40 = −€54. Without these orders, the result is €0, so €54 more. Sales go down by €1,200, and the shop earns more.",
    ],
    takeaway: "Losing a customer costs what the order brings, not what it sells. That is why you need the detail of the orders, not only an average.",
  }),
  "mission.delivery.compare@1": () => ({
    ...base,
    id: "mission.delivery.compare@1",
    context: "Here are all 120 orders of the shop, calculated for three limits. “New orders” are the orders that would start paying delivery. If you did the Python project, these are the figures of your limits.json.",
    table: {
      caption: "The 120 orders with three limits",
      columns: ["Limit", "Result if every customer stays", "New orders that pay delivery", "What these new orders bring"],
      rows: [50, 130, 200].map((limit) => [`€${limit}${limit === 50 ? ", today" : ""}`, eur(row(limit).result), String(row(limit).new_orders), eur(row(limit).new_result)]),
    },
    question: "Suppose that 40% of the customers who start paying leave, and take away 40% of what the new orders bring. What is the result with each new limit? What should the shop choose then?",
    fields: [
      money("m130", "Free from €130, 40% leave", est(130, 40)),
      money("m200", "Free from €200, 40% leave", est(200, 40)),
      { key: "choice", type: "choice", label: "Best limit if 40% leave", options: ["€50, as today", "€130", "€200"], expected: 1 },
    ],
    hints: ["Remove 40% of the last column from the result.", "Result − what the new orders bring × 0.40.", `€130: ${eur(row(130).result)} − ${eur(row(130).new_result)} × 0.40 = ${eur(est(130, 40))}.`],
    steps: [
      `€130: ${eur(row(130).result)} − ${eur(row(130).new_result)} × 0.40 = ${eur(est(130, 40))}`,
      `€200: ${eur(row(200).result)} − ${eur(row(200).new_result)} × 0.40 = ${eur(est(200, 40))}`,
      `€130 is the best of the three: ${eur(r2(est(130, 40) - row(50).result))} more than today (${eur(row(50).result)}).`,
      `Other shares give other answers. If 10% leave, €200 is best (${eur(est(200, 10))}). If 90% leave, today's rule is best: €130 would bring ${eur(est(130, 90))}.`,
    ],
    takeaway: "The best rule depends on something you do not know yet: how many customers will leave. Say from which value the decision changes, then go and measure it.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.delivery." + id, version: 1 }, skillOf });
const CM = "finance.contribution-margin.apply", UE = "finance.unit-economics.apply", JUDGE = "finance.unit-economics.interpret";

export const MISSIONS = [
  {
    id: "mission.delivery",
    kind: "mission",
    chapter: "business",
    title: "Mission: The delivery question",
    summary: "Harbor & Pine offers free delivery from €50. Is it the right limit? Four calculations, then your advice.",
    minutes: 45,
    prerequisites: ["fin.contribution", "fin.month"],
    brief: [
      "Harbor & Pine is a fictional shop that sells wooden furniture and lamps. Today, delivery costs the customer €5, and nothing from €50 of products. The owner asks you one question: “Is €50 the right limit?”",
      "Steps 1 to 3 look at a few orders by hand. You see where the money goes, and what happens when a customer leaves. Step 4 uses all 120 orders of the shop. Then you write your advice.",
      "This mission is part of a case that you can follow through the three labs: calculate all the orders in Python, then build the page that helps the owner decide in ATLAS. You will find it in Missions. The mission also works on its own.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Delivery paid by the customer below the limit", "€5"], ["Limit today", "€50 of products"], ["Payment fee", "2% of everything the customer pays"], ["Parcel of a table", "€45"], ["Parcel of a lamp / of shelves", "€8 / €12"], ["Orders studied", "120"]],
    },
    exercises: [
      step("today", 1, "Four orders today", { lamp: CM, shelves: CM, table: CM, mixed: CM }),
      step("limit", 2, "A new limit", { shelves: CM, table: CM, choice: JUDGE }),
      step("leave", 3, "Who can leave?", { today: UE, stay: UE, choice: JUDGE }),
      step("compare", 4, "All the orders", { m130: UE, m200: UE, choice: JUDGE }),
    ],
    recommendation: {
      prompt: [
        "Which limit do you advise, and what would it bring? Give the figures you rely on.",
        "From which share of departures would you change your mind?",
        "What do you say about the table?",
        "What should the shop measure, for how long, before it keeps the new rule?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Compares the new result with today's, in euros.",
        "Gives a result with departures, not only the one where everybody stays.",
        "Says from which share of departures the advice changes.",
        "Explains that a single table loses money with every limit, and proposes something for it.",
        "Says what the calculation supposes: the customers who leave are like the others.",
        "Proposes a test with a duration, and the figure to watch.",
        "Can be read by a shop owner in two minutes.",
      ],
      modelAnswer: [
        `Try free delivery from €130 instead of €50, for two months. On our last 120 orders, it would have brought ${eur(row(130).result)} instead of ${eur(row(50).result)}: ${eur(r2(row(130).result - row(50).result))} more, if every customer had stayed.`,
        `Some will leave. Even if 40% of the customers who start paying leave, the result is ${eur(est(130, 40))}, still above today. The change costs money only if more than three quarters of them leave.`,
        `€200 looks a little better (${eur(row(200).result)}), but only if almost everybody stays. From about 20% of departures, €130 wins. It is the safer choice.`,
        "The limit does not solve the table. Sold alone, it loses €5.40 today and €0.50 with the new rule, because its parcel costs €45. I suggest a separate delivery price for tables, or a higher price.",
        "My calculation supposes that the customers who leave are like those who stay. If the customers who buy two shelves leave first, we earn less. During the test, count the orders between €50 and €130 each week, and compare their number with today's.",
      ],
      alternatives: [
        "Keep €50 and act on the table only (its price, or its own delivery fee): the table explains all the losses, and no other customer notices anything.",
        "Choose €75: fewer customers are concerned (9 orders), so the risk is small. The gain is small too: €44.10 if everybody stays.",
        "Test €200 first, because it has the best result when few customers leave. This is defensible if the shop goes back quickly when orders fall.",
      ],
    },
    professional: "Free delivery is one of the most common decisions of an online shop. Showing from which point the answer changes helps an owner more than giving one certain number.",
  },
];
