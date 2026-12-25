// What comes after a success: the next activity of the same lab that has not
// been passed yet. Pure functions over stored facts, no advice invented.

// ids in the order of the programme; done: a Set of passed ids. The search
// starts after `current` and never goes back: a learner who skipped a part did
// it on purpose. `current` unknown, or nothing left: null.
export function nextAfter(ids, done, current) {
  const at = ids.indexOf(current);
  return at < 0 ? null : (ids.slice(at + 1).find((id) => !done.has(id)) ?? null);
}

// Finance: lesson by lesson, its exercises then its quick checks. A mission
// (not part of a chapter) stays inside its own steps.
export function nextFinanceStep(attempts, last, { chapters, lessonById }) {
  const lesson = lessonById[last?.lessonId];
  if (!lesson || !last.itemId) return null;
  const itemsOf = (l) => [...(l.exercises ?? []), ...(l.checks ?? [])].map((x) => `${l.id}|${x.id}`);
  const programme = chapters.flatMap((c) => c.lessons);
  const lessons = programme.includes(lesson.id) ? programme.map((id) => lessonById[id]).filter(Boolean) : [lesson];
  const done = new Set(attempts.filter((a) => a?.itemId && solved(a)).map((a) => `${a.lessonId}|${a.itemId}`));
  const id = nextAfter(lessons.flatMap(itemsOf), done, `${lesson.id}|${last.itemId}`);
  if (!id) return null;
  const [lessonId, itemId] = id.split("|");
  if (lessonId !== lesson.id) return { title: lessonById[lessonId].title, action: `l-lesson-${lessonId}` };
  const exercise = lesson.exercises?.find((x) => x.id === itemId);
  const check = (lesson.checks ?? []).findIndex((x) => x.id === itemId);
  return { title: exercise?.title ?? `Quick check ${check + 1}`, action: `l-item-${id}` };
}

export const solved = (attempt) => {
  const results = Object.values(attempt?.results ?? {});
  return results.length > 0 && results.every((r) => r === "correct");
};

// The same choice all day on this device, another one tomorrow, and every
// item once before any comes back.
export function dailyPick(items, date) {
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
  return items.length ? items[day % items.length] : null;
}

// How many times in a row the last tries failed (oldest first).
export function missesInARow(attempts, ok) {
  let n = 0;
  while (n < attempts.length && !ok(attempts[attempts.length - 1 - n])) n++;
  return n;
}

// Finance: from the second miss in a row, where to look. The first lesson this
// one builds on that was never solved, if there is one.
export const FINANCE_MISSES = 2;
export function missingBasis(lesson, attempts, lessonById) {
  const done = new Set(attempts.filter(solved).map((a) => a.lessonId));
  return (lesson.prerequisites ?? []).map((id) => lessonById[id]).find((l) => l && !done.has(l.id)) ?? null;
}

// Code exercises: from the third failed check in a row.
export const CODE_MISSES = 3;
export function codeStuckText(misses, hintsLeft) {
  if (misses < CODE_MISSES) return "";
  return `${misses} checks in a row without a pass. ${
    hintsLeft
      ? "Take the next hint, in Help: one missing piece is often enough. A pass will then show as with help, and it is still progress."
      : "All hints are open. Read a solution, close it, then write the code again yourself: that is a good way to learn too."
  }`;
}
