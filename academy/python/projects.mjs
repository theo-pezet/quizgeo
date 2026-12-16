// Multi-file projects (Python storage format 2). A project is a small tree
// of text files with one explicit entry point:
//
//   project = { id, entry: "main.py", files: { "<path>": { type, head, revisions: [{ id, at, kind, content }] } }, updatedAt }
//
// Paths are validated strictly: relative, at most 3 segments, each made of
// [A-Za-z0-9_.-], no leading dot, no "..", no "/" at either end, and no two
// paths that differ only by letter case (they would collide on some
// systems). Types come from the name: .py → python (test_*.py or tests/… →
// test), .csv/.json/.txt → data, .md → readme. Text only, bounded sizes.

import { uuid } from "../ids.mjs";

export const PROJECT_LIMITS = Object.freeze({ files: 30, fileChars: 200_000, dataChars: 2_000_000, totalChars: 5_000_000, revisionsPerFile: 30, pathChars: 120 });
const SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,59}$/;
const KINDS = ["autosave", "run", "test", "reset", "import", "start"];

export function checkPath(path) {
  if (typeof path !== "string" || !path || path.length > PROJECT_LIMITS.pathChars) return "the name is empty or too long";
  if (path.startsWith("/") || path.endsWith("/") || path.includes("\\")) return "use a relative path with / between folders";
  const parts = path.split("/");
  if (parts.length > 3) return "at most two folder levels";
  for (const p of parts) {
    if (p === "." || p === "..") return "“.” and “..” are not allowed";
    if (!SEGMENT.test(p)) return "letters, digits, _ - and . only (no space, no leading dot)";
  }
  if (!typeOf(path)) return "allowed types: .py, .csv, .json, .txt, .md";
  return null;
}

export function typeOf(path) {
  const name = path.split("/").at(-1);
  if (path.endsWith(".py")) return name.startsWith("test_") || path.startsWith("tests/") ? "test" : "python";
  if (/\.(csv|json|txt)$/.test(path)) return "data";
  if (path.endsWith(".md")) return "readme";
  return null;
}

const maxChars = (path) => (typeOf(path) === "data" ? PROJECT_LIMITS.dataChars : PROJECT_LIMITS.fileChars);

// Throws with a precise reason; used by the store's validate().
export function validateProject(id, p) {
  const fail = (why) => {
    throw Error(`Invalid project ${id}: ${why}`);
  };
  if (!p || typeof p !== "object" || typeof p.files !== "object" || p.files === null || Array.isArray(p.files)) fail("format");
  const paths = Object.keys(p.files);
  if (paths.length < 1 || paths.length > PROJECT_LIMITS.files) fail("number of files");
  const lower = new Set();
  let total = 0;
  for (const path of paths) {
    const bad = checkPath(path);
    if (bad) fail(`${path}: ${bad}`);
    if (lower.has(path.toLowerCase())) fail(`${path}: another file has the same name with other capitals`);
    lower.add(path.toLowerCase());
    const f = p.files[path];
    if (!f || f.type !== typeOf(path) || !Array.isArray(f.revisions) || !f.revisions.length || f.revisions.length > PROJECT_LIMITS.revisionsPerFile) fail(`${path}: revisions`);
    const ids = new Set();
    for (const r of f.revisions) {
      if (!r || typeof r.id !== "string" || ids.has(r.id) || typeof r.at !== "string" || !Number.isFinite(Date.parse(r.at)) || typeof r.content !== "string" || r.content.length > maxChars(path) || !KINDS.includes(r.kind)) fail(`${path}: revision`);
      ids.add(r.id);
    }
    if (!ids.has(f.head)) fail(`${path}: head`);
    total += f.revisions.find((r) => r.id === f.head).content.length;
  }
  if (total > PROJECT_LIMITS.totalChars) fail("total size");
  if (typeof p.entry !== "string" || !p.files[p.entry] || p.files[p.entry].type !== "python") fail("entry point must be a .py file of the project");
}

export const headOf = (f) => f.revisions.find((r) => r.id === f.head)?.content ?? "";

// Creates a project from { path: content } (content as given by the course).
export function newProject(id, entry, files, at) {
  const p = { id, entry, files: {}, updatedAt: at };
  for (const [path, content] of Object.entries(files)) {
    const r = { id: uuid(), at, kind: "start", content };
    p.files[path] = { type: typeOf(path), head: r.id, revisions: [r] };
  }
  validateProject(id, p);
  return p;
}

// Saves one file (same autosave rule as single-file exercises: a recent
// autosave is replaced, other kinds are kept). Returns null or a reason.
export function saveFile(p, path, content, kind, at, mergeMs = 120_000) {
  const bad = checkPath(path);
  if (bad) return bad;
  if (content.length > maxChars(path)) return "this file is too large";
  let f = p.files[path];
  if (!f) {
    if (Object.keys(p.files).length >= PROJECT_LIMITS.files) return `at most ${PROJECT_LIMITS.files} files per project`;
    if (Object.keys(p.files).some((x) => x.toLowerCase() === path.toLowerCase())) return "another file has the same name with other capitals";
    f = p.files[path] = { type: typeOf(path), head: null, revisions: [] };
  }
  const head = f.revisions.find((r) => r.id === f.head);
  if (head && head.content === content && kind === "autosave") return null;
  if (head && head.kind === "autosave" && kind === "autosave" && Date.parse(at) - Date.parse(head.at) < mergeMs) {
    head.content = content;
    head.at = at;
  } else {
    const r = { id: uuid(), at, kind, content };
    f.revisions.push(r);
    f.head = r.id;
    while (f.revisions.length > PROJECT_LIMITS.revisionsPerFile) {
      const i = f.revisions.findIndex((x) => x.id !== f.head && x.kind !== "start");
      if (i < 0) break;
      f.revisions.splice(i, 1);
    }
  }
  p.updatedAt = at;
  const total = Object.values(p.files).reduce((t, x) => t + headOf(x).length, 0);
  if (total > PROJECT_LIMITS.totalChars) return "the project is too large";
  return null;
}

// Removing a file keeps nothing of it: asked with a confirmation in the UI.
export function deleteFile(p, path) {
  if (path === p.entry) return "the entry point cannot be deleted";
  if (!p.files[path]) return "no such file";
  delete p.files[path];
  return null;
}

// The files the runner receives for a run: the project's current heads only.
export function runFiles(p) {
  return Object.entries(p.files).map(([path, f]) => ({ path, text: headOf(f) }));
}
