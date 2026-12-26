// The sheet formulas inside a sentence, shown as formulas: “In F2, write
// =SUM(B2:B5).” Several formulas given in a row take one line each.
const escapeHtml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const RANGE = /^(?:\$?[A-Z]{1,2}\$?\d+:\$?[A-Z]{1,2}\$?\d+|\$[A-Z]{1,2}\$?\d+|[A-Z]{1,2}\$\d+)(?![\w$])/;
const PIECE = /^(?:[<>]=?|<>|[-+*/^&=%]|\$?[A-Za-z]+\$?\d*(?:\.[A-Z]+)?|\$?\d+(?:\.\d+)?|:|"[^"\n]*")/;

function formulaEnd(text, from) {
  let i = from + 1;
  for (;;) {
    if (text[i] === "(") {
      let depth = 0, end = i;
      for (; end < text.length; end++) {
        if (text[end] === '"') {
          end = text.indexOf('"', end + 1);
          if (end < 0) return -1;
        } else if (text[end] === "(") depth++;
        else if (text[end] === ")" && !--depth) break;
      }
      if (end >= text.length) return -1;
      i = end + 1;
      continue;
    }
    const piece = PIECE.exec(text.slice(i));
    if (!piece) return i;
    i += piece[0].length;
  }
}

export function formulaParts(text) {
  const parts = [];
  let plain = 0;
  for (let i = 0; i < text.length; ) {
    if (/[\w$:.]/.test(text[i - 1] ?? " ")) { i++; continue; }
    let end = -1;
    if (text[i] === "=" && /[A-Z($]/.test(text[i + 1] ?? "")) end = formulaEnd(text, i);
    else end = i + (RANGE.exec(text.slice(i))?.[0].length ?? -1 - i);
    if (end <= i + 1) { i++; continue; }
    parts.push([false, text.slice(plain, i)], [true, text.slice(i, end)]);
    plain = i = end;
  }
  parts.push([false, text.slice(plain)]);
  return parts.filter(([, t]) => t);
}
// A line may end between a sign and “€”: “−” there and “€14” on the next line
// reads as a gain. The amount stays in one piece.
const signedAmounts = (html) => html.replace(/[−+±]€\d+(?:[.,]\d+)*[kM]?/g, '<span class="whole">$&</span>');
export const formulaText = (text) =>
  text.split(/ {3,}/).map((line) => formulaParts(line).map(([code, t]) => (code ? `<code>${escapeHtml(t)}</code>` : signedAmounts(escapeHtml(t)))).join("")).join("<br>");

// “Gross profit = net revenue − COGS = units × (price − unit cost)”: when there
// is no room, a line ends before an “=”. After “−”, a phone showed “COGS = units
// × (price − unit cost)” on its own line, which is false.
export const formulaLines = (text) =>
  text.split(/\s{3,}|\n/).map((line) => line.split(/ (?== )/).map((part, i) => (i ? `<span class="formula-part">${escapeHtml(part)}</span>` : escapeHtml(part))).join(" ")).join("<br>");
