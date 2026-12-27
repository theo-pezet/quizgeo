// Says more about a check that failed with a message a beginner cannot use.
// Reads the exercise's own tests, which the learner can already open.

import { explainCheck } from "./errors.mjs";
import { silentSlip } from "./sql-habits.mjs";
import { queriesIn } from "./sql-slips.mjs";

const MISSING = /^This must be true: .*\n[^\n]*\) is: None(?:\n|$)|^None$|(?:\bgot|\breturned|→) None$|'NoneType'|NoneType object/;

// True when the check met None where it needed a value from the learner's code.
// An error inside the learner's own code has its line number instead.
export function returnedNothing(message) {
  return MISSING.test(message) && !/of your code\)$/.test(message);
}

// The conditions of a test that have no message of their own, in order.
// `all` is false when one of them goes on over several lines and is left out.
export function silentConditions(tests, name) {
  const lines = tests.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`def ${name}(`));
  const found = [];
  let all = true;
  if (start < 0) return { found, all };
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    const text = line.trim().match(/^assert (.+)$/)?.[1];
    if (!text) continue;
    let depth = 0, quote = "", message = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = "";
      } else if (c === '"' || c === "'") quote = c;
      else if ("([{".includes(c)) depth++;
      else if (")]}".includes(c)) depth--;
      else if (c === "," && !depth) message = true;
    }
    if (message) continue;
    if (depth || quote) all = false;
    else found.push(text.replace(/\s+# .*$/, ""));
  }
  return { found, all };
}

// What usually explains a wrong SQL answer, from the rows the check compared.
const ROWS = /^(\d+) rows? expected, your query gives (\d+) rows?\.(?: Missing: (\(.*?\))\.)?(?: Not expected: (\(.*\))\.)?$/s;
const values = (row) => row.slice(1, -1).split(/,\s*/).filter(Boolean).sort().join("|");
// The values of a row as Python prints it: ('a b', 12, None).
const cellsOf = (row) => [...row.slice(1, -1).matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|[^,\s]+/g)].map((m) => (m[1] ?? m[2]) !== undefined ? { text: m[1] ?? m[2] } : { value: m[0] });
// One row expected and one row given that look alike: what makes the difference.
function rowSlip(wanted, got, expected, given, code) {
  if (wanted.length !== got.length) return null;
  const same = (i) => wanted[i].text === got[i].text && (wanted[i].text !== undefined || Number(wanted[i].value) === Number(got[i].value) || wanted[i].value === got[i].value);
  const other = wanted.map((_, i) => i).filter((i) => !same(i));
  const plain = (t) => t.trim().replace(/ +/g, " ").toLowerCase();
  const word = other.find((i) => wanted[i].text !== undefined && got[i].text !== undefined);
  if (word !== undefined && plain(wanted[word].text) === plain(got[word].text)) return `'${got[word].text}' and '${wanted[word].text}' differ only by a capital letter or a space. For the database, these are two words. LOWER(…), UPPER(…) and TRIM(…) change that.`;
  if (word === undefined && other.length && wanted[0].text !== undefined && /\bJOIN\b/i.test(code) && other.every((i) => Number(got[i].value) > Number(wanted[i].value))) return `The figures of '${wanted[0].text}' are too large. After a JOIN, one row can come back several times and be added again. Look at the rows before the GROUP BY: is each one there once? If so, a condition may be missing.`;
  if (other.length !== 1 || word !== undefined) return null;
  const [a, b] = [Number(wanted[other[0]].value), Number(got[other[0]].value)];
  if (/\//.test(code) && !Number.isInteger(a) && b === Math.trunc(a)) return "The decimals are lost. Two whole numbers divided give a whole number: start with 1.0 * …, and give ROUND its number of decimals.";
  if (given > expected && /GROUP\s+BY/i.test(code) && wanted[0].text !== undefined) return `'${wanted[0].text}' is spread over several rows. GROUP BY makes one row per different value: it must use the clean value, the one you show.`;
  return null;
}
export function sqlAdvice(message, code = "") {
  if (/^The rows are right, but not their order\./.test(message)) return "ORDER BY decides the order. For equal rows, add a second column after a comma.";
  const m = String(message).match(ROWS);
  if (!m) return null;
  const [, , given, missing, extra] = m;
  if (missing && extra && missing !== extra && values(missing) === values(extra)) return "The values are right, but not in the right columns: compare the order after SELECT with the task.";
  const near = missing && extra ? rowSlip(cellsOf(missing), cellsOf(extra), Number(m[1]), Number(given), code) : null;
  if (near) return near;
  const silent = silentSlip(queriesIn(code));
  if (silent) return silent;
  if (/(?:=|<>|!=)\s*NULL\b/i.test(code)) return "Nothing is equal to NULL, not even NULL. Write IS NULL, or IS NOT NULL.";
  if (given === "0") return "No row passes your conditions. SQL compares texts letter by letter, capitals and spaces included. Two conditions joined by AND must both be true for the same row.";
  if (missing && !extra) return "Your query loses rows. A condition or LIMIT may be too strict (< or <=?), or a JOIN may drop the rows that have nothing in the other table.";
  if (extra && !missing) return "Your query keeps rows that should not be there. A condition or LIMIT may be missing, or a comparison too wide (< or <=?).";
  return null;
}

// NumPy shows its numbers as np.float64(0.5), np.True_. The type is noise here.
const plainNumbers = (text) => text.replace(/\bnp\.(?:float|int|uint)\d+\((-?(?:[\d.]+(?:e[-+]?\d+)?|inf|nan))\)/g, "$1").replace(/\bnp\.(True|False)_\b/g, "$1");
const NAN = "nan is a number that is missing. A calculation met a missing value, or divided 0 by 0.";
const SHOWN = 4;
// harness.py: the condition of a silent check, then the value of each side.
const SPOKEN = /^This must be true: (.+)((?:\n(?=.+ is: ).*)*)(?:\nFirst difference: (.+))?$/;
function spokenHtml(esc, [, condition, rest, difference]) {
  const sides = rest.split("\n").filter(Boolean).map((line) => {
    const at = line.indexOf(" is: ");
    return `<li><code>${esc(line.slice(0, at))}</code> is <code>${esc(line.slice(at + 5))}</code></li>`;
  });
  if (difference) sides.push(`<li>First difference: <code>${esc(difference)}</code></li>`);
  return `<span class="tiny">This must be true:<br><code>${esc(condition)}</code>${sides.length ? `<br>Here:</span><ul class="tiny checksides">${sides.join("")}</ul>` : "</span>"}`;
}
// HTML for one failed check. `code` is what the learner ran; `told` holds the
// advice already shown: several checks often fail for one cause.
export function failureHtml(esc, message, tests, name, { code = "", told = new Set() } = {}) {
  message = plainNumbers(message);
  const spoken = SPOKEN.exec(message);
  if (spoken) {
    const nan = /(?: is: |[[(: ])nan\b/.test(spoken[2]) && !/nan/i.test(spoken[1]) && !told.has(NAN);
    if (nan) told.add(NAN);
    return spokenHtml(esc, spoken) + (nan ? `<span class="checkadvice">→ ${esc(NAN)}</span>` : "");
  }
  if (message !== "The check failed.") {
    const found = sqlAdvice(message, code) ?? explainCheck(message, code);
    const advice = found && !told.has(found) ? found : "";
    told.add(advice);
    return `<span class="tiny">${esc(message)}</span>${advice ? `<br><span class="checkadvice">→ ${esc(advice)}</span>` : ""}`;
  }
  if (!tests) return `<span class="tiny">${esc(message)}</span>`;
  const { found, all } = silentConditions(tests, name);
  if (!found.length) return `<span class="tiny">${esc(message)} Open “See the tests” to read it.</span>`;
  const rest = found.length > SHOWN || !all ? "<br>The rest is in “See the tests”." : "";
  return `<span class="tiny">${found.length > 1 ? "Each of these must be true:" : "This must be true:"}${found.slice(0, SHOWN).map((c) => `<br><code>${esc(c)}</code>`).join("")}${rest}</span>`;
}
