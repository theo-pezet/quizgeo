// FORGE 7 integration checks: Module 7 skills are reviewable, Project 7
// uses NumPy + standard library only on a documented synthetic dataset,
// Solution-seen attempts stay with-help, backup/merge preserves evidence and
// project history, and the project map reflects all implemented templates
// (Projects 2-7) as well as Project 1's exercise steps.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { openPythonStore, exportBackup, mergeBackup } from "./store.mjs";
import { pythonEvidence, reviewPlan, activitiesFor, PY_POLICY } from "./evidence.mjs";
import { MODULES, exerciseById } from "./content/index.mjs";
import { objectivesOf } from "./skills.mjs";
import { referentialFor, resolveReference } from "./referentials.mjs";
import { PROJECT_TEMPLATES, PROJECT_ID_BY_TEMPLATE, AVAILABLE_PROJECT_IDS } from "./content/projects.mjs";
import { CHURN_MODEL_TEMPLATE } from "./content/project7.mjs";

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

const FORGE7_SKILLS = [
  "python.numpy-arrays.write", "python.numpy-arrays.interpret",
  "python.logistic-regression-from-scratch.write", "python.logistic-regression-from-scratch.interpret",
  "python.honest-model-evaluation.write", "python.honest-model-evaluation.interpret",
];

test("FORGE 7: every new skill has at least two activities, frozen references and reviews can check retention", () => {
  const module7 = MODULES.find((m) => m.id === "towards-ai-engineering");
  assert.ok(module7 && module7.exercises.length === 15, "Module 7 has 15 activities");
  const evidenced = new Set(module7.exercises.flatMap((e) => Object.values(objectivesOf(e))));
  for (const skill of FORGE7_SKILLS) {
    assert.ok(evidenced.has(skill), `Module 7 must evidence ${skill}`);
    assert.ok(activitiesFor(skill, exerciseById).length >= 2, `${skill} needs at least two activities`);
    const plan = reviewPlan(skill, pythonEvidence({ schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [] }, exerciseById), exerciseById, Date.now(), PY_POLICY);
    assert.ok(plan.enoughForRetention && plan.activities >= 2, skill);
  }
  for (const exercise of module7.exercises) {
    const ref = referentialFor(exercise.id, exercise.version);
    assert.ok(ref, `${exercise.id} frozen referential`);
    assert.deepEqual(ref, objectivesOf(exercise));
    assert.equal(resolveReference({ exerciseId: exercise.id, version: exercise.version, evaluationRef: `${exercise.id}@${exercise.version}` }).error, undefined);
    if (exercise.kind !== "questions") assert.deepEqual(exercise.requires, ["numpy"], `${exercise.id} uses NumPy only`);
  }
});

test("FORGE 7: the map's available projects match implemented templates (Projects 2-7) and Project 1 steps", () => {
  const map = JSON.parse(readFileSync(new URL("../../curriculum/python.json", import.meta.url), "utf8"));
  const activities = JSON.parse(readFileSync(new URL("../../curriculum/python-activities.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(PROJECT_TEMPLATES).sort(), ["ab-reanalysis", "api-data-pipeline", "campaign-report", "churn-model", "seo-crawl-audit", "weekly-report"]);
  assert.deepEqual(Object.keys(PROJECT_TEMPLATES).sort(), Object.keys(PROJECT_ID_BY_TEMPLATE).sort());
  assert.deepEqual([...AVAILABLE_PROJECT_IDS].sort(), ["ab-test-reanalysis", "api-data-pipeline", "campaign-performance-report", "churn-model-from-scratch", "seo-crawl-audit", "weekly-report-automation"]);
  assert.deepEqual(activities.availableProjects, [...AVAILABLE_PROJECT_IDS]);
  assert.ok(map.projects.every((p) => p.status === "available"), "all implemented projects (and Project 1 steps) are available in the map");
  assert.ok(activities.activities.some((a) => a.project === "utm-url-cleaner"), "Project 1 is still represented by its exercise steps");
  assert.ok(activities.activities.some((a) => a.module === "towards-ai-engineering" && a.skills.some((s) => s.startsWith("python.honest-model-evaluation."))));
});

test("FORGE 7: Project 7 uses NumPy + standard library only and the synthetic churn CSV matches its documented contract", () => {
  assert.equal(CHURN_MODEL_TEMPLATE.requires.length, 1);
  assert.deepEqual(CHURN_MODEL_TEMPLATE.requires, ["numpy"]);
  assert.deepEqual(CHURN_MODEL_TEMPLATE.modelFiles && Object.keys(CHURN_MODEL_TEMPLATE.modelFiles).sort(), ["churn/evaluate.py", "churn/model.py", "churn/prepare.py"]);
  assert.ok(CHURN_MODEL_TEMPLATE.files["SYNTHESIS.md"].includes("Write a short professional synthesis"));
  assert.ok(CHURN_MODEL_TEMPLATE.grid.length === 8 && CHURN_MODEL_TEMPLATE.model.length === 4);
  const pyFiles = Object.entries(CHURN_MODEL_TEMPLATE.files).filter(([p]) => p.endsWith(".py"));
  for (const [p, code] of [...pyFiles, ...Object.entries(CHURN_MODEL_TEMPLATE.modelFiles)]) {
    assert.ok(!/^\s*(import|from)\s+(pandas|scipy|sklearn|torch|tensorflow|matplotlib)\b/m.test(code), `${p} must not import a forbidden package`);
  }
  const csv = readFileSync(new URL("./datasets/churn/churn-2026.csv", import.meta.url), "utf8");
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines[0], "customer_id,tenure_months,monthly_spend,support_tickets,late_payments,sessions_30d,discount_pct,auto_renew,churned");
  assert.equal(lines.length, 1001, "1,000 synthetic customers");
  const ids = new Set();
  let positives = 0;
  for (const line of lines.slice(1)) {
    const cols = line.split(",");
    assert.equal(cols.length, 9, line);
    assert.ok(!ids.has(cols[0]), "duplicate customer id " + cols[0]);
    ids.add(cols[0]);
    assert.ok(Number.isFinite(Number(cols[1])) && Number(cols[1]) >= 1 && Number(cols[1]) <= 72);
    assert.ok(Number.isFinite(Number(cols[2])) && Number(cols[2]) >= 15 && Number(cols[2]) <= 120);
    assert.ok(["0", "5", "10", "15", "20", "30"].includes(cols[6]));
    assert.ok(["0", "1"].includes(cols[7]));
    assert.ok(["0", "1"].includes(cols[8]));
    positives += Number(cols[8]);
  }
  assert.equal(positives, 277, "documented synthetic churn count");
  assert.equal(CHURN_MODEL_TEMPLATE.dataFiles["data/churn.csv"], "datasets/churn/churn-2026.csv");
});

test("FORGE 7: solution-seen attempts stay with-help; backup, merge and history preserve Project 7 evidence and files", () => {
  const at = "2026-12-18T12:00:00.000Z";
  const src = openPythonStore(memory(), { now: () => at });
  assert.equal(src.save("py7.logistic-train", "def train_logistic(...): ...\n", "start"), true);
  assert.equal(src.help("py7.logistic-train", "solution"), true);
  const ref = referentialFor("py7.logistic-train", 1);
  const results = Object.keys(ref).map((name) => ({ name, ok: true }));
  const attempt = src.attempt("py7.logistic-train", 1, 20261218, results, "tests", null, "py7.logistic-train@1");
  assert.equal(attempt.ok, true);
  const ev = pythonEvidence(src.data, exerciseById);
  assert.equal(ev["python.logistic-regression-from-scratch.write"].status, "with-help");
  assert.equal(ev["python.logistic-regression-from-scratch.write"].independent, 0);
  const plan = reviewPlan("python.logistic-regression-from-scratch.write", ev, exerciseById, Date.parse("2026-12-26T12:00:00.000Z"), PY_POLICY, new Set(["py7.logistic-train"]));
  assert.ok(plan.candidates.length >= 1 && plan.candidates.every((x) => x.id !== "py7.logistic-train"));

  src.startProject("churn-history", "main.py", {
    "main.py": CHURN_MODEL_TEMPLATE.files["main.py"],
    "churn/model.py": CHURN_MODEL_TEMPLATE.files["churn/model.py"],
    "tests/test_smoke.py": "from churn.model import sigmoid\n\ndef test_sigmoid():\n    \"\"\"zero maps to half\"\"\"\n    assert sigmoid(0.0) == 0.5\n",
    "README.md": CHURN_MODEL_TEMPLATE.files["README.md"],
  }, "churn-model");
  assert.equal(src.saveProjectFile("churn-history", "churn/model.py", "# learner implementation work\n", "run").ok, true);
  assert.equal(src.saveProjectFile("churn-history", "churn/model.py", "# updated model\n", "autosave").ok, true);
  const backupText = JSON.stringify(exportBackup(src, at));
  const restored = openPythonStore(memory(), { now: () => at });
  const merged = mergeBackup(restored, backupText);
  assert.equal(JSON.stringify(restored.data), JSON.stringify(src.data));
  assert.equal(restored.attemptsOf("py7.logistic-train")[0].evaluationRef, "py7.logistic-train@1");
  assert.equal(restored.project("churn-history").template, "churn-model");
  assert.equal(restored.project("churn-history").files["churn/model.py"].revisions.length, 3, "project history preserved");
  assert.ok(merged.attempts >= 1 && merged.revisions >= 1);
  assert.equal(pythonEvidence(restored.data, exerciseById)["python.logistic-regression-from-scratch.write"].status, "with-help");
  const again = mergeBackup(restored, backupText);
  assert.equal(again.attempts, 0);
  assert.equal(JSON.stringify(restored.data), JSON.stringify(src.data));
});
