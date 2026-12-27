// ATLAS Module 12: a small Git (atlas-git@1), simulated in memory.
//
// The learner writes commands, one per line. Nothing is executed: this file
// reads each line and changes a plain object. No file, no network, no shell.
// git-real.test.mjs plays the same commands in the real Git and compares the
// folder, the staging area, the branches, the commits and the exit codes.
//
// A repository: { files, index, commits, branches, head, remote, tracking, upstream, merging, reverting }
// files, index and trees are { path: text }. head is a branch name.
// settings, { global, local }, is there only on a new computer (setup.newComputer)
// or after a git config. Without it, the computer is ready: DEFAULTS.

export const GIT_LIMITS = Object.freeze({ lines: 80, lineChars: 400, files: 30, fileChars: 4000, commits: 80, outputLines: 400 });

const own = (o, k) => Object.hasOwn(o, k);
const sorted = (o) => Object.keys(o).sort();
const copy = (o) => ({ ...o });

class GitError extends Error {
  constructor(message, code = 1) { super(message); this.code = code; }
}
const fail = (message, code = 1) => { throw new GitError(message, code); };
const fatal = (message) => fail("fatal: " + message, 128);

// ---- Lines ----------------------------------------------------------------

const linesOf = (text) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));
const joined = (lines) => (lines.length ? lines.join("\n") + "\n" : "");

// Longest common lines: [[i, j], …].
function common(a, b) {
  const t = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) out.push([i++, j++]);
    else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  return out;
}
// Changed blocks: [from, to[ of a replaced by [from2, to2[ of b.
function changes(a, b) {
  const out = [];
  let i = 0, j = 0;
  for (const [x, y] of [...common(a, b), [a.length, b.length]]) {
    if (x > i || y > j) out.push([i, x, j, y]);
    [i, j] = [x + 1, y + 1];
  }
  return out;
}

export function diffLines(path, before, after) {
  const a = linesOf(before ?? ""), b = linesOf(after ?? "");
  const out = [`diff --git a/${path} b/${path}`];
  if (before === null) out.push("new file");
  if (after === null) out.push("deleted file");
  out.push(before === null ? "--- /dev/null" : `--- a/${path}`, after === null ? "+++ /dev/null" : `+++ b/${path}`);
  const blocks = changes(a, b);
  for (let k = 0; k < blocks.length; ) {
    let last = k;
    while (last + 1 < blocks.length && blocks[last + 1][0] - blocks[last][1] <= 6) last++;
    const [from, to] = [Math.max(0, blocks[k][0] - 3), Math.min(a.length, blocks[last][1] + 3)];
    const from2 = blocks[k][2] - (blocks[k][0] - from), to2 = blocks[last][3] + (to - blocks[last][1]);
    const span = (s, e) => (e - s === 1 ? `${s + 1}` : `${e === s ? s : s + 1},${e - s}`);
    out.push(`@@ -${span(from, to)} +${span(from2, to2)} @@`);
    let i = from;
    for (; k <= last; k++) {
      const [x, y, x2, y2] = blocks[k];
      for (; i < x; i++) out.push(" " + a[i]);
      for (; i < y; i++) out.push("-" + a[i]);
      for (let j = x2; j < y2; j++) out.push("+" + b[j]);
    }
    for (; i < to; i++) out.push(" " + a[i]);
  }
  return out;
}

// Three texts into one. Changes that touch or are side by side are a conflict.
export function mergeText(base, ours, theirs, label) {
  const [o, a, b] = [base, ours, theirs].map(linesOf);
  const sides = [changes(o, a), changes(o, b)];
  const out = [];
  let conflict = false, at = 0;
  const shift = [0, 0]; // place in a side = place in the base + shift
  while (sides[0].length || sides[1].length) {
    const start = Math.min(sides[0][0]?.[0] ?? Infinity, sides[1][0]?.[0] ?? Infinity);
    let end = start;
    const took = [[], []];
    for (let grew = true; grew; ) {
      grew = false;
      for (const s of [0, 1]) while (sides[s].length && sides[s][0][0] <= end) {
        const block = sides[s].shift();
        took[s].push(block);
        end = Math.max(end, block[1]);
        grew = true;
      }
    }
    out.push(...o.slice(at, start));
    const text = [a, b].map((side, s) => {
      const from = start + shift[s];
      for (const [x, y, x2, y2] of took[s]) shift[s] += y2 - x2 - (y - x);
      return side.slice(from, end + shift[s]);
    });
    if (!took[1].length) out.push(...text[0]);
    else if (!took[0].length || text[0].join("\n") === text[1].join("\n") && text[0].length === text[1].length) out.push(...text[1]);
    else {
      conflict = true;
      const [x, y] = text, before = [], after = [];
      while (x.length && y.length && x[0] === y[0]) { before.push(x.shift()); y.shift(); }
      while (x.length && y.length && x.at(-1) === y.at(-1)) { after.unshift(x.pop()); y.pop(); }
      out.push(...before, "<<<<<<< HEAD", ...x, "=======", ...y, `>>>>>>> ${label}`, ...after);
    }
    at = end;
  }
  out.push(...o.slice(at));
  return { text: joined(out), conflict };
}

// ---- Repository -------------------------------------------------------------

function hash(text) {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193) >>> 0;
    b = (Math.imul(b ^ a, 0x5bd1e995) + i) >>> 0;
  }
  return ((a ^ (b >>> 7)) >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}
function store(repo, { parents, message, tree, author = "You" }) {
  if (Object.keys(repo.commits).length >= GIT_LIMITS.commits) fail("This exercise accepts 80 commits at most.");
  const n = Object.keys(repo.commits).length;
  let id = hash(JSON.stringify([parents, message, sorted(tree).map((p) => [p, tree[p]]), author, n]));
  while (own(repo.commits, id) || /^\d+$/.test(id)) id = hash(id + "x");
  repo.commits[id] = { id, parents, message, tree: copy(tree), author, n };
  return id;
}
const tip = (repo) => repo.branches[repo.head] ?? null;
const headTree = (repo) => (tip(repo) ? repo.commits[tip(repo)].tree : {});
function ancestors(repo, id) {
  const seen = new Set(), todo = id ? [id] : [];
  while (todo.length) { const c = todo.pop(); if (!seen.has(c)) { seen.add(c); todo.push(...repo.commits[c].parents); } }
  return seen;
}
export const history = (repo, id = tip(repo)) => [...ancestors(repo, id)].map((c) => repo.commits[c]).sort((a, b) => b.n - a.n);

const NEW = () => ({ files: {}, index: null, commits: {}, branches: {}, head: "main", remote: null, tracking: {}, upstream: {}, merging: null, conflicts: [] });
// setup: { files, history: [{ message, files, author, branch, remoteOnly }] }.
// Each step gives the files that change (null removes one). setup.play: commands
// already played when the exercise opens.
export function openRepository({ files = {}, commits = null, remote = false, head = "main", newComputer = false } = {}) {
  const repo = NEW();
  if (newComputer) repo.settings = { global: {}, local: {} };
  if (commits) {
    repo.index = {};
    for (const step of commits) {
      const branch = step.branch ?? "main";
      const target = step.colleague ? repo.remote : repo.branches;
      if (!own(target, branch)) target[branch] = target[step.from ?? "main"] ?? null;
      const parent = target[branch];
      const tree = parent ? copy(repo.commits[parent].tree) : {};
      for (const [path, text] of Object.entries(step.files)) if (text === null) delete tree[path]; else tree[path] = text;
      target[branch] = store(repo, { parents: parent ? [parent] : [], message: step.message, tree, author: step.author });
      if (remote && !step.colleague && (step.pushed ?? true)) {
        repo.remote ??= {};
        repo.remote[branch] = repo.tracking[branch] = target[branch];
        repo.upstream[branch] = branch;
      }
    }
    if (remote) repo.remote ??= {};
    repo.head = head;
    repo.index = copy(headTree(repo));
    repo.files = copy(headTree(repo));
  }
  for (const [path, text] of Object.entries(files)) if (text === null) delete repo.files[path]; else repo.files[path] = text;
  return repo;
}

function commitish(repo, name) {
  const m = /^(.+?)((?:~\d*|\^)*)$/.exec(name);
  let id = null;
  if (m) {
    const [, base] = m;
    if (base === "HEAD") id = tip(repo);
    else if (own(repo.branches, base)) id = repo.branches[base];
    else if (base.startsWith("origin/") && own(repo.tracking, base.slice(7))) id = repo.tracking[base.slice(7)];
    else if (/^[0-9a-f]{4,40}$/.test(base)) { const found = Object.keys(repo.commits).filter((c) => c.startsWith(base) || base.startsWith(c)); if (found.length === 1) id = found[0]; }
    for (const [, step, n] of m[2].matchAll(/([~^])(\d*)/g)) for (let i = step === "~" ? Number(n || 1) : 1; i > 0 && id; i--) id = repo.commits[id].parents[0] ?? null;
  }
  return id;
}

// ---- .gitignore ---------------------------------------------------------------

// * and ? in a name, without a regular expression: the time stays short even
// for a rule full of stars.
export function fits(glob, name) {
  let g = 0, n = 0, star = -1, from = 0;
  while (n < name.length) {
    if (glob[g] === "*") { star = g++; from = n; }
    else if (g < glob.length && (glob[g] === "?" || glob[g] === name[n])) { g++; n++; }
    else if (star >= 0) { g = star + 1; n = ++from; }
    else return false;
  }
  while (glob[g] === "*") g++;
  return g === glob.length;
}
// The same for a path: ** stands for any number of folders.
function fitsPath(glob, path) {
  let ends = new Set([0]);
  for (const part of glob) {
    const next = new Set();
    for (const at of ends) {
      if (part === "**") for (let i = at; i <= path.length; i++) next.add(i);
      else if (at < path.length && fits(part, path[at])) next.add(at + 1);
    }
    ends = next;
  }
  return ends.has(path.length);
}
// The last rule that fits wins, and nothing comes back from an ignored folder.
function ignores(repo, path, isFolder = false) {
  const rules = linesOf(repo.files[".gitignore"] ?? "").map((l) => l.replace(/\s+$/, "")).filter((l) => l && !l.startsWith("#")).map((l) => {
    const back = l.startsWith("!"), rest = back ? l.slice(1) : l, folder = rest.endsWith("/"), rule = folder ? rest.slice(0, -1) : rest;
    return { back, folder, whole: rule.includes("/"), rule, parts: rule.replace(/^\//, "").split("/") };
  });
  const parts = path.split("/");
  return parts.some((name, i) => {
    const inside = i < parts.length - 1 || isFolder;
    return rules.reduce((is, rule) => ((!rule.folder || inside) && (rule.whole ? fitsPath(rule.parts, parts.slice(0, i + 1)) : fits(rule.rule, name)) ? !rule.back : is), false);
  });
}

// ---- What is different ---------------------------------------------------------

const differ = (from, to) => [...new Set([...Object.keys(from), ...Object.keys(to)])].sort().filter((p) => from[p] !== to[p]).map((path) => ({ path, kind: !own(from, path) ? "new" : !own(to, path) ? "deleted" : "modified" }));
export function state(repo) {
  const index = repo.index ?? {};
  const conflicts = repo.conflicts;
  const tracked = Object.fromEntries(Object.entries(repo.files).filter(([p]) => own(index, p)));
  return {
    staged: differ(headTree(repo), index).filter(({ path }) => !conflicts.includes(path)),
    changed: differ(index, tracked).filter(({ path }) => !conflicts.includes(path)),
    untracked: sorted(repo.files).filter((p) => !own(index, p) && !ignores(repo, p)),
    conflicts: [...conflicts],
    clean: false,
  };
}
const dirty = (repo) => { const s = state(repo); return s.staged.length || s.changed.length || s.conflicts.length; };

// Work that would be lost by going from one tree to another. A file missing
// from the folder, or an ignored one, does not stop Git.
function collisions(repo, from, to) {
  const lost = [], covered = [];
  for (const { path } of differ(from, to)) {
    const staged = repo.index[path], here = repo.files[path];
    if (staged === undefined) {
      if (own(from, path) && own(to, path)) lost.push(path);
      else if (here !== undefined && !ignores(repo, path)) covered.push(path);
    } else if (staged !== to[path] && (staged !== from[path] || (here !== undefined && here !== staged))) lost.push(path);
  }
  return { lost, covered };
}
// Goes to another commit and keeps local changes when nothing collides.
function checkout(repo, target, doing) {
  const from = headTree(repo), to = target ? repo.commits[target].tree : {};
  const { lost, covered } = collisions(repo, from, to);
  if (lost.length) fail([`error: Your local changes to the following files would be overwritten by ${doing}:`, ...lost.map((p) => "\t" + p), doing === "merge" ? "Please commit your changes or stash them before you merge." : "Please commit your changes or stash them before you switch branches.", "Aborting"].join("\n"));
  if (covered.length) fail([`error: The following untracked working tree files would be overwritten by ${doing}:`, ...covered.map((p) => "\t" + p), "Please move or remove them before you " + (doing === "merge" ? "merge." : "switch branches."), "Aborting"].join("\n"));
  for (const { path } of differ(from, to)) {
    if (own(to, path) && repo.index[path] === to[path]) continue; // already staged: the folder is left alone
    if (own(to, path)) repo.files[path] = repo.index[path] = to[path];
    else { delete repo.files[path]; delete repo.index[path]; }
  }
}

const treeBefore = (repo, c) => (c.parents[0] ? repo.commits[c.parents[0]].tree : {});
function counted(before, after) {
  let plus = 0, minus = 0;
  for (const [x, y, x2, y2] of changes(linesOf(before ?? ""), linesOf(after ?? ""))) { minus += y - x; plus += y2 - x2; }
  return { plus, minus };
}
const summary = (repo, id) => { const c = repo.commits[id], before = treeBefore(repo, c); return totals(differ(before, c.tree), before, c.tree); };
function totals(files, from, to) {
  let plus = 0, minus = 0;
  for (const { path } of files) { const n = counted(from[path], to[path]); plus += n.plus; minus += n.minus; }
  const s = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  return ` ${s(files.length, "file")} changed${plus || !minus ? `, ${s(plus, "insertion")}(+)` : ""}${minus || !plus ? `, ${s(minus, "deletion")}(-)` : ""}`;
}

// ---- Commands --------------------------------------------------------------------

const NOT_HERE = (what) => fail(`${what} is not part of this course.`, 129);
const KINDS = { new: "new file:   ", modified: "modified:   ", deleted: "deleted:    " };

function matching(repo, spec, candidates) {
  const clean = spec.replace(/^\.\//, "").replace(/\/$/, "");
  if (clean === "." || clean === "") return candidates;
  return candidates.filter((p) => p === clean || p.startsWith(clean + "/") || (/[*?]/.test(clean) && fits(clean, p)));
}
const needPaths = (paths, usage) => { if (!paths.length) fatal(usage); };
// The commits that changed some files, as `git log -- file` follows them: a
// merge counts when its result differs from every parent; when it took a file
// as it was on one side, only that side is followed.
function fileHistory(repo, id, specs) {
  const shown = new Set(), seen = new Set(), todo = [id];
  while (todo.length) {
    const c = todo.pop();
    if (seen.has(c)) continue;
    seen.add(c);
    const { parents, tree } = repo.commits[c];
    const touched = (before) => { const paths = differ(before, tree).map((d) => d.path); return specs.some((spec) => matching(repo, spec, paths).length); };
    const same = parents.find((p) => !touched(repo.commits[p].tree));
    if (same) todo.push(same);
    else { if (parents.length || touched({})) shown.add(c); todo.push(...parents); }
  }
  return shown;
}
// The common start of two branches: main...x in a diff.
const forkOf = (repo, a, b) => { const mine = ancestors(repo, a); return history(repo, b).find((c) => mine.has(c.id))?.id ?? null; };
// Changes between two trees: in full, counted, or only the names.
const LOOKS = { "--stat": 1, "--name-only": 1 };
function shown(list, from, to, seen) {
  if (seen["--name-only"]) return list.map((d) => d.path);
  if (!seen["--stat"]) return list.flatMap(({ path }) => diffLines(path, from[path] ?? null, to[path] ?? null));
  if (!list.length) return [];
  const wide = Math.max(...list.map((d) => d.path.length)), rows = list.map(({ path }) => ({ path, ...counted(from[path], to[path]) })), most = Math.max(...rows.map((r) => r.plus + r.minus));
  const bar = (n) => (most > 50 && n ? Math.max(1, Math.round((n * 50) / most)) : n);
  return [...rows.map((r) => ` ${r.path.padEnd(wide)} | ${String(r.plus + r.minus).padStart(String(most).length)} ${"+".repeat(bar(r.plus))}${"-".repeat(bar(r.minus))}`.trimEnd()), totals(list, from, to)];
}
// "M a.txt": the work not yet in a commit, which follows you to another branch.
const LETTER = { new: "A", modified: "M", deleted: "D" };
const inHand = (repo) => { const s = state(repo), rows = {}; for (const { path, kind } of [...s.changed, ...s.staged]) rows[path] = LETTER[kind]; return Object.keys(rows).sort().map((p) => `${rows[p]}\t${p}`); };
function unstaged(repo, out) {
  const list = state(repo).changed.map((d) => `${LETTER[d.kind]}\t${d.path}`);
  if (list.length) out.push("Unstaged changes after reset:", ...list);
}
const compareRemote = (repo) => {
  const name = repo.upstream[repo.head];
  if (!name || !own(repo.tracking, name)) return null;
  const [mine, theirs] = [ancestors(repo, tip(repo)), ancestors(repo, repo.tracking[name])];
  return { name, ahead: [...mine].filter((c) => !theirs.has(c)).length, behind: [...theirs].filter((c) => !mine.has(c)).length };
};
const plural = (n) => `${n} commit${n === 1 ? "" : "s"}`;

function whereItStands(repo, out) {
  const r = tip(repo) && compareRemote(repo);
  if (r) out.push(r.ahead && r.behind ? `Your branch and 'origin/${r.name}' have diverged,\nand have ${r.ahead} and ${r.behind} different commits each, respectively.` : r.ahead ? `Your branch is ahead of 'origin/${r.name}' by ${plural(r.ahead)}.\n  (use "git push" to publish your local commits)` : r.behind ? `Your branch is behind 'origin/${r.name}' by ${plural(r.behind)}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)` : `Your branch is up to date with 'origin/${r.name}'.`);
}
function endMerge(repo) { repo.merging = null; repo.conflicts = []; }
// Applies the difference between two trees on HEAD. Used by merge, pull and revert.
function apply(repo, base, theirs, label, out) {
  const ours = headTree(repo), result = copy(ours), conflicts = [], texts = {}, sides = {};
  for (const path of [...new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])].sort()) {
    const [o, a, b] = [base[path], ours[path], theirs[path]];
    if (a === b || b === o) continue;
    if (a === o) { if (b === undefined) delete result[path]; else result[path] = b; continue; }
    if (a === undefined || b === undefined) {
      conflicts.push(path);
      sides[path] = a === undefined ? "DU" : "UD";
      texts[path] = a ?? b;
      out.push(`CONFLICT (modify/delete): ${path} deleted in ${a === undefined ? "HEAD" : label} and modified in ${a === undefined ? label : "HEAD"}.  Version ${a === undefined ? label : "HEAD"} of ${path} left in tree.`);
      continue;
    }
    out.push(`Auto-merging ${path}`);
    const merged = mergeText(o ?? "", a, b, label);
    if (merged.conflict) {
      conflicts.push(path);
      texts[path] = merged.text;
      sides[path] = o === undefined ? "AA" : "UU";
      out.push(`CONFLICT (${o === undefined ? "add/add" : "content"}): Merge conflict in ${path}`);
    } else result[path] = merged.text;
  }
  return { result, conflicts, texts, sides };
}
function land(repo, { result, conflicts, texts, sides }) {
  const from = headTree(repo);
  for (const { path } of differ(from, { ...result, ...texts })) {
    const wanted = own(texts, path) ? texts[path] : result[path];
    if (wanted === undefined) { delete repo.files[path]; delete repo.index[path]; }
    else { repo.files[path] = wanted; repo.index[path] = own(texts, path) ? from[path] ?? wanted : wanted; }
  }
  repo.conflicts = conflicts;
  repo.sides = sides;
}
function guard(repo, plan, doing) {
  const from = headTree(repo), { lost, covered } = collisions(repo, from, { ...plan.result, ...plan.texts });
  if (differ(from, repo.index).length) fail(`error: Your local changes to the following files would be overwritten by ${doing}:\n  ${differ(from, repo.index).map((d) => d.path).join(" ")}`, 2);
  if (lost.length) fail([`error: Your local changes to the following files would be overwritten by ${doing}:`, ...lost.map((p) => "\t" + p), `Please commit your changes or stash them before you ${doing}.`, "Aborting"].join("\n"), doing === "merge" ? 2 : 1);
  if (covered.length) fail([`error: The following untracked working tree files would be overwritten by ${doing}:`, ...covered.map((p) => "\t" + p), `Please move or remove them before you ${doing}.`, "Aborting"].join("\n"), doing === "merge" ? 2 : 1);
}
// `apart`: --no-ff, always a commit of merge. `only`: --ff-only, never one.
function mergeInto(repo, id, label, message, out, { apart = false, only = false } = {}) {
  const mine = tip(repo);
  if (ancestors(repo, mine).has(id)) return out.push("Already up to date.");
  const ahead = ancestors(repo, id).has(mine);
  if (only && !ahead) fatal("Not possible to fast-forward, aborting.\nhint: Both sides have commits of their own: merge without --ff-only.");
  if (ahead && !apart) {
    checkout(repo, id, "merge");
    repo.branches[repo.head] = id;
    return out.push(`Updating ${mine}..${id}`, "Fast-forward", ...differ(repo.commits[mine].tree, repo.commits[id].tree).map((d) => ` ${d.path}`));
  }
  const theirs = ancestors(repo, id);
  const base = history(repo, mine).find((c) => theirs.has(c.id));
  if (!base) fatal("refusing to merge unrelated histories");
  const author = signer(repo);
  const notes = [], plan = apply(repo, base.tree, repo.commits[id].tree, label, notes);
  guard(repo, plan, "merge");
  out.push(...notes);
  land(repo, plan);
  repo.merging = { kind: "merge", parents: [mine, id], message };
  if (plan.conflicts.length) fail("Automatic merge failed; fix conflicts and then commit the result.");
  repo.branches[repo.head] = store(repo, { parents: [mine, id], message, tree: repo.index, author });
  endMerge(repo);
  out.push("Merge made by the 'ort' strategy.", summary(repo, tip(repo)));
}

// ---- Settings (git config) ----------------------------------------------------------

const DEFAULTS = Object.freeze({ "user.name": "You", "user.email": "you@example.com", "init.defaultbranch": "main", "pull.rebase": "false" });
const settingsOf = (repo) => repo.settings ?? { global: DEFAULTS, local: {} };
export const setting = (repo, key) => { const { global, local } = settingsOf(repo), k = key.toLowerCase(); return own(local, k) ? local[k] : own(global, k) ? global[k] : undefined; };
// The name that goes in a commit. Without one, Git refuses to write it.
function signer(repo) {
  const name = setting(repo, "user.name")?.trim(), email = setting(repo, "user.email")?.trim();
  if (!name || !email) fatal(`Author identity unknown\n\n*** Please tell me who you are.\n\nRun\n\n  git config --global user.email "you@example.com"\n  git config --global user.name "Your Name"\n\nto set your account's default identity.\n(${name ? "The email" : email ? "The name" : "The name and the email"} ${name || email ? "is" : "are"} missing.)`);
  return repo.settings ? `${name} <${email}>` : "You";
}

const flags = (args, known) => {
  const seen = {}, rest = [];
  let paths = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (paths || !a.startsWith("-") || a === "-") { rest.push(a); continue; }
    if (a === "--") { paths = true; seen["--"] = rest.length; continue; }
    const rule = known[a];
    if (rule === undefined && own(known, "-" + a)) fail(`Two dashes here: -${a}`, 129);
    // -m"Text" is -m "Text": the shell takes the quotes away and glues the two.
    if (rule === undefined && known[a.slice(0, 2)] === "value") {
      if (a === "-ma") fail("The message comes right after the m: write -am, not -ma.", 129);
      seen[a.slice(0, 2)] = a.slice(2);
      continue;
    }
    if (rule === undefined) return NOT_HERE(a);
    if (rule === "value") { if (args[++i] === undefined) fail(`error: switch \`${a.replace(/^-+/, "")}' requires a value`, 129); seen[a] = args[i]; } else seen[a] = true;
  }
  return { seen, rest };
};

const GIT = {
  init(repo, args, out) {
    if (args.length) NOT_HERE(args[0]);
    if (repo.index) return out.push("Reinitialized existing Git repository");
    const wanted = setting(repo, "init.defaultBranch");
    if (wanted !== undefined) validName(wanted);
    else out.push("hint: Using 'master' as the name for the initial branch. This default branch name", "hint: is subject to change. To choose the name for all your new repositories:", "hint:   git config --global init.defaultBranch <name>");
    repo.head = wanted ?? "master";
    repo.index = {};
    out.push("Initialized empty Git repository");
  },
  config(repo, args, out) {
    const { seen, rest } = flags(args, { "--global": 1, "--local": 1, "--list": 1, "-l": 1, "--unset": 1 });
    if (seen["--global"] && seen["--local"]) fail("error: only one config file at a time", 129);
    if (seen["--local"] && !repo.index) fatal("--local can only be used inside a git repository");
    const now = settingsOf(repo);
    if (seen["--list"] || seen["-l"]) {
      if (rest.length) fail("error: wrong number of arguments, should be 0", 129);
      for (const place of seen["--global"] ? ["global"] : seen["--local"] ? ["local"] : ["global", "local"]) for (const k of sorted(now[place])) out.push(`${k}=${now[place][k]}`);
      return;
    }
    if (!rest.length || rest.length > 3) fail(`Write a name and a value: git config --global user.name "Your Name"${rest.length > 3 ? "\nA value of several words goes between quotes." : ""}`, 129);
    const [name, value] = rest, key = name.toLowerCase(), place = seen["--global"] ? "global" : "local";
    if (!name.includes(".")) fail(`error: key does not contain a section: ${name}`);
    if (/\..*\./.test(name)) NOT_HERE(`The setting ${name}`);
    if (!/^[a-z0-9-]+\.[a-z][a-z0-9-]*$/.test(key)) fail(`error: invalid key: ${name}`);
    if (value === undefined && !seen["--unset"]) {
      const found = seen["--global"] || seen["--local"] ? (own(now[place], key) ? now[place][key] : undefined) : setting(repo, key);
      if (found === undefined) fail(""); // Git says nothing here either
      return out.push(found);
    }
    if (place === "local" && !repo.index) fatal("not in a git directory\nWith --global, the setting is for all the repositories of this computer.");
    if (seen["--unset"]) { if (!own(now[place], key)) fail("", 5); } else if (value.length > 200 || (!own(now[place], key) && Object.keys(now[place]).length >= 20)) fail("There is no more room in this exercise.");
    repo.settings = { global: copy(now.global), local: copy(now.local) };
    if (seen["--unset"]) delete repo.settings[place][key];
    else repo.settings[place][key] = value;
  },
  status(repo, args, out) {
    const { seen } = flags(args, { "-s": 1, "--short": 1 });
    const s = state(repo);
    // A folder where nothing is followed yet is one line: css/
    const untracked = [...new Set(s.untracked.map((p) => {
      const parts = p.split("/").slice(0, -1);
      for (let i = 1; i <= parts.length; i++) { const folder = parts.slice(0, i).join("/") + "/"; if (!Object.keys(repo.index).some((q) => q.startsWith(folder)) && !s.conflicts.some((q) => q.startsWith(folder))) return folder; }
      return p;
    }))];
    if (seen["-s"] || seen["--short"]) {
      const code = LETTER, rows = {};
      for (const { path, kind } of s.staged) rows[path] = code[kind] + " ";
      for (const { path, kind } of s.changed) rows[path] = (rows[path]?.[0] ?? " ") + code[kind];
      for (const path of s.conflicts) rows[path] = repo.sides?.[path] ?? "UU";
      out.push(...Object.keys(rows).sort().map((p) => `${rows[p]} ${p}`), ...untracked.map((p) => `?? ${p}`));
      return;
    }
    out.push(`On branch ${repo.head}`);
    whereItStands(repo, out);
    if (!tip(repo)) out.push("", "No commits yet");
    if (repo.merging?.kind === "revert") out.push("", "You are currently reverting a commit.", s.conflicts.length ? '  (fix conflicts and run "git revert --continue")' : '  (all conflicts fixed: run "git revert --continue")', '  (use "git revert --abort" to stop)');
    else if (repo.merging) out.push("", ...(s.conflicts.length ? ["You have unmerged paths.", '  (fix conflicts and run "git commit")', '  (use "git merge --abort" to stop)'] : ["All conflicts fixed but you are still merging.", '  (use "git commit" to conclude merge)']));
    if (s.staged.length) out.push("", "Changes to be committed:", '  (use "git restore --staged <file>..." to unstage)', ...s.staged.map((d) => `\t${KINDS[d.kind]}${d.path}`));
    if (s.conflicts.length) out.push("", "Unmerged paths:", '  (use "git add <file>..." to mark resolution)', ...s.conflicts.map((p) => `\t${{ UD: "deleted by them: ", DU: "deleted by us:   ", AA: "both added:      " }[repo.sides?.[p]] ?? "both modified:   "}${p}`));
    if (s.changed.length) out.push("", "Changes not staged for commit:", '  (use "git add <file>..." to update what will be committed)', '  (use "git restore <file>..." to discard changes in working directory)', ...s.changed.map((d) => `\t${KINDS[d.kind]}${d.path}`));
    if (s.untracked.length) out.push("", "Untracked files:", '  (use "git add <file>..." to include in what will be committed)', ...untracked.map((p) => `\t${p}`));
    if (!s.staged.length && (!repo.merging || s.changed.length || s.conflicts.length)) out.push("", s.changed.length || s.conflicts.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : s.untracked.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : tip(repo) ? "nothing to commit, working tree clean" : 'nothing to commit (create/copy files and use "git add" to track)');
  },
  add(repo, args, out) {
    const { seen, rest } = flags(args, { "-A": 1, "--all": 1 });
    if (seen["-A"] || seen["--all"]) rest.push(".");
    if (!rest.length) return out.push("Nothing specified, nothing added.", "hint: Maybe you wanted to say 'git add .'?");
    const all = [...new Set([...Object.keys(repo.files), ...Object.keys(repo.index), ...repo.conflicts])].sort();
    const plan = [], refused = [];
    for (const spec of rest) {
      const hit = matching(repo, spec, all);
      if (!hit.length && ![".", "./"].includes(spec)) fatal(`pathspec '${spec}' did not match any files`);
      const free = hit.filter((p) => own(repo.index, p) || repo.conflicts.includes(p) || !ignores(repo, p));
      const name = spec.replace(/^\.\//, "").replace(/\/$/, ""), folder = hit.some((p) => p.startsWith(name + "/"));
      if (name !== "." && (folder ? ignores(repo, name, true) : !free.length && hit.length)) refused.push(spec);
      plan.push(...free);
    }
    for (const path of new Set(plan)) {
      if (own(repo.files, path)) repo.index[path] = repo.files[path];
      else delete repo.index[path];
      repo.conflicts = repo.conflicts.filter((p) => p !== path);
    }
    if (refused.length) fail(["The following paths are ignored by one of your .gitignore files:", ...refused, "hint: Use -f if you really want to add them."].join("\n"));
  },
  commit(repo, args, out) {
    const { seen, rest } = flags(args.flatMap((a) => (a === "-am" ? ["-a", "-m"] : /^-am./.test(a) && a !== "-amend" ? ["-a", "-m" + a.slice(3)] : a.startsWith("--message=") ? ["-m", a.slice(10)] : [a])), { "-m": "value", "--message": "value", "-a": 1, "--all": 1, "--no-edit": 1 });
    if (rest.length) fail(`error: pathspec '${rest[0]}' did not match any file(s) known to git\n${seen["-m"] === undefined && seen["--message"] === undefined ? 'The message comes after -m: git commit -m "What changed"' : "Write the message between quotes."}`);
    if (repo.conflicts.length && !(seen["-a"] || seen["--all"])) fail(["error: Committing is not possible because you have unmerged files.", "hint: Fix them up in the work tree, and then use 'git add/rm <file>'", ...repo.conflicts.map((p) => `U\t${p}`), "fatal: Exiting because of an unresolved conflict."].join("\n"), 128);
    const author = signer(repo);
    const before = [repo.index, repo.conflicts];
    const giveUp = (text) => { [repo.index, repo.conflicts] = before; fail(text); };
    if (seen["-a"] || seen["--all"]) {
      repo.index = copy(repo.index);
      for (const p of [...Object.keys(repo.index), ...repo.conflicts]) if (own(repo.files, p)) repo.index[p] = repo.files[p]; else delete repo.index[p];
      repo.conflicts = [];
    }
    const message = (seen["-m"] ?? seen["--message"] ?? repo.merging?.message ?? null)?.trim() ?? null;
    if (message === null && differ(headTree(repo), repo.index).length) giveUp("Git would now open a text editor for the message. Here, write it in the command: git commit -m \"What you did\"");
    if (!differ(headTree(repo), repo.index).length && repo.merging?.kind !== "merge") {
      const text = [];
      GIT.status(repo, [], text);
      giveUp(text.join("\n"));
    }
    if (!message) giveUp("Aborting commit due to empty commit message.");
    const first = !tip(repo);
    const parents = repo.merging?.kind === "merge" ? repo.merging.parents : first ? [] : [tip(repo)];
    repo.branches[repo.head] = store(repo, { parents, message, tree: repo.index, author });
    endMerge(repo);
    out.push(`[${repo.head}${first ? " (root-commit)" : ""} ${tip(repo)}] ${message.split("\n")[0]}`, ...(parents.length > 1 ? [] : [summary(repo, tip(repo))]));
  },
  log(repo, args, out) {
    let count = Infinity;
    const { seen, rest } = flags(args.filter((a) => { const m = /^(?:-n?|--max-count=)(\d+)$/.exec(a); if (m) count = Number(m[1]); return !m; }), { "--oneline": 1, "--all": 1, "--graph": 1, "--decorate": 1, "-n": "value", "-p": 1, ...LOOKS });
    if (seen["-n"]) count = Number(seen["-n"]);
    if (!tip(repo)) fatal(`your current branch '${repo.head}' does not have any commits yet`);
    let list = seen["--all"] ? [...new Set([...Object.values(repo.branches), ...Object.values(repo.tracking)].flatMap((id) => [...ancestors(repo, id)]))].map((id) => repo.commits[id]).sort((a, b) => b.n - a.n) : history(repo);
    const specs = [];
    let from = tip(repo);
    for (const [i, name] of rest.entries()) {
      const before = i < (seen["--"] ?? Infinity), range = before && /^(.*[^.])?\.\.([^.].*)?$/.exec(name);
      if (range && (range[1] || range[2])) {
        // main..x: what x has and main has not.
        const [a, b] = [range[1] ?? "HEAD", range[2] ?? "HEAD"].map((n) => commitish(repo, n) ?? fatal(`ambiguous argument '${name}': unknown revision or path not in the working tree.`));
        const known = ancestors(repo, a);
        from = b;
        list = history(repo, b).filter((c) => !known.has(c.id));
        continue;
      }
      const id = before ? commitish(repo, name) : null;
      if (id) list = history(repo, (from = id));
      else {
        const known = matching(repo, name, [...new Set([...Object.keys(repo.files), ...Object.keys(repo.index)])]);
        if (!known.length && seen["--"] === undefined) fatal(`ambiguous argument '${name}': unknown revision or path not in the working tree.`);
        specs.push(name);
      }
    }
    if (specs.length) {
      const tips = seen["--all"] ? [...Object.values(repo.branches), ...Object.values(repo.tracking)] : [from];
      const kept = new Set(tips.flatMap((id) => [...fileHistory(repo, id, specs)]));
      list = list.filter((c) => kept.has(c.id));
    }
    const about = (d) => !specs.length || specs.some((spec) => matching(repo, spec, [d.path]).length);
    for (const c of list.slice(0, count)) {
      if (seen["--oneline"]) out.push(`${c.id}${names(repo, c.id)} ${c.message.split("\n")[0]}`);
      else out.push(`commit ${c.id}${names(repo, c.id)}`, ...(c.parents.length > 1 ? [`Merge: ${c.parents.join(" ")}`] : []), `Author: ${c.author}`, "", ...c.message.split("\n").map((l) => "    " + l), "");
      if ((seen["-p"] || seen["--stat"] || seen["--name-only"]) && c.parents.length < 2) { const before = treeBefore(repo, c); out.push(...shown(differ(before, c.tree).filter(about), before, c.tree, seen), ...(seen["--oneline"] ? [] : [""])); }
    }
  },
  show(repo, args, out) {
    const { seen, rest } = flags(args, LOOKS);
    const name = (seen["--"] === 0 ? null : rest.shift()) ?? "HEAD", file = /^([^:]+):(.+)$/.exec(name);
    const id = commitish(repo, file ? file[1] : name);
    if (!id) fatal(`ambiguous argument '${name}': unknown revision or path not in the working tree.`);
    const c = repo.commits[id], before = treeBefore(repo, c);
    if (file) { if (!own(c.tree, file[2])) fatal(`path '${file[2]}' does not exist in '${file[1]}'`); return out.push(...linesOf(c.tree[file[2]])); }
    const list = differ(before, c.tree).filter((d) => !rest.length || rest.some((spec) => matching(repo, spec, [d.path]).length));
    if (rest.length && !list.length) return; // this commit left these files alone
    out.push(`commit ${c.id}${names(repo, c.id)}`, ...(c.parents.length > 1 ? [`Merge: ${c.parents.join(" ")}`] : []), `Author: ${c.author}`, "", ...c.message.split("\n").map((l) => "    " + l), "");
    if (c.parents.length < 2 || seen["--stat"]) out.push(...shown(list, before, c.tree, seen));
  },
  diff(repo, args, out) {
    const { seen, rest } = flags(args, { "--staged": 1, "--cached": 1, ...LOOKS });
    const ids = [];
    // Before --, names of commits only; without --, a name may also be a file.
    for (let before = seen["--"] ?? Infinity; rest.length && ids.length < 2 && before > 0; before--) {
      const range = /^(.*?[^.])?(\.\.\.?)([^.].*)?$/.exec(rest[0]);
      if (range && (range[1] || range[3])) {
        const [a, b] = [range[1] ?? "HEAD", range[3] ?? "HEAD"].map((n) => commitish(repo, n) ?? fatal(`bad revision '${rest[0]}'`));
        ids.push(range[2] === "..." ? (forkOf(repo, a, b) ?? fatal(`${rest[0]}: no merge base`)) : a, b);
        rest.shift();
        continue;
      }
      const id = commitish(repo, rest[0]);
      if (!id && seen["--"] !== undefined) fatal(`bad revision '${rest[0]}'`);
      if (!id || (seen["--"] === undefined && own(repo.files, rest[0]))) break;
      ids.push(id);
      rest.shift();
    }
    const tracked = Object.fromEntries(Object.entries(repo.files).filter(([p]) => own(repo.index, p)));
    const staged = seen["--staged"] || seen["--cached"];
    const from = ids.length ? repo.commits[ids[0]].tree : staged ? headTree(repo) : repo.index;
    const to = ids.length === 2 ? repo.commits[ids[1]].tree : staged ? repo.index : tracked;
    let list = differ(from, to);
    if (seen["--"] === undefined) for (const spec of rest) if (!matching(repo, spec, [...Object.keys(from), ...Object.keys(to), ...Object.keys(repo.files)]).length) fatal(`ambiguous argument '${spec}': unknown revision or path not in the working tree.`);
    if (rest.length) list = list.filter((d) => rest.some((spec) => matching(repo, spec, [d.path]).length));
    out.push(...shown(list, from, to, seen));
  },
  restore(repo, args, out) {
    const { seen, rest } = flags(args.flatMap((a) => (a.startsWith("--source=") ? ["--source", a.slice(9)] : [a])), { "--staged": 1, "-S": 1, "--worktree": 1, "-W": 1, "--source": "value", "-s": "value" });
    needPaths(rest, "you must specify path(s) to restore");
    const staged = Boolean(seen["--staged"] || seen["-S"]), work = Boolean(seen["--worktree"] || seen["-W"]) || !staged;
    const name = seen["--source"] ?? seen["-s"];
    const id = name ? commitish(repo, name) ?? fatal(`could not resolve ${name}`) : null;
    const source = id ? repo.commits[id].tree : staged ? headTree(repo) : repo.index;
    const known = [...new Set([...Object.keys(source), ...Object.keys(repo.index)])].sort();
    const hits = rest.map((spec) => { const hit = matching(repo, spec, known); if (!hit.length) fail(`error: pathspec '${spec}' did not match any file(s) known to git`); return hit; }).flat();
    const unmerged = hits.filter((p) => repo.conflicts.includes(p));
    if (work && !staged && !id && unmerged.length) fail(unmerged.map((p) => `error: path '${p}' is unmerged`).join("\n"));
    for (const p of hits) {
      if (work) { if (own(source, p)) repo.files[p] = source[p]; else delete repo.files[p]; }
      if (staged) { if (own(source, p)) repo.index[p] = source[p]; else delete repo.index[p]; repo.conflicts = repo.conflicts.filter((x) => x !== p); }
    }
  },
  reset(repo, args, out) {
    const { seen, rest } = flags(args, { "--soft": 1, "--mixed": 1, "--hard": 1 });
    const id = rest.length && seen["--"] !== 0 ? commitish(repo, rest[0]) : null;
    const paths = id ? rest.slice(1) : rest;
    if (paths.length) {
      if (seen["--soft"] || seen["--hard"]) {
        const unknown = seen["--"] === undefined && paths.find((spec) => spec !== "." && !matching(repo, spec, Object.keys(repo.files)).length);
        fatal(unknown ? `ambiguous argument '${unknown}': unknown revision or path not in the working tree.` : "Cannot do hard reset with paths.");
      }
      const source = id ? repo.commits[id].tree : headTree(repo);
      for (const spec of paths) {
        const hit = matching(repo, spec, [...new Set([...Object.keys(source), ...Object.keys(repo.index)])]);
        if (seen["--"] === undefined && spec !== "." && !matching(repo, spec, Object.keys(repo.files)).length) fatal(`ambiguous argument '${spec}': unknown revision or path not in the working tree.`);
        for (const p of hit) { if (own(source, p)) repo.index[p] = source[p]; else delete repo.index[p]; repo.conflicts = repo.conflicts.filter((x) => x !== p); }
      }
      return unstaged(repo, out);
    }
    const target = id ?? tip(repo);
    if (!target) { if (!seen["--soft"]) repo.index = {}; return; }
    if (seen["--soft"] && (repo.merging?.kind === "merge" || repo.conflicts.length)) fatal("Cannot do a soft reset in the middle of a merge.");
    const to = repo.commits[target].tree;
    if (seen["--hard"]) {
      for (const p of new Set([...Object.keys(headTree(repo)), ...Object.keys(repo.index), ...repo.conflicts])) if (!own(to, p)) delete repo.files[p];
      Object.assign(repo.files, to);
    }
    if (!seen["--soft"]) repo.index = copy(to);
    repo.branches[repo.head] = target;
    endMerge(repo);
    if (!seen["--hard"] && !seen["--soft"]) unstaged(repo, out);
    if (seen["--hard"]) out.push(`HEAD is now at ${target} ${repo.commits[target].message.split("\n")[0]}`);
  },
  revert(repo, args, out) {
    const { seen, rest } = flags(args, { "--no-edit": 1, "--abort": 1, "--continue": 1 });
    if (seen["--abort"]) { if (repo.merging?.kind !== "revert") fail("error: no cherry-pick or revert in progress", 128); return abort(repo); }
    if (seen["--continue"]) return GIT.commit(repo, [], out);
    needPaths(rest, "write the id of the commit to undo, for example git revert HEAD");
    const id = commitish(repo, rest[0]);
    if (!id) fatal(`bad revision '${rest[0]}'`);
    if (repo.merging) fail("error: a merge or a revert is already in progress", 128);
    const c = repo.commits[id];
    if (c.parents.length > 1) fail(`error: commit ${id} is a merge but no -m option was given.`, 1);
    const notes = [], plan = apply(repo, c.tree, c.parents[0] ? repo.commits[c.parents[0]].tree : {}, `parent of ${id} (${c.message.split("\n")[0]})`, notes);
    guard(repo, plan, "revert");
    out.push(...notes);
    const title = c.message.split("\n")[0], again = /^Revert "(?!Revert ")(.+)"$/.exec(title);
    const message = `${again ? `Reapply "${again[1]}"` : `Revert "${title}"`}\n\nThis reverts commit ${id}.`;
    land(repo, plan);
    if (plan.conflicts.length) { repo.merging = { kind: "revert", message }; fail(`error: could not revert ${id}... ${c.message.split("\n")[0]}\nhint: after resolving the conflicts, mark them with "git add <file>", then run "git revert --continue".`); }
    if (!differ(headTree(repo), repo.index).length) fail("nothing to commit, working tree clean");
    repo.branches[repo.head] = store(repo, { parents: [tip(repo)], message, tree: repo.index, author: signer(repo) });
    out.push(`[${repo.head} ${tip(repo)}] ${message.split("\n")[0]}`, summary(repo, tip(repo)));
  },
  branch(repo, args, out) {
    const { seen, rest } = flags(args, { "-d": 1, "--delete": 1, "-D": 1, "-a": 1, "--all": 1, "-r": 1 });
    if (seen["-d"] || seen["--delete"] || seen["-D"]) {
      needPaths(rest, "branch name required");
      for (const name of rest) {
        if (!own(repo.branches, name)) fail(`error: branch '${name}' not found`);
        if (name === repo.head) fail(`error: cannot delete branch '${name}' used by worktree`);
        const up = repo.upstream[name], against = up && own(repo.tracking, up) ? repo.tracking[up] : tip(repo);
        if (!seen["-D"] && !ancestors(repo, against).has(repo.branches[name])) fail(`error: the branch '${name}' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D ${name}'`);
        out.push(`Deleted branch ${name} (was ${repo.branches[name]}).`);
        delete repo.branches[name];
        delete repo.upstream[name];
      }
      return;
    }
    if (rest.length) return create(repo, rest[0], rest[1]);
    if (!seen["-r"]) out.push(...[...new Set([...Object.keys(repo.branches), ...(tip(repo) ? [repo.head] : [])])].sort().map((b) => (b === repo.head ? "* " : "  ") + b));
    if (seen["-a"] || seen["--all"] || seen["-r"]) out.push(...sorted(repo.tracking).map((b) => `  ${seen["-r"] ? "" : "remotes/"}origin/${b}`));
  },
  switch(repo, args, out) {
    const { seen, rest } = flags(args, { "-c": "value", "--create": "value", "-": 1 });
    const fresh = seen["-c"] ?? seen["--create"];
    if (repo.merging) fatal(`cannot switch branch while ${repo.merging.kind === "merge" ? "merging" : "reverting"}`);
    if (fresh !== undefined) return start(repo, fresh, rest[0], out);
    needPaths(rest, "missing branch or commit argument");
    return go(repo, rest[0], out);
  },
  checkout(repo, args, out) {
    const { seen, rest } = flags(args, { "-b": "value" });
    if (seen["-b"] !== undefined) return start(repo, seen["-b"], rest[0], out);
    if (seen["--"] === 0) return GIT.restore(repo, rest, out);
    needPaths(rest, "you must specify a branch");
    if (!own(repo.branches, rest[0]) && !own(repo.tracking, rest[0]) && matching(repo, rest[0], Object.keys(repo.index)).length) return GIT.restore(repo, rest, out);
    if (repo.conflicts.length) fail("error: you need to resolve your current index first");
    return go(repo, rest[0], out);
  },
  merge(repo, args, out) {
    const { seen, rest } = flags(args, { "--abort": 1, "--no-edit": 1, "--continue": 1, "-m": "value", "--no-ff": 1, "--ff": 1, "--ff-only": 1 });
    if (seen["--abort"]) { if (repo.merging?.kind !== "merge") fatal("There is no merge to abort (MERGE_HEAD missing)."); return abort(repo); }
    if (seen["--continue"]) { if (repo.merging?.kind !== "merge") fatal("There is no merge in progress (MERGE_HEAD missing)."); return GIT.commit(repo, [], out); }
    needPaths(rest, "No commit specified and merge.defaultToUpstream not set.");
    if (repo.conflicts.length || repo.merging?.kind === "merge") fail(repo.conflicts.length ? "error: Merging is not possible because you have unmerged files." : "fatal: You have not concluded your merge (MERGE_HEAD exists).", 128);
    const id = commitish(repo, rest[0]);
    if (!id) fail(`merge: ${rest[0]} - not something we can merge`);
    const kind = own(repo.branches, rest[0]) ? "branch" : rest[0].startsWith("origin/") ? "remote-tracking branch" : "commit";
    mergeInto(repo, id, rest[0], seen["-m"] ?? `Merge ${kind} '${rest[0]}'${repo.head === "main" ? "" : ` into ${repo.head}`}`, out, { apart: seen["--no-ff"], only: seen["--ff-only"] });
  },
  rm(repo, args, out) {
    const { seen, rest } = flags(args, { "--cached": 1 });
    needPaths(rest, "No pathspec was given. Which files should I remove?");
    const hits = rest.map((spec) => { const hit = matching(repo, spec, [...new Set([...Object.keys(repo.index), ...repo.conflicts])].sort()); if (!hit.length) fatal(`pathspec '${spec}' did not match any files`); return hit; }).flat();
    const head = headTree(repo);
    if (!seen["--cached"]) for (const p of hits) if (!repo.conflicts.includes(p)) {
      if (repo.index[p] !== head[p]) fail(`error: the following file has changes staged in the index:\n    ${p}\n(use --cached to keep the file, or -f to force removal)`);
      if (own(repo.files, p) && repo.files[p] !== repo.index[p]) fail(`error: the following file has local modifications:\n    ${p}\n(use --cached to keep the file, or -f to force removal)`);
    }
    if (seen["--cached"]) for (const p of hits) if (own(repo.files, p) && repo.files[p] !== repo.index[p] && repo.index[p] !== head[p] && !repo.conflicts.includes(p)) fail(`error: the following file has staged content different from both the\nfile and the HEAD:\n    ${p}\n(use -f to force removal)`);
    for (const p of hits) { delete repo.index[p]; repo.conflicts = repo.conflicts.filter((x) => x !== p); if (!seen["--cached"]) delete repo.files[p]; out.push(`rm '${p}'`); }
  },
  remote(repo, args, out) {
    const { seen, rest } = flags(args, { "-v": 1 });
    if (rest.length) NOT_HERE(`git remote ${rest[0]}`);
    if (repo.remote) out.push(...(seen["-v"] ? ["origin\tthe shop's server (fetch)", "origin\tthe shop's server (push)"] : ["origin"]));
  },
  fetch(repo, args, out) {
    const { rest } = flags(args, {});
    if (rest.length && rest[0] !== "origin") fatal(`'${rest[0]}' does not appear to be a git repository`);
    if (!repo.remote) return;
    for (const [name, id] of Object.entries(repo.remote)) if (repo.tracking[name] !== id) { out.push(own(repo.tracking, name) ? `   ${repo.tracking[name]}..${id}  ${name} -> origin/${name}` : ` * [new branch]      ${name} -> origin/${name}`); repo.tracking[name] = id; }
  },
  pull(repo, args, out) {
    const { seen, rest } = flags(args, { "--no-rebase": 1, "--no-edit": 1, "--ff": 1, "--ff-only": 1 });
    if (rest.length && rest[0] !== "origin") fatal(`'${rest[0]}' does not appear to be a git repository`);
    if (repo.conflicts.length || repo.merging?.kind === "merge") fail(repo.conflicts.length ? "error: Pulling is not possible because you have unmerged files." : "fatal: You have not concluded your merge (MERGE_HEAD exists).", 128);
    const name = rest[1] ?? repo.upstream[repo.head];
    GIT.fetch(repo, [], out);
    if (!name) fail(`There is no tracking information for the current branch.\nUse: git push -u origin ${repo.head}`);
    if (!own(repo.tracking, name)) fatal(`couldn't find remote ref ${name}`);
    const way = setting(repo, "pull.rebase"), only = seen["--ff-only"] || (!seen["--ff"] && setting(repo, "pull.ff") === "only");
    const mine = tip(repo), theirs = repo.tracking[name], apart = !ancestors(repo, mine).has(theirs) && !ancestors(repo, theirs).has(mine);
    if (apart && !only && !seen["--no-rebase"]) {
      if (way === undefined && !seen["--ff"]) fatal(["Need to specify how to reconcile divergent branches.", "hint: You have divergent branches and need to specify how to reconcile them.", "hint: You can do so by running one of the following commands before your next pull:", "hint:   git config pull.rebase false  # merge", "hint:   git config pull.rebase true   # rebase", "hint:   git config pull.ff only       # fast-forward only", 'hint: You can replace "git config" with "git config --global" to set a default', "hint: preference for all repositories."].join("\n"));
      if (/^(true|yes|on|1)$/i.test(way ?? "")) NOT_HERE("A pull with rebase = true");
      if (way !== undefined && !/^(false|no|off|0|)$/i.test(way)) fatal(`invalid value for 'pull.rebase': '${way}'`);
    }
    mergeInto(repo, repo.tracking[name], repo.tracking[name], `Merge branch '${name}' of the shop's server${repo.head === "main" ? "" : ` into ${repo.head}`}`, out, { only });
  },
  push(repo, args, out) {
    const { seen, rest } = flags(args, { "-u": 1, "--set-upstream": 1 });
    if (args.some((a) => /force/.test(a))) NOT_HERE("--force");
    if (!repo.remote) fatal("No configured push destination.");
    if (rest.length && rest[0] !== "origin") fatal(`'${rest[0]}' does not appear to be a git repository`);
    const name = rest[1] === "HEAD" ? repo.head : rest[1] ?? repo.head;
    if (!rest[1] && repo.upstream[repo.head] !== repo.head) fatal(`The current branch ${repo.head} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${repo.head}`);
    if (!own(repo.branches, name)) fail(`error: src refspec ${name} does not match any`);
    const id = repo.branches[name], there = repo.remote[name];
    if (there && there !== id && !ancestors(repo, id).has(there)) fail([` ! [rejected]        ${name} -> ${name} (${repo.tracking[name] === there ? "non-fast-forward" : "fetch first"})`, "error: failed to push some refs to the shop's server", "hint: Updates were rejected because the remote contains work that you do not have.", "hint: Use 'git pull' before pushing again."].join("\n"));
    out.push(there === id ? "Everything up-to-date" : there ? `   ${there}..${id}  ${name} -> ${name}` : ` * [new branch]      ${name} -> ${name}`);
    repo.remote[name] = repo.tracking[name] = id;
    if (seen["-u"] || seen["--set-upstream"]) { repo.upstream[name] = name; out.push(`branch '${name}' set up to track 'origin/${name}'.`); }
  },
};
function abort(repo) {
  const from = headTree(repo);
  for (const { path } of differ(from, repo.index)) if (!repo.conflicts.includes(path)) {
    const staged = repo.index[path], here = repo.files[path];
    if (staged === undefined ? here !== undefined && !ignores(repo, path) : here !== undefined && here !== staged) fatal(`the changes you made in ${path} would be lost. Save them somewhere, or restore the file first.`);
  }
  for (const p of new Set([...Object.keys(repo.index), ...repo.conflicts])) if (!own(from, p)) delete repo.files[p];
  for (const { path } of differ(repo.index, from)) if (own(from, path)) repo.files[path] = from[path];
  for (const p of repo.conflicts) if (own(from, p)) repo.files[p] = from[p];
  repo.index = copy(from);
  endMerge(repo);
}
const names = (repo, id) => {
  const list = [...(tip(repo) === id ? [`HEAD -> ${repo.head}`] : []), ...sorted(repo.branches).filter((b) => b !== repo.head && repo.branches[b] === id), ...sorted(repo.tracking).filter((b) => repo.tracking[b] === id).map((b) => `origin/${b}`)];
  return list.length ? ` (${list.join(", ")})` : "";
};
function validName(name) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]{0,60}$/.test(name) || /\.\.|\/\/|[/.]$|\.lock$|^HEAD$/.test(name) || name in Object.prototype) fatal(`'${name}' is not a valid branch name`);
}
function create(repo, name, from) {
  validName(name);
  if (own(repo.branches, name)) fatal(`a branch named '${name}' already exists`);
  const id = from ? commitish(repo, from) : tip(repo);
  if (!id) fatal(`not a valid object name: '${from ?? repo.head}'`);
  repo.branches[name] = id;
  if (from?.startsWith("origin/")) repo.upstream[name] = from.slice(7);
}
function start(repo, name, from, out) {
  if (!tip(repo) && !from) { validName(name); repo.head = name; return out.push(`Switched to a new branch '${name}'`); }
  if (from) { const before = tip(repo); create(repo, name, from); try { if (repo.branches[name] !== before) checkout(repo, repo.branches[name], "checkout"); } catch (e) { delete repo.branches[name]; delete repo.upstream[name]; throw e; } } else create(repo, name);
  repo.head = name;
  out.push(`Switched to a new branch '${name}'`);
}
function go(repo, name, out) {
  if (!own(repo.branches, name)) {
    if (own(repo.tracking, name)) { start(repo, name, `origin/${name}`, out); return out.push(`branch '${name}' set up to track 'origin/${name}'.`); }
    if (commitish(repo, name)) fatal(`a branch is expected, got commit '${name}'`);
    fatal(`invalid reference: ${name}`);
  }
  const here = name === repo.head;
  if (!here) checkout(repo, repo.branches[name], "checkout");
  repo.head = name;
  if (tip(repo)) out.push(...inHand(repo));
  out.push(`${here ? "Already on" : "Switched to branch"} '${name}'`);
  if (tip(repo)) whereItStands(repo, out);
}

// ---- The shell: a few commands for files --------------------------------------------

const PATH = /^(?!\/)(?!.*(?:^|\/)\.\.?(?:\/|$))(?!.*\/\/)[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;
const checkPath = (p) => { const path = p.replace(/^\.\//, ""); if (!PATH.test(path) || path in Object.prototype || /^\.git(\/|$)/.test(path)) fail(`${p}: this file cannot be used here`); return path; };

// Words of a line, as a shell reads them: quotes, \ and #.
export function words(line) {
  const out = [];
  let word = null, quote = "";
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) quote = "";
      else if (quote === '"' && ch === "\\" && /["\\$`]/.test(line[i + 1] ?? "")) word.text += line[++i];
      else if (quote === '"' && (ch === "`" || (ch === "$" && /[A-Za-z0-9_({?!#@*$-]/.test(line[i + 1] ?? "")))) fail(`In double quotes, ${ch} has a special meaning. Write the text between ' and '.`, 2);
      else word.text += ch;
      continue;
    }
    if (ch === '"' || ch === "'") { word ??= { text: "" }; quote = ch; word.quoted = true; }
    else if (/\s/.test(ch)) { if (word) out.push(word); word = null; }
    else if (ch === "#" && !word) break;
    else if (ch === ">") { if (word) out.push(word); word = null; if (line[i + 1] === ">") { i++; out.push({ op: ">>" }); } else out.push({ op: ">" }); }
    else if (/[|&;<`$(){}]/.test(ch)) fail(ch === "&" || ch === ";" ? "Write one command on each line." : `The sign ${ch} is not part of this course.`, 2);
    else if (ch === "\\") { word ??= { text: "" }; word.text += line[++i] ?? ""; }
    else { word ??= { text: "" }; word.text += ch; }
  }
  if (quote) fail(`The quote ${quote} is not closed on this line.`, 2);
  if (word) out.push(word);
  return out;
}

const SHELL = {
  ls(repo, args, out) {
    const { seen, rest } = flags(args, { "-a": 1, "-A": 1 });
    if (rest.length) NOT_HERE("ls with a name");
    out.push(...new Set(sorted(repo.files).map((p) => p.split("/")[0] + (p.includes("/") ? "/" : "")).filter((p) => seen["-a"] || seen["-A"] || !p.startsWith("."))));
  },
  cat(repo, args, out) {
    if (!args.length) fail("cat: write the name of a file");
    for (const a of args) { const p = checkPath(a); if (!own(repo.files, p)) fail(`cat: ${a}: No such file or directory`); out.push(...linesOf(repo.files[p])); }
  },
  rm(repo, args) {
    if (!args.length) fail("rm: missing operand");
    for (const a of args) { const p = checkPath(a); if (!own(repo.files, p)) fail(`rm: cannot remove '${a}': No such file or directory`); delete repo.files[p]; }
  },
};

// Real commands that this course leaves out, and what to do here instead.
const REAL = {
  stash: "It puts your changes aside. Here, commit them on your branch.", rebase: "It rewrites the history. Here, use git merge.",
  "cherry-pick": "", tag: "It gives a name to a commit, such as v1.0.", clone: "It brings a repository to a computer for the first time. Here, the folder is already in place.",
  mv: "It gives a file a new name.", blame: "It says who changed each line.", bisect: "It looks for the commit that broke something.", worktree: "", submodule: "",
  clean: "It deletes the files that Git does not know, for good.", reflog: "It lists the places where HEAD has been, to find a lost commit.", shortlog: "", gui: "", "ls-files": "Here, git status and ls show the files.",
  help: "Each activity explains its own commands.", version: "", "--version": "", "-h": "Each activity explains its own commands.", "--help": "Each activity explains its own commands.",
};
const EDITORS = "There is no text editor here. Change a file with echo \"text\" > file.txt (replaces all) or >> file.txt (adds a line).";
const TERMINAL = {
  nano: EDITORS, vim: EDITORS, vi: EDITORS, code: EDITORS, open: EDITORS, notepad: EDITORS,
  touch: "To create a file, write echo \"text\" > file.txt.", mkdir: "The folders are already there. To create a file in a new one: echo \"text\" > folder/file.txt.",
  cd: "You are always at the top of the project here. Write the path of the file: folder/file.txt.", pwd: "You are always at the top of the project here.",
  dir: "Write ls to see the files.", type: "Write cat and the name of the file.", less: "Write cat and the name of the file.", more: "Write cat and the name of the file.", head: "Write cat and the name of the file.", tail: "Write cat and the name of the file.",
  grep: "Write cat and the name of the file, then read it.", clear: "The screen starts clean each time you run.", cp: "Here, write the new file with echo \"text\" > file.txt.", mv: "Here, write the new file with echo, then rm the old one.",
  sudo: "It gives all rights to a command. Git never needs it in your own project: write the command alone.", exit: "There is nothing to close here.",
  cls: "The screen starts clean each time you run.", del: "Write rm and the name of the file.", erase: "Write rm and the name of the file.", copy: "Here, write the new file with echo \"text\" > file.txt.",
  ren: "Here, write the new file with echo, then rm the old one.", rename: "Here, write the new file with echo, then rm the old one.", move: "Here, write the new file with echo, then rm the old one.", edit: EDITORS, start: EDITORS,
  help: "The commands of this course are listed in the activity.", python: "Nothing runs here but Git and the names of files.", python3: "Nothing runs here but Git and the names of files.", node: "Nothing runs here but Git and the names of files.",
  gh: "It talks to GitHub, and nothing leaves this page.", npm: "Nothing can be installed here.", pip: "Nothing can be installed here.",
};

// Words that people try, and the command that does this work.
const VERBS = {
  save: "To save your work: git add the files, then git commit -m \"What changed\".", undo: "To drop a change that is not committed: git restore and the file. To undo a commit: git revert and its id.",
  discard: "To drop a change that is not committed: git restore and the file.", unstage: "To take a file out of the next commit: git restore --staged and the file.",
  delete: "To delete a file: git rm and its name. To delete a branch: git branch -d and its name.", remove: "To delete a file: git rm and its name.",
  upload: "To send your commits: git push.", publish: "To send your commits: git push.", download: "To receive the commits of others: git pull.", update: "To receive the commits of others: git pull.", sync: "To receive the commits of others: git pull. To send yours: git push.",
  history: "To read the commits: git log --oneline.", ls: "git status shows the files that changed, and ls shows all of them.", list: "git status shows the files that changed, and ls shows all of them.",
  changes: "To read what changed: git status, then git diff.", new: "To create a branch: git switch -c and its name.", create: "To create a branch: git switch -c and its name.",
};

// How many letters differ between two short words.
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) row = row.reduce((next, _, j) => [...next, j ? Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i], []);
  return row[b.length];
}

function play(repo, line, out) {
  const list = words(line);
  if (!list.length) return;
  const at = list.findIndex((w) => w.op);
  const args = (at < 0 ? list : list.slice(0, at)).map((w) => w.text);
  const [name, ...rest] = args;
  if (at >= 0) {
    if (name !== "echo" || list.length !== at + 2 || list[at + 1].op) fail("Use > only with echo and one file: echo \"text\" > file.txt", 2);
    const path = checkPath(list[at + 1].text), text = rest.join(" ") + "\n";
    if (Object.keys(repo.files).some((p) => p.startsWith(path + "/") || path.startsWith(p + "/"))) fail(`${path}: Is a directory`);
    const next = list[at].op === ">>" ? (repo.files[path] ?? "") + text : text;
    if (next.length > GIT_LIMITS.fileChars || (!own(repo.files, path) && Object.keys(repo.files).length >= GIT_LIMITS.files)) fail("There is no more room in this exercise.");
    repo.files[path] = next;
    return;
  }
  if (name === "echo") return out.push(rest.join(" "));
  if (name === "git") {
    const [verb, ...more] = rest;
    if (!verb) fail("Write a command after git, for example git status.");
    if (!own(GIT, verb)) {
      const near = Object.keys(GIT).find((k) => distance(k, verb) <= (k.length > 3 ? 2 : 1));
      fail(own(REAL, verb) ? `git ${verb} exists, but it is not part of this course.${REAL[verb] ? " " + REAL[verb] : ""}` : `git: '${verb}' is not a git command.${own(VERBS, verb) ? `\n${VERBS[verb]}` : near ? ` Did you mean git ${near}?` : ""}`);
    }
    if (!repo.index && verb !== "init" && verb !== "config") fatal("not a git repository (or any of the parent directories): .git");
    return GIT[verb](repo, more, out);
  }
  if (own(SHELL, name)) return SHELL[name](repo, rest, out);
  const joined = /^git-?([a-z]+)$/.exec(name)?.[1];
  if (joined && own(GIT, joined)) fail(`${name}: command not found. Write a space after git: git ${joined}`, 127);
  if (["gti", "gt", "got", "igt", "gitt", "it", "gi"].includes(name)) fail(`${name}: command not found. Did you mean git?`, 127);
  if (own(TERMINAL, name)) fail(`${name}: command not found\n${TERMINAL[name]}`, 127);
  fail(`${name}: command not found${/^Git$|^GIT$/.test(name) ? ". Write git in small letters." : own(GIT, name) ? `. Did you mean git ${name}?` : ""}`, 127);
}

// What Git does not say: a name written almost like one that exists.
const OPTIONS = { oneline: "--oneline", staged: "--staged", cached: "--cached", soft: "--soft", hard: "--hard", source: "--source", c: "-c", d: "-d", a: "-a", m: "-m" };
const NEAR_OPTIONS = { "--one-line": "--oneline", "--one_line": "--oneline", "--stage": "--staged", "--stages": "--staged", "--cache": "--cached", "--message": "-m" };
function nearName(repo, message, command) {
  if (/'[–—]\S*'/.test(message)) return "This dash is too long, often copied from a document. Write the short one: -m";
  if (/comes after -m/.test(message)) return ""; // said already
  if (/^git commit\b/.test(command) && /switch `m' requires a value/.test(message)) return "Write the message after -m, between quotes: git commit -m \"What changed\"";
  if (/^git commit\b/.test(command) && /^--m is not part/.test(message)) return "One dash is enough: git commit -m \"What changed\"";
  const minus = /^fatal: bad revision 'HEAD-(\d*)'/.exec(message);
  if (minus) return `The commits before are written with ~: HEAD~${minus[1] || 1}.`;
  const spaced = /^git (?:switch -c|checkout -b|branch) ([^\s-]\S*) (\S+)$/.exec(command);
  if (spaced && /not a valid object name|invalid reference/.test(message)) return `If this is one name, write it without a space: ${spaced[1]}-${spaced[2]}`;
  const option = /^(-\S+) is not part of this course/.exec(message)?.[1];
  if (option && own(NEAR_OPTIONS, option)) return `Write it ${NEAR_OPTIONS[option]}.`;
  if (/^git switch\b.* -b\b/.test(command) && option === "-b") return "With git switch, the letter is -c: git switch -c and the name.";
  if (/^rm: cannot remove '-/.test(message)) return "Here, rm takes only names of files, without options.";
  const left = /^(--amend|--force\S*|-f|--rebase|-M|-p|--stat) is not part of this course/.exec(message)?.[1];
  if (left) return { "--amend": "It replaces the last commit. Here, make another commit.", "--rebase": "Here, use git pull alone: it merges.", "-M": "The branch is already called main.", "-p": "Here, name the files that you want.", "--stat": "Here, read the whole difference, without this option." }[left] ?? "It would erase what others have sent. Here, use git pull first, then git push.";
  const word = /^(?:fatal|error): (?:pathspec|ambiguous argument) '([^']+)'|^cat: (.+): No such|^rm: cannot remove '([^']+)'|^fatal: invalid reference: (.+)$|^merge: (\S+) - not something/m.exec(message);
  const name = word?.slice(1).find(Boolean);
  if (!name || /\s/.test(name)) return "";
  if (own(OPTIONS, name)) return `An option starts with dashes: ${OPTIONS[name]}`;
  if (/^(?:all|everything|\*\.\*)$/.test(name) && /^git add\b/.test(command)) return "To add all the files, write a dot: git add .";
  const before = /^HEAD-(\d*)$/.exec(name);
  if (before) return `The commits before are written with ~: HEAD~${before[1] || 1}.`;
  if (/^HEAD(?:[~^]\d*)+$/.test(name)) return "There are not that many commits. Count them with git log --oneline.";
  const branch = word[4] ?? word[5];
  const known = branch ? Object.keys(repo.branches) : [...new Set([...Object.keys(repo.files), ...Object.keys(repo.index ?? {})])].sort();
  const near = known.filter((k) => k !== name && (k.startsWith(name + ".") || distance(k, name) <= (name.length > 4 ? 2 : 1)));
  if (near.length === 1) return `Did you mean ${near[0]}?`;
  if (branch && !near.length) return word[4] && /^git (?:switch|checkout) [^\s-]/.test(command) ? `No branch has this name. git branch lists them. To create it: git switch -c ${name}` : "No branch has this name. git branch lists them.";
  return "";
}

// Plays every line from the top, on a fresh copy of the folder.
// steps: [{ line, command, output: [], code }]
export function runCommands(setup, source) {
  const repo = openRepository(setup);
  for (const line of setup.play ?? []) play(repo, line, []);
  const steps = [];
  let room = GIT_LIMITS.outputLines;
  const lines = String(source ?? "").split("\n");
  for (const [i, raw] of lines.entries()) {
    const command = raw.replace(/^\s*\$\s+/, "").trim(); // a prompt copied with the command
    if (!command || command.startsWith("#")) continue;
    if (steps.length >= GIT_LIMITS.lines) { steps.push({ line: i + 1, command, output: [`This exercise accepts ${GIT_LIMITS.lines} commands at most.`], code: 1 }); break; }
    const out = [];
    let code = 0;
    try {
      if (command.length > GIT_LIMITS.lineChars) fail("This line is too long.");
      play(repo, command, out);
    } catch (e) {
      if (!(e instanceof GitError)) throw e;
      code = e.code;
      if (e.message) out.push(...e.message.split("\n"));
      const near = nearName(repo, e.message, command);
      if (near) out.push(near);
    }
    const output = out.flatMap((l) => l.split("\n")).slice(0, Math.max(0, room));
    room -= output.length;
    steps.push({ line: i + 1, command, output, code });
  }
  return { repo, steps };
}
export { headTree, tip, commitish };
