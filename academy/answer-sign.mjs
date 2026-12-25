// Negative answers. The page writes −€120, and the number pad of a phone may
// have no minus key: both ways of giving a loss must work.
const SIGN = /^([+\-−–])\s*/;

// { sign: "", "+" or "-", rest } for "-120", "−€120", "– 5 %".
export function splitSign(text) {
  const found = SIGN.exec(text);
  return found ? { sign: found[1] === "+" ? "+" : "-", rest: text.slice(found[0].length) } : { sign: "", rest: text };
}

// What the ± key does to the text already typed.
export function toggleSign(text) {
  const { sign, rest } = splitSign(text.trim());
  return sign === "-" ? rest : "-" + rest;
}

// The same key on every number field, whatever the answer: it gives no clue.
export const signKey = (esc, name, label) =>
  `<button type="button" class="signkey" data-sign="${esc(name)}" aria-label="Change the sign of ${esc(label)}">±</button>`;

export function installSignKeys() {
  document.addEventListener("click", (e) => {
    const key = e.target.closest?.("[data-sign]");
    const input = key?.closest("form")?.elements[key.dataset.sign];
    if (!input) return;
    input.value = toggleSign(input.value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
    input.setSelectionRange?.(input.value.length, input.value.length);
  });
}
