// Chapter 2 — Business Finance. Amounts exclude VAT unless stated.
// Scope: the cases are online shops that buy and resell products. Where a
// rule differs for manufacturers, the lesson says so.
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
      "COGS is the cost of the goods sold during the period: what it cost to buy or make them and get them ready to sell. For an online shop that buys and resells products, as in all our cases, that is mainly the supplier price, inbound freight and product packaging.",
      "It counts only what was sold. Stock still on the shelf is not a cost yet. For a reseller, costs that do not depend on products sold, like office rent or the marketing team's salaries, are not COGS.",
      "A manufacturer is different: production wages and factory overheads (machines, energy of the workshop) are part of the cost of the goods it makes. Accounting rules spell out what may be included; this lab stays with resellers.",
    ],
    formula: { name: "COGS", text: "COGS = units sold × cost per unit     or     COGS = opening stock + purchases − closing stock" },
    example: {
      context: "Opening stock €20,000, purchases €30,000, closing stock €15,000.",
      steps: ["Available to sell: €20,000 + €30,000 = €50,000", "Still in stock: €15,000", "COGS: €50,000 − €15,000 = €35,000"],
      answer: "€35,000",
    },
    mistakes: [
      { title: "Purchases = COGS", text: "Buying stock is not selling it. Profit only sees the cost of what was sold." },
      { title: "“Salaries are never COGS”", text: "True for a reseller's office staff, not for a manufacturer's production workers, whose wages are part of what the goods cost to make." },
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
    id: "fin.cost-behaviour",
    chapter: "business",
    title: "Fixed and variable costs",
    minutes: 10,
    summary: "Costs that move with every order, and costs that do not.",
    prerequisites: ["fin.gross-profit"],
    explain: [
      "A variable cost grows with each order: the product itself, shipping paid by the shop, the payment fee. A fixed cost stays the same for the month whatever the number of orders: rent, software subscriptions, salaries.",
      "Total cost = fixed costs + orders × variable cost per order. The average cost per order = total cost ÷ orders: it falls as orders grow, because the same fixed costs are shared by more orders.",
      "“Fixed” means fixed over the period and within a normal range of activity. Doubling the business may need a bigger warehouse: fixed costs move in steps.",
    ],
    formula: { name: "Cost behaviour", text: "Total cost = fixed + orders × variable per order     Average cost per order = total cost ÷ orders" },
    example: {
      context: "Fixed costs €6,000 per month; variable costs €20 per order. Compare 300 and 600 orders.",
      steps: ["300 orders: €6,000 + 300 × €20 = €12,000, so €40 per order", "600 orders: €6,000 + 600 × €20 = €18,000, so €30 per order"],
      answer: "Doubling orders lowers the average cost from €40 to €30; the variable cost stays €20 per order.",
    },
    mistakes: [
      { title: "Using the average cost as a variable cost", text: "The €40 average above includes fixed costs. One extra order costs €20, not €40." },
      { title: "Calling advertising fixed or variable by habit", text: "A monthly ad budget is set in advance (fixed for the month); a cost per order paid to an affiliate is variable. Look at how it behaves." },
    ],
    checks: [],
    exercises: [
      ex("cost-classify", 1, "Sort the costs", "fin.cost-classify", { variable: "finance.cost-behaviour.apply", fixed: "finance.cost-behaviour.apply" }),
      ex("total-cost", 2, "Total and average cost", "fin.total-cost", { total: "finance.cost-behaviour.apply", average: "finance.cost-behaviour.apply" }),
      ex("average-cost", 3, "Quiet month, busy month", "fin.average-cost", { quiet: "finance.cost-behaviour.apply", busy: "finance.cost-behaviour.apply" }),
    ],
    professional: "Before deciding anything about volume, prices or marketing, split the costs. Contribution and break-even both depend on it.",
  },
  {
    id: "fin.contribution",
    chapter: "business",
    title: "Contribution margin",
    minutes: 14,
    summary: "What each order really brings after every cost that comes with it.",
    prerequisites: ["fin.cost-behaviour"],
    explain: [
      "Variable costs grow with each order. In our cases there are three: the product cost (COGS per order, which already includes product packaging), shipping paid by the shop, and the payment fee. Contribution = price − all variable costs.",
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
      "This only works when each order brings a positive contribution. If an order loses money after its variable costs, no volume can break even: selling more deepens the loss.",
      "The formula also assumes that price and costs per order stay the same whatever the volume, and that fixed costs stay fixed. Real shops get volume discounts or need more staff at some point; the result is a planning estimate, not a guarantee.",
      "An advertising budget planned for the month behaves like an extra fixed cost: it moves break-even up.",
    ],
    formula: { name: "Break-even", text: "Orders = fixed costs ÷ contribution per order (round up)     Revenue = fixed costs ÷ contribution rate", note: "Only meaningful if contribution per order is positive." },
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
  {
    id: "fin.month",
    chapter: "business",
    title: "Case: one month of a shop",
    minutes: 20,
    summary: "Revenue, gross profit, contribution, result and break-even in one case, then a pricing decision.",
    prerequisites: ["fin.break-even"],
    explain: [
      "This case puts the chapter together. Start from one order: price, then product cost (gross profit), then shipping and payment fee (contribution). Multiply by the orders, then remove fixed costs.",
      "Then use the same numbers for a decision: what does a price cut do to break-even? A cut comes entirely out of contribution, which is often a small share of the price.",
    ],
    formula: { name: "From sales to result", text: "Revenue − COGS = gross profit     Gross profit − other variable costs = contribution     Contribution − fixed costs = result" },
    example: {
      context: "1,000 orders at €50. Product cost €20, shipping €6, fee €1 per order. Fixed costs €15,000.",
      steps: ["Revenue: 1,000 × €50 = €50,000", "Gross profit: 1,000 × (€50 − €20) = €30,000", "Contribution: 1,000 × (€50 − €20 − €6 − €1) = €23,000", "Result: €23,000 − €15,000 = €8,000", "Break-even: €15,000 ÷ €23 = 652.2 → 653 orders"],
      answer: "€8,000 after fixed costs; 653 orders needed to break even.",
    },
    mistakes: [
      { title: "Break-even on gross profit", text: "Dividing fixed costs by gross profit per order (€30) gives 500 orders and forgets shipping and fees." },
      { title: "Judging a price cut on revenue", text: "A 10% cut on €50 removes €5 from a €23 contribution: more than a fifth of what each order brings." },
    ],
    checks: [],
    exercises: [
      ex("month", 1, "Build the month", "fin.month", { revenue: "finance.revenue.apply", gp: "finance.gross-profit.apply", contribution: "finance.contribution-margin.apply", result: "finance.unit-economics.apply", breakEven: "finance.break-even.apply" }),
      ex("price-cut", 2, "A price cut decision", "fin.price-cut", { before: "finance.break-even.apply", after: "finance.unit-economics.interpret" }),
    ],
    professional: "This is the reasoning behind most commercial decisions: promotions, free shipping, supplier negotiations. Always bring it back to contribution per order.",
  },
  {
    id: "fin.sheet",
    chapter: "business",
    title: "Working in a spreadsheet",
    minutes: 15,
    summary: "Write formulas with cell references: margins, totals and a break-even model.",
    prerequisites: ["fin.month"],
    explain: [
      "A spreadsheet formula starts with = and uses cell references such as B2 (column B, row 2). When a figure changes, every formula that uses its cell follows.",
      "This sheet understands + − × ÷ (type * and /), parentheses, SUM(B2:B5), AVERAGE(B2:B5) and ROUND(value, decimals). It is a teaching tool, not a full spreadsheet.",
      "Your answers are checked twice: on the figures shown, and on hidden variants of those figures. A number typed instead of a formula, or a figure typed inside a formula, works once and fails when the data change.",
      "The live result next to the grid is a calculation tool: using it is never counted as help.",
    ],
    formula: { name: "Formulas", text: "=(B2-C2)/B2*100     =SUM(B2:B5)     =B6/C6", note: "Multiplication and division come before addition and subtraction: use parentheses." },
    example: {
      context: "B2 holds a price of €40 and C2 a cost of €16. Write the margin rate in D2.",
      steps: ["Margin = price − cost: B2-C2", "Rate = margin ÷ price × 100: (B2-C2)/B2*100", "D2: =(B2-C2)/B2*100 gives 60"],
      answer: "=(B2-C2)/B2*100, which shows 60 and updates if B2 or C2 changes.",
    },
    mistakes: [
      { title: "Missing parentheses", text: "=B2-C2/B2*100 computes B2 − (C2 ÷ B2 × 100): division comes first." },
      { title: "Typing the result", text: "Typing 60 in D2 looks right today and silently breaks tomorrow." },
    ],
    checks: [
      { id: "start", skill: "analytics.spreadsheet.recall", question: "What does a formula start with?", options: ["=", "+", "#"], answer: 0, explanation: "Without =, the cell holds text or a number." },
      { id: "order", skill: "analytics.spreadsheet.recall", question: "What does =10-4/2 give?", options: ["8", "3", "6"], answer: 0, explanation: "Division first: 4 ÷ 2 = 2, then 10 − 2 = 8." },
      { id: "why", skill: "analytics.spreadsheet.interpret", question: "Why use =B6/C6 rather than typing the result?", options: ["It updates when the figures change", "It is more precise", "Typed numbers are not allowed"], answer: 0, explanation: "References keep the model alive." },
    ],
    exercises: [
      ex("margins", 1, "Margin rates by product", "sheet.margins", { D2: "analytics.spreadsheet.apply", D3: "analytics.spreadsheet.apply", D4: "analytics.spreadsheet.apply" }),
      ex("totals", 2, "Totals and MER", "sheet.totals", { B6: "analytics.spreadsheet.apply", C6: "analytics.spreadsheet.apply", E6: "analytics.spreadsheet.apply" }),
      ex("break-even", 3, "A break-even model", "sheet.break-even", { B7: "analytics.spreadsheet.apply", B8: "analytics.spreadsheet.apply" }),
    ],
    professional: "Most finance and marketing analysis lives in spreadsheets. A model built with references can be checked, reused and trusted; one built with typed numbers cannot.",
  },
];
