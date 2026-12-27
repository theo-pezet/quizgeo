// Code that runs and gives a wrong result says nothing about the cause. A few
// slips of beginners can be read in the shape of the code: a return inside the
// loop, a total that starts again at each turn. This looks for them, and only
// after a check has failed. It proposes, it does not grade.
//
// The code is read line by line, without running it. A doubt means silence:
// no solution of the course may be suspected (logic-slips.test.mjs).

import { sqlTrap } from "./sql-traps.mjs";

const IN_PLACE = "sort|append|extend|reverse|insert";
const NEW_TEXT = "strip|lstrip|rstrip|lower|upper|title|capitalize|replace|split|removeprefix|removesuffix|zfill";
const NEW_TABLE = "sort_values|dropna|fillna|rename|drop_duplicates|reset_index|set_index|astype|drop|merge|assign|sort_index";
const escaped = (name) => name.replace(/[.$]/g, "\\$&");
const has = (text, name) => new RegExp(`(?:^|[^\\w.])${escaped(name)}(?!\\w)`).test(text);

// SQL that runs and answers something else, without any error.
const SQL_SLIPS = [
  [/\b(?:WHERE|AND|OR|ON|WHEN)\s+[\w.]+\s*(?:=|<>|!=)\s*NULL\b/i, "In SQL, nothing is equal to NULL, not even NULL: this condition never keeps a row. Write IS NULL, or IS NOT NULL."],
  [/\bCAST\s*\(\s*[\w.]+\s+AS\s+DATE(?:TIME)?\s*\)/i, "SQLite has no type for dates: CAST … AS DATE keeps only the first number, the year. Write date(day)."],
  [/(?:BETWEEN|[<>]=?)\s*'\d{1,2}\/\d{1,2}\/\d{4}'/i, "SQLite compares these dates as texts, sign by sign: '31/01/2026' comes after '01/12/2026'. Dates written 2026-01-31 sort well."],
  [/\+\s*'T+'|'T+'\s*\+/, "In SQLite, + adds numbers, and a text counts as 0. To join texts, write ||: city || ' shop'."],
  [/(?:=|<>|!=)\s*'[^']*'\s+(?:OR|AND)\s+'[^']*'(?!\s*(?:[<>=!]|\|\||(?:NOT\s+)?(?:IN|LIKE|BETWEEN)\b|IS\b))/i, "A text alone after OR is not a condition. Name the column again: status = 'paid' OR status = 'sent'. Or write status IN ('paid', 'sent')."],
  [/(?:^|[\s(])\d[\d.]*\s*<=?\s*[A-Za-z_][\w.]*\s*<=?\s*\d/, "SQL does not read 10 < price < 30 as a range: it compares the first two, then compares 0 or 1 with 30. Write price > 10 AND price < 30."],
  [/(?:=|<>|!=)\s*'(?:%(?![sd]')[^'%]+%?|[^'%]*[^'%\d\s]%)'/, "The % sign means “anything” only after LIKE: name LIKE 'L%'. After =, it is an ordinary sign."],
];

// One entry per statement: texts are emptied, comments removed, and a statement
// that goes on over several lines is put back on one.
export function statements(code) {
  const out = [];
  let bare = "", raw = "", depth = 0, line = 1, start = 1, quote = "";
  const push = () => {
    if (bare.trim()) out.push({ line: start, indent: bare.match(/^ */)[0].length, text: bare.trim(), raw: raw.trim() });
    bare = raw = "";
  };
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === "\n") line++;
    if (quote) {
      raw += c;
      if (c === "\\") { raw += code[++i] ?? ""; if (code[i] === "\n") line++; }
      else if (code.startsWith(quote, i)) { raw += quote.slice(1); i += quote.length - 1; bare += '"'; quote = ""; }
      else if (c === "\n" && quote.length === 1) return []; // not closed: Python has already said so
      continue;
    }
    if (c === '"' || c === "'") { quote = code.startsWith(c.repeat(3), i) ? c.repeat(3) : c; raw += quote; i += quote.length - 1; bare += '"'; continue; }
    if (c === "#") { while (i + 1 < code.length && code[i + 1] !== "\n") i++; continue; }
    if (c === "\n") {
      if (depth > 0) { bare += " "; raw += " "; } else { push(); start = line; }
      continue;
    }
    if ("([{".includes(c)) depth++;
    if (")]}".includes(c)) depth--;
    if (!bare.trim() && c !== " ") start = line;
    bare += c === "\t" ? "    " : c;
    raw += c;
  }
  push();
  return out;
}

function read(code) {
  const all = statements(code);
  const inside = (i) => { let j = i + 1; while (j < all.length && all[j].indent > all[i].indent) j++; return all.slice(i + 1, j); };
  const direct = (block) => block.filter((s) => s.indent === block[0].indent);
  // What follows a block at the same level, inside the same function.
  const after = (i) => { let j = i + 1 + inside(i).length; const from = j; while (j < all.length && all[j].indent >= all[i].indent) j++; return all.slice(from, j); };
  const before = (i) => { let j = i; while (j > 0 && all[j - 1].indent >= all[i].indent) j--; return all.slice(j, i).filter((s) => s.indent === all[i].indent); };
  return { all, inside, direct, after, before };
}

const LOOP = /^(?:async )?for\b/;
const SCOPE = /^(?:async )?(?:def|class)\b/;

// name of the slip -> (statement, its index, the code read) => advice or null
const SLIPS = {
  "return-in-loop": (s, i, { inside, direct }) => {
    if (!LOOP.test(s.text)) return null;
    const body = inside(i);
    if (!body.length) return null;
    const found = direct(body).find((x) => /^return\b/.test(x.text));
    // “Try the next one if this one does not fit” ends on the first that fits.
    if (found && body.some((x) => x.line < found.line && /^(?:continue|try:)/.test(x.text))) return null;
    return found && [found.line, "This return is inside the loop, so the function stops at the first item. If the loop must read everything, move this line 4 spaces to the left."];
  },
  "both-return": (s, i, { all, inside, direct }) => {
    if (!LOOP.test(s.text)) return null;
    const body = inside(i), ends = (x) => { const b = x && inside(all.indexOf(x)); return b?.length > 0 && /^return\b/.test(direct(b).at(-1).text); };
    if (!body.length) return null;
    const own = direct(body), last = own.at(-1);
    if (last.text !== "else:" || !/^(?:if|elif)\b/.test(own.at(-2)?.text ?? "") || !ends(last)) return null;
    let k = own.length - 2;
    while (k > 0 && /^elif\b/.test(own[k].text)) { if (!ends(own[k])) return null; k--; }
    return ends(own[k]) ? [last.line, "Every side of this if returns, so the function always stops at the first item. Keep in the loop only the return that can decide early. Put the other one after the loop."] : null;
  },
  "reset-in-loop": (s, i, { all, inside, direct, after }) => {
    if (!LOOP.test(s.text)) return null;
    const body = inside(i);
    if (!body.length) return null;
    const nested = new Set(body.filter((x) => /^(?:(?:async )?for|while)\b/.test(x.text)).flatMap((x) => inside(all.indexOf(x))));
    for (const x of direct(body)) {
      const name = /^(\w+)\s*=\s*(?:0|0\.0|\[\]|\{\}|""|set\(\)|dict\(\)|list\(\))$/.exec(x.text)?.[1];
      if (!name) continue;
      const adds = body.some((y) => y.line > x.line && !nested.has(y) && new RegExp(`^${name}(?:\\s*\\+=|\\.(?:append|add|extend)\\(|\\[.*\\]\\s*\\+?=)`).test(y.text));
      if (adds && after(i).some((y) => has(y.text, name)) && !body.some((y) => y.line > x.line && !new RegExp(`^${name}\\b`).test(y.text) && has(y.text, name)))
        return [x.line, `${name} starts again at each turn of the loop, so only the last item counts. Move this line above the for.`];
    }
    return null;
  },
  "replaced-not-added": (s, i, { inside, after, before }) => {
    if (!LOOP.test(s.text)) return null;
    const body = inside(i);
    for (const x of before(i)) {
      const name = /^(\w+)\s*=\s*(?:0|0\.0)$/.exec(x.text)?.[1];
      if (!name || has(s.text, name)) continue;
      const uses = body.filter((y) => has(y.text, name));
      if (uses.length === 1 && !uses[0].text.endsWith("...") && new RegExp(`^${name}\\s*=[^=]`).test(uses[0].text) && !has(uses[0].text.replace(/^\w+/, ""), name) && after(i).some((y) => has(y.text, name)))
        return [uses[0].line, `${name} takes a new value at each turn, so only the last one is left. To add them up, write ${name} += …`];
    }
    return null;
  },
  "after-loop": (s, i, { all, inside, after, before }) => {
    if (!LOOP.test(s.text)) return null;
    const body = inside(i), next = after(i)[0];
    const m = next && next.indent === s.indent && /^(\w+)(?:\.(?:append|add)\((.*)\)|\s*\+=\s*(.*))$/.exec(next.text);
    if (!m || body.some((y) => has(y.text, m[1]))) return null;
    const known = before(i).map((x) => x.text).join("\n");
    const born = [...(/^(?:async )?for (.+?) in\b/.exec(s.text.replace(/\s+/g, " "))?.[1] ?? "").matchAll(/\w+/g), ...body.map((y) => /^(\w+)\s*=[^=]/.exec(y.text)?.[1]).filter(Boolean).map((n) => [n])].map(([n]) => n);
    return born.some((n) => has(m[2] ?? m[3], n) && !has(known, n)) && all.includes(next) ? [next.line, "This line is after the loop: it runs once, with the last item only. To do it for every item, move it 4 spaces to the right."] : null;
  },
  "shrinking-list": (s, i, { inside }) => {
    const name = /^for\s+\w+\s+in\s+(\w+)\s*:/.exec(s.text)?.[1];
    const found = name && inside(i).find((y) => new RegExp(`^(?:${name}\\.(?:remove|pop)\\(|del ${name}\\[)`).test(y.text));
    return found ? [found.line, `${name} gets shorter while the loop reads it, so some items are skipped. Build a new list with the items to keep.`] : null;
  },
  "last-one-missing": (s, i, { inside }) => {
    const m = /^for\s+(\w+)\s+in\s+range\((?:0,\s*)?len\((\w+)\)\s*-\s*1\)\s*:/.exec(s.text);
    return m && !inside(i).some((y) => new RegExp(`\\b${m[1]}\\s*\\+`).test(y.text)) ? [s.line, `range already stops before its end. With “- 1”, the last item of ${m[2]} is never read. Write range(len(${m[2]})).`] : null;
  },
  "always-true": (s) => {
    const m = /^(?:if|elif|while)\b.*(?:==|!=)\s*(?:"+|[\w.]+)\s+or\s+("+|\d+)\s*(?:or\b|:$)/.exec(s.text);
    return m ? [s.line, `Each side of “or” is a full question for Python, and ${m[1][0] === '"' ? "a text" : "a number"} alone counts as true. Write “x in (a, b)”, or repeat the comparison: x == a or x == b.`] : null;
  },
  "half-question": (s) => {
    const m = /^(?:if|elif|while)\s+(?:not\s+)?"+\s+(and|or)\s+"+\s+(?:not\s+)?in\s+([\w.]+)/.exec(s.text);
    return m ? [s.line, `Each side of “${m[1]}” is a full question for Python, and a text alone counts as true. Repeat it: "a" in ${m[2]} ${m[1]} "b" in ${m[2]}.`] : null;
  },
  "kept-default": (s) => {
    const m = /^(?:async )?def\b.*?(\w+)\s*(?::[^=,]*)?=\s*(\[\]|\{\}|list\(\)|dict\(\)|set\(\))/.exec(s.text);
    return m ? [s.line, `This default value is made once, and kept from one call to the next: what you add stays there. Write ${m[1]}=None, then in the function: if ${m[1]} is None: ${m[1]} = ${m[2]}.`] : null;
  },
  "same-object": (s) => {
    const m = /^(\w+)\s*=\s*(\w+)\s*=\s*(\[\]|\{\}|list\(\)|dict\(\)|set\(\))$/.exec(s.text);
    if (m) return [s.line, `${m[1]} and ${m[2]} are two names for the same object: what you add to one is in the other. Create each one on its own line.`];
    return /\[\s*\[[^\]]*\](?:\s*\*\s*[\w()]+)?\s*\]\s*\*\s*\w/.test(s.text) ? [s.line, "This repeats the same list, not copies: a change in one row shows in all of them. Write [[0] * 3 for _ in range(3)]."] : null;
  },
  // pandas changes a copy, and the table stays as it was.
  "copy-changed": (s, i, { inside }) => {
    let m = /^(\w+)(?:\.loc)?\[(?=.*\b\1\b).*[<>=~|&].*\]\["+\]\s*[-+*/]?=[^=]/.exec(s.text);
    const names = [...s.raw.matchAll(/\[\s*(["'])([^"'\]]+)\1\s*\]/g)].map((x) => x[2]);
    const target = /\]\[\s*["']([^"']+)["']\s*\]\s*[-+*/]?=[^=]/.exec(s.raw)?.[1];
    if (m) return [s.line, `This changes a copy, and ${m[1]} stays as it was. Give the rows and the column together: ${m[1]}.loc[condition, "${target ?? "column"}"] = …`];
    m = /^(\w+)\["+\]\[(?=.*\b\1\b).*[<>=~|&].*\]\s*[-+*/]?=[^=]/.exec(s.text);
    if (m) return [s.line, `This changes a copy, and ${m[1]} stays as it was. Give the rows and the column together: ${m[1]}.loc[condition, "${names[0] ?? "column"}"] = …`];
    m = /^(\w+)\["+\]\.(\w+)\(.*\binplace\s*=\s*True\b/.exec(s.text);
    if (m) return [s.line, `inplace=True on one column changes a copy, and ${m[1]} stays as it was. Write ${m[1]}["${names[0] ?? "column"}"] = ${m[1]}["${names[0] ?? "column"}"].${m[2]}(…), without inplace.`];
    m = /^for\s+\w+\s*,\s*(\w+)\s+in\s+(\w+)\.iterrows\(\)\s*:/.exec(s.text);
    const found = m && inside(i).find((y) => new RegExp(`^${m[1]}\\["+\\]\\s*[-+*/]?=[^=]`).test(y.text));
    return found ? [found.line, `${m[1]} is a copy of the line, so ${m[2]} stays as it was. Calculate the whole column at once: ${m[2]}["column"] = …`] : null;
  },
  "loop-name-changed": (s, i, { inside, direct, after }) => {
    const m = /^for\s+(\w+)\s+in\s+(\w+)\s*:/.exec(s.text), body = m && inside(i);
    if (!body?.length) return null;
    const end = direct(body).at(-1);
    return new RegExp(`^${m[1]}\\s*[-+*/]?=[^=]`).test(end.text) && end === body.at(-1) && !after(i).some((y) => has(y.text, m[1])) ? [end.line, `${m[1]} is only a name for the item, so ${m[2]} does not change. Build a new list: [… for ${m[1]} in ${m[2]}].`] : null;
  },
  "equals-nothing": (s) => {
    const m = /[=!]=\s*(?:np\.nan|numpy\.nan|math\.nan|pd\.NA|float\("+\))/.exec(s.text);
    return m && (!/float\("/.test(m[0]) || /float\(\s*["']nan/i.test(s.raw)) ? [s.line, "nan is never equal to anything, not even to nan. For a column, write .isna() or .notna(). For one number, write math.isnan(x)."] : /\["+\]\s*[=!]=\s*None\b/.test(s.text) && /^\w+\s*=\s*\w+\[\w+\[/.test(s.text) ? [s.line, "A comparison with None never finds the empty cells of a column. Write .isna() or .notna()."] : null;
  },
  "power-sign": (s) => {
    const m = /[\w)]\s*\^\s*[2-9]\b/.exec(s.text);
    return m && !/\b(?:0x|0b|set|True|False)/.test(s.text) ? [s.line, `^ is not the power in Python: 3 ^ 2 gives 1. Write **, as in 3 ** 2.`] : null;
  },
  "is-value": (s) => (/\bis\s+(?:not\s+)?(?:"|\d)/.test(s.text) ? [s.line, "“is” asks if two names are the same object, not if two values are equal. Write == or !=."] : null),
  "print-kept": (s) => (/^(?:return|\w+\s*=)\s*print\s*\(/.test(s.text) ? [s.line, "print() shows a value and gives back None. To give the value, write return and the value, without print."] : null),
  "result-lost": (s) => {
    let m = new RegExp(`^([\\w.]+)\\.(${NEW_TEXT}|${NEW_TABLE})\\(.*\\)$`).exec(s.text);
    if (m && !/\binplace\b/.test(s.text) && !/^(?:plt|ax|axes|fig)\b/.test(m[1])) return [s.line, `.${m[2]}() gives a new ${new RegExp(`^(?:${NEW_TABLE})$`).test(m[2]) ? "table" : "text"} and leaves ${m[1]} as it was. Keep the result: ${m[1]} = ${m[1]}.${m[2]}(…).`];
    // df["city"].str.strip() or df["price"].fillna(0): the column stays as it was.
    m = new RegExp(`^(\\w+\\["+\\])(\\.str)?\\.(${NEW_TEXT}|${NEW_TABLE}|round)\\(.*\\)$`).exec(s.text);
    if (m && !/\binplace\b/.test(s.text)) {
      const column = /^\w+\[[^\]]+\]/.exec(s.raw)?.[0] ?? m[1];
      return [s.line, `.${m[3]}() gives a new result and leaves ${column} as it was. Keep it: ${column} = ${column}${m[2] ?? ""}.${m[3]}(…).`];
    }
    m = /^(sorted|round|sum|len|max|min|abs|str)\(.*\)$/.exec(s.text);
    return m ? [s.line, `${m[1]}() gives a result, and this line does not keep it. Give it a name, or return it.`] : null;
  },
  "gives-none": (s) => {
    const m = new RegExp(`^(?:(\\w+)\\s*=\\s*|return\\s+)(?!np\\.)([\\w.]+)\\.(${IN_PLACE})\\(.*\\)$`).exec(s.text);
    return m ? [s.line, `.${m[3]}() changes ${m[2]} and gives back None. Write ${m[2]}.${m[3]}(…) alone on its line, then use ${m[2]}.`] : null;
  },
  "not-called": (s) => {
    const m = new RegExp(`^(?:.*(?:=|\\breturn)\\s*)?[\\w.\\])"]*[\\w\\])"]\\.(${NEW_TEXT}|${IN_PLACE}|items|keys)(?:\\s+(?:if|else)\\b.*)?$|^for\\b.*\\.(items|keys|split)\\s*:`).exec(s.text);
    const name = m?.[1] ?? m?.[2];
    return name && !/\bkey=/.test(s.text) && !/^(?:from|import)\b/.test(s.text) ? [s.line, `Without ( ), .${name} is only named, it does not run. Write .${name}().`] : null;
  },
  "two-equals": (s) => {
    const m = /^([A-Za-z_]\w*)\s*==[^=]/.exec(s.text);
    return m ? [s.line, `== asks a question, and the answer is lost here. To give a value to ${m[1]}, write one = sign.`] : null;
  },
  "equals-plus": (s) => {
    const m = /^([A-Za-z_]\w*)\s*=\+/.exec(s.text);
    return m ? [s.line, `=+ replaces ${m[1]} by the value on the right. To add, write +=.`] : null;
  },
  "sql-other-meaning": (s) => {
    if (!/\b(?:SELECT|UPDATE|DELETE)\b/.test(s.raw)) return null;
    const sql = s.raw.replace(/--.*$/gm, (note) => " ".repeat(note.length));
    for (const [pattern, text] of SQL_SLIPS) {
      // For the +, each text is replaced by as many T, or by its own signs if it is a number.
      const m = pattern.exec(pattern.source.includes("T+") ? sql.replace(/'([^']*)'/g, (all, inside) => (/^[^\d+-]/.test(inside) ? `'${"T".repeat(inside.length)}'` : `'${"0".repeat(inside.length)}'`)) : sql);
      if (m) return [s.line + sql.slice(0, m.index + m[0].length).split("\n").length - 1, text];
    }
    for (const m of sql.matchAll(/("""|\'\'\'|"|')([\s\S]*?)\1/g)) {
      const trap = /\b(?:SELECT|UPDATE|DELETE)\b/.test(m[2]) ? sqlTrap(m[2]) : null;
      if (trap) return [s.line + sql.slice(0, m.index + m[1].length + trap[0]).split("\n").length - 1, trap[1]];
    }
    return null;
  },
  "never-runs": (s, i, { all }) => {
    const next = all[i + 1];
    return /^(?:return|break|continue|raise)\b/.test(s.text) && next && next.indent === s.indent && !/^yield\b/.test(next.text) ? [next.line, `This line never runs: the ${s.text.match(/^\w+/)[0]} just above ends this part of the code.`] : null;
  },
  "name-in-quotes": (s, i, { all }) => {
    const name = /^return\s+(["'])([A-Za-z_]\w*)\1$/.exec(s.raw)?.[2];
    if (!name) return null;
    let from = i;
    while (from > 0 && !SCOPE.test(all[from].text)) from--;
    return all.slice(from, i).some((x) => new RegExp(`^${name}\\s*[+]?=[^=]`).test(x.text)) ? [s.line, `Between quotes, "${name}" is the word itself. To return the value of ${name}, remove the quotes.`] : null;
  },
};
export const LOGIC_SLIPS = Object.keys(SLIPS);

function findAll(code) {
  const seen = read(code), out = [];
  seen.all.forEach((s, i) => {
    for (const [kind, look] of Object.entries(SLIPS)) {
      const found = look(s, i, seen);
      if (found) out.push({ kind, line: found[0], text: found[1] });
    }
  });
  return out;
}

// The first slip in the code, or null. A slip that the start code already has is
// not told: finding it may be the exercise.
export function logicSlip(code, starter = "") {
  const given = new Set(starter ? findAll(starter).map((x) => x.kind) : []);
  return findAll(code).find((x) => !given.has(x.kind)) ?? null;
}
