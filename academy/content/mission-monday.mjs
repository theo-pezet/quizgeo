// Mission — The Monday report. A raw export, a dashboard that says “revenue has
// doubled”, and a report to write from the sheet: clean, compare two weeks,
// split by channel, then read. No code, only spreadsheet formulas.
// Every figure is found again independently in monday-mission.test.mjs.
import { serial } from "../sheet/dates.mjs";
import { build, down, grid, mixed } from "../exercises/tables-sheet.mjs";

const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const n0 = (x) => Math.round(x).toLocaleString("en-GB");
const eur = (x) => (x < 0 ? "−€" : "€") + n0(Math.abs(x));
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const CHANNELS = ["search", "email", "social"];

// ---------- The export ----------
const MONDAY = serial(2026, 4, 27);
const row = (order, day, channel, typed, status, amount) => ({ order: "#" + order, day: MONDAY + day, channel, typed, status, amount });
export const EXPORT = Object.freeze([
  row(701, 0, "search", "search", "paid", 120), row(702, 1, "email", "Email", "paid", 90), row(703, 2, "social", " social", "paid", 60),
  row(704, 3, "search", "SEARCH", "paid", 150), row(705, 4, "email", "email", "paid", 110), row(706, 5, "search", "Search ", "paid", 80),
  row(707, 6, "email", "email", "refunded", 70), row(708, 7, "search", "search", "paid", 90), row(709, 8, "email", "EMAIL", "paid", 95),
  row(710, 9, "search", "search", "paid", 400), row(710, 9, "search", "search", "paid", 400), row(711, 10, "social", "social ", "paid", 50),
  row(712, 11, "search", "search", "refunded", 130), row(713, 12, "email", " Email", "paid", 105), row(714, 13, "social", "Social", "paid", 60),
  row(715, 14, "search", "search", "paid", 75),
]);
const counted = (rows) => rows.map((x, i) => (x.status === "paid" && rows.findIndex((y) => y.order === x.order) === i ? x.amount : 0));
const KEPT = EXPORT.filter((_, i) => counted(EXPORT)[i] > 0);
const weekOf = (rows, start, w) => rows.filter((x) => x.day >= start + 7 * w && x.day < start + 7 * (w + 1));
const total = (rows) => sum(rows.map((x) => x.amount));
const LAST = weekOf(KEPT, MONDAY, 0), THIS = weekOf(KEPT, MONDAY, 1), BIG = KEPT.reduce((a, b) => (b.amount > a.amount ? b : a));
const raw = [total(weekOf(EXPORT, MONDAY, 0)), total(EXPORT.filter((x) => x.day >= MONDAY + 7))];
const last = total(LAST), now = total(THIS), small = now - BIG.amount, pct = (a, b) => r2((a / b - 1) * 100);
export const FACTS = Object.freeze({ raw, last, now, small, big: BIG.amount, change: pct(now, last), without: pct(small, last) });
const signed = (x) => (x < 0 ? "−" : "+") + n0(Math.abs(x)) + "%";
const by = (rows, channel) => total(rows.filter((x) => x.channel === channel));

// ---------- Hidden variants: other figures, other places for each trap ----------
const HANDS = [(w) => w, (w) => ` ${w}`, (w) => `${w} `, (w) => w.toUpperCase(), (w) => w[0].toUpperCase() + w.slice(1), (w) => ` ${w.toUpperCase()} `];
function otherExport(r, k) {
  const start = MONDAY + 7 * r.int(-9, 30), first = r.int(200, 900);
  const list = Array.from({ length: 15 }, (_, i) => {
    const channel = CHANNELS[(i + k) % 3];
    return { order: "#" + (first + i), day: start + i, channel, typed: HANDS[(i + k) % HANDS.length](channel), status: [k % 15, (k * 4 + 7) % 15].includes(i) ? "refunded" : "paid", amount: r.step(40, 300, 5) };
  });
  // Two different orders of the same amount are two orders.
  const twin = (k * 2 + 1) % 15, copy = (k + 2) % 15;
  list[(twin + 1) % 15].amount = list[twin].amount;
  const status = k % 3 ? "paid" : list[copy].status;
  list[copy] = { ...list[copy], status };
  return { start, rows: mixed(r, [...list, { ...list[copy] }]) };
}
// The clean list of steps 2 and 3: the first and the last day of a week are always there.
function otherKept(r, k) {
  const start = MONDAY + 7 * r.int(-9, 30), days = [0, 6, 7, 13, 14, -1 + 16 * (k % 2), ...Array.from({ length: 7 }, (_, i) => (i % 2) * 7 + r.int(0, 6))];
  return { start, rows: mixed(r, days).map((day, i) => ({ order: "#" + (400 + i), day: start + day, channel: CHANNELS[(i + k) % 3], amount: r.step(40, 300, 5) })) };
}

const sheetStep = (id, spec) => ({ ...build("mission.monday." + id, 1, spec), id: `mission.monday.${id}@1` });
const ROWS = EXPORT.length + 1, KROWS = KEPT.length + 1;

export const STEPS = {
  "mission.monday.clean@1": () =>
    sheetStep("clean", {
      texts: true,
      dates: () => EXPORT.map((_, i) => "B" + (i + 2)),
      draw: (r, k) => (k ? otherExport(r, k) : { rows: EXPORT }),
      cells: ({ rows }) => ({ ...grid(["Order", "Date", "Channel", "Status", "Amount (€)", "Channel, clean", "To count (€)"], rows.map((x) => [x.order, x.day, x.typed, x.status, x.amount, null, null])), I2: "All the export (€)", I3: "To count (€)", I4: "Taken out (€)" }),
      expected: ({ rows }) => {
        const keep = counted(rows);
        return { ...down("F", 2, ROWS, (_, i) => rows[i].channel), ...down("G", 2, ROWS, (_, i) => keep[i]), J2: total(rows), J3: sum(keep), J4: total(rows) - sum(keep) };
      },
      labels: (cell) => (cell[0] === "F" ? `the channel of line ${cell.slice(1)}, in small letters, with no space around it` : cell[0] === "G" ? `the amount of line ${cell.slice(1)} if it counts, 0 if not` : { J2: "total of column E", J3: "total of column G", J4: "what the cleaning took out" }[cell]),
      context: "The export of the shop, as it came on Monday morning. The dashboard adds up column E, and nothing else.",
      question: "Write the clean channel in F. In G, write the amount when it counts, and 0 when it does not: a refunded order does not count, and an order exported twice counts only the first time. Then the three totals.",
      hints: [
        "F: TRIM takes the spaces away, LOWER writes in small letters. G needs two conditions, one IF inside the other: the status, then “is it the first time I see this order?”.",
        "COUNTIF($A$2:A2,A2) counts the order from the top down to this line. The first time it gives 1, the second time 2.",
        'F2: =LOWER(TRIM(C2))   G2: =IF(D2="paid",IF(COUNTIF($A$2:A2,A2)=1,E2,0),0)   J2: =SUM(E2:E17)   J3: =SUM(G2:G17)   J4: =J2-J3',
      ],
      steps: [
        "F2: =LOWER(TRIM(C2)), then fill down",
        'G2: =IF(D2="paid",IF(COUNTIF($A$2:A2,A2)=1,E2,0),0), then fill down. Only the first $A$2 has its $: the range grows with each line',
        `#707 and #712 were refunded, and #710 is there twice. ${eur(raw[0] + raw[1] - total(KEPT))} of the ${eur(raw[0] + raw[1])} do not count`,
        "The lines stay in the export, with a 0. Anyone can see what was taken out, and why.",
      ],
      takeaway: "Never delete a line. Give it a 0 in a new column, and show the total you took out. It is the first thing people ask.",
    }),
  "mission.monday.weeks@1": () =>
    sheetStep("weeks", {
      dates: () => [...KEPT.map((_, i) => "B" + (i + 2)), "E2", "E3", "E4"],
      draw: (r, k) => (k ? otherKept(r, k) : { start: MONDAY, rows: KEPT }),
      cells: ({ start, rows }) => ({ ...grid(["Order", "Date", "Amount (€)"], rows.map((x) => [x.order, x.day, x.amount])), E1: "Week from", F1: "Revenue (€)", G1: "Orders", H1: "Per order (€)", E2: start, D4: "Stop before", E6: "Change (%)", E7: "In no week (€)" }),
      expected: ({ start, rows }) => {
        const weeks = [0, 1].map((w) => weekOf(rows, start, w)), [a, b] = weeks.map(total);
        return { E3: start + 7, E4: start + 14, F2: a, F3: b, G2: weeks[0].length, G3: weeks[1].length, H2: a / weeks[0].length, H3: b / weeks[1].length, F6: (b / a - 1) * 100, F7: total(rows) - a - b };
      },
      labels: (cell) => ({ E3: "Monday of the second week", E4: "the Monday after it", F2: "revenue of the first week", F3: "revenue of the second week", G2: "orders of the first week", G3: "orders of the second week", H2: "revenue per order, first week", H3: "revenue per order, second week", F6: "change of the revenue from the first to the second week", F7: "amounts that are in neither week" })[cell],
      context: `Only the ${KEPT.length} orders that count are left. The dashboard compares ${eur(raw[0])} with ${eur(raw[1])} and writes “${signed(pct(raw[1], raw[0]))}”. It takes everything since Monday 4 May, up to this morning.`,
      question: "Write the two other Mondays in E. Then the revenue, the number of orders and the revenue per order of each week. Finish with the change, and the amounts that are in no week.",
      hints: [
        "A week later is 7 days more: =E2+7. A week starts on its Monday, included, and stops before the next one.",
        'SUMIFS adds up with two conditions, COUNTIFS counts with the same two: ">="&E2 and "<"&E3.',
        `F2: =SUMIFS($C$2:$C$${KROWS},$B$2:$B$${KROWS},">="&E2,$B$2:$B$${KROWS},"<"&E3)   G2: =COUNTIFS($B$2:$B$${KROWS},">="&E2,$B$2:$B$${KROWS},"<"&E3)   H2: =F2/G2   F6: =(F3/F2-1)*100   F7: =SUM(C2:C${KROWS})-F2-F3`,
      ],
      steps: [
        "E3: =E2+7, then fill down to E4",
        `F2: =SUMIFS($C$2:$C$${KROWS},$B$2:$B$${KROWS},">="&E2,$B$2:$B$${KROWS},"<"&E3), then fill down to F3`,
        `G2: =COUNTIFS($B$2:$B$${KROWS},">="&E2,$B$2:$B$${KROWS},"<"&E3), then fill down   H2: =F2/G2`,
        `F6: =(F3/F2-1)*100 gives ${FACTS.change.toFixed(1)}%: revenue is up, and it has not doubled`,
        `F7: =SUM(C2:C${KROWS})-F2-F3. The order of this morning belongs to the next report. The two weeks have ${LAST.length} orders each: only the size of the orders changed`,
      ],
      takeaway: "Two full weeks, from Monday to Sunday. An export made this morning always holds a piece of the next week.",
    }),
  "mission.monday.channels@1": () =>
    sheetStep("channels", {
      dates: () => [...KEPT.flatMap((_, i) => ["A" + (i + 2), "D" + (i + 2)]), "G1", "H1"],
      draw: (r, k) => (k ? otherKept(r, k) : { start: MONDAY, rows: KEPT }),
      cells: ({ start, rows }) => ({ ...grid(["Date", "Channel", "Amount (€)", "Monday of its week"], rows.map((x) => [x.day, x.channel, x.amount, null])), F1: "Week from", G1: start, H1: start + 7, I1: "Change (€)", ...down("F", 2, 4, (_, i) => CHANNELS[i]), F5: "Total" }),
      expected: ({ start, rows }) => {
        const of = (c, w) => by(weekOf(rows, start, w), c), a = CHANNELS.map((c) => of(c, 0)), b = CHANNELS.map((c) => of(c, 1));
        return { ...down("D", 2, KROWS, (_, i) => rows[i].day - ((((rows[i].day - MONDAY) % 7) + 7) % 7)), ...down("G", 2, 4, (_, i) => a[i]), G5: sum(a), ...down("H", 2, 4, (_, i) => b[i]), H5: sum(b), ...down("I", 2, 4, (_, i) => b[i] - a[i]), I5: sum(b) - sum(a) };
      },
      labels: (cell, d) => {
        const line = Number(cell.slice(1));
        if (cell[0] === "D") return `the Monday of the week of line ${line}`;
        const who = line === 5 ? "all channels" : CHANNELS[line - 2];
        return cell[0] === "I" ? `${who}: second week minus first week` : `${who}, ${cell[0] === "G" ? "first" : "second"} week`;
      },
      context: "The same orders, with their clean channel. To put each order in its week, give it the date of the Monday that starts this week.",
      question: "Write the Monday of each order in D. Then fill the table: revenue by channel and by week, the totals, and the change in euros.",
      hints: [
        "WEEKDAY(A2,2) gives 1 for a Monday and 7 for a Sunday. A Monday must lose 0 days, a Sunday 6.",
        "G2 adds up the amounts with two conditions: the channel in F2, and the Monday in G1. Fix F with $F2 and line 1 with G$1, and the same formula fills the table.",
        `D2: =A2-WEEKDAY(A2,2)+1   G2: =SUMIFS($C$2:$C$${KROWS},$B$2:$B$${KROWS},$F2,$D$2:$D$${KROWS},G$1)   G5: =SUM(G2:G4)   I2: =H2-G2`,
      ],
      steps: [
        "D2: =A2-WEEKDAY(A2,2)+1, then fill down",
        `G2: =SUMIFS($C$2:$C$${KROWS},$B$2:$B$${KROWS},$F2,$D$2:$D$${KROWS},G$1), then fill right and down`,
        "G5: =SUM(G2:G4), H5: =SUM(H2:H4)   I2: =H2-G2, then fill down to I5",
        `The totals are those of step 2: ${eur(last)} and ${eur(now)}. If they were not, a channel would be missing from the table`,
        `Search goes from ${eur(by(LAST, "search"))} to ${eur(by(THIS, "search"))}, email stays at ${eur(by(THIS, "email"))}, and social goes from ${eur(by(LAST, "social"))} to ${eur(by(THIS, "social"))}.`,
      ],
      takeaway: "Build each total twice, by two ways. When the table by channel and the table by week agree, you can send it.",
    }),
  "mission.monday.read@1": () => ({
    data: [],
    raw: {},
    id: "mission.monday.read@1",
    context: `Search brought ${eur(by(THIS, "search") - by(LAST, "search"))} more than the week before. You look at its orders. One of them, ${BIG.order}, is ${eur(BIG.amount)}: a hotel bought lamps for its ten rooms. The largest order of the week before was ${eur(Math.max(...LAST.map((x) => x.amount)))}.`,
    table: {
      caption: "The two weeks, after cleaning",
      columns: ["Week from", "Revenue", "Orders", "Largest order"],
      rows: [["27 April", eur(last), String(LAST.length), eur(Math.max(...LAST.map((x) => x.amount)))], ["4 May", eur(now), String(THIS.length), eur(BIG.amount)]],
    },
    question: "Take the order of the hotel out. What is left of this week? How does it compare with the week before? Which share of the week did this one order make?",
    fields: [
      { key: "small", label: "This week without the hotel (€)", unit: "€", expected: small, decimals: 2 },
      { key: "change", label: "Change against the week before, without the hotel (%)", unit: "%", expected: FACTS.without, decimals: 2 },
      { key: "share", label: "Share of the hotel in this week (%)", unit: "%", expected: r2((100 * BIG.amount) / now), decimals: 2 },
      { key: "choice", type: "choice", label: "What can you tell the owner?", options: ["Search is growing, so its budget should go up next week", "The other customers are leaving, and this is an alarm", "One order made the week: too early to see a trend", "The report is wrong, because it shows a large order"], expected: 2 },
    ],
    hints: [`This week is ${eur(now)}. Take away ${eur(BIG.amount)}.`, `Change = new ÷ old − 1. The old one is ${eur(last)}, and the result can be negative.`, `Share = ${eur(BIG.amount)} ÷ ${eur(now)}, and not ÷ ${eur(last)}.`],
    steps: [
      `Without the hotel: ${eur(now)} − ${eur(BIG.amount)} = ${eur(small)}`,
      `Against the week before: ${n0(small)} ÷ ${n0(last)} − 1 = ${FACTS.without}%`,
      `The hotel: ${n0(BIG.amount)} ÷ ${n0(now)} = ${r2((100 * BIG.amount) / now)}% of the week`,
      `So the week is up by ${n0(FACTS.change)}% with this order, and down by ${n0(-FACTS.without)}% without it. Both are true, and the owner needs both`,
      `With ${THIS.length} orders in a week, one order more or less changes the picture. Look at four weeks before you speak of a trend.`,
    ],
    takeaway: "When a total moves, look for the line that moved it. One order, one day or one customer is often the whole story.",
  }),
};

export const SOLUTIONS = {
  clean: { ...down("F", 2, ROWS, (r) => `=LOWER(TRIM(C${r}))`), ...down("G", 2, ROWS, (r) => `=IF(D${r}="paid",IF(COUNTIF($A$2:A${r},A${r})=1,E${r},0),0)`), J2: `=SUM(E2:E${ROWS})`, J3: `=SUM(G2:G${ROWS})`, J4: "=J2-J3" },
  weeks: {
    E3: "=E2+7", E4: "=E3+7",
    ...down("F", 2, 3, (r) => `=SUMIFS($C$2:$C$${KROWS},$B$2:$B$${KROWS},">="&E${r},$B$2:$B$${KROWS},"<"&E${r + 1})`),
    ...down("G", 2, 3, (r) => `=COUNTIFS($B$2:$B$${KROWS},">="&E${r},$B$2:$B$${KROWS},"<"&E${r + 1})`),
    H2: "=F2/G2", H3: "=F3/G3", F6: "=(F3/F2-1)*100", F7: `=SUM(C2:C${KROWS})-F2-F3`,
  },
  channels: {
    ...down("D", 2, KROWS, (r) => `=A${r}-WEEKDAY(A${r},2)+1`),
    ...Object.assign({}, ...["G", "H"].map((c) => ({ ...down(c, 2, 4, (r) => `=SUMIFS($C$2:$C$${KROWS},$B$2:$B$${KROWS},$F${r},$D$2:$D$${KROWS},${c}$1)`), [c + 5]: `=SUM(${c}2:${c}4)` }))),
    ...down("I", 2, 5, (r) => `=H${r}-G${r}`),
  },
};

const step = (id, level, title, skillOf) => ({ id, level, title, generator: { id: "mission.monday." + id, version: 1 }, skillOf });
const all = (cells, skill) => Object.fromEntries(cells.map((c) => [c, skill]));
const lines = (col, from, to) => Object.keys(down(col, from, to, () => ""));
const TEXT = "analytics.text-cleaning.apply", CHECK = "analytics.table-checks.apply", DATE = "analytics.sheet-dates.apply", TOTAL = "analytics.table-totals.apply", REPORT = "analytics.table-report.apply", PERCENT = "math.percentage.apply";

export const MISSIONS = [
  {
    id: "mission.monday",
    kind: "mission",
    chapter: "business",
    title: "Mission: The Monday report",
    summary: "The dashboard says that revenue has doubled in a week. You have the raw export: clean it, compare two real weeks, split them by channel, then tell the owner what happened.",
    minutes: 60,
    keywords: "weekly report dashboard excel google sheets spreadsheet raw export csv duplicates refunds channels reporting",
    prerequisites: ["fin.sheet-text", "fin.sheet-dates", "fin.sheet-report"],
    brief: [
      `Harbor & Pine is a fictional shop. It is Monday 11 May 2026. The dashboard writes in large green letters: “Revenue: ${signed(pct(raw[1], raw[0]))}”. The owner is delighted, and already wants to spend more on search adverts.`,
      "The meeting is this morning. You receive the export of the orders, just as the shop made it: names typed by hand, refunds, and an order that is there twice.",
      "Steps 1 to 3 are three sheets: clean the list, compare the weeks, split them by channel. Step 4 reads the result. Then you write to the owner. You only need spreadsheet formulas.",
    ],
    dossier: {
      caption: "What you know",
      columns: ["Fact", "Value"],
      rows: [["This week", "Monday 4 May to Sunday 10 May"], ["The week before", "Monday 27 April to Sunday 3 May"], ["Export made on", "Monday 11 May, in the morning"], ["The dashboard, this week", eur(raw[1])], ["The dashboard, week before", eur(raw[0])], ["A refunded order", "Does not count"], ["Same order number twice", "One order, exported twice"]],
    },
    exercises: [
      step("clean", 1, "Clean the export", { ...all(lines("F", 2, ROWS), TEXT), ...all([...lines("G", 2, ROWS), "J2", "J3", "J4"], CHECK) }),
      step("weeks", 2, "Two real weeks", { E3: DATE, E4: DATE, F2: DATE, F3: DATE, G2: DATE, G3: DATE, H2: REPORT, H3: REPORT, F6: PERCENT, F7: CHECK }),
      step("channels", 3, "Where does it come from?", { ...all(lines("D", 2, KROWS), DATE), ...all([...lines("G", 2, 4), ...lines("H", 2, 4)], TOTAL), ...all(["G5", "H5", "I2", "I3", "I4", "I5"], REPORT) }),
      step("read", 4, "What moved the total?", { small: REPORT, change: PERCENT, share: PERCENT, choice: "analytics.table-report.interpret" }),
    ],
    recommendation: {
      prompt: [
        "Has revenue doubled? Answer first, with the right figures.",
        "Why does the dashboard say something else?",
        "What made the week, and what does the rest look like?",
        "The owner wants to spend more on search adverts. What do you propose?",
      ],
      limit: 180,
      criteria: [
        "Answers the owner's question in the first sentence.",
        "Gives the two revenues and names the two weeks.",
        "Explains the gap with the dashboard: refunds, a double line, this morning's order.",
        "Says that one order made half of the week.",
        "Gives the result without this order too.",
        "Does not speak of a trend after one week.",
        "Proposes something to do, or to look at, before spending more.",
        "Blames nobody, and does not hide the good news.",
      ],
      modelAnswer: [
        `No, revenue has not doubled, but the week was good: ${eur(now)} from 4 to 10 May, against ${eur(last)} the week before. That is ${n0(FACTS.change)}% more.`,
        `The dashboard shows ${eur(raw[1])}, because it adds up every line of the export. It counts a refund, an order that is there twice, and the first order of this morning.`,
        `One order made half of the week: a hotel bought lamps for ${eur(BIG.amount)}. Without it, we are at ${eur(small)}, ${n0(-FACTS.without)}% below the week before. With so few orders, one week does not show a trend.`,
        "This order came from search, so search looks strong. I would not raise its budget yet. I propose to call the hotel, and to ask how they found us and if they know other hotels.",
        "Next Monday I will show four full weeks, with large orders on their own line. I will also ask for the dashboard to leave out refunds and double lines.",
      ],
      alternatives: [
        "Raise the search budget by a small amount for two weeks, on words that hotels would type, and watch the orders.",
        "Show the middle order of each week next to the total: one large order does not move it much.",
        "Keep the dashboard, and write under it what it counts. It is quicker than changing the tool.",
      ],
    },
    professional: "A dashboard adds up what it receives. Your work is to know what is in the list, and to say in one sentence what moved.",
  },
];
