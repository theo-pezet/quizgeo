// Mission — Should we pay for these clicks? The advert of the Pier lamp, after
// its page was repaired: what a click brings, which searches to stop, what the
// advert on the shop's own name really adds, and the price to accept.
// Calculated again in advert-mission.test.mjs.
const r2 = (x) => Math.sign(x) * (Math.round((Math.abs(x) + Number.EPSILON) * 100) / 100);
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const cents = (x) => (x < 0 ? "−€" : "€") + (Number.isInteger(x) ? n0(Math.abs(x)) : Math.abs(x).toFixed(2));

export const FACTS = Object.freeze({
  price: 20.4, cost: 9.4, click: 0.25, usual: 24,
  first: { clicks: 2000, lamps: 6 },
  trial: { clicks: 1000, before: 3, after: 20 },
  words: { name: { clicks: 300, paid: 30, lamps: 18 }, wood: { clicks: 900, paid: 270, lamps: 27 }, cheap: { clicks: 800, paid: 200, lamps: 1 } },
  pause: { paid: 18, free: 5, freeAlone: 20 },
});
const F = FACTS, leaves = r2(F.price - F.cost), W = F.words;
const spent = F.first.clicks * F.click, firstResult = F.first.lamps * leaves - spent;
const half = F.trial.clicks * F.click, rate = (F.trial.after / F.trial.clicks) * 100, worth = r2((rate / 100) * leaves), trialResult = F.trial.after * leaves - half;
const left = (w) => w.lamps * leaves - w.paid;
const week = left(W.name) + left(W.wood) + left(W.cheap);
const added = F.pause.paid + F.pause.free - F.pause.freeAlone, nameTrue = added * leaves - W.name.paid;
const woodMax = r2((W.wood.lamps / W.wood.clicks) * leaves), woodPaid = r2(W.wood.paid / W.wood.clicks);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const base = { data: [], raw: {} };
const row = (label, w) => [label, n0(w.clicks), cents(w.paid), n0(w.lamps)];

export const STEPS = {
  "mission.advert.first@1": () => ({
    ...base,
    id: "mission.advert.first@1",
    context: `During the offer, the Pier lamp sells at ${cents(F.price)}. One more lamp costs the shop ${cents(F.cost)}: the lamp, the parcel, the payment. In its first week, the advert brought ${n0(F.first.clicks)} clicks at ${cents(F.click)} each, and ${F.first.lamps} lamps were sold.`,
    question: "What does one lamp leave before the advert? How much advert was paid for each lamp sold? What did the week win or lose?",
    fields: [
      money("leaves", "One lamp leaves, before the advert", leaves),
      money("each", "Advert paid for one lamp", r2(spent / F.first.lamps)),
      money("result", "Result of the week, after the advert", firstResult),
      choice("“Only 25 cents a click: it is a good price.” What do you answer?", ["Yes, clicks at this price are rare", "No, a good click costs less than 10 cents", "Count for one lamp sold, and not for one click", "Buy more clicks, and the price will go down"], 2),
    ],
    hints: ["What a lamp leaves = its price − all that you pay for one more lamp.", `The week cost ${n0(F.first.clicks)} × ${cents(F.click)}. Divide it by the lamps sold.`, "Result = lamps × what a lamp leaves − the price of the advert. Write a minus sign for a loss."],
    steps: [
      `${cents(F.price)} − ${cents(F.cost)} = ${cents(leaves)} for one lamp`,
      `${n0(F.first.clicks)} × ${cents(F.click)} = ${cents(spent)}, and ${spent} ÷ ${F.first.lamps} = ${cents(r2(spent / F.first.lamps))} of advert for one lamp`,
      `${F.first.lamps} × ${cents(leaves)} − ${cents(spent)} = ${cents(firstResult)}`,
    ],
    takeaway: "A click has no good price of its own. It depends on how many clicks make a sale, and on what a sale leaves.",
  }),
  "mission.advert.page@1": () => ({
    ...base,
    id: "mission.advert.page@1",
    context: `The page was repaired: the price and the date first, one field, no menu. For a week, half of the visitors see the old page, and half the new one. Each half has ${n0(F.trial.clicks)} clicks at ${cents(F.click)}. One lamp leaves ${cents(leaves)} before the advert.`,
    table: { caption: "Old page and new page, the same week", columns: ["Page", "Clicks", "Lamps sold"], rows: [["Old page", n0(F.trial.clicks), n0(F.trial.before)], ["New page", n0(F.trial.clicks), n0(F.trial.after)]] },
    question: "With the new page: how many visitors out of 100 buy? What is a click worth? What did this half win or lose?",
    fields: [
      percent("rate", "Clicks that become a lamp", rate),
      money("worth", "One click is worth", worth),
      money("result", "Result of the new page, after the advert", trialResult),
      choice("What does the trial show?", ["It sells more, and the clicks still cost too much", "The new page does not work, as the advert loses money", "The new page earns seven times more money", "Nothing: 20 lamps are too few to compare with 3"], 0),
    ],
    hints: [`${F.trial.after} ÷ ${n0(F.trial.clicks)} × 100.`, "One click is worth what a lamp leaves × the part of the clicks that become a lamp.", `${F.trial.after} lamps × ${cents(leaves)}, then take away ${n0(F.trial.clicks)} clicks × ${cents(F.click)}.`],
    steps: [
      `${F.trial.after} ÷ ${n0(F.trial.clicks)} = ${rate}%, against ${(F.trial.before / F.trial.clicks) * 100}% for the old page`,
      `${cents(leaves)} × ${rate}% = ${cents(worth)} for a click, and it costs ${cents(F.click)}`,
      `${F.trial.after} × ${cents(leaves)} − ${cents(half)} = ${cents(trialResult)}`,
      "From 3 to 20 lamps, chance alone is not a serious explanation. But the exact rate is not known: 20 lamps in this week could be 12 or 30 in another one.",
    ],
    takeaway: "A better page raises the price that you can pay for a click. It does not say that the price of today is right.",
  }),
  "mission.advert.words@1": () => ({
    ...base,
    id: "mission.advert.words@1",
    context: `The new page is now for everyone. After a full week, you open the list of searches: what people typed before they clicked. One lamp leaves ${cents(leaves)} before the advert.`,
    table: { caption: "One week, by search", columns: ["What people typed", "Clicks", "Paid for the clicks", "Lamps sold"], rows: [row("harbor and pine", W.name), row("wooden table lamp", W.wood), row("cheap lamp", W.cheap)] },
    question: "What does each search leave after its clicks? Write a minus sign for a loss.",
    fields: [
      money("name", "“harbor and pine”", left(W.name)),
      money("wood", "“wooden table lamp”", left(W.wood)),
      money("cheap", "“cheap lamp”", left(W.cheap)),
      choice("What do you do first?", ["Put all the money on “harbor and pine”, which leaves the most", "Stop the whole advert: the week leaves only €6", "Pay more for each click, to be first everywhere", "Stop “cheap lamp”, and look closer at the two others"], 3),
    ],
    hints: ["For each line: lamps × what a lamp leaves − what was paid.", `“wooden table lamp”: ${W.wood.lamps} × ${cents(leaves)} − ${cents(W.wood.paid)}.`, `“cheap lamp”: one lamp leaves ${cents(leaves)}, and the clicks cost ${cents(W.cheap.paid)}.`],
    steps: [
      `“harbor and pine”: ${W.name.lamps} × ${cents(leaves)} − ${cents(W.name.paid)} = ${cents(left(W.name))}`,
      `“wooden table lamp”: ${W.wood.lamps} × ${cents(leaves)} − ${cents(W.wood.paid)} = ${cents(left(W.wood))}`,
      `“cheap lamp”: ${W.cheap.lamps} × ${cents(leaves)} − ${cents(W.cheap.paid)} = ${cents(left(W.cheap))}`,
      `In all, the week leaves ${cents(week)}. One search takes away almost all that the two others bring.`,
    ],
    takeaway: "The total of a campaign hides its lines. 800 clicks and one lamp: that is enough to stop a search.",
  }),
  "mission.advert.name@1": () => ({
    ...base,
    id: "mission.advert.name@1",
    context: `“harbor and pine” looks like the best line. But these people already typed the name of the shop. So for one week, you stop the advert on this name only. The free result of the shop is still there, just below. One lamp leaves ${cents(leaves)}, and this advert costs ${cents(W.name.paid)} a week.`,
    table: { caption: "Lamps sold to people who typed the name of the shop", columns: ["Week", "By the advert", "By the free result"], rows: [["With the advert", n0(F.pause.paid), n0(F.pause.free)], ["Without the advert", "0", n0(F.pause.freeAlone)]] },
    question: "How many lamps does this advert really add? What does it really leave? And what is the highest price of a click on “wooden table lamp”, with 27 lamps for 900 clicks?",
    fields: [
      count("added", "Lamps that the advert on the name adds", added),
      money("real", "What this advert really leaves in a week", nameTrue),
      money("max", "Highest price of a click on “wooden table lamp”", woodMax),
      choice("What do you say about the advert on the name?", ["It is the best line, as the tool counts 18 lamps", "It adds little: most of these people would have bought", "It adds nothing at all, and one week proves it", "It takes customers from the free result, so it loses €198"], 1),
    ],
    hints: ["Count all the lamps of each week, by the advert and by the free result.", `Lamps added × ${cents(leaves)}, then take away the ${cents(W.name.paid)} of the advert.`, `A click on “wooden table lamp” is worth ${cents(leaves)} × ${W.wood.lamps} ÷ ${W.wood.clicks}.`],
    steps: [
      `With the advert: ${F.pause.paid} + ${F.pause.free} = ${F.pause.paid + F.pause.free} lamps. Without: ${F.pause.freeAlone}. It adds ${added}`,
      `${added} × ${cents(leaves)} − ${cents(W.name.paid)} = ${cents(nameTrue)}, and not ${cents(left(W.name))}`,
      `“wooden table lamp”: ${cents(leaves)} × ${W.wood.lamps} ÷ ${W.wood.clicks} = ${cents(woodMax)}. The shop pays ${cents(woodPaid)}: it can go on, and it cannot pay much more`,
      `Without “cheap lamp”, the advert really adds ${cents(left(W.wood))} + ${cents(nameTrue)} = ${cents(left(W.wood) + nameTrue)} a week. A gap of three lamps can also come from chance: try again another week.`,
    ],
    takeaway: "The tool counts who came by the advert. The shop wants to know who came because of it. A pause tells the difference.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.advert." + id, version: 1 }, skillOf });
const CLICK = "acquisition.click-value", MORE = "acquisition.incrementality";

export const MISSIONS = [
  {
    id: "mission.advert",
    kind: "mission",
    chapter: "acquisition",
    title: "Mission: Should we pay for these clicks?",
    summary: "The advert loses money. Repair of the page, list of searches, a pause on the name of the shop: find what to keep, and at which price.",
    minutes: 45,
    prerequisites: ["acq.click-value", "acq.incrementality"],
    brief: [
      "Harbor & Pine is a fictional shop. Until 30 June, its Pier lamp costs 15% less, and an advert says so to the people who search for a lamp.",
      "The first week cost €500 and sold 6 lamps. The owner writes: “Adverts do not work for small shops. Shall we stop?”",
      "Step 1 counts the first week. Step 2 compares the old page and the new one. Step 3 reads the searches one by one. Step 4 looks for the lamps that were sold because of the advert. Then you answer the owner.",
      "All the prices are without tax. A lamp counts on the day it is sold: what customers buy later is not in these figures.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Price of the lamp during the offer", cents(F.price)], ["Cost of one more lamp", cents(F.cost)], ["Price of a click, on average", cents(F.click)], ["Usual price of the lamp", cents(F.usual)]],
    },
    exercises: [
      step("first", 1, "The first week", { leaves: "finance.contribution-margin.apply", each: "acquisition.cpa.apply", result: "acquisition.first-order.apply", choice: "acquisition.cost-metrics.interpret" }),
      step("page", 2, "The old page and the new one", { rate: "acquisition.conversion-rate.apply", worth: `${CLICK}.apply`, result: "acquisition.first-order.apply", choice: "acquisition.first-order.interpret" }),
      step("words", 3, "What people typed", { name: `${CLICK}.apply`, wood: `${CLICK}.apply`, cheap: `${CLICK}.apply`, choice: `${CLICK}.interpret` }),
      step("name", 4, "A pause on the name of the shop", { added: `${MORE}.apply`, real: `${MORE}.apply`, max: `${CLICK}.apply`, choice: `${MORE}.interpret` }),
    ],
    recommendation: {
      prompt: [
        "“Adverts do not work for small shops. Shall we stop?” Answer first.",
        "What was wrong in the first week, and what changed?",
        "Search by search: what do you stop, what do you keep, and at which price?",
        "What does the advert really bring in a week? What will you look at after 30 June?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Says that the page was the first problem, with the lamps before and after.",
        "Stops “cheap lamp”, and gives what it costs.",
        "Keeps “wooden table lamp”, with a highest price for a click.",
        "Does not give the 18 lamps of the shop's name to the advert.",
        "Gives a small and honest result, about €30 a week, with its doubt.",
        "Says what changes when the price goes back to €24.",
      ],
      modelAnswer: [
        "No, let us keep a small part of it. Most of the €500 was wasted, and we now know where.",
        `The page came first. People clicked for a lamp at 15% off, and read “Welcome”. With the same number of clicks, the old page sold ${F.trial.before} lamps, and the new one ${F.trial.after}.`,
        `Then the searches. “cheap lamp” costs ${cents(W.cheap.paid)} a week and sold one lamp: I stop it. “wooden table lamp” leaves ${cents(left(W.wood))}. I keep it, and never above ${cents(woodMax)} a click.`,
        `The advert on our own name seems to be the best, with ${F.pause.paid} lamps. But during a week without it, people found us anyway: it adds about ${added} lamps, so almost nothing after its cost. I will do a second pause to be sure.`,
        `In all, expect about ${cents(left(W.wood) + nameTrue)} a week, and not a fortune. After 30 June, a lamp leaves ${cents(r2(F.usual - F.cost))} and not ${cents(leaves)}, but fewer people may buy. I will count again after two weeks at the usual price.`,
      ],
      alternatives: [
        "Stop everything for a month, and work on the free results: right if nobody has the time to read the searches each week.",
        "Accept a small loss on the first lamp, if the figures of the shop show that these customers come back.",
        "Keep the advert on the name when another shop buys this name for its own adverts: then the pause would give another result.",
      ],
    },
    professional: "Advertising tools show the sales that followed a click, and they often call them “conversions”. They do not know who would have bought anyway. Ask for the list of searches, and make a pause from time to time, one line at a time.",
  },
];
