// Long lab pages: move to a module's heading, for the eye and for a screen reader.
export function focusModule(number) {
  const heading = [...document.querySelectorAll("#main h2")].find((h) => new RegExp(`^Module ${number}\\b`).test(h.textContent));
  return focusHeading(heading);
}
export function focusHeading(heading) {
  heading?.setAttribute("tabindex", "-1");
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
  return Boolean(heading);
}
