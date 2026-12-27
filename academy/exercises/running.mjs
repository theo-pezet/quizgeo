// What a manager of a small company looks at beside the sales: what the shop
// owns and owes, the work that waits, and the people who live next door.
// Returns `raw`.
import { rng, round2, plain, eur, pct } from "./kit.mjs";
import { cases, clear, whole, far } from "./after-sale.mjs";

const money = (key, label, expected) => ({ key, label: `${label} (€)`, unit: "€", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 0) => ({ key, label, unit: "", expected: decimals ? round2(expected) : expected, decimals });
const percent = (key, label, expected) => ({ key, label: `${label} (%)`, unit: "%", expected: round2(expected), decimals: 2 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });

// ---- Balance sheet and cash -----------------------------------------------------

const EVENTS = [
  ["buys wood for €{x} and pays it at once", 0, "There is less in the bank and as much more in the stock: equity does not move. The wood is not lost, it has changed its form."],
  ["borrows €{x} from the bank", 0, "The bank account goes up, and the loan goes up by as much. Money that you must give back does not make you richer."],
  ["sells for €{x} without VAT lamps that had cost half of that", 1, "The lamps leave the stock at their cost, and more money comes in. The difference is the gross profit: it makes equity go up."],
  ["pays €{x} of rent", 2, "The money leaves the bank, and nothing takes its place. A cost makes equity go down."],
];
export function balance(seed) {
  const r = rng("bud.balance", seed), event = r.int(0, 3);
  const bank = r.step(8000, 40000, 1000), stock = r.step(10000, 50000, 1000), machines = r.step(12000, 60000, 2000), clients = r.step(2000, 16000, 500), own = bank + stock + machines + clients;
  let suppliers, loan;
  do { suppliers = r.step(4000, 30000, 1000); loan = r.step(10000, 60000, 2000); } while (suppliers + loan > own * 0.85 || suppliers + loan < own * 0.25);
  const owe = suppliers + loan, x = r.step(2000, 6000, 1000), [what, answer, why] = EVENTS[event];
  return {
    id: `bud.balance@1-${seed}`,
    raw: { bank, stock, machines, clients, suppliers, loan, event },
    context: "The accountant sends one page called “Balance sheet, 31 December”. It is a photo of one evening: what the workshop owns, and what it owes.",
    data: [
      { label: "In the bank", value: eur(bank) }, { label: "Stock: wood and lamps, at their cost", value: eur(stock) }, { label: "Machines and van, after depreciation", value: eur(machines) }, { label: "Customers still have to pay", value: eur(clients) },
      { label: "To pay to the suppliers", value: eur(suppliers) }, { label: "To give back to the bank", value: eur(loan) },
    ],
    question: `What does the workshop own in all? What does it owe? What is left for its owners: the equity? On 2 January, it ${what.replace("€{x}", eur(x))}. What happens to equity?`,
    fields: [money("own", "It owns", own), money("owe", "It owes", owe), money("equity", "Equity", own - owe), choice("On 2 January, equity…", ["does not change", "goes up", "goes down"], answer)],
    hints: ["The first four lines are owned. Money that customers must still pay is owned too.", "The last two lines are owed.", "Equity = owns − owes. For January, write what goes up and what goes down in the two lists."],
    steps: [`Owns: ${eur(bank)} + ${eur(stock)} + ${eur(machines)} + ${eur(clients)} = ${eur(own)}`, `Owes: ${eur(suppliers)} + ${eur(loan)} = ${eur(owe)}`, `Equity: ${eur(own)} − ${eur(owe)} = ${eur(own - owe)}`, why],
    takeaway: "Look at the bank and at what must be paid soon, side by side. A shop can own a lot and be unable to pay a bill on Friday.",
  };
}

export function whereCash(seed) {
  const r = rng("bud.where-cash", seed), short = r.chance(0.6);
  let v, activity, change;
  do {
    v = { profit: r.step(10000, 50000, 1000), wear: r.step(2000, 12000, 1000), stock: r.step(2000, 30000, 1000), clients: r.step(1000, 20000, 1000), suppliers: r.step(1000, 12000, 1000), machine: r.step(4000, 30000, 2000), loan: r.pick([0, 0, 8000, 12000]) };
    activity = v.profit + v.wear - v.stock - v.clients + v.suppliers; change = activity - v.machine + v.loan;
  } while (change < 0 !== short || Math.abs(change) < 3000 || Math.abs(activity) < 2000);
  return {
    id: `bud.where-cash@1-${seed}`,
    raw: { ...v },
    context: `“We made ${eur(v.profit)} of profit this year. ${short ? "Why is there less money in the bank than in January?" : "Is this what the bank account shows?"}” The cash flow statement answers. It starts with the profit, and corrects it line by line.`,
    data: [
      { label: "Profit of the year", value: eur(v.profit) }, { label: "Depreciation: counted as a cost, and not paid this year", value: eur(v.wear) }, { label: "The stock has gone up by", value: eur(v.stock) }, { label: "What customers owe has gone up by", value: eur(v.clients) },
      { label: "What the shop owes to suppliers has gone up by", value: eur(v.suppliers) }, { label: "A machine, bought and paid", value: eur(v.machine) }, ...(v.loan ? [{ label: "A new loan, received", value: eur(v.loan) }] : []),
    ],
    question: "What did the activity of the shop bring to the bank account? And after the machine, by how much did the account change? Write a minus sign if it went down.",
    fields: [money("activity", "Cash brought by the activity", activity), money("change", "Change of the bank account", change)],
    hints: ["Add the depreciation back: this money did not leave the bank this year.", "More stock and more unpaid invoices are money that is not in the bank. Bills not yet paid are money that is still there.", `Then take away the machine${v.loan ? ", and add the loan: it is not profit, but it is cash" : ""}.`],
    steps: [`Activity: ${eur(v.profit)} + ${eur(v.wear)} − ${eur(v.stock)} − ${eur(v.clients)} + ${eur(v.suppliers)} = ${eur(activity)}`, `Account: ${eur(activity)} − ${eur(v.machine)}${v.loan ? ` + ${eur(v.loan)}` : ""} = ${eur(change)}`, change < 0 ? "The shop earns money, and its account goes down. The money is in the stock, in the invoices and in the machine." : "The account has gone up, but not by the profit: the lines between the two explain why."],
    takeaway: "Profit says if the activity is a good one. Cash says if the company is still there next month. Read both.",
  };
}

const BURN = cases({ out: [30000, 36000, 42000, 48000], in: [12000, 16000, 18000, 24000], months: [5, 6, 7, 8, 9, 10, 12], bank: [5, 6, 7, 8] }, (c) => c.out > c.in + 8000 && c.months !== c.bank && Math.abs(c.months - c.bank - 0.5) >= 1);
export function burnRate(seed) {
  const r = rng("bud.burn-rate", seed), good = r.chance(0.5);
  const c = r.pick(BURN.filter((x) => (x.months > x.bank) === good)), net = c.out - c.in, cash = net * c.months, less = r.pick([2000, 3000, 4000].filter((x) => clear(cash / (net - x))));
  const longer = cash / (net - less);
  return {
    id: `bud.burn-rate@1-${seed}`,
    raw: { out: c.out, in: c.in, cash, loan: c.bank, less },
    context: `A young company sells a subscription. It pays more than it receives, and lives on the money of its first investors. To find new money, it needs about ${c.bank} months between the first meeting and the day when it arrives.`,
    data: [{ label: "Paid each month", value: eur(c.out) }, { label: "Received each month", value: eur(c.in) }, { label: "In the bank", value: eur(cash) }],
    question: `How much money does it lose each month: the net burn rate? For how many months is there enough: the runway? And if it spends ${eur(less)} less each month? If it begins to look for money today, does it arrive in time?`,
    fields: [money("burn", "Net burn rate of one month", net), number("runway", "Runway, in months", c.months, 2), number("longer", `Runway with ${eur(less)} less each month`, longer, 2), choice("The new money arrives…", ["in time", "too late"], good ? 0 : 1)],
    hints: ["Net burn = paid − received.", "Runway = money in the bank ÷ net burn.", `Compare the runway with ${c.bank} months.`],
    steps: [`Net burn: ${eur(c.out)} − ${eur(c.in)} = ${eur(net)}`, `Runway: ${eur(cash)} ÷ ${eur(net)} = ${plain(c.months)} months`, `With ${eur(less)} less: ${eur(cash)} ÷ ${eur(net - less)} = ${plain(round2(longer))} months`, good ? `${c.months} months of money, and ${c.bank} to find more. The margin is ${c.months - c.bank} month${c.months - c.bank === 1 ? "" : "s"}: begin now.` : `The money ends ${c.bank - c.months} month${c.bank - c.months === 1 ? "" : "s"} before the new one arrives. The costs must go down first.`],
    takeaway: "This calculation supposes that each month looks like the last one. Do it again every month, and decide in advance at how many months you will act.",
  };
}

// ---- The work that waits -----------------------------------------------------------

const FLOW = cases({ done: [2, 3, 4, 5, 6], open: [12, 15, 18, 20, 24, 30, 36], limit: [4, 5, 6, 8, 9, 10, 12] }, (c) => whole((c.open / c.done) * 2) && whole((c.limit / c.done) * 2) && c.limit < c.open * 0.6 && c.limit >= c.done);
export function flowTime(seed) {
  const r = rng("exec.flow-time", seed), { done, open, limit } = r.pick(FLOW), late = r.pick([2, 3, 4]) * done;
  return {
    id: `exec.flow-time@1-${seed}`,
    raw: { done, open, limit, late },
    context: `The web team has a board with three columns: to do, in progress, done. It finishes ${done} tasks each week, always about the same. Today, ${open} tasks are in progress. “We started yours yesterday”, they say to everybody.`,
    data: [{ label: "In progress today", value: plain(open) }, { label: "Finished in a week", value: plain(done) }],
    question: `How many weeks does a task spend in progress, on average? And if the team never has more than ${limit} tasks in progress? With ${open} in progress, the boss adds ${late} “urgent” tasks: how many weeks now?`,
    fields: [number("now", "Weeks for one task, today", open / done, 2), number("less", `Weeks for one task, with ${limit} in progress`, limit / done, 2), number("more", `Weeks for one task, with ${late} more`, (open + late) / done, 2)],
    hints: ["The team does not work faster because more tasks are open.", `Weeks = tasks in progress ÷ tasks finished in a week. Today: ${open} ÷ ${done}.`, `For the last one: ${open} + ${late} tasks in progress.`],
    steps: [`Today: ${open} ÷ ${done} = ${plain(round2(open / done))} weeks`, `With ${limit}: ${limit} ÷ ${done} = ${plain(round2(limit / done))} weeks`, `With ${late} more: ${open + late} ÷ ${done} = ${plain(round2((open + late) / done))} weeks, for all the tasks`, "The team finishes the same number each week. Only the waiting changes."],
    takeaway: "This is Little's law. It holds when the team finishes about as much as it starts. To go faster, start fewer things, and finish them.",
  };
}

const STAGES = ["the decision to begin", "the texts", "the check by a colleague", "the day of publication"];
export function flowWait(seed) {
  const r = rng("exec.flow-wait", seed), goal = r.int(0, 3);
  const work = [1, r.pick([1, 2]), 1, 1], wait = STAGES.map((_, i) => (i === goal ? r.int(9, 14) : r.int(1, 5)));
  const did = work.reduce((a, b) => a + b), waited = wait.reduce((a, b) => a + b), all = did + waited, share = (100 * did) / all, save = wait[goal] - 2;
  return {
    id: `exec.flow-wait@1-${seed}`,
    raw: { work, wait, save },
    context: "“A new page takes a month. We need one more developer.” Before that, the team follows one page from the idea to the day when it is online, and counts its days: the ones when somebody worked on it, and the ones when it waited.",
    table: { caption: "One page, in days", columns: ["Step", "Waiting before", "Work"], rows: ["Begin", "Write the texts", "Check", "Publish"].map((s, i) => [s, `${wait[i]}, for ${STAGES[i]}`, plain(work[i])]) },
    data: [],
    question: `How many days did the page take in all? In which share of these days did somebody work on it? If the longest wait falls to 2 days, how many days are left? What do you change first?`,
    fields: [number("all", "Days in all", all), percent("share", "Days with work", share), number("after", "Days, with the longest wait at 2", all - save), choice("What do you change first?", [...STAGES.map((s) => `The wait for ${s}`)], goal)],
    hints: ["Add the two columns.", "Share = days of work ÷ days in all × 100.", "Look at the largest number of the table: it is a wait, and not a job."],
    steps: [`Work: ${work.join(" + ")} = ${did}. Waiting: ${wait.join(" + ")} = ${waited}. In all: ${all} days`, `${did} ÷ ${all} = ${pct(round2(share))}`, `The longest wait goes from ${wait[goal]} to 2: ${all} − ${save} = ${all - save} days`, "One more developer makes the days of work shorter, and there are few of them. The page waits for a person who decides, not for a pair of hands."],
    takeaway: "One page is one example. Follow five of them before you change the way a team works.",
  };
}

export function flowDate(seed) {
  const r = rng("exec.flow-date", seed), ok = r.chance(0.5);
  let weeks, total, left, slow, mean, late;
  do {
    weeks = Array.from({ length: 8 }, () => r.pick([1, 2, 2, 3, 3, 4, 5, 6])); total = weeks.reduce((a, b) => a + b);
    slow = [...weeks].sort((a, b) => a - b).slice(0, 4).reduce((a, b) => a + b); mean = total / 8; left = r.pick([18, 20, 24, 28, 30, 36]); late = r.int(8, 18);
  } while (!whole(mean * 2) || !whole(slow / 2) || slow / 4 > mean - 1 || (left / (slow / 4) <= late) !== ok || left / mean >= late - 1 || Math.abs(left / (slow / 4) - late) < 0.75);
  const usual = left / mean, bad = left / (slow / 4), weekly = [...weeks].sort((a, b) => a - b).slice(0, 4);
  return {
    id: `exec.flow-date@1-${seed}`,
    raw: { weeks, left, late },
    context: `The new shop needs ${left} more tasks. The fair begins in ${late} weeks, and the leaflets must be printed now: with the new address, or with the old one? Nobody estimates the tasks one by one. The team looks at what it really finished.`,
    table: { caption: "Tasks finished in the last eight weeks", columns: ["Week", "Finished"], rows: weeks.map((w, i) => [plain(i + 1), plain(w)]) },
    data: [],
    question: "How many weeks are needed at the usual pace? And at the pace of the four slowest weeks? Do you print the new address?",
    fields: [number("usual", "Weeks at the usual pace", usual, 2), number("bad", "Weeks at the pace of the four slowest weeks", bad, 2), choice("Do you print the new address?", ["Yes: even slow weeks leave enough time", "No: a few slow weeks are enough to be late"], ok ? 0 : 1)],
    hints: ["Usual pace: all the finished tasks ÷ 8 weeks.", `The four slowest weeks: ${weekly.join(", ")}. Their average is the slow pace.`, `Weeks needed = ${left} ÷ the pace. Compare with ${late} weeks.`],
    steps: [`Usual pace: ${total} ÷ 8 = ${plain(mean)} tasks a week, and ${left} ÷ ${plain(mean)} = ${plain(round2(usual))} weeks`, `Slow pace: (${weekly.join(" + ")}) ÷ 4 = ${plain(slow / 4)}, and ${left} ÷ ${plain(slow / 4)} = ${plain(round2(bad))} weeks`, ok ? `Both are under ${late} weeks. The date can be printed.` : `At the usual pace the shop is ready, and at the slow pace it is late. A printed leaflet cannot be corrected: keep the old address, and let it lead to the new shop later.`],
    takeaway: "Give a date with its risk: “twelve weeks if all goes as usual, eighteen if it goes badly”. And count again each week: new tasks always appear.",
  };
}

// ---- The people next door --------------------------------------------------------------

export function localCount(seed) {
  const r = rng("acq.local-count", seed);
  const seen = r.step(2000, 6000, 500), routes = Math.round(seen * r.pick([0.04, 0.05, 0.06, 0.08])), came = r.pick([50, 60, 75, 80]), buys = r.pick([20, 25, 30, 40]), leaves = r.pick([18, 20, 24, 30]);
  const visits = (routes * came) / 100, orders = (visits * buys) / 100;
  if (!whole(visits) || !whole(orders)) return localCount(seed + 100003);
  return {
    id: `acq.local-count@1-${seed}`,
    raw: { seen, routes, came, buys, leaves },
    context: "The workshop has a small shop in Lorient. When somebody nearby looks for “lamp shop”, a map shows its card: photos, opening hours, reviews. The report of the month says how many people saw the card, and how many asked for the way.",
    data: [{ label: "Saw the card", value: plain(seen) }, { label: "Asked for the way", value: plain(routes) }, { label: "Of those, really came (the shop asked them for two weeks)", value: pct(came) }, { label: "Of the visitors, bought", value: pct(buys) }, { label: "One order leaves", value: eur(leaves) }],
    question: "What share of the people who saw the card asked for the way? How many visits did it bring? What did these visits leave?",
    fields: [percent("share", "Asked for the way", (100 * routes) / seen), number("visits", "Visits", visits), money("left", "Left by these visits", orders * leaves)],
    hints: ["Asked for the way ÷ saw the card × 100.", `Visits: ${pct(came)} of the ${plain(routes)} people who asked for the way.`, `Orders: ${pct(buys)} of the visits. Then × ${eur(leaves)}.`],
    steps: [`${plain(routes)} ÷ ${plain(seen)} = ${pct(round2((100 * routes) / seen))}`, `${plain(routes)} × ${pct(came)} = ${plain(visits)} visits`, `${plain(visits)} × ${pct(buys)} = ${plain(orders)} orders, and ${plain(orders)} × ${eur(leaves)} = ${eur(orders * leaves)}`, "The card costs nothing, except the time to keep it right. Some of these people knew the shop already: they only wanted the opening hours."],
    takeaway: "A card with wrong opening hours costs more than no card: people come, and the door is closed.",
  };
}

const STARS = cases({ reviews: [20, 24, 30, 36, 40, 50, 60, 80], avg: [3.6, 3.8, 4, 4.1, 4.2, 4.3], goal: [4.4, 4.5, 4.6], month: [4, 5, 6, 8, 10] }, (c) => whole(c.reviews * c.avg) && c.goal - c.avg > 0.15 && whole((c.reviews * (c.goal - c.avg)) / (5 - c.goal)) && whole((2 * c.reviews * (c.goal - c.avg)) / (5 - c.goal) / c.month));
export function localStars(seed) {
  const r = rng("acq.local-stars", seed), { reviews, avg, goal, month } = r.pick(STARS), sum = Math.round(reviews * avg), needed = Math.round((reviews * (goal - avg)) / (5 - goal)), one = (sum + 1) / (reviews + 1);
  return {
    id: `acq.local-stars@1-${seed}`,
    raw: { reviews, sum, goal, month },
    context: `The card shows ${plain(avg)} stars, from ${reviews} reviews. The delivery was slow last year, and it is repaired. The shop now asks every customer for a review, happy or not, and gives nothing in exchange. About ${month} people write one each month.`,
    data: [{ label: "Reviews today", value: plain(reviews) }, { label: "Average", value: plain(avg) }, { label: "Goal", value: plain(goal) }],
    question: `If all the new reviews give 5 stars, how many are needed to reach ${plain(goal)}? How many months does this take? And if the next review is an angry 1, what does the average become?`,
    fields: [number("needed", `Reviews of 5 stars to reach ${plain(goal)}`, needed), number("months", "Months", needed / month, 2), number("angry", "Average after one review of 1 star", one, 2)],
    hints: [`All the stars today: ${reviews} × ${plain(avg)} = ${plain(sum)}.`, `Each new 5 is ${plain(round2(5 - goal))} above the goal. Each old review is ${plain(round2(goal - avg))} under it, on average.`, `${reviews} × ${plain(round2(goal - avg))} ÷ ${plain(round2(5 - goal))}. For the angry one: (${plain(sum)} + 1) ÷ ${reviews + 1}.`],
    steps: [`Missing stars: ${reviews} × (${plain(goal)} − ${plain(avg)}) = ${plain(round2(reviews * (goal - avg)))}`, `Each 5 brings 5 − ${plain(goal)} = ${plain(round2(5 - goal))} more than the goal: ${plain(needed)} reviews`, `${plain(needed)} ÷ ${month} = ${plain(round2(needed / month))} months, and more if some give 4`, `After a 1: (${plain(sum)} + 1) ÷ ${reviews + 1} = ${plain(round2(one))}`],
    takeaway: "Never ask only the happy customers, and never pay for stars. Answer the bad reviews in public, calmly: the next customer reads the answer more than the star.",
  };
}

export function localReach(seed) {
  const r = rng("acq.local-reach", seed), near = r.chance(0.5);
  let a, b, each;
  do {
    a = { spend: r.pick([200, 240, 300]), click: r.pick([0.5, 0.6, 0.8, 1]), come: r.pick([5, 6, 8, 10]) }; b = { spend: r.pick([200, 240, 300]), click: r.pick([0.2, 0.25, 0.3, 0.4]), come: r.pick([1, 1.5, 2, 3]) };
    each = [a, b].map((x) => x.click / (x.come / 100));
  } while ([a, b].some((x) => !whole(x.spend / x.click) || !whole(((x.spend / x.click) * x.come) / 100)) || (each[0] < each[1]) !== near || !far(each[0], each[1], 0.15) || !each.every(clear));
  const people = [a, b].map((x) => { const clicks = Math.round(x.spend / x.click); return { clicks, visits: Math.round((clicks * x.come) / 100) }; });
  return {
    id: `acq.local-reach@1-${seed}`,
    raw: { a: [a.spend, people[0].clicks, people[0].visits], b: [b.spend, people[1].clicks, people[1].visits] },
    context: "The shop pays for adverts that invite people to the workshop on Saturday. It tries two circles around its door for a month. At the till, each visitor says where they live and how they heard of it.",
    table: { caption: "Two circles around the shop", columns: ["Shown to people within", "Spent", "Clicks", "Came to the shop"], rows: [["5 km", eur(a.spend), plain(people[0].clicks), plain(people[0].visits)], ["30 km", eur(b.spend), plain(people[1].clicks), plain(people[1].visits)]] },
    data: [],
    question: "What does one click cost within 30 km? What does one visitor cost in each circle? Where does the money go next month?",
    fields: [money("click", "One click, within 30 km", b.click), money("near", "One visitor, within 5 km", a.spend / people[0].visits), money("wide", "One visitor, within 30 km", b.spend / people[1].visits), choice("Where does the money go next month?", ["Within 5 km", "Within 30 km"], near ? 0 : 1)],
    hints: ["Spent ÷ clicks.", "A click does not open the door. Spent ÷ people who came.", "Choose the circle where one visitor costs less."],
    steps: [`One click within 30 km: ${eur(b.spend)} ÷ ${plain(people[1].clicks)} = ${eur(b.click)}, against ${eur(a.click)} within 5 km`, `One visitor within 5 km: ${eur(a.spend)} ÷ ${people[0].visits} = ${eur(a.spend / people[0].visits)}`, `One visitor within 30 km: ${eur(b.spend)} ÷ ${people[1].visits} = ${eur(b.spend / people[1].visits)}`, near ? "The clicks from far away are cheap, and few of these people make the journey." : "Fewer of them come, but their clicks are so cheap that one visitor costs less."],
    takeaway: "Some people do not say how they heard of you, and some forget. Compare the two circles with the same question, asked in the same way.",
  };
}
