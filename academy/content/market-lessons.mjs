// Chapter 9, continued — How large is a market, and what a share of it asks for.
const MARKET = "executive.market";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${MARKET}.${facet}`, question, options, answer: 0, explanation });

export const MARKET_LESSONS = [
  {
    id: "exec.market",
    chapter: "executive",
    title: "How large is this market?",
    minutes: 25,
    summary: "Estimate a market size step by step, find what “only 1% of it” really asks for, and choose the guess to check first.",
    prerequisites: ["math.percentages", "exec.risk"],
    explain: [
      "Before a new product or a new country, somebody asks: how large is the market? There is rarely a true answer. There is an estimate, made of small steps that people can check.",
      "The first way goes down. Start from all the homes of a country, keep those that buy, multiply by what they spend, then keep only the part that your shop could sell. People often call the whole market TAM, and the part you can serve SAM.",
      "The second way goes up. Start from what the shop can do: visits, orders, calls to customers. How much does that make in a year? It is less impressive, and much more useful.",
      "Do both. If the way up gives more than the way down, one of them is wrong. If the plan needs 1% of the market and 8 times the visits of today, the plan is about these visits.",
      "Write a lowest and a highest value next to each guess. One guess is always much less sure than the others. Check this one first, even if it is not the most interesting.",
    ],
    formula: { name: "A market, from the top", text: "Market = homes × share that buys × spent in a year     Part you can serve = market × share you could sell", note: "From the other end: visits needed = euros you want ÷ average order ÷ conversion rate." },
    example: {
      context: "10 million homes, 5% buy a garden table in a year, for €200. 30% of this money is spent online. A shop wants 1% of the online part. Its average order is €250, and 2% of its visits buy.",
      steps: ["All tables: 10,000,000 × 5% × €200 = €100 million", "Online: €100 million × 30% = €30 million", "1% of it: €300,000, or 300,000 ÷ 250 = 1,200 orders", "Visits: 1,200 ÷ 2% = 60,000 in a year"],
      answer: "The question is no longer “is the market large?” but “can we bring 60,000 visits a year?”",
    },
    mistakes: [
      { title: "“We only need 1%”", text: "Nobody receives 1% of a market. Each percent has customers who buy somewhere else today, and a reason to change." },
      { title: "Copying a large number", text: "“A market of €40 billion”, says a report. For which countries, which products, which year? Do your own steps, and write where each number comes from." },
      { title: "One number, with no doubt", text: "€3,482,150 looks serious, and it is a chain of guesses. Say “between 2 and 5 million, and probably near 3”." },
    ],
    checks: [
      q("serve", "recall", "A shop sells only online, in one country. Which market matters for its plan?", ["The part it could really sell to", "The whole market of the world", "The revenue of its largest rival"], "The large number gives an idea of the world. The plan needs the part that this shop can serve."),
      q("up", "recall", "What does an estimate “from the bottom” start from?", ["What the shop can do: visits, calls, orders", "The poorest customers", "The smallest number of a report"], "It starts from actions, and it shows at once what is missing."),
      q("both", "recall", "Why do you estimate a market in two ways?", ["If the two disagree a lot, a guess is wrong", "To choose the larger result", "Because investors like long documents"], "Two ways that meet do not prove the result. Two ways that are far apart show that something must be checked."),
      q("wide", "interpret", "“It is between €1 million and €9 million.” Is this estimate useless?", ["No: it says what we do not know yet", "Yes: a good estimate is one number", "Yes: the middle, €5 million, is the right answer"], "If the project is good even at €1 million, you can start. If not, you know that you must check first."),
      q("report", "interpret", "A report says that the market grows by 30% a year. What do you ask first?", ["What is counted, and who wrote it", "How to grow by 40%", "Whether the report has a paid version"], "Reports are often sold by people who win when the market looks large. The definition can include products that you do not sell."),
      q("first", "interpret", "You are sure of the price, and you have no idea how many people want the product. You have one week. What do you do?", ["Ask people to order, or to leave their address", "Calculate the price again with more decimals", "Look for a larger market"], "The guess that is the least sure moves the total the most. Real orders say more than answers to “would you buy it?”."),
    ],
    exercises: [
      ex("size", 1, "From a country to a shop", "exec.market-size", { market: `${MARKET}.apply`, reach: `${MARKET}.apply`, share: "math.percentage.apply" }),
      ex("one", 2, "“We only need 1%”", "exec.market-one", { orders: `${MARKET}.apply`, visits: `${MARKET}.apply`, times: `${MARKET}.apply` }),
      ex("range", 3, "Three guesses", "exec.market-range", { middle: `${MARKET}.apply`, low: `${MARKET}.apply`, choice: `${MARKET}.interpret` }),
    ],
    professional: "On the slide, show the steps and not only the total. Write the source of each number, and mark the guesses. People then help you: “Our data says 12%, not 8%.”",
  },
];
