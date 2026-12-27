// A small, safe spreadsheet formula language for teaching.
//
// Never evaluates learner input as JavaScript: no eval, no Function, no
// dynamic import. A formula is tokenised, parsed into a tree by a
// recursive-descent parser that only knows the allowed grammar, then
// evaluated by walking that tree.
//
// Grammar (case-insensitive):
//   formula    := "=" expr
//   expr       := term (("+" | "-") term)*
//   term       := factor (("*" | "/") factor)*
//   factor     := ("-" | "+") factor | primary
//   primary    := number | cell | function | "(" expr ")"
//   function   := ("SUM" | "AVERAGE" | "MIN" | "MAX" | "ROUND" | "SQRT") "(" args ")"
//               | "IF" "(" condition sep expr sep expr ")"
//   condition  := expr ("=" | "<>" | "<" | "<=" | ">" | ">=") expr
//   args       := arg (("," | ";") arg)*      arg := expr | cell ":" cell
//   number     := digits ["." digits] ["%"]   cell := ["$"] A–M ["$"] 1–30
// A comparison exists only as the first argument of IF (no TRUE/FALSE
// values, no nesting of conditions with AND/OR): IF evaluates its
// condition, then ONLY the selected branch, so an error in the other
// branch (a division by zero guarded by the IF) does not matter.
// "25%" is the number 0.25, as in spreadsheets (Summit phase 4).
// ×, ÷ and − are accepted as *, / and -. "$" fixes the column or the row of
// a reference when a formula is filled down or across (B$2, $B2, $B$2); it
// changes nothing when the formula is evaluated in place (Summit phase 3).
//
// Errors are values, as in spreadsheets: #SYNTAX!, #NAME?, #REF!, #VALUE!,
// #DIV/0!, #CIRC!. They propagate through calculations.

// A sheet with `tables: true` also reads the additions of tables.mjs
// (sheet-tables@1), passed here as `tables`:
//   joined     := expr ("&" expr)*              primary += text
//   text       := '"' characters without quotes '"'
//   function  += SUMIF, COUNTIF, XLOOKUP… (args may hold ranges)
//               | "IFERROR" "(" joined sep joined ")"
//   condition += ("AND" | "OR") "(" condition (sep condition)* ")"
// Without it, nothing changes: the same formulas are read and refused.

import { elsewhereAdvice, elsewhereSign } from "./elsewhere.mjs";
import { MAX_TEXT, TABLE_FUNCTIONS, band, criterion, position, sameText } from "./tables.mjs";
import { TEXT_FUNCTIONS, TEXT_TESTS, numberIn, textCall } from "./texts.mjs";
import { DATE_FUNCTIONS, dateCall, dateText, isDay } from "./dates.mjs";

export const MAX_COLS = 13; // A–M: a label column and 12 months
export const MAX_ROWS = 30;
// Limits that keep every formula cheap to read and evaluate (Summit
// phase 3 review): nobody needs more in this teaching sheet.
export const MAX_LENGTH = 200;
export const MAX_TOKENS = 120;
export const MAX_DEPTH = 20;

// The area a sheet shows: a reference outside it is #REF!, an empty cell
// inside it counts as 0 (and is skipped by SUM and AVERAGE).
export function sheetBounds(cells, extra = []) {
  const names = [...Object.keys(cells), ...extra];
  return {
    cols: Math.min(MAX_COLS, Math.max(1, ...names.map((n) => n.charCodeAt(0) - 64))),
    rows: Math.min(MAX_ROWS, Math.max(1, ...names.map((n) => Number(n.slice(1))))),
  };
}
const FUNCTIONS = ["SUM", "AVERAGE", "MIN", "MAX", "ROUND", "SQRT", "IF"];
// `tables` everywhere below: false, true, "texts", or "dates" which has them
// all (levelOf in texts.mjs).
const hasTexts = (level) => level === "texts" || level === "dates";
const knownIn = (tables) => [...FUNCTIONS, ...(tables ? TABLE_FUNCTIONS : []), ...(hasTexts(tables) ? TEXT_FUNCTIONS : []), ...(tables === "dates" ? DATE_FUNCTIONS : [])];
const LIST_FUNCTIONS = ["SUM", "AVERAGE", "MIN", "MAX"];
const COMPARISONS = ["=", "<>", "<", "<=", ">", ">="];

export class FormulaError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const err = (code, message) => new FormulaError(code, message);
export const isError = (v) => v instanceof FormulaError;

const colIndex = (letter) => letter.charCodeAt(0) - 65;
export const cellName = (col, row) => String.fromCharCode(65 + col) + row;

// Signs written as in a book become the ones of a formula, one for one, and
// never inside a text between quotes.
const plainSigns = (text) => text.replace(STRAIGHT, '"').replace(/"[^"]*"|[×÷−]/g, (m) => ({ "×": "*", "÷": "/", "−": "-" })[m] ?? m);
const STRAIGHT = /[“”„«»]/g; // a phone types these for "
function tokenize(text, tables = false) {
  if (text.length > MAX_LENGTH) throw err("#SYNTAX!", `Formulas are limited to ${MAX_LENGTH} characters in this sheet.`);
  const src = tables ? plainSigns(text) : text.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === " ") {
      i++;
      continue;
    }
    const cmp = /^(<>|<=|>=|<|>|=)/.exec(src.slice(i));
    if (cmp) {
      tokens.push({ t: "cmp", op: cmp[0], text: cmp[0] });
      i += cmp[0].length;
      continue;
    }
    if (tables && c === '"') {
      const end = src.indexOf('"', i + 1);
      if (end < 0) throw err("#SYNTAX!", 'A text starts and ends with a quote: "Search".');
      if (end - i - 1 > MAX_TEXT) throw err("#SYNTAX!", `A text is limited to ${MAX_TEXT} characters in this sheet.`);
      tokens.push({ t: "text", v: src.slice(i + 1, end), text: src.slice(i, end + 1) });
      i = end + 1;
      continue;
    }
    if (("+-*/(),;:" + (tables ? "&" : "")).includes(c)) {
      tokens.push({ t: c });
      i++;
      continue;
    }
    const num = /^\d+(\.\d+)?%?/.exec(src.slice(i));
    if (num) {
      const pct = num[0].endsWith("%");
      tokens.push({ t: "num", v: pct ? Number(num[0].slice(0, -1)) / 100 : Number(num[0]) });
      i += num[0].length;
      continue;
    }
    const word = /^\$?[A-Za-z]+\$?\d*/.exec(src.slice(i));
    if (word) {
      const w = word[0].toUpperCase();
      const cell = /^(\$?)([A-Z])(\$?)(\d+)$/.exec(w);
      if (cell) tokens.push({ t: "cell", col: colIndex(cell[2]), row: Number(cell[4]), absCol: !!cell[1], absRow: !!cell[3], text: w, at: i, length: w.length });
      else if (w.includes("$")) throw err("#SYNTAX!", `“${word[0]}” is not a cell reference: $ goes before the column letter or the row number, as in $B$2.`);
      else tokens.push({ t: "name", v: w });
      i += word[0].length;
      continue;
    }
    throw err("#SYNTAX!", `Unexpected character “${c}”.`);
  }
  if (tokens.length > MAX_TOKENS) throw err("#SYNTAX!", "This formula is too long for this sheet: split it across cells.");
  return tokens;
}

// Fill down / across: the same formula moved by (dRow, dCol). Relative
// parts of each reference move, parts fixed with $ stay. Only formulas
// the parser accepts are moved; a reference pushed outside the sheet makes
// the moved formula an error, as in spreadsheets. The result is rebuilt
// from tokens, so it can contain nothing the grammar does not allow.
export function shiftFormula(text, dRow, dCol = 0, tables = false) {
  parse(text, tables); // throws on anything the grammar does not allow
  const body = text.trim().slice(1);
  const src = tables ? plainSigns(body) : body.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  let out = "",
    last = 0;
  for (const tok of tokenize(body, tables)) {
    if (tok.t !== "cell") continue;
    const col = tok.absCol ? tok.col : tok.col + dCol;
    const row = tok.absRow ? tok.row : tok.row + dRow;
    if (col < 0 || col >= MAX_COLS || row < 1 || row > MAX_ROWS) throw err("#REF!", `Filling this formula would point ${tok.text} outside the sheet.`);
    out += src.slice(last, tok.at) + (tok.absCol ? "$" : "") + String.fromCharCode(65 + col) + (tok.absRow ? "$" : "") + row;
    last = tok.at + tok.length;
  }
  return "=" + out + src.slice(last);
}

// The same refusal, with what to write instead when the cause is clear. The
// grammar is untouched: a formula refused before is still refused.
const OTHER_NAMES = { SOMME: "SUM", TOTAL: "SUM", MOYENNE: "AVERAGE", MEAN: "AVERAGE", AVG: "AVERAGE", SI: "IF", ARRONDI: "ROUND", RACINE: "SQRT", SQR: "SQRT", MINIMUM: "MIN", MAXIMUM: "MAX" };
function sameLetters(a, b) {
  const sorted = (w) => [...w].sort().join("");
  const without = (long, short) => long.length === short.length + 1 && [...long].some((_, i) => long.slice(0, i) + long.slice(i + 1) === short);
  return sorted(a) === sorted(b) || without(a, b) || without(b, a);
}
const TABLE_NAMES = { SOMMESI: "SUMIF", "SOMMESIENS": "SUMIFS", NBSI: "COUNTIF", NBSIENS: "COUNTIFS", MOYENNESI: "AVERAGEIF", NB: "COUNT", NBVAL: "COUNTA", RECHERCHEV: "VLOOKUP", RECHERCHEX: "XLOOKUP", SIERREUR: "IFERROR", HLOOKUP: "XLOOKUP", LOOKUP: "XLOOKUP", INDEX: "XLOOKUP", MATCH: "XLOOKUP", FAUX: "FALSE", VRAI: "TRUE" };
const DATE_NAMES = { ANNEE: "YEAR", MOIS: "MONTH", JOUR: "DAY", JOURSEM: "WEEKDAY", WEEKNUM: "ISOWEEKNUM", NOSEMAINE: "ISOWEEKNUM", MOISDECALER: "EDATE", FINMOIS: "EOMONTH" };
const TEXT_NAMES = { GAUCHE: "LEFT", DROITE: "RIGHT", STXT: "MID", NBCAR: "LEN", LENGTH: "LEN", SUPPRESPACE: "TRIM", TROUVE: "FIND", CHERCHE: "SEARCH", SUBSTITUE: "SUBSTITUTE", REPLACE: "SUBSTITUTE", MAJUSCULE: "UPPER", MINUSCULE: "LOWER", NOMPROPRE: "PROPER", CNUM: "VALUE", ESTNUM: "ISNUMBER", ESTERREUR: "ISERROR", TEXTEAVANT: "TEXTBEFORE", TEXTEAPRES: "TEXTAFTER" };
// What only a sheet for tables can say. Null: the usual advice applies.
function tableAdvice(body, message, level) {
  const known = knownIn(level), names = { ...TABLE_NAMES, ...(hasTexts(level) ? TEXT_NAMES : {}), ...(level === "dates" ? DATE_NAMES : {}) };
  const whole = /(?:^|[^A-Z0-9$"])\$?([A-Z]):\$?([A-Z])(?![A-Z0-9$])/i.exec(body.replace(/"[^"]*"/g, ""));
  if (whole) return `Here, a list needs its first and its last line, such as ${whole[1].toUpperCase()}2:${whole[2].toUpperCase()}9.`;
  // SOMME.SI, NB.SI.ENS…: the French names have dots.
  const dotted = names[/\b([A-Z]+(?:\.[A-Z]+)+)\s*\(/i.exec(body)?.[1].toUpperCase().replaceAll(".", "")];
  if (dotted) return `Here, use ${dotted}: write ${dotted}(…).`;
  const name = /^Unknown function “([A-Z]+)”/.exec(message)?.[1];
  if (["FAUX", "VRAI"].includes(name)) return `Here, write ${TABLE_NAMES[name]} at the end.`;
  if (level === "dates" && /^(TODAY|NOW|AUJOURDHUI|MAINTENANT)$/.test(name)) return "TODAY changes every morning, and the result with it. Here, use a date that is in the sheet.";
  if (hasTexts(level) && /^(CONCAT|CONCATENATE|CONCATENER|TEXTJOIN)$/.test(name)) return `Here, join texts with &: A2&" "&B2.`;
  if (name && !new RegExp(`\\b${name}\\s*\\(`, "i").test(body)) return `“${name}” is not known. A text goes between quotes: "${name[0] + name.slice(1).toLowerCase()}". A cell is written like B2.`;
  if (name) {
    const near = names[name] ?? OTHER_NAMES[name] ?? known.find((f) => f.length > 2 && sameLetters(name, f));
    return near ? `Here, use ${near}: write ${near}(…).` : null;
  }
  const loose = /[,;(]\s*(<>|<=|>=|<|>)\s*(\$?[A-Z]\$?\d+|\d+(?:\.\d+)?)/i.exec(body.replace(/"[^"]*"/g, (t) => "_".repeat(t.length)));
  if (loose && /^Unexpected “[<>]/.test(message)) return /^\d/.test(loose[2]) ? `A comparison used as a criterion goes between quotes: "${loose[1]}${loose[2]}".` : `Put the sign between quotes and join the cell with &: "${loose[1]}"&${loose[2]}.`;
  if (/Unexpected character “[‘’']”/.test(message)) return 'A text goes between double quotes: "Search".';
  const called = new RegExp(`\\b(${known.slice(FUNCTIONS.length).join("|")})\\b(?!\\s*\\()`, "i").exec(body);
  if (called) return `Open a parenthesis after ${called[1].toUpperCase()}: ${called[1].toUpperCase()}(…).`;
  return null;
}
function advice(text, { message }, tables = false) {
  const body = text.trim().slice(1);
  const foreign = /^Unknown function “([A-Z]+)”/.exec(message)?.[1];
  const asFunction = foreign && new RegExp(`\\b${foreign}\\s*\\(`, "i").test(body);
  const other = asFunction ? elsewhereAdvice(foreign, tables, tables ? knownIn(tables) : FUNCTIONS) : elsewhereSign(body, message, tables);
  if (other) return other;
  if (tables) {
    const own = tableAdvice(plainSigns(body), message, tables);
    if (own) return own;
  }
  if (!/^(Unexpected|Unknown|The formula ends)/.test(message)) return null; // already precise
  const count = (sign) => body.split(sign).length - 1;
  const name = /^Unknown function “([A-Z]+)”/.exec(message)?.[1];
  if (name) {
    const near = OTHER_NAMES[name] ?? FUNCTIONS.find((f) => f.length > 2 && sameLetters(name, f));
    if (near) return `Here, this function is called ${near}: write ${near}(…).`;
    if (!new RegExp(`\\b${name}\\s*\\(`, "i").test(body)) return `“${name}” is not known. A formula points to cells, such as B2, not to their names.`;
    return null;
  }
  const percent = /(\$?[A-Z]\$?\d+)\s*%/i.exec(body);
  if (percent && /Unexpected character “%”/.test(message)) return `Here, % only follows a number. After a cell, divide by 100: ${percent[1].toUpperCase()}/100.`;
  if (/^[=]/.test(body)) return "One = at the start is enough.";
  if (/Unexpected character “[€£$]”/.test(message)) return "Type numbers without a currency sign: 3, not €3.";
  if (/Unexpected character “["'“”]”/.test(message)) return "Formulas of this sheet work with numbers only, without quotes.";
  if (/Unexpected character “\^”/.test(message) || /\*\s*\*/.test(body)) return "There is no power sign here. Multiply the cell by itself: B2*B2.";
  if (/\d\s*\.\.+\s*[A-Z]/i.test(body)) return "Between the first and the last cell, write one colon: B2:B5.";
  if (/^Unexpected “,”/.test(message) && /(?:^|[^A-Z\d.$])\d+,\d/i.test(body)) return "In a formula, decimals use a dot: 1.5, not 1,5.";
  if (/(?:^|[^A-Z\d.$])\d{1,3}[ \u00a0\u202f]\d{3}(?!\d)/i.test(body)) return "Write numbers without spaces: 1000, not 1 000.";
  if (/Unexpected “X(?:\d*|[A-Z]\d+)”/.test(message)) return "To multiply, write * and not x.";
  if (/^\d+[A-Z]\b/i.test(body)) return "A cell starts with its letter: B2, not 2B.";
  const called = /\b(SUM|AVERAGE|MIN|MAX|ROUND|SQRT|IF)\b(?!\s*\()/i.exec(body);
  if (called) return `Open a parenthesis after ${called[1].toUpperCase()}: ${called[1].toUpperCase()}(…).`;
  if (/[-+*/(,;:]\s*$/.test(body)) return "A cell or a number is missing at the end.";
  if (/[-+*/(,;]\s*\)/.test(body) && /^Unexpected “\)”/.test(message)) return "A cell or a number is missing just before ).";
  if (count("(") > count(")")) return "A parenthesis is open: add the missing ).";
  if (count(")") > count("(")) return "There is one ) too many.";
  if (/^Unexpected “[,;]” after the end/.test(message)) return "A comma only separates the parts of a function, as in ROUND(B2, 2).";
  if (/^Unexpected “(?:[A-Z]+\$?\d*|[\d.]+)” after the end/.test(message)) return "A sign is missing between two values: + - * or /.";
  return null;
}

export function parse(text, tables = false) {
  try {
    return read(text, tables);
  } catch (error) {
    const better = isError(error) && typeof text === "string" && text.trim().startsWith("=") && text.length <= MAX_LENGTH ? advice(text, error, tables) : null;
    throw better ? err(error.code, better) : error;
  }
}

function read(text, tables) {
  if (typeof text !== "string" || !text.trim().startsWith("=")) throw err("#SYNTAX!", "A formula starts with =.");
  const tokens = tokenize(text.trim().slice(1), tables);
  if (!tokens.length) throw err("#SYNTAX!", "The formula is empty.");
  let pos = 0,
    depth = 0;
  const deeper = () => {
    if (++depth > MAX_DEPTH) throw err("#SYNTAX!", "Too many nested parentheses or functions for this sheet.");
  };
  const peek = () => tokens[pos];
  const take = (t) => {
    if (peek()?.t !== t) throw err("#SYNTAX!", peek() ? `Unexpected “${peek().text ?? peek().v ?? peek().t}”.` : "The formula ends too early.");
    return tokens[pos++];
  };
  function expr() {
    let node = term();
    while (peek() && (peek().t === "+" || peek().t === "-")) node = { type: "bin", op: tokens[pos++].t, a: node, b: term() };
    return node;
  }
  function term() {
    let node = factor();
    while (peek() && (peek().t === "*" || peek().t === "/")) node = { type: "bin", op: tokens[pos++].t, a: node, b: factor() };
    return node;
  }
  function factor() {
    if (peek()?.t === "-" || peek()?.t === "+") {
      const sign = tokens[pos++].t;
      deeper();
      const inner = factor();
      depth--;
      return sign === "-" ? { type: "neg", a: inner } : inner;
    }
    return primary();
  }
  // Texts joined with &: the whole formula, an argument, a branch of IF.
  function joined() {
    let node = expr();
    while (tables && peek()?.t === "&") pos++, (node = { type: "join", a: node, b: expr() });
    return node;
  }
  function condition() {
    if (tables && peek()?.t === "name" && ["AND", "OR"].includes(peek().v)) {
      const { v: name } = tokens[pos++];
      take("(");
      deeper();
      const all = [condition()];
      while (peek()?.t === "," || peek()?.t === ";") pos++, all.push(condition());
      take(")");
      depth--;
      return { type: "all", name, args: all };
    }
    if (hasTexts(tables) && peek()?.t === "name" && TEXT_TESTS.includes(peek().v)) {
      const { v: name } = tokens[pos++];
      take("(");
      deeper();
      const a = joined();
      take(")");
      depth--;
      return { type: "is", name, a };
    }
    const a = joined();
    const op = peek()?.t === "cmp" ? tokens[pos++].op : null;
    if (!op) throw err("#SYNTAX!", "IF starts with a comparison, as in IF(B2>=100, …, …): =, <>, <, <=, > or >=." + (hasTexts(tables) ? " To know if a text is there: IF(ISNUMBER(SEARCH(…)), …, …)." : ""));
    return { type: "cmp", op, a, b: joined() };
  }
  function primary() {
    const tok = peek();
    if (!tok) throw err("#SYNTAX!", "The formula ends too early.");
    if (tok.t === "num") return pos++, { type: "num", v: tok.v };
    if (tok.t === "cell") return pos++, { type: "ref", col: tok.col, row: tok.row, text: tok.text };
    if (tok.t === "text") return pos++, { type: "text", v: tok.v };
    if (tok.t === "(") {
      pos++;
      deeper();
      const inner = joined();
      take(")");
      depth--;
      return inner;
    }
    if (tok.t === "name") {
      pos++;
      const known = knownIn(tables);
      if (hasTexts(tables) && TEXT_TESTS.includes(tok.v)) throw err("#SYNTAX!", `${tok.v} only works as the first part of IF: IF(${tok.v}(SEARCH("a", A2)), 1, 0).`);
      if (tables && ["AND", "OR"].includes(tok.v)) throw err("#SYNTAX!", `${tok.v} only works as the first part of IF: IF(${tok.v}(B2>0, C2>0), 1, 0).`);
      if (!known.includes(tok.v)) throw err("#NAME?", `Unknown function “${tok.v}”. Available: ${known.join(", ")}.`);
      take("(");
      deeper();
      const args = [];
      if (tok.v === "IF") {
        const test = condition();
        const sep = () => {
          if (peek()?.t !== "," && peek()?.t !== ";") throw err("#SYNTAX!", "IF needs three parts: IF(condition, value if true, value if false).");
          pos++;
        };
        sep();
        const yes = joined();
        sep();
        const no = joined();
        take(")");
        depth--;
        return { type: "if", condition: test, yes, no };
      }
      if (peek()?.t !== ")")
        do {
          if (peek()?.t === "cell" && tokens[pos + 1]?.t === ":") {
            const from = tokens[pos];
            pos += 2;
            const to = take("cell");
            args.push({ type: "range", from: { col: from.col, row: from.row }, to: { col: to.col, row: to.row }, text: `${from.text}:${to.text}` });
          } else if (tables && tok.v === "VLOOKUP" && args.length === 3 && ["TRUE", "FALSE"].includes(peek()?.v)) args.push({ type: "num", v: tokens[pos++].v === "TRUE" ? 1 : 0 });
          else args.push(joined());
        } while ((peek()?.t === "," || peek()?.t === ";") && pos++ >= 0);
      take(")");
      depth--;
      return { type: "call", name: tok.v, args };
    }
    throw err("#SYNTAX!", `Unexpected “${tok.text ?? tok.t}”.`);
  }
  const tree = joined();
  if (tokens[pos]?.t === ":") throw err("#SYNTAX!", tables ? "A range like B2:B5 only works inside a function such as SUM or SUMIF." : "A range like B2:B5 only works inside SUM, AVERAGE, MIN or MAX.");
  if (tokens[pos]?.t === "cmp") throw err("#SYNTAX!", `A comparison (${tokens[pos].op}) only works as the first part of IF.`);
  if (/(?:^|[^A-Z\d.])\d+,\d/i.test(text) && tokens[pos]?.t === ",") throw err("#SYNTAX!", /(?:^|[^A-Z\d.])\d{1,3},\d{3}\.\d/i.test(text) ? "A number has no sign between the thousands, and its decimals use a dot: 1234.5." : "In a formula, decimals use a dot: 1.5, not 1,5.");
  if (pos < tokens.length) throw err("#SYNTAX!", `Unexpected “${tokens[pos].text ?? tokens[pos].v ?? tokens[pos].t}” after the end of the formula.`);
  return tree;
}

// Cells a formula reads, within the sheet's bounds. A reference or range
// reaching outside them is not expanded (evaluation reports #REF!), so a
// range like A1:Z99999 costs nothing.
export function references(tree, bounds = { cols: MAX_COLS, rows: MAX_ROWS }) {
  const out = new Set();
  const inside = (col, row) => col >= 0 && col < bounds.cols && row >= 1 && row <= bounds.rows;
  (function walk(n) {
    if (!n) return;
    if (n.type === "ref" && inside(n.col, n.row)) out.add(cellName(n.col, n.row));
    if (n.type === "range" && inside(n.from.col, n.from.row) && inside(n.to.col, n.to.row))
      for (let c = Math.min(n.from.col, n.to.col); c <= Math.max(n.from.col, n.to.col); c++)
        for (let r = Math.min(n.from.row, n.to.row); r <= Math.max(n.from.row, n.to.row); r++) out.add(cellName(c, r));
    if (n.a) walk(n.a);
    if (n.b) walk(n.b);
    for (const k of ["condition", "yes", "no"]) if (n[k]) walk(n[k]);
    (n.args ?? []).forEach(walk); // of a function, or of AND and OR
  })(tree);
  return [...out];
}

// Evaluates every cell of a sheet. `cells` maps "B2" to a number, a text
// label, or a string starting with "=" (a formula). `bounds` is the area
// shown (see sheetBounds). Returns name -> value (number, string or
// FormulaError).
// Correcting one answer reads the same formulas hundreds of times: keep the last
// trees. Nothing changes a tree after it is read.
const trees = new Map();
function treeOf(text, tables) {
  const key = `${tables} ${text}`;
  let tree = trees.get(key);
  if (!tree) {
    tree = parse(text, tables); // a refused formula throws, and is not kept
    if (trees.size >= 1000) trees.clear();
    trees.set(key, tree);
  }
  return tree;
}

// `only`: the cells wanted, with what they read; all of them by default.
export function evaluateSheet(cells, bounds = { cols: MAX_COLS, rows: MAX_ROWS }, tables = false, only = Object.keys(cells)) {
  const inGrid = (col, row) => col >= 0 && col < bounds.cols && row >= 1 && row <= bounds.rows;
  const values = {},
    visiting = new Set();
  function valueOf(name) {
    if (name in values) return values[name];
    const raw = cells[name];
    if (raw === undefined || raw === null || raw === "") return (values[name] = 0);
    if (typeof raw === "number") return (values[name] = raw);
    if (typeof raw === "string" && raw.trim().startsWith("=")) {
      if (visiting.has(name)) return err("#CIRC!", `${name} depends on itself (circular reference).`);
      visiting.add(name);
      let v;
      try {
        v = evalNode(treeOf(raw, tables));
      } catch (e) {
        v = isError(e) ? e : err("#SYNTAX!", "This formula cannot be read.");
      }
      visiting.delete(name);
      return (values[name] = v);
    }
    return (values[name] = String(raw));
  }
  function num(v) {
    if (isError(v)) return v;
    if (typeof v === "string") return err("#VALUE!", `“${v}” is text, not a number.`);
    return v;
  }
  // In a calculation, a sheet for texts reads "12" as 12, as spreadsheets do.
  const figure = (v) => num(hasTexts(tables) && typeof v === "string" ? (numberIn(v) ?? v) : v);
  const isEmpty = (x) => inGrid(x.col, x.row) && [undefined, null, ""].includes(cells[cellName(x.col, x.row)]);
  // Like evalNode, but undefined for an empty cell, also when IF, IFERROR or a
  // lookup hands it over: nothing in a text, 0 in a calculation, equal to both.
  function read(x) {
    if (x.type === "ref") return isEmpty(x) ? undefined : evalNode(x);
    if (tables && x.type === "if") {
      const yes = holds(x.condition);
      return isError(yes) ? yes : read(yes ? x.yes : x.no);
    }
    return tables && x.type === "call" && TABLE_FUNCTIONS.includes(x.name) ? tableCall(x.name, x.args) : evalNode(x);
  }
  const asText = (x) => read(x) ?? "";
  function cellValue(col, row, text) {
    if (!inGrid(col, row)) return err("#REF!", `${text} is outside the sheet shown (columns A–${String.fromCharCode(64 + bounds.cols)}, rows 1–${bounds.rows}).`);
    return valueOf(cellName(col, row));
  }
  function list(args) {
    const out = [];
    for (const a of args) {
      if (a.type === "range") {
        if (!inGrid(a.from.col, a.from.row) || !inGrid(a.to.col, a.to.row)) return err("#REF!", `${a.text} is outside the sheet.`);
        for (let c = Math.min(a.from.col, a.to.col); c <= Math.max(a.from.col, a.to.col); c++)
          for (let r = Math.min(a.from.row, a.to.row); r <= Math.max(a.from.row, a.to.row); r++) {
            const name = cellName(c, r);
            if (cells[name] === undefined || cells[name] === null || cells[name] === "") continue; // empty cells are skipped
            const v = valueOf(name);
            if (isError(v)) return v;
            if (typeof v === "number") out.push(v); // text in a range is skipped, as in spreadsheets
          }
      } else {
        if (a.type === "ref" && isEmpty(a)) continue; // AVERAGE(B2,B3): the same rule
        const v = num(evalNode(a));
        if (isError(v)) return v;
        out.push(v);
      }
    }
    return out;
  }
  // ---------- Sheets for tables ----------
  // A range as a table: { rows, cols, at(row, col) }, `at` gives undefined
  // for an empty cell. An error in a cell stays a value: only what is really
  // read makes the result an error.
  function table(name, a) {
    if (a?.type === "ref") a = { type: "range", from: a, to: a, text: a.text };
    if (a?.type !== "range") return err("#VALUE!", `${name} needs a range here, such as B2:B9.`);
    if (!inGrid(a.from.col, a.from.row) || !inGrid(a.to.col, a.to.row)) return err("#REF!", `${a.text} is outside the sheet.`);
    const [left, top] = [Math.min(a.from.col, a.to.col), Math.min(a.from.row, a.to.row)];
    return {
      text: a.text,
      rows: Math.abs(a.to.row - a.from.row) + 1,
      cols: Math.abs(a.to.col - a.from.col) + 1,
      at: (r, c) => {
        const cell = cellName(left + c, top + r);
        return cells[cell] === undefined || cells[cell] === null || cells[cell] === "" ? undefined : valueOf(cell);
      },
    };
  }
  const flat = (t) => Array.from({ length: t.rows * t.cols }, (_, i) => t.at(Math.floor(i / t.cols), i % t.cols));
  const ONLY = { SUMIF: [2, 3, "SUMIF(where to look, what to look for, what to add)"], AVERAGEIF: [2, 3, "AVERAGEIF(where to look, what to look for, what to average)"], COUNTIF: [2, 2, "COUNTIF(where to look, what to look for)"] };

  function conditional(name, args) {
    const several = name.endsWith("S");
    if (!several && (args.length < ONLY[name][0] || args.length > ONLY[name][1])) return err("#VALUE!", `Write ${ONLY[name][2]}.`);
    const counting = name.startsWith("COUNT");
    if (several && (args.length < (counting ? 2 : 3) || args.length % 2 !== (counting ? 0 : 1))) return err("#VALUE!", counting ? "Write COUNTIFS(range, criterion, range, criterion…)." : `Write ${name}(what to ${name === "SUMIFS" ? "add" : "average"}, range, criterion, range, criterion…).`);
    const pairs = several && !counting ? args.slice(1) : name === "COUNTIFS" ? args : args.slice(0, 2);
    const target = counting ? null : table(name, several ? args[0] : (args[2] ?? args[0]));
    if (isError(target)) return target;
    const tests = [];
    for (let i = 0; i < pairs.length; i += 2) {
      const range = table(name, pairs[i]);
      if (isError(range)) return range;
      const shape = target ?? tests[0]?.range;
      if (shape && (shape.rows !== range.rows || shape.cols !== range.cols)) return err("#VALUE!", `${range.text} and ${shape.text} must have the same size.`);
      if (pairs[i + 1].type === "range") return err("#VALUE!", `What to look for is one cell or one text, not the range ${pairs[i + 1].text}.`);
      const wanted = evalNode(pairs[i + 1]);
      if (isError(wanted)) return wanted;
      const holds = criterion(wanted);
      if (typeof holds === "string") return err("#VALUE!", holds);
      tests.push({ range, holds });
    }
    const lists = tests.map((t) => flat(t.range));
    const kept = lists[0].map((_, i) => i).filter((i) => tests.every((t, k) => !isError(lists[k][i]) && t.holds(lists[k][i])));
    if (counting) return kept.length;
    const all = flat(target);
    const values = kept.map((i) => all[i]);
    const broken = values.find(isError);
    if (broken) return broken;
    const xs = values.filter((v) => typeof v === "number");
    const sum = xs.reduce((s, x) => s + x, 0);
    if (name.startsWith("SUM")) return sum;
    return xs.length ? sum / xs.length : err("#DIV/0!", `${name} found no number to average.`);
  }

  const missing = (v) => err("#N/A", `${typeof v === "string" ? `“${v}”` : v} is not in the list.`);
  function lookup(name, args) {
    const wanted = args[0]?.type === "range" ? err("#VALUE!", `${name} looks for one value: a cell, not the range ${args[0].text}.`) : evalNode(args[0]);
    if (isError(wanted)) return wanted;
    if (name === "XLOOKUP") {
      if (args.length > 4) return err("#VALUE!", "Here, XLOOKUP takes four parts at most: XLOOKUP(value, where to look, what to bring back, if not found).");
      const [where, back] = [table(name, args[1]), table(name, args[2])];
      if (isError(where)) return where;
      if (isError(back)) return back;
      if (where.rows > 1 && where.cols > 1) return err("#VALUE!", `XLOOKUP looks in one column: ${where.text} has ${where.cols}.`);
      if (where.rows !== back.rows || where.cols !== back.cols) return err("#VALUE!", `${where.text} and ${back.text} must have the same size.`);
      const i = position(wanted, flat(where));
      return i < 0 ? (args[3] ? read(args[3]) : missing(wanted)) : flat(back)[i];
    }
    const from = table(name, args[1]);
    if (isError(from)) return from;
    const col = num(evalNode(args[2]));
    if (isError(col)) return col;
    if (!Number.isInteger(col) || col < 1) return err("#VALUE!", "The column number of VLOOKUP is 1 for the first column of the table, 2 for the next one.");
    if (col > from.cols) return err("#REF!", `${from.text} has ${from.cols} column${from.cols > 1 ? "s" : ""}: there is no column ${col}.`);
    const near = args[3] ? num(evalNode(args[3])) : 1;
    if (isError(near)) return near;
    const first = Array.from({ length: from.rows }, (_, r) => from.at(r, 0));
    const i = near ? band(wanted, first) : position(wanted, first);
    if (i === null) return err("#N/A", "Without FALSE at the end, VLOOKUP needs a first column sorted from smallest to largest. This one is not.");
    return i < 0 ? missing(wanted) : from.at(i, col - 1);
  }

  function tableCall(name, args) {
    if (name === "XLOOKUP" && args.length < 3) return err("#VALUE!", "Write XLOOKUP(value, where to look, what to bring back).");
    if (name === "VLOOKUP" && (args.length < 3 || args.length > 4)) return err("#VALUE!", "Write VLOOKUP(value, table, column number, FALSE).");
    if (name === "XLOOKUP" || name === "VLOOKUP") return lookup(name, args);
    if (name === "IFERROR") {
      if (args.length !== 2 || args.some((a) => a.type === "range")) return err("#VALUE!", "Write IFERROR(formula, value if it fails).");
      const v = read(args[0]);
      return isError(v) && v.code !== "#CIRC!" ? read(args[1]) : v;
    }
    if (name === "ABS") {
      const v = args.length === 1 && args[0].type !== "range" ? num(evalNode(args[0])) : err("#VALUE!", "ABS takes one number.");
      return isError(v) ? v : Math.abs(v);
    }
    if (name === "COUNT" || name === "COUNTA") {
      let n = 0;
      for (const a of args) {
        const t = a.type === "range" || a.type === "ref" ? table(name, a) : null;
        if (isError(t)) return t;
        for (const v of t ? flat(t) : [evalNode(a)]) if (name === "COUNTA" ? v !== undefined : typeof v === "number") n++;
      }
      return args.length ? n : err("#VALUE!", `${name} needs a range, such as B2:B9.`);
    }
    return conditional(name, args);
  }

  // true, false, or an error.
  function holds(c) {
    if (c.type === "all") {
      let result = c.name === "AND";
      for (const part of c.args) {
        const v = holds(part);
        if (isError(v)) return v;
        result = c.name === "AND" ? result && v : result || v;
      }
      return result;
    }
    if (c.type === "is") {
      const v = read(c.a);
      return isError(v) && v.code === "#CIRC!" ? v : c.name === "ISERROR" ? isError(v) : typeof v === "number";
    }
    let [a, b] = [read(c.a), read(c.b)];
    if (isError(a)) return a;
    if (isError(b)) return b;
    // D5="" and D5=0 are both true for an empty D5.
    a ??= typeof b === "string" ? "" : 0;
    b ??= typeof a === "string" ? "" : 0;
    if (c.op === "=" || c.op === "<>") {
      const same = typeof a === "string" && typeof b === "string" ? sameText(a, b) : a === b;
      return c.op === "=" ? same : !same;
    }
    for (const v of [a, b]) if (typeof v === "string") return err("#VALUE!", `“${v}” is text: ${c.op} compares numbers.`);
    return { "<": a < b, "<=": a <= b, ">": a > b, ">=": a >= b }[c.op];
  }

  function evalNode(n) {
    if (tables)
      switch (n.type) {
        case "text":
          return n.v;
        case "ref":
          return cellValue(n.col, n.row, n.text);
        case "join": {
          const [a, b] = [asText(n.a), asText(n.b)];
          return isError(a) ? a : isError(b) ? b : `${a}${b}`.slice(0, MAX_LENGTH);
        }
        case "if":
          return read(n) ?? 0;
        case "call":
          if (TABLE_FUNCTIONS.includes(n.name)) return read(n) ?? 0;
          if (TEXT_FUNCTIONS.includes(n.name) || DATE_FUNCTIONS.includes(n.name)) {
            const parts = [];
            for (const a of n.args) {
              if (a.type === "range") return err("#VALUE!", `${n.name} reads one ${TEXT_FUNCTIONS.includes(n.name) ? "text" : "date"} at a time: a cell, not the range ${a.text}.`);
              const v = asText(a);
              if (isError(v)) return v;
              parts.push(v);
            }
            const out = TEXT_FUNCTIONS.includes(n.name) ? textCall(n.name, parts) : dateCall(n.name, parts);
            return out?.code ? err(out.code, out.message) : typeof out === "string" ? out.slice(0, MAX_LENGTH) : out;
          }
      }
    switch (n.type) {
      case "num":
        return n.v;
      case "ref":
        return num(cellValue(n.col, n.row, n.text));
      case "neg": {
        const v = figure(evalNode(n.a));
        return isError(v) ? v : -v;
      }
      case "bin": {
        const a = figure(evalNode(n.a));
        if (isError(a)) return a;
        const b = figure(evalNode(n.b));
        if (isError(b)) return b;
        if (n.op === "/" && b === 0) return err("#DIV/0!", "Division by zero.");
        return { "+": a + b, "-": a - b, "*": a * b, "/": a / b }[n.op];
      }
      case "call": {
        if (n.name === "ROUND") {
          if (n.args.length < 1 || n.args.length > 2 || n.args.some((a) => a.type === "range")) return err("#VALUE!", "ROUND takes a number and, optionally, a number of decimals.");
          const x = num(evalNode(n.args[0]));
          const d = n.args[1] ? num(evalNode(n.args[1])) : 0;
          if (isError(x)) return x;
          if (isError(d)) return d;
          if (!Number.isInteger(d) || d < 0 || d > 10) return err("#VALUE!", "ROUND needs 0 to 10 decimals.");
          // 8.325 × 100 is 832.4999999999999 for a computer: 15 digits, as
          // spreadsheets keep, give 832.5 back, and 8.33.
          const f = 10 ** d;
          return (Math.sign(x) * Math.round(Number((Math.abs(x) * f).toPrecision(15)))) / f;
        }
        if (n.name === "SQRT") {
          if (n.args.length !== 1 || n.args[0].type === "range") return err("#VALUE!", "SQRT takes one number.");
          const x = num(evalNode(n.args[0]));
          if (isError(x)) return x;
          if (x < 0) return err("#VALUE!", "SQRT of a negative number.");
          return Math.sqrt(x);
        }
        if (!LIST_FUNCTIONS.includes(n.name)) return err("#NAME?", `Unknown function “${n.name}”.`);
        const xs = list(n.args);
        if (isError(xs)) return xs;
        if (n.name === "SUM") return xs.reduce((s, x) => s + x, 0);
        if (!xs.length) return err(n.name === "AVERAGE" ? "#DIV/0!" : "#VALUE!", `${n.name} of no numbers.`);
        if (n.name === "MIN") return Math.min(...xs);
        if (n.name === "MAX") return Math.max(...xs);
        return xs.reduce((s, x) => s + x, 0) / xs.length;
      }
      case "if": {
        // Condition first; then only the branch it selects is evaluated.
        const a = num(evalNode(n.condition.a));
        if (isError(a)) return a;
        const b = num(evalNode(n.condition.b));
        if (isError(b)) return b;
        const holds = { "=": a === b, "<>": a !== b, "<": a < b, "<=": a <= b, ">": a > b, ">=": a >= b }[n.condition.op];
        return num(evalNode(holds ? n.yes : n.no));
      }
      case "range":
        return err("#VALUE!", `A range like ${n.text} only works inside ${tables ? "a function such as SUM or SUMIF" : "SUM, AVERAGE, MIN or MAX"}.`);
    }
    return err("#SYNTAX!", "This formula cannot be read.");
  }
  for (const name of only) valueOf(name);
  return values;
}

// ---------- CSV export ----------
// Two exports, never mixed up:
//  - "values": what each cell shows (numbers, labels, error codes);
//  - "formulas": the formulas themselves, for learners who continue in a
//    real spreadsheet. Only formulas this parser accepts are written as
//    formulas (cell references, numbers, SUM, AVERAGE, MIN, MAX, ROUND,
//    SQRT, IF with a comparison): nothing that
//    could call out (HYPERLINK, WEBSERVICE, DDE…) can pass. Anything else
//    is written as text.
// Every text field is neutralised against CSV/formula injection (OWASP,
// checked Dec 2026): a field starting with = + - @ tab, carriage return or
// line feed, or their full-width forms (＝ ＋ － ＠), gets a leading
// apostrophe, so a spreadsheet opens it as text, not as a formula. Fields
// are quoted per RFC 4180 so a separator or quote cannot move a dangerous
// character to the start of a new cell. OWASP notes that Excel may drop
// the apostrophe after a save and re-open: the export says so.
const INJECTION = /^[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/;
export function csvField(v) {
  let text = typeof v === "number" ? (Number.isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : "") : isError(v) ? v.code : String(v ?? "");
  if (typeof v !== "number" && INJECTION.test(text)) text = "'" + text;
  return /[",\r\n;]/.test(text) || text !== text.trim() ? `"${text.replace(/"/g, '""')}"` : text;
}
export function toCSV(cells, bounds, mode = "values", tables = false, formats = {}) {
  // A date is written as a date, never as a number of days.
  const asWritten = (name, v) => (formats[name] === "date" && isDay(v) ? dateText(v) : v);
  if (mode !== "values" && mode !== "formulas") throw RangeError("mode is values or formulas");
  const values = evaluateSheet(cells, bounds, tables);
  const rows = [];
  for (let r = 1; r <= bounds.rows; r++) {
    const row = [];
    for (let c = 0; c < bounds.cols; c++) {
      const name = cellName(c, r);
      const raw = cells[name];
      if (mode === "formulas" && typeof raw === "string" && raw.trim().startsWith("=")) {
        let ok = true;
        try {
          parse(raw, tables);
        } catch {
          ok = false;
        }
        // A safe formula is written as is (quoted if it contains a comma).
        row.push(ok ? (/[",;]/.test(raw) ? `"${raw.trim().replace(/"/g, '""')}"` : raw.trim()) : csvField(raw));
      } else row.push(csvField(raw === undefined ? "" : asWritten(name, mode === "values" ? (values[name] ?? raw) : raw)));
    }
    rows.push(row.join(","));
  }
  return rows.join("\r\n") + "\r\n";
}
