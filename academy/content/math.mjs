// Chapter 1 — Mathematical Foundations. Lessons are data; the interface
// renders them (lessons-ui.mjs). Worked-example figures are checked by
// content.test.mjs.

const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });

export const MATH_LESSONS = [
  {
    id: "math.ratios",
    chapter: "math",
    title: "Fractions and ratios",
    minutes: 10,
    summary: "Compare a part with a whole, or one quantity with another.",
    prerequisites: [],
    explain: [
      "A ratio compares two quantities by dividing one by the other. When the first is part of the second, the ratio is a share: 60 returning-customer orders out of 240 orders is a share of 60 ÷ 240 = 0.25.",
      "When the two quantities are different things, the ratio is a rate “per” something: euros per click, orders per day, euros per customer. The word after “per” always goes below the line.",
      "Ratios make things comparable. A campaign that spent more is not necessarily less efficient: bring both to the same unit first.",
    ],
    formula: { name: "Ratio", text: "Ratio = quantity A ÷ quantity B", note: "Share = part ÷ whole (between 0 and 1). Rate = amount ÷ number of units." },
    example: {
      context: "Campaign A spent €6,000 for 150 customers; campaign B spent €4,000 for 80 customers. Which is cheaper per customer?",
      steps: ["A: €6,000 ÷ 150 = €40 per customer", "B: €4,000 ÷ 80 = €50 per customer", "A spent more in total but is cheaper per customer."],
      answer: "Campaign A, €40 per customer against €50.",
    },
    mistakes: [
      { title: "Upside-down ratio", text: "Customers ÷ euros gives customers per euro, not euros per customer. Ask which unit you want, then put that unit's quantity on top." },
      { title: "Comparing totals", text: "A bigger total does not mean worse efficiency. Compare per unit." },
    ],
    checks: [
      {
        id: "per",
        question: "You want the cost per order. Which division do you write?",
        options: ["Total cost ÷ number of orders", "Number of orders ÷ total cost", "Total cost × number of orders"],
        answer: 0,
        explanation: "The unit after “per” (orders) goes below the line.",
        skill: "math.fraction-ratio.recall",
      },
    ],
    exercises: [
      ex("share", 1, "Share of a total", "math.share", { share: "math.fraction-ratio.apply" }),
      ex("per-unit", 2, "Cost per unit", "math.per-unit", { perUnit: "math.fraction-ratio.apply" }),
      ex("compare", 3, "Compare two campaigns", "math.compare", { a: "math.fraction-ratio.apply", b: "math.fraction-ratio.apply", choice: "math.fraction-ratio.interpret" }),
    ],
    professional: "Almost every marketing KPI is a ratio: conversion rate, cost per click, cost per acquisition, return on ad spend. Reading a KPI starts with knowing what is on top and what is below.",
  },
  {
    id: "math.percentages",
    chapter: "math",
    title: "Percentages",
    minutes: 12,
    summary: "Take a percentage of an amount, express a share in percent, and go back from a discounted price.",
    prerequisites: ["math.ratios"],
    explain: [
      "A percentage is a share out of 100. 25% means 25 for every 100, which is the decimal 0.25.",
      "To take a percentage of an amount, multiply by the rate and divide by 100. To express a share as a percentage, divide part by whole and multiply by 100.",
      "Going back from a discounted price is a division: after a 20% discount, the price paid is 80% of the original, so original = price paid ÷ 0.8.",
    ],
    formula: { name: "Percentage", text: "Amount = base × rate ÷ 100     Rate (%) = part ÷ whole × 100", note: "Original before a discount = price paid ÷ (1 − discount)." },
    example: {
      context: "A dress costs €60 after a 25% discount. What was the original price?",
      steps: ["After the discount, the customer pays 75% of the original price.", "€60 = original × 0.75", "Original = €60 ÷ 0.75 = €80", "Check: 25% of €80 is €20, and €80 − €20 = €60."],
      answer: "€80",
    },
    mistakes: [
      { title: "Adding the discount back", text: "€60 + 25% = €75, not €80: the 25% was taken from the original, bigger price." },
      { title: "Forgetting × 100", text: "35 ÷ 1,250 = 0.028, which is 2.8%. Say which form you are using." },
    ],
    checks: [
      {
        id: "reverse",
        question: "A price including a 20% increase is €120. How do you find the price before the increase?",
        options: ["€120 ÷ 1.2", "€120 − 20%", "€120 × 0.8"],
        answer: 0,
        explanation: "€120 is 120% of the old price, so divide by 1.2 (€100). Removing 20% of €120 gives €96.",
        skill: "math.percentage.recall",
      },
    ],
    exercises: [
      ex("percent-of", 1, "Percentage of an amount", "math.percent-of", { value: "math.percentage.apply" }),
      ex("rate", 2, "Express a rate in percent", "math.rate", { rate: "math.percentage.apply" }),
      ex("reverse", 3, "Price before a discount", "math.reverse", { original: "math.percentage.apply" }),
    ],
    professional: "Commissions, payment fees, conversion rates, discounts and VAT are all percentages. Most pricing errors come from applying a percentage to the wrong base.",
  },
  {
    id: "math.change",
    chapter: "math",
    title: "Percentage change",
    minutes: 10,
    summary: "Measure growth and decline, and combine successive changes.",
    prerequisites: ["math.percentages"],
    explain: [
      "A percentage change compares the difference with the starting value. Revenue going from €40,000 to €46,000 is a €6,000 increase, and €6,000 ÷ €40,000 = 15%.",
      "A decrease is negative: from 1,250 to 1,100 orders is −12%.",
      "Successive changes multiply, they do not add: +10% then −10% gives 1.1 × 0.9 = 0.99, a 1% decrease overall.",
    ],
    formula: { name: "Percentage change", text: "Change (%) = (new − old) ÷ old × 100", note: "Successive changes: multiply the factors (1 + change)." },
    example: {
      context: "Traffic fell from 50,000 to 40,000 visits, then rose back by 20%. Is it back to 50,000?",
      steps: ["Fall: (40,000 − 50,000) ÷ 50,000 = −20%", "Rise: 40,000 × 1.2 = 48,000", "Overall: 0.8 × 1.2 = 0.96, so −4%"],
      answer: "No: 48,000 visits, 4% below the start. Recovering from −20% needs +25%.",
    },
    mistakes: [
      { title: "Dividing by the new value", text: "The starting value is the reference. From 40 to 50 is +25%; from 50 to 40 is −20%." },
      { title: "Adding successive changes", text: "Each change applies to a new base, so percentages cannot simply be added." },
    ],
    checks: [
      {
        id: "base",
        question: "Sales went from €200 to €250. Which value do you divide by to get the percentage change?",
        options: ["€200, the starting value", "€250, the new value", "€50, the difference"],
        answer: 0,
        explanation: "(250 − 200) ÷ 200 = +25%.",
        skill: "math.percent-change.recall",
      },
    ],
    exercises: [
      ex("change", 1, "Month-on-month change", "math.change", { change: "math.percent-change.apply" }),
      ex("successive", 2, "Two changes in a row", "math.successive", { net: "math.percent-change.apply" }),
    ],
    professional: "Growth rates drive budgets and targets. Always state the period and the starting point: “+15% versus last month” is not “+15% versus last year”.",
  },
  {
    id: "math.points",
    chapter: "math",
    title: "Percentage points",
    minutes: 8,
    summary: "Tell the change of a rate apart from its relative change.",
    prerequisites: ["math.change"],
    explain: [
      "When a rate changes, two numbers describe the move. The difference between the two rates is in percentage points (pp). The size of that difference compared with the starting rate is a percentage.",
      "A conversion rate going from 2% to 3% is up 1 percentage point, and up 50% in relative terms. Both are true; they answer different questions.",
    ],
    formula: { name: "Points and percent", text: "Points = new rate − old rate     Relative change (%) = (new − old) ÷ old × 100" },
    example: {
      context: "The gross margin rate fell from 40% to 36%.",
      steps: ["Points: 36 − 40 = −4 percentage points", "Relative: −4 ÷ 40 × 100 = −10%"],
      answer: "Down 4 points, which is a 10% relative decrease.",
    },
    mistakes: [
      { title: "“Up 1%” for 2% → 3%", text: "That move is +1 point or +50%. “Up 1%” would mean 2% → 2.02%." },
    ],
    checks: [
      {
        id: "pp",
        question: "Click-through rate went from 4% to 5%. Which statement is correct?",
        options: ["Up 1 percentage point, which is +25%", "Up 25 percentage points", "Up 1%"],
        answer: 0,
        explanation: "5 − 4 = 1 point; 1 ÷ 4 = 25% relative.",
        skill: "math.percentage-points.interpret",
      },
    ],
    exercises: [
      ex("points", 1, "Points and relative change", "math.points", { pp: "math.percentage-points.apply", rel: "math.percentage-points.apply" }),
      ex("headline", 2, "Check a report's wording", "math.headline", { choice: "math.percentage-points.interpret" }),
    ],
    professional: "In a review meeting, say “points” for rates. It avoids making a small move sound huge, or the reverse.",
  },
  {
    id: "math.averages",
    chapter: "math",
    title: "Simple and weighted averages",
    minutes: 12,
    summary: "Average values, and know when each value must weigh differently.",
    prerequisites: ["math.ratios"],
    explain: [
      "A simple average adds the values and divides by how many there are. It treats each value as equally important.",
      "When values stand for groups of different sizes, each must weigh as much as its group. The average order value over two customer groups is total revenue ÷ total orders, not the average of the two group averages.",
    ],
    formula: { name: "Averages", text: "Simple = sum of values ÷ number of values     Weighted = Σ(value × weight) ÷ Σ(weights)" },
    example: {
      context: "300 orders at €40 on average, and 100 orders at €80. What is the average order value?",
      steps: ["Revenue: 300 × €40 + 100 × €80 = €12,000 + €8,000 = €20,000", "Orders: 300 + 100 = 400", "Average: €20,000 ÷ 400 = €50"],
      answer: "€50, not €60: there are three times more €40 orders.",
    },
    mistakes: [{ title: "Averaging averages", text: "(€40 + €80) ÷ 2 = €60 ignores that the groups have different sizes." }],
    checks: [
      {
        id: "weighted",
        question: "Two shops have margins of 30% and 60%. Their combined margin rate is…",
        options: ["Closer to the margin of the shop with more revenue", "Always 45%", "Always the higher of the two"],
        answer: 0,
        explanation: "A combined rate is a weighted average: the bigger shop weighs more.",
        skill: "math.weighted-average.recall",
      },
    ],
    exercises: [
      ex("mean", 1, "Average per day", "math.mean", { mean: "math.average.apply" }),
      ex("weighted", 2, "Average order value of two groups", "math.weighted", { aov: "math.weighted-average.apply" }),
    ],
    professional: "Blended CAC, average order value and average margin are weighted averages. When the mix changes, the average moves even if no group changed.",
  },
  {
    id: "math.data",
    chapter: "math",
    title: "Reading data and charts",
    minutes: 10,
    summary: "Read values from a chart and a table, and compute a share of total.",
    prerequisites: ["math.percentages"],
    explain: [
      "Before reading any chart, read its title, its unit and its scale. A bar that looks twice as tall is only twice as big when the axis starts at zero.",
      "In a table, a value means little alone: compare it with the total or with another row.",
    ],
    formula: { name: "Share of total", text: "Share (%) = row value ÷ sum of all rows × 100" },
    example: {
      context: "Search ads brought €30,000 of revenue, social ads €10,000, email €10,000. What share came from search ads?",
      steps: ["Total: €30,000 + €10,000 + €10,000 = €50,000", "Search: €30,000 ÷ €50,000 × 100 = 60%"],
      answer: "60% of revenue was credited to search ads.",
    },
    mistakes: [
      { title: "Judging bars by eye", text: "Read the values; a cut axis exaggerates differences." },
      { title: "Credited is not caused", text: "A channel table shows revenue credited to each channel, not proof that the channel created it." },
    ],
    checks: [
      {
        id: "axis",
        question: "A bar chart's vertical axis starts at €40,000 instead of €0. What should you be careful about?",
        options: ["Differences between bars look bigger than they are", "The values written on bars are wrong", "Nothing: the axis start never matters"],
        answer: 0,
        explanation: "Cutting the axis stretches small differences. Read the values.",
        skill: "math.data-reading.interpret",
      },
    ],
    exercises: [
      ex("chart", 1, "Read a bar chart", "math.chart", { choice: "math.data-reading.apply", gap: "math.data-reading.apply" }),
      ex("table", 2, "Share of total from a table", "math.table", { choice: "math.data-reading.apply", share: "math.data-reading.apply" }),
    ],
    professional: "Dashboards are full of charts. The first skill of an analyst is to read them slowly and question what they do not show.",
  },
];
