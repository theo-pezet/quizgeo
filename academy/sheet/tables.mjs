// What a sheet for tables adds to the formula language (sheet-tables@1):
// texts between quotes, & to join, criteria (SUMIF, COUNTIF…), lookups,
// IFERROR, AND and OR inside IF. A sheet asks for it with `tables: true`;
// every other sheet keeps the published grammar, word for word.
//
// Only pure functions here, on values already read by formula.mjs. Nothing
// is evaluated as code, and a criterion is never turned into a RegExp.

export const TABLE_FUNCTIONS = ["SUMIF", "SUMIFS", "COUNTIF", "COUNTIFS", "AVERAGEIF", "AVERAGEIFS", "COUNT", "COUNTA", "XLOOKUP", "VLOOKUP", "IFERROR", "ABS"];
export const MAX_TEXT = 60;

// Same text, whatever the case, as in spreadsheets. Spaces do count.
export const sameText = (a, b) => a.toLowerCase() === b.toLowerCase();
const asNumber = (t) => {
  const m = /^\s*([+-]?\d+(?:\.\d+)?)(%?)\s*$/.exec(t);
  return m ? Number(m[1]) / (m[2] ? 100 : 1) : null;
};

// `*` stands for any characters, `?` for one. Linear in practice: on a
// mismatch, only the last * is tried again.
export function fits(pattern, text) {
  const [p, t] = [pattern.toLowerCase(), text.toLowerCase()];
  let i = 0, j = 0, star = -1, from = 0;
  while (j < t.length) {
    if (p[i] === "*") [star, from, i] = [i, j, i + 1];
    else if (i < p.length && (p[i] === "?" || p[i] === t[j])) i++, j++;
    else if (star >= 0) [i, j] = [star + 1, ++from];
    else return false;
  }
  while (p[i] === "*") i++;
  return i === p.length;
}

// A criterion, as COUNTIF reads it: 12, "Search", ">=100", "<>Email".
// Returns a test on a cell value (undefined for an empty cell), or a text
// that says why the criterion cannot work.
export function criterion(value) {
  if (typeof value === "number") return (v) => (typeof v === "number" ? v === value : typeof v === "string" && asNumber(v) === value);
  const [, op, rest] = /^(<>|<=|>=|<|>|=)?([^]*)$/.exec(value);
  const n = asNumber(rest);
  if (op && op !== "=" && op !== "<>") {
    if (n === null) return /^\s*\$?[A-Z]\$?\d+\s*$/i.test(rest) ? `Inside quotes, ${rest.trim()} is only text. Join the sign and the cell: "${op}"&${rest.trim()}.` : `A criterion with ${op} needs a number, as in "${op}100".`;
    return (v) => typeof v === "number" && { "<": v < n, "<=": v <= n, ">": v > n, ">=": v >= n }[op];
  }
  const is = n !== null ? criterion(n) : rest === "" ? (v) => v === undefined : (v) => typeof v === "string" && fits(rest, v);
  return op === "<>" ? (v) => !is(v) : is;
}

const equal = (a, b) => (typeof a === "string" && typeof b === "string" ? sameText(a, b) : a === b);

// Position of `value` in a list, or -1.
export const position = (value, list) => list.findIndex((v) => v !== undefined && equal(v, value));

// Position of the last value that does not go past `value`, in a list sorted
// from the smallest to the largest: a price band, a discount tier. Returns
// null when the list is not sorted: a real spreadsheet would answer anything.
export function band(value, list) {
  const filled = list.filter((v) => v !== undefined);
  if (filled.some((v) => typeof v !== typeof value)) return null;
  const rank = (v) => (typeof v === "string" ? v.toLowerCase() : v);
  if (filled.some((v, i) => i && rank(filled[i - 1]) > rank(v))) return null;
  let found = -1;
  list.forEach((v, i) => {
    if (v !== undefined && rank(v) <= rank(value)) found = i;
  });
  return found;
}
