// Writes curriculum/python-activities.json: the Python activities that
// really exist in Academy (generated from academy/python/content), as
// "practises" links to concepts. The hand-reviewed map (curriculum/python.json)
// says what mobile teaches and what is planned; this file says what is
// available. academy/curriculum.test.mjs checks it is current.
//   node academy/tools/python-activities.mjs
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { EXERCISES } from "../python/content/index.mjs";
import { AVAILABLE_PROJECT_IDS } from "../python/content/projects.mjs";
import { objectivesOf } from "../python/skills.mjs";

export function activities() {
  return {
    generatedBy: "academy/tools/python-activities.mjs",
    activities: EXERCISES.map((e) => ({ id: `python:${e.id}`, version: e.version, module: e.module, kind: e.kind, project: e.project ?? null, mobile: e.mobile, skills: [...new Set(Object.values(objectivesOf(e)))] })),
    // Implemented multi-file project templates (map project ids) are built
    // even when their module activities are not sequential "project steps".
    availableProjects: [...AVAILABLE_PROJECT_IDS],
    links: EXERCISES.flatMap((e) => e.concepts.map((c) => ({ from: `python:${e.id}`, type: "practises", to: `concept:${c}` }))),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL("../../curriculum/python-activities.json", import.meta.url), JSON.stringify(activities(), null, 1) + "\n");
  console.log("curriculum/python-activities.json written");
}
