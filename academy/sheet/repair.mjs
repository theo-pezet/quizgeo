// Says where a readable formula goes wrong. Nothing is guessed: each small
// repair is tried, and its advice is given only when the repaired formula is
// right on the figures shown and on the hidden variants (`isRight`).

import { isError, parse, shiftFormula } from "./formula.mjs";
import { textRepair } from "./text-repair.mjs";
import { dateRepair } from "./dates.mjs";

const TOKEN = /"[^"]*"|\$?[A-Z]\$?\d+(?![\d(])|[A-Z]+|\d+(?:\.\d+)?%?|<>|<=|>=|\S/gi;
const isCell = (t) => /^\$?[A-Z]\$?\d+$/i.test(t ?? "");
const plain = (t) => t.replace(/\$/g, "").toUpperCase();
const hold = (cell) => `$${cell[0]}$${cell.slice(1)}`;
const MAX_TRIES = 700;

const SIGN = { "+": "+", "-": "− (-)", "*": "× (*)", "/": "÷ (/)" };
const isSign = (t) => t in SIGN;

// The whole result is right but for one last step.
const UPSIDE_DOWN = "The division is upside down: swap what is above and what is below.";
const LAST_STEP = [
  [(f) => `=-(${f})`, "The amount is right but its sign is reversed: swap the two sides of the subtraction."],
  [(f) => `=(${f})*100`, "The result is right as a fraction. For a percentage, multiply by 100."],
  [(f) => `=(${f})/100`, "The result is 100 times too large. Check the × 100, or a percentage that must be divided by 100."],
  [(f) => `=1/(${f})`, UPSIDE_DOWN],
  [(f) => `=10000/(${f})`, UPSIDE_DOWN],
  [(f) => `=(${f})-1`, "This is the new amount as a share of the old one. Subtract 1 to keep only the change."],
  [(f) => `=(${f})-100`, "This is the new amount as a percentage of the old one. Subtract 100 to keep only the change."],
  [(f) => `=1-(${f})`, "This is the other part of the whole. The answer is 1 minus this result."],
  [(f) => `=100-(${f})`, "This is the other part of the whole. The answer is 100 minus this result."],
  [(f) => `=(${f})*(${f})`, "One step is left: multiply this result by itself."],
  [(f) => `=SQRT(${f})`, "One step is left: take the square root, with SQRT(…)."],
];

// The formula `text` of cell `from`, copied to cell `to`; null when a
// reference would leave the sheet.
function copyTo(text, from, to, tables) {
  try {
    return shiftFormula(text, Number(to.slice(1)) - Number(from.slice(1)), to.charCodeAt(0) - from.charCodeAt(0), tables);
  } catch (e) {
    if (isError(e)) return null;
    throw e;
  }
}

// ---------- Sheets for tables ----------
// The arguments of the first call to one of these functions, as token ranges.
const CALLS = /^(SUMIFS?|COUNTIFS?|AVERAGEIFS?|XLOOKUP|VLOOKUP)$/i;
function callsOf(tokens) {
  const calls = [];
  for (const [i, t] of tokens.entries()) {
    if (!CALLS.test(t) || tokens[i + 1] !== "(") continue;
    const args = [];
    let depth = 0, from = i + 2, k = i + 1;
    for (; k < tokens.length; k++) {
      if (tokens[k] === "(") depth++;
      else if (tokens[k] === ")" && --depth === 0) break;
      else if (depth === 1 && /^[,;]$/.test(tokens[k])) args.push(tokens.slice(from, k)), (from = k + 1);
    }
    args.push(tokens.slice(from, k));
    calls.push({ at: i, end: k, name: t.toUpperCase(), args });
  }
  return calls;
}
const ORDER = {
  SUMIF: "SUMIF(where to look, what to look for, what to add)",
  AVERAGEIF: "AVERAGEIF(where to look, what to look for, what to average)",
  SUMIFS: "SUMIFS(what to add, first list, what to look for in it, second list, what to look for in it)",
  AVERAGEIFS: "AVERAGEIFS(what to average, first list, what to look for in it, second list, what to look for in it)",
  COUNTIF: "COUNTIF(where to look, what to look for)",
  COUNTIFS: "COUNTIFS(first list, what to look for in it, second list, what to look for in it)",
  XLOOKUP: "XLOOKUP(value, where to look, what to bring back)",
  VLOOKUP: "VLOOKUP(value, table, column number, FALSE)",
};
// The fewest $ that make a copy of `formula` right: a list keeps both its
// ends, a single cell keeps its row, its column, or both.
function heldCopy(formula, works) {
  const parts = formula.trim().slice(1).match(TOKEN) ?? [];
  const units = [];
  for (let i = 0; i < parts.length; i++) {
    if (!isCell(parts[i])) continue;
    if (parts[i + 1] === ":" && isCell(parts[i + 2])) {
      units.push({ at: [i, i + 2], forms: [hold] });
      i += 2;
    } else units.push({ at: [i], forms: [(c) => c[0] + "$" + c.slice(1), (c) => "$" + c, hold] });
  }
  if (units.length > 5) return null;
  const free = (u) => u.at.some((i) => !/^\$.*\$/.test(parts[i]));
  let choices = [[]];
  for (const u of units) choices = choices.flatMap((c) => [null, ...(free(u) ? u.forms : [])].map((f) => [...c, f]));
  const cost = (c) => c.reduce((n, f) => n + (f === null ? 0 : f === hold ? 2 : 1.5), 0);
  for (const choice of choices.filter((c) => c.some(Boolean)).sort((a, b) => cost(a) - cost(b))) {
    const held = [...parts];
    choice.forEach((f, i) => f && units[i].at.forEach((k) => (held[k] = f(plain(parts[k])))));
    if (works("=" + held.join(""))) return units.flatMap((u, i) => (choice[i] ? [held.slice(u.at[0], u.at.at(-1) + 1).join("")] : []));
  }
  return null;
}
const make = (tokens, { at, end }, name, args) => "=" + [...tokens.slice(0, at), name, "(", args.map((a) => a.join("")).join(","), ")", ...tokens.slice(end + 1)].join("");
// A count that must stop at this line.
function countHere(tokens, { works, key }) {
  for (const call of callsOf(tokens)) {
    const { name, args } = call;
    if (name !== "COUNTIF" || args.length !== 2 || args[0].length !== 3 || args[0][1] !== ":" || !isCell(args[0][0])) continue;
    const top = plain(args[0][0]), here = top[0] + key.slice(1);
    if (works(make(tokens, call, name, [[hold(top), ":", here], args[1]]))) return `This counts in the whole list. Stop at this line: ${hold(top)}:${here}.`;
  }
  return null;
}
// IF keeps a line that another condition should leave out: a repeated line, or
// a word in another column.
function secondCondition(tokens, { works, cells, numbers, key }) {
  const line = key.slice(1), source = tokens.join(""), letters = [...new Set(cells.map((c) => c[0]))].sort().filter((c) => c !== key[0]);
  if (!tokens.some((t) => /^IF$/i.test(t))) return null;
  if (!tokens.some((t) => /^COUNTIF$/i.test(t)))
    for (const c of letters) if (works(`=IF(COUNTIF($${c}$2:${c}${line},${c}${line})=1,${source},0)`)) return `A line that is there twice counts twice. COUNTIF($${c}$2:${c}${line},${c}${line}) is 1 only the first time: put it in a second IF.`;
  for (const c of letters) {
    if (tokens.some((t) => plain(t) === c + line)) continue;
    const words = [...new Set(cells.filter((x) => x[0] === c && Number(x.slice(1)) > 1 && typeof numbers[x] === "string").map((x) => numbers[x]))];
    if (words.length < 2 || words.length > 4) continue;
    for (const word of words) if (!word.includes('"') && works(`=IF(${c}${line}="${word}",${source},0)`)) return `Column ${c} is not used: every line counts, whatever it says there. Add a second IF: ${c}${line}="${word}".`;
  }
  return null;
}
function tableRepair(tokens, { works, cells, numbers, key }) {
  const calls = callsOf(tokens);
  // The column that says which lines to keep was forgotten. Tried first: on the
  // lines to leave out, a wrong range gives 0 too.
  if (calls.length)
    for (const cell of cells)
      if (cell.slice(1) === key.slice(1) && cell !== key && !tokens.some((t) => plain(t) === cell) && works(`=${cell}*(${tokens.join("")})`)) return `${cell} is missing. Multiply by it too.`;
  for (const call of calls) {
    const { name, args } = call;
    const other = { SUMIF: "SUMIFS", SUMIFS: "SUMIF", AVERAGEIF: "AVERAGEIFS", AVERAGEIFS: "AVERAGEIF" }[name];
    if (other && works(make(tokens, call, other, args))) return `The parts are in the order of ${other}. In this order, write ${other}(…).`;
    for (let i = 0; i < args.length; i++)
      for (let k = i + 1; k < args.length; k++) {
        const swapped = [...args];
        [swapped[i], swapped[k]] = [args[k], args[i]];
        if (works(make(tokens, call, name, swapped))) return `Two parts are in the wrong order: ${ORDER[name]}.`;
      }
    if (name === "VLOOKUP") {
      const last = args[3]?.join("").toUpperCase();
      for (const wanted of ["FALSE", "TRUE"])
        if (last !== wanted && works(make(tokens, call, name, [...args.slice(0, 3), [wanted]])))
          return wanted === "FALSE" ? "Add FALSE at the end: VLOOKUP then looks for exactly the same value, not for the nearest one." : "FALSE looks for exactly this value. To find the band it falls in, end with TRUE.";
      for (let n = 1; n <= 6; n++) if (args[2]?.join("") !== String(n) && works(make(tokens, call, name, [...args.slice(0, 2), [String(n)], ...args.slice(3)]))) return `Column ${args[2].join("")} is not the right one. Count from the first column of the table: here, ${n}.`;
    }
    if (name === "XLOOKUP" && args.length === 3 && works(make(tokens, call, name, [...args, ["0"]]))) return "A value that is not in the list gives #N/A. Say what to show instead, as a fourth part: 0.";
    for (const [i, a] of args.entries()) {
      // A range typed too short or too long, together with the other ones.
      if (!(name === "COUNTIF" && tokens.some((t) => /^IF$/i.test(t))) && a.length === 3 && a[1] === ":" && isCell(a[0]) && isCell(a[2]) && i === args.findIndex((x) => x[1] === ":"))
        for (const by of [1, -1, 2, -2])
          for (const start of [0, 1]) {
            const move = (cell) => cell.replace(/\d+$/, (n) => Number(n) + by);
            const moved = args.map((x) => (x[1] === ":" && x.length === 3 ? (start ? [move(x[0]), ":", x[2]] : [x[0], ":", move(x[2])]) : x));
            if (works(make(tokens, call, name, moved))) return `The lists do not cover the right lines. Use ${moved[i].join("")}, and the same lines everywhere.`;
          }
    }
  }
  const columns = [...new Set(cells.map((c) => c[0]))].sort();
  const second = secondCondition(tokens, { works, cells, numbers, key });
  if (second) return second;
  const isRange = (a) => a.length === 3 && a[1] === ":" && isCell(a[0]) && isCell(a[2]) && plain(a[0])[0] === plain(a[2])[0];
  const inColumn = (a, col) => a.map((t) => t.replace(/[A-Z]/i, col));
  for (const call of calls) {
    const { name, args } = call;
    const first = args.find(isRange);
    if (first && name === "COUNTIF" && args.length === 2)
      for (const col of columns)
        if (works(make(tokens, call, "COUNTIFS", [...args, inColumn(first, col), ["1"]]))) return `This also counts lines to leave out. COUNTIFS takes a second condition: ${inColumn(first, col).join("")}, then 1.`;
    // What to add was not said, or COUNTIF was asked for a sum.
    if (first && args.length === 2 && ["SUMIF", "COUNTIF", "AVERAGEIF"].includes(name))
      for (const col of columns)
        for (const other of name === "COUNTIF" ? ["SUMIF", "AVERAGEIF"] : [name])
          if (works(make(tokens, call, other, [...args, inColumn(first, col)]))) return name === "COUNTIF" ? `COUNTIF counts the lines. To ${other === "SUMIF" ? "add" : "average"} their amounts, use ${ORDER[other]}.` : `Say what to ${name === "SUMIF" ? "add" : "average"}, as a third part: ${inColumn(first, col).join("")}.`;
    const twin = { SUMIF: "AVERAGEIF", AVERAGEIF: "SUMIF", SUMIFS: "AVERAGEIFS", AVERAGEIFS: "SUMIFS" }[name];
    if (twin && works(make(tokens, call, twin, args))) return twin[0] === "A" ? `This is the total. For the average, write ${twin}, with the same parts.` : `This is the average. For the total, write ${twin}, with the same parts.`;
    // A table with two entries: the title of the column was forgotten.
    const title = key[0] + "$1";
    if (name === "SUMIF" && args.length === 3 && isRange(args[0]) && isRange(args[2]) && cells.includes(plain(title)))
      for (const col of columns) if (works(make(tokens, call, "SUMIFS", [args[2], args[0], args[1], inColumn(args[0], col), [title]]))) return `${plain(title)} is not used. SUMIFS takes a second condition: ${inColumn(args[0], col).join("")}, then ${title}.`;
    if (name === "SUMIF" && works(make(tokens, call, "COUNTIF", args.slice(0, 2)))) return "SUMIF adds amounts. To count the lines, use COUNTIF(where to look, what to look for).";
    for (const [i, a] of args.entries())
      if (isRange(a))
        for (const col of columns) if (col !== plain(a[0])[0] && works(make(tokens, call, name, args.map((x, k) => (k === i ? inColumn(a, col) : x))))) return `${a.join("")} is not the right column. Use ${inColumn(a, col).join("")}.`;
  }
  for (const [i, t] of tokens.entries()) {
    const list = tokens.slice(i + 2, i + 5);
    if (/^(SUM|AVERAGE|MIN|MAX)$/i.test(t) && isRange(list))
      for (const col of columns)
        if (col !== plain(list[0])[0] && works("=" + [...tokens.slice(0, i + 2), ...inColumn(list, col), ...tokens.slice(i + 5)].join(""))) return `${list.join("")} is not the right list. Use ${inColumn(list, col).join("")}.`;
    if (/^COUNTA?$/i.test(t)) {
      const other = t.length === 5 ? "COUNTA" : "COUNT";
      if (works("=" + tokens.map((x, k) => (k === i ? other : x)).join(""))) return other === "COUNTA" ? "COUNT only counts the numbers. COUNTA counts every filled cell." : "COUNTA counts every filled cell. COUNT only counts the numbers.";
    }
    if (!/^"/.test(t)) continue;
    const sign = /^"(<>|<=|>=|<|>)([^]*)"$/.exec(t);
    const set = (...parts) => "=" + [...tokens.slice(0, i), ...parts, ...tokens.slice(i + 1)].join("");
    if (sign) {
      for (const s of ["<", "<=", ">", ">=", "<>"]) if (s !== sign[1] && works(set(`"${s}${sign[2]}"`))) return `The comparison is not the right one. Write ${s} and not ${sign[1]}.`;
      for (const cell of cells) if (typeof numbers[cell] === "number" && String(numbers[cell]) === sign[2].trim() && works(set(`"${sign[1]}"`, "&", cell))) return `${sign[2].trim()} is typed inside the formula. Join the sign and the cell: "${sign[1]}"&${cell}.`;
      continue;
    }
    // Inside IF, a word that several lines hold is a condition, not a slip.
    if (tokens.some((x) => /^IF$/i.test(x)) && cells.filter((c) => String(numbers[c]).toLowerCase() === t.slice(1, -1).toLowerCase()).length > 1) continue;
    for (const cell of cells) if (typeof numbers[cell] === "string" && numbers[cell].toLowerCase() === t.slice(1, -1).toLowerCase() && works(set(cell))) return `${t} is typed inside the formula. Use ${cell}, the cell that holds it.`;
  }
  return null;
}

function upsideDown(tokens, works) {
  for (const [i, t] of tokens.entries())
    if (t === "/" && isCell(tokens[i - 1]) && isCell(tokens[i + 1]) && works("=" + [...tokens.slice(0, i - 1), tokens[i + 1], "/", tokens[i - 1], ...tokens.slice(i + 2)].join(""))) return `Upside down: divide ${plain(tokens[i + 1])} by ${plain(tokens[i - 1])}, not the other way round.`;
  return null;
}

// The same formula without its ROUND: =ROUND(B2*C2, 2) becomes =(B2*C2).
export function withoutRound(text) {
  const tokens = text.match(TOKEN) ?? [];
  for (let at; (at = tokens.findIndex((t, i) => /^ROUND$/i.test(t) && tokens[i + 1] === "(")) >= 0; ) {
    let depth = 0, comma = -1, end = at + 1;
    for (; end < tokens.length; end++) {
      if (tokens[end] === "(") depth++;
      else if (tokens[end] === ")" && --depth === 0) break;
      else if (/^[,;]$/.test(tokens[end]) && depth === 1) comma = end;
    }
    if (end === tokens.length) return text;
    if (comma > 0) tokens.splice(comma, end - comma);
    tokens.splice(at, 1);
  }
  return tokens.join("");
}

// `cells`: cells a reference may point to. `numbers`: cell -> figure shown.
// `percents`: cells labelled as a percentage. `key`: the answer cell.
// `others`: [cell, formula] of the other answers.
export function repairAdvice(text, isRight, { key, cells = [], numbers = {}, percents = new Set(), others = [], tables = false }) {
  const source = tables ? (copyTo(text, key, key, tables) ?? text.trim()).slice(1) : text.trim().slice(1).replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  const tokens = source.match(TOKEN) ?? [];
  const has = (signs) => tokens.some((t) => signs.includes(t));
  let tries = 0;
  const works = (formula) => {
    if (++tries > MAX_TRIES) return false;
    try {
      parse(formula, tables);
    } catch (e) {
      if (isError(e)) return false;
      throw e;
    }
    return isRight(formula);
  };
  const put = (i, n, ...added) => "=" + [...tokens.slice(0, i), ...added, ...tokens.slice(i + n)].join("");
  const squeeze = (formula) => formula.replace(/\s/g, "").toUpperCase(); // for a comparison only
  const same = (formula) => formula !== null && squeeze(formula) === squeeze("=" + source);

  const answersYesNo = tokens.some((t) => /^IF$/i.test(t));

  if (tables === "texts" || tables === "dates") {
    const own = (tables === "dates" ? dateRepair(tokens, { works, cells }) : null) ?? textRepair(tokens, { works, cells, key }) ?? countHere(tokens, { works, key });
    if (own) return own;
  }

  // Copied from another right answer, with a reference that should have stayed.
  for (const [from, formula] of others) {
    if (!same(copyTo(formula, from, key, tables))) continue;
    if (tables) {
      const own = heldCopy(formula, (held) => {
        const repaired = copyTo(held, from, key, tables);
        return repaired !== null && works(repaired);
      });
      // Under IF, a single cell held by chance is not the reason.
      if (own && !(answersYesNo && own.some((x) => !x.includes(":")))) return `A copied formula moves its references: a $ keeps what must stay. Write ${own.join(", ")} in ${from}, then fill again.`;
      continue;
    }
    const parts = formula.trim().slice(1).match(TOKEN) ?? [];
    const loose = [...new Set(parts.filter((t) => isCell(t) && !t.includes("$")).map(plain))].slice(0, 6);
    const choices = Array.from({ length: 2 ** loose.length - 1 }, (_, i) => loose.filter((_, bit) => ((i + 1) >> bit) & 1));
    const found = [];
    for (const kept of choices.sort((a, b) => a.length - b.length)) {
      const held = "=" + parts.map((t) => (isCell(t) && kept.includes(plain(t)) ? hold(plain(t)) : t)).join("");
      const repaired = copyTo(held, from, key, tables);
      if (repaired && works(repaired)) found.push(`A copied formula moves its references, and ${kept.join(" and ")} must not move. Write ${kept.map(hold).join(" and ")} in ${from}, then fill again.`);
      if (found.length && !answersYesNo) break;
    }
    if (found.length && (!answersYesNo || found.length === 1)) return found[0];
  }

  if (tables) {
    const own = countHere(tokens, { works, key }) ?? tableRepair(tokens, { works, cells, numbers, key }) ?? (answersYesNo ? null : upsideDown(tokens, works));
    if (own) return own;
  }

  // IF often answers 1 or 0: other repairs could be right by luck, so only
  // the two classic slips are tried.
  if (answersYesNo) {
    for (const [i, t] of tokens.entries()) {
      if (/^[<>]=?$/.test(t)) {
        const turned = (t[0] === "<" ? ">" : "<") + t.slice(1);
        if (works(put(i, 1, turned))) return `The comparison is the wrong way round. Write ${turned} and not ${t}.`;
      }
    }
    const swapped = /^(IF\([^,;]+[,;])([^,;()]+)([,;])([^,;()]+)\)$/i.exec(source.replace(/\s/g, ""));
    if (swapped && works(`=${swapped[1]}${swapped[4]}${swapped[3]}${swapped[2]})`)) return "The two answers of IF are in the wrong order: the first one is used when the comparison is true.";
    return null;
  }

  for (const [make, advice] of LAST_STEP) if (works(make(source))) return advice;

  if (has("+-") && has("*/"))
    for (let a = 0; a < tokens.length - 2; a++)
      for (let b = a + 3; b <= tokens.length; b++) {
        const formula = put(a, b - a, "(", ...tokens.slice(a, b), ")");
        if (works(formula)) return `× and ÷ are calculated before + and −. Parentheses change the order: ${formula}`;
      }

  // The two ends of a list, joined by something else than a colon.
  for (const [i, t] of tokens.entries())
    if (/^(SUM|AVERAGE|MIN|MAX|COUNTA?)$/i.test(t) && tokens[i + 1] === "(" && isCell(tokens[i + 2]) && /^[,;-]$/.test(tokens[i + 3]) && isCell(tokens[i + 4]) && works(put(i + 3, 1, ":"))) {
      const [from, to] = [plain(tokens[i + 2]), plain(tokens[i + 4])];
      return `${tokens[i + 3] === "-" ? "The sign - takes away one cell from the other" : `This only reads ${from} and ${to}`}. For every cell from ${from} to ${to}, write a colon: ${from}:${to}.`;
    }

  // A range that stops too early or goes too far. Two lists of different sizes
  // can each be repaired: the one that ends on an empty cell is looked at first.
  const endsOutside = ([i]) => isCell(tokens[i + 2]) && !cells.includes(plain(tokens[i + 2]));
  for (const [i, t] of [...tokens.entries()].sort((a, b) => endsOutside(b) - endsOutside(a)))
    if (isCell(t) && tokens[i + 1] === ":" && isCell(tokens[i + 2])) {
      const [from, to] = [plain(t), plain(tokens[i + 2])];
      const move = (cell, by) => (from[0] === to[0] ? cell[0] + (Number(cell.slice(1)) + by) : String.fromCharCode(cell.charCodeAt(0) + by) + cell.slice(1));
      for (const [x, y] of [[1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 2], [0, -2], [-1, -1], [1, -1], [-1, 1]]) {
        const range = [move(from, x), ":", move(to, y)];
        if (!works(put(i, 3, ...range))) continue;
        // Empty cells at the end change nothing: show the range without them.
        for (let shorter = move(range[2], -1); !cells.includes(range[2]) && cells.includes(from) && shorter !== range[0] && works(put(i, 3, range[0], ":", shorter)); shorter = move(range[2], -1)) range[2] = shorter;
        return `${from}:${to} does not cover the right cells. Use ${range.join("")}.`;
      }
    }

  // An empty cell is read: another one was meant.
  for (const [i, t] of tokens.entries())
    if (isCell(t) && tokens[i + 1] !== ":" && tokens[i - 1] !== ":" && !cells.includes(plain(t)) && plain(t) !== key && !(plain(t) in numbers))
      for (const cell of cells) if (works(put(i, 1, cell))) return `${plain(t)} is empty. Use ${cell}: ${put(i, 1, cell)}`;

  // An amount left out.
  if (has("+-"))
    for (const cell of cells)
      if (!tokens.some((t) => plain(t) === cell))
        for (const [sign, verb] of [["+", "Add"], ["-", "Subtract"]]) if (works(`=${source}${sign}${cell}`)) return `${cell} is missing. ${verb} it too.`;

  // An amount too many.
  for (const [i, t] of tokens.entries())
    if (/^[+-]$/.test(t) && i > 0 && isCell(tokens[i + 1]) && works(put(i, 2))) return `${plain(tokens[i + 1])} is not needed here. Without it: ${put(i, 2)}`;

  // A percentage used as a plain number. The sheet says which cells are one.
  for (const [i, t] of tokens.entries())
    if (isCell(t) && percents.has(plain(t)) && works(put(i, 1, "(", t, "/100", ")"))) return `${plain(t)} is a percentage. Divide it by 100: (${plain(t)}/100).`;

  // The right formula, for another row or column.
  for (const by of [-1, 1, -2, 2, -3, 3])
    for (const [what, to] of [["row", key[0] + (Number(key.slice(1)) + by)], ["column", String.fromCharCode(key.charCodeAt(0) + by) + key.slice(1)]]) {
      const formula = /^[A-Z][1-9]\d*$/.test(to) ? copyTo("=" + source, key, to, tables) : null;
      if (formula && !same(formula) && works(formula)) return `This formula reads another ${what}. Here: ${formula}`;
    }

  for (const [i, t] of tokens.entries())
    if (isCell(t) && tokens[i + 1] !== ":" && tokens[i - 1] !== ":")
      for (const cell of cells) if (cell !== plain(t) && works(put(i, 1, cell))) return `${plain(t)} is not the right cell here. Use ${cell}: ${put(i, 1, cell)}`;

  const LISTS = ["SUM", "AVERAGE", "MIN", "MAX"];
  for (const [i, t] of tokens.entries()) {
    if (LISTS.includes(t.toUpperCase()))
      for (const name of LISTS) if (name !== t.toUpperCase() && works(put(i, 1, name))) return `The question asks for ${name}, not ${t.toUpperCase()}.`;
  }

  for (const [i, t] of tokens.entries())
    if (!tables && /^\d+$/.test(t) && tokens[i - 1] === "/" && works(put(i, 1, String(t - 1)))) return `Divide by ${t - 1}, not by ${t}: for a sample, the variance divides by n − 1.`;

  // A figure typed where a cell holds it.
  for (const [i, t] of tokens.entries())
    if (/^\d/.test(t))
      for (const cell of cells) if (numbers[cell] === Number(t) && works(put(i, 1, cell))) return `${t} is typed inside the formula. Use ${cell}, the cell that holds it.`;

  for (const [i, t] of tokens.entries())
    if (isSign(t) && i > 0)
      for (const sign of Object.keys(SIGN)) if (sign !== t && works(put(i, 1, sign))) return `One sign is wrong. Write ${SIGN[sign]} after ${tokens[i - 1]}: ${put(i, 1, sign)}`;

  return null;
}
