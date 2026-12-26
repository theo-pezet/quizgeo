// Mission — Who made the sale? Three tools claim 3,600 orders, and the company has
// 3,000. Add up the claims, share the credit by two rules, switch each channel off
// in half of the regions, then decide in euros, chance included.
// Calculated again in claims-mission.test.mjs.
const r2 = (x) => Math.sign(x) * (Math.round((Math.abs(x) + Number.EPSILON) * 100) / 100);
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

// The orders of March, by the channels met before the order, first to last.
export const PATHS = Object.freeze([
  [["Social", "Search"], 600], [["Search"], 500], [["Social", "E-mail"], 300], [["E-mail"], 400],
  [["Social"], 300], [["Social", "Search", "E-mail"], 200], [[], 700],
]);
export const TEST = Object.freeze({ months: 3, social: [4500, 3780], search: [4500, 4320], order: 45, price: { social: 14400, search: 12000 } });
const CHANNELS = ["Social", "Search", "E-mail"];
const add = (list) => list.reduce((a, b) => a + b, 0);
const claims = CHANNELS.map((c) => add(PATHS.filter(([p]) => p.includes(c)).map(([, n]) => n)));
const orders = add(PATHS.map(([, n]) => n)), touched = add(PATHS.filter(([p]) => p.length).map(([, n]) => n)), claimed = add(claims);
const last = CHANNELS.map((c) => add(PATHS.filter(([p]) => p.at(-1) === c).map(([, n]) => n)));
const shared = CHANNELS.map((c) => add(PATHS.filter(([p]) => p.includes(c)).map(([p, n]) => n / p.length)));
const T = TEST, monthly = (k) => ((T[k][0] - T[k][1]) * 2) / T.months;
const extra = { social: monthly("social"), search: monthly("search") };
const range = (k) => { const gap = T[k][0] - T[k][1], m = 1.96 * Math.sqrt(T[k][0] + T[k][1]); return [gap - m, gap + m].map((x) => Math.max(0, Math.round((x * 2) / T.months))); };
const wide = { social: range("social"), search: range("search") };
const left = (n, k) => r2(n * T.order - T.price[k]);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: r2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const base = { data: [], raw: {} };
const WAYS = { caption: "The 3,000 orders of March, by what the customer met before", columns: ["Channels met, from first to last", "Orders"], rows: PATHS.map(([p, n]) => [p.join(", then ") || "None of the three", n0(n)]) };

export const STEPS = {
  "mission.claims.sum@1": () => ({
    ...base,
    id: "mission.claims.sum@1",
    context: `In March, the company sent ${n0(orders)} orders. Each tool sends its own report: social adverts ${n0(claims[0])} orders, search adverts ${n0(claims[1])}, e-mail ${n0(claims[2])}. You join the customer numbers of the three tools, and you get this table.`,
    table: WAYS,
    question: "How many orders do the three tools claim together? How many orders really met at least one of them? How many claims are there too many?",
    fields: [
      count("claimed", "Orders claimed by the three tools", claimed),
      count("touched", "Orders that met at least one channel", touched),
      count("over", "Claims too many", claimed - touched),
      choice("Is one of the tools lying?", ["Yes: the one with the most orders", "Yes: all three invent orders", "No: the company has forgotten to count some orders", "No: each one counts every order it met, alone or not"], 3),
    ],
    hints: ["First add up the three reports.", `Then use the table: every line except “None of the three”.`, `${n0(orders)} − ${n0(PATHS.at(-1)[1])} orders met a channel. Compare this number with the claims.`],
    steps: [
      `Claims: ${claims.map(n0).join(" + ")} = ${n0(claimed)}, for a company that sent ${n0(orders)} orders`,
      `Met at least one channel: ${n0(orders)} − ${n0(PATHS.at(-1)[1])} = ${n0(touched)}`,
      `Too many: ${n0(claimed)} − ${n0(touched)} = ${n0(claimed - touched)}. An order that met social, search and e-mail is claimed three times.`,
      "Each report is right for its own question: “Did this customer see me?” It becomes false when someone adds the reports up.",
    ],
    takeaway: "Never add up the orders of several advertising tools. Start from the orders of the company: this is the only total that exists.",
  }),
  "mission.claims.rules@1": () => ({
    ...base,
    id: "mission.claims.rules@1",
    context: "The three teams want a rule to share the orders. The search team proposes “the last channel takes the order”. The social team proposes “the channels share the order equally”: with two channels, each one gets half.",
    table: WAYS,
    question: "How many orders does social get with each rule? And search?",
    fields: [
      count("lastSocial", "Social, last channel", last[0]),
      count("sharedSocial", "Social, equal shares", Math.round(shared[0])),
      count("lastSearch", "Search, last channel", last[1]),
      count("sharedSearch", "Search, equal shares", Math.round(shared[1])),
      choice("Which rule tells you what social adverts bring?", ["Equal shares, because it is fair", "Neither: none says who would have come anyway", "The last channel, because it is closest to the order", "The average of the two rules"], 1),
    ],
    hints: ["Last channel: look at the last word of each line.", "Equal shares: divide the orders of the line by the number of channels in it.", `Social, equal shares: 600 ÷ 2 + 300 ÷ 2 + 300 + 200 ÷ 3. Round to a whole number.`],
    steps: [
      `Last channel. Social: ${n0(last[0])}. Search: 600 + 500 = ${n0(last[1])}`,
      `Equal shares. Social: 600 ÷ 2 + 300 ÷ 2 + 300 + 200 ÷ 3 = ${n0(shared[0])}`,
      `Equal shares. Search: 600 ÷ 2 + 500 + 200 ÷ 3 = ${n0(shared[1])}`,
      `Social goes from ${n0(last[0])} to ${n0(shared[0])} orders, and no customer has done anything different. Each team has proposed the rule that suits it.`,
    ],
    takeaway: "A rule shares the credit. It does not measure an effect. Choose one, write its name under the figure, and do not cut a budget with it.",
  }),
  "mission.claims.off@1": () => ({
    ...base,
    id: "mission.claims.off@1",
    context: `You cut the country into two halves, region by region, at random. Before, both halves sold the same: ${n0(T.social[0])} orders in ${T.months} months. Then you switch off one channel, in one half only, for ${T.months} months. You do it for social, and later for search.`,
    table: { caption: `Orders in ${T.months} months, in each half of the country`, columns: ["Channel tested", "Half with the adverts", "Half without them"], rows: [["Social", ...T.social.map(n0)], ["Search", ...T.search.map(n0)]] },
    question: "For the whole country and for one month, how many extra orders does each channel bring?",
    fields: [
      count("social", "Social, extra orders in a month", extra.social),
      count("search", "Search, extra orders in a month", extra.search),
      choice(`Search claimed ${n0(claims[1])} orders in March. Who are most of the others?`, ["Customers who came back twice in the same month", "Orders invented by the tool", "People who would have ordered anyway", "Customers of the other channels only"], 2),
    ],
    hints: ["The difference between the halves is what the adverts add in one half.", "Two halves make the country: × 2. Three months: ÷ 3.", `Social: (${n0(T.social[0])} − ${n0(T.social[1])}) × 2 ÷ ${T.months}.`],
    steps: [
      `Social: (${n0(T.social[0])} − ${n0(T.social[1])}) × 2 ÷ ${T.months} = ${n0(extra.social)} orders in a month, and the tool claims ${n0(claims[0])}`,
      `Search: (${n0(T.search[0])} − ${n0(T.search[1])}) × 2 ÷ ${T.months} = ${n0(extra.search)} orders in a month, and the tool claims ${n0(claims[1])}`,
      "Many people type the name of the company, then click on the first line, which is an advert. Without the advert, most of them click just below.",
    ],
    takeaway: "To know what a channel brings, switch it off somewhere and compare. The claim and the effect can be ten times apart.",
  }),
  "mission.claims.decide@1": () => ({
    ...base,
    id: "mission.claims.decide@1",
    context: `An order brings ${eur(T.order)} after its costs, before the adverts. Each month, social costs ${eur(T.price.social)} and search ${eur(T.price.search)}. A test also contains chance. With 95% confidence, social brings between ${wide.social[0]} and ${wide.social[1]} extra orders a month, and search between ${wide.search[0]} and ${wide.search[1]}.`,
    table: { caption: "Extra orders in a month", columns: ["Channel", "Lowest", "Measured", "Highest"], rows: [["Social", wide.social[0], extra.social, wide.social[1]], ["Search", wide.search[0], extra.search, wide.search[1]]].map((r) => r.map(String)) },
    question: "What does each channel leave in a month, with the measured orders? What would search leave with its highest value, and social with its lowest?",
    fields: [
      money("social", "Social, measured", left(extra.social, "social")),
      money("search", "Search, measured", left(extra.search, "search")),
      money("best", "Search, highest value", left(wide.search[1], "search")),
      money("worst", "Social, lowest value", left(wide.social[0], "social")),
      choice("What do you do first?", ["Stop both, and wait for better figures", "Move the money of social to search, which claims almost as many orders for less", "Keep both, as the company is growing", "Stop the search adverts on the name of the company, and count its orders again"], 3),
    ],
    hints: [`What a channel leaves = extra orders × ${eur(T.order)} − its price.`, `Social: ${extra.social} × ${T.order} − ${n0(T.price.social)}.`, `Search at its highest: ${wide.search[1]} × ${T.order} − ${n0(T.price.search)}. It is still negative.`],
    steps: [
      `Social: ${extra.social} × ${eur(T.order)} − ${eur(T.price.social)} = ${eur(left(extra.social, "social"))}. At its lowest: ${wide.social[0]} × ${eur(T.order)} − ${eur(T.price.social)} = ${eur(left(wide.social[0], "social"))}`,
      `Search: ${extra.search} × ${eur(T.order)} − ${eur(T.price.search)} = ${eur(left(extra.search, "search"))}. At its highest: ${wide.search[1]} × ${eur(T.order)} − ${eur(T.price.search)} = ${eur(left(wide.search[1], "search"))}`,
      "Chance does not change the two answers: social earns money even at its lowest, and search loses some even at its highest. Two halves of a country also differ a little on their own: this is why you checked that they sold the same before.",
      "“Search” mixes two things: the name of the company, and words such as “hiking tent”. Start with the name, and keep the others until you have tested them apart.",
    ],
    takeaway: "Decide with the two ends of the interval. When both give the same answer, the decision is ready, even if the figure is not exact.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.claims." + id, version: 1 }, skillOf });
const ATT = "analytics.attribution.apply", READ = "analytics.attribution.interpret", GEO = "analytics.geo.apply", UE = "finance.unit-economics.apply";

export const MISSIONS = [
  {
    id: "mission.claims",
    kind: "mission",
    chapter: "advanced",
    title: "Mission: Who made the sale?",
    summary: "Three tools claim 3,600 orders, and the company has 3,000. Find what each channel really brings, then decide where the money goes.",
    minutes: 55,
    prerequisites: ["ana.attribution", "ana.geo"],
    brief: [
      "Fernhill Outdoor is a fictional company that sells tents and hiking clothes. Three teams buy social adverts, buy search adverts and send e-mails. Each one shows excellent results, and each one asks for more money.",
      "The director writes: “I added up the three reports, and we sold more than we sold. Who is right?”",
      "Step 1 adds up the claims. Step 2 tries two rules to share the orders. Step 3 switches the adverts off in half of the country. Step 4 decides in euros. Then you write to the director.",
    ],
    dossier: {
      caption: "What the company knows",
      columns: ["Fact", "Value"],
      rows: [["Orders sent in March", n0(orders)], ["Claimed by social adverts", n0(claims[0])], ["Claimed by search adverts", n0(claims[1])], ["Claimed by e-mail", n0(claims[2])], ["Social adverts, each month", eur(T.price.social)], ["Search adverts, each month", eur(T.price.search)], ["One order, after its costs", eur(T.order)]],
    },
    exercises: [
      step("sum", 1, "Add up the claims", { claimed: ATT, touched: ATT, over: ATT, choice: READ }),
      step("rules", 2, "Two rules, two winners", { lastSocial: ATT, sharedSocial: ATT, lastSearch: ATT, sharedSearch: ATT, choice: READ }),
      step("off", 3, "Switch it off", { social: GEO, search: GEO, choice: READ }),
      step("decide", 4, "Decide in euros", { social: UE, search: UE, best: UE, worst: UE, choice: "stats.confidence.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Answer the director first: who is right?",
        "What does each channel really bring in a month?",
        "Which money stays, which money moves, and what do you do first?",
        "What do you still not know, and how will you find out?",
      ],
      limit: 200,
      criteria: [
        "Answers “who is right” in the first sentence, without accusing a team.",
        "Explains in one sentence why the reports cannot be added up.",
        "Uses the extra orders of the test, and not the claims.",
        "Gives a result in euros for social and for search.",
        "Says that the decision holds even with chance.",
        "Separates the name of the company from the other searches.",
        "Says that e-mail has not been tested.",
        "Proposes a first step that can be undone.",
      ],
      modelAnswer: [
        "All three teams count correctly, but their reports cannot be added up: an order that met two channels is counted twice. We had 3,000 orders in March, not 3,600.",
        `So we switched the adverts off in half of the country. Social brings about ${n0(extra.social)} extra orders a month, not ${n0(claims[0])}. It leaves ${eur(left(extra.social, "social"))} after its price. Search brings about ${n0(extra.search)}, not ${n0(claims[1])}. It loses ${eur(-left(extra.search, "search"))} a month, and it still loses money at the highest value of the test.`,
        "I suggest that we stop the search adverts on our own name first. Most people who type it would find us anyway. We keep the adverts on words such as “hiking tent” until we have tested them alone. If orders fall, we can start again the same day.",
        "Keep social as it is. The test does not say that more money would bring as many orders.",
        "We know nothing yet about e-mail. For one month, let us leave out one reader in ten, chosen at random, and compare.",
      ],
      alternatives: [
        "Cut the search budget by half everywhere for a month, if the company cannot treat the name and the other words apart.",
        "Keep the adverts on the name only where a competitor buys it too: there, the first line can really change the choice.",
        "Move a small part of the money saved to social, in half of the regions, to learn what the next euro brings.",
      ],
    },
    professional: "In a meeting where everyone claims the same sale, nobody needs a cleverer rule. Someone needs to say: let us switch it off in half of the regions and look.",
  },
];
