// Mission — The SEO plan. Harbor & Pine again, with the results per order of
// the delivery question. From a search report to a decision: leave the brand
// out, count orders and not clicks, take away what the ads already bring, and
// give the date when the work is paid back.
// Every figure is calculated again independently in seo-mission.test.mjs.
import { brings, ORDERS } from "./mission-delivery.mjs";

const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });
const pct = (x) => `${r2(x)}%`;

// Ctr: clicks for 100 times the shop is shown, at the position of today and at the target.
export const SEARCH = Object.freeze({
  lamp: { query: "oak desk lamp", shown: 6000, position: 8, ctr: 2, target: 3, then: 10, buy: 2, what: "the lamp", order: brings(ORDERS.lamp, 50) },
  shelves: { query: "pine wall shelves", shown: 9000, position: 11, ctr: 1, target: 5, then: 6, buy: 1.5, what: "the shelves", order: brings(ORDERS.shelves, 50) },
  table: { query: "solid wood dining table", shown: 12000, position: 14, ctr: 0.5, target: 5, then: 6, buy: 0.8, what: "the table", order: brings(ORDERS.table, 50) },
  brand: { query: "harbor and pine", shown: 2400, position: 1, ctr: 40 },
});
export const PLAN = Object.freeze({ adShare: 40, adClick: 0.2, page: 650, monthly: 40, wait: 3, half: 3 });
const Q = SEARCH, P = PLAN;
const clicks = (k) => (Q[k].shown * Q[k].ctr) / 100;
const more = (k, then = Q[k].then) => (Q[k].shown * (then - Q[k].ctr)) / 100;
const worth = (k, visits = more(k)) => r2(((visits * Q[k].buy) / 100) * Q[k].order);
const fresh = (more("shelves") * (100 - P.adShare)) / 100;
const shared = more("shelves") - fresh;
const saved = r2(shared * P.adClick);
const shelves = r2(worth("shelves", fresh) + saved);
const month = r2(worth("lamp") + shelves);
// Months of full gain after n months: nothing, then half, then everything.
const full = (n) => Math.max(0, Math.min(n - P.wait, P.half)) / 2 + Math.max(0, n - P.wait - P.half);
const cost = (n) => 2 * P.page + n * P.monthly;
const result = (n, gain = month) => r2(gain * full(n) - cost(n));
let paid = 1;
while (result(paid) < 0) paid++;
const others = ["lamp", "shelves", "table"];
const total = (keys, f) => keys.reduce((sum, k) => sum + f(k), 0);
const shown = (k) => Q[k].shown;
const ctrAll = r2((100 * total(Object.keys(Q), clicks)) / total(Object.keys(Q), shown));
const ctrNew = r2((100 * total(others, clicks)) / total(others, shown));
const lowLamp = worth("lamp", more("lamp", 6));

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const rate = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const base = { data: [], raw: {} };
const gain = (k) => `${Q[k].what[0].toUpperCase() + Q[k].what.slice(1)}: ${n0(Q[k].shown)} × (${Q[k].then}% − ${Q[k].ctr}%) = ${n0(more(k))} clicks more. ${n0(more(k))} × ${Q[k].buy}% = ${r2((more(k) * Q[k].buy) / 100)} orders. ${r2((more(k) * Q[k].buy) / 100)} × ${eur(Q[k].order)} = ${eur(worth(k))}`;

export const STEPS = {
  "mission.seo.report@1": () => ({
    ...base,
    id: "mission.seo.report@1",
    context: "Here is one month of the shop in a search engine, without the ads. “Shown” counts how many times the shop appeared in the results for these words. The click-through rate (CTR) is clicks ÷ times shown.",
    table: {
      caption: "One month in the search results",
      columns: ["Words searched", "Shown", "Average position", "Clicks"],
      rows: Object.values(Q).map((q) => [q.query, n0(q.shown), String(q.position), n0((q.shown * q.ctr) / 100)]),
    },
    question: "What is the CTR of the four lines together? And without the line with the name of the shop?",
    fields: [
      rate("all", "CTR, all four lines", ctrAll),
      rate("without", "CTR without the name of the shop", ctrNew),
      { key: "choice", type: "choice", label: "What does this report say?", options: ["The shop is easy to find for any new customer", "The clicks come from the best positions, so all is well", "Most clicks come from people who already know the shop", "The table brings the most clicks, as it is shown the most"], expected: 2 },
    ],
    hints: ["Add the clicks, add the times shown, then divide. Do not take the average of the four rates.", "For the second answer, leave out the line “harbor and pine”, in both totals.", `${n0(total(others, clicks))} clicks ÷ ${n0(total(others, shown))} times shown for the three products.`],
    steps: [
      `All lines: ${n0(total(Object.keys(Q), clicks))} ÷ ${n0(total(Object.keys(Q), shown))} = ${pct(ctrAll)}`,
      `Without the name of the shop: ${n0(total(others, clicks))} ÷ ${n0(total(others, shown))} = ${pct(ctrNew)}`,
      `${n0(clicks("brand"))} clicks out of ${n0(total(Object.keys(Q), clicks))} come from people who typed the name of the shop. They were looking for it.`,
    ],
    takeaway: "Always separate the searches with the name of the shop. They grow when the shop is better known, not when its pages rank better, and they hide the rest.",
  }),
  "mission.seo.orders@1": () => ({
    ...base,
    id: "mission.seo.orders@1",
    context: "An agency proposes to improve three pages. It gives the position it aims for: a target, not a promise. The CTR at each position was measured by the shop on its other pages. “Orders for 100 visits” and the result of one order, once the product, the parcel and the payment are paid, come from the shop too.",
    table: {
      caption: "Three pages, today and with the target reached",
      columns: ["Page", "Shown in a month", "CTR today", "CTR at the target", "Orders for 100 visits", "Result of one order"],
      rows: others.map((k) => [Q[k].what[0].toUpperCase() + Q[k].what.slice(1), n0(Q[k].shown), `${Q[k].ctr}%`, `${Q[k].then}% (position ${Q[k].target})`, String(Q[k].buy), eur(Q[k].order)]),
    },
    question: "How much more would each page bring in a month, if it reached its target? A loss is negative.",
    fields: [
      ...others.map((k) => money(k, Q[k].what[0].toUpperCase() + Q[k].what.slice(1), worth(k))),
      { key: "choice", type: "choice", label: "Which page should wait?", options: ["The table: each new order would lose money", "The lamp: it is shown less often than the others", "The shelves: their position is not good enough"], expected: 0 },
    ],
    hints: ["For each page: clicks more, then orders, then euros.", "Clicks more = times shown × (CTR at the target − CTR today).", gain("lamp") + "."],
    steps: others.map(gain).concat("The table gains the most clicks, and it is the only page that loses money: each order of a table costs the shop more than it brings."),
    takeaway: "The words that people search the most are not always the ones that pay. Count until the euros before you choose the pages.",
  }),
  "mission.seo.ads@1": () => ({
    ...base,
    id: "mission.seo.ads@1",
    context: `The shop already pays for ads on “${Q.shelves.query}”, at ${eur(P.adClick)} a click. If the page rises, some people will click on it instead of the ad. The shop expects ${P.adShare}% of the ${n0(more("shelves"))} clicks more to come from there. They bring no new order, but the shop no longer pays for these clicks. As before, 100 visits give ${Q.shelves.buy} orders, and one order brings ${eur(Q.shelves.order)}.`,
    question: "How many of the clicks are really new? What do they bring, what does the shop save on the ads, and what is the page worth in a month?",
    fields: [count("fresh", "Clicks really new", fresh), money("orders", "What the new clicks bring", worth("shelves", fresh)), money("saved", "Saved on the ads", saved), money("total", "The page, in a month", shelves)],
    hints: ["Two groups: the clicks that replace an ad, and the others.", `${P.adShare}% replace an ad. Only the other ${100 - P.adShare}% bring new orders.`, `${n0(fresh)} new clicks, and ${n0(shared)} × ${eur(P.adClick)} saved.`],
    steps: [
      `Really new: ${n0(more("shelves"))} × ${100 - P.adShare}% = ${n0(fresh)} clicks`,
      `${n0(fresh)} × ${Q.shelves.buy}% = ${r2((fresh * Q.shelves.buy) / 100)} orders. ${r2((fresh * Q.shelves.buy) / 100)} × ${eur(Q.shelves.order)} = ${eur(worth("shelves", fresh))}`,
      `Saved: ${n0(shared)} × ${eur(P.adClick)} = ${eur(saved)}`,
      `The page: ${eur(worth("shelves", fresh))} + ${eur(saved)} = ${eur(shelves)}, not the ${eur(worth("shelves"))} of the first calculation`,
    ],
    takeaway: "A click that changes door is not a new customer. Ask what would have happened without the work, as you do for an ad.",
  }),
  "mission.seo.payback@1": () => ({
    ...base,
    id: "mission.seo.payback@1",
    context: `The shop keeps two pages, the lamp and the shelves. With their targets reached, they bring ${eur(month)} a month together. The work costs ${eur(P.page)} for each page, paid at the start, then ${eur(P.monthly)} a month to follow the two pages. A page does not rise in a day: count nothing for months 1 to 3, half of the gain for months 4 to 6, and all of it from month 7.`,
    question: "What is the result of the plan after 12 months, and after 18 months? At the end of which month is it paid back?",
    fields: [money("year", "Result after 12 months", result(12)), money("later", "Result after 18 months", result(18)), count("month", "Paid back at the end of month", paid)],
    hints: ["Result = everything the pages brought − everything paid, from the first day.", `After 12 months: 3 months at half and ${12 - 6} full months, so ${full(12)} times the monthly gain.`, `Costs after 12 months: 2 × ${eur(P.page)} + 12 × ${eur(P.monthly)} = ${eur(cost(12))}.`],
    steps: [
      `12 months: ${full(12)} × ${eur(month)} − ${eur(cost(12))} = ${eur(result(12))}`,
      `18 months: ${full(18)} × ${eur(month)} − ${eur(cost(18))} = ${eur(result(18))}`,
      `From month 7, each month adds ${eur(month)} − ${eur(P.monthly)} = ${eur(r2(month - P.monthly))}. After ${paid - 1} months the result is ${eur(result(paid - 1))}; after ${paid} months, ${eur(result(paid))}.`,
    ],
    takeaway: "The same plan loses money in one year and earns money in a year and a half. Say over which period you count, and how long the shop can wait.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.seo." + id, version: 1 }, skillOf });
const CTR = "acquisition.ctr.apply", UE = "finance.unit-economics.apply", INC = "acquisition.incrementality.apply";

export const MISSIONS = [
  {
    id: "mission.seo",
    kind: "mission",
    chapter: "acquisition",
    title: "Mission: The SEO plan",
    summary: "An agency wants to improve three pages of Harbor & Pine in the search results. Is it worth the price? Four calculations, then your advice.",
    minutes: 50,
    prerequisites: ["fin.month", "acq.funnel", "acq.incrementality"],
    brief: [
      "Harbor & Pine is a fictional shop that sells wooden furniture and lamps. An agency writes to the owner: “Your three best products are too low in the search results. We can improve their pages.” The owner asks you: “Should I pay?”",
      "SEO, search engine optimisation, is the work that helps a page to be found in the results that are not ads. The clicks are free. The work is not.",
      "Step 1 reads the report. Step 2 goes from clicks to euros. Step 3 looks at the ads the shop already pays. Step 4 gives the date when the work is paid back. Then you write your advice.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Price of the work", `${eur(P.page)} a page`], ["To follow the pages", `${eur(P.monthly)} a month`], ["Before a page rises", "About 6 months"], ["Result of one order of the lamp", eur(Q.lamp.order)], ["Result of one order of the shelves", eur(Q.shelves.order)], ["Result of one order of the table", eur(Q.table.order)]],
    },
    exercises: [
      step("report", 1, "Read the report", { all: CTR, without: CTR, choice: "acquisition.funnel.interpret" }),
      step("orders", 2, "From clicks to euros", { lamp: UE, shelves: UE, table: UE, choice: "finance.unit-economics.interpret" }),
      step("ads", 3, "Really new?", { fresh: INC, orders: INC, saved: INC, total: INC }),
      step("payback", 4, "Paid back when?", { year: "finance.break-even.apply", later: "finance.break-even.apply", month: "finance.break-even.apply" }),
    ],
    recommendation: {
      prompt: [
        "Should the owner pay, and for which pages? Give the figures you rely on.",
        "When is the work paid back?",
        "What could make your calculation wrong? Take one risk and give its figure.",
        "What should the shop look at after three and six months, and when should it stop?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence, with the pages chosen.",
        "Explains why the page of the table waits, although its words are the most searched.",
        "Gives the result over a stated period, and the month when the work is paid back.",
        "Counts only the clicks that are really new.",
        "Says that a position is a target: nobody can promise it.",
        "Gives the result if one target is missed.",
        "Names what to follow (searches without the name of the shop, then orders), and a date to decide.",
        "Can be read by a shop owner in two minutes.",
      ],
      modelAnswer: [
        `Yes, for two pages: the lamp and the shelves. Not for the table. Together they can bring about ${eur(month)} a month, and the work costs ${eur(2 * P.page)}, then ${eur(P.monthly)} a month.`,
        `It is slow. After one year the plan is still at ${eur(result(12))}. It is paid back in month ${paid}, and brings ${eur(result(18))} after 18 months. If the shop needs this money within a year, it should not start.`,
        `The table is the most searched, but each order loses ${eur(-Q.table.order)}. More visitors would cost ${eur(-worth("table"))} a month. First change its price or its delivery.`,
        `A position is a target, not a promise. If the page of the lamp reaches position 5 instead of 3, the plan brings only ${eur(result(18, r2(lowLamp + shelves)))} after 18 months. The results page can also change, and give fewer clicks at the same position.`,
        "Each month, look at the clicks without the name of the shop, then at the orders of the two pages. If neither page has moved after six months, stop the monthly payment and look for the reason.",
      ],
      alternatives: [
        `Start with the page of the shelves alone, to see if the agency's work has an effect before paying for the second one. The plan is less profitable, because the ${eur(P.monthly)} a month is then paid for one page.`,
        `Buy more ads for the shelves: a click at ${eur(P.adClick)} and ${Q.shelves.buy} orders for 100 visits make ${eur(r2((100 * P.adClick) / Q.shelves.buy))} of ads for each order, which brings ${eur(Q.shelves.order)}. It pays at once, but it stops when the shop stops paying.`,
        "Do nothing now, because the shop cannot wait 14 months for its money. This is defensible if you say what would change the decision.",
      ],
    },
    professional: "Agencies sell positions and clicks. A marketing manager buys orders that leave something, at a date. The four steps are the same for a page, an article or a video.",
  },
];
