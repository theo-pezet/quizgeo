// Queries that run, and answer another question than the one asked. SQLite says
// nothing. Read only after a check has failed; a doubt means silence: no query
// of the course may be suspected (sql-traps.test.mjs plays each trap in SQLite).

const END = /\b(?:GROUP\s+BY|HAVING|ORDER\s+BY|LIMIT|UNION|EXCEPT|INTERSECT|WINDOW)\b/i;
const AGGREGATE = /\b(?:COUNT|SUM|AVG|TOTAL|GROUP_CONCAT)\s*\(/i;
const KEYWORD = /^(?:ON|WHERE|JOIN|LEFT|INNER|CROSS|GROUP|ORDER|LIMIT|USING|SET|AS|NATURAL|FULL|RIGHT)$/i;

// Each SELECT with its own words: what is inside a nested SELECT is hidden, and
// so are the texts. Positions stay the same.
function selects(sql) {
  const bare = sql.replace(/'(?:[^']|'')*'/g, (t) => `'${"_".repeat(t.length - 2)}'`).replace(/--.*$/gm, (t) => " ".repeat(t.length));
  return [...bare.matchAll(/\bSELECT\b/gi)].slice(0, 20).map(({ index }) => {
    let depth = 0, out = "", hidden = 0;
    for (let i = index; i < bare.length; i++) {
      const c = bare[i];
      if (c === ")") { if (--depth < 0) break; if (depth < hidden) hidden = 0; }
      if (c === ";" && !depth) break;
      out += hidden && depth >= hidden ? " " : c;
      if (c === "(") { depth++; if (!hidden && /^\(\s*SELECT\b/i.test(bare.slice(i, i + 40))) hidden = depth; }
    }
    // One SELECT of a UNION at a time.
    const next = /\b(?:UNION|EXCEPT|INTERSECT)\b/i.exec(out);
    return { at: index, text: next ? out.slice(0, next.index) : out };
  });
}
function clause(text, start) {
  const m = start.exec(text);
  if (!m) return null;
  const from = m.index + m[0].length, end = END.exec(text.slice(from));
  return { at: m.index, from, text: text.slice(from, end ? from + end.index : text.length) };
}
function items(list) {
  const out = [];
  let depth = 0, now = "";
  for (const c of list) {
    if (c === "(") depth++;
    if (c === ")") depth--;
    if (c === "," && !depth) { out.push(now.trim()); now = ""; } else now += c;
  }
  return [...out, now.trim()].filter(Boolean);
}
const plain = (item) => /^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?(?=\s+AS\s+\w+$|\s+\w+$|$)/i.exec(item)?.[0];
const last = (name) => name.toLowerCase().split(".").at(-1);

// [position, advice] or null, for one SELECT.
function groupTrap({ text }) {
  const from = /\bFROM\b/i.exec(text);
  if (!from || /\bOVER\b/i.test(text)) return null;
  const list = text.slice(6, from.index).replace(/^\s*DISTINCT\b/i, "");
  if (!AGGREGATE.test(list) || /\b(?:MAX|MIN)\s*\(/i.test(list)) return null; // SQLite takes the row of the MAX
  const alone = items(list).map(plain).filter((name) => name && !/^(?:NULL|TRUE|FALSE)$/i.test(name));
  if (!alone.length) return null;
  const group = clause(text, /\bGROUP\s+BY\b/i);
  // WHERE city = 'Lyon': the column has one value only.
  if (!group && alone.some((name) => new RegExp(`\\b${last(name)}\\s*=`, "i").test(clause(text, /\bWHERE\b/i)?.text ?? ""))) return null;
  if (!group) return [from.index, `COUNT or SUM without GROUP BY gives one row for everything, and ${alone[0]} is then taken from any row. For one row per ${last(alone[0])}, add GROUP BY ${alone[0]}.`];
  const keys = items(group.text);
  // GROUP BY 1, GROUP BY id: one key is enough for the other columns.
  if (keys.some((key) => /^\d+$/.test(key) || /(?:^|[._])(?:id|key|code|email|name)$/i.test(key))) return null;
  const lost = alone.find((name) => !keys.some((key) => new RegExp(`\\b${last(name)}\\b`, "i").test(key)) && !new RegExp(`\\b${name.replace(".", "\\.")}\\s+AS\\s+(?:${keys.filter((k) => /^\w+$/.test(k)).join("|") || "-"})\\b`, "i").test(list));
  return lost ? [group.at, `${lost} is not in GROUP BY: each group has several, and SQLite shows any one of them. Add it to GROUP BY, or put it in a function such as COUNT or MAX.`] : null;
}
function joinTrap({ text }) {
  const linked = /\w+\.\w+\s*=\s*\w+\.\w+/.test(clause(text, /\bWHERE\b/i)?.text ?? "");
  for (const m of text.matchAll(/\b(?:(LEFT|CROSS|NATURAL)\s+)?(?:OUTER\s+|INNER\s+)?JOIN\s+(\w+)(?:\s+AS)?(?:\s+(\w+))?/gi)) {
    const name = m[3] && !KEYWORD.test(m[3]) ? m[3] : m[2], rest = text.slice(m.index + m[0].length - (m[3] && name !== m[3] ? m[3].length : 0));
    if (!linked && !/^(?:CROSS|NATURAL)$/i.test(m[1] ?? "") && !/^\s*(?:ON|USING)\b/i.test(rest) && /^\s*(?:$|WHERE\b|GROUP\b|ORDER\b|LIMIT\b|JOIN\b|LEFT\b)/i.test(rest)) return [m.index, `This JOIN has no ON, so every row of ${m[2]} meets every other row. Write ON, then the two columns that must be equal.`];
    if (!/^LEFT$/i.test(m[1] ?? "")) continue;
    const where = clause(text, /\bWHERE\b/i);
    if (where && !new RegExp(`\\b${name}\\.\\w+\\s+IS\\s+(?:NOT\\s+)?NULL\\b|\\bOR\\b`, "i").test(where.text)) {
      const c = new RegExp(`(?:^|[\\s(])(${name}\\.\\w+)\\s*(?:=|<|>|!=|(?:NOT\\s+)?(?:LIKE|IN|BETWEEN)\\b)`, "i").exec(where.text);
      if (c) return [where.from + c.index, `This condition undoes the LEFT JOIN: a row without a match has NULL in ${c[1]}, and WHERE drops it. To keep these rows, move the condition after ON, with AND.`];
    }
    if (/\bGROUP\s+BY\b/i.test(text) && !where) {
      const star = /\bCOUNT\s*\(\s*\*\s*\)/i.exec(text);
      if (star) return [star.index, `After a LEFT JOIN, COUNT(*) gives 1 where nothing matched: the row itself is counted. Count a column of the other table, such as COUNT(${name}.id).`];
    }
  }
  const same = /\bON\s+(\w+\.\w+)\s*=\s*(\w+\.\w+)/i.exec(text);
  return same && same[1].toLowerCase() === same[2].toLowerCase() ? [same.index, `${same[1]} is compared with itself, so every row meets every other row. Write one column of each table.`] : null;
}
const NAMED = "Between simple quotes, a name is a text, the same on every row. Write the name of the column without quotes.";
// In the whole query, texts included.
const SHAPES = [
  [/\bCOUNT\s*\([^()]*\)\s*\/\s*COUNT\s*\(/i, (m, sql) => /\d\.\d+\s*\*\s*\(?$/.test(sql.slice(0, m.index)) ? null : "Both sides are whole numbers, so SQLite cuts the result: 1 / 2 gives 0. Write 1.0 * COUNT(…) / COUNT(…)."],
  [/\b(?:ORDER|GROUP)\s+BY\s+'[A-Za-z_]\w*'/i, () => NAMED],
  [/\b(?:WHERE|AND|OR)\s+'[A-Za-z_]\w*'\s*(?:[<>]=?|=|<>|!=|LIKE\b)\s*['\d]/i, () => NAMED],
  [/\b([A-Za-z_][\w.]*)\s*=\s*('[^']*')\s+AND\s+([A-Za-z_][\w.]*)\s*=\s*('[^']*')/i, (m) => m[1].toLowerCase() === m[3].toLowerCase() && m[2] !== m[4] ? `The same row cannot have two values in ${m[1]}, so nothing passes. Write OR, or ${m[1]} IN (${m[2]}, ${m[4]}).` : null],
  [/\bBETWEEN\s+(-?[\d.]+)\s+AND\s+(-?[\d.]+)/i, (m) => Number(m[1]) > Number(m[2]) ? `BETWEEN takes the smaller number first: BETWEEN ${m[2]} AND ${m[1]}. The other way round, nothing passes.` : null],
  [/\bLIKE\s+'(?:\*[^']*|[^'%]*\*)'/i, () => "In LIKE, the sign for “anything” is %, not *: name LIKE '%lamp%'."],
  [/\bstrftime\s*\(\s*'%[mdHM]'[^)]*\)\s*(?:=|<>|!=)\s*(?:(\d+)|'(\d)')/i, (m) => `strftime gives a text on two signs, such as '01'. Compare with '${(m[1] ?? m[2]).padStart(2, "0")}'.`],
  [/\bstrftime\s*\(\s*'%Y'[^)]*\)\s*(?:=|<>|!=|[<>]=?)\s*(\d{4})\b/i, (m) => `strftime gives a text, and a text is never equal to a number. Compare with '${m[1]}'.`],
  [/\bSELECT\s+DISTINCT\s*\(\s*[\w.]+\s*\)\s*,/i, () => "DISTINCT looks at the whole row, not at the column in ( ). To keep one row per value, use GROUP BY."],
  [/\bWHERE\b(?:(?!\b(?:GROUP|ORDER|SELECT)\b)[^()])*?\bOR\b(?:(?!\b(?:GROUP|ORDER|SELECT)\b)[^()])*?\bAND\b/i, (m) => /\bBETWEEN\b/i.test(m[0]) ? null : "SQL reads AND before OR: a OR b AND c means a OR (b AND c). Put ( ) around the OR."],
];
const EVERY_ROW = [[/\bDELETE\s+FROM\s+(\w+)\s*(?:;\s*)?$/i, (m) => `Without WHERE, this empties the whole ${m[1]} table. For some rows only, add WHERE and a condition.`], [/\bUPDATE\s+(\w+)\s+SET\b(?:(?!\bWHERE\b)[^;])*(?:;\s*)?$/i, (m) => `Without WHERE, this changes every row of ${m[1]}. For some rows only, add WHERE and a condition.`]];

export function sqlTrap(sql) {
  for (const select of selects(sql)) {
    const found = joinTrap(select) ?? groupTrap(select);
    if (found) return [select.at + found[0], found[1]];
  }
  for (const [pattern, say] of [...SHAPES, ...EVERY_ROW]) {
    const m = pattern.exec(sql), text = m && say(m, sql);
    if (text) return [m.index + m[0].length - 1, text];
  }
  return null;
}
