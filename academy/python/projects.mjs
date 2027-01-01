// Multi-file projects (Python storage format 2). A project is a small tree
// of text files with one explicit entry point:
//
//   project = { id, entry: "main.py", files: { "<path>": { type, head, revisions: [{ id, at, kind, content }] } }, updatedAt }
//
// Paths are validated strictly: relative, at most 3 segments, each made of
// [A-Za-z0-9_.-], no leading dot, no "..", no "/" at either end, and no two
// paths that differ only by letter case (they would collide on some
// systems). Types come from the name: .py → python (test_*.py or tests/… →
// test), .csv/.json/.txt/.html → data, .md → readme. Text only, bounded sizes.
// Saved .html files are text data for parsers and fixtures: they are never
// served as pages or executed in the workspace or the runner.

import { uuid } from "../ids.mjs";

export const PROJECT_LIMITS = Object.freeze({ files: 30, fileChars: 200_000, dataChars: 2_000_000, totalChars: 5_000_000, revisionsPerFile: 30, pathChars: 120 });
const SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,59}$/;
const KINDS = ["autosave", "run", "test", "reset", "import", "start", "restore"];
const DELETED_KEPT = 20;

export function checkPath(path) {
  if (typeof path !== "string" || !path || path.length > PROJECT_LIMITS.pathChars) return "the name is empty or too long";
  if (path.startsWith("/") || path.endsWith("/") || path.includes("\\")) return "use a relative path with / between folders";
  const parts = path.split("/");
  if (parts.length > 3) return "at most two folder levels";
  for (const p of parts) {
    if (p === "." || p === "..") return "“.” and “..” are not allowed";
    if (!SEGMENT.test(p)) return "letters, digits, _ - and . only (no space, no leading dot)";
  }
  if (!typeOf(path)) return "allowed types: .py, .csv, .json, .txt, .html, .md";
  if (path.endsWith(".py") && SHADOWING.has(parts[0].replace(/\.py$/, "").toLowerCase())) return `“${parts[0]}” would hide Python's own ${parts[0].replace(/\.py$/, "")} module: choose another name`;
  return null;
}

// A file named like a library module (pandas.py, csv.py…) would be imported
// instead of the library: a classic, confusing bug. Refused with a reason.
const SHADOWING = new Set("pandas numpy matplotlib scipy csv json math random statistics os sys re datetime time collections string typing pathlib io functools itertools decimal fractions unittest pytest test types copy abc enum logging urllib http email html xml zipfile shutil glob calendar locale operator dataclasses textwrap pprint warnings traceback inspect ast code site builtins js pyodide micropip".split(" "));

export function typeOf(path) {
  const name = path.split("/").at(-1);
  if (path.endsWith(".py")) return name.startsWith("test_") || path.startsWith("tests/") ? "test" : "python";
  if (/\.(csv|json|txt|html)$/.test(path)) return "data";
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
  if (p.deleted !== undefined) {
    if (!Array.isArray(p.deleted) || p.deleted.length > DELETED_KEPT) fail("deleted files");
    for (const d of p.deleted) {
      if (!d || checkPath(d.path) || typeof d.at !== "string" || !Number.isFinite(Date.parse(d.at)) || !d.file || d.file.type !== typeOf(d.path) || !Array.isArray(d.file.revisions) || !d.file.revisions.length || d.file.revisions.length > PROJECT_LIMITS.revisionsPerFile) fail("deleted file");
      for (const r of d.file.revisions) if (!r || typeof r.id !== "string" || typeof r.content !== "string" || r.content.length > maxChars(d.path) || !KINDS.includes(r.kind)) fail("deleted file revision");
      if (!d.file.revisions.some((r) => r.id === d.file.head)) fail("deleted file head");
    }
  }
  if (p.template !== undefined && (typeof p.template !== "string" || !/^[a-z0-9-]{1,40}$/.test(p.template))) fail("template");
  if (typeof p.entry !== "string" || !p.files[p.entry] || p.files[p.entry].type !== "python") fail("entry point must be a .py file of the project");
}

export const headOf = (f) => f.revisions.find((r) => r.id === f.head)?.content ?? "";

// Creates a project from { path: content } (content as given by the course).
export function newProject(id, entry, files, at, template = null) {
  const p = { id, entry, files: {}, updatedAt: at, ...(template ? { template } : {}) };
  for (const [path, content] of Object.entries(files)) {
    const r = { id: uuid(), at, kind: "start", content };
    p.files[path] = { type: typeOf(path), head: r.id, revisions: [r] };
  }
  validateProject(id, p);
  return p;
}

// The same text run or tested again is one version, with the date of the last
// time: copies of it would push the earlier versions out of the history.
const isRun = (kind) => kind === "run" || kind === "test";
export const sameRun = (head, text, kind) => Boolean(head) && isRun(head.kind) && isRun(kind) && (head.content ?? head.code) === text;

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
    if (sameRun(head, content, kind)) f.revisions.splice(f.revisions.indexOf(head), 1);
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

// Removing a file (after a confirmation in the UI) moves it, with its
// history, to the project's "deleted files": the last 20 can be restored.
export function deleteFile(p, path, at = new Date().toISOString()) {
  if (path === p.entry) return "the entry point cannot be deleted";
  if (!p.files[path]) return "no such file";
  (p.deleted ??= []).push({ path, at, file: p.files[path] });
  while (p.deleted.length > DELETED_KEPT) p.deleted.shift();
  delete p.files[path];
  p.updatedAt = at;
  return null;
}

export function restoreDeleted(p, index, at) {
  const d = p.deleted?.[index];
  if (!d) return "no such deleted file";
  if (Object.keys(p.files).some((x) => x.toLowerCase() === d.path.toLowerCase())) return `a file named ${d.path} already exists: rename or delete it first`;
  if (Object.keys(p.files).length >= PROJECT_LIMITS.files) return `at most ${PROJECT_LIMITS.files} files per project`;
  p.files[d.path] = d.file;
  p.deleted.splice(index, 1);
  p.updatedAt = at;
  return null;
}

export function setEntry(p, path) {
  if (!p.files[path] || p.files[path].type !== "python") return "the entry point must be a .py file that is not a test";
  p.entry = path;
  return null;
}

// Puts an older revision back on top (a new "restore" revision: nothing is lost).
export function restoreRevision(p, path, revisionId, at) {
  const r = p.files[path]?.revisions.find((x) => x.id === revisionId);
  if (!r) return "no such version";
  return saveFile(p, path, r.content, "restore", at);
}

// The files the runner receives for a run: the project's current heads only.
export function runFiles(p) {
  return Object.entries(p.files).map(([path, f]) => ({ path, text: headOf(f) }));
}
