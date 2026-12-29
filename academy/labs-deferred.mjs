// Lightweight laboratory descriptors registered at start-up. Their real UI and
// content modules are loaded with import() when the laboratory opens (or when a
// shell feature really needs its data). The contract and registry stay the same.
import { defineLab } from "./labs.mjs";
import { PY_MODULE_CATALOG, PY_EXERCISE_CATALOG } from "./python/content/catalog.mjs";
import { ATLAS_MODULE_CATALOG, ATLAS_WORK_ITEM_CATALOG, ATLAS_SKILL_CATALOG, ATLAS_JS_MODULE_CATALOG } from "./atlas/catalog.mjs";

export const PYTHON_BACKUP_ADAPTER = Object.freeze({
  section: "python",
  nativeFormat: "skilltrail.python.backup",
  versions: Object.freeze([1, 2]),
  engine: "IndexedDB",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

export const ATLAS_BACKUP_ADAPTER = Object.freeze({
  section: "atlas",
  nativeFormat: "skilltrail.atlas.backup",
  versions: Object.freeze([1, 2]),
  currentVersion: 2,
  engine: "IndexedDB",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

export function pythonProgress(data = {}) {
  const attempts = Array.isArray(data?.attempts) ? data.attempts : [];
  const passed = new Set(attempts.filter((a) => a?.ok && a.exerciseId).map((a) => a.exerciseId));
  const exercises = data?.exercises && typeof data.exercises === "object" ? data.exercises : {};
  const projects = data?.projects && typeof data.projects === "object" ? data.projects : {};
  const completed = new Set([...Object.keys(exercises), ...passed]);
  const revisions = Object.values(exercises).reduce((n, exercise) => n + (Array.isArray(exercise?.revisions) ? exercise.revisions.length : 0), 0);
  const projectRevisions = Object.values(projects).reduce(
    (n, project) => n + Object.values(project?.files ?? {}).reduce((m, file) => m + (Array.isArray(file?.revisions) ? file.revisions.length : 0), 0),
    0,
  );
  return {
    attempts: attempts.length,
    completedActivities: completed.size,
    help: Array.isArray(data?.help) ? data.help.length : 0,
    projects: Object.keys(projects).length,
    revisions: revisions + projectRevisions,
  };
}

export function atlasProgress(data = {}) {
  const attempts = Array.isArray(data?.attempts) ? data.attempts : [];
  const helpEvents = Array.isArray(data?.helpEvents) ? data.helpEvents : [];
  const drafts = data?.drafts && typeof data.drafts === "object" ? data.drafts : {};
  const passed = new Set(attempts.filter((a) => a?.passed && a.activityId).map((a) => a.activityId));
  return { attempts: attempts.length, completedActivities: passed.size, helpEvents: helpEvents.length, drafts: Object.keys(drafts).length };
}

export function createDeferredPythonLabDefinition({ ui }) {
  const moduleIdOf = Object.fromEntries(PY_MODULE_CATALOG.flatMap((m) => m.exercises.map((e) => [e.id, m.id])));
  return defineLab({
    id: "python",
    name: "Python Workspace",
    description: "Write and run real Python, from reading to writing",
    icon: "code",
    status: "available",
    content: {
      version: 1,
      modules: () => PY_MODULE_CATALOG.map((m) => ({ id: m.id, title: m.title, summary: m.summary ?? "", availableActivities: m.exercises.length })),
      activities: () => Object.values(PY_EXERCISE_CATALOG).map((e) => ({ id: e.id, moduleId: moduleIdOf[e.id], title: e.title, version: e.version ?? 1, kind: e.kind ?? "exercise", requires: [] })),
      skills: () => [],
    },
    navigation: {
      homePage: "python",
      matchesPage: (page) => page === "python" || page.startsWith("python:"),
      ownsAction: (action) => typeof action === "string" && action.startsWith("py-"),
    },
    ui: {
      render: (page) => ui.render?.(page) ?? null,
      activeNav: () => "lab",
      crumb: (page) => ui.crumb?.(page) ?? "Python workspace",
      click: (action) => ui.click?.(action),
      input: (el) => ui.input?.(el),
      change: (el) => ui.change?.(el),
      keydown: (event) => ui.keydown?.(event),
      passport: () => ui.passport?.() ?? "",
    },
    progress: pythonProgress,
    backup: PYTHON_BACKUP_ADAPTER,
  });
}

export function createDeferredAtlasLabDefinition({ ui }) {
  const jsItems = ATLAS_JS_MODULE_CATALOG.flatMap((m) => m.items.map((item) => ({ ...item, moduleId: m.id })));
  return defineLab({
    id: "atlas",
    name: "ATLAS",
    description: "Build real web interfaces with HTML, CSS and the browser",
    icon: "code",
    status: "available",
    content: {
      version: 2,
      modules: () => ATLAS_MODULE_CATALOG.map((m) => ({ id: m.id, title: m.title, summary: m.summary, availableActivities: m.activityIds.length, projectId: null })),
      activities: () => [...ATLAS_WORK_ITEM_CATALOG, ...jsItems].map((item) => ({ id: item.id, moduleId: item.moduleId, title: item.title, version: item.version, kind: item.kind, skills: [] })),
      skills: () => Object.keys(ATLAS_SKILL_CATALOG),
    },
    navigation: {
      homePage: "atlas",
      matchesPage: (page) => page === "atlas" || page.startsWith("atlas:"),
      ownsAction: (action) => typeof action === "string" && action.startsWith("atlas-"),
    },
    ui: {
      render: (page) => ui.render?.(page) ?? null,
      activeNav: () => "lab",
      crumb: (page) => ui.crumb?.(page) ?? "ATLAS",
      click: (action) => ui.click?.(action),
      input: (el) => ui.input?.(el),
      change: (el) => ui.change?.(el),
      keydown: (event) => ui.keydown?.(event),
      passport: () => ui.passport?.() ?? "",
      describeSessionSlot: (slot) => ui.describeSessionSlot?.(slot) ?? null,
    },
    progress: atlasProgress,
    backup: ATLAS_BACKUP_ADAPTER,
  });
}
