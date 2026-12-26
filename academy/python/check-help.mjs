// Says more about a check that failed with a message a beginner cannot use.
// Reads the exercise's own tests, which the learner can already open.

import { explainCheck } from "./errors.mjs";

const MISSING = /^This must be true: .*\n[^\n]*(?<=\)) is: None(?:\n|$)|^None$|(?:\bgot|\breturned|→) None$|'NoneType'|NoneType object/;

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
export function sqlAdvice(message, code = "") {
  if (/^The rows are right, but not their order\./.test(message)) return "ORDER BY decides the order. For equal rows, add a second column after a comma.";
  const m = String(message).match(ROWS);
  if (!m) return null;
  const [, , given, missing, extra] = m;
  if (missing && extra && missing !== extra && values(missing) === values(extra)) return "The values are right, but not in the right columns: compare the order after SELECT with the task.";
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
const SPOKEN = /^This must be true: (.+)((?:\n.+ is: .*)*)(?:\nFirst difference: (.+))?$/;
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
