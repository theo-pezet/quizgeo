// Shows the code inside a sentence as code: “Write roas(revenue, spend)”.
// Only what cannot be a word of English: a call, an index, a name_like_this,
// a nameLikeThis, an object.property the #id of an element or a <tag>.
const escapeHtml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const PAIRS = { "(": ")", "[": "]", "{": "}" };

// From an opening bracket to the end of its pair, strings included; -1 if it stays open.
function closing(text, from) {
  const wait = [];
  for (let i = from; i < text.length; i++) {
    const c = text[i];
    if (c === "\n") return -1;
    if (c === '"' || c === "'") {
      let end = i + 1;
      while (end < text.length && text[end] !== c && text[end] !== "\n") end += text[end] === "\\" ? 2 : 1;
      if (text[end] !== c) return -1;
      i = end;
    } else if (PAIRS[c]) wait.push(PAIRS[c]);
    else if (")]}".includes(c)) {
      if (wait.pop() !== c) return -1;
      if (!wait.length) return i + 1;
    }
  }
  return -1;
}

const CSS = new Set("align-items align-self aspect-ratio background background-color border border-bottom border-collapse border-color border-radius border-top border-width box-sizing caption-side color cursor display flex flex-basis flex-direction flex-grow flex-wrap font-family font-size font-weight gap grid-template-columns height justify-content line-height list-style margin margin-bottom margin-left margin-top max-width min-height min-width object-fit opacity order outline outline-color outline-offset outline-width overflow overflow-x padding text-align text-decoration vertical-align width".split(" "));
const JOIN = /^ (===|!==|==|!=|<=|>=|=>|\+=|-=|\*=|\/=|&&|\|\||\*\*|\/\/|[=<>+*\/%&@?:|-]) (?=\S)|^(\*)(?=[\w(])/;
const SMALL_WORDS = new Set("a an and are as at be by each every for from gives how if in is it its may means must no not of on one only or so than that the then this to two what when with you your".split(" "));
const PSEUDO = /^:(?:hover|focus|focus-visible|focus-within|disabled|checked|required|first-child|last-child|nth-child\([a-z]+\))(?![\w-])/;

// A name and what follows it: .property, (call), [index]. Is it code, or a word?
function named(text, from, start, known) {
  let end = from + start.length, isCode = known?.has(start) || /_|^[#<]|^(?!iPhone|iPad|eBay)[a-z]+[A-Z][a-z]/.test(start);
  for (;;) {
    const next = /^\.[A-Za-z_]\w*/.exec(text.slice(end));
    if (next && /^[^.]*[_([]/.test(text.slice(end + 1, end + next[0].length + 1))) end += next[0].length;
    else if (next && (isCode || /^[a-z]\w+$/.test(start) && /^\.[a-z]\w+$/.test(next[0]) || /^[a-z]$/.test(start) && /^\.(?!example)[a-z]{3,}$/.test(next[0]))) { end += next[0].length; isCode = true; }
    else if (next && isCode) end += next[0].length;
    else if ((text[end] === "(" && !/^\((s|es)\)/.test(text.slice(end))) || text[end] === "[") {
      const stop = closing(text, end);
      if (stop < 0) break;
      end = stop;
      isCode = true;
    } else if (next && /^(\.[A-Za-z_]\w*)+[([]/.test(text.slice(end))) end += next[0].length;
    else break;
  }
  return { end, isCode, word: !isCode };
}

// One value of an expression: a name, a number, a text, or what is in brackets.
function value(text, from, known) {
  const rest = text.slice(from), c = rest[0];
  if (c === "…") return { end: from + 1, number: true };
  if (/^[!-]?[A-Za-z_#]/.test(rest)) {
    const sign = /^[!-]/.test(rest) ? 1 : 0, name = /^(?:#[a-z][\w-]*|f?"[^"\n]*"|[A-Za-z_]\w*)/.exec(rest.slice(sign));
    if (!name) return null;
    if (name[0].endsWith('"')) return { end: from + sign + name[0].length, isCode: true };
    return named(text, from + sign, name[0], known);
  }
  const number = /^-?\d[\d_]*(?:\.\d+)?(?![\w%])/.exec(rest);
  if (number) return { end: from + number[0].length, number: true };
  if ((c === '"' || c === "'") && rest.indexOf(c, 1) > 0 && !/\n/.test(rest.slice(0, rest.indexOf(c, 1)))) return named(text, from, rest.slice(0, rest.indexOf(c, 1) + 1));
  if (c === "(" || c === "[" || c === "{") {
    const stop = closing(text, from);
    return stop < 0 ? null : { ...named(text, stop, ""), isCode: c === "{" && /[:;]/.test(text.slice(from, stop)) };
  }
  return null;
}

// const total = price * quantity: from its first value to its last. A sentence
// may hold a sign too (“2 < 3”): there must be a name and a sign of code.
function expression(text, from, known, sure = false) {
  const first = value(text, from, known);
  if (!first) return null;
  let { end } = first, isCode = Boolean(first.isCode), names = first.number ? 0 : 1, strong = false;
  const plain = (v, at) => v.word && SMALL_WORDS.has(text.slice(at, v.end).toLowerCase());
  if (plain(first, from)) return null;
  for (;;) {
    const sign = JOIN.exec(text.slice(end));
    if (sign) sign[1] ??= sign[2];
    if (!sign || (/^[?:]$/.test(sign[1]) && !isCode && !strong)) break;
    const at = end + sign[0].length, next = value(text, at, known);
    if (!next || plain(next, at) || (sign[1] === ":" && !text.slice(from, end).includes(" ? "))) break;
    // “a word > another word”, “page - 2”: only a name of code, or a sign that no sentence has.
    if (!next.number) names++;
    if (/^(?:===|!==|==|!=|<=|>=|=>|[+*\/-]?=|&&|\|\||\*\*|\/\/)$/.test(sign[1])) strong = true;
    isCode ||= Boolean(next.isCode);
    end = next.end;
  }
  const joined = end > first.end;
  // Sales = units × price: a formula in words, not half of it in code.
  if (joined && (/^(?:\/| [-+*\/] [√×]| ?[×÷−∑±·√∈≈])/.test(text.slice(end)) || /[×÷−∑±·√∈≈] ?$/.test(text.slice(0, from)))) return null;
  // “tp = true positives”: the right part is a sentence.
  if (/^[a-z]\w* = [a-z]+$/i.test(text.slice(from, end)) && (/^ (?!and |or |in )[a-z0-9]/.test(text.slice(end)) || /\bthe $/.test(text.slice(0, from)))) return null;
  return (isCode && (joined || !known?.has(text.slice(from, end)))) || (joined && (sure || (strong && names))) ? end : null;
}

const block = (text, from) => (text.startsWith(" {", from) ? closing(text, from + 1) : -1);
// What is more than an expression: a declaration, a loop, a whole element, a rule of CSS.
function statement(text, from) {
  const rest = text.slice(from);
  let m = /^<([a-z][a-z0-9]*)(?:\s[^<>\n]*)?>(?=[^\s<])/.exec(rest);
  if (m) {
    const stop = rest.indexOf(`</${m[1]}>`);
    if (stop > 0 && stop < 160 && !/\s/.test(rest[stop - 1]) && !rest.slice(0, stop).includes("\n") && !new RegExp(`<${m[1]}[\\s>]`).test(rest.slice(1, stop))) return from + stop + m[1].length + 3;
  }
  if ((m = /^(?:const|let|var|return) (?=\S)/.exec(rest)) && !SMALL_WORDS.has(/^\w* (\w*)/.exec(rest)[1])) {
    const end = expression(text, from + m[0].length, undefined, true) ?? value(text, from + m[0].length)?.end;
    if (end && (text[end] === ";" || (m[0] !== "return " && / = /.test(text.slice(from, end))))) return end + (text[end] === ";" ? 1 : 0);
  }
  if ((m = /^(?:(?:if|for|while) (?=\()|function(?: \w+)? ?(?=\())/.exec(rest))) {
    const head = closing(text, from + m[0].length);
    if (head > 0) {
      let end = block(text, head);
      if (end < 0) { const then = /^ (?:return|break|continue)\b[^;.\n]*;/.exec(text.slice(head)); return then ? head + then[0].length : m[0].startsWith("function") ? head : null; }
      for (let other; (other = /^ else(?= \{)/.exec(text.slice(end))) && (other = block(text, end + 5)) > 0; ) end = other;
      return end;
    }
  }
  if ((m = /^@media \([^()\n]*\)/.exec(rest))) { const end = block(text, from + m[0].length); return end > 0 ? end : from + m[0].length; }
  if ((m = /^(?:[a-z][a-z0-9]*|[.#][A-Za-z][\w-]*)?(:[a-z-]+(?:\([a-z]+\))?)?(?= \{|(?![\w-]))/.exec(rest)) && m[0] && (!m[1] || PSEUDO.test(m[1]))) {
    const end = block(text, from + m[0].length);
    if (end > 0 && /;|…/.test(text.slice(from, end)) && !SMALL_WORDS.has(m[0])) return end;
    if (m[1]) return from + m[0].length;
  }
  if ((m = /^[a-z][a-z-]*="[^"\n]*"/.exec(rest))) return from + m[0].length;
  if ((m = /^([a-z]+(?:-[a-z]+)*): (?:[#\w.%()-]*[\w%)])(?: (?:solid|dashed|auto|none|bold|#[0-9a-f]+|\d[\w.%]*\w))*(;|(?![\w-]))/.exec(rest)) && CSS.has(m[1]) && (m[2] || /\d(?:px|rem|%)|#[0-9a-f]{3}/.test(m[0]))) return from + m[0].length;
  return null;
}

export function codeParts(text) {
  const parts = [];
  // cpa(spend, conversions) in the text: then “spend < 0” is code too, and “spend” alone stays a word.
  const known = new Set([...text.matchAll(/\w\(([a-z_]\w*(?:, [a-z_]\w*)*)\)/g)].flatMap((m) => m[1].split(", ")).filter((name) => !SMALL_WORDS.has(name)));
  let plain = 0;
  // What stands just before is checked by hand: older iPhones cannot read (?<!…).
  const start = /#[a-z][\w-]*|[A-Za-z_]\w*|[({"'@]|\.[A-Za-z]|:[a-z]|<\/?[a-z][^<>\n]*>/gu;
  const before = (i) => text.codePointAt(i - 2) > 0xffff ? text.slice(i - 2, i) : text.slice(Math.max(0, i - 1), i);
  const opens = (sign, last) => sign === "<" || (sign === ":" ? /^[\s(“]?$/.test(last) : !/[\p{L}\p{N}_/.:@’#-]/u.test(last));
  for (let m; (m = start.exec(text)); ) {
    if (!opens(m[0][0], before(m.index))) { if (!/^[A-Za-z_]/.test(m[0])) start.lastIndex = m.index + 1; continue; }
    const from = m.index, name = /^[#<A-Za-z_]/.test(m[0]) ? named(text, from, m[0]) : null;
    // In a text between quotes or brackets, only what is code on its own.
    const end = statement(text, from) ?? (m[0][0] === "<" ? null : expression(text, from, known)) ?? (name?.isCode ? name.end : null);
    if (end === null || /^(@|-[a-z])/.test(text.slice(end))) { if (name) start.lastIndex = Math.max(start.lastIndex, from + m[0].length); continue; } // not an e-mail address, nor half of a name-like-this
    if (from < plain) continue;
    parts.push([false, text.slice(plain, from)], [true, text.slice(from, end)]);
    plain = start.lastIndex = end;
  }
  parts.push([false, text.slice(plain)]);
  return parts.filter(([, t]) => t);
}
export const codeText = (text) => codeParts(text).map(([code, t]) => (code ? `<code>${escapeHtml(t)}</code>` : escapeHtml(t))).join("");
