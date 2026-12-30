// What comes after a success: the next activity of the same lab that has not
// been passed yet. Pure functions over stored facts, no advice invented.

// ids in the order of the programme; done: a Set of passed ids. The search
// starts after `current` and never goes back: a learner who skipped a part did
// it on purpose. `current` unknown, or nothing left: null.
export function nextAfter(ids, done, current) {
  const at = ids.indexOf(current);
  return at < 0 ? null : (ids.slice(at + 1).find((id) => !done.has(id)) ?? null);
}

// The quick check of a lesson is one item, whatever the number of questions in
// its bank. The first attempts named the question: "check-…".
export const lessonItems = (lesson) => [...(lesson.exercises ?? []).map((x) => x.id), ...(lesson.checks?.length ? ["check"] : [])];
export const itemDone = (itemId) => (/^check-/.test(itemId) ? "check" : itemId);

// Finance: lesson by lesson, its exercises then its quick check. A mission
// (not part of a chapter) stays inside its own steps.
export function nextFinanceStep(attempts, last, { chapters, lessonById }) {
  const lesson = lessonById[last?.lessonId];
  if (!lesson || !last.itemId) return null;
  const itemsOf = (l) => lessonItems(l).map((id) => `${l.id}|${id}`);
  const programme = chapters.flatMap((c) => c.lessons);
  const lessons = programme.includes(lesson.id) ? programme.map((id) => lessonById[id]).filter(Boolean) : [lesson];
  const done = new Set(attempts.filter((a) => a?.itemId && solved(a)).map((a) => `${a.lessonId}|${itemDone(a.itemId)}`));
  const id = nextAfter(lessons.flatMap(itemsOf), done, `${lesson.id}|${itemDone(last.itemId)}`);
  if (!id) return null;
  const [lessonId, itemId] = id.split("|");
  if (lessonId !== lesson.id) return { title: lessonById[lessonId].title, action: `l-lesson-${lessonId}` };
  const exercise = lesson.exercises?.find((x) => x.id === itemId);
  return { title: exercise?.title ?? "Quick check", action: `l-item-${id}` };
}

// What to work on again: the exercises whose latest result is not complete,
// the newest first. A later success takes an exercise off the list.
export function toRework(results) {
  const latest = new Map();
  for (const r of results) if (!latest.has(r.key) || Date.parse(r.at) >= Date.parse(latest.get(r.key).at)) latest.set(r.key, r);
  return [...latest.values()].filter((r) => !r.ok).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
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
  const done = practisedLessons(attempts.filter(solved));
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

// The lessons with at least one attempt. The CAC lesson is a workspace: its
// attempts carry a mode and no lesson.
export function practisedLessons(attempts) {
  const ids = new Set(attempts.map((a) => a?.lessonId ?? (a && a.mode !== "exercise" ? "acq.cac" : null)));
  ids.delete(null);
  return ids;
}

// "Choose your pace" once lessons have been practised: something real to do in
// each. Light: the next lesson never practised. Training: the first practised
// lesson with an exercise still to solve. Deep work: the unfinished
// mission already started, else the one whose lessons are the best known, else
// the first of the programme. null: nothing of that kind (or a first visit), the page keeps its
// first example.
export function paceOffers(attempts, { chapters, lessonById }) {
  const programme = chapters.flatMap((c) => c.lessons).map((id) => lessonById[id]).filter(Boolean);
  const practised = practisedLessons(attempts);
  const known = programme.filter((l) => practised.has(l.id));
  if (!known.length) return [null, null, null];
  const done = new Set(attempts.filter((a) => a?.itemId && solved(a)).map((a) => `${a.lessonId}|${a.itemId}`));
  const left = (l) => (l.exercises ?? []).filter((x) => !done.has(`${l.id}|${x.id}`));
  const reached = programme.indexOf(known.at(-1));
  const lesson = programme.slice(reached + 1).find((l) => !practised.has(l.id)) ?? programme.find((l) => !practised.has(l.id));
  const toFinish = known.find((l) => left(l).length);
  const missions = chapters.flatMap((c) => c.missions ?? []).map((id) => lessonById[id]).filter((l) => l && left(l).length);
  const ready = (m) => (practised.has(m.id) ? 2 : (m.prerequisites ?? []).filter((id) => practised.has(id)).length / ((m.prerequisites ?? []).length || 1));
  const mission = missions.reduce((best, m) => (best && ready(best) >= ready(m) ? best : m), null);
  return [
    lesson ? { title: lesson.title, text: lesson.summary, action: `l-lesson-${lesson.id}` } : null,
    toFinish ? { title: toFinish.title, text: `${left(toFinish).length} of ${toFinish.exercises.length} exercises still to solve here. Hints are there whenever you need them.`, action: `l-item-${toFinish.id}|${left(toFinish)[0].id}` } : null,
    mission ? { title: mission.title.replace(/^Mission: /, ""), text: mission.summary, action: `l-lesson-${mission.id}` } : null,
  ];
}
