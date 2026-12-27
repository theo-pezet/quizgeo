// Mission — The lamp that gets too hot. Four messages, 500 lamps in the houses
// of customers, and a supplier who asks to wait. What do we do today?
// No code. Every figure is calculated again independently in recall-mission.test.mjs.
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

export const BATCHES = Object.freeze({
  a: Object.freeze({ name: "Batch A", sold: 700, messages: 0, tested: 40, hot: 0 }),
  b: Object.freeze({ name: "Batch B", sold: 500, messages: 4, tested: 40, hot: 6 }),
});
export const WAIT = Object.freeze({ days: 10, day: 8, leaves: 18, price: 45, label: 6, base: 14 });
export const PLACES = Object.freeze([
  Object.freeze({ name: "Our own site", sold: 320, replied: 200, how: "E-mail" }),
  Object.freeze({ name: "The shop in town", sold: 110, replied: 10, how: "Poster on the door" }),
  Object.freeze({ name: "The marketplace", sold: 70, replied: 30, how: "Message sent by the marketplace" }),
]);
export const CHOSE = Object.freeze({ refund: 90, base: 150 });
const { a: A, b: B } = BATCHES, W = WAIT;
const all = A.sold + B.sold, rate = r2((100 * B.hot) / B.tested), hot = (B.sold * B.hot) / B.tested;
const more = W.days * W.day, moreHot = (more * B.hot) / B.tested, gain = more * W.leaves, back = W.price + W.label;
const replied = PLACES.reduce((sum, p) => sum + p.replied, 0), out = B.sold - replied, outHot = (out * B.hot) / B.tested, town = PLACES[1];
const paid = CHOSE.refund * back + CHOSE.base * W.base, like = r2((paid * B.sold) / replied), most = B.sold * back;

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const share = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.recall.signal@1": () => ({
    ...base,
    id: "mission.recall.signal@1",
    context: `The Quay lamp was made in two batches. The base of batch B comes from another factory. This morning, the shop switched on ${A.tested} new lamps of each batch for three hours, and measured the heat of the base.`,
    table: { caption: "What we know this morning", columns: ["Batch", "Sold", "Messages about heat", "Lamps tested", "Too hot"], rows: Object.values(BATCHES).map((b) => [b.name, n0(b.sold), n0(b.messages), n0(b.tested), n0(b.hot)]) },
    question: "Which share of the buyers of batch B wrote to us? Which share of its tested lamps is too hot? If the lamps sold are like the tested ones, how many of them are too hot?",
    fields: [
      share("wrote", "Buyers of batch B who wrote", r2((100 * B.messages) / B.sold)), share("rate", "Tested lamps of batch B that are too hot", rate), count("hot", "Lamps too hot, among those sold in batch B", hot),
      { key: "choice", type: "choice", label: `In batch A, no lamp of the ${A.tested} was too hot. What can we say?`, options: ["Batch A has no problem", "A problem there is rare, if there is one", "The test of batch A was not made with enough care", "Batch A is as bad as batch B"], expected: 1 },
    ],
    hints: ["Keep batch B only: its messages, its buyers, its tests.", `The buyers who wrote: ${B.messages} ÷ ${B.sold}. The tests: ${B.hot} ÷ ${B.tested}.`, `Apply the share of the tests to the ${B.sold} lamps sold.`],
    steps: [
      `Who wrote: ${B.messages} ÷ ${B.sold} = ${r2((100 * B.messages) / B.sold)}%`,
      `The tests: ${B.hot} ÷ ${B.tested} = ${rate}%`,
      `In the houses: ${B.sold} × ${rate}% = ${hot} lamps`,
      `The supplier says “${B.messages} in ${n0(all)}, so ${r2((100 * B.messages) / all)}%”. This counts the people who wrote, not the lamps that are too hot. Most people have not noticed, or have said nothing.`,
      `${B.hot} in ${B.tested} is a small test: ${hot} is an order of size. For batch A, if one lamp in 13 were too hot, a test of ${A.tested} would still find none about one time in 25.`,
    ],
    takeaway: "The number of complaints measures who writes. To know how large a problem is, go and look at the products yourself.",
  }),
  "mission.recall.wait@1": () => ({
    ...base,
    id: "mission.recall.wait@1",
    context: `The supplier writes: “Do nothing yet. Our laboratory will know in ${W.days} days.” The shop sells ${W.day} Quay lamps a day, now all of batch B. Each one leaves ${eur(W.leaves)}. If we take a lamp back later, we give ${eur(W.price)} to the customer and pay ${eur(W.label)} for the parcel. We keep the ${rate}% of the tests.`,
    question: "If we go on selling while we wait, how many more lamps go out, and how many of them are too hot? What do these sales leave? What does it cost to take all of them back?",
    fields: [
      count("sold", "Lamps sold while we wait", more), count("hot", "Too hot among them", moreHot), money("gain", "Left by these sales", gain), money("back", "To take all of them back", more * back),
      { key: "choice", type: "choice", label: "Why stop the sales today, before anybody is sure?", options: ["The supplier must be lying to us", "A laboratory always finds a fault", "We can start again, but not undo a burn", "The other lamps of the shop will sell better"], expected: 2 },
    ],
    hints: [`${W.days} days, ${W.day} lamps a day.`, `One lamp taken back costs ${eur(W.price)} + ${eur(W.label)}.`, `The lamps too hot: ${rate}% of those sold while we wait.`],
    steps: [
      `Sold: ${W.days} × ${W.day} = ${more} lamps`,
      `Too hot: ${more} × ${rate}% = ${moreHot}`,
      `Left by the sales: ${more} × ${eur(W.leaves)} = ${eur(gain)}`,
      `To take them back: ${more} × (${eur(W.price)} + ${eur(W.label)}) = ${eur(more * back)}`,
      `If the laboratory finds nothing, stopping has cost ${eur(gain)} at most. If it finds the fault, waiting has put ${moreHot} more dangerous lamps in houses.`,
    ],
    takeaway: "When you are not sure, compare the two mistakes. One costs some sales. The other can hurt somebody. Choose the one that you can repair.",
  }),
  "mission.recall.reach@1": () => ({
    ...base,
    id: "mission.recall.reach@1",
    context: `The sales are stopped, and the shop has told the authority. Everyone who bought batch B is asked to unplug the lamp and to answer. One week later, here are the answers. We suppose that the lamps still out are like the tested ones: ${rate}% too hot.`,
    table: { caption: "Batch B: who has answered after one week", columns: ["Bought", "Told by", "Lamps sold", "Answers"], rows: PLACES.map((p) => [p.name, p.how, n0(p.sold), n0(p.replied)]) },
    question: "Which share of all the buyers has answered? And in the shop in town? How many lamps are still out without an answer, and how many of them are too hot?",
    fields: [
      share("all", "All the buyers who answered", r2((100 * replied) / B.sold)), share("town", "Those of the shop in town", r2((100 * town.replied) / town.sold)), count("out", "Lamps without an answer", out), count("hot", "Too hot among them", outHot),
      { key: "choice", type: "choice", label: "What do we do next?", options: ["Send the same e-mail again to everyone", "Stop there, as the people who care have answered", "Wait until the others see the poster", "Look for other ways to reach the buyers in town"], expected: 3 },
    ],
    hints: ["Add the three lines first: lamps sold, then answers.", "A share of the town: its answers, divided by its own sales.", "Without an answer = lamps sold − answers."],
    steps: [
      `All: ${PLACES.map((p) => p.replied).join(" + ")} = ${replied}, and ${replied} ÷ ${B.sold} = ${r2((100 * replied) / B.sold)}%`,
      `In town: ${town.replied} ÷ ${town.sold} = ${r2((100 * town.replied) / town.sold)}%`,
      `Without an answer: ${B.sold} − ${replied} = ${out}`,
      `Too hot among them: ${out} × ${rate}% = ${outHot}`,
      `The shop has no address for the people in town. A local newspaper, the other shops of the street and the loyalty cards can reach them. For the ${PLACES[0].sold - PLACES[0].replied} silent buyers of the site, a phone call or a letter does what a third e-mail does not.`,
    ],
    takeaway: "A message sent is not a message received. Count the people who answered, place by place, and change the way where the silence is.",
  }),
  "mission.recall.cost@1": () => ({
    ...base,
    id: "mission.recall.cost@1",
    context: `Each customer chooses: the ${eur(W.price)} back, or a new safe base sent by post. A refund costs ${eur(back)} with the parcel, and a new base ${eur(W.base)}. Of the ${replied} answers, ${CHOSE.refund} want the money and ${CHOSE.base} the new base.`,
    question: `What have these ${replied} answers cost? If all the ${B.sold} buyers answer and choose in the same way, what does the recall cost? And if all of them want the money?`,
    fields: [
      money("now", `The ${replied} answers`, paid), money("like", `${B.sold} answers, with the same choices`, like), money("most", `${B.sold} refunds`, most),
      { key: "choice", type: "choice", label: "A colleague proposes a softer title, “Improve your lamp”: fewer people will answer, and it will cost less. What is wrong with it?", options: ["The title is too short to be read", "Each lamp that stays out is still dangerous", "People will all ask for their money", "The supplier will not pay for the bases"], expected: 1 },
    ],
    hints: [`${CHOSE.refund} refunds at ${eur(back)}, and ${CHOSE.base} bases at ${eur(W.base)}.`, `From ${replied} answers to ${B.sold}: divide by ${replied}, then multiply by ${B.sold}.`, `At the most: ${B.sold} × ${eur(back)}.`],
    steps: [
      `Now: ${CHOSE.refund} × ${eur(back)} + ${CHOSE.base} × ${eur(W.base)} = ${eur(paid)}`,
      `With the same choices: ${eur(paid)} ÷ ${replied} × ${B.sold} = ${eur(like)}`,
      `At the most: ${B.sold} × ${eur(back)} = ${eur(most)}`,
      "The money of the recall must be ready for the last figure, not for the first. Ask the supplier and the insurance after, and not before, telling the customers.",
      "In the European Union, a recall normally gives the choice between at least two of these: a repair, another product, the money back. There is also a model for the notice. Read the rules of each country where you sell.",
    ],
    takeaway: "Here, a good result costs money: each answer is one lamp less that can burn somebody. Never judge a recall by how little it cost.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.recall." + id, version: 1 }, skillOf });
const PCT = "math.percentage.apply", RISK = "executive.risk.apply", RISKY = "executive.risk.interpret", UE = "finance.unit-economics.apply", BIAS = "stats.sampling.interpret";

export const MISSIONS = [
  {
    id: "mission.recall",
    kind: "mission",
    chapter: "executive",
    title: "Mission: The lamp that gets too hot",
    summary: "Four customers write that a lamp burns their fingers, and the supplier asks you to wait. Find how many lamps are dangerous, decide today, reach the buyers, then write to them.",
    minutes: 45,
    keywords: "crisis communication recall product safety danger risk decision emergency reputation apology notice supplier customers refund",
    prerequisites: ["exec.risk", "stat.sampling"],
    brief: [
      "Harbor & Pine is a fictional shop. In one week, four customers have written about the Quay lamp: its base gets so hot that it hurts. One table has a brown mark, and one person has a small burn on a finger.",
      `The supplier answers: “Four in ${n0(all)} is nothing. Do nothing before our laboratory has finished.” The owner is worried, about the customers and about the name of the shop. They ask you: “What do we do today?”`,
      "Step 1 measures the problem. Step 2 compares waiting and stopping. Step 3 counts the people who answer. Step 4 counts the money. Then you write to the owner, and to the customers. You need no code.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["The lamp", `Quay, ${eur(W.price)}`], ["Sold", `${n0(A.sold)} of batch A, ${n0(B.sold)} of batch B`], ["How to know the batch", "A letter under the base: A or B"], ["Messages about heat", `${B.messages}, all about batch B`], ["The laboratory of the supplier", `Answers in ${W.days} days`], ["Addresses of the buyers", "On our site only"], ["To write or to call us", "quay@harborandpine.example, or a free phone number"]],
    },
    exercises: [
      step("signal", 1, "How many lamps are dangerous?", { wrote: PCT, rate: PCT, hot: RISK, choice: BIAS }),
      step("wait", 2, "Wait, or stop today?", { sold: RISK, hot: RISK, gain: UE, back: UE, choice: RISKY }),
      step("reach", 3, "Who has answered?", { all: PCT, town: PCT, out: RISK, hot: RISK, choice: RISKY }),
      step("cost", 4, "What it costs, and what it buys", { now: UE, like: UE, most: RISK, choice: RISKY }),
    ],
    recommendation: {
      prompt: [
        "To the owner, in two sentences: what do we do today, and why not wait?",
        "Now the message to the buyers. Begin with the lamp, its batch, and the danger.",
        "Tell them what to do at once, what they can choose, and how to answer.",
        "What do you still not know, and when do you write again?",
      ],
      limit: 220,
      criteria: [
        "Stops the sales today, before the answer of the laboratory.",
        "Says the danger with plain words: the base can burn.",
        "Asks first to unplug the lamp.",
        "Helps people to know if it is their lamp: name, batch, where to look.",
        "Gives the choice between the money and a new base, both free.",
        "Gives a simple way to answer.",
        "Does not make the problem smaller, and does not accuse the supplier.",
        "Says what is not known yet, for batch A too.",
      ],
      modelAnswer: [
        `To the owner: we stop selling the Quay lamp today, and we tell the authority and the ${B.sold} buyers of batch B. In our test, ${B.hot} lamps of ${B.tested} were too hot; waiting ${W.days} days brings ${eur(gain)} and puts about ${moreHot} more of them in houses.`,
        "To the buyers. Title: “Danger of burns: unplug your Quay lamp”.",
        "The base of some Quay lamps of batch B gets hot enough to burn you. Please unplug your lamp now, and do not use it again. Turn it over: if you read the letter B under the base, it is one of them.",
        `You choose: your ${eur(W.price)} back, or a new safe base. Both are free, and so is the parcel. You do not need the receipt.`,
        "Write to quay@harborandpine.example, or call our free number. If you gave the lamp to somebody, please tell them today.",
        `We found no hot lamp in batch A, but we have tested only ${A.tested}. We are testing more, and we will write again on Friday, whatever we find.`,
        "We are sorry. We should have tested the new base before selling it.",
      ],
      alternatives: [
        "Take back batch A too, at once. It costs more, and it is the careful choice if more tests cannot be made this week.",
        "Offer another lamp of the shop as a third choice, for the people who need light tonight.",
        "Ask an independent laboratory too: its answer will be believed more than ours.",
      ],
    },
    professional: "Prepare the bad day on a quiet one: who can stop a sale, where the addresses are, and who writes the first message. In a crisis, the first hours go to looking for these three things.",
  },
];
