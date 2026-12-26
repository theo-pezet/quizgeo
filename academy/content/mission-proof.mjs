// Mission — Did the work pay? The end of the SEO plan: the shop paid for two
// pages, and the agency claims the whole rise. Compare with the pages nobody
// touched, page by page, take away the ads and the season, then decide what
// comes next without counting the money already spent.
// Every figure is calculated again independently in proof-mission.test.mjs.
import { PLAN, SEARCH } from "./mission-seo.mjs";

const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + Math.abs(x).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 2 });

// Clicks without the name of the shop. January is before the work.
export const MONTHS = Object.freeze({ lamp: [120, 190], shelves: [90, 675], others: [480, 720], ads: [400, 420] });
export const NEXT = Object.freeze({ follow: PLAN.monthly / 2, redo: 400, months: 10 });
const M = MONTHS, lamp = SEARCH.lamp, shelves = SEARCH.shelves;
const both = [0, 1].map((i) => M.lamp[i] + M.shelves[i]);
const season = M.others[1] / M.others[0];
const rise = ([before, after]) => r2((100 * (after - before)) / before);
const alone = (k) => M[k][0] * season;
const due = (k) => M[k][1] - alone(k);
const moved = alone("ads") - M.ads[1];
const fresh = due("shelves") - moved;
const orders = r2(((fresh * shelves.buy) / 100) * shelves.order), saved = r2(moved * PLAN.adClick);
const november = r2(orders + saved), usual = r2(november / season);
const lampUsual = r2((((due("lamp") / season) * lamp.buy) / 100) * lamp.order);
const hoped = r2((((lamp.shown * (6 - lamp.ctr)) / 100) * lamp.buy * lamp.order) / 100);
const again = Math.ceil(NEXT.redo / (hoped - NEXT.follow));
const paid = 2 * PLAN.page + NEXT.months * PLAN.monthly;

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected, decimals: 2 });
const rate = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected, decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const base = { data: [], raw: {} };
const TABLE = {
  caption: "Clicks in one month, without the name of the shop",
  columns: ["Pages", "January, before the work", "November"],
  rows: [["The lamp (improved)", ...M.lamp.map(n0)], ["The shelves (improved)", ...M.shelves.map(n0)], ["The other products (nobody touched them)", ...M.others.map(n0)]],
};

export const STEPS = {
  "mission.proof.rise@1": () => ({
    ...base,
    id: "mission.proof.rise@1",
    context: "The work was paid on 1 February. In November, the agency writes: “The clicks of your two pages have been multiplied by four, thanks to us.”",
    table: TABLE,
    question: "By how much did the clicks of the two improved pages rise, together? And the clicks of the other pages?",
    fields: [
      rate("both", "The two improved pages", rise(both)),
      rate("others", "The other pages", rise(M.others)),
      { key: "choice", type: "choice", label: "What is missing in the agency's message?", options: ["The position of each page in November", "What the two pages would have done without the work", "The clicks with the name of the shop", "The number of words that the agency added to the two pages"], expected: 1 },
    ],
    hints: ["Rise = (after − before) ÷ before.", "Add the two improved pages first: January, then November.", `(${n0(both[1])} − ${n0(both[0])}) ÷ ${n0(both[0])}.`],
    steps: [
      `The two pages: ${n0(both[0])} clicks, then ${n0(both[1])}. (${n0(both[1])} − ${n0(both[0])}) ÷ ${n0(both[0])} = ${rise(both)}%`,
      `The other pages: (${n0(M.others[1])} − ${n0(M.others[0])}) ÷ ${n0(M.others[0])} = ${rise(M.others)}%`,
      "In November, people buy more for their homes. Pages that nobody touched rose too, so a part of the rise has nothing to do with the work.",
    ],
    takeaway: "“Before and after” always contains the season, the news and the rest of the market. Look at something that did not change, over the same months.",
  }),
  "mission.proof.due@1": () => ({
    ...base,
    id: "mission.proof.due@1",
    context: `The other pages went from ${n0(M.others[0])} to ${n0(M.others[1])} clicks: they were multiplied by ${season}. Suppose that the lamp and the shelves would have followed them without the work.`,
    table: TABLE,
    question: "How many clicks would each page have in November without the work? How many clicks come from the work?",
    fields: [
      count("lampAlone", "The lamp without the work", alone("lamp")),
      count("lamp", "The lamp: clicks from the work", due("lamp")),
      count("shelves", "The shelves: clicks from the work", due("shelves")),
      { key: "choice", type: "choice", label: "What can you say about the page of the lamp?", options: ["The work succeeded, as its clicks rose by 58%", "It lost clicks because of the work", "No clear effect: it rose like the others", "Nothing yet: it needs more months to rise"], expected: 2 },
    ],
    hints: ["First the clicks without the work, then the difference with November.", `Without the work: January × ${season}.`, `The shelves: ${n0(M.shelves[0])} × ${season} = ${n0(alone("shelves"))} without the work.`],
    steps: [
      `The lamp: ${n0(M.lamp[0])} × ${season} = ${n0(alone("lamp"))} without the work. ${n0(M.lamp[1])} − ${n0(alone("lamp"))} = ${n0(due("lamp"))} clicks from the work`,
      `The shelves: ${n0(M.shelves[0])} × ${season} = ${n0(alone("shelves"))} without the work. ${n0(M.shelves[1])} − ${n0(alone("shelves"))} = ${n0(due("shelves"))} clicks from the work`,
      `${n0(due("lamp"))} clicks in a month is as small as an ordinary change from one month to the next. The work changed one page out of two.`,
    ],
    takeaway: "A total hides its parts. Compare each page with what it would have done alone: here, one success pays for a page where nothing happened.",
  }),
  "mission.proof.worth@1": () => ({
    ...base,
    id: "mission.proof.worth@1",
    context: `The page of the shelves has ${n0(due("shelves"))} clicks from the work. The shop also buys ads on the same words, at ${eur(PLAN.adClick)} a click: ${n0(M.ads[0])} paid clicks in January, ${n0(M.ads[1])} in November. With the season alone, they would have been multiplied by ${season} too. The missing ones now arrive through the page. 100 new visits give ${shelves.buy} orders, and one order brings ${eur(shelves.order)}.`,
    question: "How many clicks left the ads for the page? What did the page really bring in November, and what would it bring in a month like January?",
    fields: [
      count("moved", "Clicks that left the ads", moved),
      count("fresh", "Clicks really new", fresh),
      money("november", "The page in November", november),
      money("usual", "The page in a month like January", usual),
    ],
    hints: [`Without the page, the ads would have ${n0(M.ads[0])} × ${season} clicks in November.`, `Two gains: the orders of the new clicks, and ${eur(PLAN.adClick)} for each click that left the ads.`, `For a month like January, divide the result of November by ${season}.`],
    steps: [
      `The ads: ${n0(M.ads[0])} × ${season} = ${n0(alone("ads"))} expected, ${n0(M.ads[1])} paid. ${n0(moved)} clicks left the ads`,
      `Really new: ${n0(due("shelves"))} − ${n0(moved)} = ${n0(fresh)} clicks`,
      `${n0(fresh)} × ${shelves.buy}% × ${eur(shelves.order)} = ${eur(orders)}. Saved: ${n0(moved)} × ${eur(PLAN.adClick)} = ${eur(saved)}. Together: ${eur(november)}`,
      `In a month like January: ${eur(november)} ÷ ${season} = ${eur(usual)}`,
    ],
    takeaway: "A result measured in the best month is not the result of every month. Bring it back to an ordinary month before you count a year with it.",
  }),
  "mission.proof.next@1": () => ({
    ...base,
    id: "mission.proof.next@1",
    context: `From here, count in months like January. The shelves bring ${eur(usual)} a month, and the lamp ${eur(lampUsual)}. The agency asks ${eur(NEXT.follow)} a month to follow each page. It also proposes to start the page of the lamp again, for ${eur(NEXT.redo)}: with 6 clicks for 100 times shown, it would bring ${eur(hoped)} a month, before the ${eur(NEXT.follow)}. The shop has already paid ${eur(paid)}.`,
    question: "What does each page leave in a month, once it is followed? Once the new page of the lamp has risen, how many whole months does it need to pay back its price?",
    fields: [
      money("shelves", "The shelves, after the follow-up", r2(usual - NEXT.follow)),
      money("lamp", "The lamp, after the follow-up", r2(lampUsual - NEXT.follow)),
      count("again", "Months to pay back the new page", again),
      { key: "choice", type: "choice", label: `How should the ${eur(paid)} already paid count in this decision?`, options: ["The shop must continue, or all this money is lost", "Not at all: it is spent in every case", "Add it to the price of the new page", "Divide it by the months that are left"], expected: 1 },
    ],
    hints: ["What a page leaves = what it brings − its follow-up. It can be negative.", `The new page of the lamp leaves ${eur(hoped)} − ${eur(NEXT.follow)} each month.`, `${eur(NEXT.redo)} ÷ ${eur(r2(hoped - NEXT.follow))}, then round up to a whole month.`],
    steps: [
      `The shelves: ${eur(usual)} − ${eur(NEXT.follow)} = ${eur(r2(usual - NEXT.follow))} a month`,
      `The lamp: ${eur(lampUsual)} − ${eur(NEXT.follow)} = ${eur(r2(lampUsual - NEXT.follow))} a month. Stop this follow-up`,
      `The new page: ${eur(NEXT.redo)} ÷ (${eur(hoped)} − ${eur(NEXT.follow)}) = ${r2(NEXT.redo / (hoped - NEXT.follow))}, so ${again} months, if it reaches its target. The first time, it did not`,
      `The ${eur(paid)} are the same in every choice. Compare only what is still to pay with what is still to come.`,
    ],
    takeaway: "Money already spent is a reason to learn, never a reason to continue. Decide page by page, on what comes next.",
  }),
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.proof." + id, version: 1 }, skillOf });
const INC = "acquisition.incrementality.apply", WHY = "acquisition.incrementality.interpret", UE = "finance.unit-economics.apply";

export const MISSIONS = [
  {
    id: "mission.proof",
    kind: "mission",
    chapter: "acquisition",
    title: "Mission: Did the work pay?",
    summary: "The agency says that the clicks have been multiplied by four, thanks to its work. Check it, then decide what to pay next.",
    minutes: 50,
    prerequisites: ["acq.incrementality", "fin.break-even"],
    brief: [
      "Harbor & Pine is a fictional shop. It paid an agency to improve two pages, the lamp and the shelves, so that people find them in a search engine. Ten months later, the clicks are much higher. The agency asks to continue, and to do more.",
      "The owner asks you: “It works, doesn't it? Shall I sign?” This mission follows “The SEO plan”, but you can do it alone: the facts you need are here.",
      "Step 1 looks at the rise. Step 2 finds what the work changed, page by page. Step 3 goes to euros. Step 4 decides what is worth paying from now on. Then you write to the owner.",
    ],
    dossier: {
      caption: "What the shop knows",
      columns: ["Fact", "Value"],
      rows: [["Paid for the two pages, on 1 February", eur(2 * PLAN.page)], ["Paid each month since then", `${eur(PLAN.monthly)}, or ${eur(NEXT.follow)} a page`], ["Paid until the end of November", eur(paid)], ["Orders for 100 visits", `The lamp ${lamp.buy}, the shelves ${shelves.buy}`], ["Result of one order", `The lamp ${eur(lamp.order)}, the shelves ${eur(shelves.order)}`], ["Changes on the other pages", "None since January"]],
    },
    exercises: [
      step("rise", 1, "The rise", { both: "math.percent-change.apply", others: "math.percent-change.apply", choice: WHY }),
      step("due", 2, "Page by page", { lampAlone: INC, lamp: INC, shelves: INC, choice: WHY }),
      step("worth", 3, "In euros, in an ordinary month", { moved: INC, fresh: INC, november: UE, usual: UE }),
      step("next", 4, "What comes next", { shelves: UE, lamp: UE, again: "finance.break-even.apply", choice: "finance.break-even.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Did the work succeed? Answer page by page, with the figures you rely on.",
        "What should the owner pay from now on, and what should stop?",
        "Why is the agency's “multiplied by four” not the right figure?",
        "What could make your own conclusion wrong, and what would you check?",
      ],
      limit: 200,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Separates the page that succeeded from the page where nothing happened.",
        "Uses the pages nobody touched to explain the season.",
        "Gives the gain in euros, for an ordinary month.",
        "Says what to pay and what to stop, page by page.",
        "Does not use the money already spent as a reason to continue.",
        "Names one weakness of the comparison, such as a single month or pages that are different.",
        "Stays fair to the agency: one page really succeeded.",
      ],
      modelAnswer: [
        `Half of it worked: keep the follow-up of the shelves, stop the one of the lamp, and do not sign for more now.`,
        `The clicks were multiplied by four, but the pages nobody touched rose by ${rise(M.others)}% in the same months. This is the season. Compared with them, the work brought ${n0(due("shelves"))} clicks to the shelves in November and only ${n0(due("lamp"))} to the lamp.`,
        `For the shelves, ${n0(moved)} of these clicks were ads we no longer pay. In an ordinary month, the page brings about ${eur(usual)}, for ${eur(NEXT.follow)} of follow-up. The lamp brings ${eur(lampUsual)} for the same price.`,
        `Starting the lamp again costs ${eur(NEXT.redo)}. It would take ${again} months to pay it back, if the page rises this time. First ask the agency why it did not rise. The ${eur(paid)} already paid should not push us to sign.`,
        "My comparison uses one month, and pages that sell other products. I would check October and December in the same way, and the number of real orders, before the end of January.",
      ],
      alternatives: [
        `Sign for the lamp, but pay only if the page passes 6 clicks for 100 times shown in an ordinary month. This moves the risk to the agency.`,
        "Stop every follow-up for three months, and see if the page of the shelves keeps its clicks without it. If it does, the shop saves this money too.",
        "Move the effort to another page with the same recipe as the shelves, instead of trying the lamp a second time.",
      ],
    },
    professional: "Every supplier shows a rise. The person who signs asks three questions: compared with what, on which page, and what does it cost from now on?",
  },
];
