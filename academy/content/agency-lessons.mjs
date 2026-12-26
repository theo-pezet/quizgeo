// Chapter 9, continued — Pay an agency, and get what you need from it.
const P = "executive.agency";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const AGENCY_LESSONS = [
  {
    id: "exec.agency",
    chapter: "executive",
    title: "Work with an agency: the brief, the price, the way out",
    minutes: 30,
    summary: "Write a brief that can be answered, compare two ways to pay, and know what it costs to leave.",
    prerequisites: ["exec.goals", "math.percentages"],
    explain: [
      "An agency lends you skills for a time. Before you call one, ask what you want to buy: hands, because the team has no time, or knowledge, because nobody inside has it. The contract is not the same.",
      "The brief is the page that you give to the agencies. It says the problem and not the solution: “half of our customers order only once”, and not “we need an app”. Add the people concerned, the result that you expect with its number, the budget, the date, and what you have already tried.",
      "Say the budget. Without it, one agency answers for €5,000 and another for €50,000, and you cannot compare them. Send the same page to three agencies, and no more: each answer takes them days of work.",
      "There are three usual ways to pay: by the hour, a fixed price each month, or a part of the advert budget. Each one rewards something. Ask yourself what the agency wins if it works more, less, or better.",
      "Read the end of the contract first. How long is the notice? To whom do the advert accounts, the list of customers, the texts and the pictures belong? They must be yours, opened in your name, from the first day.",
    ],
    formula: { name: "Three prices to compare", text: "Same cost at: budget = fixed price ÷ part taken     Person or agency: hours = monthly cost of the person ÷ price of an hour     Cost if you stop = start + (months + notice) × monthly price", note: "Compare the same work. An offer that leaves out the texts or the reports looks cheaper than it is." },
    example: {
      context: "Agency A asks 10% of the adverts. Agency B asks €800 a month. The shop spends €5,000 a month on adverts. Agency B also asks €600 at the start, and two months of notice.",
      steps: ["Agency A today: 5,000 × 10% = €500", "Same price at: 800 ÷ 10% = €8,000 of adverts", "Agency B, stopped after 3 months: 600 + 5 × 800 = €4,600"],
      answer: "Agency A is cheaper as long as the shop spends less than €8,000 a month. A trial of three months with agency B is in fact a bill of five months.",
    },
    mistakes: [
      { title: "Asking for a solution", text: "“We want ten videos.” You get ten videos. Write the problem, and a good agency may tell you that two are enough, or none." },
      { title: "Choosing the best presentation", text: "The people who present are not always those who will do the work. Ask to meet them, and to see one job that went wrong." },
      { title: "Leaving everything to them", text: "Nobody outside knows your customers as you do. Keep one person inside who reads the figures and can say no." },
    ],
    checks: [
      q("brief", "recall", "What does a good brief start with?", ["The problem, with a figure", "The solution that you want to buy", "The history of the company"], "“Half of our customers order only once” lets the agency look for the best answer. A solution written in advance closes this door."),
      q("part", "recall", "An agency takes 15% of the advert budget. When does it earn more?", ["When you spend more on adverts", "When the adverts sell better", "When it works more hours"], "It is a part of what you spend, and not of what you sell. So check yourself that more budget still brings more profit."),
      q("owner", "recall", "In whose name must the advert account be opened?", ["In the name of the shop", "In the name of the agency", "In the name of the person who works on it"], "The account holds years of figures. If it belongs to the agency, you start again from zero on the day you leave."),
      q("budget", "interpret", "“Do not tell them our budget, or they will use all of it.” What do you answer?", ["Without it, the offers cannot be compared", "Right: they must guess, and the lowest wins", "Right: we will tell them once the contract is signed"], "Give the budget, and ask what they would do with half of it. The answer says a lot about how they think."),
      q("report", "interpret", "Each month, the agency sends 40 pages: times shown, clicks, positions. What do you ask for?", ["One page: the goal, the result, and what changes next month", "The same 40 pages, with a summary written by an assistant", "Nothing: a long report shows that they work a lot"], "You wrote a result in the brief. The report must speak of this one first, also when it is bad."),
      q("bad", "interpret", "After three months, the result is far from the goal. What do you do first?", ["Look together at what was tried, and at what we did not give them", "Look for another agency, and send it the same brief", "Pay for three more months, since results always take time"], "Sometimes the texts waited for five weeks on your desk, or the goal was not possible. If nothing explains it, use the notice."),
    ],
    exercises: [
      ex("fee", 1, "A part, or a fixed price?", "exec.agency-fee", { now: "math.percentage.apply", same: `${P}.apply`, choice: `${P}.interpret` }),
      ex("inside", 2, "An agency, or a person?", "exec.agency-inside", { agency: `${P}.recall`, inside: `${P}.apply`, limit: `${P}.apply`, choice: `${P}.interpret` }),
      ex("leave", 3, "What it costs to leave", "exec.agency-leave", { stop: `${P}.apply`, fixed: `${P}.recall`, likely: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Call two former customers of the agency, not only those of its list. Ask one question: “What would you write in the contract today, that you did not write then?”",
  },
];
