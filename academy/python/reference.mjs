// The short explanations of the Python activities, in one place to search.
// They are the “Documentation (free to use)” of each activity: reading them here
// or there is never recorded. An explanation that comes back in three activities
// or more describes their data, not Python: it is left out.
export function pythonReference(modules) {
  const seen = new Map();
  const all = modules.flatMap((module) => module.exercises.flatMap((exercise) => exercise.docs.map(([title, text]) => ({ title, text, module: module.title, exercise: exercise.id, activity: exercise.title }))));
  for (const e of all) seen.set(e.title + "\n" + e.text, (seen.get(e.title + "\n" + e.text) ?? 0) + 1);
  const kept = new Set();
  return all.filter((e) => {
    const key = e.title + "\n" + e.text;
    // “The tables” describes the data of an SQL activity, however rare it is.
    if (seen.get(key) > 2 || kept.has(key) || e.title === "The tables") return false;
    kept.add(key);
    return true;
  });
}

// Every word must be there, signs included: “//”, “[::2]” and “%” are searched too.
// Titles first, and in each group the order of the programme.
export function findReference(entries, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return entries;
  const holds = (text) => words.every((w) => text.toLowerCase().includes(w));
  const found = entries.filter((e) => holds([e.title, e.text, e.activity].join(" ")));
  return [...found.filter((e) => holds(e.title)), ...found.filter((e) => !holds(e.title))];
}
