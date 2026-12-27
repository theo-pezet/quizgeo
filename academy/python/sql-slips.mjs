// SQLite often says only where it stopped: near "name": syntax error. The query
// itself, read in the code that ran, tells which slip it is. Returns null when
// nothing is certain: the general advice then applies.
import { dialectSlip } from "./sql-dialects.mjs";
import { sqlHabit } from "./sql-habits.mjs";
const WORDS = "SELECT DISTINCT FROM WHERE GROUP ORDER BY HAVING LIMIT JOIN LEFT INNER ON AS AND OR NOT NULL IS IN LIKE BETWEEN CASE WHEN THEN ELSE END WITH UNION ALL DESC ASC OVER PARTITION EXISTS".split(" ");
const FUNCTIONS = "COUNT SUM AVG MIN MAX ROUND STRFTIME COALESCE LENGTH LOWER UPPER TRIM REPLACE INSTR SUBSTR DATE JULIANDAY LAG ROW_NUMBER RANK".split(" ");
const STARTS = "SELECT WITH CREATE INSERT UPDATE DELETE DROP PRAGMA BEGIN ALTER EXPLAIN REPLACE".split(" ");

// One letter missing, added, changed, or two swapped.
export function oneSlip(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
const near = (word, known) => (word.length < 3 ? null : known.find((k) => k.length > 2 && oneSlip(word.toUpperCase(), k.toUpperCase())) ?? null);

// The texts of the program that hold a query.
export function queriesIn(source) {
  const out = [];
  for (const m of source.matchAll(/"""([\s\S]*?)"""|'''([\s\S]*?)'''|"((?:[^"\\\n]|\\.)*)"/g)) {
    const text = m[1] ?? m[2] ?? m[3];
    if (/\b(?:SELECT|FROM|WHERE|JOIN)\b|^\s*(?:SHOW\s+(?:TABLES|COLUMNS)|DESC(?:RIBE)?\s+\w+\s*;?\s*$|USE\s+\w+\s*;?\s*$|TRUNCATE\s|ALTER\s+TABLE|(?:INSERT|UPDATE|DELETE)\s+\w|\\d)/i.test(text)) out.push(text);
  }
  return out;
}

export function sqlSlip(message, source) {
  const queries = source ? queriesIn(source) : [];
  let m = /^near "([^"]+)": syntax error|^no such (?:column|table|function): (?:\w+\.)?(\w+)/.exec(message);
  const other = dialectSlip(message, queries) ?? sqlHabit(message, queries);
  if (other) return other;
  if (/^a JOIN clause is required before ON/.test(message)) return "The word JOIN is missing before the table that ON speaks about.";
  // WHERE status = "paid", next to COUNT(*) AS paid: double quotes hold a name.
  if (/^misuse of aggregate/.test(message))
    for (const q of queries)
      for (const [, text] of q.matchAll(/(?:=|<>|!=|\bIN\s*\(|\bLIKE)\s*"([^"\n]+)"/gi))
        if (new RegExp(`\\bAS\\s+${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\w)`, "i").test(q)) return `In SQL, double quotes hold a name, and ${text} is also the name of a result here. For a text, use single quotes: '${text}'.`;
  if (!m) return null;
  const word = m[1] ?? m[2];
  const with_ = queries.filter((q) => q.toUpperCase().includes(word.toUpperCase()));
  if (with_.length !== 1) return null; // which query stopped is not known
  const query = with_[0].replace(/--.*$/gm, "");
  const bare = query.replace(/'[^']*'/g, "''");
  const names = [...new Set(bare.match(/[A-Za-z_]\w*/g) ?? [])];

  if ((m = /^no such function: (\w+)/.exec(message))) {
    const right = near(m[1], FUNCTIONS);
    return right ? `Did you mean ${right}?` : null;
  }
  if ((m = /^no such (column|table): (?:(\w+)\.)?(\w+)$/.exec(message))) {
    const [, kind, table, name] = m;
    const tables = [...bare.matchAll(/\b(?:FROM|JOIN)\s+([A-Za-z_]\w*)/gi)].map((t) => t[1]);
    if (kind === "column" && !table) {
      const start = tables.find((t) => name.startsWith(t) && name.length > t.length + 1);
      if (start) return `A dot is missing: ${start}.${name.slice(start.length)}.`;
    }
    const others = names.filter((n) => n !== name && n !== table && !WORDS.includes(n.toUpperCase()));
    if (table && !tables.includes(table)) {
      const right = near(table, tables);
      if (right) return `The query reads ${right}, not ${table}: write ${right}.${name}.`;
    }
    const right = near(name, others);
    return right && !(kind === "column" && tables.includes(right)) ? `The query also says ${right}: one of the two is misspelled.` : null;
  }

  // near "…": what stands just before it matters most.
  const first = /^\s*([A-Za-z]+)/.exec(bare)?.[1] ?? "";
  if (!STARTS.includes(first.toUpperCase())) {
    const right = near(first, STARTS);
    return right ? `Did you mean ${right}?` : "A query starts with SELECT, or with WITH.";
  }
  if ((query.split("'").length - 1) % 2) return "A quote ' is missing in this query: a text starts and ends with one.";
  const [opened, closed] = [bare.split("(").length, bare.split(")").length];
  const at = new RegExp(`${/^\w/.test(word) ? "\\b" : "\\B"}${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w])`, "gi");
  const glued = /\b(GROUP|ORDER|LEFT)(BY|JOIN)\b/i.exec(bare);
  if (glued) return `Write ${glued[1].toUpperCase()} ${glued[2].toUpperCase()} in two words.`;
  const taken = /\b(FROM|JOIN)\s+(ORDER|GROUP)\b/i.exec(bare);
  if (taken) return `${taken[2]} is a word of SQL, not a table. Is the table called ${taken[2].toLowerCase()}s?`;
  const alone = /\b(GROUP|ORDER)\s+(?!BY\b)/i.exec(bare);
  if (alone) return `${alone[1].toUpperCase()} is always followed by BY.`;
  // A table or a name of the query is not a misspelled word of SQL: orders, ORDER.
  const isName = (w) => new RegExp(`\\b${w}\\.|\\b(?:FROM|JOIN|AS)\\s+${w}\\b`, "i").test(bare);
  const slips = new Set();
  for (const hit of bare.matchAll(at)) {
    const before = bare.slice(0, hit.index).trimEnd();
    const last = /([A-Za-z_]\w*)$/.exec(before)?.[1];
    for (const w of [last, word]) {
      const right = w && !WORDS.includes(w.toUpperCase()) ? near(w, WORDS.concat(FUNCTIONS)) : null;
      if (right && !isName(w)) slips.add(right);
    }
  }
  if (slips.size === 1) return `Did you mean ${[...slips][0]}?`;
  if (opened !== closed) return opened > closed ? "Count the ( and the ) of this query: one ) is missing." : "Count the ( and the ) of this query: one ( is missing.";
  const joined = /\bJOIN\s+([A-Za-z_]\w*)\s+(?!ON\b)[A-Za-z_]\w*\./i.exec(bare);
  if (word === ".") return joined ? `The word ON is missing after JOIN ${joined[1]}.` : null;
  if (/^\d/.test(word) && new RegExp(`\\)\\s+${word}\\b`).test(bare)) return `A comma is missing before ${word}.`;
  if (word === "(") {
    const calls = [...bare.matchAll(new RegExp(`([A-Za-z_][\\w.]*|\\))\\s+(${FUNCTIONS.join("|")})\\s*\\(`, "gi"))].filter((c) => !WORDS.includes(c[1].toUpperCase()));
    return calls.length === 1 ? `${calls[0][1]} and ${calls[0][2]} follow each other: a comma is missing between them.` : null;
  }
  if (/^[A-Za-z_]\w*$/.test(word) && !WORDS.includes(word.toUpperCase())) {
    const pairs = [...bare.matchAll(new RegExp(`([A-Za-z_][\\w.]*|\\))\\s+(${word}[\\w.]*)`, "gi"))].filter((p) => !WORDS.includes(p[1].toUpperCase()) || /^(?:DESC|ASC|END|NULL)$/i.test(p[1]));
    if (pairs.length === 1) return `${pairs[0][1]} and ${pairs[0][2]} follow each other. A comma is missing between them, or a word such as FROM, AS, ON or AND.`;
  }
  return null;
}
