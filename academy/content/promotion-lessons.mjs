// Chapter 2, continued — What a promotion costs, in orders and in euros.
// The rule on the “before” price: Directive 98/6/EC, article 6a (see PROGRAM.md).

const PROMO = "finance.promotion";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${PROMO}.${facet}`, question, options, answer: 0, explanation });

export const PROMOTION_LESSONS = [
  {
    id: "fin.promotions",
    chapter: "business",
    title: "What a promotion costs",
    minutes: 25,
    summary: "Count the extra orders that a discount needs, read the quiet week after it, and check an offer of free delivery.",
    prerequisites: ["fin.contribution"],
    explain: [
      "A discount lowers the price, and not the costs. So it is taken entirely from what each order brings. On a lamp of €50 that costs €30, 20% off is €10: half of the €20 that the shop earned.",
      "Then count the orders needed: what a normal week brings, divided by what one order brings with the discount. In this example, the shop needs twice as many orders to earn the same.",
      "Three groups buy during a promotion: new customers, people who were going to buy anyway, and people who buy earlier than planned. Only the first group is a real gain. The third one leaves a quiet week behind it.",
      "So compare the promotion and the weeks after it with the same number of normal weeks. Count in euros: orders go up in almost every promotion, and money does not.",
      "Free delivery “from €60” is a promotion too. It pays when many customers add a product to reach the amount. It costs money when most of them were already above it.",
    ],
    formula: { name: "Orders needed", text: "Orders needed = usual orders × what an order brings now ÷ what it brings with the discount", note: "What an order brings = price − its costs. Round up: half an order does not exist." },
    example: {
      context: "A lamp is sold for €50, and one order costs €30 in all. The shop has 300 orders a week. The team wants 10% off.",
      steps: ["Now, one order brings €50 − €30 = €20", "With 10% off, the price is €45, and one order brings €45 − €30 = €15", "A normal week brings 300 × €20 = €6,000", "€6,000 ÷ €15 = 400 orders"],
      answer: "400 orders, 100 more than usual: 33% more orders to pay for 10% off.",
    },
    mistakes: [
      { title: "10% off, so 10% more orders", text: "The discount is 10% of the price, but 25% of what the order brings. The shop needs 33% more orders." },
      { title: "Stopping at the good week", text: "“Our best week ever” often ends on the Sunday. Look at the two weeks that follow." },
      { title: "Counting everybody", text: "People who were going to buy at full price also take the discount. A part of the orders of the promotion costs money and adds nothing." },
    ],
    checks: [
      q("whole", "recall", "A promotion takes 20% off the price. What happens to the costs of one order?", ["They stay the same", "They fall by 20% too", "They fall, but by less than 20%"], "The supplier and the post office ask for the same amount. So the whole discount comes out of what the order brings."),
      q("half", "recall", "An order brings €20. The discount is €10. How many orders replace one normal order?", ["Two", "One and a half", "Ten"], "With the discount, an order brings €10. Two of them bring €20, as one did before."),
      q("groups", "recall", "Which of these buyers is a real gain for the promotion?", ["Someone who would not have bought without it", "Someone who buys now and not next week", "Someone who was going to buy today"], "The two others would have paid the full price, today or next week."),
      q("best-week", "interpret", "“Best week of the year: +60% orders!” What do you ask first?", ["What did each order bring, and the week after?", "Can we do it again next week?", "Which channel brought the most orders?"], "The number of orders says nothing about money. And a part of these orders may be missing from the next week."),
      q("basket", "interpret", "With free delivery from €60, the average basket goes from €48 to €55. Is the offer a success?", ["Not yet known: count what the deliveries cost", "Yes, the basket went up by €7", "No, the average is still under €60"], "The basket almost always goes up. The shop also pays the delivery of all those who were already above €60."),
      q("always", "interpret", "A shop has a discount every week. What do its customers learn?", ["To wait for the next one", "To buy faster", "To trust the full price"], "When a lower price always comes back, the full price is only for people in a hurry. The discount becomes the usual price."),
    ],
    exercises: [
      ex("volume", 1, "How many orders does it need?", "fin.promo-volume", { before: "finance.contribution-margin.apply", after: `${PROMO}.apply`, need: `${PROMO}.apply` }),
      ex("result", 2, "The week after", "fin.promo-result", { change: `${PROMO}.apply`, both: `${PROMO}.apply`, choice: `${PROMO}.interpret` }),
      ex("delivery", 3, "Free delivery from an amount", "fin.promo-delivery", { each: `${PROMO}.apply`, given: `${PROMO}.apply`, result: `${PROMO}.apply` }),
    ],
    professional: "Before a promotion, write three lines: the orders needed, how you will count the weeks after, and what you will do if it does not work. In the European Union, the “before” price you show is normally the lowest one of the last 30 days: ask your legal contact about the exceptions.",
  },
];
