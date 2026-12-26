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

export function codeParts(text) {
  const parts = [];
  let plain = 0;
  const name = /(?<![\p{L}\p{N}_/.:@’#-])(?:#[a-z][\w-]*|<\/?[a-z][^<>\n]*>|[A-Za-z_]\w*)/gu;
  for (let m; (m = name.exec(text)); ) {
    let end = name.lastIndex, isCode = /_|^[#<]|^(?!iPhone|iPad|eBay)[a-z]+[A-Z][a-z]/.test(m[0]);
    for (;;) {
      const next = /^\.[A-Za-z_]\w*/.exec(text.slice(end));
      if (next && /^[^.]*[_([]/.test(text.slice(end + 1, end + next[0].length + 1))) end += next[0].length;
      else if (next && (isCode || /^[a-z]\w+$/.test(m[0]) && /^\.[a-z]\w+$/.test(next[0]))) { end += next[0].length; isCode = true; }
      else if (next && isCode) end += next[0].length;
      else if ((text[end] === "(" && !/^\((s|es)\)/.test(text.slice(end))) || text[end] === "[") {
        const stop = closing(text, end);
        if (stop < 0) break;
        end = stop;
        isCode = true;
      } else if (next && /^(\.[A-Za-z_]\w*)+[([]/.test(text.slice(end))) end += next[0].length;
      else break;
    }
    if (!isCode || /^(@|-[a-z])/.test(text.slice(end))) continue; // not an e-mail address, nor half of a name-like-this
    parts.push([false, text.slice(plain, m.index)], [true, text.slice(m.index, end)]);
    plain = name.lastIndex = end;
  }
  parts.push([false, text.slice(plain)]);
  return parts.filter(([, t]) => t);
}
export const codeText = (text) => codeParts(text).map(([code, t]) => (code ? `<code>${escapeHtml(t)}</code>` : escapeHtml(t))).join("");
