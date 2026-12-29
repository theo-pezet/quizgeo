// Shared read-only check for the Python tab-only session draft. The summary,
// the lightweight status and the opened workspace must agree on whether the
// draft is still uncovered or already matches confirmed storage.
export const PY_SESSION_DRAFT_KEY = "skilltrail.python.draft";

export function readPythonSessionDraft(storage = globalThis.sessionStorage) {
  try {
    const d = JSON.parse(storage?.getItem(PY_SESSION_DRAFT_KEY) ?? "null");
    return d && typeof d === "object" && typeof d.text === "string" ? d : null;
  } catch {
    return null;
  }
}

export function pythonDraftCovered(store, d) {
  if (!store || !d) return false;
  try {
    if (d.project && typeof d.path === "string") {
      const project = store.project(d.project);
      const file = project?.files?.[d.path];
      const head = file?.revisions?.find((revision) => revision.id === file.head);
      return head?.content === d.text;
    }
    if (typeof d.exercise === "string") return store.code(d.exercise) === d.text;
  } catch {}
  return false;
}

export function pendingPythonSessionDraft(storage, store) {
  const d = readPythonSessionDraft(storage);
  if (!d) return null;
  if (store && pythonDraftCovered(store, d)) return null;
  if (d.exercise) return { exercise: String(d.exercise) };
  if (d.project) return { project: String(d.project), path: typeof d.path === "string" ? d.path : null };
  return null;
}

export function hasUncoveredPythonSessionDraft(storage, store) {
  const d = readPythonSessionDraft(storage);
  return Boolean(d && !pythonDraftCovered(store, d));
}
