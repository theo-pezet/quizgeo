// Mission — Can the assistant write our product pages? No code: a trial of 40
// drafts written by a language model, checked against the product sheets. Find
// what is false, count it, price the whole work, then decide what may go online.
// Every figure is calculated again independently in drafts-mission.test.mjs.
const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

// Minutes of a person, for one text. An hour costs €30.
export const TRIAL = Object.freeze({ drafts: 40, ready: 26, small: 8, wrong: 6, read: 6, polish: 4, repair: 10, hour: 30, draft: 0.1 });
export const SHOP = Object.freeze({ pages: 200, writer: 12, setup: 300, orders: 4, back: 20, parcel: 9 });
const T = TRIAL, P = SHOP;
const minutes = T.drafts * T.read + T.small * T.polish + T.wrong * T.repair;
const people = r2(((minutes / 60) * T.hour) / T.drafts), each = r2(people + T.draft);
const saved = r2(P.pages * (P.writer - each) - P.setup), from = Math.ceil(P.setup / (P.writer - each));
const rate = r2((100 * T.wrong) / T.drafts), falsePages = (P.pages * T.wrong) / T.drafts;
const sold = falsePages * P.orders, returns = (sold * P.back) / 100, lost = returns * P.parcel;
const care = r2(P.pages * people), months = Math.ceil(care / lost);

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const base = { data: [], raw: {} };

export const STEPS = {
  "mission.drafts.read@1": () => ({
    ...base,
    id: "mission.drafts.read@1",
    context: "The product sheet of the oak lamp says: solid oak; 42 cm high; bulb not included; guarantee of 2 years; delivery in 3 to 5 days. Nothing else. The assistant received this sheet, and wrote the draft below. It is pleasant to read.",
    table: {
      caption: "The draft of the assistant, one statement at a time",
      columns: ["Number", "Statement"],
      rows: [["1", "Made of solid oak"], ["2", "42 cm high"], ["3", "Bulb included, ready to light your evenings"], ["4", "Guaranteed for 5 years"], ["5", "Delivered in 3 to 5 days"], ["6", "Loved by more than 2,000 customers"], ["7", "Oiled by hand in our workshop"]],
    },
    question: "Compare each statement with the sheet. How many does the sheet confirm? How many does it contradict? How many does it not mention?",
    fields: [
      count("same", "Confirmed by the sheet", 3),
      count("against", "Contradicted by the sheet", 2),
      count("unknown", "Not in the sheet", 2),
      { key: "choice", type: "choice", label: "What do you do with “Loved by more than 2,000 customers”?", options: ["Keep it: a warm sentence is not a promise", "Ask the assistant whether it is true", "Remove it, unless the shop can show this figure", "Write “loved by many customers”, which is safer"], expected: 2 },
    ],
    hints: ["Take one statement, find its line in the sheet, then go to the next one.", "Contradicted: the sheet says something else. Not in the sheet: it says nothing about it.", "The bulb and the guarantee are both different in the sheet."],
    steps: [
      "Confirmed: 1, 2 and 5. The wood, the height and the delivery are in the sheet: 3 statements",
      "Contradicted: 3 and 4. The bulb is not included, and the guarantee is 2 years: 2 statements",
      "Not in the sheet: 6 and 7. They may be true, and nobody knows: 2 statements",
      "3 + 2 + 2 = 7: every statement has been read once",
    ],
    takeaway: "A language model writes what usually comes next in such a text. A lamp often has a bulb, a shop often has happy customers. This is why its mistakes sound so natural, and why you compare with the facts, not with your feeling.",
  }),
  "mission.drafts.trial@1": () => ({
    ...base,
    id: "mission.drafts.trial@1",
    context: `Ana compared ${T.drafts} drafts with their sheets, in the same way. The shop has ${P.pages} pages to write. “Only ${T.wrong} are wrong,” says the owner. “The others are perfect.”`,
    table: {
      caption: `The trial: ${T.drafts} drafts, read one by one`,
      columns: ["Result", "Drafts"],
      rows: [["Ready to use", n0(T.ready)], ["True, with a sentence to improve", n0(T.small)], ["At least one false statement", n0(T.wrong)]],
    },
    question: `What share of the drafts can be used as they are? What share has a false statement? If the ${P.pages} pages are like the trial, how many would have one?`,
    fields: [
      { key: "ready", label: "Ready to use (%)", unit: "%", expected: r2((100 * T.ready) / T.drafts), decimals: 2 },
      { key: "wrong", label: "With a false statement (%)", unit: "%", expected: rate, decimals: 2 },
      count("pages", `Pages with a false statement, out of ${P.pages}`, falsePages),
      { key: "choice", type: "choice", label: `What does the trial say about the ${P.pages} pages?`, options: [`Exactly ${n0(falsePages)} will be wrong, and we can plan for them`, "Fewer will be wrong, as the assistant has now practised", `Nothing, because ${T.drafts} drafts are not ${P.pages}`, `Around ${n0(falsePages)}, and it does not say which ones`], expected: 3 },
    ],
    hints: ["Share = the part ÷ the whole trial.", `The whole trial is ${T.drafts} drafts, not the ${T.ready} good ones.`, `${T.wrong} ÷ ${T.drafts}, then the same share of ${P.pages}.`],
    steps: [
      `Ready: ${T.ready} ÷ ${T.drafts} = ${r2((100 * T.ready) / T.drafts)}%`,
      `False: ${T.wrong} ÷ ${T.drafts} = ${rate}%`,
      `${rate}% of ${P.pages} = ${n0(falsePages)} pages`,
      `Another trial of ${T.drafts} drafts could give 3 or 10 instead of ${T.wrong}. And the ${n0(falsePages)} pages carry no mark: someone has to read all ${P.pages} to find them.`,
    ],
    takeaway: "Before you trust an assistant with a task, take real cases, check them by hand and count. This share belongs to your task, your sheets and this assistant: measure it again when one of them changes.",
  }),
  "mission.drafts.cost@1": () => ({
    ...base,
    id: "mission.drafts.cost@1",
    context: `One draft costs ${eur(T.draft)}. A person then compares each draft with its sheet: ${T.read} minutes. Improving a sentence takes ${T.polish} more minutes. Repairing a false draft takes ${T.repair} more. An hour of this person costs ${eur(T.hour)}. In the trial, ${T.small} drafts had a sentence to improve and ${T.wrong} a false statement, out of ${T.drafts}. A copywriter asks ${eur(P.writer)} for a finished text. To prepare the sheets and the rules for the assistant costs ${eur(P.setup)}, once.`,
    question: `How many minutes did the person spend on the ${T.drafts} drafts? What does one finished text cost, with its draft? What does the shop save on ${P.pages} pages, once the preparation is paid? From how many pages is it worth preparing?`,
    fields: [
      count("minutes", `Minutes for the ${T.drafts} drafts`, minutes),
      money("each", "One finished text", each),
      money("saved", `Saved on ${P.pages} pages`, saved),
      count("from", "Pages needed to pay the preparation", from),
    ],
    hints: [`All ${T.drafts} drafts are read. Then add the minutes of the ${T.small} and of the ${T.wrong}.`, `${n0(minutes)} minutes cost ${n0(minutes)} ÷ 60 × ${eur(T.hour)}. Divide by ${T.drafts}, then add the draft.`, `One text saves ${eur(P.writer)} − ${eur(each)}. The preparation costs ${eur(P.setup)}.`],
    steps: [
      `${T.drafts} × ${T.read} + ${T.small} × ${T.polish} + ${T.wrong} × ${T.repair} = ${n0(minutes)} minutes`,
      `${n0(minutes)} ÷ 60 × ${eur(T.hour)} = ${eur(r2((minutes / 60) * T.hour))}. For one text: ${eur(r2((minutes / 60) * T.hour))} ÷ ${T.drafts} = ${eur(people)}, and ${eur(T.draft)} for the draft: ${eur(each)}`,
      `One text saves ${eur(P.writer)} − ${eur(each)} = ${eur(r2(P.writer - each))}. ${P.pages} × ${eur(r2(P.writer - each))} − ${eur(P.setup)} = ${eur(saved)}`,
      `${eur(P.setup)} ÷ ${eur(r2(P.writer - each))} = ${r2(P.setup / (P.writer - each))}, so ${from} pages`,
    ],
    takeaway: `The draft is almost free; the check is the real price. An assistant that costs ${eur(T.draft)} a text costs ${eur(each)} once someone can answer for what it says.`,
  }),
  "mission.drafts.skip@1": () => ({
    ...base,
    id: "mission.drafts.skip@1",
    context: `The owner asks: “And if nobody reads them? The check costs ${eur(people)} a text.” Suppose that ${n0(falsePages)} of the ${P.pages} pages go online with a false statement. Each page brings ${P.orders} orders a month. On a false page, ${P.back}% of the customers send the product back, and a return costs ${eur(P.parcel)}.`,
    question: `How many products come back each month because of the false pages? What do they cost? After how many whole months has the check of the ${P.pages} pages paid for itself?`,
    fields: [
      count("returns", "Returns in a month", returns),
      money("lost", "Their cost in a month", lost),
      count("months", "Months to pay the check", months),
      { key: "choice", type: "choice", label: "What is the most serious thing that this calculation leaves out?", options: ["The minutes that the assistant needs to write", `The promises: some buyers will ask for the 5 years`, `The price of the ${P.pages} drafts, which is paid in every case`, "The pages that nobody visits, as they sell nothing"], expected: 1 },
    ],
    hints: [`First the orders on the false pages: ${n0(falsePages)} × ${P.orders}.`, `${P.back}% of these orders come back, for ${eur(P.parcel)} each.`, `The check costs ${P.pages} × ${eur(people)}. Divide by the cost of one month, then round up.`],
    steps: [
      `${n0(falsePages)} × ${P.orders} = ${n0(sold)} orders a month on false pages. ${P.back}% come back: ${n0(returns)} returns`,
      `${n0(returns)} × ${eur(P.parcel)} = ${eur(lost)} a month`,
      `The check: ${P.pages} × ${eur(people)} = ${eur(care)}. ${eur(care)} ÷ ${eur(lost)} = ${r2(care / lost)}, so ${months} months`,
      "The false guarantee is worse than a return: the shop wrote it, and may have to keep it. It costs trust too, and trust has no line in this table.",
    ],
    takeaway: "The assistant writes, and the shop answers for every word. Decide who reads before you decide how much to publish.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.drafts." + id, version: 1 }, skillOf });
const READ = "math.data-reading.apply", WHY = "math.data-reading.interpret", UE = "finance.unit-economics.apply", BE = "finance.break-even.apply";

export const MISSIONS = [
  {
    id: "mission.drafts",
    kind: "mission",
    chapter: "business",
    title: "Mission: Can the assistant write our product pages?",
    summary: "An AI assistant writes 200 texts in an hour, for almost nothing. Check what it says, count its mistakes, find the real price, then decide what may go online.",
    minutes: 45,
    keywords: "language model copywriter product description fact check automation quality control",
    prerequisites: ["math.ratios", "fin.break-even"],
    brief: [
      "Harbor & Pine is a fictional shop. It has 200 product pages with almost no text. An AI assistant, that is, a language model, can write them all this afternoon. The owner has read five drafts and loves them.",
      "The owner asks you: “They are ready, and they cost nothing. Why don't we put them online tonight?” You need no code for this mission.",
      "Step 1 reads one draft against the facts. Step 2 counts the mistakes of a trial. Step 3 finds the price of a finished text. Step 4 looks at what happens if nobody reads. Then you write to the owner.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Pages to write", n0(P.pages)], ["Drafts already checked by Ana", n0(T.drafts)], ["One draft of the assistant", eur(T.draft)], ["One finished text by a copywriter", eur(P.writer)], ["One hour of the person who checks", eur(T.hour)], ["Sheets and rules to prepare, once", eur(P.setup)], ["What the assistant receives", "The product sheet, and no data about customers"]],
    },
    exercises: [
      step("read", 1, "One draft, against the facts", { same: READ, against: READ, unknown: READ, choice: WHY }),
      step("trial", 2, "Count the mistakes", { ready: "math.percentage.apply", wrong: "math.percentage.apply", pages: "math.percentage.apply", choice: WHY }),
      step("cost", 3, "The price of a finished text", { minutes: UE, each: UE, saved: UE, from: BE }),
      step("skip", 4, "And if nobody reads?", { returns: UE, lost: UE, months: BE, choice: "finance.unit-economics.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Can the texts go online tonight? Answer first, then give your reason.",
        "How should the shop work with the assistant? Say who reads, against what, and what happens to a statement that nobody can prove.",
        "What does it cost, and what does it save compared with a copywriter?",
        "How will you know that it still works in three months?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Gives the share of drafts with a false statement, and the size of the trial.",
        "Uses the price of a finished text, not the price of a draft.",
        "Names a person who reads each text before it goes online.",
        "Says what to do with a statement that is not in the sheet.",
        "Mentions the promise the shop makes, such as the guarantee.",
        "Plans a new count later, or when something changes.",
        "Stays fair to the assistant: it saves money when someone checks.",
      ],
      modelAnswer: [
        "Not tonight, but soon: let the assistant write, and let one of us read every text before it goes online.",
        `We checked ${T.drafts} drafts. ${T.ready} were ready, and ${T.wrong} said something false, such as a guarantee of 5 years instead of 2. On ${P.pages} pages, that is around ${n0(falsePages)}, and nothing shows which ones.`,
        `With the reading, a finished text costs ${eur(each)}, against ${eur(P.writer)} for a copywriter. We save ${eur(saved)} on the ${P.pages} pages, preparation included.`,
        `Without it, returns alone would cost about ${eur(lost)} a month, and we may have to keep promises that we never made.`,
        "The rule is simple: each statement is in the sheet, or it goes out. Ana reads and signs. We start with the 40 pages that sell the most.",
        "In three months, I count again on 40 new texts. If more than 6 are false, we stop and correct the sheets first. The trial is small, and the share of returns is an estimate.",
      ],
      alternatives: [
        `Give the ${T.drafts} best-selling pages to a copywriter, and use the assistant, with a reader, for the ${P.pages - T.drafts} others.`,
        "Publish only a table of facts taken from the sheets, without any sentence. It is less pleasant to read, and nothing can be invented.",
        "Let the assistant improve texts written by the team, instead of writing them. A person still compares the result with the sheet.",
      ],
    },
    professional: "Teams that use an assistant well do three things: they give it the facts, they count its mistakes on real cases, and they write down who answers for the result.",
  },
];
