// ATLAS JS EVALUATION 01 — trusted synchronous subset validator.
//
// This module is a small, dependency-free lexer + parser + scope analyser that
// accepts an explicit JavaScript subset (atlas-js-sync-subset@1) and rejects
// everything else BEFORE any evaluation in QuickJS. It is NOT a regex or a
// keyword blacklist: unknown tokens, grammar productions, declarations of
// reserved/internal names, forbidden property names and unknown global
// identifiers are rejected with a structured diagnostic.
//
// The validator runs in the trusted Worker (and in Node tests), never inside
// learner code. The evaluation execution context additionally disables the
// Promise/Proxy intrinsics and neutralises global eval/Function as defense in
// depth (see worker.js). "The microtask queue is empty" is never the proof of
// synchrony: this explicit grammar + runtime profile are.
//
// Supported subset (synchronous only):
//   statements: var/let/const (simple identifiers), function declarations
//     (non-async, non-generator), if/else, while, do...while, classic for,
//     for...of, return (inside functions), break/continue (inside loops),
//     throw, try/catch/finally, blocks, empty statements, expression statements
//   expressions: number/string/boolean/null literals, identifiers, arrays,
//     objects with explicit key: value (no shorthand/computed/spread), function
//     expressions (non-async/non-generator), unary ! - + typeof, ++/--,
//     binary + - * / % == != === !== < <= > >= && ||, ternary ?:, assignment
//     = += -= *= /= %=, calls, member access .prop / [expr]
//   globals allowed when free: undefined NaN Infinity isNaN isFinite parseInt
//     parseFloat Object Array String Number Boolean Math JSON Error TypeError
//     RangeError SyntaxError ReferenceError EvalError URIError console document
//
// Explicitly out of scope (structured code "out-of-scope"): async functions,
// await, yield/generators, Promise and async APIs, dynamic eval/Function,
// constructors/new, classes/super/this, import/export, modules, regex/template
// literals, arrow functions, destructuring/default/rest parameters, spread,
// optional chaining, nullish coalescing, comma operator, labels/switch/with/
// delete/debugger, unknown globals, internal "__atlas*" identifiers, forbidden
// property names (constructor/__proto__/prototype/caller/callee/arguments).

//
// atlas-js-sync-subset@2 (option `syntax: 2`, used by the forms contracts of
// Modules 4 to 8 only) adds five ways of writing, and nothing else:
//   (a, b) => expression or block; `text ${expression}` without a tag;
//   { name, city }; [...list]; call(...list)
// They give no new power: each one has an exact @1 equivalent (function
// expression, +, name: name, a loop). Globals, forbidden names and properties,
// limits and the runtime profile are those of @1. Without the option the
// validator is @1, unchanged, for Modules 2 and 3.

export const JS_SYNC_SUBSET_CONTRACT = "atlas-js-sync-subset@1";
export const JS_SYNC_SUBSET_V2_CONTRACT = "atlas-js-sync-subset@2";
export const JS_SYNC_SUBSET_MAX_DEPTH = 64;
export const JS_SYNC_SUBSET_MAX_TOKENS = 3000;
export const JS_SYNC_SUBSET_MAX_NODES = 2000;

export const JS_SYNC_SUBSET_ALLOWED_GLOBALS = Object.freeze([
  "undefined", "NaN", "Infinity", "isNaN", "isFinite", "parseInt", "parseFloat",
  "Object", "Array", "String", "Number", "Boolean", "Math", "JSON",
  "Error", "TypeError", "RangeError", "SyntaxError", "ReferenceError", "EvalError", "URIError",
  "console", "document",
]);

const ALLOWED_GLOBALS = new Set(JS_SYNC_SUBSET_ALLOWED_GLOBALS);

const FORBIDDEN_NAMES = new Set([
  "Promise", "eval", "Function", "AsyncFunction", "GeneratorFunction", "AsyncGeneratorFunction",
  "globalThis", "window", "self", "global", "parent", "top", "opener", "frames",
  "Reflect", "Proxy", "WebAssembly", "Symbol", "SharedArrayBuffer", "Atomics",
  "setTimeout", "setInterval", "clearTimeout", "clearInterval", "setImmediate",
  "queueMicrotask", "requestAnimationFrame", "requestIdleCallback",
  "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "navigator", "location",
  "localStorage", "sessionStorage", "indexedDB", "caches", "postMessage",
  "importScripts", "Worker", "SharedWorker", "ServiceWorker", "performance",
  "process", "require", "module", "exports", "Buffer", "Deno", "Bun",
  "arguments", "caller", "callee", "constructor", "prototype", "__proto__",
  "async", "await", "yield",
]);

const FORBIDDEN_PROPERTIES = new Set([
  "constructor", "__proto__", "prototype", "caller", "callee", "arguments",
]);

const RESERVED_WORDS = new Set([
  "break", "case", "catch", "class", "const", "continue", "debugger", "default",
  "delete", "do", "else", "enum", "export", "extends", "false", "finally", "for",
  "function", "if", "implements", "import", "in", "instanceof", "interface", "let",
  "new", "null", "package", "private", "protected", "public", "return", "static",
  "super", "switch", "this", "throw", "true", "try", "typeof", "var", "void",
  "while", "with", "yield",
]);

const OUT_OF_SCOPE_KEYWORDS = new Map([
  ["async", "async functions and async/await are outside the synchronous subset."],
  ["await", "await and async/await are outside the synchronous subset."],
  ["yield", "generators and yield are outside the synchronous subset."],
  ["new", "constructor calls with new are outside the supported synchronous subset."],
  ["class", "classes are outside the supported synchronous subset."],
  ["extends", "classes/extends are outside the supported synchronous subset."],
  ["super", "super is outside the supported synchronous subset."],
  ["this", "this is outside the supported synchronous subset."],
  ["import", "modules/import are outside the supported synchronous subset."],
  ["export", "modules/export are outside the supported synchronous subset."],
  ["with", "with statements are outside the supported synchronous subset."],
  ["delete", "the delete operator is outside the supported synchronous subset."],
  ["void", "the void operator is outside the supported synchronous subset."],
  ["instanceof", "instanceof is outside the supported synchronous subset."],
  ["in", "the in operator and for...in are outside the supported synchronous subset."],
  ["switch", "switch statements are outside the supported synchronous subset."],
  ["case", "switch/case is outside the supported synchronous subset."],
  ["default", "default/switch is outside the supported synchronous subset."],
  ["debugger", "debugger is outside the supported synchronous subset."],
  ["enum", "enum is outside the supported synchronous subset."],
  ["implements", "class/interface syntax is outside the supported synchronous subset."],
  ["interface", "interface syntax is outside the supported synchronous subset."],
  ["package", "class/package syntax is outside the supported synchronous subset."],
  ["private", "private/class syntax is outside the supported synchronous subset."],
  ["protected", "protected/class syntax is outside the supported synchronous subset."],
  ["public", "public/class syntax is outside the supported synchronous subset."],
  ["static", "class/static syntax is outside the supported synchronous subset."],
  ["super", "super is outside the supported synchronous subset."],
]);

function makeError(code, message, line = 1, column = 1) {
  const safeLine = Number.isInteger(line) && line >= 1 ? line : 1;
  const safeColumn = Number.isInteger(column) && column >= 1 ? column : 1;
  return { code, message: String(message).slice(0, 400), line: safeLine, column: safeColumn };
}

class SubsetError extends Error {
  constructor(code, message, line = 1, column = 1) {
    super(message);
    this.code = code;
    this.line = line;
    this.column = column;
  }
}

function isIdentStart(ch) {
  return (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z") || ch === "_" || ch === "$";
}
function isIdentPart(ch) {
  return isIdentStart(ch) || (ch >= "0" && ch <= "9");
}
function isDigit(ch) {
  return ch >= "0" && ch <= "9";
}
// ECMAScript LineTerminator code points: LF, CR, LS and PS. CRLF is a single
// line terminator sequence. The lexer must track all of them exactly like the
// engine: a single-line comment ends at CR/LS/PS too, and token line numbers
// (used for ASI and diagnostics) advance on every line terminator.
function isLineTerminator(ch) {
  return ch === "\n" || ch === "\r" || ch === "\u2028" || ch === "\u2029";
}

function tokenize(source, modern = false) {
  const tokens = [];
  let i = 0;
  let line = 1;
  let column = 1;
  const len = source.length;
  const startLine = () => line;
  const startColumn = () => column;
  // Advance `count` UTF-16 code units. By default ECMAScript line terminators
  // update line/column and CRLF counts as one break; inside a string literal
  // raw U+2028/U+2029 are ordinary characters (options.lineBreaks = false).
  function advance(count = 1, options = {}) {
    const lineBreaks = options.lineBreaks !== false;
    let remaining = count;
    while (remaining > 0 && i < len) {
      const ch = source[i];
      if (lineBreaks && ch === "\r") {
        if (source[i + 1] === "\n") {
          i += 2;
          remaining -= 2;
        } else {
          i += 1;
          remaining -= 1;
        }
        line += 1;
        column = 1;
        continue;
      }
      if (lineBreaks && (ch === "\n" || ch === "\u2028" || ch === "\u2029")) {
        i += 1;
        remaining -= 1;
        line += 1;
        column = 1;
        continue;
      }
      i += 1;
      remaining -= 1;
      column += 1;
    }
  }
  function push(type, value, l, c) {
    if (tokens.length >= JS_SYNC_SUBSET_MAX_TOKENS) {
      throw new SubsetError("code-too-large", `Source exceeds the ${JS_SYNC_SUBSET_MAX_TOKENS}-token validator limit.`, l, c);
    }
    // endLine: only a template can end on another line than its first one.
    tokens.push({ type, value, line: l, column: c, endLine: line });
  }
  // Reads the text of a template, after its ` or after the } of a ${…}, up to
  // the next ${ or to the closing `. `braces` counts the { still open inside
  // each ${…}, so the right } goes back to the text.
  const braces = [];
  function readTemplateText(first, l, c) {
    let out = "";
    while (i < len) {
      const ch = source[i];
      if (ch === "`") {
        advance();
        push("template", { text: out, first, last: true }, l, c);
        return;
      }
      if (ch === "$" && source[i + 1] === "{") {
        advance(2);
        braces.push(0);
        push("template", { text: out, first, last: false }, l, c);
        return;
      }
      if (ch === "\\") {
        const esc = source[i + 1] || "";
        const simple = { n: "\n", t: "\t", "\\": "\\", "'": "'", '"': '"', "`": "`", $: "$", "{": "{" };
        if (!Object.prototype.hasOwnProperty.call(simple, esc)) {
          throw new SubsetError("out-of-scope", "This escape is outside the supported synchronous subset in a template literal.", line, column);
        }
        out += simple[esc];
        advance(2);
        continue;
      }
      out += ch === "\r" ? "\n" : ch;
      advance(ch === "\r" && source[i + 1] === "\n" ? 2 : 1);
    }
    throw new SubsetError("syntax-error", "Unterminated template literal.", l, c);
  }
  // A / that cannot be a division starts a regular expression. Saying so here
  // gives the right reason instead of an error about its first odd character.
  function startsRegularExpression() {
    const last = tokens[tokens.length - 1];
    if (!last) return true;
    if (last.type === "punct") return ![")", "]", "}", "++", "--"].includes(last.value);
    return last.type === "word" && ["return", "typeof", "throw", "else", "do", "of", "in"].includes(last.value);
  }
  function readString(quote) {
    const l = startLine();
    const c = startColumn();
    advance();
    let out = "";
    while (i < len) {
      const ch = source[i];
      if (ch === quote) {
        advance();
        return out;
      }
      if (ch === "\n" || ch === "\r") {
        throw new SubsetError("syntax-error", "Unterminated string literal.", l, c);
      }
      if (ch === "\\") {
        advance();
        if (i >= len) throw new SubsetError("syntax-error", "Unterminated string escape.", l, c);
        const esc = source[i];
        if (isLineTerminator(esc)) {
          throw new SubsetError("out-of-scope", "Line-continuation escapes in strings are outside the supported synchronous subset.", l, c);
        }
        const simple = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0", "\\": "\\", "'": "'", '"': '"' };
        if (Object.prototype.hasOwnProperty.call(simple, esc)) {
          if (esc === "0" && isDigit(source[i + 1] || "")) {
            throw new SubsetError("out-of-scope", "Legacy octal escapes in strings are outside the supported synchronous subset.", l, c);
          }
          if (esc === "0" && source[i + 1] === "8") {
            throw new SubsetError("out-of-scope", "Legacy octal escapes in strings are outside the supported synchronous subset.", l, c);
          }
          out += simple[esc];
          advance();
          continue;
        }
        if (esc === "x") {
          const hex = source.slice(i + 1, i + 3);
          if (!/^[0-9a-fA-F]{2}$/.test(hex)) throw new SubsetError("syntax-error", "Invalid hexadecimal escape in string.", l, c);
          out += String.fromCharCode(parseInt(hex, 16));
          advance(3);
          continue;
        }
        if (esc === "u") {
          if (source[i + 1] === "{") {
            throw new SubsetError("out-of-scope", "Unicode code-point escapes in strings are outside the supported synchronous subset.", l, c);
          }
          const hex = source.slice(i + 1, i + 5);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new SubsetError("syntax-error", "Invalid Unicode escape in string.", l, c);
          out += String.fromCharCode(parseInt(hex, 16));
          advance(5);
          continue;
        }
        throw new SubsetError("syntax-error", `Unsupported string escape "\\${String(esc).slice(0, 8)}".`, l, c);
      }
      out += ch;
      // Raw U+2028/U+2029 are allowed by ES2019/QuickJS inside string literals
      // and are data, not source line breaks: preserve the current line.
      advance(1, { lineBreaks: false });
    }
    throw new SubsetError("syntax-error", "Unterminated string literal.", l, c);
  }
  function readNumber() {
    const l = startLine();
    const c = startColumn();
    const start = i;
    if (source[i] === "0") {
      const next = source[i + 1] || "";
      if (next === "x" || next === "X" || next === "b" || next === "B" || next === "o" || next === "O") {
        throw new SubsetError("out-of-scope", "Hexadecimal, binary and octal numeric literals are outside the supported synchronous subset.", l, c);
      }
      if (isDigit(next) || next === "_") {
        throw new SubsetError("out-of-scope", "Legacy octal literals and numeric separators are outside the supported synchronous subset.", l, c);
      }
      advance();
    } else {
      while (isDigit(source[i] || "")) advance();
    }
    if (source[i] === ".") {
      advance();
      if (!isDigit(source[i] || "")) throw new SubsetError("syntax-error", "Invalid numeric literal.", l, c);
      while (isDigit(source[i] || "")) advance();
    }
    if (source[i] === "e" || source[i] === "E") {
      advance();
      if (source[i] === "+" || source[i] === "-") advance();
      if (!isDigit(source[i] || "")) throw new SubsetError("syntax-error", "Invalid exponent in numeric literal.", l, c);
      while (isDigit(source[i] || "")) advance();
    }
    const next = source[i] || "";
    if (next === "_") throw new SubsetError("out-of-scope", "Numeric separators are outside the supported synchronous subset.", l, c);
    if (next === "n") throw new SubsetError("out-of-scope", "BigInt literals are outside the supported synchronous subset.", l, c);
    if (isIdentStart(next) || isDigit(next)) throw new SubsetError("syntax-error", "Invalid numeric literal.", l, c);
    push("number", source.slice(start, i), l, c);
  }
  while (i < len) {
    const ch = source[i];
    if (ch === " " || ch === "\t" || ch === "\f" || ch === "\v" || isLineTerminator(ch)) {
      advance();
      continue;
    }
    const l = startLine();
    const c = startColumn();
    // Annex B HTML-like open comments (`<!--`) are recognized by script-goal
    // engines such as QuickJS even mid-line, where this subset would read
    // `< ! --`. Reject the contiguous marker structurally so accepted code is
    // never partially commented out by the engine.
    if (ch === "<" && source.startsWith("<!--", i)) {
      throw new SubsetError("out-of-scope", "HTML-like comments (<!-- ...) are outside the supported synchronous subset.", l, c);
    }
    if (ch === "/" && source[i + 1] === "/") {
      advance(2);
      while (i < len && !isLineTerminator(source[i])) advance();
      continue;
    }
    if (ch === "/" && source[i + 1] === "*") {
      advance(2);
      let closed = false;
      while (i < len) {
        if (source[i] === "*" && source[i + 1] === "/") {
          advance(2);
          closed = true;
          break;
        }
        advance();
      }
      if (!closed) throw new SubsetError("syntax-error", "Unterminated block comment.", l, c);
      continue;
    }
    if (ch === "'" || ch === '"') {
      const value = readString(ch);
      push("string", value, l, c);
      continue;
    }
    if (ch === "`" && modern) {
      advance();
      readTemplateText(true, l, c);
      continue;
    }
    if (ch === "}" && braces.length > 0 && braces[braces.length - 1] === 0) {
      braces.pop();
      advance();
      readTemplateText(false, l, c);
      continue;
    }
    if (ch === "`") {
      throw new SubsetError("out-of-scope", "Template literals are outside the supported synchronous subset.", l, c);
    }
    if (isDigit(ch)) {
      readNumber();
      continue;
    }
    if (isIdentStart(ch)) {
      const start = i;
      advance();
      while (i < len && isIdentPart(source[i])) advance();
      push("word", source.slice(start, i), l, c);
      continue;
    }
    if (ch === "/" && startsRegularExpression()) {
      throw new SubsetError("out-of-scope", "Regular expression/template/optional syntax is outside the supported synchronous subset.", l, c);
    }
    if (modern && (source.startsWith("=>", i) || source.startsWith("...", i))) {
      const text = ch === "=" ? "=>" : "...";
      advance(text.length);
      push("punct", text, l, c);
      continue;
    }
    // Explicit out-of-scope operators / tokens (longest first).
    const outOfScopeTokens = [
      ["=>", "Arrow functions are outside the supported synchronous subset."],
      ["?.", "Optional chaining is outside the supported synchronous subset."],
      ["??", "Nullish coalescing is outside the supported synchronous subset."],
      ["**", "The exponentiation operator is outside the supported synchronous subset."],
      ["...", "Spread/rest syntax is outside the supported synchronous subset."],
      ["&&=", "Logical assignment operators are outside the supported synchronous subset."],
      ["||=", "Logical assignment operators are outside the supported synchronous subset."],
      ["??=", "Logical assignment operators are outside the supported synchronous subset."],
      ["<<", "Bitwise shift operators are outside the supported synchronous subset."],
      [">>", "Bitwise shift operators are outside the supported synchronous subset."],
      ["&=", "Bitwise operators are outside the supported synchronous subset."],
      ["|=", "Bitwise operators are outside the supported synchronous subset."],
      ["^=", "Bitwise operators are outside the supported synchronous subset."],
    ];
    let matchedOut = false;
    for (const [text, message] of outOfScopeTokens) {
      if (source.startsWith(text, i)) {
        throw new SubsetError("out-of-scope", message, l, c);
      }
    }
    if (matchedOut) continue;
    if (ch === "\\") {
      throw new SubsetError("out-of-scope", "Unicode/escaped identifiers are outside the supported synchronous subset.", l, c);
    }
    if (ch === "#") {
      throw new SubsetError("out-of-scope", "Private fields and hash syntax are outside the supported synchronous subset.", l, c);
    }
    const multi = ["===", "!==", "==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%="];
    let found = null;
    for (const op of multi) {
      if (source.startsWith(op, i)) {
        found = op;
        break;
      }
    }
    if (found) {
      advance(found.length);
      push("punct", found, l, c);
      continue;
    }
    if ("{}()[];,:?.+-*/%!=<>".includes(ch)) {
      if (braces.length > 0 && ch === "{") braces[braces.length - 1] += 1;
      if (braces.length > 0 && ch === "}") braces[braces.length - 1] -= 1;
      advance();
      push("punct", ch, l, c);
      continue;
    }
    if (ch === "&" || ch === "|" || ch === "^" || ch === "~") {
      throw new SubsetError("out-of-scope", "Bitwise operators are outside the supported synchronous subset.", l, c);
    }
    if (ch === "@") {
      throw new SubsetError("syntax-error", "Unexpected character '@'.", l, c);
    }
    throw new SubsetError("syntax-error", `Unexpected character ${JSON.stringify(ch)}.`, l, c);
  }
  const eofLine = line;
  const eofCol = column;
  tokens.push({ type: "eof", value: "", line: eofLine, column: eofCol });
  return tokens;
}

class Parser {
  constructor(tokens, modern = false) {
    this.modern = modern;
    this.tokens = tokens;
    this.pos = 0;
    this.lastLine = 1;
    this.depth = 0;
    this.nodes = 0;
    this.functionDepth = 0;
    this.loopDepth = 0;
  }
  current(offset = 0) {
    const index = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[index];
  }
  is(type, value) {
    const tok = this.current();
    if (type && tok.type !== type) return false;
    return value === undefined || tok.value === value;
  }
  isWord(value) {
    return this.is("word", value);
  }
  isPunct(value) {
    return this.is("punct", value);
  }
  advance() {
    const tok = this.current();
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    this.lastLine = tok.endLine ?? tok.line;
    return tok;
  }
  error(code, message, tok = this.current()) {
    return new SubsetError(code, message, tok?.line ?? 1, tok?.column ?? 1);
  }
  unexpected(tok = this.current()) {
    if (tok.type === "eof") return this.error("syntax-error", "Unexpected end of source.", tok);
    if (tok.type === "template") return this.error("syntax-error", "Unexpected template literal.", tok);
    if (tok.type === "word") {
      if (OUT_OF_SCOPE_KEYWORDS.has(tok.value)) return this.error("out-of-scope", OUT_OF_SCOPE_KEYWORDS.get(tok.value), tok);
      return this.error("syntax-error", `Unexpected identifier "${tok.value}".`, tok);
    }
    return this.error("syntax-error", `Unexpected token "${String(tok.value).slice(0, 24)}".`, tok);
  }
  node(type, props = {}) {
    this.nodes += 1;
    if (this.nodes > JS_SYNC_SUBSET_MAX_NODES) {
      throw this.error("code-too-large", `Source exceeds the ${JS_SYNC_SUBSET_MAX_NODES}-node validator limit.`);
    }
    return { type, ...props };
  }
  enter() {
    this.depth += 1;
    if (this.depth > JS_SYNC_SUBSET_MAX_DEPTH) {
      throw this.error("code-too-large", `Source nesting exceeds the ${JS_SYNC_SUBSET_MAX_DEPTH}-level validator limit.`);
    }
  }
  leave() {
    this.depth -= 1;
  }
  expect(value) {
    if (!this.isPunct(value)) {
      const tok = this.current();
      if (OUT_OF_SCOPE_KEYWORDS.has(tok.value)) throw this.error("out-of-scope", OUT_OF_SCOPE_KEYWORDS.get(tok.value), tok);
      throw this.error("syntax-error", `Expected "${value}".`, tok);
    }
    return this.advance();
  }
  expectWord(value) {
    if (!this.isWord(value)) {
      const tok = this.current();
      throw this.error("syntax-error", `Expected "${value}".`, tok);
    }
    return this.advance();
  }
  consumeSemicolon() {
    if (this.isPunct(";")) {
      this.advance();
      return;
    }
    const tok = this.current();
    if (tok.type === "eof" || (tok.type === "punct" && tok.value === "}")) return;
    if (tok.line > this.lastLine) return;
    throw this.error("syntax-error", "Expected ';' or a line break before the next statement.", tok);
  }
  assertAllowedWord(tok) {
    if (OUT_OF_SCOPE_KEYWORDS.has(tok.value)) {
      throw this.error("out-of-scope", OUT_OF_SCOPE_KEYWORDS.get(tok.value), tok);
    }
  }
  checkBindingName(tok) {
    if (tok.type !== "word") {
      throw this.error("syntax-error", "Expected an identifier.", tok);
    }
    this.assertAllowedWord(tok);
    if (RESERVED_WORDS.has(tok.value)) {
      throw this.error("syntax-error", `Reserved word "${tok.value}" cannot be used as a binding name.`, tok);
    }
    const name = tok.value;
    if (name.startsWith("__atlas")) {
      throw this.error("out-of-scope", "Identifiers starting with \"__atlas\" are reserved for the trusted evaluator.", tok);
    }
    if (FORBIDDEN_NAMES.has(name) || ALLOWED_GLOBALS.has(name)) {
      throw this.error("out-of-scope", `Binding name "${name}" is outside the supported synchronous subset (reserved or built-in global).`, tok);
    }
    return name;
  }
  checkPropertyName(tok) {
    if (tok.type !== "word" && tok.type !== "string") {
      throw this.error("syntax-error", "Expected a property name.", tok);
    }
    const name = String(tok.value);
    if (FORBIDDEN_PROPERTIES.has(name)) {
      throw this.error("out-of-scope", `Property "${name}" is outside the supported synchronous subset.`, tok);
    }
    return name;
  }
  parseIdentifierReference() {
    const tok = this.current();
    if (tok.type !== "word") throw this.unexpected(tok);
    this.assertAllowedWord(tok);
    if (RESERVED_WORDS.has(tok.value)) {
      if (tok.value === "true" || tok.value === "false" || tok.value === "null") return null;
      throw this.error("syntax-error", `Unexpected reserved word "${tok.value}".`, tok);
    }
    if (tok.value.startsWith("__atlas")) {
      throw this.error("out-of-scope", "Identifiers starting with \"__atlas\" are reserved for the trusted evaluator.", tok);
    }
    if (FORBIDDEN_NAMES.has(tok.value)) {
      throw this.error("out-of-scope", `Identifier "${tok.value}" is outside the supported synchronous subset.`, tok);
    }
    this.advance();
    return this.node("Identifier", { name: tok.value, line: tok.line, column: tok.column });
  }
  parseProgram() {
    const body = [];
    while (!this.is("eof")) body.push(this.parseStatement({ singleStatement: false }));
    return this.node("Program", { body });
  }
  parseStatement(options = {}) {
    this.enter();
    try {
      const tok = this.current();
      const singleStatement = options.singleStatement === true;
      if (tok.type === "punct") {
        if (tok.value === ";") {
          this.advance();
          return this.node("EmptyStatement");
        }
        if (tok.value === "{") return this.parseBlockStatement();
      }
      if (tok.type === "word") {
        if (tok.value === "var" || tok.value === "let" || tok.value === "const") {
          if (singleStatement && tok.value !== "var") {
            throw this.error("syntax-error", `Lexical declarations (${tok.value}) cannot appear in a single-statement context.`, tok);
          }
          const decl = this.parseVariableDeclaration(false);
          this.consumeSemicolon();
          return decl;
        }
        if (tok.value === "function") {
          if (singleStatement) {
            throw this.error("syntax-error", "Function declarations cannot appear in a single-statement context.", tok);
          }
          return this.parseFunctionDeclaration();
        }
        if (tok.value === "if") return this.parseIfStatement();
        if (tok.value === "while") return this.parseWhileStatement();
        if (tok.value === "do") return this.parseDoWhileStatement();
        if (tok.value === "for") return this.parseForStatement();
        if (tok.value === "return") return this.parseReturnStatement();
        if (tok.value === "break" || tok.value === "continue") return this.parseBreakContinueStatement();
        if (tok.value === "throw") return this.parseThrowStatement();
        if (tok.value === "try") return this.parseTryStatement();
        if (OUT_OF_SCOPE_KEYWORDS.has(tok.value)) {
          throw this.error("out-of-scope", OUT_OF_SCOPE_KEYWORDS.get(tok.value), tok);
        }
        if (tok.value === "catch" || tok.value === "finally" || tok.value === "else") {
          throw this.error("syntax-error", `Unexpected "${tok.value}".`, tok);
        }
      }
      const expression = this.parseExpression();
      this.consumeSemicolon();
      return this.node("ExpressionStatement", { expression });
    } finally {
      this.leave();
    }
  }
  parseBlockStatement() {
    this.expect("{");
    const body = [];
    while (!this.isPunct("}")) {
      if (this.is("eof")) throw this.error("syntax-error", "Unterminated block; expected \"}\".");
      body.push(this.parseStatement({ singleStatement: false }));
    }
    this.expect("}");
    return this.node("BlockStatement", { body });
  }
  parseVariableDeclaration(inForHeader) {
    const kindTok = this.advance();
    const kind = kindTok.value;
    const declarations = [];
    let count = 0;
    for (;;) {
      const idTok = this.current();
      if (idTok.type === "punct" && (idTok.value === "[" || idTok.value === "{")) {
        throw this.error("out-of-scope", "Destructuring declarations are outside the supported synchronous subset.", idTok);
      }
      const name = this.checkBindingName(idTok);
      this.advance();
      let init = null;
      if (this.isPunct("=")) {
        this.advance();
        init = this.parseAssignmentExpression();
      } else if (inForHeader && (this.isWord("of") || this.isWord("in"))) {
        init = null;
      } else if (kind === "const") {
        throw this.error("syntax-error", "const declarations require an initializer.", this.current());
      }
      declarations.push(this.node("VariableDeclarator", { id: this.node("Identifier", { name, line: idTok.line, column: idTok.column }), init }));
      count += 1;
      if (inForHeader) break;
      if (this.isPunct(",")) {
        this.advance();
        continue;
      }
      break;
    }
    return this.node("VariableDeclaration", { kind, declarations, count });
  }
  parseFunctionDeclaration() {
    this.expectWord("function");
    if (this.isPunct("*")) throw this.error("out-of-scope", "Generator functions are outside the supported synchronous subset.");
    const idTok = this.current();
    const name = this.checkBindingName(idTok);
    this.advance();
    return this.parseFunctionRest("FunctionDeclaration", this.node("Identifier", { name, line: idTok.line, column: idTok.column }), false);
  }
  parseFunctionExpression() {
    this.expectWord("function");
    if (this.isPunct("*")) throw this.error("out-of-scope", "Generator functions are outside the supported synchronous subset.");
    let id = null;
    let name = null;
    if (this.current().type === "word" && !this.isPunct("(")) {
      const idTok = this.current();
      name = this.checkBindingName(idTok);
      this.advance();
      id = this.node("Identifier", { name, line: idTok.line, column: idTok.column });
    }
    return this.parseFunctionRest("FunctionExpression", id, true);
  }
  // ...list, in an array or in a call.
  parseElement() {
    if (!this.modern || !this.isPunct("...")) return this.parseAssignmentExpression();
    this.advance();
    return this.node("SpreadElement", { argument: this.parseAssignmentExpression() });
  }
  parseTemplateLiteral() {
    const start = this.advance();
    if (start.value.last) return this.node("Literal", { kind: "string", value: start.value.text });
    const expressions = [];
    for (;;) {
      expressions.push(this.parseExpression());
      const next = this.current();
      if (next.type !== "template" || next.value.first) throw this.error("syntax-error", "Expected } to close the ${ of a template literal.", next);
      this.advance();
      if (next.value.last) return this.node("TemplateLiteral", { expressions });
    }
  }
  // (…) => or name =>, on one line as in the language.
  startsArrowFunction() {
    if (!this.modern) return false;
    const tok = this.current();
    if (tok.type === "word") return this.isArrowAt(1);
    if (tok.type !== "punct" || tok.value !== "(") return false;
    let depth = 0;
    for (let offset = 0; this.pos + offset < this.tokens.length; offset += 1) {
      const { type, value } = this.current(offset);
      if (type === "eof") return false;
      if (type !== "punct") continue;
      if (value === "(" || value === "[" || value === "{") depth += 1;
      if (value === ")" || value === "]" || value === "}") depth -= 1;
      if (depth === 0) return this.isArrowAt(offset + 1);
    }
    return false;
  }
  isArrowAt(offset) {
    const tok = this.current(offset);
    return tok.type === "punct" && tok.value === "=>";
  }
  parseArrowFunction() {
    this.enter();
    try {
      const params = [];
      if (this.current().type === "word") {
        const tok = this.current();
        const name = this.checkBindingName(tok);
        this.advance();
        params.push(this.node("Identifier", { name, line: tok.line, column: tok.column }));
      } else {
        params.push(...this.parseParameters());
      }
      const arrow = this.current();
      if (arrow.line !== this.lastLine) throw this.error("syntax-error", "The arrow => must be on the same line as its parameters.", arrow);
      this.advance();
      if (this.isPunct("{")) return this.node("FunctionExpression", { id: null, params, body: this.parseFunctionBody(), isExpression: true });
      // An expression body is a block that returns it.
      const statement = this.node("ReturnStatement", { argument: this.parseAssignmentExpression() });
      return this.node("FunctionExpression", { id: null, params, body: this.node("BlockStatement", { body: [statement] }), isExpression: true });
    } finally {
      this.leave();
    }
  }
  parseFunctionRest(type, id, isExpression) {
    const params = this.parseParameters();
    const body = this.parseFunctionBody();
    return this.node(type, { id, params, body, isExpression });
  }
  parseParameters() {
    this.expect("(");
    const params = [];
    const paramNames = new Set();
    if (!this.isPunct(")")) {
      for (;;) {
        if (this.isPunct(".") || this.isPunct("...")) throw this.error("out-of-scope", "Rest parameters, spread and destructuring are outside the supported synchronous subset.");
        const pTok = this.current();
        if (pTok.type === "punct" && (pTok.value === "[" || pTok.value === "{")) {
          throw this.error("out-of-scope", "Destructuring parameters are outside the supported synchronous subset.");
        }
        const pname = this.checkBindingName(pTok);
        if (paramNames.has(pname)) throw this.error("syntax-error", `Duplicate parameter name "${pname}".`, pTok);
        paramNames.add(pname);
        this.advance();
        if (this.isPunct("=")) throw this.error("out-of-scope", "Default parameter values are outside the supported synchronous subset.");
        params.push(this.node("Identifier", { name: pname, line: pTok.line, column: pTok.column }));
        if (this.isPunct(",")) {
          this.advance();
          if (this.isPunct(")")) break;
          continue;
        }
        break;
      }
    }
    this.expect(")");
    return params;
  }
  parseFunctionBody() {
    if (!this.isPunct("{")) throw this.error("syntax-error", "Function body must be a block.");
    const savedFunctionDepth = this.functionDepth;
    const savedLoopDepth = this.loopDepth;
    this.functionDepth += 1;
    this.loopDepth = 0;
    try {
      return this.parseBlockStatement();
    } finally {
      this.functionDepth = savedFunctionDepth;
      this.loopDepth = savedLoopDepth;
    }
  }
  parseIfStatement() {
    this.expectWord("if");
    this.expect("(");
    const test = this.parseExpression();
    this.expect(")");
    const consequent = this.parseStatement({ singleStatement: true });
    let alternate = null;
    if (this.isWord("else")) {
      this.advance();
      alternate = this.parseStatement({ singleStatement: true });
    }
    return this.node("IfStatement", { test, consequent, alternate });
  }
  parseWhileStatement() {
    this.expectWord("while");
    this.expect("(");
    const test = this.parseExpression();
    this.expect(")");
    this.loopDepth += 1;
    let body;
    try {
      body = this.parseStatement({ singleStatement: true });
    } finally {
      this.loopDepth -= 1;
    }
    return this.node("WhileStatement", { test, body });
  }
  parseDoWhileStatement() {
    this.expectWord("do");
    this.loopDepth += 1;
    let body;
    try {
      body = this.parseStatement({ singleStatement: true });
    } finally {
      this.loopDepth -= 1;
    }
    this.expectWord("while");
    this.expect("(");
    const test = this.parseExpression();
    this.expect(")");
    if (this.isPunct(";")) this.advance();
    return this.node("DoWhileStatement", { body, test });
  }
  parseForStatement() {
    this.expectWord("for");
    if (this.isWord("await")) {
      throw this.error("out-of-scope", "for await is outside the supported synchronous subset.");
    }
    this.expect("(");
    let init = null;
    if (this.isWord("var") || this.isWord("let") || this.isWord("const")) {
      const kind = this.current().value;
      const kindTok = this.advance();
      const idTok = this.current();
      if (idTok.type === "punct" && (idTok.value === "[" || idTok.value === "{")) {
        throw this.error("out-of-scope", "Destructuring declarations are outside the supported synchronous subset.", idTok);
      }
      const name = this.checkBindingName(idTok);
      this.advance();
      if (this.isWord("in")) {
        throw this.error("out-of-scope", "for...in is outside the supported synchronous subset.");
      }
      if (this.isWord("of")) {
        this.advance();
        const iterable = this.parseExpression();
        this.expect(")");
        this.loopDepth += 1;
        let body;
        try {
          body = this.parseStatement({ singleStatement: true });
        } finally {
          this.loopDepth -= 1;
        }
        const decl = this.node("VariableDeclaration", {
          kind,
          declarations: [this.node("VariableDeclarator", { id: this.node("Identifier", { name, line: idTok.line, column: idTok.column }), init: null })],
          count: 1,
          forOf: true,
        });
        return this.node("ForOfStatement", { left: decl, iterable, body });
      }
      // Classic for with declaration: rewind logically by building declarators manually.
      const declarations = [];
      let firstInit = null;
      if (this.isPunct("=")) {
        this.advance();
        firstInit = this.parseAssignmentExpression();
      } else if (kind === "const") {
        throw this.error("syntax-error", "const declarations require an initializer.", this.current());
      }
      declarations.push(this.node("VariableDeclarator", { id: this.node("Identifier", { name, line: idTok.line, column: idTok.column }), init: firstInit }));
      while (this.isPunct(",")) {
        this.advance();
        const nextTok = this.current();
        const nextName = this.checkBindingName(nextTok);
        this.advance();
        let nextInit = null;
        if (this.isPunct("=")) {
          this.advance();
          nextInit = this.parseAssignmentExpression();
        } else if (kind === "const") {
          throw this.error("syntax-error", "const declarations require an initializer.", this.current());
        }
        declarations.push(this.node("VariableDeclarator", { id: this.node("Identifier", { name: nextName, line: nextTok.line, column: nextTok.column }), init: nextInit }));
      }
      init = this.node("VariableDeclaration", { kind, declarations, count: declarations.length });
      this.expect(";");
    } else if (this.isPunct(";")) {
      this.advance();
    } else {
      init = this.parseExpression();
      if (this.isWord("in") || this.isWord("of")) {
        throw this.error("out-of-scope", `for...${this.current().value} without a declaration is outside the supported synchronous subset.`);
      }
      this.expect(";");
    }
    let test = null;
    if (!this.isPunct(";")) test = this.parseExpression();
    this.expect(";");
    let update = null;
    if (!this.isPunct(")")) update = this.parseExpression();
    this.expect(")");
    this.loopDepth += 1;
    let body;
    try {
      body = this.parseStatement({ singleStatement: true });
    } finally {
      this.loopDepth -= 1;
    }
    return this.node("ForStatement", { init, test, update, body });
  }
  parseReturnStatement() {
    const tok = this.advance();
    if (this.functionDepth <= 0) {
      throw this.error("out-of-scope", "return is only supported inside a function.", tok);
    }
    let argument = null;
    const next = this.current();
    if (!(next.type === "eof" || (next.type === "punct" && (next.value === ";" || next.value === "}")) || next.line > tok.line)) {
      argument = this.parseExpression();
    }
    this.consumeSemicolon();
    return this.node("ReturnStatement", { argument });
  }
  parseBreakContinueStatement() {
    const tok = this.advance();
    if (this.loopDepth <= 0) {
      throw this.error("out-of-scope", `${tok.value} is only supported directly inside a loop.`, tok);
    }
    if (this.current().type === "word" && this.current().line === tok.line) {
      throw this.error("out-of-scope", "Labels on break/continue are outside the supported synchronous subset.", this.current());
    }
    this.consumeSemicolon();
    return this.node(tok.value === "break" ? "BreakStatement" : "ContinueStatement");
  }
  parseThrowStatement() {
    const tok = this.advance();
    const next = this.current();
    if (next.type === "eof" || (next.type === "punct" && (next.value === ";" || next.value === "}")) || next.line > tok.line) {
      throw this.error("syntax-error", "throw requires an expression on the same line.", next);
    }
    const argument = this.parseExpression();
    this.consumeSemicolon();
    return this.node("ThrowStatement", { argument });
  }
  parseTryStatement() {
    this.expectWord("try");
    const block = this.parseBlockStatement();
    let handler = null;
    let finalizer = null;
    if (this.isWord("catch")) {
      this.advance();
      let param = null;
      if (this.isPunct("(")) {
        this.advance();
        if (this.isPunct(".")) throw this.error("out-of-scope", "Rest/destructuring catch parameters are outside the supported synchronous subset.");
        const pTok = this.current();
        const name = this.checkBindingName(pTok);
        this.advance();
        param = this.node("Identifier", { name, line: pTok.line, column: pTok.column });
        this.expect(")");
      }
      const body = this.parseBlockStatement();
      handler = this.node("CatchClause", { param, body });
    }
    if (this.isWord("finally")) {
      this.advance();
      finalizer = this.parseBlockStatement();
    }
    if (!handler && !finalizer) throw this.error("syntax-error", "try requires catch or finally.");
    return this.node("TryStatement", { block, handler, finalizer });
  }
  parseExpression() {
    this.enter();
    try {
      return this.parseAssignmentExpression();
    } finally {
      this.leave();
    }
  }
  parseAssignmentExpression() {
    if (this.startsArrowFunction()) return this.parseArrowFunction();
    const left = this.parseConditionalExpression();
    if (this.current().type === "punct" && ["=", "+=", "-=", "*=", "/=", "%="].includes(this.current().value)) {
      const op = this.advance().value;
      if (left.type !== "Identifier" && left.type !== "MemberExpression") {
        throw this.error("syntax-error", "Invalid assignment target.", this.current());
      }
      const right = this.parseAssignmentExpression();
      return this.node("AssignmentExpression", { operator: op, left, right });
    }
    return left;
  }
  parseConditionalExpression() {
    const test = this.parseLogicalOrExpression();
    if (this.isPunct("?")) {
      this.advance();
      const consequent = this.parseAssignmentExpression();
      this.expect(":");
      const alternate = this.parseAssignmentExpression();
      return this.node("ConditionalExpression", { test, consequent, alternate });
    }
    return test;
  }
  parseLogicalOrExpression() {
    let left = this.parseLogicalAndExpression();
    while (this.isPunct("||")) {
      this.advance();
      const right = this.parseLogicalAndExpression();
      left = this.node("BinaryExpression", { operator: "||", left, right });
    }
    return left;
  }
  parseLogicalAndExpression() {
    let left = this.parseEqualityExpression();
    while (this.isPunct("&&")) {
      this.advance();
      const right = this.parseEqualityExpression();
      left = this.node("BinaryExpression", { operator: "&&", left, right });
    }
    return left;
  }
  parseEqualityExpression() {
    let left = this.parseRelationalExpression();
    while (this.current().type === "punct" && ["==", "!=", "===", "!=="].includes(this.current().value)) {
      const op = this.advance().value;
      const right = this.parseRelationalExpression();
      left = this.node("BinaryExpression", { operator: op, left, right });
    }
    return left;
  }
  parseRelationalExpression() {
    let left = this.parseAdditiveExpression();
    for (;;) {
      if (this.current().type === "punct" && ["<", "<=", ">", ">="].includes(this.current().value)) {
        const op = this.advance().value;
        const right = this.parseAdditiveExpression();
        left = this.node("BinaryExpression", { operator: op, left, right });
        continue;
      }
      if (this.isWord("in") || this.isWord("instanceof")) {
        throw this.error("out-of-scope", OUT_OF_SCOPE_KEYWORDS.get(this.current().value), this.current());
      }
      break;
    }
    return left;
  }
  parseAdditiveExpression() {
    let left = this.parseMultiplicativeExpression();
    while (this.current().type === "punct" && (this.current().value === "+" || this.current().value === "-")) {
      const op = this.advance().value;
      const right = this.parseMultiplicativeExpression();
      left = this.node("BinaryExpression", { operator: op, left, right });
    }
    return left;
  }
  parseMultiplicativeExpression() {
    let left = this.parseUnaryExpression();
    while (this.current().type === "punct" && (this.current().value === "*" || this.current().value === "/" || this.current().value === "%")) {
      const op = this.advance().value;
      const right = this.parseUnaryExpression();
      left = this.node("BinaryExpression", { operator: op, left, right });
    }
    return left;
  }
  parseUnaryExpression() {
    this.enter();
    try {
      const tok = this.current();
      if (tok.type === "punct" && (tok.value === "!" || tok.value === "-" || tok.value === "+")) {
        this.advance();
        const argument = this.parseUnaryExpression();
        return this.node("UnaryExpression", { operator: tok.value, argument });
      }
      if (tok.type === "punct" && (tok.value === "++" || tok.value === "--")) {
        this.advance();
        const argument = this.parseUnaryExpression();
        if (argument.type !== "Identifier" && argument.type !== "MemberExpression") {
          throw this.error("syntax-error", "Invalid update target.", tok);
        }
        return this.node("UpdateExpression", { operator: tok.value, argument, prefix: true });
      }
      if (tok.type === "word" && tok.value === "typeof") {
        this.advance();
        const argument = this.parseUnaryExpression();
        return this.node("UnaryExpression", { operator: "typeof", argument });
      }
      if (tok.type === "word" && (tok.value === "delete" || tok.value === "void" || tok.value === "await")) {
        throw this.error("out-of-scope", OUT_OF_SCOPE_KEYWORDS.get(tok.value) ?? "Operator outside the synchronous subset.", tok);
      }
      return this.parsePostfixExpression();
    } finally {
      this.leave();
    }
  }
  parsePostfixExpression() {
    const expr = this.parseCallMemberExpression();
    if (this.current().type === "punct" && (this.current().value === "++" || this.current().value === "--")) {
      const tok = this.current();
      if (tok.line === this.lastLine) {
        if (expr.type !== "Identifier" && expr.type !== "MemberExpression") {
          throw this.error("syntax-error", "Invalid update target.", tok);
        }
        this.advance();
        return this.node("UpdateExpression", { operator: tok.value, argument: expr, prefix: false });
      }
    }
    return expr;
  }
  parseCallMemberExpression() {
    let expr = this.parsePrimaryExpression();
    for (;;) {
      if (this.isPunct(".")) {
        this.advance();
        const propTok = this.current();
        if (propTok.type !== "word") throw this.unexpected(propTok);
        const name = this.checkPropertyName(propTok);
        this.advance();
        expr = this.node("MemberExpression", {
          object: expr,
          property: this.node("Identifier", { name, line: propTok.line, column: propTok.column }),
          computed: false,
        });
        continue;
      }
      if (this.isPunct("[")) {
        this.advance();
        const property = this.parseExpression();
        this.expect("]");
        if (property.type === "Literal" && property.kind === "string" && FORBIDDEN_PROPERTIES.has(property.value)) {
          throw this.error("out-of-scope", `Property "${property.value}" is outside the supported synchronous subset.`, this.current());
        }
        expr = this.node("MemberExpression", { object: expr, property, computed: true });
        continue;
      }
      if (this.isPunct("(")) {
        this.advance();
        const args = [];
        if (!this.isPunct(")")) {
          for (;;) {
            args.push(this.parseElement());
            if (this.isPunct(",")) {
              this.advance();
              if (this.isPunct(")")) break;
              continue;
            }
            break;
          }
        }
        this.expect(")");
        expr = this.node("CallExpression", { callee: expr, arguments: args });
        continue;
      }
      if (this.current().type === "template" && this.current().value.first) {
        throw this.error("out-of-scope", "A name or a value just before a template literal (tagged template) is outside the supported synchronous subset.");
      }
      if (this.isPunct("?.")) throw this.error("out-of-scope", "Optional chaining is outside the supported synchronous subset.");
      break;
    }
    return expr;
  }
  parsePrimaryExpression() {
    this.enter();
    try {
      const tok = this.current();
      if (tok.type === "number") {
        this.advance();
        return this.node("Literal", { kind: "number", value: tok.value });
      }
      if (tok.type === "string") {
        this.advance();
        return this.node("Literal", { kind: "string", value: tok.value });
      }
      if (tok.type === "template" && tok.value.first) return this.parseTemplateLiteral();
      if (tok.type === "word") {
        if (tok.value === "true" || tok.value === "false") {
          this.advance();
          return this.node("Literal", { kind: "boolean", value: tok.value === "true" });
        }
        if (tok.value === "null") {
          this.advance();
          return this.node("Literal", { kind: "null", value: null });
        }
        if (tok.value === "function") return this.parseFunctionExpression();
        if (tok.value === "async") throw this.error("out-of-scope", "Async functions and async/await are outside the synchronous subset.", tok);
        if (OUT_OF_SCOPE_KEYWORDS.has(tok.value)) throw this.error("out-of-scope", OUT_OF_SCOPE_KEYWORDS.get(tok.value), tok);
        if (RESERVED_WORDS.has(tok.value)) throw this.error("syntax-error", `Unexpected reserved word "${tok.value}".`, tok);
        return this.parseIdentifierReference();
      }
      if (tok.type === "punct") {
        if (tok.value === "(") {
          this.advance();
          const expr = this.parseExpression();
          this.expect(")");
          return expr;
        }
        if (tok.value === "[") return this.parseArrayLiteral();
        if (tok.value === "{") return this.parseObjectLiteral();
        if (tok.value === "=>") throw this.error("out-of-scope", "Arrow functions are outside the supported synchronous subset.", tok);
        if (tok.value === "/" || tok.value === "?.") throw this.error("out-of-scope", "Regular expression/template/optional syntax is outside the supported synchronous subset.", tok);
      }
      throw this.unexpected(tok);
    } finally {
      this.leave();
    }
  }
  parseArrayLiteral() {
    this.expect("[");
    const elements = [];
    while (!this.isPunct("]")) {
      if (this.is("eof")) throw this.error("syntax-error", "Unterminated array literal.");
      if (this.isPunct(",")) throw this.error("out-of-scope", "Array holes are outside the supported synchronous subset.");
      elements.push(this.parseElement());
      if (this.isPunct(",")) {
        this.advance();
        continue;
      }
      break;
    }
    this.expect("]");
    return this.node("ArrayExpression", { elements });
  }
  parseObjectLiteral() {
    this.expect("{");
    const properties = [];
    while (!this.isPunct("}")) {
      if (this.is("eof")) throw this.error("syntax-error", "Unterminated object literal.");
      if (this.isPunct("...")) throw this.error("out-of-scope", "Spread properties are outside the supported synchronous subset.");
      const keyTok = this.current();
      if (keyTok.type !== "word" && keyTok.type !== "string" && keyTok.type !== "number") {
        throw this.error("syntax-error", "Unsupported object property key.", keyTok);
      }
      if (keyTok.type === "punct" && keyTok.value === "[") throw this.error("out-of-scope", "Computed object keys are outside the supported synchronous subset.");
      const keyName = String(keyTok.value);
      if (FORBIDDEN_PROPERTIES.has(keyName) || keyName === "__proto__") {
        throw this.error("out-of-scope", `Object property "${keyName}" is outside the supported synchronous subset.`, keyTok);
      }
      if (this.modern && keyTok.type === "word" && this.current(1).type === "punct" && [",", "}"].includes(this.current(1).value)) {
        const value = this.parseIdentifierReference();
        if (!value) throw this.unexpected(keyTok);
        properties.push({ key: keyName, value });
        if (this.isPunct(",")) this.advance();
        continue;
      }
      this.advance();
      if (!this.isPunct(":")) {
        throw this.error("out-of-scope", "Object shorthand/method properties are outside the supported synchronous subset.", this.current());
      }
      this.advance();
      const value = this.parseAssignmentExpression();
      properties.push({ key: keyName, value });
      if (this.isPunct(",")) {
        this.advance();
        continue;
      }
      break;
    }
    this.expect("}");
    return this.node("ObjectExpression", { properties });
  }
}

// --- Scope and reference validation ----------------------------------------

function validateAst(program) {
  class Scope {
    constructor(parent, isFunction = false) {
      this.parent = parent;
      this.isFunction = isFunction;
      this.names = new Set();
      this.lexicalOwners = new Map();
      this.varNames = new Set();
      this.functionVarNames = new Set();
      this.paramNames = new Set();
    }
    declarePlain(name) {
      this.names.add(name);
    }
    declareParam(name) {
      this.names.add(name);
      this.paramNames.add(name);
    }
    declareVarName(name) {
      this.names.add(name);
      this.varNames.add(name);
    }
    has(name) {
      for (let scope = this; scope; scope = scope.parent) {
        if (scope.names.has(name)) return true;
      }
      return false;
    }
  }
  function nearestFunctionScope(scope) {
    let current = scope;
    while (current && !current.isFunction) current = current.parent;
    return current;
  }
  function isFunctionNode(node) {
    return node && (node.type === "FunctionDeclaration" || node.type === "FunctionExpression");
  }
  function declareLexical(scope, name, owner, loc) {
    const existing = scope.lexicalOwners.get(name);
    if (existing) {
      if (existing.owner === owner) return;
      throw new SubsetError("syntax-error", `Identifier "${name}" has already been declared in this scope.`, loc?.line ?? 1, loc?.column ?? 1);
    }
    if (scope.varNames.has(name) || scope.functionVarNames.has(name)) {
      throw new SubsetError("syntax-error", `Identifier "${name}" conflicts with a var/function declaration in the same scope.`, loc?.line ?? 1, loc?.column ?? 1);
    }
    if (scope.paramNames.has(name)) {
      throw new SubsetError("syntax-error", `Identifier "${name}" conflicts with a parameter in the same scope.`, loc?.line ?? 1, loc?.column ?? 1);
    }
    scope.lexicalOwners.set(name, { owner, line: loc?.line ?? 1, column: loc?.column ?? 1 });
    scope.names.add(name);
  }
  function declareVarLikeFunction(scope, name, loc) {
    if (scope.lexicalOwners.has(name)) {
      throw new SubsetError("syntax-error", `Identifier "${name}" conflicts with a lexical declaration in the same scope.`, loc?.line ?? 1, loc?.column ?? 1);
    }
    scope.names.add(name);
    scope.functionVarNames.add(name);
  }
  function collectVarsAndFunctions(node, fnScope) {
    if (!node) return;
    if (isFunctionNode(node)) {
      // Do not descend into nested function bodies for var hoisting; function
      // declaration bindings are handled by collectDirectLexical with strict
      // block-scoping rules (block functions are lexical in blocks).
      return;
    }
    if (node.type === "VariableDeclaration") {
      if (node.kind === "var") {
        for (const decl of node.declarations) fnScope.declareVarName(decl.id.name);
      }
      for (const decl of node.declarations) if (decl.init) collectVarsAndFunctions(decl.init, fnScope);
      return;
    }
    if (node.type === "Program" || node.type === "BlockStatement") {
      for (const stmt of node.body) collectVarsAndFunctions(stmt, fnScope);
      return;
    }
    switch (node.type) {
      case "ExpressionStatement": collectVarsAndFunctions(node.expression, fnScope); break;
      case "IfStatement": collectVarsAndFunctions(node.test, fnScope); collectVarsAndFunctions(node.consequent, fnScope); collectVarsAndFunctions(node.alternate, fnScope); break;
      case "WhileStatement": collectVarsAndFunctions(node.test, fnScope); collectVarsAndFunctions(node.body, fnScope); break;
      case "DoWhileStatement": collectVarsAndFunctions(node.body, fnScope); collectVarsAndFunctions(node.test, fnScope); break;
      case "ForStatement": collectVarsAndFunctions(node.init, fnScope); collectVarsAndFunctions(node.test, fnScope); collectVarsAndFunctions(node.update, fnScope); collectVarsAndFunctions(node.body, fnScope); break;
      case "ForOfStatement": collectVarsAndFunctions(node.left, fnScope); collectVarsAndFunctions(node.iterable, fnScope); collectVarsAndFunctions(node.body, fnScope); break;
      case "TryStatement":
        collectVarsAndFunctions(node.block, fnScope);
        if (node.handler) collectVarsAndFunctions(node.handler.body, fnScope);
        collectVarsAndFunctions(node.finalizer, fnScope);
        break;
      case "BlockStatement": for (const stmt of node.body) collectVarsAndFunctions(stmt, fnScope); break;
      case "ReturnStatement": collectVarsAndFunctions(node.argument, fnScope); break;
      case "ThrowStatement": collectVarsAndFunctions(node.argument, fnScope); break;
      case "FunctionDeclaration": break;
      default: break;
    }
  }
  function collectDirectLexical(block, scope) {
    for (const stmt of block.body) {
      if (stmt.type === "VariableDeclaration" && stmt.kind !== "var") {
        for (const decl of stmt.declarations) {
          declareLexical(scope, decl.id.name, decl, decl.id);
        }
      }
      if (stmt.type === "FunctionDeclaration" && stmt.id) {
        // Strict-mode semantics of the trusted wrapper: a function declared
        // directly in a program/function body is var-like (duplicates allowed,
        // conflicts with lexical names in that scope); a function declared in a
        // nested block is block-scoped lexical and never leaks outside it.
        if (scope.isFunction) declareVarLikeFunction(scope, stmt.id.name, stmt.id);
        else declareLexical(scope, stmt.id.name, stmt, stmt.id);
      }
    }
  }
  function checkVarLexicalConflicts(scope, name, loc) {
    let current = scope;
    while (current) {
      if (current.lexicalOwners.has(name)) {
        throw new SubsetError("syntax-error", `Identifier "${name}" conflicts with a lexical declaration in an enclosing scope.`, loc?.line ?? 1, loc?.column ?? 1);
      }
      if (current.isFunction) break;
      current = current.parent;
    }
  }
  function declareVariableDeclaration(node, scope) {
    if (node.kind === "var") {
      if (nearestFunctionScope(scope) === null) {
        throw new SubsetError("syntax-error", "var declaration outside a function/program scope.", 1, 1);
      }
      for (const decl of node.declarations) {
        checkVarLexicalConflicts(scope, decl.id.name, decl.id);
        const fnScope = nearestFunctionScope(scope);
        fnScope.declareVarName(decl.id.name);
      }
    } else {
      for (const decl of node.declarations) declareLexical(scope, decl.id.name, decl, decl.id);
    }
  }
  function visitExpression(node, scope) {
    if (!node) return;
    switch (node.type) {
      case "Identifier": {
        if (node.name.startsWith("__atlas")) throw new SubsetError("out-of-scope", "Identifiers starting with \"__atlas\" are reserved for the trusted evaluator.", node.line ?? 1, node.column ?? 1);
        if (FORBIDDEN_NAMES.has(node.name)) throw new SubsetError("out-of-scope", `Identifier "${node.name}" is outside the supported synchronous subset.`, node.line ?? 1, node.column ?? 1);
        if (scope.has(node.name)) return;
        if (!ALLOWED_GLOBALS.has(node.name)) {
          throw new SubsetError("out-of-scope", `Global identifier "${node.name}" is outside the allowed synchronous subset globals.`, node.line ?? 1, node.column ?? 1);
        }
        return;
      }
      case "Literal": return;
      case "SpreadElement": visitExpression(node.argument, scope); return;
      case "TemplateLiteral":
        for (const expression of node.expressions) visitExpression(expression, scope);
        return;
      case "ArrayExpression":
        for (const el of node.elements) visitExpression(el, scope);
        return;
      case "ObjectExpression":
        for (const prop of node.properties) visitExpression(prop.value, scope);
        return;
      case "FunctionExpression":
        visitFunction(node, scope);
        return;
      case "UnaryExpression": visitExpression(node.argument, scope); return;
      case "UpdateExpression": visitExpression(node.argument, scope); return;
      case "BinaryExpression": visitExpression(node.left, scope); visitExpression(node.right, scope); return;
      case "ConditionalExpression": visitExpression(node.test, scope); visitExpression(node.consequent, scope); visitExpression(node.alternate, scope); return;
      case "AssignmentExpression": visitExpression(node.left, scope); visitExpression(node.right, scope); return;
      case "MemberExpression":
        visitExpression(node.object, scope);
        if (node.computed) visitExpression(node.property, scope);
        return;
      case "CallExpression":
        visitExpression(node.callee, scope);
        for (const arg of node.arguments) visitExpression(arg, scope);
        return;
      default:
        throw new SubsetError("out-of-scope", `Expression type ${String(node.type).slice(0, 30)} is outside the supported synchronous subset.`, 1, 1);
    }
  }
  function visitFunction(node, outerScope) {
    const fnScope = new Scope(outerScope, true);
    if (node.type === "FunctionExpression" && node.id) fnScope.declarePlain(node.id.name);
    for (const param of node.params) fnScope.declareParam(param.name);
    collectVarsAndFunctions(node.body, fnScope);
    // The function body shares the function scope: direct lexical declarations
    // conflict with parameters/vars/functions, while nested blocks shadow.
    collectDirectLexical(node.body, fnScope);
    for (const stmt of node.body.body) visitStatement(stmt, fnScope);
  }
  function visitBlock(node, outerScope, options = {}) {
    const blockScope = new Scope(outerScope, false);
    collectDirectLexical(node, blockScope);
    if (options.conflictNames) {
      for (const [name, info] of blockScope.lexicalOwners) {
        if (options.conflictNames.has(name)) {
          throw new SubsetError("syntax-error", `Identifier "${name}" conflicts with the catch parameter of the enclosing catch clause.`, info.line, info.column);
        }
      }
    }
    for (const stmt of node.body) visitStatement(stmt, blockScope);
  }
  function visitStatement(node, scope) {
    if (!node) return;
    switch (node.type) {
      case "EmptyStatement": return;
      case "ExpressionStatement": visitExpression(node.expression, scope); return;
      case "VariableDeclaration": {
        declareVariableDeclaration(node, scope);
        for (const decl of node.declarations) {
          if (decl.init) visitExpression(decl.init, scope);
        }
        return;
      }
      case "FunctionDeclaration": {
        visitFunction(node, scope);
        return;
      }
      case "BlockStatement":
        visitBlock(node, scope);
        return;
      case "IfStatement":
        visitExpression(node.test, scope);
        visitStatement(node.consequent, scope);
        visitStatement(node.alternate, scope);
        return;
      case "WhileStatement":
        visitExpression(node.test, scope);
        visitStatement(node.body, scope);
        return;
      case "DoWhileStatement":
        visitStatement(node.body, scope);
        visitExpression(node.test, scope);
        return;
      case "ForStatement": {
        const loopScope = new Scope(scope, false);
        if (node.init) {
          if (node.init.type === "VariableDeclaration") visitStatement(node.init, loopScope);
          else visitExpression(node.init, loopScope);
        }
        if (node.test) visitExpression(node.test, loopScope);
        if (node.update) visitExpression(node.update, loopScope);
        visitStatement(node.body, loopScope);
        return;
      }
      case "ForOfStatement": {
        const loopScope = new Scope(scope, false);
        if (node.left.type === "VariableDeclaration") visitStatement(node.left, loopScope);
        visitExpression(node.iterable, loopScope);
        visitStatement(node.body, loopScope);
        return;
      }
      case "ReturnStatement": if (node.argument) visitExpression(node.argument, scope); return;
      case "ThrowStatement": visitExpression(node.argument, scope); return;
      case "BreakStatement":
      case "ContinueStatement": return;
      case "TryStatement": {
        visitBlock(node.block, scope);
        if (node.handler) {
          const catchScope = new Scope(scope, false);
          const conflictNames = new Set();
          if (node.handler.param) {
            catchScope.declarePlain(node.handler.param.name);
            conflictNames.add(node.handler.param.name);
          }
          visitBlock(node.handler.body, catchScope, { conflictNames });
        }
        if (node.finalizer) visitBlock(node.finalizer, scope);
        return;
      }
      default:
        throw new SubsetError("out-of-scope", `Statement type ${String(node.type).slice(0, 30)} is outside the supported synchronous subset.`, 1, 1);
    }
  }
  const programScope = new Scope(null, true);
  collectVarsAndFunctions(program, programScope);
  collectDirectLexical(program, programScope);
  for (const stmt of program.body) visitStatement(stmt, programScope);
}

export function validateSynchronousSource(source, options = {}) {
  const maxChars = Number.isInteger(options.maxCodeChars) && options.maxCodeChars > 0 ? options.maxCodeChars : 12000;
  if (typeof source !== "string") {
    return { ok: false, ...makeError("syntax-error", "JavaScript source must be a string.") };
  }
  if (source.length > maxChars) {
    return { ok: false, ...makeError("code-too-large", `JavaScript source exceeds the ${maxChars}-character evaluation limit.`) };
  }
  const modern = options.syntax === 2;
  try {
    const tokens = tokenize(source, modern);
    const parser = new Parser(tokens, modern);
    const program = parser.parseProgram();
    validateAst(program);
    return {
      ok: true,
      code: "in-scope",
      message: `Source accepted by the synchronous subset validator (${modern ? JS_SYNC_SUBSET_V2_CONTRACT : JS_SYNC_SUBSET_CONTRACT}).`,
      line: null,
      column: null,
      stats: { tokens: tokens.length, nodes: parser.nodes },
    };
  } catch (error) {
    if (error instanceof SubsetError) {
      return { ok: false, code: error.code, message: error.message, line: error.line, column: error.column };
    }
    return { ok: false, ...makeError("syntax-error", "The source could not be validated.") };
  }
}
