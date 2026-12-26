// Python workspace content: modules and their exercises, in order.
import { MODULE0 } from "./module0.mjs";
import { MODULE1 } from "./module1.mjs";
import { MODULE2 } from "./module2.mjs";
import { MODULE3_FIRST_LOOK } from "./module3.mjs";
import { MODULE3_PANDAS } from "./module3-pandas.mjs";
import { MODULE4 } from "./module4.mjs";
import { MODULE5 } from "./module5.mjs";
import { MODULE6 } from "./module6.mjs";
import { MODULE7 } from "./module7.mjs";
import { MODULE8 } from "./module8.mjs";

import { M0_EXTRA, M2_EXTRA, M3_EXTRA, M5_EXTRA } from "./consolidation.mjs";
import { CHART_STEPS } from "./chart-steps.mjs";
import { MODEL_STEPS } from "./model-steps.mjs";
import { FIRST_LINES } from "./first-lines.mjs";
import { LLM_STEPS } from "./llm-steps.mjs";
import { DATE_STEPS } from "./date-steps.mjs";
import { ARRAY_STEPS } from "./array-steps.mjs";
import { OBJECT_STEPS } from "./object-steps.mjs";
import { SERVER_STEPS } from "./server-steps.mjs";
import { FUNCTION_STEPS } from "./function-steps.mjs";
import { TEST_STEPS } from "./test-steps.mjs";
import { STAT_STEPS } from "./stat-steps.mjs";
import { TEXT_STEPS } from "./text-steps.mjs";
import { WEB_STEPS } from "./web-steps.mjs";
import { SEO_STEPS } from "./seo-steps.mjs";
import { PANDAS_STEPS } from "./pandas-steps.mjs";
import { withQuestionsV2 } from "./questions-v2.mjs";
import { withStricterTests } from "./stricter.mjs";

// Second activities for single-activity skills (tranche 5, lot C), placed
// at the end of their modules so earlier numbering stays as it was.
MODULE0.exercises.push(...M0_EXTRA);
// The very first lines come before the first formula; the exercises after them are unchanged.
const START = { ...MODULE0, exercises: [...FIRST_LINES, ...MODULE0.exercises] };
MODULE2.exercises.push(...M2_EXTRA);
MODULE3_PANDAS.exercises.push(...M3_EXTRA);
// One tool at a time, before the first real export.
MODULE3_PANDAS.exercises.unshift(...PANDAS_STEPS);
MODULE5.exercises.push(...M5_EXTRA);
// Before the last activity, which puts the module together.
WEB_STEPS.exercises.splice(-1, 0, ...SEO_STEPS);

// SQL (module8.mjs) comes before Web & Data Engineering, which builds on it.
export const MODULES = [START, TEXT_STEPS, MODULE1, TEST_STEPS, MODULE2, OBJECT_STEPS, FUNCTION_STEPS, CHART_STEPS, MODULE3_FIRST_LOOK, MODULE3_PANDAS, ARRAY_STEPS, STAT_STEPS, MODULE4, DATE_STEPS, MODULE5, MODULE8, WEB_STEPS, SERVER_STEPS, MODULE6, MODEL_STEPS, MODULE7, LLM_STEPS];
for (const m of MODULES) m.exercises = m.exercises.map(withQuestionsV2).map(withStricterTests);
// Modules allowed to use the scientific stack (pandas, NumPy, SciPy, matplotlib).
// The list of modules, in four parts: where the course is going. Each part
// starts at a module; the last one ends the list.
export const PARTS = [
  { title: "Write Python and trust it", from: START.id },
  { title: "Read data and show it", from: CHART_STEPS.id },
  { title: "Numbers, luck and time", from: ARRAY_STEPS.id },
  { title: "Databases, web and models", from: MODULE8.id },
];
export const SCIENTIFIC_MODULES = new Set([CHART_STEPS.id, MODULE3_PANDAS.id, ARRAY_STEPS.id, MODULE4.id, MODULE5.id, MODULE7.id]);
export const EXERCISES = MODULES.flatMap((m) => m.exercises.map((e) => ({ ...e, module: m.id })));
export const exerciseById = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
export const moduleOf = (id) => MODULES.find((m) => m.exercises.some((e) => e.id === id));

// Titles of the mobile Python units (as in the app; checked against
// curriculum/inventory/mobile-python.json by content.test.mjs).
export const MOBILE_TITLES = {
 "py-start-1": "Python: first lines",
 "py-start-2": "Python: variables and types",
 "py-start-3": "Python: making decisions",
 "py-start-4": "Python: lists and loops",
 "py-start-5": "Python: functions",
 "py-1": "The terminal",
 "py-2": "First steps",
 "py-concepts-1": "Variables, booleans and None",
 "py-3": "Conditions, loops, functions",
 "py-4": "Lists and dictionaries",
 "py-concepts-2": "Collections and comprehensions",
 "py-5": "Working with text",
 "py-6": "Checking and formatting text",
 "py-oop-1": "Classes and objects",
 "py-regex-1": "Regex, dates and files",
 "py-err-1": "Read an error",
 "py-err-2": "Everyday errors",
 "py-err-3": "Files, modules and network errors",
 "py-err-4": "Handle errors",
 "py-7": "Reading errors",
 "py-8": "Operators",
 "py-pratiques-1": "Writing clean code",
 "py-outils-1": "The developer’s workshop",
 "py-advanced-1": "Advanced functions, idiomatic Python",
 "py-audit-1": "The AI wrote this for you",
 "py-test-1": "Testing Python code",
 "py-9": "Pandas: reading data",
 "py-10": "Pandas: cleaning and aggregating",
 "py-11": "Pandas: analyzing",
 "py-data-1": "Pandas: the concepts",
 "py-sql-1": "SQL from Python",
 "py-ia-1": "Python for AI",
 "py-12": "HTTP requests",
 "py-13": "Files",
 "py-web-1": "APIs, JSON and scraping",
 "py-http-1": "Python and HTTP APIs",
 "py-case-1": "Case studies"
};
