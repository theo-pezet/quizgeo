// Budgeting: the words of the finance team. Depreciation and EBITDA, two shops
// that EBITDA compares badly, and the cash that stays in the working capital.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });

// The price of an oven is spread over the years where it works.
export function depreciation(seed) {
  const r = rng("bud.depreciation", seed);
  const { name, use } = r.pick([{ name: "a saw for thick wood", use: "the saw" }, { name: "an oven to dry wood", use: "the oven" }, { name: "a delivery van", use: "the van" }]);
  const years = r.pick([4, 5, 8]), each = r.step(800, 4000, 200), price = years * each;
  const revenue = r.step(120, 300, 10) * 1000, brings = r.step(6, 24, 1) * 1000;
  // Four figures to tell apart: never the same amount twice.
  let costs = revenue - brings;
  while (new Set([price, each, revenue - costs, revenue - costs - each]).size < 4) costs += 100;
  return {
    id: `bud.depreciation@1-${seed}`,
    raw: { price, years, revenue, costs },
    context: `In January, the workshop paid ${eur(price)} for ${name}. It will work for ${years} years, and then be worth nothing. This year, the revenue was ${eur(revenue)}. All the other costs of the business were ${eur(costs)}: wood, wages, rent, advertising. There was no loan.`,
    data: [
      { label: "Price paid in January", value: eur(price) },
      { label: "Years of work", value: plain(years) },
      { label: "Revenue of the year", value: eur(revenue) },
      { label: "Other costs of the year", value: eur(costs) },
    ],
    question: "What is the depreciation of one year, with the same amount each year? What is the EBITDA? What is the operating profit? Write a minus sign for a loss.",
    fields: [money("dep", "Depreciation of one year", each), money("ebitda", "EBITDA", revenue - costs), money("profit", "Operating profit", revenue - costs - each)],
    hints: [
      `Depreciation: share ${eur(price)} between ${years} years.`,
      "EBITDA comes before the depreciation: revenue − the other costs.",
      "Operating profit = EBITDA − the depreciation of one year, and not − the whole price.",
    ],
    steps: [
      `Depreciation: ${eur(price)} ÷ ${years} = ${eur(each)} a year`,
      `EBITDA: ${eur(revenue)} − ${eur(costs)} = ${eur(revenue - costs)}`,
      `Operating profit: ${eur(revenue - costs)} − ${eur(each)} = ${eur(revenue - costs - each)}`,
    ],
    takeaway: `Three figures, and all of them are right. The bank account lost ${eur(price)} in January. The operating profit counts ${eur(each)} this year, as ${use} will also work for the next ones. The EBITDA does not count it at all: ask what was left out.`,
  };
}

// One shop rents its van, the other one bought it.
export function twoShops(seed) {
  const r = rng("bud.two-shops", seed);
  const years = r.pick([4, 5]), each = r.step(2000, 5000, 200), price = years * each;
  const rent = Math.round((each * r.pick([0.7, 0.8, 1.2, 1.3])) / 100) * 100;
  const revenue = r.step(150, 260, 10) * 1000, costs = revenue - r.step(12, 26, 1) * 1000;
  const a = revenue - costs - rent, b = revenue - costs;
  return {
    id: `bud.two-shops@1-${seed}`,
    raw: { years, price, rent, revenue, costs },
    context: `Two shops sell the same furniture. Each one has a revenue of ${eur(revenue)}, and costs of ${eur(costs)} without the van. Shop A rents its van for ${eur(rent)} a year. Shop B bought the same van for ${eur(price)}, and will use it for ${years} years. Neither has a loan.`,
    data: [
      { label: "Revenue, each shop", value: eur(revenue) },
      { label: "Costs without the van, each shop", value: eur(costs) },
      { label: "Shop A: rent of the van, one year", value: eur(rent) },
      { label: `Shop B: price of the van, for ${years} years`, value: eur(price) },
    ],
    question: "What is the EBITDA of each shop this year? Once the depreciation is counted too, which shop has the higher operating profit?",
    fields: [
      money("a", "EBITDA of shop A", a),
      money("b", "EBITDA of shop B", b),
      { key: "choice", type: "choice", label: "Higher operating profit", options: ["Shop A, which rents its van", "Shop B, which bought its van"], expected: a > b - each ? 0 : 1 },
    ],
    hints: [
      "A rent is a cost of the year: it is inside the EBITDA. The price of a van that you buy is not.",
      `EBITDA of shop A: ${eur(revenue)} − ${eur(costs)} − the rent. For shop B, the van is not there yet.`,
      `Now take away the depreciation of shop B: ${eur(price)} ÷ ${years} = ${eur(each)}. Shop A has none for the van.`,
    ],
    steps: [
      `EBITDA of shop A: ${eur(revenue)} − ${eur(costs)} − ${eur(rent)} = ${eur(a)}`,
      `EBITDA of shop B: ${eur(revenue)} − ${eur(costs)} = ${eur(b)}`,
      `Operating profit: shop A keeps ${eur(a)}. Shop B has ${eur(b)} − ${eur(each)} = ${eur(b - each)}`,
    ],
    takeaway: `Shop B always looks better with the EBITDA, only because it bought its van. ${a > b - each ? "Once the van is counted, shop A earns more." : "Once the van is counted, shop B still earns more, but the difference is much smaller."} Compare two businesses with the EBITDA only if they buy and rent in the same way.`,
  };
}

// More sales need more cash, before they bring any.
export function workingCapital(seed) {
  const r = rng("bud.working-capital", seed);
  const stock = r.step(18, 60, 2) * 1000, owed = r.step(4, 24, 2) * 1000, owes = r.step(6, 16, 2) * 1000;
  const tied = stock + owed - owes, growth = r.pick([10, 20, 25, 50]), more = (tied * growth) / 100;
  const bank = Math.round((more * r.pick([0.6, 0.75, 1.3, 1.5])) / 100) * 100;
  return {
    id: `bud.working-capital@1-${seed}`,
    raw: { stock, owed, owes, growth, bank },
    context: `The shop has ${eur(stock)} of furniture in stock. Its business customers have not paid ${eur(owed)} yet. It has not paid ${eur(owes)} yet to its own suppliers. A large campaign should bring ${pct(growth)} more sales, and these three amounts would grow by ${pct(growth)} too. There is ${eur(bank)} in the bank.`,
    data: [
      { label: "Stock", value: eur(stock) },
      { label: "Customers still have to pay", value: eur(owed) },
      { label: "The shop still has to pay", value: eur(owes) },
      { label: "Growth expected", value: pct(growth) },
      { label: "In the bank", value: eur(bank) },
    ],
    question: "How much money is in the working capital today? How much more is needed for the growth? Is the money in the bank enough for that?",
    fields: [
      money("tied", "Working capital today", tied),
      money("more", "More cash needed for the growth", more),
      { key: "choice", type: "choice", label: "Is the bank account enough?", options: ["Yes, for the working capital alone", "No, the shop needs another source of money"], expected: bank >= more ? 0 : 1 },
    ],
    hints: [
      "Stock and unpaid sales hold the money of the shop. What it has not paid yet is money that its suppliers lend.",
      `Working capital = ${eur(stock)} + ${eur(owed)} − ${eur(owes)}.`,
      `The three amounts grow by ${pct(growth)}, so the working capital does too. Compare the difference with ${eur(bank)}.`,
    ],
    steps: [
      `Today: ${eur(stock)} + ${eur(owed)} − ${eur(owes)} = ${eur(tied)}`,
      `For the growth: ${eur(tied)} × ${pct(growth)} = ${eur(more)} more`,
      `In the bank: ${eur(bank)}, ${bank >= more ? "which is enough for this" : "which is not enough"}. The campaign itself must be paid too`,
    ],
    takeaway: "A shop that grows can earn money and still have none. Before a large campaign, ask the finance team how much cash the new sales need. Smaller stock, or customers who pay when they order, can free more than a loan.",
  };
}
