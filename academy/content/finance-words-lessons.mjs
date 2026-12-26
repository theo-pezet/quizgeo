// Chapter 5, continued — The words of the finance team.
const WORDS = "budget.finance-words";
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const q = (id, facet, question, options, explanation) => ({ id, skill: `${WORDS}.${facet}`, question, options, answer: 0, explanation });

export const FINANCE_WORDS_LESSONS = [
  {
    id: "bud.finance-words",
    chapter: "budgeting",
    title: "The words of the finance team: EBITDA, depreciation, working capital",
    minutes: 25,
    summary: "Read three words that come back in each meeting with the finance team, and see what each of them leaves out.",
    prerequisites: ["bud.operating", "bud.cash"],
    explain: [
      "A saw that works for five years is not the cost of one month. The finance team spreads its price over the years where it is useful. The part of one year is called the depreciation. For software or a patent, the word is amortisation.",
      "EBITDA means earnings before interest, taxes, depreciation and amortisation. It shows what the activity brings, without the machines, the loans and the taxes. Take away the depreciation and the amortisation, and you have the operating profit.",
      "EBITDA is useful to compare two months of the same shop. It is not the money in the bank, and it can hide a business that must buy new machines every three years.",
      "Working capital is the money that sleeps in the business: the stock, plus what customers still have to pay, minus what the shop still has to pay to its suppliers. More sales often need more of it, and they need it first.",
      "This is why a good campaign can worry the finance team. It is not against marketing. The furniture must be bought in March, and the customers pay in June.",
    ],
    formula: { name: "Three words", text: "Depreciation of one year = price ÷ years of use     Operating profit = EBITDA − depreciation and amortisation     Working capital = stock + customers still to pay − suppliers still to pay", note: "Here the same part each year, and nothing left at the end. Other methods exist: ask which one your company uses." },
    example: {
      context: "A shop has a revenue of €200,000 and costs of €185,000, without its van. The van cost €20,000 and works for 5 years. The shop has €30,000 of stock, customers must still pay €10,000, and it must still pay €8,000.",
      steps: ["EBITDA: 200,000 − 185,000 = €15,000", "Depreciation: 20,000 ÷ 5 = €4,000", "Operating profit: 15,000 − 4,000 = €11,000", "Working capital: 30,000 + 10,000 − 8,000 = €32,000"],
      answer: "The activity brings €15,000, or €11,000 once the van is counted. And €32,000 sleep in the business: with 25% more sales, it would need about €8,000 more.",
    },
    mistakes: [
      { title: "Taking EBITDA for cash", text: "It does not count the loans, the taxes, the machines, nor the stock. A company can have a good EBITDA and not be able to pay the wages." },
      { title: "Counting the whole van in one year", text: "The cash plan counts it in the month when you pay. The profit counts one part each year. Do not mix the two." },
      { title: "Forgetting the cash of a success", text: "The plan of the campaign shows the profit of the new orders, and not the stock to buy before. Add one line for it." },
    ],
    checks: [
      q("dep", "recall", "What is the depreciation of a machine?", ["The part of its price that one year counts", "The money kept to repair it", "The price of the next machine"], "The price is spread over the years of use. No money moves on that day: it was paid at the start."),
      q("ebitda", "recall", "Which cost is not in the EBITDA?", ["The depreciation of the saw", "The rent of the shop", "The wages of the workshop"], "The D means depreciation. The rent and the wages are costs of the activity, so the EBITDA counts them."),
      q("capital", "recall", "Which one makes the working capital smaller?", ["Paying the suppliers later", "Having more stock", "Letting customers pay later"], "What the shop has not paid yet is money lent by its suppliers. The two others keep more money in the business."),
      q("cash", "interpret", "“Our EBITDA is €80,000, so we can spend €80,000 on advertising.” What do you answer?", ["Look at the bank account and the bills first", "Yes, it is the money left", "No, EBITDA is always negative in June"], "Loans, taxes, machines and stock are paid after it. The cash plan says what can be spent, and when."),
      q("growth", "interpret", "Sales grew by 40%, the profit is good, and the shop cannot pay a supplier. What is the most likely reason?", ["The money is in the stock and the unpaid bills", "The profit was calculated with VAT", "The prices are too high"], "More sales need more stock, and business customers pay later. The money exists, but not in the bank."),
      q("rent", "interpret", "The shop stops renting its machines, and buys them. The EBITDA goes up. Is the shop doing better?", ["Not for sure: a cost has left the EBITDA", "Yes, each point of EBITDA is a better result", "No, buying is always worse"], "The rent was in the EBITDA, and the depreciation is not. Compare the operating profit before and after."),
    ],
    exercises: [
      ex("depreciation", 1, "One machine, three figures", "bud.depreciation", { dep: `${WORDS}.apply`, ebitda: `${WORDS}.apply`, profit: `${WORDS}.apply` }),
      ex("shops", 2, "Two shops, one van each", "bud.two-shops", { a: `${WORDS}.apply`, b: `${WORDS}.apply`, choice: `${WORDS}.interpret` }),
      ex("capital", 3, "The cash of a success", "bud.working-capital", { tied: `${WORDS}.apply`, more: "math.percentage.apply", choice: `${WORDS}.interpret` }),
    ],
    professional: "Before you present a large campaign, give the finance team three dates: when you pay the adverts, when you pay the products, and when the customers pay you. It says more than any rate.",
  },
];
