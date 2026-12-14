// Content entry point: chapters, lessons, and every generator an attempt
// may reference (finance cases are registered in progress.mjs).
import { CHAPTERS } from "./program.mjs";
import { MATH_LESSONS } from "./math.mjs";
import { BUSINESS_LESSONS } from "./business.mjs";
import { ACQUISITION_LESSONS } from "./acquisition.mjs";
import { EXERCISES } from "../exercises/registry.mjs";

export { CHAPTERS };
export const LESSONS = [...MATH_LESSONS, ...BUSINESS_LESSONS, ...ACQUISITION_LESSONS];
export const lessonById = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

// Quick checks (no calculation) become one-question choice exercises, so
// they share the attempt, help and evidence machinery.
const CHECKS = {};
for (const l of LESSONS)
  for (const c of l.checks ?? [])
    CHECKS[`check.${l.id}.${c.id}@1`] = () => ({
      id: `check.${l.id}.${c.id}@1`,
      context: "",
      data: [],
      question: c.question,
      fields: [{ key: "choice", type: "choice", label: "Your answer", options: c.options, expected: c.answer }],
      hints: [],
      steps: [c.explanation],
      takeaway: "",
    });

export const GENERATORS = { ...EXERCISES, ...CHECKS };

export function exerciseFor(ref) {
  const make = GENERATORS[`${ref.id}@${ref.version}`];
  if (!make) throw Error(`Unknown exercise ${ref.id}@${ref.version}`);
  return make(ref.seed);
}

// What a lesson item evaluates: field key -> skill id.
export function itemOf(lessonId, itemId) {
  const lesson = lessonById[lessonId];
  if (!lesson) return null;
  const check = lesson.checks?.find((c) => "check-" + c.id === itemId);
  if (check)
    return { kind: "check", ref: { id: `check.${lessonId}.${check.id}`, version: 1 }, skillOf: { choice: check.skill }, title: "Quick check" };
  const e = lesson.exercises?.find((x) => x.id === itemId);
  return e ? { kind: "exercise", ref: e.generator, skillOf: e.skillOf, title: e.title, level: e.level } : null;
}

export const lessonSkills = (lesson) =>
  lesson.skills ?? [
    ...new Set([
      ...(lesson.checks ?? []).map((c) => c.skill),
      ...(lesson.exercises ?? []).flatMap((e) => Object.values(e.skillOf)),
    ]),
  ];
