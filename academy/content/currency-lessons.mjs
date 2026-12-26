// Chapter 2, continued — Selling in another currency.
const C = "finance.currency";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${C}.${facet}`, question, options, answer: 0, explanation });

export const CURRENCY_LESSONS = [
  {
    id: "fin.currency",
    chapter: "business",
    title: "Sell in another currency",
    minutes: 25,
    summary: "Turn pounds into euros the right way round, see what a move of the exchange rate does to a profit, and tell real growth from the effect of the rate.",
    prerequisites: ["fin.contribution", "math.change"],
    explain: [
      "The exchange rate is the price of one currency in another. “1 euro = 0.80 pounds” means that one euro buys 80 pence. So one pound buys more than one euro: 1 ÷ 0.80 = €1.25.",
      "Before you calculate, ask which number must be the larger one. Here, the same price is always a larger number in euros than in pounds. If your result says the contrary, you multiplied instead of dividing.",
      "The rate that you read on a search page is not the one that you get. The payment service or the bank keeps a part for the change, as a fee, or inside a less good rate. Read its price list.",
      "The customer sees a price in pounds that does not move. You pay the lamp and the parcel in euros. When the pound becomes weaker, each sale brings fewer euros, and all the difference comes out of your profit.",
      "In a report, a change in euros mixes two things: what the customers did, and what the rate did. Calculate the change in the currency of the customers too. Finance teams call it the change at constant currency.",
    ],
    formula: { name: "From pounds to euros", text: "Euros = pounds ÷ number of pounds for 1 euro     Pounds = euros × number of pounds for 1 euro", note: "If the rate is given the other way round (1 pound = 1.25 euros), multiply the pounds. Read the sentence first." },
    example: {
      context: "A box is sold for £36. Its costs are €30. Last year 1 euro = 0.80 pounds, and today 1 euro = 0.90 pounds.",
      steps: ["Last year: 36 ÷ 0.80 = €45", "Profit last year: 45 − 30 = €15", "Today: 36 ÷ 0.90 = €40", "Profit today: 40 − 30 = €10", "Price that brings €45 today: 45 × 0.90 = £40.50"],
      answer: "The sale brings 11% fewer euros, and the profit falls by a third. A small move of the rate is a large move of the profit, because the costs did not move.",
    },
    mistakes: [
      { title: "Multiplying instead of dividing", text: "£40 × 0.80 gives 32, less than 40. But a pound is worth more than a euro here: the result must be above 40." },
      { title: "Subtracting euros from pounds", text: "£40 of price − €30 of costs is not 10 of anything. Put both in the same currency first." },
      { title: "Using the rate of today for last year", text: "Each year has its own rate. With one rate for both, you get the change at constant currency: useful, but it is not what the shop received." },
    ],
    checks: [
      q("way", "recall", "1 euro = 0.90 pounds. What is a price of £90 worth?", ["€100", "€81", "€90"], "90 ÷ 0.90. A pound is worth more than a euro here, so there are more euros than pounds."),
      q("other", "recall", "1 euro = 1.10 dollars. What is a price of $55 worth?", ["€50", "€60.50", "€55"], "55 ÷ 1.10. Here a dollar is worth less than a euro, so there are fewer euros than dollars."),
      q("weak", "recall", "The rate goes from 1 euro = 0.80 pounds to 1 euro = 0.90 pounds. What happened?", ["The pound became weaker", "The euro became weaker", "The prices went up in London"], "One euro now buys more pounds. So each pound buys fewer euros."),
      q("report", "interpret", "Sales in the United Kingdom: +6% in pounds, −3% in euros. What do you write?", ["Customers spent more, and the rate took it back", "The campaign failed: sales are down by 3%", "Sales are up by 3%, the two together"], "The customers decide in pounds. The euros also carry the change of the rate."),
      q("price", "interpret", "The pound falls by 2% in one week. Do you change all the prices on the British site?", ["No: decide in advance from which rate you change them", "Yes: a price must follow the rate each time it moves", "No: a rate never has an effect on what the shop earns"], "Prices that move every week worry customers. A limit written in advance avoids a discussion each time."),
      q("cost", "interpret", "The shop also buys wood in pounds. The pound falls. What is the effect?", ["Sales bring fewer euros, and the wood costs fewer: one softens the other", "The shop loses twice: once on the sales and once on the wood", "Nothing changes for the sales, but the wood becomes more expensive"], "Costs in the same currency as the sales protect the profit, even before you ask a bank for help."),
    ],
    exercises: [
      ex("receive", 1, "From pounds to the bank", "fin.currency-receive", { euros: `${C}.apply`, net: "math.percentage.apply", choice: `${C}.interpret` }),
      ex("profit", 2, "The price did not move, the profit did", "fin.currency-profit", { before: `${C}.apply`, now: `${C}.apply`, price: `${C}.apply` }),
      ex("growth", 3, "Is it the customers, or the rate?", "fin.currency-growth", { pounds: "math.percent-change.apply", euros: `${C}.apply`, choice: `${C}.interpret` }),
    ],
    professional: "Write next to each amount its currency, and next to each rate its date and its direction. A column called only “rate” will one day be used the wrong way round.",
  },
];
