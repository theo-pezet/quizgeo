// Two quiet losses: the e-mails that nobody sees, and the hours when the site
// does not sell. Returns `raw`.
import { rng, round2, plain, eur, pct } from "./kit.mjs";
import { cases, whole } from "./after-sale.mjs";

const money = (key, label, expected) => ({ key, label: `${label} (€)`, unit: "€", expected: round2(expected), decimals: 2 });
const number = (key, label, expected, decimals = 0) => ({ key, label, unit: "", expected: decimals ? round2(expected) : expected, decimals });
const percent = (key, label, expected) => ({ key, label: `${label} (%)`, unit: "%", expected: round2(expected), decimals: 2 });
const choice = (label, options, expected) => ({ key: "choice", type: "choice", label, options, expected });

// ---- The e-mails that nobody sees ---------------------------------------------

const ZONES = [[0.03, 0.04, 0.05, 0.06, 0.07], [0.14, 0.15, 0.18, 0.2, 0.24], [0.35, 0.4, 0.45, 0.5]];
export function inboxSpam(seed) {
  const r = rng("cust.inbox-spam", seed), zone = r.int(0, 2), share = r.pick(ZONES[zone]);
  const seen = r.step(10000, 60000, 5000), complaints = Math.round((seen * share) / 100), rate = (100 * complaints) / seen, most = seen / 1000;
  if (Math.abs(rate * 1000 - Math.round(rate * 1000)) > 1e-6 && Math.abs(((rate * 1000) % 10) - 5) < 0.1) return inboxSpam(seed + 100003);
  return {
    id: `cust.inbox-spam@1-${seed}`,
    raw: { seen, complaints },
    context: "Under each message, Gmail has a button “Report spam”. Google asks the companies that write to many people to stay under 0.1% of complaints, and never to reach 0.3%. Above, more messages go to the spam folder, for everybody.",
    data: [{ label: "Messages that arrived in Gmail inboxes", value: plain(seen) }, { label: "People who clicked “Report spam”", value: plain(complaints) }],
    question: "What is the rate of complaints? For this number of messages, how many complaints make exactly 0.1%? Where is the shop?",
    fields: [percent("rate", "Rate of complaints", rate), number("most", "Complaints that make 0.1%", most), choice("Where is the shop?", ["Under 0.1%: it can go on", "Between 0.1% and 0.3%: it must change something now", "Above 0.3%: its messages risk the spam folder"], zone)],
    hints: ["Rate = complaints ÷ messages in the inboxes × 100.", "0.1% is one in a thousand.", `${plain(complaints)} ÷ ${plain(seen)} × 100. Then ${plain(seen)} ÷ 1,000.`],
    steps: [`${plain(complaints)} ÷ ${plain(seen)} × 100 = ${pct(round2(rate))}`, `0.1% of ${plain(seen)} = ${plain(most)} complaints`, ["Fewer complaints than the first limit. Look at the rate after each message all the same: it can jump in one day.", "Between the two limits. Who complained: new subscribers, or people who had forgotten the shop? Write less often to those.", "Three complaints in a thousand look like nothing, and they are too many. Stop, and write first to the people who click."][zone]],
    takeaway: "Many people click “spam” because they do not find how to leave. Make leaving easier than complaining.",
  };
}

const BOXES = ["Gmail", "Outlook", "Yahoo"];
export function inboxWhere(seed) {
  const r = rng("cust.inbox-where", seed), ill = r.int(0, 2), good = r.pick([2, 2.5, 3, 4]), bad = r.pick([0.2, 0.3, 0.4, 0.5]);
  const sizes = BOXES.map((_, i) => r.step(4000, 12000, 1000) + (i === 0 ? 6000 : 0)), clicks = sizes.map((n, i) => Math.round((n * (i === ill ? bad : good)) / 100));
  const all = sizes.reduce((a, b) => a + b), clicked = clicks.reduce((a, b) => a + b), missing = (sizes[ill] * good) / 100 - clicks[ill];
  const total = (100 * clicked) / all;
  if (!whole(missing) || Math.abs(((total * 1000) % 10) - 5) < 0.2) return inboxWhere(seed + 100003);
  return {
    id: `cust.inbox-where@1-${seed}`,
    raw: { sizes, clicks },
    context: "“The newsletter works less well than before. The subject was bad.” Before you write another subject, look at the same message in each mail service. The people who use them are not very different.",
    table: { caption: "Tuesday's newsletter", columns: ["Mail service", "Accepted", "Clicks"], rows: BOXES.map((b, i) => [b, plain(sizes[i]), plain(clicks[i])]) },
    data: [],
    question: "What is the click rate for all? In one mail service, something is wrong: what is the rate there? If its people had clicked like the others, how many more clicks would there be?",
    fields: [percent("all", "Click rate, for all", total), percent("low", "Click rate, where something is wrong", (100 * clicks[ill]) / sizes[ill]), number("missing", "Clicks that are missing", missing), choice("Where does the message probably go to the spam folder?", BOXES, ill)],
    hints: ["For all: all the clicks ÷ all the accepted messages. Do not take the average of three rates.", "Compute the rate of each service. Two are the same, and one is far below.", `Missing: ${pct(good)} of ${plain(sizes[ill])}, minus the ${plain(clicks[ill])} real clicks.`],
    steps: [`All: ${plain(clicked)} ÷ ${plain(all)} = ${pct(round2(total))}`, ...BOXES.map((b, i) => `${b}: ${plain(clicks[i])} ÷ ${plain(sizes[i])} = ${pct(round2((100 * clicks[i]) / sizes[i]))}`), `Missing: ${plain(sizes[ill])} × ${pct(good)} − ${plain(clicks[ill])} = ${plain(missing)} clicks`, "The same subject gives the usual result elsewhere. So the subject is not the first suspect: in this service, people do not see the message."],
    takeaway: "“Accepted” means that the server took the message. It does not say in which folder it was put. Send one to your own address in each service, and look.",
  };
}

export function inboxSilent(seed) {
  const r = rng("cust.inbox-silent", seed), stop = r.chance(0.5);
  const active = r.step(10000, 20000, 2000), silent = r.step(10000, 20000, 2000), leaves = r.pick([15, 20, 25]);
  const goodSpam = active / 2000, badSpam = stop ? (silent / 1000) * r.pick([6, 7, 8]) : silent / 2000, orders = stop ? r.int(2, 6) : r.int(30, 60);
  const before = (100 * (goodSpam + badSpam)) / (active + silent), after = (100 * goodSpam) / active;
  if ((stop && before < 0.32) || Math.abs(((before * 1000) % 10) - 5) < 0.2) return inboxSilent(seed + 100003);
  return {
    id: `cust.inbox-silent@1-${seed}`,
    raw: { active, silent, goodSpam, badSpam, orders, leaves },
    context: "A large part of the list has not clicked for a year. The boss is proud of a large list, and does not want to lose anybody. You divide the last message in two parts.",
    table: { caption: "The last message", columns: ["Part of the list", "Arrived", "Complaints", "Orders"], rows: [["Clicked during the year", plain(active), plain(goodSpam), plain(orders * 3 + 40)], ["Silent for a year", plain(silent), plain(badSpam), plain(orders)]] },
    data: [{ label: "One order leaves", value: eur(leaves) }],
    question: "What is the rate of complaints for the whole list? And if you write only to those who clicked? How much money do you give up on each message? The limit is 0.3%. What do you do?",
    fields: [percent("before", "Complaints, whole list", before), percent("after", "Complaints, only those who clicked", after), money("lost", "Money given up on each message", orders * leaves), choice("What do you do?", ["Stop writing to the silent part, after one last question", "Go on: there are few complaints, and these people still buy"], stop ? 0 : 1)],
    hints: ["Whole list: all the complaints ÷ all the messages that arrived × 100.", `Money: ${orders} orders × ${eur(leaves)}.`, "Compare the first rate with 0.3%, and look at what the silent part brings."],
    steps: [`Whole list: (${plain(goodSpam)} + ${plain(badSpam)}) ÷ ${plain(active + silent)} = ${pct(round2(before))}`, `Those who clicked: ${plain(goodSpam)} ÷ ${plain(active)} = ${pct(round2(after))}`, `Given up: ${orders} × ${eur(leaves)} = ${eur(orders * leaves)}`, stop ? "The silent part brings almost nothing, and it puts the messages of all the others in danger. Ask once: “Do you still want our news?” Without an answer, stop." : "“Silent” here means “does not click”. Some read, and come back on their own. Nothing is in danger: write to them, less often."],
    takeaway: "A list is not worth its number of lines. It is worth the people who are glad to read you.",
  };
}

// ---- The day the site falls -----------------------------------------------------

const DOWN = cases({ minutes: [30, 45, 60, 90, 120, 150, 180], hour: [8, 12, 16, 20, 24, 40], back: [20, 25, 30, 40, 50] }, (c) => whole((c.minutes / 60) * c.hour) && whole((((c.minutes / 60) * c.hour) * c.back) / 100) && (c.minutes / 60) * c.hour >= 8);
export function incidentCost(seed) {
  const r = rng("exec.incident-cost", seed), { minutes, hour, back } = r.pick(DOWN), leaves = r.pick([18, 20, 24, 30]), ads = r.pick([20, 30, 40, 60]);
  const missed = (minutes / 60) * hour, lost = missed - (missed * back) / 100, spent = (minutes / 60) * ads;
  return {
    id: `exec.incident-cost@1-${seed}`,
    raw: { minutes, hour, back, leaves, ads },
    context: `On Saturday, the payment page did not work for ${minutes} minutes. During this time, the adverts went on bringing people to it. On a normal Saturday, at the same hours, the shop receives ${hour} orders an hour.`,
    data: [{ label: "One order leaves, before the adverts", value: eur(leaves) }, { label: "Adverts, for one hour", value: eur(ads) }, { label: "Customers who came back later and ordered", value: pct(back) }],
    question: "How many orders were not made during the breakdown? After those who came back, how many are really lost? What did the breakdown cost: lost orders, and adverts that sent people to a broken page?",
    fields: [number("missed", "Orders not made at that time", missed), number("lost", "Orders really lost", lost), money("cost", "Cost of the breakdown", lost * leaves + spent)],
    hints: [`${minutes} minutes are ${plain(minutes / 60)} hours.`, `${pct(back)} of these orders were made later: take them away.`, `Cost = lost orders × ${eur(leaves)}, plus ${plain(minutes / 60)} × ${eur(ads)} of adverts.`],
    steps: [`Not made: ${plain(minutes / 60)} × ${hour} = ${plain(missed)} orders`, `Really lost: ${plain(missed)} − ${pct(back)} = ${plain(lost)}`, `Orders: ${plain(lost)} × ${eur(leaves)} = ${eur(lost * leaves)}. Adverts: ${plain(minutes / 60)} × ${eur(ads)} = ${eur(spent)}`, `Cost: ${eur(lost * leaves)} + ${eur(spent)} = ${eur(lost * leaves + spent)}, without the people who will not trust the shop again`],
    takeaway: "Know who can stop the adverts on a Saturday evening. It takes one minute, and it is the first thing to do.",
  };
}

export function incidentMinutes(seed) {
  const r = rng("exec.incident-minutes", seed), promise = r.pick([99, 99.5, 99.9]), allowed = Math.round(432 * (100 - promise) * 10) / 10, kept = r.chance(0.5);
  const times = r.pick([2, 3]), each = [];
  let total;
  do {
    each.length = 0;
    for (let i = 0; i < times; i += 1) each.push(r.int(4, promise === 99.9 ? 60 : promise === 99.5 ? 180 : 300));
    total = each.reduce((a, b) => a + b);
  } while ((total <= allowed) !== kept || Math.abs(total - allowed) < allowed * 0.12 || Math.abs((((total / 432) * 1000) % 10) - 5) < 0.2);
  const real = 100 - total / 432;
  return {
    id: `exec.incident-minutes@1-${seed}`,
    raw: { promise, each },
    context: `The company that hosts the site promises that it works ${pct(promise)} of the time, counted over a month of 30 days. This month, it stopped ${times} times: ${each.map((m) => `${m} minutes`).join(", ")}.`,
    data: [],
    question: "How many minutes of breakdown does this promise allow in a month? During what share of the month did the site work? Is the promise kept?",
    fields: [number("allowed", "Minutes allowed", allowed, 2), percent("real", "Share of the month when it worked", real), choice("Is the promise kept?", ["Yes", "No"], kept ? 0 : 1)],
    hints: ["A month of 30 days has 30 × 24 × 60 = 43,200 minutes.", `The promise leaves ${pct(round2(100 - promise))} for the breakdowns.`, `Breakdowns: ${each.join(" + ")} = ${total} minutes. Worked = 100 − ${total} ÷ 43,200 × 100.`],
    steps: ["30 × 24 × 60 = 43,200 minutes in the month", `Allowed: ${pct(round2(100 - promise))} of 43,200 = ${plain(allowed)} minutes`, `Breakdowns: ${total} minutes, so ${plain(total)} ÷ 43,200 = ${pct(round2(total / 432))}`, `Worked: ${pct(round2(real))} of the time. ${kept ? "The promise is kept, and nothing in it says at which hour the site may stop." : "The promise is not kept. Read the contract: it often gives back a small part of the price, and never the lost orders."}`],
    takeaway: "Each 9 costs much more than the last one: 99% allows more than seven hours a month, 99.9% about 43 minutes. Ask for what your shop needs, and not for the prettiest number.",
  };
}

const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export function incidentClock(seed) {
  const r = rng("exec.incident-clock", seed), slowEyes = r.chance(0.5);
  const alarm = 5, start = r.step(840, 1140, 5);
  let blind, repair, per, saved;
  do {
    blind = slowEyes ? r.step(60, 120, 5) : r.step(10, 20, 5); repair = slowEyes ? r.step(10, 30, 5) : r.step(60, 120, 5); per = r.pick([12, 18, 24, 30]);
    saved = slowEyes ? blind - alarm : repair - 10;
  } while (!whole((saved * per) / 60));
  const all = blind + repair;
  return {
    id: `exec.incident-clock@1-${seed}`,
    raw: { start, blind, repair, per, saved },
    context: `On Monday, the team writes down what happened on Saturday, hour by hour. Nobody looks for a guilty person: they look for the longest wait. The shop receives ${per} orders an hour at that time.`,
    table: { caption: "Saturday", columns: ["Time", "What happened"], rows: [[clock(start), "A new version of the site is put online. The payment page stops working."], [clock(start + blind), slowEyes ? "A customer calls. The team learns that nobody can pay." : "An alarm rings. The team knows that nobody can pay."], [clock(start + all), slowEyes ? "The old version is back. Everything works." : "After many tries, the old version is back. Everything works."]] },
    data: [],
    question: `For how many minutes did nobody know? How many minutes did the repair take, once it was known? ${slowEyes ? `With an alarm that rings after ${alarm} minutes,` : "With a button that puts the old version back in 10 minutes,"} how many orders would have been saved? What do you do first?`,
    fields: [number("blind", "Minutes when nobody knew", blind), number("repair", "Minutes to repair", repair), number("orders", "Orders saved", (saved * per) / 60), choice("What do you do first?", ["An alarm when nobody pays any more", "A quick way back to the old version"], slowEyes ? 0 : 1)],
    hints: ["Second line − first line, in minutes. Then third line − second line.", slowEyes ? `The alarm saves ${blind} − ${alarm} minutes.` : `The button saves ${repair} − 10 minutes.`, `Orders = minutes saved × ${per} ÷ 60.`],
    steps: [`Nobody knew: from ${clock(start)} to ${clock(start + blind)}, ${blind} minutes`, `Repair: from ${clock(start + blind)} to ${clock(start + all)}, ${repair} minutes`, `Saved: ${slowEyes ? `${blind} − ${alarm}` : `${repair} − 10`} = ${saved} minutes, and ${saved} × ${per} ÷ 60 = ${plain((saved * per) / 60)} orders`, slowEyes ? "The repair was quick. The time was lost before it: nobody was looking." : "The alarm did its work. The time was lost after it: nobody knew how to go back."],
    takeaway: "Write one or two actions, each with a name and a date. A list of twenty good ideas repairs nothing.",
  };
}
