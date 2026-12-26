// Acquisition: sell to companies. The price of a contract and not of a contact,
// what the open quotes are worth, and how many contacts a goal needs, and when.
// Each case returns `raw`.
import { rng, round2, eur, pct, plain } from "./kit.mjs";

const money = (key, label, expected) => ({ key, label: label + " (€)", unit: "€", expected: round2(expected), decimals: 2 });
const count = (key, label, expected) => ({ key, label, unit: "", expected, decimals: 0 });
const mix = (r, list) => r.shuffle(list, 0).options;

// The fair and the adverts: the price of a contact says the opposite of the price of a contract, or not.
export function leadSource(seed) {
  const r = rng("acq.lead-source", seed);
  const fairWins = r.chance(0.65);
  const good = r.step(200, 420, 20), bad = good * r.pick([1.5, 2, 2.5]);
  const make = (contracts, perContract, perSigned) => ({ contracts, cost: contracts * perContract, contacts: contracts * perSigned, quotes: contracts * r.pick([2, 3, 4]) });
  const fair = make(r.int(4, 9), fairWins ? good : bad, r.pick([8, 10, 12]));
  const ads = make(r.int(3, 8), fairWins ? bad : good, r.pick([30, 40, 50]));
  const each = (s) => s.cost / s.contracts;
  return {
    id: `acq.lead-source@1-${seed}`,
    raw: { fair, ads },
    context: "Harbor Pine also sells desks to companies. Nobody buys twenty desks on the page: a person leaves an address, someone calls, visits, sends a quote, and sometimes a contract comes back. Last year, the contacts came from a trade fair and from adverts.",
    table: { caption: "One year of contacts, followed to the end", columns: ["Source", "Cost", "Contacts", "Quotes sent", "Contracts signed"], rows: [["Trade fair", eur(fair.cost), plain(fair.contacts), plain(fair.quotes), plain(fair.contracts)], ["Adverts", eur(ads.cost), plain(ads.contacts), plain(ads.quotes), plain(ads.contracts)]] },
    data: [],
    question: "What does one contract cost with each source? Which source is cheaper for one contract?",
    fields: [
      money("fair", "Trade fair, cost of one contract", each(fair)),
      money("ads", "Adverts, cost of one contract", each(ads)),
      { key: "choice", type: "choice", label: "Cheaper for one contract", options: ["The trade fair", "The adverts"], expected: each(fair) < each(ads) ? 0 : 1 },
    ],
    hints: [
      "A contact brings nothing by itself. Go to the last column of the table.",
      "Cost of one contract = cost of the source ÷ contracts signed.",
      `Trade fair: ${eur(fair.cost)} ÷ ${plain(fair.contracts)}. Do the same for the adverts.`,
    ],
    steps: [
      `Trade fair: ${eur(fair.cost)} ÷ ${plain(fair.contracts)} = ${eur(each(fair))} for one contract`,
      `Adverts: ${eur(ads.cost)} ÷ ${plain(ads.contracts)} = ${eur(each(ads))} for one contract`,
      `One contact costs ${eur(fair.cost / fair.contacts)} at the fair and ${eur(ads.cost / ads.contacts)} with the adverts: ${fairWins ? "this price says the opposite" : "here this price agrees, but it did not have to"}`,
    ],
    takeaway: "Follow each contact to the end, with its source. It takes one column in the file of the sales team. With few contracts, one more or one less changes the result: look at two years before you close a source.",
  };
}

// The open quotes: on paper, and with their chance.
export function openQuotes(seed) {
  const r = rng("acq.open-quotes", seed);
  const chances = { sent: r.pick([20, 25, 30]), visited: r.pick([40, 50]), agreed: r.pick([80, 90]) };
  const stages = [["sent", "Quote sent"], ["visited", "Visit done"], ["agreed", "Price agreed"]];
  const names = mix(r, ["Quay Architects", "Lemon Studio", "North Clinic", "Blue Door School"]);
  const amounts = [r.step(8000, 20000, 1000), r.step(6000, 14000, 1000), r.step(4000, 9000, 1000), r.step(10000, 24000, 1000)];
  const quotes = [["sent", r.int(5, 40)], ["visited", r.int(5, 40)], ["agreed", r.int(3, 20)], [r.pick(["sent", "visited"]), r.int(120, 240)]].map(([stage, days], i) => ({ name: names[i], stage, days, amount: amounts[i] }));
  const order = mix(r, [0, 1, 2, 3]).map((i) => quotes[i]);
  const paper = order.reduce((s, q) => s + q.amount, 0);
  const worth = (q) => (q.days > 90 ? 0 : (q.amount * chances[q.stage]) / 100);
  const expected = order.reduce((s, q) => s + worth(q), 0);
  const signed = r.step(10000, 30000, 5000), goal = Math.ceil((signed + expected + r.step(3000, 12000, 1000)) / 5000) * 5000;
  const said = (q) => stages.find(([k]) => k === q.stage)[1];
  return {
    id: `acq.open-quotes@1-${seed}`,
    raw: { quotes: order, chances, signed, goal },
    context: `Four companies have a quote and have not answered yet. The list of open quotes is called the pipeline. In the past two years, ${pct(chances.sent)} of the quotes were signed when the quote was only sent, ${pct(chances.visited)} after a visit, and ${pct(chances.agreed)} when the price was agreed. The team counts 0 for a quote with no news for more than 90 days.`,
    table: { caption: "Open quotes", columns: ["Company", "Amount", "Where it stands", "Days since the last news"], rows: order.map((q) => [q.name, eur(q.amount), said(q), plain(q.days)]) },
    data: [{ label: "Already signed this quarter", value: eur(signed) }, { label: "Goal of the quarter", value: eur(goal) }],
    question: "What do the four quotes add up to on paper? What are they worth with their chances? If exactly this comes in, how much is missing to reach the goal?",
    fields: [money("paper", "The four quotes, on paper", paper), money("expected", "Their worth, with the chances", expected), money("missing", "Missing to reach the goal", goal - signed - expected)],
    hints: [
      "On paper: add the four amounts, also the silent one. Then start again, line by line, with the chances.",
      `A quote of €10,000 with a chance of ${pct(chances.visited)} is worth ${eur(100 * chances.visited)}. One quote has been silent for more than 90 days: it counts for 0.`,
      `Worth = ${order.filter((q) => q.days <= 90).map((q) => `${eur(q.amount)} × ${pct(chances[q.stage])}`).join(" + ")}. Missing = goal − signed − worth.`,
    ],
    steps: [
      `On paper: ${order.map((q) => eur(q.amount)).join(" + ")} = ${eur(paper)}`,
      ...order.map((q) => (q.days > 90 ? `${q.name}: no news for ${plain(q.days)} days, so €0` : `${q.name}: ${eur(q.amount)} × ${pct(chances[q.stage])} = ${eur(worth(q))}`)),
      `Worth: ${eur(expected)}`,
      `Missing: ${eur(goal)} − ${eur(signed)} − ${eur(expected)} = ${eur(goal - signed - expected)}`,
    ],
    takeaway: "This worth is an average over many quotes. With four, the real result will be another one: each company signs, or does not. Give the worth, and also say what happens if the largest one says no.",
  };
}

// From the goal back to the contacts, and the calendar.
export function leadGoal(seed) {
  const r = rng("acq.lead-goal", seed);
  const contracts = 2 * r.int(2, 6), size = r.step(4000, 9000, 500), win = r.pick([20, 25, 40, 50]), quoted = r.pick([10, 20, 25]);
  const quotes = (contracts * 100) / win, contacts = (quotes * 100) / quoted;
  const late = r.chance(0.65), delay = r.int(9, 16), left = late ? delay - r.int(3, 6) : delay + r.int(4, 8);
  return {
    id: `acq.lead-goal@1-${seed}`,
    raw: { goal: contracts * size, size, win, quoted, delay, left },
    context: `The director wants ${eur(contracts * size)} of new contracts with companies. The records of the last two years give the rest. From the first contact to the signature, half of the contracts took more than ${delay} weeks. The quarter ends in ${left} weeks.`,
    data: [
      { label: "Average contract", value: eur(size) },
      { label: "Quotes that become a contract", value: pct(win) },
      { label: "Contacts that become a quote", value: pct(quoted) },
    ],
    question: "How many quotes does this goal need? How many contacts? If the contacts arrive this week, will most of these contracts be signed in this quarter?",
    fields: [
      count("quotes", "Quotes needed", quotes),
      count("contacts", "Contacts needed", contacts),
      { key: "choice", type: "choice", label: "Contacts that arrive this week", options: ["Most contracts can be signed in this quarter", "Most contracts will be signed later"], expected: late ? 1 : 0 },
    ],
    hints: [
      `Walk back from the end. First the contracts: ${eur(contracts * size)} ÷ ${eur(size)}.`,
      `${pct(win)} of the quotes are signed, so there must be more quotes than contracts: divide by ${win}, then multiply by 100.`,
      `Do the same with ${pct(quoted)} to find the contacts. Then compare ${delay} weeks with the ${left} weeks that are left.`,
    ],
    steps: [
      `Contracts: ${eur(contracts * size)} ÷ ${eur(size)} = ${plain(contracts)}`,
      `Quotes: ${plain(contracts)} ÷ ${pct(win)} = ${plain(quotes)}`,
      `Contacts: ${plain(quotes)} ÷ ${pct(quoted)} = ${plain(contacts)}`,
      `Half of the contracts take more than ${delay} weeks, and ${left} are left`,
    ],
    takeaway: late ? "More adverts now will help the next quarter, and not this one. For this one, work on the quotes that are already open. Say it before the quarter ends, and not after." : "The contacts of this week can still count, if they are called this week. A contact that waits ten days has often chosen someone else.",
  };
}
