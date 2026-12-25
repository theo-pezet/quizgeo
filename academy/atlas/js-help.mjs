// What to do about a JavaScript error, for someone who has just started.
// The Runner's own message is always shown too: this only adds a sentence, and
// adds nothing when the cause is not clear. It never looks at the solution.
const WORDS = ["const", "let", "var", "function", "if", "else", "for", "of", "while", "return", "true", "false", "null", "try", "catch"];
const GLOBALS = ["document", "console", "Math", "Number", "String", "Object", "Array", "JSON", "parseInt", "parseFloat", "isNaN", "undefined"];
const MEMBERS = [
  "addEventListener", "querySelector", "getElementById", "createElement", "textContent", "classList", "append", "appendChild", "replaceChildren", "setAttribute", "removeAttribute", "getAttribute",
  "preventDefault", "value", "checked", "disabled", "focus", "dataset", "closest", "trim", "toLowerCase", "toUpperCase", "toFixed", "includes", "startsWith", "endsWith", "indexOf", "slice", "split", "replace",
  "push", "filter", "map", "forEach", "find", "sort", "join", "length", "log", "round", "stringify", "parse", "target",
];

// How many letters to change, add or remove. Capital letters count for half.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0.5 : 1;
      next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + change));
    }
    row = next;
  }
  return row[b.length];
}
export function closest(word, known) {
  const limit = word.length < 3 ? 0.5 : word.length < 4 ? 1 : 2;
  const best = [...new Set(known)].filter((k) => k !== word).map((k) => [distance(word, k), k]).sort((x, y) => x[0] - y[0])[0];
  return best && best[0] <= limit ? best[1] : null;
}

const withoutTexts = (line) => line.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""').replace(/\/\/.*$/, "");
const wordsOf = (text) => text.match(/[A-Za-z_$][\w$]*/g) ?? [];
export function namesIn(code) {
  const names = [];
  for (const line of code.split("\n").map(withoutTexts)) {
    for (const m of line.matchAll(/\b(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/g)) names.push(m[1]);
    for (const m of line.matchAll(/\bfunction\b[^(]*\(([^)]*)\)/g)) names.push(...wordsOf(m[1]));
    for (const m of line.matchAll(/(?:\(([^()]*)\)|([A-Za-z_$][\w$]*))\s*=>/g)) names.push(...wordsOf(m[1] ?? m[2]));
  }
  return names;
}
const didYouMean = (word) => `Did you mean ${word}? Spelling and capital letters must be exact.`;

// The advice first, then the engine's own words in small.
export const errorHtml = (esc, { name, message, help }) => (help
  ? `<strong>${esc(/^Global identifier/.test(message) ? "Unknown name" : name)}:</strong> ${esc(help)} <span class="tiny muted error-raw">${esc(message)}</span>`
  : `<strong>${esc(name)}:</strong> ${esc(message)}`);

// problem: { message, line } as the Runner gives it. extra: names the shop's code adds.
export function jsHelp(code, { message = "", line = null } = {}, extra = []) {
  const source = line ? (code.split("\n")[line - 1] ?? "") : "";
  const bare = withoutTexts(source);
  const has = (re) => re.exec(message);
  let m;
  if (has(/^Unexpected character "[“”‘’«»„]"/)) return 'These quotes are curly. Code needs straight ones: " or \'. Text copied from a chat or a document often has curly quotes.';
  if (has(/^Unexpected character "[\u00a0\u2000-\u200b\u202f\ufeff]"/)) return "There is a special space on this line, often copied from a web page. Delete it and type a normal space.";
  if (has(/hash syntax/)) return 'A selector is a text, so it needs quotes: querySelector("#status").';
  if ((m = has(/^Global identifier "([^"]+)"/))) {
    const near = closest(m[1], [...namesIn(code), ...extra, ...GLOBALS]);
    return near ? didYouMean(near) : `Nothing is called ${m[1]} here. If it is a text, put it between quotes. If it is a value, create it first with const or let.`;
  }
  if (has(/^Expected ';' or a line break/)) {
    if (/^\s*(def |elif |print\s)/.test(source)) return "This line looks like Python. JavaScript writes function name() { … } and console.log(…).";
    for (const word of wordsOf(bare)) {
      const near = WORDS.includes(word) || namesIn(code).includes(word) || GLOBALS.includes(word) || MEMBERS.includes(word) ? null : closest(word, WORDS);
      if (near) return didYouMean(near);
    }
    return "Two things stand side by side with nothing between them. Look for a missing + or ( or quote, or a misspelled word.";
  }
  if (has(/^Unterminated string/)) return "A text starts with a quote, but no quote ends it on this line.";
  if (has(/^Expected "\)"/)) return "A parenthesis is open. Count the ( and the ) on this line.";
  if (has(/^Unterminated block/)) return "A { has no matching }. Each if, for and function needs its own }.";
  if (/\d,\d/.test(bare) && has(/^Expected an identifier/)) return "Decimals use a dot: 1.5, not 1,5.";
  if (has(/^Object shorthand/) && /[{,]\s*[\w$]+\s*=/.test(bare)) return "Inside an object, write a colon between the name and the value: { price: 24 }.";
  if ((m = has(/^Identifier "([^"]+)" has already been declared/))) return `${m[1]} exists already. To give it a new value, write ${m[1]} = … without const or let.`;
  if ((m = has(/^'([^']+)' is read-only/))) return `${m[1]} was created with const, so it cannot change. If it must change, create it with let.`;
  if (has(/^Arrow functions/)) return "Write function (a) { return …; } instead of (a) => ….";
  if (has(/^Template literals/)) return 'Join texts with + instead: "Total: " + total.';
  if (has(/^constructor calls with new/) && /\bthrow\b/.test(bare)) return 'Here, write throw Error("…") without new.';
  if (has(/^constructor calls with new/)) return "new is not available here. To keep one value per name, use an object: const known = {}; then known[id] = value.";
  if (has(/^Unterminated template/)) return "A text starts with a ` but no ` ends it.";
  if (has(/^Expected } to close the \$\{/)) return "Inside `…`, each ${ needs one value and its own }.";
  if (has(/^The arrow =>/)) return "Write => on the same line as the parentheses before it.";
  if (has(/^Regular expression/)) return "Regular expressions do not work here. Use text.includes, text.indexOf, text.split or text.startsWith.";
  if (has(/^Destructuring/)) return "Take each value by its name: const price = product.price;";
  if (has(/^Default parameter/)) return "A parameter cannot have a default value here. Give the value in the call.";
  if (has(/^switch /)) return "Write if (…) { … } else if (…) { … } else { … } instead of switch.";
  if (has(/^(?:Optional chaining|Nullish)/)) return "Test the value yourself, for example: if (product) { … }.";
  if (has(/^Bitwise operators/)) return "For “and”, write &&. For “or”, write ||.";
  if (has(/^for\.\.\.in|^the in operator/)) return "To go through an array, write for (const item of items).";
  if (has(/^cannot (?:set|read) propert(?:y|ies).* of null/)) return "The page has no such element. Compare your selector with the HTML of the page, and check the # before an id or the . before a class.";
  if (has(/^cannot (?:set|read) propert(?:y|ies).* of undefined/)) return "The value before the dot does not exist. Check its spelling, or the position in the array: the first one is [0].";
  if (has(/^not a function$/) || has(/^object is not extensible$/)) {
    for (const [, member] of bare.matchAll(/\.\s*([A-Za-z_$][\w$]*)/g)) {
      const near = MEMBERS.includes(member) ? null : closest(member, MEMBERS);
      if (near) return didYouMean(near);
    }
    return has(/^not/) ? "What stands before the ( ) is not a function. Check its spelling and its type." : "Elements have no property with this name. Check its spelling.";
  }
  return "";
}
