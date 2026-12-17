// Finance Lab v1 closure audit (Summit phase 5, lot D).
// Prints a Markdown report of facts computed from the content: chapters,
// prerequisites, skills coverage, question banks, reviews, formulas and
// missions. `--check` exits 1 if a blocking rule fails (used by the unit
// test). Run: node academy/tools/audit.mjs [--check]

import { pathToFileURL } from "node:url";
import { CHAPTERS, LESSONS, lessonById, lessonSkills } from "../content/index.mjs";
import { skills as REGISTRY } from "../skills.mjs";
import { itemsFor } from "../review.mjs";
import { EXERCISES } from "../exercises/registry.mjs";

export function audit() {
  const blocking = [];
  const notes = [];
  const order = new Map();
  CHAPTERS.forEach((c, ci) => c.lessons.concat(c.missions ?? []).forEach((id, li) => order.set(id, [ci, li])));
  const before = (a, b) => {
    const [ca, la] = order.get(a), [cb, lb] = order.get(b);
    return ca < cb || (ca === cb && la < lb);
  };

  // 1. Chapters and prerequisites.
  for (const c of CHAPTERS) {
    if (!c.lessons.length) blocking.push(`chapter ${c.id} has no lessons`);
    if (c.planned?.length) notes.push(`chapter ${c.id} still lists planned lessons: ${c.planned.join(", ")}`);
  }
  for (const l of LESSONS) {
    if (!order.has(l.id)) blocking.push(`${l.id} is in no chapter`);
    for (const p of l.prerequisites ?? []) {
      if (!lessonById[p]) blocking.push(`${l.id}: unknown prerequisite ${p}`);
      else if (order.has(l.id) && !before(p, l.id)) blocking.push(`${l.id}: prerequisite ${p} comes later in the programme`);
    }
  }

  // 2. Skills: evaluated where, reviewed how.
  const evaluatedBy = {};
  for (const l of LESSONS) for (const s of lessonSkills(l)) (evaluatedBy[s] ??= new Set()).add(l.id);
  const registry = Object.keys(REGISTRY);
  const unknown = Object.keys(evaluatedBy).filter((s) => !REGISTRY[s]);
  for (const s of unknown) blocking.push(`skill ${s} is evaluated but not in the registry`);
  const unevaluated = registry.filter((s) => !evaluatedBy[s] && !itemsFor(s).length);
  const missionOnly = registry.filter((s) => evaluatedBy[s] && [...evaluatedBy[s]].every((id) => lessonById[id].kind === "mission"));
  const noReview = registry.filter((s) => evaluatedBy[s] && !itemsFor(s).length);
  for (const s of noReview) blocking.push(`skill ${s} is evaluated but cannot be reviewed (mission only)`);

  // 3. Lessons: items, banks, worked examples, formulas.
  const rows = [];
  for (const l of LESSONS.filter((x) => !x.kind)) {
    const ex = l.exercises?.length ?? 0;
    const qs = l.checks?.length ?? 0;
    if (ex < 2) blocking.push(`${l.id}: fewer than 2 exercises`);
    if (qs < 2) blocking.push(`${l.id}: fewer than 2 questions`);
    if (!l.formula) notes.push(`${l.id}: no formula block`);
    if (!l.example) blocking.push(`${l.id}: no worked example`);
    for (const e of l.exercises ?? []) if (!EXERCISES[`${e.generator.id}@${e.generator.version}`] && !e.generator.id.startsWith("bank.")) notes.push(`${l.id}/${e.id}: generator ${e.generator.id}@${e.generator.version} outside the seeded registry`);
    rows.push([l.id, ex, qs]);
  }
  // Question-tested skills need two questions (a retry is a new question).
  const perSkill = {};
  for (const l of LESSONS) for (const c of l.checks ?? []) perSkill[c.skill] = (perSkill[c.skill] ?? 0) + 1;
  for (const [s, n] of Object.entries(perSkill)) if (n < 2) blocking.push(`skill ${s}: only ${n} question`);

  const missions = LESSONS.filter((l) => l.kind === "mission");
  for (const m of missions) {
    if (!m.recommendation?.criteria?.length || !m.recommendation?.modelAnswer?.length) blocking.push(`${m.id}: recommendation without criteria or model answer`);
    if (!m.brief.some((p) => /fictional/i.test(p))) blocking.push(`${m.id}: brief does not say the company is fictional`);
  }

  return {
    blocking,
    notes,
    stats: {
      chapters: CHAPTERS.length,
      lessons: LESSONS.filter((l) => !l.kind).length,
      missions: missions.length,
      exercises: rows.reduce((t, r) => t + r[1], 0),
      questions: rows.reduce((t, r) => t + r[2], 0),
      skills: registry.length,
      evaluated: Object.keys(evaluatedBy).filter((s) => REGISTRY[s]).length,
      unevaluated,
      missionOnly,
    },
    perChapter: CHAPTERS.map((c) => [c.title, c.lessons.length, (c.missions ?? []).length]),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const r = audit();
  const s = r.stats;
  console.log(`# Finance Lab v1 — audit (generated)\n`);
  console.log(`${s.chapters} chapters · ${s.lessons} lessons · ${s.missions} missions · ${s.exercises} exercise levels · ${s.questions} questions · ${s.evaluated}/${s.skills} registry skills evaluated\n`);
  console.log("| Chapter | Lessons | Missions |\n|---|---|---|");
  for (const [t, l, m] of r.perChapter) console.log(`| ${t} | ${l} | ${m} |`);
  console.log(`\n## Blocking (${r.blocking.length})\n${r.blocking.map((x) => "- " + x).join("\n") || "None."}`);
  console.log(`\n## Registry skills not evaluated anywhere (${s.unevaluated.length})\n${s.unevaluated.map((x) => "- " + x).join("\n") || "None."}`);
  console.log(`\n## Notes (${r.notes.length})\n${r.notes.map((x) => "- " + x).join("\n") || "None."}`);
  if (process.argv.includes("--check") && r.blocking.length) process.exit(1);
}
