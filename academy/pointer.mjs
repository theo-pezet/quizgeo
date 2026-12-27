// A list drawn again between the press and the click loses the click: the
// button under the finger is no longer the one that was pressed. A refresh that
// comes from a save waits here until the finger is up and the click has arrived.
let held = false, timer = 0;
const waiting = new Map();
const flush = () => {
  timer = 0;
  if (held) return;
  const all = [...waiting.values()];
  waiting.clear();
  for (const fn of all) fn();
};
const release = () => {
  held = false;
  // A phone sends the click a moment after the finger is up.
  if (!timer) timer = setTimeout(flush, 60);
};
if (typeof document !== "undefined") {
  document.addEventListener("pointerdown", () => { held = true; }, true);
  for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, release, true);
  // The finger can leave the page without telling it.
  globalThis.addEventListener?.("blur", release);
}
// key: a later refresh of the same list replaces the one that waits.
export function whenReleased(key, fn) {
  if (held || timer) waiting.set(key, fn);
  else fn();
}
