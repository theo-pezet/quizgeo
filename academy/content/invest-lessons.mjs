// Chapter 5, continued — Buy a machine or a new site: when it is paid, and what
// money that comes later is worth today.
const INVEST = "budget.invest";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${INVEST}.${facet}`, question, options, answer: 0, explanation });

export const INVEST_LESSONS = [
  {
    id: "bud.invest",
    chapter: "budgeting",
    title: "Is it worth buying? Payback, and money that comes later",
    minutes: 30,
    summary: "Find when a purchase has paid for itself, what the money of the next years is worth today, and whether to borrow or to wait.",
    prerequisites: ["bud.cash", "math.change"],
    explain: [
      "A machine, a new site or a video costs money once, and brings money for years. The question is not “is it expensive?” but “what comes back, and when?”.",
      "The payback is the simplest answer: the price divided by what is left each month. It says how long the shop is at risk. It does not say what comes after.",
      "Money that comes later is worth less than money of today. The shop must borrow it, or could use it for something else. If a loan costs 10% a year, €110 in a year are worth €100 today. So divide by 1.10 for each year of waiting.",
      "Add what each year is worth today, then take away the price. The result is called the net present value. Above zero, the project pays its price and the cost of the money. Below zero, it does not, even when the simple total looks good.",
      "The formula is exact, and the figures are guesses. Try it again with half of the customers. If the project still holds, you can sleep.",
    ],
    formula: { name: "Money that comes later", text: "Payback = price ÷ money left each month     Worth today = amount ÷ (1 + rate)ⁿ, after n years", note: "Net present value = all the amounts, worth today − price." },
    example: {
      context: "An oven costs €2,000. It leaves €1,100 at the end of the first year, and €1,210 at the end of the second. The shop borrows at 10% a year.",
      steps: ["Without the cost of the money: 1,100 + 1,210 − 2,000 = €310", "Year 1, worth today: 1,100 ÷ 1.10 = €1,000", "Year 2, worth today: 1,210 ÷ 1.10² = €1,000", "1,000 + 1,000 − 2,000 = €0"],
      answer: "The oven pays its price and its loan, and nothing more. The €310 go to the bank.",
    },
    mistakes: [
      { title: "Counting the sales, and not what is left", text: "A machine that sells €1,000 of lamps a month does not bring €1,000. Take away the wood, the time and the care of the machine." },
      { title: "Forgetting how long it will live", text: "A payback of 30 months is good for an oven that works for ten years. It is bad for a site that you will change in two." },
      { title: "Money already spent", text: "“We have paid €5,000 for this project, so we must finish it.” That money is gone in both cases. Compare only what you can still pay and still receive." },
    ],
    checks: [
      q("payback", "recall", "What does the payback tell you?", ["How long before the purchase has paid its price", "How much the purchase brings in all", "The rate that the bank will ask"], "It is a time. Two projects with the same payback can bring very different totals after it."),
      q("later", "recall", "Why are €1,000 in two years worth less than €1,000 today?", ["Today's money can pay a loan or another project", "Because the coins will be old", "Because the tax office keeps one half"], "Even without any rise in prices, waiting has a cost: the loan, or the project that you cannot start."),
      q("divide", "recall", "The rate is 5% a year. How do you find what an amount of year 2 is worth today?", ["Divide it by 1.05, twice", "Take away 5%, once", "Multiply it by 1.05, twice"], "One division for each year. A multiplication goes the other way: from today to later."),
      q("spent", "interpret", "€8,000 are already spent on an app. It needs €4,000 more, and would then bring €3,000. What do you do?", ["Stop: €4,000 to receive €3,000", "Finish: €8,000 would be lost", "Finish: it brings €3,000 in all"], "The €8,000 are spent in both cases. From today, the choice costs €4,000 and brings €3,000."),
      q("two", "interpret", "Machine A is paid in 8 months and works for one year. Machine B, at the same price, is paid in 14 months and works for six years. What do you say?", ["B may bring much more: look past the payback", "A is better: its payback is shorter", "They are equal, as the price is the same"], "A brings money for only 4 months after its payback. B brings it for almost five years, with more risk."),
      q("doubt", "interpret", "A project leaves €400 in money of today, if 100 customers a month want it. Nobody has asked them. What next?", ["Test the 100 customers before you buy", "Buy: the result is above zero", "Calculate it again with more decimals"], "A result just above zero rests on its weakest guess. Check this guess while it is still cheap."),
    ],
    exercises: [
      ex("payback", 1, "A machine that writes names", "bud.invest-payback", { month: `${INVEST}.apply`, months: `${INVEST}.apply`, total: `${INVEST}.apply` }),
      ex("today", 2, "What three years are worth today", "bud.invest-today", { third: `${INVEST}.apply`, today: `${INVEST}.apply`, result: `${INVEST}.apply` }),
      ex("later", 3, "Pay now, or in a year?", "bud.invest-later", { now: "math.percentage.apply", owed: `${INVEST}.apply`, worth: "math.percent-change.apply", choice: `${INVEST}.interpret` }),
    ],
    professional: "When you ask for a budget, give three lines: the price, the month when it is paid, and the guess that could make you wrong. A finance director reads this before the beautiful pictures.",
  },
];
