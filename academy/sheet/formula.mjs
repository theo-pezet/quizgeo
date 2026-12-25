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

function tokenize(text) {
  if (text.length > MAX_LENGTH) throw err("#SYNTAX!", `Formulas are limited to ${MAX_LENGTH} characters in this sheet.`);
  const src = text.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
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
    if ("+-*/(),;:".includes(c)) {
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
export function shiftFormula(text, dRow, dCol = 0) {
  parse(text); // throws on anything the grammar does not allow
  const body = text.trim().slice(1);
  const src = body.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  let out = "",
    last = 0;
  for (const tok of tokenize(body)) {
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
function advice(text, { message }) {
  const body = text.trim().slice(1);
  if (!/^(Unexpected|Unknown|The formula ends)/.test(message)) return null; // already precise
  const count = (sign) => body.split(sign).length - 1;
  const name = /^Unknown function “([A-Z]+)”/.exec(message)?.[1];
  if (name) {
    const near = OTHER_NAMES[name] ?? FUNCTIONS.find((f) => f.length > 2 && sameLetters(name, f));
    if (near) return `Here, this function is called ${near}: write ${near}(…).`;
    if (!new RegExp(`\\b${name}\\s*\\(`, "i").test(body)) return `“${name}” is not known. A formula points to cells, such as B2, not to their names.`;
    return null;
  }
  if (/^[=]/.test(body)) return "One = at the start is enough.";
  if (/Unexpected character “[€£$]”/.test(message)) return "Type numbers without a currency sign: 3, not €3.";
  if (/Unexpected character “["'“”]”/.test(message)) return "Formulas of this sheet work with numbers only, without quotes.";
  if (/Unexpected character “\^”/.test(message) || /\*\s*\*/.test(body)) return "There is no power sign here. Multiply the cell by itself: B2*B2.";
  if (/\d\s*\.\.+\s*[A-Z]/i.test(body)) return "Between the first and the last cell, write one colon: B2:B5.";
  if (/^Unexpected “,”/.test(message) && /(?<![A-Z\d.$])\d+,\d/i.test(body)) return "In a formula, decimals use a dot: 1.5, not 1,5.";
  if (/(?<![A-Z\d.$])\d{1,3}[ \u00a0\u202f]\d{3}(?!\d)/i.test(body)) return "Write numbers without spaces: 1000, not 1 000.";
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

export function parse(text) {
  try {
    return read(text);
  } catch (error) {
    const better = isError(error) && typeof text === "string" && text.trim().startsWith("=") && text.length <= MAX_LENGTH ? advice(text, error) : null;
    throw better ? err(error.code, better) : error;
  }
}

function read(text) {
  if (typeof text !== "string" || !text.trim().startsWith("=")) throw err("#SYNTAX!", "A formula starts with =.");
  const tokens = tokenize(text.trim().slice(1));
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
  function primary() {
    const tok = peek();
    if (!tok) throw err("#SYNTAX!", "The formula ends too early.");
    if (tok.t === "num") return pos++, { type: "num", v: tok.v };
    if (tok.t === "cell") return pos++, { type: "ref", col: tok.col, row: tok.row, text: tok.text };
    if (tok.t === "(") {
      pos++;
      deeper();
      const inner = expr();
      take(")");
      depth--;
      return inner;
    }
    if (tok.t === "name") {
      pos++;
      if (!FUNCTIONS.includes(tok.v)) throw err("#NAME?", `Unknown function “${tok.v}”. Available: ${FUNCTIONS.join(", ")}.`);
      take("(");
      deeper();
      const args = [];
      if (tok.v === "IF") {
        const a = expr();
        const op = peek()?.t === "cmp" ? tokens[pos++].op : null;
        if (!op) throw err("#SYNTAX!", "IF starts with a comparison, as in IF(B2>=100, …, …): =, <>, <, <=, > or >=.");
        const condition = { type: "cmp", op, a, b: expr() };
        const sep = () => {
          if (peek()?.t !== "," && peek()?.t !== ";") throw err("#SYNTAX!", "IF needs three parts: IF(condition, value if true, value if false).");
          pos++;
        };
        sep();
        const yes = expr();
        sep();
        const no = expr();
        take(")");
        depth--;
        return { type: "if", condition, yes, no };
      }
      if (peek()?.t !== ")")
        do {
          if (peek()?.t === "cell" && tokens[pos + 1]?.t === ":") {
            const from = tokens[pos];
            pos += 2;
            const to = take("cell");
            args.push({ type: "range", from: { col: from.col, row: from.row }, to: { col: to.col, row: to.row }, text: `${from.text}:${to.text}` });
          } else args.push(expr());
        } while ((peek()?.t === "," || peek()?.t === ";") && pos++ >= 0);
      take(")");
      depth--;
      return { type: "call", name: tok.v, args };
    }
    throw err("#SYNTAX!", `Unexpected “${tok.text ?? tok.t}”.`);
  }
  const tree = expr();
  if (tokens[pos]?.t === ":") throw err("#SYNTAX!", "A range like B2:B5 only works inside SUM, AVERAGE, MIN or MAX.");
  if (tokens[pos]?.t === "cmp") throw err("#SYNTAX!", `A comparison (${tokens[pos].op}) only works as the first part of IF.`);
  if (/(?<![A-Z\d.])\d+,\d/i.test(text) && tokens[pos]?.t === ",") throw err("#SYNTAX!", "In a formula, decimals use a dot: 1.5, not 1,5.");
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
    (n.args ?? []).forEach(walk);
  })(tree);
  return [...out];
}

// Evaluates every cell of a sheet. `cells` maps "B2" to a number, a text
// label, or a string starting with "=" (a formula). `bounds` is the area
// shown (see sheetBounds). Returns name -> value (number, string or
// FormulaError).
export function evaluateSheet(cells, bounds = { cols: MAX_COLS, rows: MAX_ROWS }) {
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
        v = evalNode(parse(raw));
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
        const v = num(evalNode(a));
        if (isError(v)) return v;
        out.push(v);
      }
    }
    return out;
  }
  function evalNode(n) {
    switch (n.type) {
      case "num":
        return n.v;
      case "ref":
        return num(cellValue(n.col, n.row, n.text));
      case "neg": {
        const v = num(evalNode(n.a));
        return isError(v) ? v : -v;
      }
      case "bin": {
        const a = num(evalNode(n.a));
        if (isError(a)) return a;
        const b = num(evalNode(n.b));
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
          const f = 10 ** d;
          return (Math.sign(x) * Math.round(Math.abs(x) * f + Number.EPSILON)) / f;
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
        return err("#VALUE!", `A range like ${n.text} only works inside SUM, AVERAGE, MIN or MAX.`);
    }
    return err("#SYNTAX!", "This formula cannot be read.");
  }
  for (const name of Object.keys(cells)) valueOf(name);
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
export function toCSV(cells, bounds, mode = "values") {
  if (mode !== "values" && mode !== "formulas") throw RangeError("mode is values or formulas");
  const values = evaluateSheet(cells, bounds);
  const rows = [];
  for (let r = 1; r <= bounds.rows; r++) {
    const row = [];
    for (let c = 0; c < bounds.cols; c++) {
      const name = cellName(c, r);
      const raw = cells[name];
      if (mode === "formulas" && typeof raw === "string" && raw.trim().startsWith("=")) {
        let ok = true;
        try {
          parse(raw);
        } catch {
          ok = false;
        }
        // A safe formula is written as is (quoted if it contains a comma).
        row.push(ok ? (/[",;]/.test(raw) ? `"${raw.trim().replace(/"/g, '""')}"` : raw.trim()) : csvField(raw));
      } else row.push(csvField(raw === undefined ? "" : mode === "values" ? (values[name] ?? raw) : raw));
    }
    rows.push(row.join(","));
  }
  return rows.join("\r\n") + "\r\n";
}
