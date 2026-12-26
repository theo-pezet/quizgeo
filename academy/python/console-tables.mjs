// A printed table (DataFrame, describe(), info(), array of arrays) is only
// readable when its columns stay aligned. Folded on a narrow screen, it is not.
// These lines are kept whole and slide sideways; other text folds as before.
const GAP = /\S {2,}\S/; // two columns
const PART = /^ {2,}\S+ *$|\S {2,}$/; // the name of the index, or one column title
const ARRAY = /^ *\[+[^\]]*\]*,?$/;

// The text cut in pieces: { text, table }. Joined again, the pieces are the text.
export function tablePieces(text) {
  const lines = text.split("\n"), pieces = [];
  const add = (from, to, table) => {
    // The line end after a table belongs to the text that follows it.
    if (from < to) pieces.push({ table, text: lines.slice(from, to).join("\n") });
  };
  let start = 0;
  for (let i = 0; i < lines.length; ) {
    const array = /^ *\[\[/.test(lines[i]);
    const row = (line) => (array ? ARRAY.test(line) : GAP.test(line));
    let end = i, gaps = 0;
    for (; end < lines.length && (row(lines[end]) || (!array && PART.test(lines[end]))); end++) if (row(lines[end])) gaps++;
    if (gaps < 2) { i = Math.max(i + 1, end); continue; }
    add(start, i, false);
    add(i, end, true);
    start = i = end;
  }
  add(start, lines.length, false);
  return pieces.map((p, i) => ({ ...p, text: p.text + (i < pieces.length - 1 ? "\n" : "") }));
}

// Once the program has ended: the parts of the console that are tables.
export function layOutTables(box) {
  if (!box) return;
  for (const span of [...box.children]) {
    const before = span.previousElementSibling;
    if (before?.dataset.kind === "stdout" && span.dataset.kind === "stdout" && !before.querySelector("span")) { before.textContent += span.textContent; span.remove(); }
  }
  for (const span of box.querySelectorAll(':scope > [data-kind="stdout"]')) {
    const text = span.textContent;
    if (text.length > 200_000 || span.querySelector("span")) continue;
    const pieces = tablePieces(text);
    if (!pieces.some((p) => p.table)) continue;
    span.replaceChildren(...pieces.flatMap((p) => {
      if (!p.table) return [document.createTextNode(p.text)];
      const table = document.createElement("span"), end = p.text.endsWith("\n");
      table.className = "outtable";
      table.textContent = end ? p.text.slice(0, -1) : p.text;
      // Wider than a phone: reachable with the keyboard, to slide it.
      if (Math.max(...table.textContent.split("\n").map((l) => l.length)) > 38) {
        table.tabIndex = 0;
        table.setAttribute("role", "group");
        table.setAttribute("aria-label", "Printed table");
      }
      return end ? [table, document.createTextNode("\n")] : [table];
    }));
  }
}
