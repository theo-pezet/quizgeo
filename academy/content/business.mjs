// Chapter 2 — Business Finance. Amounts exclude VAT unless stated.
// Definitions follow standard management-accounting usage; the VAT rate
// used (20%) is the standard rate in mainland France (CGI art. 278; see PROGRAM.md).

const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });

export const BUSINESS_LESSONS = [
  {
    id: "fin.revenue",
    chapter: "business",
    title: "Revenue",
    minutes: 10,
    summary: "What customers paid, net of returns and discounts, and excluding VAT.",
    prerequisites: ["math.percentages"],
    explain: [
      "Revenue is the money earned from selling goods or services: units sold × price.",
      "Net revenue removes refunded returns and discounts. VAT is not revenue: the shop collects it for the state. In this lab, revenue always means net revenue excluding VAT.",
    ],
    formula: { name: "Revenue", text: "Revenue = units sold × price     Net revenue = gross sales − returns − discounts", note: "Excluding VAT = including VAT ÷ (1 + VAT rate)." },
    example: {
      context: "Gross sales €50,000, refunded returns €3,000, discounts €2,000. Customers paid VAT on top.",
      steps: ["Net revenue: €50,000 − €3,000 − €2,000 = €45,000", "VAT is excluded from all these figures."],
      answer: "€45,000",
    },
    mistakes: [
      { title: "Counting VAT as revenue", text: "€12,000 paid including 20% VAT is €10,000 of revenue (÷ 1.2), not €9,600 (× 0.8)." },
      { title: "Ignoring returns", text: "Fashion shops can see a large share of orders returned: gross sales then overstate the business." },
    ],
    checks: [
      {
        id: "vat",
        question: "Why is VAT left out of revenue?",
        options: ["The shop collects it for the state; it is not earned", "Because it is always small", "Because customers do not pay it"],
        answer: 0,
        explanation: "VAT passes through the business to the tax authority.",
        skill: "finance.revenue.recall",
      },
    ],
    exercises: [
      ex("units-price", 1, "Units × price", "fin.units-price", { revenue: "finance.revenue.apply" }),
      ex("net-revenue", 2, "From gross sales to net revenue", "fin.net-revenue", { net: "finance.revenue.apply" }),
      ex("vat", 3, "Remove VAT", "fin.vat", { net: "finance.revenue.apply" }),
    ],
    professional: "When someone quotes “sales”, ask: gross or net, including VAT or not? The answer can change the figure by a third.",
  },
  {
    id: "fin.cogs",
    chapter: "business",
    title: "Cost of goods sold (COGS)",
    minutes: 12,
    summary: "The cost of the products that were actually sold.",
    prerequisites: ["fin.revenue"],
    explain: [
      "COGS is the cost of the goods sold during the period: what it cost to buy or make them and get them ready to sell (supplier price, inbound freight, product packaging).",
      "It counts only what was sold. Stock still on the shelf is not a cost yet. Costs that do not depend on products sold, like rent or salaries, are not COGS.",
    ],
    formula: { name: "COGS", text: "COGS = units sold × cost per unit     or     COGS = opening stock + purchases − closing stock" },
    example: {
      context: "Opening stock €20,000, purchases €30,000, closing stock €15,000.",
      steps: ["Available to sell: €20,000 + €30,000 = €50,000", "Still in stock: €15,000", "COGS: €50,000 − €15,000 = €35,000"],
      answer: "€35,000",
    },
    mistakes: [
      { title: "Purchases = COGS", text: "Buying stock is not selling it. Profit only sees the cost of what was sold." },
      { title: "Supplier price only", text: "Freight and packaging needed to sell the product belong in its cost." },
    ],
    checks: [
      {
        id: "rent",
        question: "Which of these belongs in COGS for an online shop?",
        options: ["Inbound freight for the products sold", "Warehouse rent", "Marketing manager's salary"],
        answer: 0,
        explanation: "Freight to bring the goods in is part of their cost. Rent and salaries are operating costs.",
        skill: "finance.cogs.recall",
      },
    ],
    exercises: [
      ex("unit-cogs", 1, "Units × cost", "fin.unit-cogs", { cogs: "finance.cogs.apply" }),
      ex("landed", 2, "Full cost per unit", "fin.landed", { unit: "finance.cogs.apply", cogs: "finance.cogs.apply" }),
      ex("inventory", 3, "COGS from stock values", "fin.inventory", { cogs: "finance.cogs.apply" }),
    ],
    professional: "Underestimated COGS makes every margin look better than it is, and every marketing budget look more affordable.",
  },
  {
    id: "fin.gross-profit",
    chapter: "business",
    title: "Gross profit",
    minutes: 8,
    summary: "What is left from sales once the products are paid for.",
    prerequisites: ["fin.cogs"],
    explain: [
      "Gross profit = net revenue − COGS. It must still pay for marketing, salaries, rent and everything else: it is not the profit of the business.",
      "Gross profit can be negative when products are sold below cost, for example in a clearance sale.",
    ],
    formula: { name: "Gross profit", text: "Gross profit = net revenue − COGS = units × (price − unit cost)" },
    example: {
      context: "400 lamps sold at €45, each costing €18.",
      steps: ["Revenue: 400 × €45 = €18,000", "COGS: 400 × €18 = €7,200", "Gross profit: €18,000 − €7,200 = €10,800", "Check: 400 × (€45 − €18) = €10,800"],
      answer: "€10,800",
    },
    mistakes: [{ title: "Calling it profit", text: "Gross profit comes before marketing and operating costs. A shop can have a large gross profit and still lose money." }],
    checks: [
      {
        id: "before",
        question: "Gross profit is computed before which of these costs?",
        options: ["Advertising and salaries", "The cost of the products sold", "Returns and discounts"],
        answer: 0,
        explanation: "Gross profit removes only COGS from net revenue (which already excludes returns and discounts).",
        skill: "finance.gross-profit.recall",
      },
    ],
    exercises: [
      ex("gp", 1, "Revenue − COGS", "fin.gp", { gp: "finance.gross-profit.apply" }),
      ex("gp-units", 2, "From units to gross profit", "fin.gp-units", { revenue: "finance.revenue.apply", cogs: "finance.cogs.apply", gp: "finance.gross-profit.apply" }),
      ex("gp-loss", 3, "A sale below cost", "fin.gp-loss", { gp: "finance.gross-profit.apply" }),
    ],
    professional: "Gross profit is the budget from which every other cost is paid. Marketing decisions should be judged against it, not against revenue.",
  },
  {
    id: "fin.gross-margin",
    chapter: "business",
    title: "Gross margin rate",
    minutes: 12,
    summary: "Gross profit as a share of revenue, and pricing from a target margin.",
    prerequisites: ["fin.gross-profit", "math.percentages"],
    explain: [
      "The gross margin rate is gross profit divided by revenue: the share of each euro of sales left after product costs. A 60% rate means 60 cents per euro.",
      "To reach a target margin, the cost must be the remaining share of the price: with a 60% margin, cost = 40% of price, so price = cost ÷ 0.4.",
    ],
    formula: { name: "Gross margin rate", text: "Gross margin rate (%) = (revenue − COGS) ÷ revenue × 100", note: "Price for a target margin = cost ÷ (1 − margin)." },
    example: {
      context: "A product costs €12. The shop wants a 60% gross margin rate.",
      steps: ["Cost = 40% of the price", "Price = €12 ÷ 0.4 = €30", "Check: (€30 − €12) ÷ €30 = 60%"],
      answer: "€30. Adding 60% to the cost (€19.20) would only give a 37.5% margin.",
    },
    mistakes: [
      { title: "Dividing by cost", text: "(price − cost) ÷ cost is the markup, not the margin rate." },
      { title: "Cost × (1 + margin)", text: "Adding the target percentage to the cost always lands below the target margin." },
    ],
    checks: [
      {
        id: "meaning",
        question: "A 45% gross margin rate means…",
        options: ["45 cents of each euro of sales remain after product costs", "Products cost 45% more than their price", "The business makes 45% profit"],
        answer: 0,
        explanation: "It is measured on revenue and before every other cost.",
        skill: "finance.gross-margin-rate.recall",
      },
    ],
    exercises: [
      ex("gmr", 1, "Margin rate of a month", "fin.gmr", { gmr: "finance.gross-margin-rate.apply" }),
      ex("gmr-unit", 2, "Margin rate of a product", "fin.gmr-unit", { gmr: "finance.gross-margin-rate.apply" }),
      ex("price-margin", 3, "Price for a target margin", "fin.price-margin", { price: "finance.gross-margin-rate.apply" }),
    ],
    professional: "The margin rate tells you how much of a sale can fund acquisition. A 30% margin business cannot afford the CAC of a 70% margin one.",
  },
  {
    id: "fin.markup",
    chapter: "business",
    title: "Markup",
    minutes: 10,
    summary: "The amount added to the cost, as a percentage of the cost.",
    prerequisites: ["fin.gross-margin"],
    explain: [
      "Markup measures the amount added to the cost relative to the cost. Margin measures the same euros relative to the price. Same euros, different base.",
      "For the same product the markup is always higher than the margin rate (when the margin is positive). A 100% markup is a 50% margin.",
    ],
    formula: { name: "Markup", text: "Markup (%) = (price − cost) ÷ cost × 100", note: "Markup = margin ÷ (100 − margin) × 100     Price = cost × (1 + markup)" },
    example: {
      context: "A mug costs €10 and sells for €25.",
      steps: ["Added: €25 − €10 = €15", "Markup: €15 ÷ €10 = 150%", "Margin rate: €15 ÷ €25 = 60%"],
      answer: "150% markup, 60% margin.",
    },
    mistakes: [{ title: "Using the words as synonyms", text: "“We work at 50%” means a very different price depending on whether it is markup or margin." }],
    checks: [
      {
        id: "compare",
        question: "A product has a 40% gross margin rate. Its markup is…",
        options: ["Higher than 40%", "Exactly 40%", "Lower than 40%"],
        answer: 0,
        explanation: "40 ÷ 60 × 100 ≈ 66.67%: markup divides by the smaller amount, the cost.",
        skill: "finance.margin-vs-markup.interpret",
      },
    ],
    exercises: [
      ex("markup", 1, "Markup from price and cost", "fin.markup", { markup: "finance.markup.apply" }),
      ex("margin-markup", 2, "Convert a margin into a markup", "fin.margin-markup", { markup: "finance.markup.apply" }),
      ex("price-markup", 3, "Price from a markup", "fin.price-markup", { price: "finance.markup.apply", gmr: "finance.gross-margin-rate.apply" }),
    ],
    professional: "Retail buyers often negotiate in markup, finance teams report in margin. Translating between the two avoids mispriced deals.",
  },
  {
    id: "fin.contribution",
    chapter: "business",
    title: "Contribution margin",
    minutes: 14,
    summary: "What each order really brings after every cost that comes with it.",
    prerequisites: ["fin.gross-margin"],
    explain: [
      "Variable costs grow with each order: product cost, but also shipping paid by the shop, payment fees, packaging. Contribution = price − all variable costs.",
      "Contribution is what each order brings to pay fixed costs (rent, salaries, software) and marketing. The contribution margin rate divides it by the price.",
      "This lab keeps fixed costs out of contribution. A full income statement, with fixed costs and net profit, comes in a later lesson.",
    ],
    formula: { name: "Contribution", text: "Contribution per order = price − product cost − shipping − payment fee", note: "Contribution rate (%) = contribution ÷ price × 100     Result = total contribution − fixed costs" },
    example: {
      context: "Order of €60. Product cost €24, shipping €6, payment fee 2% of the price.",
      steps: ["Fee: €60 × 2% = €1.20", "Contribution: €60 − €24 − €6 − €1.20 = €28.80", "Rate: €28.80 ÷ €60 = 48% (gross margin rate was 60%)"],
      answer: "€28.80 per order, a 48% contribution rate.",
    },
    mistakes: [
      { title: "Stopping at gross profit", text: "Shipping and fees can take 10 or more points of margin. Ignoring them overstates what an order can pay for." },
      { title: "Putting rent in contribution", text: "Fixed costs do not change with one more order: they are covered by contribution, not part of it." },
    ],
    checks: [
      {
        id: "variable",
        question: "Which cost reduces the contribution of each order?",
        options: ["Shipping paid by the shop for that order", "The monthly website subscription", "Office rent"],
        answer: 0,
        explanation: "Shipping comes with each order; the others are fixed for the month.",
        skill: "finance.contribution-margin.recall",
      },
    ],
    exercises: [
      ex("contribution", 1, "Contribution per order", "fin.contribution", { gp: "finance.gross-profit.apply", contribution: "finance.contribution-margin.apply" }),
      ex("contribution-rate", 2, "Margin and contribution rates", "fin.contribution-rate", { gmr: "finance.gross-margin-rate.apply", rate: "finance.contribution-margin.apply" }),
      ex("operating", 3, "After fixed costs", "fin.operating", { total: "finance.contribution-margin.apply", result: "finance.contribution-margin.apply" }),
    ],
    professional: "The maximum you can pay to acquire a first order, before counting repeat purchases, is its contribution. That link is the bridge to Acquisition Economics.",
  },
  {
    id: "fin.break-even",
    chapter: "business",
    title: "Break-even point",
    minutes: 12,
    summary: "How many orders, or how much revenue, cover the fixed costs.",
    prerequisites: ["fin.contribution"],
    explain: [
      "At break-even, total contribution exactly pays the fixed costs: no profit, no loss.",
      "In orders: fixed costs ÷ contribution per order, rounded up (half an order does not exist). In revenue: fixed costs ÷ contribution rate.",
      "An advertising budget planned for the month behaves like an extra fixed cost: it moves break-even up.",
    ],
    formula: { name: "Break-even", text: "Orders = fixed costs ÷ contribution per order (round up)     Revenue = fixed costs ÷ contribution rate" },
    example: {
      context: "Fixed costs €9,000 per month; contribution €24 per order.",
      steps: ["€9,000 ÷ €24 = 375 orders", "With a €3,000 ad budget: €12,000 ÷ €24 = 500 orders"],
      answer: "375 orders, or 500 with the ads: the ads must bring at least 125 extra orders to pay for themselves.",
    },
    mistakes: [
      { title: "Rounding down", text: "374.4 orders means 375: with 374 the shop is still a few euros short." },
      { title: "Using price instead of contribution", text: "Dividing by the price ignores that most of each sale pays for the product." },
    ],
    checks: [
      {
        id: "move",
        question: "Free shipping lowers contribution per order. What happens to break-even?",
        options: ["More orders are needed", "Fewer orders are needed", "Nothing changes"],
        answer: 0,
        explanation: "Each order covers less of the fixed costs, so more are needed.",
        skill: "finance.break-even.interpret",
      },
    ],
    exercises: [
      ex("break-even", 1, "Orders to break even", "fin.break-even", { units: "finance.break-even.apply" }),
      ex("break-even-revenue", 2, "Revenue to break even", "fin.break-even-revenue", { revenue: "finance.break-even.apply" }),
      ex("break-even-ads", 3, "Break-even with an ad budget", "fin.break-even-ads", { units: "finance.break-even.apply", choice: "finance.break-even.interpret" }),
    ],
    professional: "Break-even turns a budget discussion into a concrete target: “we need 500 orders this month”. It is also the first test of any new campaign.",
  },
];
