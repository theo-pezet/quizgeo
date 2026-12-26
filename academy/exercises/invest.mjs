// Budgeting: buy a machine, money that comes later, pay now or in a year.
// Each case returns `raw`, so that tests can compute it again.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const percent = (key, label, expected) => ({ key, label: label + " (%)", unit: "%", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });

// How long before the machine has paid for itself?
export function investPayback(seed) {
  const r = rng("bud.invest-payback", seed);
  const lamps = r.step(60, 160, 10), more = r.pick([6, 7, 8, 9]), wear = r.pick([1, 1.5, 2]), care = r.step(40, 120, 20);
  const month = lamps * (more - wear) - care, price = Math.round((month * r.int(9, 26)) / 100) * 100 + 50, years = r.pick([3, 4]);
  return {
    id: `bud.invest-payback@1-${seed}`,
    raw: { lamps, more, wear, care, price, years },
    context: `Harbor & Pine could buy a machine that writes a name on a lamp. Customers pay ${eur(more)} more for it. The machine works for ${years} years, then it is worth nothing.`,
    data: [
      { label: "Price of the machine", value: eur(price) },
      { label: "Lamps with a name, each month", value: plain(lamps) },
      { label: "Paid by the customer for a name", value: eur(more) },
      { label: "Power and time for one name", value: eur(wear) },
      { label: "Care of the machine, each month", value: eur(care) },
    ],
    question: `What does the machine leave each month? After how many full months has it paid for itself? After ${years} years, how much has it brought, once its price is taken away?`,
    fields: [money("month", "Left each month", month), count("months", "Full months before it is paid", Math.ceil(price / month)), money("total", `Result after ${years} years`, month * 12 * years - price)],
    hints: [
      "One name leaves what the customer pays, minus the power and the time. The care of the machine is paid once a month.",
      `Each month: ${plain(lamps)} × (${eur(more)} − ${eur(wear)}) − ${eur(care)}.`,
      `Divide ${eur(price)} by this amount. If the last month is not complete, it still counts: go up to the next whole number.`,
    ],
    steps: [
      `One name leaves ${eur(more)} − ${eur(wear)} = ${eur(more - wear)}`,
      `Each month: ${plain(lamps)} × ${eur(more - wear)} − ${eur(care)} = ${eur(month)}`,
      `${eur(price)} ÷ ${eur(month)} = ${plain(price / month)}, so ${Math.ceil(price / month)} full months`,
      `${years} years: ${plain(12 * years)} × ${eur(month)} − ${eur(price)} = ${eur(month * 12 * years - price)}`,
    ],
    takeaway: `The machine is paid after ${Math.ceil(price / month)} months, if ${plain(lamps)} customers a month really want a name. Sell names for a month with a borrowed machine first: this guess is the whole project.`,
  };
}

// Money that comes in a year is worth less than money of today.
export function investToday(seed) {
  const r = rng("bud.invest-today", seed);
  const rate = r.pick([5, 6, 8, 10, 12]), first = r.step(1500, 6000, 500), amounts = [first, first + r.pick([500, 1000]), first + r.pick([0, 1500])];
  const worth = amounts.map((a, i) => a / (1 + rate / 100) ** (i + 1)), today = worth.reduce((a, b) => a + b, 0), all = amounts.reduce((a, b) => a + b, 0);
  // Between the two totals about every other time: then the simple sum says yes and the right one no.
  const price = Math.round((r.chance(0.5) ? (today + all) / 2 : today * r.pick([0.85, 0.92])) / 100) * 100;
  const result = today - price, sign = (x) => (x < 0 ? "−" : "") + eur(Math.abs(x));
  return {
    id: `bud.invest-today@1-${seed}`,
    raw: { rate, amounts, price },
    context: `A new online shop would cost ${eur(price)} today, and bring money at the end of each of the next three years. The shop would borrow this money at ${pct(rate)} a year.`,
    table: { caption: "Expected each year, after all the costs", columns: ["End of year", "Money that comes in"], rows: amounts.map((a, i) => [String(i + 1), eur(a)]) },
    data: [{ label: "Price today", value: eur(price) }, { label: "Rate of the loan, a year", value: pct(rate) }],
    question: "What is the amount of year 3 worth today? And the three amounts together? Once the price is paid, what is left, in money of today? Round only at the end, and write a minus sign for a loss.",
    fields: [money("third", "The amount of year 3, worth today", worth[2]), money("today", "The three amounts, worth today", today), money("result", "Left after the price", result)],
    hints: [
      `€100 borrowed today are ${eur(100 + rate)} to pay back in a year. So ${eur(100 + rate)} in a year are worth €100 today: divide by ${plain(1 + rate / 100)}.`,
      `Divide once for each year: the amount of year 3 is divided three times by ${plain(1 + rate / 100)}.`,
      `Today = ${eur(amounts[0])} ÷ ${plain(1 + rate / 100)} + ${eur(amounts[1])} ÷ ${plain(1 + rate / 100)}² + ${eur(amounts[2])} ÷ ${plain(1 + rate / 100)}³.`,
    ],
    steps: [
      ...amounts.map((a, i) => `Year ${i + 1}: ${eur(a)} ÷ ${plain(1 + rate / 100)}${["", "²", "³"][i]} = ${eur(worth[i])}`),
      `Together: ${eur(today)}`,
      `${eur(today)} − ${eur(price)} = ${sign(result)}`,
    ],
    takeaway: `Added without thinking, the three years bring ${eur(all)}, more than the price. In money of today, it is ${eur(today)}: the project ${result < 0 ? "does not pay its loan" : `leaves ${eur(result)}`}. This last figure is often called the net present value.`,
  };
}

// 3% off today, or the full price in a year?
export function investLater(seed) {
  const r = rng("bud.invest-later", seed);
  const price = r.step(4000, 20000, 1000), off = r.pick([3, 4, 5, 6, 8]);
  const now = price * (1 - off / 100), worth = (price / now - 1) * 100;
  // The loan costs clearly more, or clearly less, than what the discount brings.
  let rate = r.pick([3, 4, 5, 6, 7, 8, 9, 10]);
  while (Math.abs(rate - worth) < 0.6) rate = rate === 10 ? 3 : rate + 1;
  const owed = now * (1 + rate / 100);
  return {
    id: `bud.invest-later@1-${seed}`,
    raw: { price, off, rate },
    context: `A supplier of new shelves offers two ways to pay: ${pct(off)} off if the shop pays today, or the full price in 12 months. The shop has no spare money, so it would borrow to pay today.`,
    data: [
      { label: "Full price, in 12 months", value: eur(price) },
      { label: "Discount if paid today", value: pct(off) },
      { label: "Loan, for one year", value: pct(rate) },
    ],
    question: "What does the shop pay today with the discount? With a loan, how much does it give back in a year? By how much is the full price higher than the price of today, in %? Which way is cheaper?",
    fields: [
      money("now", "Paid today", now),
      money("owed", "Given back to the bank in a year", owed),
      percent("worth", "Full price above the price of today", worth),
      { key: "choice", type: "choice", label: "The cheaper way", options: ["Pay in 12 months, at the full price", "Borrow, and pay today"], expected: owed < price ? 1 : 0 },
    ],
    hints: [
      "Compare two amounts on the same day: in a year, what the shop gives to the bank, or what it gives to the supplier.",
      `Today: ${eur(price)} − ${pct(off)}. In a year, the bank asks for this amount and ${pct(rate)} more.`,
      `For the %, start from the price of today: (${eur(price)} − ${eur(now)}) ÷ ${eur(now)} × 100. It is a little more than ${pct(off)}.`,
    ],
    steps: [
      `Today: ${eur(price)} × ${pct(100 - off)} = ${eur(now)}`,
      `To the bank in a year: ${eur(now)} × ${plain(1 + rate / 100)} = ${eur(owed)}`,
      `To the supplier in a year: ${eur(price)}, which is ${pct(worth)} above ${eur(now)}`,
      `${eur(owed)} ${owed < price ? "is less" : "is more"} than ${eur(price)}: ${owed < price ? "borrow, and pay today" : "pay in 12 months"}`,
    ],
    takeaway: `To wait costs ${pct(worth)} a year, and the bank asks for ${pct(rate)}. ${owed < price ? "The discount is the better offer." : "The time given by the supplier is the better offer."} Before you sign, ask what happens if the shop must pay earlier.`,
  };
}
