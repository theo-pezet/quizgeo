// What a sheet for dates adds (sheet-dates@1): a date is a number of days, and
// a few functions read it. A sheet asks for it with `tables: true` and
// `dates: true`; it can also use the text functions. See TABLES.md.
//
// Day 1 is 31 December 1899, as in Excel, Google Sheets and LibreOffice from
// March 1900 on. Everything is computed in UTC: no time zone, no clock.

const DAY = 86400000, ZERO = Date.UTC(1899, 11, 30);
export const DATE_FUNCTIONS = ["DATE", "YEAR", "MONTH", "DAY", "WEEKDAY", "ISOWEEKNUM", "EDATE", "EOMONTH"];
const SHAPE = { DATE: [3, 3, "DATE(year, month, day)"], YEAR: [1, 1, "YEAR(date)"], MONTH: [1, 1, "MONTH(date)"], DAY: [1, 1, "DAY(date)"], WEEKDAY: [1, 2, "WEEKDAY(date, 2)"], ISOWEEKNUM: [1, 1, "ISOWEEKNUM(date)"], EDATE: [2, 2, "EDATE(date, how many months)"], EOMONTH: [2, 2, "EOMONTH(date, how many months)"] };
const FIRST = 61, LAST = 109574; // 1 March 1900 to 31 December 2199

export const serial = (year, month, day) => Math.round((Date.UTC(year, month - 1, day) - ZERO) / DAY);
const parts = (n) => {
  const d = new Date(ZERO + Math.floor(n) * DAY);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() };
};
export const isDay = (n) => typeof n === "number" && n >= FIRST && n < LAST + 1;
// 46146 -> "2026-05-04": the same order everywhere, and never read as April 5.
export const dateText = (n) => {
  const { y, m, d } = parts(n);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};
const refuse = (message) => ({ code: "#VALUE!", message });

// `values`: numbers or texts. Gives a number, or { code, message }.
export function dateCall(name, values) {
  const [least, most, shape] = SHAPE[name];
  if (values.length < least || values.length > most) return refuse(`Write ${shape}.`);
  for (const [i, v] of values.entries()) if (typeof v !== "number") return refuse(v === "" ? `Part ${i + 1} of ${name} is an empty cell.` : `Part ${i + 1} of ${name} is a number or a date, not the text “${v}”: ${shape}.`);
  const args = values.map(Math.floor);
  if (name === "DATE") {
    const [y, m, d] = args;
    if (y < 1901 || y > 2199) return refuse("Write the year with its four digits: DATE(2026, 5, 4).");
    const n = serial(y, m, d); // month 13 is January of the next year
    return isDay(n) ? n : refuse("This date is out of the calendar of the sheet.");
  }
  const [n, by] = args;
  if (!isDay(n)) return refuse(n === 0 ? `${name} got an empty cell, or 0.` : `${n} is not a date. ${name} reads a date: ${shape}.`);
  const { y, m, d, w } = parts(n);
  switch (name) {
    case "YEAR":
      return y;
    case "MONTH":
      return m;
    case "DAY":
      return d;
    case "WEEKDAY":
      if (![undefined, 1, 2, 3].includes(by)) return refuse("The second part of WEEKDAY is 2: Monday is then 1, and Sunday 7.");
      return by === 2 ? w || 7 : by === 3 ? (w + 6) % 7 : w + 1;
    case "ISOWEEKNUM": {
      const thursday = n + 4 - (w || 7);
      return Math.floor((thursday - serial(parts(thursday).y, 1, 1)) / 7) + 1;
    }
    default: {
      // 31 January plus one month is the last day of February.
      const end = serial(y, m + by + 1, 0), out = name === "EOMONTH" ? end : Math.min(serial(y, m + by, d), end);
      return isDay(out) ? out : refuse("This date is out of the calendar of the sheet.");
    }
  }
}

// ---------- Advice (see repair.mjs) ----------
export function dateRepair(tokens, { works, cells }) {
  const put = (i, n, ...added) => "=" + [...tokens.slice(0, i), ...added, ...tokens.slice(i + n)].join("");
  for (const [i, t] of tokens.entries()) {
    if (/^WEEKDAY$/i.test(t) && tokens[i + 1] === "(") {
      const end = tokens.indexOf(")", i);
      if (end > 0 && tokens[end - 2] !== "," && works(put(end, 0, ",", "2"))) return "Without a second part, WEEKDAY starts on Sunday. WEEKDAY(…, 2) counts from Monday, 1, to Sunday, 7.";
      if (end > 0 && tokens[end - 2] === "," && works(put(end - 1, 1, "2"))) return "The second part of WEEKDAY says where the week starts. With 2, Monday is 1 and Sunday is 7.";
    }
    // "+30" for a month.
    if (t === "+" && /^(28|29|30|31)$/.test(tokens[i + 1] ?? "") && /^\$?[A-Z]\$?\d+$/i.test(tokens[i - 1] ?? "") && works(put(i - 1, 3, "EDATE", "(", tokens[i - 1], ",", "1", ")")))
      return `A month has 28, 29, 30 or 31 days. EDATE(${tokens[i - 1]},1) gives the same day of the next month.`;
    if (/^(EDATE|EOMONTH)$/i.test(t)) {
      const other = t.toUpperCase() === "EDATE" ? "EOMONTH" : "EDATE";
      if (works(put(i, 1, other))) return other === "EDATE" ? "EOMONTH gives the last day of a month. EDATE gives the same day in another month." : "EDATE gives the same day in another month. EOMONTH gives the last day.";
    }
  }
  const source = tokens.join("").toUpperCase().replaceAll("$", "");
  // DAY(C2)-DAY(B2): right only inside one month.
  if (/\bDAY\(/.test(source) && works("=" + source.replace(/\bDAY\(([A-Z]\d+)\)/g, "$1"))) return "DAY only gives the number of the day in its month: from 28 to 3, it goes wrong. Subtract the dates themselves.";
  const month = /^MONTH\(([A-Z]\d+)\)\+1$/.exec(source)?.[1];
  if (month && works(`=EDATE(${month},1)`)) return `This is the number of a month, not a date. EDATE(${month},1) gives a date.`;
  for (const [i, t] of tokens.entries())
    if (/^COUNTIF$/i.test(t) && tokens[i + 5] === "," && tokens[i + 7] === ")") for (const sign of [">", ">=", "<", "<="]) if (works(put(i + 6, 1, `"${sign}"`, "&", tokens[i + 6]))) return `${tokens[i + 6]} alone counts the cells equal to it. With a comparison: "${sign}"&${tokens[i + 6]}.`;
  if (/^[A-Z]\d+$/.test(source)) for (const cell of cells) if (works(`=${source}-${cell}`)) return `${source} is only one of the two dates. Subtract ${cell} from it.`;
  // Everything after a date, when the week or the month must also stop.
  const open = /^SUMIF\((\$?[A-Z]\$?\d+:\$?[A-Z]\$?\d+),(">=?")&(\$?[A-Z]\$?)(\d+),([^,()]+)\)$/i.exec(tokens.join(""));
  if (open) {
    const [, list, sign, column, line, amounts] = open, next = column + (Number(line) + 1);
    if (works(`=SUMIFS(${amounts},${list},${sign}&${column}${line},${list},"<"&${next})`)) return `This adds up everything after the first day. It must also stop: SUMIFS takes a second condition, "<"&${next}.`;
  }
  if (/^WEEKDAY\(/.test(source)) for (const cell of cells) if (works(`=${cell}-${source}+1`)) return `This is a number from 1 to 7, not a date. Take it away from the date to go back to Sunday, then add 1: ${cell}-${source}+1.`;
  if (works(`=${tokens.join("")}+1`)) return "This is one day too early.";
  if (works(`=${tokens.join("")}-1`)) return "This is one day too many. From Monday to Tuesday, there is one day.";
  return null;
}
