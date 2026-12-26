// Mission — Should the lamp cost more? The wood costs more, and the owner fears
// to lose customers. How many can the shop lose, what a small trial says, what
// is left in euros, and when to go back.
// Calculated again in price-mission.test.mjs.
const r2 = (x) => Math.sign(x) * (Math.round((Math.abs(x) + Number.EPSILON) * 100) / 100);
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB");

export const FACTS = Object.freeze({
  lamps: 500, price: 40, raised: 44, cost: 24, wood: 3,
  north: { before: 250, during: 207 }, south: { before: 300, during: 276 },
});
const F = FACTS, now = F.price - F.cost, cost = F.cost + F.wood, kept = F.price - cost, raised = F.raised - cost;
const today = F.lamps * now, keep = F.lamps * kept, same = Math.ceil(today / kept), floor = Math.ceil(keep / raised), lose = F.lamps - floor;
const raw = r2((F.north.during / F.north.before - 1) * 100), season = F.south.during / F.south.before, alone = F.north.before * season, effect = r2((F.north.during / alone - 1) * 100);
const sold = F.lamps * (1 + effect / 100), left = sold * raised, twice = F.lamps * (1 + (2 * effect) / 100), rise = r2((F.raised / F.price - 1) * 100);
const minus = (x) => String(x).replace("-", "−");

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.price.wood@1": () => ({
    ...base,
    id: "mission.price.wood@1",
    context: `The Pier lamp sells at ${eur(F.price)}. Each lamp costs ${eur(F.cost)}: the lamp, the parcel, the payment. From January, the wood adds ${eur(F.wood)} to that. The shop sells ${F.lamps} lamps in an ordinary month.`,
    question: "What does one lamp leave today, then in January at the same price? What does the shop lose in a month? How many lamps would bring back the money of today?",
    fields: [
      money("now", "One lamp leaves today", now),
      money("later", `One lamp leaves in January, at ${eur(F.price)}`, kept),
      money("month", "Less money in a month, with the same sales", today - keep),
      count("same", "Lamps to sell to have as much as today, rounded up", same),
    ],
    hints: ["What a lamp leaves = its price − all that you pay for one more lamp.", `In January, one lamp costs ${eur(F.cost)} + ${eur(F.wood)}. Multiply the difference by the ${F.lamps} lamps.`, `Today: ${F.lamps} × ${eur(now)} = ${eur(today)}. Divide by what a lamp leaves in January.`],
    steps: [
      `Today: ${eur(F.price)} − ${eur(F.cost)} = ${eur(now)} for a lamp, ${eur(today)} for the month`,
      `January: ${eur(F.price)} − ${eur(cost)} = ${eur(kept)} for a lamp, ${eur(keep)} for the month: ${eur(today - keep)} less`,
      `${n0(today)} ÷ ${kept} = ${r2(today / kept)}: ${same} lamps, ${same - F.lamps} more than today`,
      `The cost of a lamp goes up by ${r2((F.wood / F.cost) * 100)}%, and what it leaves goes down by ${r2((1 - kept / now) * 100)}%.`,
    ],
    takeaway: "A small rise in costs takes a large part of what is left. Always count on what is left, and not on the price.",
  }),
  "mission.price.lose@1": () => ({
    ...base,
    id: "mission.price.lose@1",
    context: `The owner thinks of ${eur(F.raised)}, and is afraid: “We will lose customers.” Some, probably. The question is how many the shop can lose before the new price is a mistake. In January, a lamp costs ${eur(cost)} with both prices.`,
    question: `What does one lamp leave at ${eur(F.raised)}? How many lamps are enough to earn as much as with ${eur(F.price)} in January? Which part of the sales can be lost?`,
    fields: [
      money("raised", `One lamp leaves in January, at ${eur(F.raised)}`, raised),
      count("floor", "Lamps to sell each month, rounded up", floor),
      percent("lose", "Part of the sales that can be lost", r2((lose / F.lamps) * 100)),
      choice("Why compare with January at €40, and not with today?", ["Because January is a good month for lamps", "Because today no longer exists: the wood costs more with both prices", "Because the owner wants to raise the price, and it is easier to show", "Because the figures of today are not known"], 1),
    ],
    hints: [`${eur(F.raised)} − ${eur(cost)}.`, `At ${eur(F.price)} in January, ${F.lamps} lamps leave ${eur(keep)}. How many lamps at the new price leave that?`, `(${F.lamps} − the lamps you found) ÷ ${F.lamps} × 100.`],
    steps: [
      `${eur(F.raised)} − ${eur(cost)} = ${eur(raised)}`,
      `${F.lamps} × ${eur(kept)} = ${eur(keep)}, and ${n0(keep)} ÷ ${raised} = ${r2(keep / raised)}: ${floor} lamps`,
      `${F.lamps} − ${floor} = ${lose} lamps can be lost: ${lose} ÷ ${F.lamps} = ${r2((lose / F.lamps) * 100)}%`,
      `The price goes up by ${rise}%. The shop earns more as long as it loses fewer than about 23 customers in 100.`,
    ],
    takeaway: "“Will we lose customers?” has always the same answer: yes. Ask “how many can we lose?”, then look for a sign that it will be fewer.",
  }),
  "mission.price.trial@1": () => ({
    ...base,
    id: "mission.price.trial@1",
    context: `For four weeks, visitors from the north see ${eur(F.raised)}, and visitors from the south see ${eur(F.price)}. The owner looks at the north: “Seventeen percent fewer lamps. I was right to be afraid.”`,
    table: { caption: "Lamps sold", columns: ["Region", "Price during the trial", "Four weeks before", "Four weeks of the trial"], rows: [["North", eur(F.raised), n0(F.north.before), n0(F.north.during)], ["South", eur(F.price), n0(F.south.before), n0(F.south.during)]] },
    question: "What did sales do in the south, where the price did not move? How many lamps would the north have sold without the new price? What did the price really change?",
    fields: [
      percent("south", "Change in the south", r2((season - 1) * 100)),
      count("alone", "Lamps in the north, if it had followed the south", alone),
      percent("effect", "Change that comes from the price", effect),
      choice("What do you say about this result?", ["The price costs 17% of the sales, as the owner says", "The price costs exactly 10% of the sales, as the season is taken out", "The trial proves nothing, because two regions are never the same", "About 10% is the best guess, but with so few lamps it could be 0% or 30%"], 3),
    ],
    hints: [`(${F.south.during} − ${F.south.before}) ÷ ${F.south.before} × 100. Write the minus sign.`, `The north started from ${F.north.before} lamps. Apply the change of the south to it.`, "Compare the lamps really sold in the north with this number, and not with the four weeks before."],
    steps: [
      `South: ${F.south.during} ÷ ${F.south.before} − 1 = ${minus(r2((season - 1) * 100))}%. It is the season, the same for all`,
      `North without the new price: ${F.north.before} × ${season} = ${alone} lamps`,
      `Price: ${F.north.during} ÷ ${alone} − 1 = ${minus(effect)}%, and not ${minus(raw)}%`,
      "Two or three hundred lamps move a lot by chance. For a comparison of four such numbers, a gap of 25% in both directions is possible.",
    ],
    takeaway: "Before and after mixes the price and the season. A region where nothing changed tells you what would have happened anyway.",
  }),
  "mission.price.month@1": () => ({
    ...base,
    id: "mission.price.month@1",
    context: `Take the best guess: at ${eur(F.raised)}, the shop sells ${minus(-effect)}% fewer lamps than the ${F.lamps} of an ordinary month. A lamp costs ${eur(cost)}.`,
    question: `What is left at the end of the month, and how much more is it than with ${eur(F.price)}? What happens to revenue? And if the sales fell twice as much?`,
    fields: [
      money("left", `Left in the month, at ${eur(F.raised)}`, left),
      money("gain", `More than in January at ${eur(F.price)}`, left - keep),
      money("revenue", "Change of the revenue", sold * F.raised - F.lamps * F.price),
      money("twice", `More than at ${eur(F.price)}, if sales fall by ${-2 * effect}%`, twice * raised - keep),
      choice("What do you propose?", [`Raise the price, and go back if a normal month falls under ${floor} lamps`, `Keep ${eur(F.price)}: revenue would fall, so the shop would lose money`, "Raise it to €50, because it works and customers stay", "Wait for a trial that leaves no doubt at all, and change nothing before"], 0),
    ],
    hints: [`${F.lamps} lamps less ${-effect}%: ${sold} lamps. Each one leaves ${eur(raised)}.`, `In January at ${eur(F.price)}, the month leaves ${eur(keep)} (step 2). Revenue is lamps × price.`, `With ${-2 * effect}% fewer: ${twice} lamps × ${eur(raised)}, then take away ${eur(keep)}.`],
    steps: [
      `${F.lamps} × ${1 + effect / 100} = ${sold} lamps, and ${sold} × ${eur(raised)} = ${eur(left)}`,
      `${eur(left)} − ${eur(keep)} = ${eur(left - keep)} more in the month. It is still ${eur(today - left)} less than before the rise of the wood`,
      `Revenue: ${sold} × ${eur(F.raised)} = ${eur(sold * F.raised)}, against ${eur(F.lamps * F.price)}: ${eur(sold * F.raised - F.lamps * F.price)}. Revenue falls, and the shop earns more`,
      `With ${-2 * effect}% fewer: ${twice} × ${eur(raised)} − ${eur(keep)} = ${eur(twice * raised - keep)}. Still more, but only just`,
    ],
    takeaway: "Revenue can fall while the shop earns more. When a decision can be undone, choose the best guess, and write down the number that would make you go back.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.price." + id, version: 1 }, skillOf });
const LEFT = "finance.contribution-margin.apply", UNIT = "finance.unit-economics.apply";

export const MISSIONS = [
  {
    id: "mission.price",
    kind: "mission",
    chapter: "executive",
    title: "Mission: Should the lamp cost more?",
    summary: "The wood costs more, and the owner fears to lose customers. Find how many the shop can lose, read a small trial, then decide.",
    minutes: 45,
    prerequisites: ["fin.contribution", "ana.geo"],
    brief: [
      "Harbor & Pine is a fictional shop. Its Pier lamp sells well, and the workshop has just written: from January, the wood of each lamp costs €3 more.",
      `The owner hesitates between two ideas: keep the price at ${eur(F.price)} and hope to sell more, or ask ${eur(F.raised)} and lose some customers. “Which one is less dangerous?”`,
      "Step 1 counts what the wood takes. Step 2 finds how many customers the shop can lose. Step 3 reads a trial of four weeks. Step 4 puts it in euros. Then you advise the owner.",
      "All the prices are without tax. The costs of the shop itself, such as the rent, do not change with the price of a lamp: leave them out.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Lamps in an ordinary month", n0(F.lamps)], ["Price today", eur(F.price)], ["Price the owner thinks of", eur(F.raised)], ["Cost of one more lamp today", eur(F.cost)], ["Added by the wood from January", eur(F.wood)]],
    },
    exercises: [
      step("wood", 1, "What the wood takes", { now: LEFT, later: LEFT, month: UNIT, same: "finance.break-even.apply" }),
      step("lose", 2, "How many customers can we lose?", { raised: LEFT, floor: "finance.break-even.apply", lose: "math.percentage.apply", choice: "finance.break-even.interpret" }),
      step("trial", 3, "A trial of four weeks", { south: "math.percent-change.apply", alone: "analytics.geo.apply", effect: "analytics.geo.apply", choice: "analytics.geo.interpret" }),
      step("month", 4, "What is left in the month", { left: UNIT, gain: UNIT, revenue: "finance.revenue.apply", twice: UNIT, choice: "finance.unit-economics.interpret" }),
    ],
    recommendation: {
      prompt: [
        `Should the lamp cost ${eur(F.raised)}? Answer first.`,
        "How many sales can the shop lose, and what does the trial say?",
        "What does it change in a month, in euros? Give the doubt too.",
        "What will you watch, and when would you go back?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Compares the two prices with the new cost of the wood in both.",
        "Gives the part of the sales that can be lost, about 23%.",
        "Uses the fall of 10%, and not the 17% of the owner, and says why.",
        "Says that the trial is small and that the real fall can be larger.",
        "Does not take the fall of revenue for a loss of money.",
        "Gives a number, and a date, that would make the shop go back.",
      ],
      modelAnswer: [
        `Yes, let us ask ${eur(F.raised)} from January, and be ready to go back.`,
        `The wood takes ${eur(F.wood)} from each lamp with both prices. At ${eur(F.price)}, a month would leave ${eur(keep)}. At ${eur(F.raised)}, we earn as much with ${floor} lamps, so we can lose 23% of our sales.`,
        "In the trial, sales fell by 17% in the north. But they also fell by 8% in the south, where the price did not change. The price explains about 10%. With so few lamps, the real fall could be nothing, or close to 30%.",
        `With 10% fewer lamps, a month leaves ${eur(left)}: ${eur(left - keep)} more than at the old price, although revenue goes down by ${eur(F.lamps * F.price - sold * F.raised)}. It does not pay for all the wood.`,
        `I will look at the lamps every week, next to the other products. If a normal month falls under ${floor} lamps by the end of March, we go back to ${eur(F.price)}.`,
      ],
      alternatives: [
        `Try ${eur(F.raised - 2)} first, if the owner fears for the regular customers: less to win, and less to lose.`,
        "Keep the price, and look for a cheaper parcel or another workshop: only with an offer already written.",
        `Sell a lamp with a better cable at ${eur(F.raised)}, next to the old one: customers choose, but the shop has two products to store.`,
      ],
    },
    professional: "People who show different prices to different visitors must check the rules of their country, and tell the truth to a customer who asks. The simplest trial changes the price for everybody, in one shop or in one month.",
  },
];
