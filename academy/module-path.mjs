// Long lab pages: move to a module's heading, for the eye and for a screen reader.
export function focusModule(number) {
  const heading = [...document.querySelectorAll("#main h2")].find((h) => new RegExp(`^Module ${number}\\b`).test(h.textContent));
  const rows = heading?.closest(".section")?.querySelector(".modulerows");
  if (rows) {
    rows.open = true;
    // The browser sends the toggle event one task later; remember the choice
    // now so a refresh before that task keeps the module open.
    if (rows.id) chosen.set(rows.id, true);
  }
  return focusHeading(heading);
}
export function focusHeading(heading) {
  heading?.setAttribute("tabindex", "-1");
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
  return Boolean(heading);
}

// On a phone, a module's exercises are folded: the whole list is more than
// twenty screens long. The module of the next step is open, and what the
// learner opened or closed stays so until the page is reloaded.
const chosen = new Map(); // details id -> open
if (typeof document !== "undefined")
  document.addEventListener("toggle", (e) => {
    if (e.target.classList?.contains("modulerows")) chosen.set(e.target.id, e.target.open);
  }, true); // toggle does not bubble
export function moduleRows(lab, number, count, rows, isNext) {
  if (typeof innerWidth !== "number" || innerWidth > 640) return `<div class="rows">${rows}</div>`;
  const id = `${lab}Rows${number}`;
  return `<details class="modulerows" id="${id}"${isNext || chosen.get(id) ? " open" : ""}><summary>${count} exercise${count === 1 ? "" : "s"}</summary><div class="rows">${rows}</div></details>`;
}
