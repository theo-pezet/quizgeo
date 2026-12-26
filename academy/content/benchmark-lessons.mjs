// Chapter 9, continued — Compare the shop with the others, without being misled.
const P = "executive.benchmark";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${P}.${facet}`, question, options, answer: 0, explanation });

export const BENCHMARK_LESSONS = [
  {
    id: "exec.benchmark",
    chapter: "executive",
    title: "Compare yourself with the others: benchmarks and market share",
    minutes: 30,
    summary: "Read an average of the trade with care, and know if you win or lose ground.",
    prerequisites: ["exec.market", "math.averages"],
    explain: [
      "“Our conversion rate is 1.8%. Is it good?” Alone, a figure does not answer. A benchmark is a figure of the others that you put next to yours: the shops of your trade, a competitor, or your own shop a year ago.",
      "Market share is the simplest one: your sales, divided by the sales of everybody. It tells you if a good year comes from your work or from the whole market. When all the shops grow by 20% and you grow by 10%, you sell more and you lose ground.",
      "Before you use an average that you found, ask four questions. Who was counted: shops like ours, or very large ones? How is the figure defined: visits or visitors, with or without VAT? When? And who publishes it: does this company sell the remedy?",
      "Then look at the mix. If your visitors come from a phone and theirs from a computer, the two totals do not speak of the same thing. Compare phone with phone.",
      "Your own past is often the best benchmark: same products, same definitions, same tool. The others say what is possible. Your past says if you are moving.",
    ],
    formula: { name: "Three fair comparisons", text: "Market share = our sales ÷ sales of all the shops     Same visitors: their rates × our shares of visits     Value of a gap = part that we can close × euros for each order", note: "The same year, the same definition, and the same kind of customers on both sides." },
    example: {
      context: "Our sales go from €4 million to €4.4 million, and those of the market from €50 million to €60 million. In a study, shops convert 1.5% on a phone and 3.5% on a computer. 90% of our visits come from a phone.",
      steps: ["Our rise: 0.4 ÷ 4 = 10%. The market: 10 ÷ 50 = 20%", "Share last year: 4 ÷ 50 = 8%", "Share this year: 4.4 ÷ 60 = 7.33%", "The study with our visitors: 90% × 1.5% + 10% × 3.5% = 1.7%"],
      answer: "The shop grew and lost ground: 8% of the market, then 7.33%. And with a conversion rate of 1.8%, it does better than the study, which would make 1.7% with these visitors.",
    },
    mistakes: [
      { title: "Taking the first average found", text: "“The average rate is 3%.” In which country, for which products, in which year? If the page does not say it, the figure is of no use." },
      { title: "Wanting to be average everywhere", text: "A shop that sells beds has few orders and large ones. Its conversion rate is low, and nothing is broken." },
      { title: "Copying a competitor", text: "You see its page, and not its results. It may be about to remove what you are copying." },
    ],
    checks: [
      q("what", "recall", "What is a benchmark?", ["A figure of others, put next to ours", "The best result that a shop can reach", "The goal that the team must reach this year"], "It gives a point of comparison. The goal is a choice, and it can be above or below this figure."),
      q("share", "recall", "When does our market share rise?", ["When we grow faster than the market", "When our sales go up", "When the market goes up"], "It is a part of a whole. If the whole grows faster than our part, our share falls while our sales go up."),
      q("fall", "recall", "Our sales fall by 5%, and those of the market by 12%. What happens to our market share?", ["It rises", "It falls", "It does not move"], "We keep 95% of our sales, and the market keeps 88% of its own. Our part of the whole is larger than before."),
      q("seller", "interpret", "A company that sells reminders by e-mail writes: “the average shop loses 70% of its carts”. What do you do?", ["Look for how it was counted, and compare with our own past", "Buy the reminders, since we lose 72% of our carts", "Ignore it: a company that sells something always lies"], "The figure can be right and chosen with care. Find the definition first: some count a cart as soon as one product is added."),
      q("mix", "interpret", "On a phone and on a computer, we convert better than the study. In total, we convert worse. How is it possible?", ["More of our visits come from a phone, where everybody converts less", "One of the figures must be wrong, so we ask for the study again", "The study was made by larger shops, with more visits than ours"], "The total mixes two groups in different parts. Compare group by group: here, there is nothing to repair in the conversion."),
      q("choose", "interpret", "The shop is behind the others on six figures. Where do you start?", ["With the gap that costs the most, and that we can close", "With the gap that is the largest in points", "With all six, so that nothing is forgotten"], "Turn each gap into euros, then ask what can be done in a few months. Some gaps come from a choice, and must stay."),
    ],
    exercises: [
      ex("share", 1, "A good year, or a good market?", "exec.benchmark-share", { up: "math.percentage.apply", all: "math.percentage.apply", before: `${P}.apply`, after: `${P}.apply`, choice: `${P}.interpret` }),
      ex("mix", 2, "The same visitors", "exec.benchmark-mix", { ours: `${P}.recall`, sector: `${P}.recall`, same: `${P}.apply`, choice: `${P}.interpret` }),
      ex("gap", 3, "Which gap first?", "exec.benchmark-gap", { orders: "math.percentage.apply", a: `${P}.apply`, b: `${P}.apply`, choice: `${P}.interpret` }),
    ],
    professional: "Exchange three figures with two shops that do not sell the same things as you. Agree on the definitions first. One honest hour with them is often worth more than a study of 80 pages.",
  },
];
