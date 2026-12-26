// Chapter 3, continued — Sell to companies: from a contact to a contract.
const LEADS = "acquisition.leads";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${LEADS}.${facet}`, question, options, answer: 0, explanation });

export const LEAD_LESSONS = [
  {
    id: "acq.leads",
    chapter: "acquisition",
    title: "Sell to companies: from a contact to a contract",
    minutes: 25,
    summary: "Follow a contact to its contract, count what open quotes are really worth, and find how many contacts a goal needs.",
    prerequisites: ["acq.cac", "math.percentages"],
    explain: [
      "Selling to people is called B2C, and selling to companies B2B. A company does not order twenty desks in five minutes. Several people decide, they ask for a quote, and weeks go by.",
      "So the way is longer: a contact, also called a lead, then a visit or a call, a quote, and a contract. At each step some people stop. The share of quotes that become a contract is the win rate.",
      "Marketing often counts the contacts, and the sales team counts the contracts. This is where the arguments start. Agree on one definition: which contact is good enough to be called? Many teams say MQL for a contact that marketing finds ready, and SQL for one that the sales team accepts. This SQL is not the language of databases.",
      "The quotes that wait for an answer are the pipeline. Their total is not money to come: most will never be signed. Multiply each one by its chance, taken from your own past, and take out those that have been silent for months.",
      "Time matters as much as the numbers. If a contract takes three months, the adverts of March pay in June. A goal for this quarter depends on the contacts of the last one.",
    ],
    formula: { name: "From the contact to the contract", text: "Cost of one contract = cost of the source ÷ contracts signed     Worth of the open quotes = sum of (amount × chance)     Contacts needed = contracts needed ÷ win rate ÷ share of contacts that get a quote", note: "The chances come from your own past quotes, step by step. Without a past, say that they are guesses." },
    example: {
      context: "The goal is €60,000, and an average contract is €6,000. The team signs 25% of its quotes, and 20% of the contacts get a quote. It has two open quotes: €8,000 with a chance of 50%, and €10,000 with a chance of 20%.",
      steps: ["Contracts needed: 60,000 ÷ 6,000 = 10", "Quotes needed: 10 ÷ 0.25 = 40", "Contacts needed: 40 ÷ 0.20 = 200", "Worth of the open quotes: 8,000 × 0.50 + 10,000 × 0.20 = €6,000"],
      answer: "About 200 contacts for the whole goal. The two open quotes show €18,000 on paper, and are worth €6,000: about one average contract.",
    },
    mistakes: [
      { title: "Paying for cheap contacts", text: "A free guide brings hundreds of addresses, and most of these people never wanted a desk. Compare the price of a contract, and not of an address." },
      { title: "Adding up all the quotes", text: "A quote that nobody answers for five months is a no that nobody said. Call once more, then close it." },
      { title: "Making the chance larger to reach the goal", text: "If everybody says 80%, the forecast is a wish. Look at last year: of the quotes at this step, how many were signed?" },
    ],
    checks: [
      q("worth", "recall", "A quote of €10,000 has a chance of 30%. What is it worth in the forecast?", ["€3,000", "€10,000", "€7,000"], "Amount × chance. In reality it will bring €10,000 or nothing; over many quotes, the average is right."),
      q("win", "recall", "What is the win rate?", ["Contracts signed ÷ quotes sent", "Contacts ÷ visits of the page", "Quotes sent ÷ contacts"], "It is the last step of the way. A quote that is still open is neither won nor lost: leave it out until it is decided."),
      q("source", "recall", "Which column must the file of the sales team have, to judge an advert?", ["Where each contact came from", "The colour of the desks", "The number of calls each day"], "Without the source, nobody can go back from a contract to the advert that brought it."),
      q("quarrel", "interpret", "Marketing brought twice as many contacts, and the number of contracts did not move. What do you look at first?", ["What became of the new contacts, step by step", "Whether the sales team works enough", "How to bring twice as many again"], "Perhaps the new contacts are not companies, or nobody called them for ten days. The step where they stop says who can act."),
      q("late", "interpret", "Three weeks are left, and a contract usually takes ten. The goal is far. Where do you put your energy?", ["On the quotes already open", "On new adverts", "On a new page for the site"], "New contacts will sign in the next quarter. They are useful, and they do not save this one."),
      q("big", "interpret", "One quote makes 70% of the worth of the pipeline. What do you tell the director?", ["The forecast, and what is left if this one says no", "The worth only: the average is right", "Nothing before the answer"], "With one large quote, the average describes no real result. Two scenarios are clearer."),
    ],
    exercises: [
      ex("source", 1, "The fair or the adverts?", "acq.lead-source", { fair: `${LEADS}.apply`, ads: `${LEADS}.apply`, choice: `${LEADS}.interpret` }),
      ex("quotes", 2, "What are the open quotes worth?", "acq.open-quotes", { paper: `${LEADS}.apply`, expected: `${LEADS}.apply`, missing: `${LEADS}.apply` }),
      ex("goal", 3, "From the goal back to the contacts", "acq.lead-goal", { quotes: "math.percentage.apply", contacts: `${LEADS}.apply`, choice: `${LEADS}.interpret` }),
    ],
    professional: "Meet the sales team for twenty minutes every week, with one list: the new contacts, who called them, and what they said. The reasons of a no are worth more to marketing than the number of contacts.",
  },
];
