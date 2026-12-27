// JavaScript that runs and gives a wrong result says nothing about the cause:
// “items.lenght” is only undefined. A few slips can be read in the shape of the
// code. This looks for them, and only after a check has failed. It proposes, it
// does not grade, and it never looks at the solution.
//
// A doubt means silence: no solution of the course may be suspected
// (js-logic-slips.test.mjs).
import { closest } from "./js-help.mjs";

// The same text with every string and comment hidden, position by position.
export function masked(code) {
  let out = "";
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (code.startsWith("//", i)) { while (i < code.length && code[i] !== "\n") { out += " "; i++; } if (i < code.length) out += "\n"; continue; }
    if (code.startsWith("/*", i)) { const end = code.indexOf("*/", i + 2), stop = end < 0 ? code.length : end + 2; out += code.slice(i, stop).replace(/[^\n]/g, " "); i = stop - 1; continue; }
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < code.length && code[j] !== c) j += code[j] === "\\" ? 2 : 1;
      out += '"' + code.slice(i + 1, Math.min(j, code.length)).replace(/[^\n]/g, "_") + (j < code.length ? '"' : "");
      i = j;
      continue;
    }
    out += c;
  }
  return out;
}

const OPEN = { "(": ")", "[": "]", "{": "}" };
function closing(text, at) {
  let depth = 0;
  for (let i = at; i < text.length; i++) {
    if (OPEN[text[i]]) depth++;
    else if (")]}".includes(text[i]) && --depth === 0) return i;
  }
  return -1;
}
// The text of a block with everything nested in it hidden.
function surface(text) {
  let depth = 0, out = "";
  for (const c of text) {
    if (")]}".includes(c)) depth--;
    out += depth > 0 && c !== "\n" ? " " : c;
    if (OPEN[c]) depth++;
  }
  return out;
}
// for (…) { … }: where its parts are.
function loops(text) {
  return [...text.matchAll(/\bfor\s*\(/g)].flatMap((m) => {
    const from = m.index + m[0].length - 1, to = closing(text, from);
    const open = to < 0 ? -1 : to + 1 + (/^\s*/.exec(text.slice(to + 1))[0].length);
    const end = text[open] === "{" ? closing(text, open) : -1;
    return end < 0 ? [] : [{ at: m.index, head: text.slice(from + 1, to), start: open + 1, end, body: text.slice(open + 1, end) }];
  });
}
// function (…) { … } or (…) => { … } given to a method: [method, position, body, position of the body].
function callbacks(text) {
  return [...text.matchAll(/\.(map|filter|find|some|every|reduce|forEach|sort)\s*\(\s*(?:function\b[^({]*\([^()]*\)|(?:\([^()]*\)|[\w$]+)\s*=>)\s*\{/g)].flatMap((m) => {
    const open = m.index + m[0].length - 1, end = closing(text, open);
    return end < 0 ? [] : [{ method: m[1], at: m.index + 1, body: text.slice(open + 1, end), start: open + 1 }];
  });
}
// The own instructions of a function, without those of the functions inside it.
const withoutFunctions = (body) => {
  let out = body;
  for (let m; (m = /(?:\bfunction\b[^({]*\([^()]*\)|=>)\s*\{/.exec(out)); ) {
    const open = m.index + m[0].length - 1, end = closing(out, open);
    if (end < 0) break;
    out = out.slice(0, m.index) + out.slice(m.index, end + 1).replace(/[^\n]/g, " ") + out.slice(end + 1);
  }
  return out;
};
const NEW_TEXT = "trim|toLowerCase|toUpperCase|replace|slice|split|concat|join|toFixed|padStart|padEnd";
const SILENT = ["length", "textContent", "value", "checked", "disabled", "hidden", "className", "dataset", "target"];
const REAL = new Set([...SILENT, "values", "entries", "keys", "key", "type", "name", "id", "style", "label", "title", "tagName", "parentElement", "children", "innerText", "innerHTML"]);

// name of the slip -> (hidden text, code) => [position, advice] or null
const SLIPS = {
  "misspelled-value": (t, code) => {
    for (const m of t.matchAll(/\.\s*([A-Za-z_$][\w$]*)(?!\s*\(|[\w$])/g)) {
      const near = m[1].length < 5 || REAL.has(m[1]) ? null : closest(m[1], SILENT);
      if (near && !new RegExp(`(?:^|[^\\w$.])${m[1].replaceAll("$", "\\$")}\\b\\s*:|\\.${m[1].replaceAll("$", "\\$")}\\s*=[^=]|["']${m[1].replaceAll("$", "\\$")}["']`).test(code)) return [m.index, `Did you mean .${near}? JavaScript gives undefined for a name it does not know, without an error.`];
    }
    return null;
  },
  "return-in-loop": (t) => {
    for (const { body, start } of loops(t)) {
      const top = surface(body), m = /(^|[;}])(\s*)return\b/.exec(top);
      if (m && !/\b(?:continue|try)\b/.test(body.slice(0, m.index))) return [start + m.index + m[1].length + m[2].length, "This return is inside the loop, so the function stops at the first item. If the loop must read everything, move it after the } of the loop."];
    }
    return null;
  },
  "both-return": (t) => {
    for (const { body, start } of loops(t)) {
      const m = /\belse\s*\{/.exec(surface(body));
      const open = m ? m.index + m[0].length - 1 : -1, end = open < 0 ? -1 : closing(body, open);
      if (end < 0 || body.slice(end + 1).trim() || /\belse\s+if\b/.test(body)) continue;
      const first = body.slice(0, m.index).trimEnd();
      const from = first.lastIndexOf("{");
      if (/^\s*return\b/.test(body.slice(open + 1, end)) && first.endsWith("}") && /^\s*return\b/.test(first.slice(from + 1)) && !/\bcontinue\b/.test(body)) return [start + open + 1 + /^\s*/.exec(body.slice(open + 1))[0].length, "Both sides of this if return, so the function always stops at the first item. Keep in the loop only the return that can decide early. Put the other one after the loop."];
    }
    return null;
  },
  "replaced-not-added": (t) => {
    for (const { at, body, start, end } of loops(t)) {
      const made = [...t.slice(0, at).matchAll(/\blet\s+([\w$]+)\s*=\s*0\s*;/g)].at(-1)?.[1];
      if (!made) continue;
      const uses = [...body.matchAll(new RegExp(`${made.replaceAll("$", "\\$")}(?![\\w$])\\s*(=(?![=>]))?`, "g"))].filter((u) => !/[\w$.]/.test(body[u.index - 1] ?? ""));
      if (uses.length === 1 && uses[0][1] && new RegExp(`(?:^|[^\\w$.])${made.replaceAll("$", "\\$")}(?![\\w$])`).test(t.slice(end))) return [start + uses[0].index, `${made} takes a new value at each turn, so only the last one is left. To add them up, write ${made} += …`];
    }
    return null;
  },
  "missing-last": (t) => {
    for (const { at, head, body } of loops(t)) {
      const m = /([\w$]+)\s*(<=?)\s*([\w$.]+)\.length\s*(-\s*1)?\s*;/.exec(head.replace(/\s+/g, " "));
      if (!m) continue;
      if (m[2] === "<" && m[4] && !new RegExp(`\\b${m[1]}\\s*\\+`).test(body)) return [at, `The loop stops too early: the last item of ${m[3]} is never read. Write ${m[1]} < ${m[3]}.length.`];
      if (m[2] === "<=" && !m[4] && /=\s*0\s*;/.test(head)) return [at, `The loop goes one step too far, where ${m[3]} has nothing. The first position is 0, so write ${m[1]} < ${m[3]}.length.`];
    }
    return null;
  },
  "gives-nothing": (t) => {
    for (const { method, at, body } of callbacks(t)) if (method !== "forEach" && body.trim() && !/\breturn\b/.test(withoutFunctions(body))) return [at, `The function given to .${method}() has no return, so it gives undefined each time. Write return before the value.`];
    return null;
  },
  "return-in-foreach": (t) => {
    for (const { method, body, start } of callbacks(t)) {
      const m = method === "forEach" && /\breturn\s+[^;\s]/.exec(withoutFunctions(body));
      if (m) return [start + m.index, "This return only ends the small function of forEach, for one item. To give a value back, use for (const item of items) { … }, or keep the value in a let."];
    }
    const m = /(?:=|\breturn)\s*[\w$.]+\.forEach\s*\(/.exec(t);
    return m ? [m.index, "forEach gives nothing back. Use .map() to make a new array, or .filter() to keep some items."] : null;
  },
  "one-equals": (t) => {
    const m = /\b(?:if|while)\s*\(\s*[\w$.]+\s*=(?![=>])/.exec(t);
    return m ? [m.index, "One = gives a new value, and does not compare. Write === (three signs)."] : null;
  },
  "compare-alone": (t) => {
    const m = /(?:^|[;{}])\s*([A-Za-z_$][\w$.]*)\s*={2,3}[^=;]+;/.exec(t);
    return m ? [m.index + m[0].indexOf(m[1]), `This compares ${m[1]} and forgets the answer. To give it a value, write one = sign.`] : null;
  },
  "equals-plus": (t) => {
    const m = /(^|[^=!<>+*/%-])=\+(?!\+)/.exec(t);
    return m ? [m.index + m[1].length, "=+ replaces the old value. To add, write +=."] : null;
  },
  "always-true": (t) => {
    const m = /[!=]==?\s*(?:"_*"|[\w$.]+)\s*\|\|\s*("_*"|\d+)\s*(?:\|\||\))/.exec(t);
    return m ? [m.index, `Each side of || is a full question, and ${m[1][0] === '"' ? "a text" : "a number"} alone counts as true. Repeat the comparison: x === a || x === b.`] : null;
  },
  "result-lost": (t) => {
    const m = new RegExp(`(?:^|[;{}])\\s*([A-Za-z_$][\\w$.]*)\\.(${NEW_TEXT})\\([^()]*\\)\\s*;`).exec(t);
    return m ? [m.index + m[0].indexOf(m[1]), `.${m[2]}() gives a new value and leaves ${m[1]} as it was. Keep the result: give it a name, or put it back in a let.`] : null;
  },
  "push-result": (t) => {
    const m = /(?:[\w$]\s*=|\breturn)\s*([\w$.]+)\.(push|unshift)\s*\(/.exec(t);
    return m ? [m.index, `.${m[2]}() changes ${m[1]} and gives back its new length, not the array. Write ${m[1]}.${m[2]}(…); alone, then use ${m[1]}.`] : null;
  },
  "not-called": (t) => {
    const m = new RegExp(`\\.(preventDefault|${NEW_TEXT}|focus|remove|sort)\\s*(?=[;,)+]|\\n|$)`).exec(t);
    return m ? [m.index, `Without ( ), .${m[1]} is only named, it does not run. Write .${m[1]}().`] : null;
  },
  "called-at-once": (t) => {
    const m = /\.addEventListener\s*\(\s*"_*"\s*,\s*(?!function\b)([A-Za-z_$][\w$]*)\s*\(\s*\)\s*\)/.exec(t);
    return m && !new RegExp(`function\\s+${m[1]}\\b[^{]*\\{[^}]*\\breturn\\s+function`).test(t) ? [m.index, `${m[1]}() runs now, and not when the event arrives. Give the function itself, without ( ): ${m[1]}.`] : null;
  },
  "text-plus-number": (t) => {
    const m = /\.value\s*\+\s*(?:\d|[\w$.]+\.value\b)/.exec(t);
    return m && !/\bNumber\s*\(\s*[\w$.]*$/.test(t.slice(0, m.index)) ? [m.index, "The value of a field is a text: “2” + 3 gives “23”. Write Number(….value) before you add."] : null;
  },
  "empty-block": (t) => {
    const m = /\b(if|for|while)\s*\(/g;
    for (let f; (f = m.exec(t)); ) {
      const end = closing(t, f.index + f[0].length - 1);
      if (end > 0 && /^\s*;\s*\{/.test(t.slice(end + 1))) return [end, `The ; ends this ${f[1]} at once, so the { … } below always runs, once. Remove the ;`.replace(/;$/, "; sign.")];
    }
    return null;
  },
  "return-then-line": (t) => {
    const m = /\breturn[ \t]*\n\s*[^\s}]/.exec(t);
    return m ? [m.index, "JavaScript stops at the end of this line, so return gives undefined. Write the value on the same line as return."] : null;
  },
  "never-runs": (t) => {
    const m = /(?:^|[;{}])\s*(return\b[^;{}\n]*;)\s*(?!function\b|case\b|default\b)([^\s}])/.exec(t);
    return m ? [m.index + m[0].length - 1, "This line never runs: the return just above ends the function."] : null;
  },
  "name-in-quotes": (t, code) => {
    for (const m of code.matchAll(/\breturn\s+(["'])([A-Za-z_$][\w$]*)\1\s*;/g)) {
      if (t.startsWith("return", m.index) && new RegExp(`\\b(?:let|const)\\s+${m[2].replaceAll("$", "\\$")}\\s*=`).test(t.slice(Math.max(0, t.lastIndexOf("function", m.index)), m.index))) return [m.index, `Between quotes, "${m[2]}" is the word itself. To return the value of ${m[2]}, remove the quotes.`];
    }
    return null;
  },
  // Habits of Python, of SQL or of arithmetic: they run, and mean something else.
  "other-length": (t, code) => {
    for (const m of t.matchAll(/([A-Za-z_$][\w$]*)\.(len|size|count)\b(?!\s*[(=:])/g)) {
      const made = new RegExp(`\\b(?:const|let)\\s+${m[1].replaceAll("$", "\\$")}\\s*=\\s*(?:\\[|[\\w$.]+\\.(?:filter|map|slice|split|concat)\\s*\\()`);
      if (made.test(t) && !new RegExp(`["']?\\b${m[2]}["']?\\s*:`).test(code)) return [m.index, `The number of items is ${m[1]}.length. JavaScript gives undefined for .${m[2]}, without an error.`];
    }
    return null;
  },
  "negative-position": (t) => {
    const m = /([\w$)\]])\s*\[\s*-\s*(\d+)\s*\]/.exec(t);
    return m ? [m.index, `JavaScript has no position -${m[2]}: it gives undefined. The last item is items[items.length - 1].`] : null;
  },
  "max-of-array": (t) => {
    for (const m of t.matchAll(/\bMath\.(max|min)\s*\(\s*([A-Za-z_$][\w$]*)\s*\)/g))
      if (new RegExp(`\\b(?:const|let)\\s+${m[2].replaceAll("$", "\\$")}\\s*=\\s*(?:\\[|[\\w$.]+\\.(?:filter|map|slice|split|concat)\\s*\\()|\\bof\\s+${m[2].replaceAll("$", "\\$")}\\b|\\b${m[2].replaceAll("$", "\\$")}\\.(?:length|push|map|filter)\\b`).test(t)) return [m.index, `Math.${m[1]} takes numbers, not an array: with several items, it gives NaN. Write Math.${m[1]}(...${m[2]}), with three dots.`];
    return null;
  },
  "slash-comment": (t, code) => {
    const m = /[\w$)\]][ \t]*\/\/[ \t]*\d+[ \t]*\)*;?[ \t]*(?=\n|$)/.exec(code);
    // Hidden after the //, so it is a comment, and not a text such as "https://…".
    return m && /\/\//.test(m[0]) && /^[\w$)\]]\s*$/.test(t.slice(m.index, m.index + m[0].length)) ? [m.index, "In JavaScript, // starts a comment: nothing after it is read. For a whole number, write Math.floor(a / b)."] : null;
  },
  "double-comparison": (t) => {
    const m = /(?:^|[^\w$.])(?:\d+(?:\.\d+)?|[A-Za-z_$][\w$.]*)\s*<=?\s*([A-Za-z_$][\w$.]*)\s*<=?\s*(?:\d|[A-Za-z_$])/.exec(t);
    return m ? [m.index, `JavaScript compares two values at a time: the first answer, true or false, is then compared with the last number. Write two questions: 10 < ${m[1]} && ${m[1]} < 30.`] : null;
  },
  "equals-empty-array": (t) => {
    const m = /[!=]==?\s*\[\s*\]/.exec(t);
    return m ? [m.index, "Two arrays are never equal, even two empty ones. To know if there is nothing inside, write items.length === 0."] : null;
  },
  "equals-nan": (t) => {
    const m = /[!=]==?\s*NaN\b/.exec(t);
    return m ? [m.index, "Nothing is equal to NaN, not even NaN. Write isNaN(value)."] : null;
  },
};
export const JS_LOGIC_SLIPS = Object.keys(SLIPS);

const lineAt = (code, at) => code.slice(0, at).split("\n").length;
function findAll(code) {
  const text = masked(code);
  return Object.entries(SLIPS).flatMap(([kind, look]) => {
    const found = look(text, code);
    return found ? [{ kind, line: lineAt(code, found[0] + /^[;{}\s]*/.exec(text.slice(found[0]))[0].length), text: found[1] }] : [];
  });
}

// The first slip in the code, or null. A slip that the start code already has is
// not told: finding it may be the exercise.
export function jsLogicSlip(code, starter = "") {
  const given = new Set(starter ? findAll(starter).map((x) => x.kind) : []);
  return findAll(code).filter((x) => !given.has(x.kind)).sort((a, b) => a.line - b.line)[0] ?? null;
}
export function slipHtml(esc, code, starter, lineButton) {
  const slip = jsLogicSlip(code, starter);
  return slip ? `<p class="notice" id="logicSlip"><strong>Look at line ${slip.line}.</strong> ${esc(slip.text)}${lineButton(slip.line)}</p>` : "";
}
