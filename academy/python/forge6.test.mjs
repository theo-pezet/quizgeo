// FORGE 6 integration checks: the new skills are reviewable, module 6
// attempts use frozen referentials, and existing Python backup/merge/history
// formats preserve new attempts and project files (including inert HTML) with
// the same evidence policy.
import test from "node:test";
import assert from "node:assert/strict";
import { openPythonStore, exportBackup, mergeBackup } from "./store.mjs";
import { pythonEvidence, reviewPlan, activitiesFor, PY_POLICY } from "./evidence.mjs";
import { MODULES, exerciseById } from "./content/index.mjs";
import { objectivesOf } from "./skills.mjs";
import { referentialFor, resolveReference } from "./referentials.mjs";
import { SEO_CRAWL_AUDIT_TEMPLATE } from "./content/project5.mjs";
import { API_DATA_PIPELINE_TEMPLATE } from "./content/project6.mjs";

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

const FORGE6_SKILLS = [
  "python.web-scraping.write", "python.web-scraping.interpret",
  "python.seo-technical-audit.write", "python.seo-technical-audit.interpret",
  "python.http-requests.write", "python.http-requests.interpret",
  "python.web-apis-and-secrets.write", "python.web-apis-and-secrets.interpret",
  "python.sql-from-python.write", "python.sql-from-python.interpret",
  "python.data-engineering-pipelines.write", "python.data-engineering-pipelines.interpret",
];

test("FORGE 6: every new skill has at least two distinct activities and frozen references", () => {
  const module6 = MODULES.find((m) => m.id === "web-data");
  assert.ok(module6 && module6.exercises.length === 15, "Module 6 has 15 activities");
  const evidenced = new Set(module6.exercises.flatMap((e) => Object.values(objectivesOf(e))));
  for (const skill of FORGE6_SKILLS) assert.ok(evidenced.has(skill), `Module 6 must evidence ${skill}`);
  for (const skill of FORGE6_SKILLS) {
    const activities = activitiesFor(skill, exerciseById);
    assert.ok(activities.length >= 2, `${skill} needs at least two activities for reviews (has ${activities.length})`);
    const plan = reviewPlan(skill, pythonEvidence({ schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [] }, exerciseById), exerciseById, Date.now(), PY_POLICY);
    assert.ok(plan.activities >= 2 && plan.enoughForRetention, skill);
  }
  for (const exercise of module6.exercises) {
    const ref = referentialFor(exercise.id, exercise.version);
    assert.ok(ref, `${exercise.id} has a frozen referential`);
    assert.deepEqual(ref, objectivesOf(exercise));
    assert.equal(resolveReference({ exerciseId: exercise.id, version: exercise.version, evaluationRef: `${exercise.id}@${exercise.version}` }).error, undefined);
  }
  assert.equal(SEO_CRAWL_AUDIT_TEMPLATE.files["data/site/home.html"], undefined, "HTML pages arrive through dataFiles");
  assert.ok(SEO_CRAWL_AUDIT_TEMPLATE.dataFiles["data/site/home.html"].endsWith(".html"));
  assert.ok(API_DATA_PIPELINE_TEMPLATE.dataFiles["data/api_fixture.json"].endsWith(".json"));
});

test("FORGE 6: seeing a solution never earns autonomous credit; backups and history restore attempts, reviews and HTML project files unchanged", () => {
  const at = "2026-12-18T10:00:00.000Z";
  const src = openPythonStore(memory(), { now: () => at });
  assert.equal(src.save("py6.retry", "def fetch_with_retry(...): ...\n", "start"), true);
  assert.equal(src.help("py6.retry", "solution"), true);
  const ref = referentialFor("py6.retry", 1);
  const results = Object.keys(ref).map((name) => ({ name, ok: true }));
  const attempt = src.attempt("py6.retry", 1, 20261218, results, "tests", null, "py6.retry@1");
  assert.equal(attempt.ok, true);
  const ev = pythonEvidence(src.data, exerciseById);
  assert.equal(ev["python.http-requests.write"].status, "with-help", "a seen solution cannot be independent");
  assert.equal(ev["python.http-requests.write"].independent, 0);
  const plan = reviewPlan("python.http-requests.write", ev, exerciseById, Date.parse("2026-12-26T10:00:00.000Z"), PY_POLICY, new Set(["py6.retry"]));
  assert.ok(plan.candidates.length >= 1 && plan.candidates.every((x) => x.id !== "py6.retry"), "another activity is offered, not the solution-seen one");

  // A project template saves as usual, including an inert .html data file.
  src.startProject(
    "seo-history",
    "main.py",
    {
      "main.py": SEO_CRAWL_AUDIT_TEMPLATE.files["main.py"],
      "seo/extract.py": SEO_CRAWL_AUDIT_TEMPLATE.files["seo/extract.py"],
      "data/site/home.html": "<html><head><title>Saved</title></head><body><h1>Home</h1></body></html>",
      "README.md": SEO_CRAWL_AUDIT_TEMPLATE.files["README.md"],
    },
    "seo-crawl-audit",
  );
  assert.equal(src.saveProjectFile("seo-history", "seo/extract.py", "# learner work\n", "run").ok, true);
  assert.equal(src.saveProjectFile("seo-history", "data/site/home.html", "<html><body><h1>Updated fixture</h1></body></html>", "autosave").ok, true);

  const backupText = JSON.stringify(exportBackup(src, at));
  const restored = openPythonStore(memory(), { now: () => at });
  const merged = mergeBackup(restored, backupText);
  assert.equal(JSON.stringify(restored.data), JSON.stringify(src.data), "native backup restores the exact document");
  assert.equal(restored.attemptsOf("py6.retry")[0].evaluationRef, "py6.retry@1");
  assert.equal(restored.helpOf("py6.retry")[0].type, "solution");
  assert.equal(restored.project("seo-history").files["data/site/home.html"].revisions.at(-1).content, "<html><body><h1>Updated fixture</h1></body></html>");
  assert.equal(restored.project("seo-history").files["seo/extract.py"].revisions.length, 2, "project history is preserved");
  assert.ok(merged.attempts >= 1 && merged.revisions >= 1);
  const evAfter = pythonEvidence(restored.data, exerciseById);
  assert.equal(evAfter["python.http-requests.write"].status, "with-help", "policy is recomputed identically after restore");
  const again = mergeBackup(restored, backupText);
  assert.equal(again.attempts, 0);
  assert.equal(JSON.stringify(restored.data), JSON.stringify(src.data), "second import is idempotent");
});
