// Habits from Python, from SQL or from a spreadsheet: len(items), name.upper(),
// raise Error(…), IF(…). The nearest JavaScript name is often a false friend
// (items.count → “round”), so these come before it. Every way of writing
// proposed here works in the Runner (js-borrowed.test.mjs runs them).
const LOOP = "Add the items in a loop: for (const item of items) { total = total + item; }";

// A function that is not in JavaScript, or not under this name.
const CALLS = {
  float: "To make a number from a text, write Number(…).",
  round: "Write Math.round(…), with a capital M.",
  floor: "Write Math.floor(…), with a capital M.",
  ceil: "Write Math.ceil(…), with a capital M.",
  abs: "Write Math.abs(…), with a capital M.",
  sqrt: "Write Math.sqrt(…), with a capital M.",
  min: "Write Math.min(a, b). For the values of an array: Math.min(...items).",
  max: "Write Math.max(a, b). For the values of an array: Math.max(...items).",
  sum: LOOP,
  average: "Add the items in a loop, then divide by items.length.",
  avg: "Add the items in a loop, then divide by items.length.",
  mean: "Add the items in a loop, then divide by items.length.",
  count: "The number of items is items.length, without parentheses.",
  counta: "The number of items is items.length, without parentheses.",
  sorted: "Write items.slice().sort(): slice() makes a copy, so the first array keeps its order.",
  reversed: "Write items.slice().reverse(): slice() makes a copy, so the first array keeps its order.",
  enumerate: "To have the position too, write for (let i = 0; i < items.length; i++) { … items[i] … }.",
  type: "Write typeof value, without parentheses.",
  input: "There is no question window here. Read the value of a field of the page.",
  concat: 'Join texts with +: first + " " + last.',
  concatenate: 'Join texts with +: first + " " + last.',
  if: "In JavaScript, if is written in small letters, on several lines: if (total > 50) { … } else { … }. For one value: total > 50 ? \"free\" : \"paid\".",
  upper: "The text comes first: name.toUpperCase().",
  lower: "The text comes first: name.toLowerCase().",
  log: "To show a value, write console.log(…).",
  echo: "To show a value, write console.log(…).",
  bool: "Write Boolean(…).",
  list: "To copy an array, write items.slice().",
};
const VALUES = { nil: "For “no value”, write null.", NULL: "Write null, in small letters.", Null: "Write null, in small letters.", TRUE: "Write true, in small letters.", FALSE: "Write false, in small letters.", pass: "An empty block needs no word: { }.", self: "There is no self here. Use the name of the object." };

// A method that is not in JavaScript, or not under this name.
const METHODS = {
  len: "The number of items is items.length, without parentheses.",
  size: "The number of items is items.length, without parentheses.",
  count: "The number of items is items.length. To count some of them, use a loop with an if.",
  upper: "In JavaScript, it is .toUpperCase().",
  lower: "In JavaScript, it is .toLowerCase().",
  strip: "In JavaScript, it is .trim().",
  lstrip: "In JavaScript, it is .trimStart().",
  rstrip: "In JavaScript, it is .trimEnd().",
  replace_all: "In JavaScript, it is .replaceAll(…).",
  startswith: "In JavaScript, it is .startsWith(…), with a capital W.",
  endswith: "In JavaScript, it is .endsWith(…), with a capital W.",
  index: "In JavaScript, it is .indexOf(…). It gives -1 when the value is not there.",
  remove: "To take an item out of an array, write items.splice(position, 1).",
  delete: "To take an item out of an array, write items.splice(position, 1).",
  reverse: 'A text is reversed in three steps: name.split("").reverse().join("").',
  insert: "In JavaScript, it is .splice(position, 0, value), or .unshift(value) at the start.",
  extend: "Two arrays are joined with first.concat(second).",
  update: "An object changes one name at a time: stock.lamp = 3.",
  sum: LOOP,
  max: "Write Math.max(...items): the function comes first, and the three dots give it each value.",
  min: "Write Math.min(...items): the function comes first, and the three dots give it each value.",
  average: "Add the items in a loop, then divide by items.length.",
  avg: "Add the items in a loop, then divide by items.length.",
  mean: "Add the items in a loop, then divide by items.length.",
  first: "The first one is items[0].",
  last: "The last one is items[items.length - 1].",
  items: "In JavaScript, it is Object.entries(row): each entry holds a name and a value.",
  keys: "In JavaScript, the object goes inside: Object.keys(row).",
  values: "In JavaScript, the object goes inside: Object.values(row).",
  entries: "In JavaScript, the object goes inside: Object.entries(row).",
  get: "An object is read with row.price, or with row[name] when the name is in a variable.",
  has: "To know if an object has this name, write row.price !== undefined. For an array: items.includes(value).",
  has_key: "To know if an object has this name, write row.price !== undefined.",
  round: "Write Math.round(price), or price.toFixed(2) for a text with two decimals.",
  floor: "Write Math.floor(price): the function comes first.",
  ceil: "Write Math.ceil(price): the function comes first.",
  abs: "Write Math.abs(price): the function comes first.",
  format: "For two decimals, write price.toFixed(2).",
  title: "Write name[0].toUpperCase() + name.slice(1).",
  capitalize: "Write name[0].toUpperCase() + name.slice(1).",
  isdigit: "Write Number(text): it gives NaN when the text is not a number, and isNaN(…) tests it.",
  isempty: "To know if there is nothing inside, write items.length === 0.",
  empty: "To know if there is nothing inside, write items.length === 0.",
  clear: "To empty an array, write items.length = 0.",
  unique: "To keep each value once, build a new array: add the item only if it is not there yet, with includes.",
  toint: "To make a whole number, write Math.round(…) for a number, or Number(…) for a text.",
  tofloat: "To make a number from a text, write Number(…).",
};

// message and code of the line that failed. Returns "" when nothing here fits.
export function jsBorrowed(message, bare, source, code = "", line = null) {
  const has = (re) => re.exec(message);
  const own = (table, name) => (Object.hasOwn(table, name) ? table[name] : "");
  let m;
  if ((m = has(/^Global identifier "([^"]+)"/))) {
    const name = m[1];
    if (own(VALUES, name)) return VALUES[name];
    if (name === "json") return /\.\s*(?:dumps?|stringify)\b/.test(bare) ? "In JavaScript, it is JSON.stringify(data), in capital letters." : "In JavaScript, it is JSON.parse(text), in capital letters.";
    return new RegExp(`(?:^|[^.\\w$])${name.replaceAll("$", "\\$")}\\s*\\(`).test(bare) && /^(?:[a-z]+|[A-Z]+)$/.test(name) ? own(CALLS, name.toLowerCase()) : "";
  }
  if (has(/^not a function$/)) {
    if (/["']\s*\.\s*join\s*\(/.test(source)) return 'In JavaScript, the array comes first: items.join(", ").';
    if (/\bJSON\s*\.\s*(?:dumps?|encode|stringfy|toString)\b/.test(bare)) return "In JavaScript, it is JSON.stringify(data).";
    if (/\bJSON\s*\.\s*(?:loads?|decode|read)\b/.test(bare)) return "In JavaScript, it is JSON.parse(text).";
    if (/\bconsole\s*\.\s*(?:print|write|show)\b/.test(bare)) return "To show a value, write console.log(…).";
    if (/\bMath\s*\.|classList/.test(bare)) return "";
    const calls = [...bare.matchAll(/\.\s*([A-Za-z_]\w*)\s*\(/g)].map(([, name]) => name);
    for (const name of calls) {
      if (name === "reverse" && calls.length > 1) continue; // it may be a right one
      const advice = own(METHODS, name) || own(METHODS, name.replace(/^is_/, "is").toLowerCase());
      // A name of the learner's own object is not a borrowed one.
      if (advice && !new RegExp(`\\b${name}\\s*:|\\.${name}\\s*=[^=]`).test(code)) return advice;
    }
    return "";
  }
  if (has(/^modules\/import/) || /^\s*from\s+\w+\s+import\b/.test(bare)) return "There is nothing to import here: Math, JSON and the functions of the brief are ready.";
  if (/^\s*raise\b/.test(bare)) return 'In JavaScript, it is throw Error("…").';
  if (has(/delete operator/) || /^\s*del\s+[\w$]/.test(bare)) return "A name cannot be removed here. For an array, write items.splice(position, 1).";
  if (has(/exponentiation/)) return "Write Math.pow(2, 3), or value * value for a square.";
  if (/\b(?:is|is not)\s+(?:None|null|not)\b/.test(bare)) return "This is Python. JavaScript writes value === null, or value !== null.";
  if (has(/^Expected/) && (m = /(?:[=(,!&|]|\breturn|\bif)\s*not\s+[\w$(]/.exec(bare))) return "This is Python. JavaScript writes ! for not, just before the value: !ready.";
  if (has(/^Expected/) && /=\s*lambda\b/.test(bare)) return "In JavaScript, a small function is written function (a) { return a * 2; }.";
  if (has(/^Expected/) && /\bf["']/.test(source)) return 'This is Python. In JavaScript, join texts with +: "Total: " + total.';
  if (has(/^Expected/) && (m = /[\w$)\]"]\s+if\s+[\w$(!].*?(\belse\b|$)/.exec(bare)) && !/^\s*(?:else|if)\b/.test(bare)) return m[1] ? 'In JavaScript, the question comes first: total > 50 ? "free" : "paid".' : "In JavaScript, the condition comes first: if (total > 50) { … }.";
  if (has(/^Expected "\]"/) && /\[\s*[^\][]+\s+for\s+\w+\s+(?:in|of)\b/.test(bare)) return "This is Python. In JavaScript, start with an empty array, then push each value in a loop.";
  if (has(/^Expected "\]"/) && /\[\s*-?[\w$]*\s*:\s*-?[\w$]*\s*\]/.test(bare)) return "To take a part, write items.slice(1, 3).";
  if (has(/^the in operator/) && /\bin\b/.test(bare) && !/\bfor\b/.test(bare)) return 'To look for something, write name.includes("word"), or items.includes(value).';
  if (has(/^Expected/) && /^\s*elif\b/.test(bare)) return "JavaScript writes it in two words: else if (total > 50) { … }.";
  if (has(/^Expected/) && /^\s*for\s+\w+\s+in\b/.test(bare)) return "This is Python. JavaScript writes: for (const item of items) { … }.";
  if (/^\s*(?:if|while|for|else|try)\b.*:\s*$/.test(bare) && has(/^(?:Expected|Unexpected)/)) return "This is Python: a colon, then spaces. JavaScript writes the condition in ( ) and the block in { }: if (total > 50) { … }.";
  if (has(/^Unexpected token ":"/) && /^\s*(?:if|while|for|else)\b.*\)\s*:/.test(bare)) return "JavaScript has no colon here. The block goes in { }: if (total > 50) { … }.";
  if (has(/^Unexpected token/) && /<\s*>/.test(bare)) return "To test that two values differ, write !== (three signs).";
  if (has(/^Unexpected token/) && (m = /=(<|>)(?!=)/.exec(bare)) && !/=>\s*[\w({]/.test(bare)) return `The = goes last: ${m[1]}=.`;
  if (has(/^Unexpected token/) && /["']\s+\.\s+["']|\w\s+\.\s+["']/.test(source)) return "Texts are joined with +, not with a dot.";
  if (has(/^Expected ';' or a line break/) && (m = /^\s*(?:console\s*\.\s*log|print|echo|log)\s+[^\s(=]/.exec(bare))) return "The value goes in parentheses: console.log(total).";
  if (has(/^Expected ';' or a line break/) && /\d\.\d{3},\d/.test(bare)) return "A number has no sign between the thousands, and its decimals use a dot: 1234.50.";
  // The Runner may only notice on a later line: read the last line written before it.
  const written = bare.trim() ? bare : code.split("\n").slice(0, line ? line - 1 : undefined).filter((l) => l.trim()).at(-1) ?? "";
  if (has(/^Expected ":"/) && !bare.trim() && /\?[^:?.]*;?\s*$/.test(written)) return "A ? needs its two answers, with : between them: total > 50 ? \"free\" : \"paid\".";
  if (has(/^(?:Unexpected (?:end|token)|Expected)/) && /\d\s*%\s*(?:[;)]|$)/.test(written)) return "Here % is not a percentage. For 20%, write 0.2, or divide by 100.";
  return "";
}
