// Mission — The open day. The owner counts 52% more visitors and wants to open
// the workshop every month. Compare the channels, the people who booked and the
// people who came, what a visitor spends, then what the day costs.
// Calculated again in openday-mission.test.mjs.
const r2 = (x) => Math.sign(x) * (Math.round((Math.abs(x) + Number.EPSILON) * 100) / 100);
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

export const FACTS = Object.freeze({
  channels: [["Newsletter", 600, 90], ["Link shared in a group", 480, 24], ["Partner café", 50, 26]],
  last: { booked: 80, came: 60 }, came: 91,
  morning: { people: 26, each: 14 }, afternoon: { people: 65, each: 7 },
  cost: 300, left: 40, reminder: 5,
});
const F = FACTS, [NEWS, GROUP, CAFE] = F.channels;
const rate = ([, visits, booked]) => r2((booked / visits) * 100);
const visits = F.channels.reduce((s, c) => s + c[1], 0), booked = F.channels.reduce((s, c) => s + c[2], 0), all = r2((booked / visits) * 100);
const lastShare = (F.last.came / F.last.booked) * 100, share = (F.came / booked) * 100, growth = r2(((F.came - F.last.came) / F.last.came) * 100);
const am = F.morning.people * F.morning.each, pm = F.afternoon.people * F.afternoon.each, revenue = am + pm, each = revenue / F.came;
const kept = r2((revenue * F.left) / 100), one = r2((each * F.left) / 100), result = r2(kept - F.cost), need = Math.ceil(F.cost / one);
const could = (booked * lastShare) / 100, missing = could - F.came;

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.openday.channels@1": () => ({
    ...base,
    id: "mission.openday.channels@1",
    context: "The page of the open day was announced in three places. Each link has its own name, so the shop knows where the visits came from.",
    table: { caption: "The page of the open day", columns: ["Where people found the link", "Visits to the page", "Places booked"], rows: F.channels.map(([name, v, b]) => [name, n0(v), n0(b)]) },
    question: "Out of 100 visits, how many places were booked in each case? And for the three together?",
    fields: [
      percent("news", "Newsletter", rate(NEWS)),
      percent("group", "Link shared in a group", rate(GROUP)),
      percent("cafe", "Partner café", rate(CAFE)),
      percent("all", "The three together", all),
      choice("Which sentence is right?", ["The café is the best place: it brought the most people", "The group is useless, and nobody should share the page there", "The café convinces best, and the newsletter fills the workshop", "The three places are worth the same, as they had the same page"], 2),
    ],
    hints: ["Rate = places booked ÷ visits × 100.", "For the three together, add up the visits, add up the places, then divide.", `(${NEWS[2]} + ${GROUP[2]} + ${CAFE[2]}) ÷ (${NEWS[1]} + ${GROUP[1]} + ${CAFE[1]}) × 100.`],
    steps: [
      `Newsletter: ${NEWS[2]} ÷ ${NEWS[1]} = ${rate(NEWS)}%. Group: ${GROUP[2]} ÷ ${GROUP[1]} = ${rate(GROUP)}%. Café: ${CAFE[2]} ÷ ${CAFE[1]} = ${rate(CAFE)}%`,
      `Together: ${booked} ÷ ${n0(visits)} = ${all}%`,
      `The average of the three rates would be ${r2((rate(NEWS) + rate(GROUP) + rate(CAFE)) / 3)}%. It is wrong here: it gives the ${CAFE[1]} visits from the café the same weight as the ${NEWS[1]} from the newsletter.`,
    ],
    takeaway: "A rate says how well a place convinces. A number says how much it brings. You need both, and you never average rates of groups that have different sizes.",
  }),
  "mission.openday.came@1": () => ({
    ...base,
    id: "mission.openday.came@1",
    context: "A place is free, so some people book and do not come. The owner compares this year with last year.",
    table: { caption: "Two open days", columns: ["", "Places booked", "People who came"], rows: [["Last year", n0(F.last.booked), n0(F.last.came)], ["This year", n0(booked), n0(F.came)]] },
    question: "How much did the number of visitors grow? Which share of the people who booked came each year, and what is the change in points?",
    fields: [
      percent("growth", "Growth of the number of visitors", growth),
      percent("last", "Share who came, last year", lastShare),
      percent("share", "Share who came, this year", share),
      { key: "points", label: "Change of this share (points)", unit: "", expected: share - lastShare, decimals: 2 },
      choice("What happened?", ["More people came, and a smaller part of those who booked", "Fewer people came than last year", "The share fell by 10%, so 10% fewer people came", "Nothing changed: more places were booked, so more people came"], 0),
    ],
    hints: ["Growth = (this year − last year) ÷ last year × 100.", "Share = people who came ÷ places booked × 100.", `Between two percentages, subtract: ${share} − ${lastShare}. The sign says that the share went down.`],
    steps: [
      `Growth: (${F.came} − ${F.last.came}) ÷ ${F.last.came} = ${growth}%`,
      `Last year: ${F.last.came} ÷ ${F.last.booked} = ${lastShare}%. This year: ${F.came} ÷ ${booked} = ${share}%`,
      `${share}% − ${lastShare}% = −${lastShare - share} points. In percent, the share fell by ${r2(((lastShare - share) / lastShare) * 100)}%: say “points”, and nobody mixes them up.`,
      `${booked - F.came} people had a place and did not come. Last year, there were ${F.last.booked - F.last.came}.`,
    ],
    takeaway: "A total that grows can hide a step that gets worse. Look at each step of the way: seen, booked, came, bought.",
  }),
  "mission.openday.spent@1": () => ({
    ...base,
    id: "mission.openday.spent@1",
    context: "At the end of the visit, people can buy small things: candles, trays, wood oil. An employee noted the average of the morning and the average of the afternoon.",
    table: { caption: "Sales of the day", columns: ["", "Visitors", "Average for each visitor"], rows: [["Morning", n0(F.morning.people), eur(F.morning.each)], ["Afternoon", n0(F.afternoon.people), eur(F.afternoon.each)]] },
    question: "How much did the shop sell in all? How much is it for each visitor of the day?",
    fields: [
      money("total", "Sales of the day", revenue),
      money("each", "Average for each visitor of the day", each),
      choice(`The employee says €${((F.morning.each + F.afternoon.each) / 2).toFixed(2)} for each visitor. Why is it too high?`, ["People who bought nothing should be left out of the count", "It counts the two halves of the day as if they had as many visitors", "The morning is always better, so only the afternoon counts", "An average must be rounded down"], 1),
    ],
    hints: ["Find the sales of each half first: visitors × average.", `Morning: ${F.morning.people} × ${eur(F.morning.each)}. Do the same for the afternoon, and add.`, `Then divide by all the visitors: ${F.morning.people} + ${F.afternoon.people} = ${F.came}.`],
    steps: [
      `Morning: ${F.morning.people} × ${eur(F.morning.each)} = ${eur(am)}. Afternoon: ${F.afternoon.people} × ${eur(F.afternoon.each)} = ${eur(pm)}`,
      `The day: ${eur(am)} + ${eur(pm)} = ${eur(revenue)}`,
      `For each visitor: ${eur(revenue)} ÷ ${F.came} = ${eur(each)}. It is closer to the afternoon, where most people came.`,
    ],
    takeaway: "To join two averages, go back to the totals. The larger group pulls the result to its side.",
  }),
  "mission.openday.again@1": () => ({
    ...base,
    id: "mission.openday.again@1",
    context: `The day cost ${eur(F.cost)}: extra hours, coffee and cakes. This cost does not depend on the number of visitors. Once the things sold are paid, ${F.left}% of the sales are left. A visitor spends ${eur(each)} on average.`,
    question: `What is left of the day after its cost? How many visitors pay for the day? And how many more people would have come, if ${lastShare}% of the ${booked} people who booked had come, as last year?`,
    fields: [
      money("left", `What is left of the ${eur(revenue)}, before the cost of the day`, kept),
      money("result", "What is left after the cost of the day", result),
      count("need", "Visitors needed to pay for the day", need),
      count("missing", "More visitors, with the share of last year", missing),
      choice("What do you advise?", ["Every month: the day makes money and visitors grow by half", "Never again: the shop earned almost nothing", "Pay to share the page in larger groups", "Once more in autumn, with a message to those who booked"], 3),
    ],
    hints: [`${F.left}% of ${eur(revenue)}, then take the ${eur(F.cost)} away.`, `One visitor leaves ${F.left}% of ${eur(each)}. Divide the cost by this, and round up.`, `${lastShare}% of ${booked}, minus the ${F.came} who came.`],
    steps: [
      `${F.left}% of ${eur(revenue)} = ${eur(kept)}. After the cost: ${eur(kept)} − ${eur(F.cost)} = ${eur(result)}`,
      `One visitor leaves ${eur(each)} × ${F.left}% = ${eur(one)}. ${F.cost} ÷ ${one.toFixed(2)} = ${r2(F.cost / one)}: ${need} visitors. With the ${F.last.came} visitors of last year, the shop would have lost money.`,
      `${lastShare}% × ${booked} = ${could}, so ${missing} more visitors. They would leave ${missing} × ${eur(one)} = ${eur(missing * one)}. A message on the day before costs almost nothing.`,
      "The day pays for itself, with little to spare. Nobody knows yet if the visitors come back to buy a lamp: ask each one for an email, only if they agree, and look again in three months.",
    ],
    takeaway: "“It worked” is not enough to do it twelve times. Ask what it leaves, how close it was to a loss, and which small change would help the most.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.openday." + id, version: 1 }, skillOf });
const RATIO = "math.fraction-ratio.apply", PERCENT = "math.percentage.apply", WEIGHTED = "math.weighted-average.apply";

export const MISSIONS = [
  {
    id: "mission.openday",
    kind: "mission",
    chapter: "math",
    title: "Mission: The open day",
    summary: "The number of visitors grew by half, and the owner wants to do it every month. With percentages and averages only, find what worked and what leaked.",
    minutes: 35,
    prerequisites: ["math.points", "math.averages"],
    brief: [
      "Harbor & Pine is a fictional shop. On 13 June, it opened its workshop for a day. The visit was free, and people booked a place on the page of the event.",
      "The owner writes: “Visitors grew by half since last year! The café is our best partner, and people spend more than €10 each. Let's open every month. Do you agree?”",
      "Step 1 compares the places where people found the link. Step 2 follows those who booked. Step 3 looks at what visitors spend. Step 4 asks what the day leaves. Then you answer the owner.",
      "Every step uses the first chapter only: shares, percentages, points and averages.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["People who came", `${F.last.came} last year, ${F.came} this year`], ["Places booked", `${F.last.booked} last year, ${booked} this year`], ["Cost of the day", eur(F.cost)], ["Left once the things sold are paid", `${F.left}% of the sales`], ["Reminder before the day", "None was sent"]],
    },
    exercises: [
      step("channels", 1, "Where they found the link", { news: PERCENT, group: PERCENT, cafe: PERCENT, all: WEIGHTED, choice: "math.fraction-ratio.interpret" }),
      step("came", 2, "Booked, and came", { growth: "math.percent-change.apply", last: PERCENT, share: PERCENT, points: "math.percentage-points.apply", choice: "math.percentage-points.interpret" }),
      step("spent", 3, "What a visitor spends", { total: RATIO, each: WEIGHTED, choice: "math.weighted-average.recall" }),
      step("again", 4, "Shall we do it again?", { left: PERCENT, result: PERCENT, need: RATIO, missing: PERCENT, choice: "math.fraction-ratio.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Should the shop open its workshop every month? Answer first.",
        "What really improved since last year, and what got worse?",
        "What should change before the next open day?",
        "What do we still not know?",
      ],
      limit: 180,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Says that the number of visitors grew, and that a smaller share of the bookings came.",
        "Speaks of points, and not of percent, for the fall of this share.",
        `Corrects the average: ${eur(each)} for each visitor, and not more than €10.`,
        "Gives what is left after the cost, and says that it is little.",
        "Gives the café and the newsletter two different roles.",
        "Proposes one cheap change, and one thing to measure.",
      ],
      modelAnswer: [
        "Not every month: I would do it once more, in autumn, with one change.",
        `The day was a success: ${F.came} people came, ${Math.round(growth)}% more than last year. But the page brought ${booked} bookings, and only ${share}% of these people came. Last year, it was ${lastShare}%, so we lost ${lastShare - share} points. ${booked - F.came} places stayed empty.`,
        `Each visitor spent ${eur(each)}, and not more than €10: the afternoon had many more people, who bought less. After the cost of the day, ${eur(result)} are left. With fewer than ${need} visitors, we lose money.`,
        `So let us send a message on the day before. With the share of last year, ${missing} more people would come, for almost no cost.`,
        "Keep both the newsletter, which fills the workshop, and the café, where half of the visits become a booking. It had only 50 visits, so ask a second café before you count on it.",
        "We do not know if visitors come back to buy a lamp. Next time, let us ask who wants our news, and look again after three months.",
      ],
      alternatives: [
        "Do it once a season, and compare the four days before you decide on more.",
        "Ask for €2 to book, given back on the day: fewer people would book, and more of them would come.",
        "Keep the day even without any profit, if the owner sees it as advertising. Then say what it must bring, and measure it.",
      ],
    },
    professional: "Many mistakes in meetings are simple ones: an average of averages, points taken for percent, or one look at the only figure that grew. The first chapter is enough to see them.",
  },
];
