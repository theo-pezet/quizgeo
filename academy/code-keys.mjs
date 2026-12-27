// Writing code on a phone: a row of the signs that phone keyboards hide, shown
// while a code editor or a spreadsheet cell is in use on a touch screen. The ATLAS editors also keep
// the indentation on a new line, on every device (Python already does it).
const EDITORS = "#pyCode, .atlas-code, .sheetcell";
const NAMES = {
  "{": "Open brace", "}": "Close brace", "(": "Open parenthesis", ")": "Close parenthesis", "[": "Open bracket", "]": "Close bracket",
  "<": "Less than", ">": "Greater than", "/": "Slash", "=": "Equals", '"': "Double quote", "'": "Single quote", ";": "Semicolon", ":": "Colon",
  ".": "Dot", ",": "Comma", "#": "Hash", "_": "Underscore", "+": "Plus", "-": "Minus", "*": "Star", "%": "Percent", "!": "Exclamation mark", "&": "Ampersand", "|": "Vertical bar", "~": "Tilde", "@": "At sign", "$": "Dollar",
};
const SIGNS = {
  python: `():"'=[]_{},.#+-*/%<>!`,
  js: `(){};"=.[],+-*/<>!&|#:%`,
  html: `<>/="!-&#;`,
  css: `{}:;.#-(),%`,
  page: `<>/="{}:;-.#!@()%&`,
  sheet: `=()$:,"+-*/<>&%.`, // a formula starts with =, far away on a phone
  git: `"->.~/_*'#`,
};
export const languageOf = (id) => ({ pyCode: "python", atlasHtml: "html", atlasCss: "css" })[id] ?? "js";
export const signsFor = (language) => [...SIGNS[language]].map((sign) => ({ sign, name: NAMES[sign] }));
export const indentOf = (language) => (language === "python" ? "    " : "  ");
// What a new line starts with: the same spaces, one step more after "{".
export function newLineAt(value, at) {
  const line = value.slice(value.lastIndexOf("\n", at - 1) + 1, at);
  return "\n" + line.match(/^[ \t]*/)[0] + (/\{\s*$/.test(line) ? "  " : "");
}

const isEditor = (el) => Boolean(el?.matches?.(EDITORS)) && !el.readOnly && !el.disabled && !el.hidden;

// execCommand keeps the browser's undo. Where it is refused, the text is
// inserted directly and the page is told, as if it had been typed.
function insert(editor, text) {
  if (document.execCommand?.("insertText", false, text)) return;
  const { selectionStart: from, selectionEnd: to, value, maxLength } = editor;
  if (maxLength >= 0 && value.length - (to - from) + text.length > maxLength) return;
  editor.setRangeText(text, from, to, "end");
  editor.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
}

export function installCodeKeys(esc) {
  document.addEventListener("beforeinput", (e) => {
    if (e.inputType !== "insertLineBreak" || !e.cancelable || !e.target.matches?.(".atlas-code") || !isEditor(e.target)) return;
    const text = newLineAt(e.target.value, e.target.selectionStart);
    if (text === "\n") return;
    e.preventDefault();
    insert(e.target, text);
  });

  const touch = matchMedia("(hover: none) and (pointer: coarse)");
  const bar = document.createElement("div");
  bar.id = "codeKeys";
  bar.hidden = true;
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Code keys");
  document.body.append(bar);
  let editor = null;

  function place() {
    if (bar.hidden) return;
    const view = window.visualViewport;
    const keyboard = view && window.innerHeight - view.height * view.scale > 120;
    bar.style.top = keyboard ? `${view.offsetTop + view.height - bar.offsetHeight}px` : "auto";
    bar.style.bottom = keyboard ? "auto" : `${document.querySelector(".tabbar")?.offsetHeight ?? 0}px`;
  }
  function sync() {
    const active = document.activeElement;
    if (bar.contains(active) && editor?.isConnected) return;
    const next = touch.matches && isEditor(active) ? active : null;
    if (next && next !== editor) {
      const language = next.dataset.keys ?? languageOf(next.id);
      const key = (value, name, text) => `<button type="button" data-key="${esc(value)}" aria-label="${name}">${esc(text)}</button>`;
      bar.innerHTML = (language === "sheet" ? "" : key("indent", "Indent", "⇥")) + key("left", "Move left", "←") + key("right", "Move right", "→") + signsFor(language).map((s) => key(s.sign, s.name, s.sign)).join("");
      bar.scrollLeft = 0;
    }
    editor = next;
    bar.hidden = !next;
    place();
  }
  const later = () => setTimeout(sync, 0);
  for (const type of ["focusin", "focusout", "click"]) document.addEventListener(type, later);
  for (const type of ["resize", "scroll"]) window.visualViewport?.addEventListener(type, place);
  window.addEventListener("resize", place);
  // Keeps the cursor in the editor, so the phone's keyboard stays open.
  bar.addEventListener("mousedown", (e) => e.preventDefault());
  bar.addEventListener("click", (e) => {
    const key = e.target.closest("[data-key]")?.dataset.key;
    if (!key || !editor?.isConnected) return;
    if (document.activeElement !== editor) editor.focus({ preventScroll: true });
    if (key === "left" || key === "right") {
      const { selectionStart: from, selectionEnd: to, value } = editor;
      const at = from !== to ? (key === "left" ? from : to) : Math.min(value.length, Math.max(0, from + (key === "left" ? -1 : 1)));
      editor.setSelectionRange(at, at);
    } else insert(editor, key === "indent" ? indentOf(languageOf(editor.id)) : key);
  });
}
