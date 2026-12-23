import test from "node:test";
import assert from "node:assert/strict";
import {
  LAB_CONTRACT_VERSION,
  PLANNED_LABS,
  createLabRegistry,
  defineLab,
  validateBackupAdapter,
} from "./labs.mjs";
import {
  FINANCE_BACKUP_ADAPTER,
  createFinanceLabDefinition,
  describeFinanceSessionSlot,
  financeProgress,
} from "./labs-finance.mjs";
import { PYTHON_BACKUP_ADAPTER, createPythonLabDefinition, pythonProgress } from "./labs-python.mjs";
import { createAtlasLabDefinition, atlasProgress, describeAtlasSessionSlot } from "./labs-atlas.mjs";
import { CHAPTERS, LESSONS, lessonById } from "./content/index.mjs";
import { MODULES, EXERCISES } from "./python/content/index.mjs";
import { FORMAT as GLOBAL_BACKUP_FORMAT, VERSION as GLOBAL_BACKUP_VERSION } from "./global-backup.mjs";

const calls = [];
const financeLessonsMock = {
  render: (page) => `<p>finance-render:${page}</p>`,
  crumb: (page) => `finance-crumb:${page}`,
  click: (action) => calls.push(`finance-click:${action}`),
  input: (el) => calls.push(`finance-input:${el?.id ?? ""}`),
  keydown: (e) => calls.push(`finance-keydown:${e?.key ?? ""}`),
  focusin: (el) => calls.push(`finance-focusin:${el?.id ?? ""}`),
  submit: (form) => calls.push(`finance-submit:${form?.id ?? ""}`),
  passportRows: () => '<tr><td data-mock="finance-row">mock Finance row</td></tr>',
  reviewBanner: () => '<div data-mock="finance-review-banner">Finance review banner</div>',
};
const pythonUIMock = {
  render: (page) => `<p>python-render:${page}</p>`,
  crumb: (page) => `python-crumb:${page}`,
  click: (action) => calls.push(`python-click:${action}`),
  input: (el) => calls.push(`python-input:${el?.id ?? ""}`),
  change: (el) => calls.push(`python-change:${el?.id ?? ""}`),
  keydown: (e) => calls.push(`python-keydown:${e?.key ?? ""}`),
  passport: () => '<section data-mock="python-passport">mock Python passport</section>',
};
const financeLab = createFinanceLabDefinition({
  lessonsUI: financeLessonsMock,
  renderWorkspace: () => '<p data-mock="finance-workspace">Finance workspace</p>',
});
const pythonLab = createPythonLabDefinition({ pythonUI: pythonUIMock });
const builtinRegistry = () => createLabRegistry([financeLab, pythonLab, ...PLANNED_LABS]);

const atlasFixture = defineLab({
  id: "atlas-fixture",
  name: "ATLAS (fixture)",
  description: "Synthetic test fixture, never registered in the application UI",
  icon: "code",
  status: "available",
  content: {
    version: 1,
    modules: () => [{ id: "web-foundations", title: "Web foundations" }],
    activities: () => [{ id: "first-page", moduleId: "web-foundations", title: "First page" }],
    skills: () => ["web.html.write"],
  },
  navigation: {
    homePage: "atlas-fixture",
    matchesPage: (page) => page === "atlas-fixture" || page.startsWith("atlas-fixture:"),
    ownsAction: (action) => typeof action === "string" && action.startsWith("atlas-"),
  },
  ui: {
    render: (page) => `<section data-fixture="atlas">atlas:${page}</section>`,
    activeNav: () => "lab",
    crumb: () => "ATLAS · Fixture",
    click: (action) => calls.push(`atlas-click:${action}`),
    input: (el) => calls.push(`atlas-input:${el?.id ?? ""}`),
    change: (el) => calls.push(`atlas-change:${el?.id ?? ""}`),
    keydown: (e) => calls.push(`atlas-keydown:${e?.key ?? ""}`),
    handlesSubmit: (form) => form?.id === "atlas-form",
    submit: (form) => calls.push(`atlas-submit:${form?.id ?? ""}`),
    passport: () => '<section data-mock="atlas-passport">ATLAS fixture passport</section>',
    reviewBanner: () => '<div data-mock="atlas-review-banner">ATLAS review banner</div>',
    describeSessionSlot: (slot) => (slot === "atlas:pending" ? "ATLAS · Pending lesson" : null),
  },
  progress: (data) => ({ attempts: data?.attempts?.length ?? 0, completedActivities: data?.done ?? 0 }),
  backup: {
    section: "atlas-fixture",
    nativeFormat: "skilltrail.atlas.fixture-backup",
    versions: [1],
    engine: "localStorage",
    capabilities: ["export", "preview", "merge", "restore"],
  },
});

test("contract validates lab metadata and optional capabilities without forcing one internal model", () => {
  assert.equal(LAB_CONTRACT_VERSION, 1);
  assert.throws(() => defineLab(null), /definition must be an object/);
  assert.throws(() => defineLab({ id: "Bad ID", name: "x", description: "x", icon: "code", status: "available" }), /stable lowercase slug/);
  assert.throws(() => defineLab({ id: "demo", name: "Demo", description: "Demo", icon: "code", status: "beta" }), /status must be/);
  assert.throws(() => defineLab({ id: "demo", name: "Demo", description: "Demo", icon: "code", status: "available" }), /content is required/);
  // A planned lab is accepted and frozen without requiring content or navigation.
  const planned = defineLab({ id: "future", name: "Future", description: "Later", icon: "lab", status: "planned" });
  assert.equal(planned.status, "planned");
  assert.equal(Object.isFrozen(planned), true);
  // Optional capabilities are still validated when present.
  assert.throws(
    () =>
      defineLab({
        id: "demo",
        name: "Demo",
        description: "Demo",
        icon: "code",
        status: "available",
        content: { version: 1, modules: () => [], activities: () => [], skills: () => [] },
        navigation: { homePage: "demo", matchesPage: () => false, ownsAction: () => false },
        ui: { render: () => "<p/>" },
        backup: { section: "demo", nativeFormat: "x", versions: [], engine: "localStorage" },
      }),
    /versions must be/,
  );
  assert.throws(() => validateBackupAdapter({ section: "Bad Section", nativeFormat: "x", versions: [1], engine: "idb" }), /section must be a stable slug/);
  assert.throws(() => validateBackupAdapter({ section: "demo", nativeFormat: "x", versions: [1], engine: "" }), /engine must name/);
});

test("registry preserves the built-in metadata order, statuses and uniqueness rules", () => {
  const registry = builtinRegistry();
  assert.equal(registry.contractVersion, 1);
  assert.deepEqual(
    registry.all().map((lab) => [lab.id, lab.status, lab.name]),
    [
      ["finance", "available", "Finance & Analytics"],
      ["python", "available", "Python Workspace"],
      ["seo-geo", "planned", "SEO & GEO"],
      ["paid-acquisition", "planned", "Paid Acquisition"],
      ["marketing-strategy", "planned", "Marketing Strategy"],
      ["web-development", "planned", "Web Development"],
      ["ai-engineering", "planned", "AI Engineering"],
      ["cmo-leadership", "planned", "CMO Leadership"],
    ],
  );
  assert.equal(registry.available().length, 2);
  assert.equal(registry.planned().length, 6);
  assert.equal(registry.get("finance").id, "finance");
  assert.equal(registry.get("atlas-fixture"), null, "test fixture is not registered in the app catalog");
  assert.equal(registry.at(0).id, "finance");
  assert.equal(registry.at(1).id, "python");
  assert.equal(registry.indexOf("python"), 1);
  assert.throws(() => createLabRegistry([financeLab, financeLab]), /duplicate lab id/);
  assert.throws(
    () =>
      createLabRegistry([
        financeLab,
        defineLab({
          ...financeLab,
          id: "other",
          name: "Other",
        }),
      ]),
    /duplicate home page/,
  );
});

test("Finance exposes content, navigation, progress, passport, reviews and pending labels through the contract", () => {
  const registry = builtinRegistry();
  const content = financeLab.content;
  assert.equal(content.version, 3);
  assert.equal(content.modules().length, CHAPTERS.length);
  assert.equal(content.activities().length, LESSONS.length);
  assert.ok(content.skills().includes("finance.paid-media-cac.apply"));
  assert.ok(content.activities().every((activity) => activity.id && activity.title && Array.isArray(activity.skills)));
  assert.equal(financeLab.navigation.homePage, "finance");
  for (const page of ["finance", "workspace", "review", "review-item:stat.centre|check|stats.centre.recall", "chapter:statistics", "lesson:stat.centre"]) {
    assert.equal(financeLab.navigation.matchesPage(page), true, page);
  }
  assert.equal(financeLab.navigation.matchesPage("python"), false);
  assert.equal(financeLab.navigation.ownsAction("l-lesson-stat.centre"), true);
  assert.equal(financeLab.navigation.ownsAction("py-run"), false);

  const workspace = registry.page("workspace");
  assert.equal(workspace.lab.id, "finance");
  assert.match(workspace.html, /Finance workspace/);
  assert.equal(workspace.activeNav, "lab");
  assert.equal(workspace.crumb, "Finance & Analytics · CAC");
  const review = registry.page("review");
  assert.equal(review.activeNav, "review");
  assert.equal(review.crumb, "finance-crumb:review");
  assert.match(review.html, /finance-render:review/);

  assert.deepEqual(financeProgress({ attempts: [{ mode: "train" }, { lessonId: "stat.centre", itemId: "check" }, { lessonId: "stat.centre", itemId: "check" }], helpEvents: [1, 2], notes: [1], games: [1] }), {
    attempts: 3,
    completedActivities: 2,
    helpEvents: 2,
    notes: 1,
    games: 1,
  });
  assert.deepEqual(registry.progressFor("finance", {}), { attempts: 0, completedActivities: 0, helpEvents: 0, notes: 0, games: 0 });
  const passport = registry.passportSections();
  assert.equal(passport[0].lab.id, "finance");
  assert.match(passport[0].html, /Finance & Analytics/);
  assert.match(passport[0].html, /mock Finance row/);
  assert.match(passport[0].html, /Evidence policy v2/);
  assert.match(registry.reviewBanners()[0].html, /Finance review banner/);
  assert.equal(financeLab.ui.handlesSubmit({ id: "item" }), true);
  assert.equal(financeLab.ui.handlesSubmit({ id: "quarterMonth" }), true);
  assert.equal(financeLab.ui.handlesSubmit({ id: "atlas-form" }), false);
});

test("Python exposes its own content, skills, backup metadata and progress without merging engines", () => {
  const registry = builtinRegistry();
  assert.equal(pythonLab.content.version, 1);
  assert.equal(pythonLab.content.modules().length, MODULES.length);
  assert.equal(pythonLab.content.activities().length, EXERCISES.length);
  assert.ok(pythonLab.content.skills().includes("python.arithmetic-operators.write"));
  assert.equal(pythonLab.navigation.homePage, "python");
  assert.equal(pythonLab.navigation.matchesPage("python"), true);
  assert.equal(pythonLab.navigation.matchesPage("python:py0.ctr"), true);
  assert.equal(pythonLab.navigation.matchesPage("finance"), false);
  assert.equal(pythonLab.navigation.ownsAction("py-run-py0.ctr"), true);
  assert.equal(pythonLab.navigation.ownsAction("l-overview"), false);

  const page = registry.page("python:projects");
  assert.equal(page.lab.id, "python");
  assert.match(page.html, /python-render:python:projects/);
  assert.equal(page.activeNav, "lab");
  assert.equal(page.crumb, "python-crumb:python:projects");
  assert.equal(pythonLab.backup.engine, "IndexedDB");
  const progress = pythonProgress({ exercises: { "py0.ctr": { revisions: [1, 2] } }, attempts: [{ exerciseId: "py0.ctr", ok: true }, { exerciseId: "py3.pd-load", ok: false }], help: [1], projects: { p: { files: { "main.py": { revisions: [1, 2, 3] }, "helpers.py": { revisions: [1] } } } } });
  assert.deepEqual(progress, { attempts: 2, completedActivities: 1, help: 1, projects: 1, revisions: 6 });
  assert.equal(registry.progressFor("python", {}).attempts, 0);
  const pythonPassport = registry.passportSections().find((entry) => entry.lab.id === "python");
  assert.match(pythonPassport.html, /mock Python passport/);
});

test("CP-013: labs declare non-destructive native backup adapters; global v1 format is unchanged", () => {
  const registry = builtinRegistry();
  const adapters = registry.backupAdapters();
  assert.deepEqual(
    adapters.map((adapter) => [adapter.labId, adapter.section, adapter.nativeFormat, adapter.versions, adapter.engine]),
    [
      ["finance", "finance", "skilltrail.academy.backup", [1], "localStorage"],
      ["python", "python", "skilltrail.python.backup", [1, 2], "IndexedDB"],
    ],
  );
  assert.deepEqual([...FINANCE_BACKUP_ADAPTER.capabilities], ["export", "preview", "merge", "restore"]);
  assert.deepEqual([...PYTHON_BACKUP_ADAPTER.versions], [1, 2]);
  assert.equal(GLOBAL_BACKUP_FORMAT, "skilltrail.academy.global-backup");
  assert.equal(GLOBAL_BACKUP_VERSION, 1);
  assert.throws(() => validateBackupAdapter({ ...PYTHON_BACKUP_ADAPTER, versions: [0] }), /positive integers/);
  assert.throws(() => validateBackupAdapter({ ...PYTHON_BACKUP_ADAPTER, capabilities: "export" }), /capabilities must be a list/);
});

test("UX-001: Finance slot labels distinguish Training, Deep work and lesson/review activities", () => {
  const centre = describeFinanceSessionSlot("ex:stat.centre/check");
  const confidence = describeFinanceSessionSlot("ex:stat.confidence/check");
  assert.equal(describeFinanceSessionSlot("train"), "Training");
  assert.equal(describeFinanceSessionSlot("pro"), "Deep work");
  assert.match(centre, new RegExp(lessonById["stat.centre"].title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(confidence, new RegExp(lessonById["stat.confidence"].title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.notEqual(centre, confidence);
  assert.notEqual(centre, "Deep work");
  assert.match(describeFinanceSessionSlot("rv:stat.centre/check@stats.centre.recall"), /^Review · /);
  assert.equal(describeFinanceSessionSlot("unknown-slot"), null);
  const registry = builtinRegistry();
  const labels = registry.describeSessionSlots(["pro", "ex:stat.centre/check", "ex:stat.confidence/check"]);
  assert.equal(labels.length, 3);
  assert.equal(new Set(labels).size, 3, "each restored activity has a distinct label");
  assert.equal(labels.filter((label) => label === "Deep work").length, 1);
});

test("registry refuses overlapping claims instead of silently picking the first lab", () => {
  const clone = (id) =>
    defineLab({
      ...atlasFixture,
      id,
      name: `ATLAS (${id})`,
      navigation: { ...atlasFixture.navigation, homePage: id },
      backup: { ...atlasFixture.backup, section: id },
    });
  const clashing = (extra) => createLabRegistry([financeLab, pythonLab, atlasFixture, extra]);

  // Backup sections are unique at registration time.
  assert.throws(
    () => clashing(defineLab({ ...atlasFixture, id: "atlas-backup", navigation: { ...atlasFixture.navigation, homePage: "atlas-backup" } })),
    /duplicate backup section atlas-fixture claimed by atlas-fixture and atlas-backup/,
  );

  // Pages, actions and forms are checked when resolved. Registration order
  // never decides between two claimants.
  const routeClash = clashing(clone("atlas-route"));
  assert.throws(() => routeClash.page("atlas-fixture:lesson:1"), /page "atlas-fixture:lesson:1" claimed by multiple labs: atlas-fixture, atlas-route/);
  assert.equal(routeClash.page("unowned"), null, "unrelated pages stay unaffected");
  assert.equal(routeClash.page("atlas-route:anything"), null, "the clone claims only atlas-fixture pages");

  const actionClash = clashing(clone("atlas-action"));
  assert.throws(() => actionClash.actionOwner("atlas-open"), /action "atlas-open" claimed by multiple labs: atlas-fixture, atlas-action/);
  assert.throws(() => actionClash.click("atlas-open"), /claimed by multiple labs/);
  assert.equal(actionClash.actionOwner("l-overview").id, "finance");
  assert.equal(actionClash.actionOwner("py-run-py0.ctr").id, "python");

  const formClash = clashing(clone("atlas-form"));
  assert.throws(() => formClash.submit({ id: "atlas-form" }), /form "atlas-form" claimed by multiple labs: atlas-fixture, atlas-form/);
  assert.equal(formClash.submit({ id: "item" }), true, "unrelated forms stay unaffected");
});

test("a synthetic third lab is integrated by registration only and never published by the built-in registry", () => {
  const registry = createLabRegistry([financeLab, pythonLab, atlasFixture, ...PLANNED_LABS]);
  assert.equal(registry.get("atlas-fixture").id, "atlas-fixture");
  assert.equal(builtinRegistry().get("atlas-fixture"), null);

  const page = registry.page("atlas-fixture:lesson:1");
  assert.equal(page.lab.id, "atlas-fixture");
  assert.match(page.html, /data-fixture="atlas"/);
  assert.equal(page.crumb, "ATLAS · Fixture");
  assert.equal(page.activeNav, "lab");
  assert.equal(registry.page("atlas-fixture:unknown")?.lab.id, "atlas-fixture");
  assert.equal(registry.page("unowned"), null);
  // Existing labs keep routing unchanged after adding the third descriptor.
  assert.equal(registry.page("chapter:statistics").lab.id, "finance");
  assert.equal(registry.page("python:py0.ctr").lab.id, "python");

  calls.length = 0;
  assert.equal(registry.click("atlas-open"), true);
  assert.equal(registry.click("l-overview"), true);
  assert.equal(registry.click("py-run-py0.ctr"), true);
  assert.equal(registry.click("mode-train"), false);
  assert.deepEqual(calls, ["atlas-click:atlas-open", "finance-click:l-overview", "python-click:py-run-py0.ctr"]);

  calls.length = 0;
  registry.dispatchInput({ id: "atlas-input" });
  registry.dispatchChange({ id: "atlas-change" });
  registry.dispatchKeydown({ key: "Enter" });
  assert.ok(calls.includes("atlas-input:atlas-input"));
  assert.ok(calls.includes("atlas-change:atlas-change"));
  assert.ok(calls.includes("atlas-keydown:Enter"));
  assert.equal(registry.submit({ id: "atlas-form" }), true);
  assert.ok(calls.includes("atlas-submit:atlas-form"));
  assert.equal(registry.submit({ id: "item" }), true);
  assert.equal(registry.submit({ id: "unowned" }), false);

  const passports = registry.passportSections();
  assert.deepEqual(passports.map((entry) => entry.lab.id), ["finance", "python", "atlas-fixture"]);
  assert.match(passports[2].html, /atlas-passport/);
  assert.deepEqual(registry.reviewBanners().map((entry) => entry.lab.id), ["finance", "atlas-fixture"]);
  assert.equal(registry.describeSessionSlot("atlas:pending"), "ATLAS · Pending lesson");
  assert.equal(registry.describeSessionSlot("pro"), "Deep work");
  assert.deepEqual(registry.progressFor("atlas-fixture", { attempts: [1, 2, 3], done: 2 }), { attempts: 3, completedActivities: 2 });
  assert.deepEqual(
    registry.backupAdapters().map((adapter) => adapter.section),
    ["finance", "python", "atlas-fixture"],
  );
});

test("ATLAS integrates by registration, exposes two modules of activities/projects, and declares its native backup and persistence UI", () => {
  const atlasUIMock = {
    render: (page) => `<section data-mock="atlas-ui">${page}</section>`,
    crumb: (page) => `atlas-crumb:${page}`,
    click: (action) => calls.push(`atlas-click:${action}`),
    input: (el) => calls.push(`atlas-input:${el?.id ?? ""}`),
    change: (el) => calls.push(`atlas-change:${el?.id ?? ""}`),
    keydown: (e) => calls.push(`atlas-keydown:${e?.key ?? ""}`),
    passport: () => '<section data-mock="atlas-passport">ATLAS prototype passport</section>',
  };
  const atlasLab = createAtlasLabDefinition({ atlasUI: atlasUIMock });
  assert.equal(atlasLab.id, "atlas");
  assert.equal(atlasLab.name, "ATLAS");
  assert.equal(atlasLab.status, "available");
  assert.equal(atlasLab.icon, "code");
  assert.equal(atlasLab.content.version, 2);
  assert.equal(atlasLab.content.modules().length, 2);
  assert.equal(atlasLab.content.modules()[0].id, "module0-foundations");
  assert.equal(atlasLab.content.modules()[0].availableActivities, 6);
  assert.equal(atlasLab.content.modules()[0].projectId, "atlas.company-page");
  assert.equal(atlasLab.content.modules()[1].id, "module1-layout-responsive");
  assert.equal(atlasLab.content.modules()[1].availableActivities, 6);
  assert.equal(atlasLab.content.modules()[1].projectId, "atlas.storefront-collection");
  const activities = atlasLab.content.activities();
  assert.equal(activities.length, 14);
  assert.equal(activities.filter((a) => a.kind === "activity").length, 12);
  assert.equal(activities.filter((a) => a.kind === "project").length, 2);
  assert.ok(activities.every((a) => a.id && a.title && a.version === 1 && a.skills.length >= 1));
  const skills = atlasLab.content.skills();
  assert.equal(skills.length, 18);
  assert.ok(skills.every((s) => /^web\.[a-z0-9-]+\.apply$/.test(s)));
  assert.ok(activities.every((a) => a.skills.every((s) => skills.includes(s))));
  assert.deepEqual(atlasLab.backup, {
    section: "atlas",
    nativeFormat: "skilltrail.atlas.backup",
    versions: [1, 2],
    currentVersion: 2,
    engine: "IndexedDB",
    capabilities: ["export", "preview", "merge", "restore"],
  }, "ATLAS declares its native backup descriptor including historical v1 import and current v2; global backup v1 remains a separate unchanged format");
  assert.deepEqual(Object.keys(atlasLab.ui).sort(), ["activeNav", "change", "click", "crumb", "describeSessionSlot", "input", "keydown", "passport", "render"].sort());

  const activatedPlanned = PLANNED_LABS.filter((lab) => lab.id !== "web-development");
  const registry = createLabRegistry([financeLab, pythonLab, atlasLab, ...activatedPlanned]);
  assert.deepEqual(registry.available().map((lab) => lab.id), ["finance", "python", "atlas"]);
  assert.deepEqual(registry.backupAdapters().map((adapter) => adapter.labId), ["finance", "python", "atlas"]);
  assert.equal(registry.get("web-development"), null, "the web-development placeholder is replaced by ATLAS only in the explicit local preview");
  assert.equal(atlasLab.navigation.homePage, "atlas");
  assert.equal(atlasLab.navigation.matchesPage("atlas"), true);
  assert.equal(atlasLab.navigation.matchesPage("atlas:work:atlas.html-document"), true);
  assert.equal(atlasLab.navigation.matchesPage("python"), false);
  assert.equal(atlasLab.navigation.ownsAction("atlas-open-atlas.html-document"), true);
  assert.equal(atlasLab.navigation.ownsAction("py-run-py0.ctr"), false);
  assert.equal(atlasLab.navigation.ownsAction("l-overview"), false);

  const page = registry.page("atlas:work:atlas.html-document");
  assert.equal(page.lab.id, "atlas");
  assert.match(page.html, /atlas-ui/);
  assert.equal(page.activeNav, "lab");
  assert.equal(page.crumb, "atlas-crumb:atlas:work:atlas.html-document");

  calls.length = 0;
  assert.equal(registry.click("atlas-open-atlas.html-document"), true);
  assert.equal(registry.click("l-overview"), true);
  assert.equal(registry.click("py-run-py0.ctr"), true);
  assert.deepEqual(calls, ["atlas-click:atlas-open-atlas.html-document", "finance-click:l-overview", "python-click:py-run-py0.ctr"]);
  assert.equal(registry.submit({ id: "atlas-form" }), false, "ATLAS has no form claim in the foundation slice");
  registry.dispatchInput({ id: "atlasHtml" });
  registry.dispatchKeydown({ key: "Enter" });
  assert.ok(calls.includes("atlas-input:atlasHtml"));
  assert.ok(calls.includes("atlas-keydown:Enter"));

  const passport = registry.passportSections().find((entry) => entry.lab.id === "atlas");
  assert.match(passport.html, /ATLAS prototype passport/);
  assert.equal(registry.describeSessionSlot("atlas:work:atlas.html-document"), "ATLAS · Structure of an HTML document");
  assert.equal(describeAtlasSessionSlot("atlas"), "ATLAS");
  assert.equal(describeAtlasSessionSlot("unknown"), null);
  assert.deepEqual(registry.progressFor("atlas", { attempts: [{ activityId: "a", passed: true }, { activityId: "a", passed: false }, { activityId: "b", passed: false }], helpEvents: [1], drafts: { a: {} } }), {
    attempts: 3,
    completedActivities: 1,
    helpEvents: 1,
    drafts: 1,
  });
  assert.deepEqual(atlasProgress({}), { attempts: 0, completedActivities: 0, helpEvents: 0, drafts: 0 });

  // Default (non-development) registration keeps Web Development planned and exposes no ATLAS route/action/evidence.
  const disabled = createLabRegistry([financeLab, pythonLab, ...PLANNED_LABS]);
  assert.deepEqual(disabled.available().map((lab) => lab.id), ["finance", "python"]);
  assert.equal(disabled.get("web-development").status, "planned");
  assert.equal(disabled.get("atlas"), null);
  assert.equal(disabled.page("atlas"), null);
  assert.equal(disabled.page("atlas:work:atlas.html-document"), null);
  assert.equal(disabled.actionOwner("atlas-open-atlas.html-document"), null);
  assert.equal(disabled.click("atlas-open-atlas.html-document"), false);
  assert.deepEqual(disabled.passportSections().map((entry) => entry.lab.id), ["finance", "python"]);
  assert.equal(disabled.describeSessionSlot("atlas:work:atlas.html-document"), "atlas:work:atlas.html-document");
});
