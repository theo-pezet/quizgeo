// What to do about a JavaScript error, for someone who has just started.
// The Runner's own message is always shown too: this only adds a sentence, and
// adds nothing when the cause is not clear. It never looks at the solution.
import { jsBorrowed } from "./js-borrowed.mjs";

const WORDS = ["const", "let", "var", "function", "if", "else", "for", "of", "while", "return", "true", "false", "null", "try", "catch"];
const GLOBALS = ["document", "console", "Math", "Number", "String", "Object", "Array", "JSON", "parseInt", "parseFloat", "isNaN", "undefined"];
const MEMBERS = [
  "addEventListener", "querySelector", "getElementById", "createElement", "textContent", "classList", "append", "appendChild", "replaceChildren", "setAttribute", "removeAttribute", "getAttribute",
  "preventDefault", "value", "checked", "disabled", "hidden", "className", "contains", "add", "remove", "toggle", "focus", "dataset", "closest", "trim", "toLowerCase", "toUpperCase", "toFixed", "includes", "startsWith", "endsWith", "indexOf", "slice", "split", "replace",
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
// Words of other languages, or of a full browser, and what to write here.
const ELSEWHERE = {
  print: "To show a value, write console.log(…).",
  alert: "There is no alert window here. Write console.log(…), or change the textContent of an element.",
  confirm: "There is no question window here. Put a button in the page, and listen to its click.",
  prompt: "There is no question window here. Read the value of a field of the page.",
  Date: "There is no calendar here: your code must give the same result every day. Use the dates given in the brief: they are texts.",
  Intl: "Intl is not available here: it follows the country of each visitor. For a price, write \"€\" + price.toFixed(2).",
  structuredClone: "structuredClone is not available here. To copy an array: items.slice(). To copy an object, write its names again: { name: item.name, price: item.price }.",
  encodeURIComponent: "encodeURIComponent is not available here. Use only what the brief gives you.",
  $: "$ comes from another tool, jQuery. Write document.querySelector(\"#id\").",
  True: "Write true, in small letters.",
  False: "Write false, in small letters.",
  None: "For “no value”, write null.",
  len: "The number of items is items.length, without parentheses.",
  range: "To repeat, write for (let i = 0; i < 3; i++) { … }.",
  str: "To make a text from a number, write String(…).",
  int: "To make a number from a text, write Number(…).",
};
// Tools of a full browser that this page does not have.
const BROWSER = {
  fetch: "There is no real server here. Use the function given in the brief, with a function that receives the answer.",
  setTimeout: "There is no clock here. The buttons of the page say when something happens.",
  setInterval: "There is no clock here. The buttons of the page say when something happens.",
  window: "window is not available here. Use document, or the functions given in the brief.",
  localStorage: "The browser's memory is not available directly. Use the functions given in the brief.",
};
const MATH = ["round", "floor", "ceil", "max", "min", "abs"];
// What a method works on, when it works on one kind of value only.
const WORKS_ON = {
  ...Object.fromEntries(["push", "filter", "map", "forEach", "find", "sort", "join"].map((name) => [name, "an array"])),
  ...Object.fromEntries(["trim", "toLowerCase", "toUpperCase", "split", "startsWith", "endsWith", "replace"].map((name) => [name, "a text"])),
  toFixed: "a number",
};
const count = (text, sign) => text.split(sign).length - 1;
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
  if (has(/^Unexpected character "[–—−]"/)) return "This dash is too long: phones and documents often write it in place of two short ones. Code needs -, and -- to take away 1.";
  if (has(/^Unexpected character "…"/)) return "This is one single character that looks like three dots. Write three dots: ...";
  if (has(/^Unexpected character "[×÷≠≤≥]"/)) return "JavaScript does not know this sign. Write *, /, !==, <= or >=.";
  const borrowed = jsBorrowed(message, bare, source, code, line);
  if (borrowed) return borrowed;
  if (has(/hash syntax/) && /^\s*#/.test(source)) return "A comment starts with //, not with #.";
  if (has(/hash syntax/)) return 'A selector is a text, so it needs quotes: querySelector("#status").';
  if ((m = has(/^Global identifier "([^"]+)"/))) {
    if (ELSEWHERE[m[1]]) return ELSEWHERE[m[1]];
    // product.name without its dot.
    const known = [...namesIn(code), ...extra, ...GLOBALS].filter((n) => n !== m[1] && n.length > 2 && m[1].startsWith(n)).sort((a, b) => b.length - a.length)[0];
    const rest = known ? m[1].slice(known.length) : "";
    if (rest && (MEMBERS.includes(rest) || new RegExp(`\\.${rest}\\b|\\b${rest}\\s*:`).test(code))) return `A dot is missing: ${known}.${rest}`;
    const near = closest(m[1], [...namesIn(code), ...extra, ...GLOBALS]);
    if (near && new RegExp(`^\\s*${m[1].replaceAll("$", "\\$")}\\s*=[^=]`).test(bare)) return `${didYouMean(near)} If ${m[1]} is a new name, write const or let before it.`;
    if (!near && known && /^[a-z]{3}/.test(rest)) return `Nothing is called ${m[1]} here. If ${rest} belongs to ${known}, write ${known}.${rest} with a dot.`;
    return near ? didYouMean(near) : `Nothing is called ${m[1]} here. If it is a text, put it between quotes. If it is a value, create it first with const or let.`;
  }
  if (has(/^Expected (?:';' or a line break|"\)")/) && (m = /[\w$)\]"]\s+(and|or|not)\s+[\w$("!]/.exec(bare))) return `This is Python. JavaScript writes ${{ and: "&& for and", or: "|| for or", not: "! for not" }[m[1]]}.`;
  if (has(/^(?:Expected "\)"|Unexpected token ";")/) && /;\s*\)\s*$/.test(bare)) return "The ; goes after the ), at the very end of the line.";
  if (has(/^(?:Expected "\)"|Unexpected token "\)")/) && /^[\s});]*$/.test(bare)) return "This line closes something that is not open, or not finished. Look above: one { or } is probably missing.";
  if (has(/^Expected (?:';' or a line break|"\)")/) && (m = /[)\]]([a-z]\w{2,})/.exec(bare)) && !WORDS.includes(m[1])) return `A dot is missing before ${m[1]}.`;
  if (has(/^Destructuring/) && /\(\s*\{\s*$/.test(bare)) return "A ) is missing before the {.";
  if (has(/^Expected ';' or a line break/)) {
    if (/^\s*(def |elif |print\s)/.test(source)) return "This line looks like Python. JavaScript writes function name() { … } and console.log(…).";
    if (/\belse\s*\(/.test(bare)) return "else has no condition. With a condition, write else if (…) { … }.";
    if (/\belse_?if\b|\belif\b/i.test(bare)) return "Write else if, in two words.";
    if (/\b(?:let|const|var|function)\s+[A-Za-z_$][\w$]*-[A-Za-z]/.test(bare)) return "A name cannot contain -. Write shopName, or shop_name.";
    if (count(bare, ")") > count(bare, "(")) return "There is one ) too many on this line.";
    if (count(bare, "{") > count(bare, "}") && /\)\s*;?\s*$/.test(bare)) return "A { is not closed on this line: add } before the ).";
    if (/\S\s+(?:const|let|var)\s/.test(bare.replace(/^\s*(?:const|let|var)\s/, ""))) return "Two instructions share this line. Start a new line for the second one.";
    for (const word of wordsOf(bare)) {
      const near = WORDS.includes(word) || namesIn(code).includes(word) || GLOBALS.includes(word) || MEMBERS.includes(word) ? null : closest(word, WORDS);
      if (near) return didYouMean(near);
    }
    return "Two things stand side by side with nothing between them. Look for a missing + or ( or quote, or a misspelled word.";
  }
  // The Runner stops on the line after the missing {.
  if (has(/^Function body must be a block/)) return "The { that opens the function is missing, at the end of the line above: function show(total) {";
  if (has(/^Lexical declarations/)) return "The { is missing at the end of the line above, after if (…), else or for (…).";
  if (has(/^Expected "\{"/)) return "A { is missing here, or at the end of the line above.";
  if (has(/^for\.\.\.of without a declaration/)) return "Create the name inside the parentheses: for (const item of items) { … }.";
  if (has(/^Unexpected "else"/)) return "else follows the } of its if: if (…) { … } else { … }. Look for a { or a } missing above, or a ; too many.";
  if (has(/^Invalid assignment target/) && /[^=!<>]=[^=>]/.test(bare)) return "To compare two values, write === (three signs). One = gives a new value to one name.";
  if (has(/^invalid array length/i) && /\.length\s*=[^=]/.test(bare)) return "To compare a length, write === (three signs): items.length === 0. One = changes the array.";
  if (has(/^Unexpected character ["'][€£@]["']/)) return "This sign can only stand inside a text. Look for a missing quote on this line.";
  if ((m = has(/^Unsupported event "([^"]+)"/))) {
    const near = closest(m[1], ["input", "change", "submit", "click", "keydown"]);
    if (near) return didYouMean(near);
  }
  if (has(/^Unterminated string/)) return "A text starts with a quote, but no quote ends it on this line.";
  if (has(/^Expected "\)"/)) return "A parenthesis is open. Count the ( and the ) on this line.";
  if (has(/^Expected "\("/) && /\bfunction\b/.test(bare)) return "A function needs its parentheses, even with nothing inside: function show() { … }.";
  if (has(/^Expected "\("/)) return /\bfor\b/.test(bare) ? "To go through an array, write for (const item of items) { … }." : "The condition goes in parentheses: if (total > 50) { … }.";
  if (has(/^Expected ";"/) && /\bfor\b/.test(bare)) return "The three parts of a for are separated by ; and not by a comma: for (let i = 0; i < 3; i++) { … }.";
  if (has(/^Expected "\]"/)) return "A [ is open. Look for a missing ] at the end, or a missing comma between two values.";
  if (has(/^Expected "}"/)) return "Inside an object, a comma separates two pairs: { price: 24, name: \"Lamp\" }.";
  if (has(/^Expected ":"/) && /\?/.test(bare)) return "A ? needs its two answers, with : between them: total > 50 ? \"free\" : \"paid\".";
  if (has(/^return is only supported inside/)) return "return only works inside a function. Look above for a } that closes the function too early, or a { missing after function (…).";
  if (has(/^const declarations require/)) return "const needs its value at once: const total = 0; Use let if the value comes later.";
  if (has(/^Invalid numeric literal/)) return "A name cannot start with a digit, and a number cannot touch letters.";
  if (has(/^try requires/)) return "After try { … }, add catch (error) { … }.";
  if ((m = /\b(?:const|let|var|function)\s+(class|new|return|for|if|in|of|this|import|export|delete|typeof|switch|case|default|function)\b/.exec(bare)) && !has(/already been declared|read-only/)) return `“${m[1]}” is a word of JavaScript and cannot be a name. Choose another one.`;
  if (has(/^Expected an identifier/) && /^\s*function\s*\(/.test(bare)) return "Give this function a name: function show(total) { … }.";
  if ((m = has(/^Unexpected token "(.+?)"/))) {
    if (/=\s+>/.test(bare)) return "Write => with no space inside.";
    if (/^[=!]==?$/.test(m[1]) && count(bare, "(") !== count(bare, ")")) return "Count the ( and the ) on this line: one is missing.";
    if (/[-+*/%=<>&|,(]\s*[;)\]}]/.test(bare)) return `A value is missing just before ${m[1]}.`;
    if (m[1] === "}") return "There is one } too many, or the instruction before it is not finished.";
    if (m[1] === ")") return "There is one ) too many, or a value is missing before it.";
  }
  if (has(/^Unterminated block/)) return "A { has no matching }. Each if, for and function needs its own }.";
  if (/\d,\d/.test(bare) && has(/^Expected an identifier/)) return "Decimals use a dot: 1.5, not 1,5.";
  if (has(/^Object shorthand/) && /[{,]\s*(?:[\w$]+|"")\s*=/.test(bare)) return "Inside an object, write a colon between the name and the value: { price: 24 }.";
  if (has(/^Object shorthand/)) return "Inside an object, each pair is name: value, with commas between pairs: { price: 24, name: \"Lamp\" }.";
  if (has(/^(?:await|async) /)) return "async and await do not work here. Give a function instead: it runs when the answer arrives.";
  // Modules 2 and 3 only: the engine's own sentence speaks of a prototype.
  if ((m = has(/^Unsupported API: ([\w.]+) is not available in this isolated prototype\.\s*(.*)$/))) return `${m[1].replace(/^Element\./, ".")} is not available in this lesson. ${/getElementById/.test(m[1]) ? 'Write document.querySelector("#id"), with a # before the id.' : m[2]}`.trim();
  // Most tutorials wait for the page first. Here, and with a script at the end of a page, it is there already.
  if (/DOMContentLoaded|\bonload\b|["']load["']/.test(source) && has(/^Identifier "window"|^document\.addEventListener|is not available in this workspace/)) return "No need to wait: the page is already there when your code starts. Remove this line and the }); at the end, and keep what is between them.";
  if ((m = has(/^Identifier "([^"]+)" is outside/)) && BROWSER[m[1]]) return BROWSER[m[1]];
  if ((m = has(/^Identifier "([^"]+)" is outside/))) return `${m[1]} is not available here. Use only what the brief gives you.`;
  if ((m = has(/^Identifier "([^"]+)" has already been declared/))) return `${m[1]} exists already. To give it a new value, write ${m[1]} = … without const or let.`;
  if (has(/is read-only/) && /\b(?:if|while)\s*\([^=!<>]*[^=!<>]=[^=>]/.test(bare)) return "To compare two values, write === (three signs). One = gives a new value.";
  if ((m = has(/^'([^']+)' is read-only/))) return `${m[1]} was created with const, so it cannot change. If it must change, create it with let.`;
  if (has(/^Arrow functions/)) return "Write function (a) { return …; } instead of (a) => ….";
  if (has(/^Template literals/)) return 'Join texts with + instead: "Total: " + total.';
  if (has(/^constructor calls with new/) && /\bthrow\b/.test(bare)) return 'Here, write throw Error("…") without new.';
  if ((m = has(/^Binding name "([^"]+)"/))) return `The name ${m[1]} is already taken by the browser. Choose another name, such as ${m[1]}Value.`;
  if (has(/^Spread properties/)) return "An object cannot be copied with ... here. Change one value with product.stock = 3, or write its names again: { name: product.name, stock: 3 }.";
  if (has(/^constructor calls with new/) && /\bnew\s+Set\b/.test(bare)) return "new is not available here. To keep each value once: items.filter((item, i) => items.indexOf(item) === i).";
  if (has(/^constructor calls with new/) && /\bnew\s+(?:Date|Intl)\b/.test(bare)) return ELSEWHERE[/\bnew\s+(Date|Intl)/.exec(bare)[1]];
  if (has(/^constructor calls with new/) && /\bnew\s+FormData\b/.test(bare)) return "FormData is not available here. Read the value of each field: document.querySelector(\"#email\").value.";
  if (has(/^constructor calls with new/) && /\bnew\s+(?!Map\b)[A-Z]/.test(bare)) return "new is not available here. Use only what the brief gives you.";
  if (has(/^constructor calls with new/)) return "new is not available here. To keep one value per name, use an object: const known = {}; then known[id] = value.";
  if (has(/^Unterminated template/)) return "A text starts with a ` but no ` ends it.";
  if (has(/^Expected } to close the \$\{/)) return "Inside `…`, each ${ needs one value and its own }.";
  if (has(/^The arrow =>/)) return "Write => on the same line as the parentheses before it.";
  if (has(/^Regular expression/)) return /\.replace(All)?\(\s*\//.test(code) ? 'Regular expressions do not work here. To change a sign everywhere, write text.replaceAll("a", "b").' : "Regular expressions do not work here. Use text.includes, text.indexOf, text.split or text.startsWith.";
  if (has(/^Destructuring/)) return /[=(,]\s*\[|(?:const|let|var)\s*\[/.test(bare) ? "Take each value by its position: const first = list[0];" : "Take each value by its name: const price = product.price;";
  if (has(/^switch /)) return "Write if (…) { … } else if (…) { … } else { … } instead of switch.";
  if (has(/^Nullish/)) return "?? is not available here. If 0 or an empty text cannot happen, write || in its place. If they can, test the value first: if (visits === undefined) { … }.";
  if (has(/^Default parameter/)) return "A parameter cannot have a default value here. Give the value in the call, or test it at the start of the function: if (end === undefined) { end = \"\"; }.";
  if (has(/^Optional chaining/)) return "Test the value yourself, for example: if (product) { … }.";
  if (has(/^Bitwise operators/)) return "For “and”, write &&. For “or”, write ||.";
  if (has(/^for\.\.\.in|^the in operator/)) return "To go through an array, write for (const item of items).";
  if (has(/^Unsupported selector/) && /getElementById\(\s*["']#/.test(source)) return "getElementById takes the id alone, without #.";
  if (has(/^cannot read property 'Symbol\.iterator' of/)) return `This for … of has nothing to go through: the value after “of” is ${/null$/.test(message) ? "null: it is empty. Test it first" : "undefined. Check its spelling, and look at it with console.log"}.`;
  if (has(/^cannot read property '(?:then|catch)' of undefined/)) return "This function gives nothing back, so .then has nothing to work on. Give it a function, which runs when the answer arrives.";
  if (has(/^not an object$/)) return "This line writes into something that cannot hold a value: a text, a number, true or false. Look at what stands before the dot with console.log.";
  if (has(/^cannot convert to object/)) return "This value is null or undefined, so it has no names to read. Test it first, or look where it gets its value.";
  if (has(/^value is not iterable/) && /\baskServer\b/.test(code)) return "for … of needs an array. When the server answers, your function receives two values in this order: status, then data. Look at both with console.log.";
  if (has(/^value is not iterable/)) return "for … of goes through an array (or the letters of a text). This value is something else: look at it with console.log.";
  if (has(/^(?:expecting property name|Unexpected end of JSON|unexpected token: )/) && /JSON\.parse/.test(code)) return "This text is not JSON. It may be empty or undefined, or its names and texts have no double quotes: {\"price\": 24}.";
  if (has(/^Execution exceeded the \d+ ms/)) return "The code never ended. In a loop, the value of the condition must change until the loop stops.";
  if (has(/stack limit/)) return "A function calls itself again and again. Give it a case where it stops, or use a loop.";
  if (has(/^cannot (?:set|read) propert(?:y|ies).* of null/) && !/querySelector|getElementById|closest/.test(code)) return "The value before the dot is null: it is empty. Test it first, or look where it gets its value.";
  if (has(/^cannot (?:set|read) propert(?:y|ies).* of null/)) return "The page has no such element. Compare your selector with the HTML of the page, and check the # before an id or the . before a class.";
  if (has(/^cannot (?:set|read) propert(?:y|ies).* of undefined/))
    for (const [, member] of bare.matchAll(/\.\s*([A-Za-z_$][\w$]*)\s*\./g)) {
      const near = MEMBERS.includes(member) ? null : closest(member, MEMBERS);
      if (near && distance(member, near) <= 1) return didYouMean(near);
    }
  if (has(/^cannot (?:set|read) propert(?:y|ies).* of undefined/)) return "The value before the dot does not exist. Check its spelling, or the position in the array: the first one is [0].";
  if (has(/^not a function$/) || has(/^object is not extensible$/)) {
    if ((m = /\.\s*aria([A-Z][a-z]+)\s*=[^=]/.exec(bare))) return `For this attribute, write element.setAttribute("aria-${m[1].toLowerCase()}", "true"). The value is a text.`;
    const math = /\bMath\s*\.\s*([A-Za-z]+)/.exec(bare)?.[1];
    if (math && !MATH.includes(math)) return closest(math, MATH) ? didYouMean(`Math.${closest(math, MATH)}`) : `Math.${math} is not available here. There are, for example, ${MATH.map((name) => "Math." + name).join(", ")}.`;
    for (const [, member] of bare.matchAll(/\.\s*([A-Za-z_$][\w$]*)/g)) {
      const near = MEMBERS.includes(member) ? null : closest(member, MEMBERS);
      if (near) return didYouMean(near);
    }
    if (has(/^not/) && (m = /\.\s*(textContent|value|checked|disabled|hidden|className)\s*\(/.exec(bare))) return `${m[1]} is a value, not a function. Write element.${m[1]} = …`;
    if (has(/^not/) && /\.\s*length\s*\(/.test(bare)) return "length is a value, not a function: write items.length, without ( ).";
    if (has(/^not/) && /\.\s*contains\s*\(/.test(bare) && !/classList/.test(bare)) return "For a text or an array, write .includes(…).";
    if (has(/^not/) && /\.\s*(?:add|append)\s*\(/.test(bare) && !/classList/.test(bare)) return "To add to an array, write .push(…). To add an element to the page, write .append(…).";
    const calls = [...bare.matchAll(/\.\s*([A-Za-z]+)\s*\(/g)].map(([, name]) => name).filter((name) => name !== "log");
    if (has(/^not/) && calls.length === 1 && WORKS_ON[calls[0]]) return `.${calls[0]}() works on ${WORKS_ON[calls[0]]}. The value before it is something else: look at it with console.log.`;
    return has(/^not/) ? "What stands before the ( ) is not a function. Check its spelling and its type." : "Elements have no property with this name. Check its spelling.";
  }
  return "";
}

// The learner wrote this name, but inside another function or another { }.
export const isHidden = (code, name) => new RegExp(`\\b(?:const|let|var|function)\\s+${name.replaceAll("$", "\\$")}\\b`).test(code.split("\n").map(withoutTexts).join("\n"));

// The error is on a line of the shop: it could not use what a function gave back.
export function shopHelp(message = "") {
  if (/\bof undefined\b/.test(message)) return "The shop's code used what one of your functions gave back, and there was nothing. Is a return missing, or written inside the loop?";
  if (/^(?:not a function|not an object|value is not iterable)$|\bof null\b/.test(message)) return "The shop's code could not use what one of your functions gave back: it is not the kind of value the brief asks for. Compare your return with the brief: a list, an object, a text or a number?";
  return "";
}

// Words that JavaScript shows when a value is missing or of the wrong kind.
// They mean nothing to a beginner, who sees them on the page.
const STRANGE = [
  ["[object Object]", "[object Object] is a whole object shown as a text. Choose one of its values, for example product.name."],
  ["NaN", "NaN means “not a number”: a calculation met a text or a missing value. Look at each value of the calculation with console.log."],
  ["undefined", "undefined means “no value here”: a misspelled name after a dot, a place the array does not have, or a function without return."],
  ["null", "null means “empty”: nothing was found. Test the value with if before you show it."],
];
export function strangeValue(expected, actual) {
  const found = STRANGE.find(([word]) => actual.includes(word) && !expected.includes(word));
  if (found?.[0] === "undefined" && /^undefined(?: \(undefined\))?$/.test(actual.trim())) return "Your function gave nothing back. Check that it ends with return and the value, on every path.";
  return found?.[1] ?? "";
}

// An error as the correctors of Modules 2 and 3 keep it, "TypeError: not a
// function (line 3, column 4)", back to its parts. Null for anything else.
export function errorFrom(technical) {
  const m = /^([A-Z]\w*Error): ([\s\S]*?)(?: \(line (\d+)(?:, column \d+)?\))?$/.exec(technical ?? "");
  return m && { name: m[1], message: m[2], line: m[3] ? Number(m[3]) : null };
}
