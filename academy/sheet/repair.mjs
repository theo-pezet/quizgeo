// Says where a readable formula goes wrong. Nothing is guessed: each small
// repair is tried, and its advice is given only when the repaired formula is
// right on the figures shown and on the hidden variants (`isRight`).

import { isError, parse, shiftFormula } from "./formula.mjs";

const TOKEN = /\$?[A-Z]\$?\d+(?![\d(])|[A-Z]+|\d+(?:\.\d+)?%?|<>|<=|>=|\S/gi;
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
function copyTo(text, from, to) {
  try {
    return shiftFormula(text, Number(to.slice(1)) - Number(from.slice(1)), to.charCodeAt(0) - from.charCodeAt(0));
  } catch (e) {
    if (isError(e)) return null;
    throw e;
  }
}

// `cells`: cells a reference may point to. `numbers`: cell -> figure shown.
// `percents`: cells labelled as a percentage. `key`: the answer cell.
// `others`: [cell, formula] of the other answers.
export function repairAdvice(text, isRight, { key, cells = [], numbers = {}, percents = new Set(), others = [] }) {
  const source = text.trim().slice(1).replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  const tokens = source.match(TOKEN) ?? [];
  const has = (signs) => tokens.some((t) => signs.includes(t));
  let tries = 0;
  const works = (formula) => {
    if (++tries > MAX_TRIES) return false;
    try {
      parse(formula);
    } catch (e) {
      if (isError(e)) return false;
      throw e;
    }
    return isRight(formula);
  };
  const put = (i, n, ...added) => "=" + [...tokens.slice(0, i), ...added, ...tokens.slice(i + n)].join("");
  const squeeze = (formula) => formula.replace(/\s/g, "").toUpperCase();
  const same = (formula) => formula !== null && squeeze(formula) === squeeze("=" + source);

  const answersYesNo = tokens.some((t) => /^IF$/i.test(t));

  // Copied from another right answer, with a reference that should have stayed.
  for (const [from, formula] of others) {
    if (!same(copyTo(formula, from, key))) continue;
    const parts = formula.trim().slice(1).match(TOKEN) ?? [];
    const loose = [...new Set(parts.filter((t) => isCell(t) && !t.includes("$")).map(plain))].slice(0, 6);
    const choices = Array.from({ length: 2 ** loose.length - 1 }, (_, i) => loose.filter((_, bit) => ((i + 1) >> bit) & 1));
    const found = [];
    for (const kept of choices.sort((a, b) => a.length - b.length)) {
      const held = "=" + parts.map((t) => (isCell(t) && kept.includes(plain(t)) ? hold(plain(t)) : t)).join("");
      const repaired = copyTo(held, from, key);
      if (repaired && works(repaired)) found.push(`A copied formula moves its references, and ${kept.join(" and ")} must not move. Write ${kept.map(hold).join(" and ")} in ${from}, then fill again.`);
      if (found.length && !answersYesNo) break;
    }
    if (found.length && (!answersYesNo || found.length === 1)) return found[0];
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

  // A range that stops too early or goes too far.
  for (const [i, t] of tokens.entries())
    if (isCell(t) && tokens[i + 1] === ":" && isCell(tokens[i + 2])) {
      const [from, to] = [plain(t), plain(tokens[i + 2])];
      const move = (cell, by) => (from[0] === to[0] ? cell[0] + (Number(cell.slice(1)) + by) : String.fromCharCode(cell.charCodeAt(0) + by) + cell.slice(1));
      for (const [x, y] of [[1, 1], [0, 1], [0, -1], [1, 0], [-1, 0], [0, 2], [0, -2], [-1, -1], [1, -1], [-1, 1]]) {
        const range = [move(from, x), ":", move(to, y)];
        if (works(put(i, 3, ...range))) return `${from}:${to} does not cover the right cells. Use ${range.join("")}.`;
      }
    }

  // An amount left out.
  if (has("+-"))
    for (const cell of cells)
      if (!tokens.some((t) => plain(t) === cell))
        for (const [sign, verb] of [["+", "Add"], ["-", "Subtract"]]) if (works(`=${source}${sign}${cell}`)) return `${cell} is missing. ${verb} it too.`;

  // A percentage used as a plain number. The sheet says which cells are one.
  for (const [i, t] of tokens.entries())
    if (isCell(t) && percents.has(plain(t)) && works(put(i, 1, "(", t, "/100", ")"))) return `${plain(t)} is a percentage. Divide it by 100: (${plain(t)}/100).`;

  // The right formula, for another row or column.
  for (const by of [-1, 1, -2, 2, -3, 3])
    for (const [what, to] of [["row", key[0] + (Number(key.slice(1)) + by)], ["column", String.fromCharCode(key.charCodeAt(0) + by) + key.slice(1)]]) {
      const formula = /^[A-Z][1-9]\d*$/.test(to) ? copyTo("=" + source, key, to) : null;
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
    if (/^\d+$/.test(t) && tokens[i - 1] === "/" && works(put(i, 1, String(t - 1)))) return `Divide by ${t - 1}, not by ${t}: for a sample, the variance divides by n − 1.`;

  // A figure typed where a cell holds it.
  for (const [i, t] of tokens.entries())
    if (/^\d/.test(t))
      for (const cell of cells) if (numbers[cell] === Number(t) && works(put(i, 1, cell))) return `${t} is typed inside the formula. Use ${cell}, the cell that holds it.`;

  for (const [i, t] of tokens.entries())
    if (isSign(t) && i > 0)
      for (const sign of Object.keys(SIGN)) if (sign !== t && works(put(i, 1, sign))) return `One sign is wrong. Write ${SIGN[sign]} after ${tokens[i - 1]}: ${put(i, 1, sign)}`;

  return null;
}
