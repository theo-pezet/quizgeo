// Text a learner wrote but did not save. It stays in this tab (sessionStorage),
// so a page the phone reloaded by itself can offer it again. It is never put
// back without a click and never counts as saved.
const KEY = "skilltrail.academy.finance.unsent.v1";
const LIMIT = 4000;

export function createUnsent(storage = () => globalThis.sessionStorage) {
  const read = () => {
    try {
      const saved = JSON.parse(storage().getItem(KEY) ?? "{}");
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
      return Object.fromEntries(Object.entries(saved).filter(([, text]) => typeof text === "string" && text.trim() && text.length <= LIMIT));
    } catch {
      return {};
    }
  };
  const before = new Map(Object.entries(read())); // found when the page opened
  const current = new Map(before);
  const write = () => {
    try {
      if (current.size) storage().setItem(KEY, JSON.stringify(Object.fromEntries(current)));
      else storage().removeItem(KEY);
    } catch {} // the text is still on screen
  };
  return {
    keep(id, text) {
      if (text.trim()) current.set(id, text.slice(0, LIMIT));
      else if (before.has(id)) current.set(id, before.get(id));
      else current.delete(id);
      write();
    },
    saved(id) {
      before.delete(id);
      current.delete(id);
      write();
    },
    // Text to offer: written before the reload, and not the saved one.
    offer: (id, savedText) => (before.has(id) && before.get(id) !== savedText ? before.get(id) : null),
    // What the field holds once the learner asks for it. Nothing typed since is lost.
    bringBack(id, typed) {
      const text = before.get(id);
      if (text === undefined) return null;
      const both = typed.trim() && typed !== text ? text + "\n\n" + typed : text;
      if (both.length > LIMIT) return null;
      before.delete(id);
      return both;
    },
  };
}
export const unsent = createUnsent();

// Answers typed in an exercise but not checked. They are put back by
// themselves: nothing saved competes with them. `of` is the open case; its
// answers never go to another one, which has other figures.
const ANSWERS_KEY = "skilltrail.academy.finance.answers.v1";
export function createAnswers(storage = () => globalThis.sessionStorage) {
  let kept = {};
  try {
    const saved = JSON.parse(storage().getItem(ANSWERS_KEY) ?? "{}");
    const text = (v) => v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every((x) => typeof x === "string");
    kept = Object.fromEntries(Object.entries(saved ?? {}).filter(([, a]) => typeof a?.of === "string" && text(a.values)));
  } catch {}
  const write = () => {
    try {
      if (Object.keys(kept).length) storage().setItem(ANSWERS_KEY, JSON.stringify(kept));
      else storage().removeItem(ANSWERS_KEY);
    } catch {} // the answers are still on screen
  };
  return {
    keep(slot, of, values) {
      kept[slot] = { of, values: { ...values } };
      write();
    },
    of: (slot, of) => (kept[slot]?.of === of ? { ...kept[slot].values } : undefined),
    sent(slot) {
      delete kept[slot];
      write();
    },
  };
}
export const answers = createAnswers();
export const wordCount = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);
export function offerHtml(id, savedText) {
  const text = unsent.offer(id, savedText);
  if (text === null) return "";
  const n = wordCount(text);
  return `<div class="notice unsent" role="note"><p>You had written ${n} ${n === 1 ? "word" : "words"} here without saving. The page was reloaded since.</p><button class="btn" type="button" data-action="unsent-${id}">Bring back my text</button></div>`;
}
