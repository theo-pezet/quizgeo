// “What you need to know” of every web exercise, in one place to search.
// It is the lesson each exercise shows beside its editor. Reading it, there or
// here, is never recorded.
import { ATLAS_MODULES, atlasWorkItem } from "./content.mjs";
import { FOUNDATION_LESSONS } from "./foundations-lessons.mjs";
import { ATLAS_JS_MODULE2_WORK_ITEMS } from "./js-curriculum-content.mjs";
import { ATLAS_JS_DOM_WORK_ITEMS } from "./js-dom-curriculum.mjs";
import { FORMS_COURSES, inModuleOrder } from "./forms-curriculum.mjs";
import { lessonParagraphs } from "./js-lessons.mjs";

const note = (item, action, paragraphs, example) => ({
  title: item.title,
  activity: item.summary ?? "",
  action: action + item.id,
  paragraphs,
  exampleTitle: example?.title ?? "",
  code: [example?.code, example?.html, example?.css].filter(Boolean),
  output: example?.expectedOutput ?? "",
  note: example?.note ?? "",
});

function htmlNote(id) {
  const item = atlasWorkItem(id);
  const lesson = FOUNDATION_LESSONS[id];
  return note(item, "atlas-open-", item.explanation ? lessonParagraphs(item.explanation) : lesson.text, item.guidedExample ?? lesson.example);
}
const jsNote = (item) => note(item, "atlas-lesson-open-", lessonParagraphs(item.explanation), item.guidedExample);
const pageNote = (item) => note(item, "atlas-forms-open-", item.concept, { code: item.example });

// Modules in the order of the path: [{ title, notes }].
export function webReference() {
  return inModuleOrder([
    ...ATLAS_MODULES.map((m, number) => ({ number, title: m.title.replace(/^Module \d+ · /, ""), notes: [...m.activityIds, m.projectId].map(htmlNote) })),
    { number: 2, title: "JavaScript fundamentals", notes: ATLAS_JS_MODULE2_WORK_ITEMS.map(jsNote) },
    { number: 3, title: "The page and its events", notes: ATLAS_JS_DOM_WORK_ITEMS.map(jsNote) },
    ...FORMS_COURSES.map((course) => ({ number: course.module, title: course.title, notes: course.items.map(pageNote) })),
  ]).map(({ number, title, notes }) => ({
    title: `Module ${number}: ${title}`,
    notes: notes.map((n) => ({ ...n, module: `Module ${number}: ${title}`, text: [...n.paragraphs, n.exampleTitle, ...n.code, n.note].join(" ") })),
  }));
}
