// Display-only editorial corrections for frozen published exercises.
// Corrections are keyed by exact activity id and version and never modify the
// frozen item, its fingerprint, scenarios, checks, solutions or skills.
const TASK_CORRECTIONS = Object.freeze({
  "atlas.forms-measure-split@1": Object.freeze([
    Object.freeze({ index: 3, from: 'records("ordered"', to: 'calls record("ordered"' }),
  ]),
});

export function formsDisplayTasks(item) {
  const tasks = Array.isArray(item?.tasks) ? item.tasks : [];
  if (!item || !Number.isInteger(item.version)) return tasks;
  const fixes = TASK_CORRECTIONS[`${item.id}@${item.version}`];
  if (!fixes) return tasks;
  return tasks.map((task, index) => {
    const fix = fixes.find((entry) => entry.index === index);
    if (!fix || typeof task !== "string" || !task.includes(fix.from)) return task;
    return task.replace(fix.from, fix.to);
  });
}
