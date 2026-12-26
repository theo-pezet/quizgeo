// What a sheet for texts adds to the formula language (sheet-texts@1): cut a
// text, find a sign in it, clean it, turn it into a number. A sheet asks for it
// with `tables: true` and `texts: true`; every other sheet keeps its grammar.
//
// Pure functions on values already read by formula.mjs. Nothing is evaluated as
// code, and no text of the learner becomes a RegExp.

export const TEXT_FUNCTIONS = ["TRIM", "LEFT", "RIGHT", "MID", "LEN", "FIND", "SEARCH", "SUBSTITUTE", "UPPER", "LOWER", "PROPER", "VALUE", "TEXTBEFORE", "TEXTAFTER"];
export const TEXT_TESTS = ["ISNUMBER", "ISERROR"]; // first part of IF

// The grammar of a sheet: false (published), true (tables), "texts",
// or "dates" (dates.mjs), which also has the text functions.
export const levelOf = (sheet) => (sheet?.tables === true ? (sheet.dates === true ? "dates" : sheet.texts === true ? "texts" : true) : false);

// Fewest and most parts, which ones are numbers, and how it is written.
const SHAPE = {
  TRIM: [1, 1, [], "TRIM(text)"],
  LEFT: [1, 2, [1], "LEFT(text, how many characters)"],
  RIGHT: [1, 2, [1], "RIGHT(text, how many characters)"],
  MID: [3, 3, [1, 2], "MID(text, first character, how many characters)"],
  LEN: [1, 1, [], "LEN(text)"],
  FIND: [2, 3, [2], "FIND(what to look for, text)"],
  SEARCH: [2, 3, [2], "SEARCH(what to look for, text)"],
  SUBSTITUTE: [3, 4, [3], "SUBSTITUTE(text, what to replace, what to write instead)"],
  UPPER: [1, 1, [], "UPPER(text)"],
  LOWER: [1, 1, [], "LOWER(text)"],
  PROPER: [1, 1, [], "PROPER(text)"],
  VALUE: [1, 1, [], "VALUE(text)"],
  TEXTBEFORE: [2, 3, [2], "TEXTBEFORE(text, sign)"],
  TEXTAFTER: [2, 3, [2], "TEXTAFTER(text, sign)"],
};
export const shapeOf = (name) => SHAPE[name][3];

// "1,290.50", " 45 ", "12%": what a spreadsheet in English reads as a number.
export function numberIn(text) {
  const m = /^\s*([+-]?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(%?)\s*$/.exec(text);
  return m ? (Number(m[1] + m[2].replaceAll(",", "") + (m[3] ?? "")) / (m[4] ? 100 : 1)) : null;
}
const written = (v) => (typeof v === "number" ? String(Math.round(v * 1e9) / 1e9) : v);
const refuse = (code, message) => ({ code, message });

// Places where `sign` is found, one after the other, from 0.
function places(text, sign) {
  const found = [];
  for (let i = text.indexOf(sign); i >= 0; i = text.indexOf(sign, i + sign.length)) found.push(i);
  return found;
}

// `values`: numbers or texts. Gives a number, a text, or { code, message }.
export function textCall(name, values) {
  const [least, most, numeric, shape] = SHAPE[name];
  if (values.length < least || values.length > most) return refuse("#VALUE!", `Write ${shape}.`);
  const args = [];
  for (const [i, v] of values.entries()) {
    if (!numeric.includes(i)) {
      args.push(written(v));
      continue;
    }
    const n = typeof v === "number" ? v : numberIn(v);
    if (n === null) return refuse("#VALUE!", `Part ${i + 1} of ${name} is a number, not the text “${v}”: ${shape}.`);
    args.push(Math.trunc(n)); // as in spreadsheets
  }
  const [text, a, b, c] = args;
  switch (name) {
    case "TRIM":
      return text.split(" ").filter(Boolean).join(" ");
    case "UPPER":
      return text.toUpperCase();
    case "LOWER":
      return text.toLowerCase();
    case "PROPER":
      return text.toLowerCase().replace(/\p{L}+/gu, (w) => w[0].toUpperCase() + w.slice(1));
    case "LEN":
      return text.length;
    case "LEFT":
    case "RIGHT": {
      const n = a ?? 1;
      if (n < 0) return refuse("#VALUE!", `${name} cannot keep ${n} characters: the number is below 0.`);
      return name === "LEFT" ? text.slice(0, n) : n ? text.slice(-n) : "";
    }
    case "MID":
      if (a < 1) return refuse("#VALUE!", "MID starts at character 1, not before.");
      if (b < 0) return refuse("#VALUE!", `MID cannot keep ${b} characters: the number is below 0.`);
      return text.slice(a - 1, a - 1 + b);
    case "FIND":
    case "SEARCH": {
      // Here the first part is what to look for, the second one the text.
      const from = b ?? 1;
      if (from < 1 || from > a.length + 1) return refuse("#VALUE!", `${name} cannot start at character ${from} of “${a}”.`);
      if (name === "SEARCH" && /[*?]/.test(text)) return refuse("#VALUE!", "Here, SEARCH looks for the letters as they are, without * or ?.");
      const at = name === "FIND" ? a.indexOf(text, from - 1) : a.toLowerCase().indexOf(text.toLowerCase(), from - 1);
      return at < 0 ? refuse("#VALUE!", `“${text}” is not in “${a}”${name === "FIND" && a.toLowerCase().includes(text.toLowerCase()) ? ". FIND sees capital letters, SEARCH does not" : name === "SEARCH" ? ". To know if a text is there or not, write ISNUMBER(SEARCH(…)) as the first part of IF" : ""}.`) : at + 1;
    }
    case "SUBSTITUTE": {
      if (!a) return text;
      if (c === undefined) return text.split(a).join(b);
      if (c < 1) return refuse("#VALUE!", "The fourth part of SUBSTITUTE says which one to replace: 1 for the first.");
      const at = places(text, a)[c - 1];
      return at === undefined ? text : text.slice(0, at) + b + text.slice(at + a.length);
    }
    case "VALUE": {
      const n = numberIn(text);
      return n === null ? refuse("#VALUE!", text.trim() ? `“${text}” is not a number yet: keep only the digits before VALUE.` : "VALUE got an empty text.") : n;
    }
    case "TEXTBEFORE":
    case "TEXTAFTER": {
      const which = b ?? 1;
      if (!a || !which) return refuse("#VALUE!", `Write ${shape}.`);
      const all = places(text, a), at = which > 0 ? all[which - 1] : all.at(which);
      if (at === undefined) return refuse("#N/A", all.length ? `“${a}” is only ${all.length === 1 ? "once" : `${all.length} times`} in “${text}”.` : `“${a}” is not in “${text}”.`);
      return name === "TEXTBEFORE" ? text.slice(0, at) : text.slice(at + a.length);
    }
  }
}

// Spaces nobody sees: at the start, at the end, or two in a row.
export const showSpaces = (text) => text.replace(/^ +| +$| {2,}/g, (m) => "␣".repeat(m.length));
