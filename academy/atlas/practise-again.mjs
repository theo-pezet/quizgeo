// Exercises passed a while ago, offered again on the ATLAS home.
// Same delay as Python's reviews. This is a suggestion only: it reads saved
// attempts, writes nothing and adds nothing to the passport.
export const AGAIN_DAYS = 7;
const DAY = 86_400_000;

export function practiseAgain(modules, now = Date.now(), limit = 3) {
  return modules
    .flatMap((module) => module.items.map((item) => ({ ...item, module: module.number, days: Math.floor((now - Date.parse(item.attemptAt)) / DAY) })))
    // A last attempt that failed, or a newer draft, means the work is already open.
    .filter((item) => item.passed && item.lastPassed && item.days >= AGAIN_DAYS && !(item.draftAt > item.attemptAt))
    // Passed with a hint: done again, it can count as “on your own” (atlas-forms-help@1).
    .sort((a, b) => Boolean(b.guided) - Boolean(a.guided) || b.days - a.days || parseInt(a.module, 10) - parseInt(b.module, 10))
    .slice(0, limit);
}
