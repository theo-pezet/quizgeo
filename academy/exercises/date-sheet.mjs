// Spreadsheet exercises on dates (sheet-dates@1): days between two dates,
// totals by month across a new year, weekdays and weekends. Expected values
// are computed here with the calendar of JavaScript, in UTC, never with the
// functions of the sheet. The hidden variants move every date.

import { serial } from "../sheet/dates.mjs";
import { build, down, grid, mixed } from "./tables-sheet.mjs";

const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const DAY = 86400000;
const dayOf = (n) => new Date(Date.UTC(1899, 11, 30) + n * DAY);

export function sheetDeliveryDays(seed) {
  return build("sheet.delivery-days", seed, {
    draw: (r, k) => {
      const promised = r.int(3, 6);
      // One order arrives exactly on the last day promised, and one a day later.
      const days = mixed(r, [promised, promised + 1, promised + r.int(2, 6), ...Array.from({ length: 4 }, () => r.int(1, 9))]);
      const start = serial(2026, 1 + ((seed + k * 5) % 11), r.int(18, 26)); // some cross the end of a month
      return { promised, rows: days.map((n, i) => ({ ordered: start + i + r.int(0, 1), days: n })) };
    },
    dates: () => ["B", "C"].flatMap((c) => [2, 3, 4, 5, 6, 7, 8].map((r) => c + r)),
    cells: ({ promised, rows }) => ({ ...grid(["Order", "Ordered", "Delivered", "Days"], rows.map((x, i) => [`#${5201 + i}`, x.ordered, x.ordered + x.days, null])), F1: "Days promised", G1: promised, F3: "Average days", F4: "Late orders", F5: "Late, in %" }),
    expected: ({ promised, rows }) => {
      const late = rows.filter((x) => x.days > promised).length;
      return { ...down("D", 2, 8, (_, i) => rows[i].days), G3: sum(rows.map((x) => x.days)) / rows.length, G4: late, G5: (late / rows.length) * 100 };
    },
    labels: (cell) => (cell[0] === "D" ? `days between the order and the delivery, line ${cell.slice(1)}` : { G3: "average of these days", G4: "orders that took more days than promised", G5: "late orders out of 100" }[cell]),
    context: "The shop promises a delivery time on its product pages. This export says when each order was placed, and when it arrived.",
    question: "Count the days of each delivery in D. Then the average, the number of late orders, and their share in percent. An order that arrives on the last day promised is not late.",
    hints: [
      "For a spreadsheet, a date is a number of days. The later date minus the earlier one gives the days between them.",
      'Late means more than the days promised: COUNTIF with ">" joined to G1. For the share, divide by the number of orders.',
      'D2: =C2-B2   G3: =AVERAGE(D2:D8)   G4: =COUNTIF(D2:D8,">"&G1)   G5: =G4/COUNT(D2:D8)*100',
    ],
    steps: ["D2: =C2-B2, then fill down. It also works from one month to the next", "G3: =AVERAGE(D2:D8)", 'G4: =COUNTIF(D2:D8,">"&G1). With >=, the orders of the last day would be late too', "G5: =G4/COUNT(D2:D8)*100"],
    takeaway: "An average hides the late ones: five days on average can mean two days for most and three weeks for one. Give both figures.",
  });
}

export function sheetMonths(seed) {
  return build("sheet.month-totals", seed, {
    draw: (r, k) => {
      const y = 2025, m = 11 + ((k + seed) % 2); // November or December: the three months cross a new year
      const first = (i) => serial(y, m + i, 1);
      const inside = (i) => first(i) + r.int(1, 26);
      // The first and the last day of a month, on other lines each time.
      const edge = k % 3, days = [first(edge), first(edge + 1) - 1, inside(0), inside(0), inside(1), inside(1), inside(2), inside(2), first(0) - r.int(1, 9), first(3) + r.int(0, 3)];
      return { start: first(0), months: [0, 1, 2, 3].map(first), rows: mixed(r, days).map((day) => ({ day, amount: r.step(20, 400, 5) })) };
    },
    dates: () => [...Array.from({ length: 10 }, (_, i) => "A" + (i + 2)), "D2", "D3", "D4", "D5"],
    cells: ({ start, rows }) => ({ ...grid(["Date", "Amount (€)"], rows.map((x) => [x.day, x.amount])), D1: "Month from", E1: "Revenue (€)", D2: start, C5: "Stop before", D7: "Outside these months" }),
    expected: ({ months, rows }) => {
      const total = (i) => sum(rows.filter((x) => x.day >= months[i] && x.day < months[i + 1]).map((x) => x.amount));
      const three = [0, 1, 2].map(total);
      return { D3: months[1], D4: months[2], D5: months[3], E2: three[0], E3: three[1], E4: three[2], E7: sum(rows.map((x) => x.amount)) - sum(three) };
    },
    labels: (cell) => ({ D3: "first day of the next month", D4: "first day of the month after", D5: "first day after the three months", E2: "revenue of the month that starts in D2", E3: "revenue of the month that starts in D3", E4: "revenue of the month that starts in D4", E7: "amounts of column B that are in none of the three months" })[cell],
    context: "The export is one list of payments, in no order. Your report has one line per month, and the three months go over the new year.",
    question: "Starting from D2, write the first day of the next months in D3 and D4, and in D5 the day where the report stops. Then the revenue of each month in E, and in E7 what is outside the three months.",
    hints: [
      "EDATE(D2,1) gives the same day one month later. Adding 30 or 31 does not work for every month.",
      'A month starts on its first day, included, and stops before the first day of the next one: ">="&D2 and "<"&D3, both in SUMIFS.',
      'D3: =EDATE(D2,1)   E2: =SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D2,$A$2:$A$11,"<"&D3)   E7: =SUM(B2:B11)-SUM(E2:E4)',
    ],
    steps: ["D3: =EDATE(D2,1), then fill down to D5", 'E2: =SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D2,$A$2:$A$11,"<"&D3), then fill down to E4', "E7: =SUM(B2:B11)-SUM(E2:E4). These payments belong to other months: they are not lost, they are said"],
    takeaway: "First day included, first day of the next month excluded: no payment is counted twice, and none is forgotten, whatever the length of the month.",
  });
}

export function sheetWeekdays(seed) {
  return build("sheet.weekdays", seed, {
    draw: (r, k) => {
      const start = serial(2026, 3, 2) + ((seed * 7 + k * 3) % 200); // another weekday in each variant
      return { start, revenue: Array.from({ length: 14 }, (_, i) => (([0, 6].includes(dayOf(start + i).getUTCDay()) ? 700 : 400) + r.step(0, 200, 10))) };
    },
    dates: () => Array.from({ length: 14 }, (_, i) => "A" + (i + 2)),
    cells: ({ start, revenue }) => ({ ...grid(["Date", "Revenue (€)", "Day of the week"], revenue.map((x, i) => [start + i, x, null])), E1: "On average (€)", E2: "Monday to Friday", E3: "Weekend", E5: "Last day, against the day before (%)", E6: "Last day, against the same day a week before (%)" }),
    expected: ({ start, revenue }) => {
      const day = (i) => dayOf(start + i).getUTCDay() || 7, mean = (xs) => sum(xs) / xs.length;
      return {
        ...down("C", 2, 15, (_, i) => day(i)),
        F2: mean(revenue.filter((_, i) => day(i) < 6)), F3: mean(revenue.filter((_, i) => day(i) > 5)),
        F5: (revenue[13] / revenue[12] - 1) * 100, F6: (revenue[13] / revenue[6] - 1) * 100,
      };
    },
    labels: (cell) => (cell[0] === "C" ? `day of the week of line ${cell.slice(1)}: 1 for Monday, 7 for Sunday` : { F2: "average revenue of a day from Monday to Friday", F3: "average revenue of a Saturday or a Sunday", F5: "change from line 14 to line 15, in percent", F6: "change from line 8 to line 15, in percent" }[cell]),
    context: "Two weeks of revenue, one line per day. This shop sells more on Saturdays and Sundays.",
    question: "Give each date its day of the week, with 1 for Monday. Then compare the days from Monday to Friday with the weekend, and the last day in two ways.",
    hints: [
      "WEEKDAY(A2,2) gives 1 for Monday and 7 for Sunday. Without the 2, the week starts on Sunday.",
      'Saturday is 6 and Sunday 7: AVERAGEIF on column C with "<6", then with ">5". A change is new ÷ old − 1.',
      'C2: =WEEKDAY(A2,2)   F2: =AVERAGEIF(C2:C15,"<6",B2:B15)   F3: =AVERAGEIF(C2:C15,">5",B2:B15)   F5: =(B15/B14-1)*100   F6: =(B15/B8-1)*100',
    ],
    steps: ["C2: =WEEKDAY(A2,2), then fill down", 'F2: =AVERAGEIF(C2:C15,"<6",B2:B15)   F3: =AVERAGEIF(C2:C15,">5",B2:B15)', "F5: =(B15/B14-1)*100   F6: =(B15/B8-1)*100", "Look at F5 and F6 together. The first one mixes two different days of the week; the second one compares like with like."],
    takeaway: "Compare a day with the same day of another week. Sales that “fall” every Monday are only the end of the weekend.",
  });
}

export const DATE_SOLUTIONS = {
  "sheet.delivery-days": { ...down("D", 2, 8, (r) => `=C${r}-B${r}`), G3: "=AVERAGE(D2:D8)", G4: '=COUNTIF(D2:D8,">"&G1)', G5: "=G4/COUNT(D2:D8)*100" },
  "sheet.month-totals": { ...down("D", 3, 5, (r) => `=EDATE(D${r - 1},1)`), ...down("E", 2, 4, (r) => `=SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D${r},$A$2:$A$11,"<"&D${r + 1})`), E7: "=SUM(B2:B11)-SUM(E2:E4)" },
  "sheet.weekdays": { ...down("C", 2, 15, (r) => `=WEEKDAY(A${r},2)`), F2: '=AVERAGEIF(C2:C15,"<6",B2:B15)', F3: '=AVERAGEIF(C2:C15,">5",B2:B15)', F5: "=(B15/B14-1)*100", F6: "=(B15/B8-1)*100" },
};
