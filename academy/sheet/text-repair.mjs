// Advice for a sheet for texts. As in repair.mjs, a small repair is tried and
// its advice given only when the repaired formula is right on the figures
// shown and on every hidden variant.
import { shapeOf } from "./texts.mjs";

const CASES = [
  ["LOWER", "Capital letters count here. LOWER(…) writes everything in small letters."],
  ["UPPER", "Small letters are not wanted here. UPPER(…) writes everything in capital letters."],
  ["PROPER", "Only the first letter of each word is a capital here: PROPER(…)."],
];
const proper = (t) => t[0] + t[1]?.toUpperCase() + t.slice(2).toLowerCase(); // a text between quotes
const SPACE = "A space is left at the start or at the end. TRIM(…) takes it away.";

// "FIND(…)-3" and one less is "FIND(…)-4".
const added = (text, by) => {
  const end = /^(.*?)([+-]?)(\d+)$/.exec(text);
  if (!end || /[A-Z$]$/i.test(end[1]) || (end[1] && !end[2])) return text + (by < 0 ? "" : "+") + by;
  const n = (end[2] === "-" ? -1 : 1) * end[3] + by;
  return end[1] + (end[1] && n > 0 ? "+" : "") + (n || !end[1] ? n : "");
};

// The parts of every call to a text function, as token ranges.
function textCalls(tokens) {
  const calls = [];
  for (const [i, t] of tokens.entries()) {
    if (!/^(LEFT|RIGHT|MID|FIND|SEARCH|SUBSTITUTE|TEXTBEFORE|TEXTAFTER)$/i.test(t) || tokens[i + 1] !== "(") continue;
    const args = [];
    let depth = 0, from = i + 2, k = i + 1;
    for (; k < tokens.length; k++) {
      if (tokens[k] === "(") depth++;
      else if (tokens[k] === ")" && --depth === 0) break;
      else if (depth === 1 && /^[,;]$/.test(tokens[k])) args.push([from, k]), (from = k + 1);
    }
    args.push([from, k]);
    calls.push({ name: t.toUpperCase(), at: i, args });
  }
  return calls;
}

export function textRepair(tokens, { works, key, cells }) {
  const source = tokens.join("");
  const change = ([from, to], ...added) => "=" + [...tokens.slice(0, from), ...added, ...tokens.slice(to)].join("");
  // The two answers of IF.
  const answers = [...tokens.keys()].filter((i) => /^"[^"]*"$/.test(tokens[i]) && /^[,;]$/.test(tokens[i - 1]) && /^[,;)]$/.test(tokens[i + 1]));
  if (/^IF$/i.test(tokens[0]) && answers.length > 1) {
    const [a, b] = answers.slice(-2);
    const put = (x, y) => "=" + tokens.map((t, i) => (i === a ? x : i === b ? y : t)).join("");
    if (works(put(tokens[b], tokens[a]))) return "The two answers of IF are in the wrong order: the first one is used when the comparison is true.";
    for (const f of [proper, (t) => t.toLowerCase(), (t) => t.toUpperCase()]) if (works(put(f(tokens[a]), f(tokens[b])))) return `The words must be written exactly as asked: ${f(tokens[a])} and ${f(tokens[b])}, with the same capital letters.`;
  }
  if (works(`=VALUE(${source})`)) return "The digits are right, but this is still a text. VALUE(…) makes it a number.";
  if (works(`=TRIM(${source})`)) return SPACE;
  for (const [name, advice] of CASES) {
    if (works(`=${name}(${source})`)) return advice;
    if (works(`=${name}(TRIM(${source}))`)) return `${advice} And a space is left around: TRIM(…) takes it away.`;
  }
  // "A2 = the name" is right only when nothing else is in the cell.
  if (/^IF$/i.test(tokens[0]) && tokens[3] === "=" && works(`=IF(ISNUMBER(SEARCH(${tokens[4]},${tokens[2]}))${tokens.slice(5).join("")}`)) return `${tokens[2]}=${tokens[4]} asks if the whole cell is this text. To look inside it, write ISNUMBER(SEARCH(${tokens[4]},${tokens[2]})).`;
  const calls = textCalls(tokens);
  for (const { name, args, at } of calls) {
    if (name === "FIND" && works(change([at, at + 1], "SEARCH"))) return "FIND makes a difference between small and capital letters. SEARCH does not.";
    // The first sign was found, and the next one was meant.
    if (name === "FIND" && args.length === 2) for (const from of ["2", "3", "4", "5"]) if (works(change(args[1], tokens.slice(...args[1]).join(""), ",", from))) return `FIND stops at the first ${tokens.slice(...args[0]).join("")}. A third part says at which character to start looking: ${from}.`;
    if (name === "MID" && args.length === 3) {
      const start = tokens.slice(...args[1]).join(""), length = tokens.slice(...args[2]).join("");
      if (works(change(args[2], length, "-(", start, ")"))) return `The place where it ends is not its length. Take away the place where it starts: ${length}-${start}.`;
    }
    if (/^(LEFT|RIGHT)$/.test(name) && args.length === 1) for (let n = 2; n <= 6; n++) if (works(change(args[0], tokens.slice(...args[0]).join(""), ",", String(n)))) return `${name} keeps one character if you do not say how many. Here: ${n}.`;
  }
  for (const { name, args } of calls) {
    const text = ([from, to]) => tokens.slice(from, to).join("");
    if (["FIND", "SEARCH"].includes(name) && args.length >= 2) {
      const [a, b] = args;
      if (works(change([a[0], b[1]], text(b), ",", text(a)))) return `${name} first takes what to look for, then the text: ${shapeOf(name)}.`;
    }
    for (const [i, part] of args.entries()) {
      if (!(["LEFT", "RIGHT"].includes(name) ? i === 1 : name === "MID" && i > 0)) continue;
      const wide = part[1] - part[0] > 1;
      for (const by of [-1, 1, -2, 2]) {
        const now = text(part), n = Math.abs(by);
        if (!works(change(part, now, by < 0 ? "-" : "+", String(n)))) continue;
        const what = name === "MID" && i === 1 ? `MID starts ${n} character${n > 1 ? "s" : ""} too ${by < 0 ? "far" : "early"}` : `${name} keeps ${n} character${n > 1 ? "s" : ""} too ${by < 0 ? "many" : "few"}`;
        return `${what}. ${wide && /FIND|SEARCH/i.test(now) ? "FIND gives the place of the sign itself. " : ""}Write ${added(now, by)}.`;
      }
    }
    if (name === "TEXTBEFORE" || name === "TEXTAFTER") {
      const other = name === "TEXTBEFORE" ? "TEXTAFTER" : "TEXTBEFORE", at = calls.find((c) => c.name === name && c.args === args).at;
      if (works(change([at, at + 1], other))) return `${name} keeps the other side. Use ${other}.`;
      for (const which of ["2", "3", "-1"]) if (args.length === 2 && works(change(args[1], text(args[1]), ",", which))) return `The sign is there several times. A third part says which one: ${which}${which === "-1" ? ", the last one" : ""}.`;
    }
  }
  for (const [i, t] of tokens.entries()) if (/^(LEFT|RIGHT)$/i.test(t)) {
    const other = /^LEFT$/i.test(t) ? "RIGHT" : "LEFT";
    if (works(change([i, i + 1], other))) return `${t.toUpperCase()} starts from the wrong end. Use ${other}.`;
  }
  // One cut was made, the other one is left.
  for (const sign of ['"_"', '" "', '"-"', '"/"']) {
    if (works(`=TEXTBEFORE(${source},${sign})`)) return `The start is right. It must stop before the next ${sign}: FIND gives its place, or use TEXTBEFORE.`;
    if (works(`=TEXTAFTER(${source},${sign})`)) return `The end is right. It must start after ${sign}: use MID, or TEXTAFTER.`;
  }
  // The same line, one column away.
  for (const [i, t] of tokens.entries())
    if (/^\$?[A-Z]\$?\d+$/i.test(t) && tokens[i + 1] !== ":" && tokens[i - 1] !== ":")
      for (const cell of cells) if (cell !== key && cell.slice(1) === key.slice(1) && works(change([i, i + 1], cell))) return `${t.replace(/\$/g, "").toUpperCase()} is not the right cell here. Use ${cell}.`;
  return null;
}
