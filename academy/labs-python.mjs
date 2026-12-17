// Python Workspace adapter for the common laboratory contract (CP-012).
// The workspace keeps its own storage engine, runner isolation, evaluation
// policy and UI module; this descriptor exposes metadata, navigation and
// optional contributions to the shell without merging either implementation.

import { defineLab } from "./labs.mjs";
import { MODULES, EXERCISES } from "./python/content/index.mjs";
import { PYTHON_SKILLS } from "./python/skills.mjs";

export const PYTHON_CONTENT_VERSION = 1;

export const PYTHON_BACKUP_ADAPTER = Object.freeze({
  section: "python",
  nativeFormat: "skilltrail.python.backup",
  versions: Object.freeze([1, 2]),
  engine: "IndexedDB",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

// Pure progress summary over the native Python workspace document. It reads
// stored facts only and never recomputes evidence or policy verdicts.
export function pythonProgress(data = {}) {
  const attempts = Array.isArray(data?.attempts) ? data.attempts : [];
  const passed = new Set(attempts.filter((a) => a?.ok && a.exerciseId).map((a) => a.exerciseId));
  const exercises = data?.exercises && typeof data.exercises === "object" ? data.exercises : {};
  const projects = data?.projects && typeof data.projects === "object" ? data.projects : {};
  const completed = new Set([...Object.keys(exercises), ...passed]);
  const revisions = Object.values(exercises).reduce((n, exercise) => n + (Array.isArray(exercise?.revisions) ? exercise.revisions.length : 0), 0);
  const projectRevisions = Object.values(projects).reduce(
    (n, project) =>
      n +
      Object.values(project?.files ?? {}).reduce((m, file) => m + (Array.isArray(file?.revisions) ? file.revisions.length : 0), 0),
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

export function createPythonLabDefinition({ pythonUI }) {
  if (!pythonUI || typeof pythonUI.render !== "function" || typeof pythonUI.click !== "function")
    throw Error("Python lab requires a Python UI adapter.");
  return defineLab({
    id: "python",
    name: "Python Workspace",
    description: "Write and run real Python, from reading to writing",
    icon: "code",
    status: "available",
    content: {
      version: PYTHON_CONTENT_VERSION,
      modules: () =>
        MODULES.map((module) => ({
          id: module.id,
          title: module.title,
          summary: module.summary,
          availableActivities: module.exercises.length,
        })),
      activities: () =>
        EXERCISES.map((exercise) => ({
          id: exercise.id,
          moduleId: exercise.module,
          title: exercise.title,
          version: exercise.version,
          kind: exercise.kind,
          requires: [...(exercise.requires ?? [])],
        })),
      skills: () => Object.keys(PYTHON_SKILLS),
    },
    navigation: {
      homePage: "python",
      matchesPage: (page) => page === "python" || page.startsWith("python:"),
      ownsAction: (action) => typeof action === "string" && action.startsWith("py-"),
    },
    ui: {
      render: (page) => pythonUI.render(page),
      activeNav: () => "lab",
      crumb: (page) => pythonUI.crumb(page),
      click: (action) => pythonUI.click(action),
      input: (el) => pythonUI.input(el),
      change: (el) => pythonUI.change(el),
      keydown: (event) => pythonUI.keydown(event),
      passport: () => pythonUI.passport() ?? "",
    },
    progress: pythonProgress,
    backup: PYTHON_BACKUP_ADAPTER,
  });
}
