// The simulated Git against the real one: same commands, then the same folder,
// staging area, conflicts, branches, commits, server, short status and success.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runCommands, history, state } from "./git-engine.mjs";
import { GIT_ITEMS } from "./git-curriculum.mjs";
import { hasGit, realRepository } from "./git-real.mjs";

const skip = hasGit() ? false : "the real Git is not installed here";
const sort = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
function picture(repo) {
  const folder = sort(repo.files);
  if (!repo.index) return { folder };
  const line = (id) => ({ messages: history(repo, id).map((c) => c.message.split("\n")[0].replace(" of the shop's server", " of the server")).sort(), tree: sort(repo.commits[id].tree) });
  const s = state(repo), code = { new: "A", modified: "M", deleted: "D" }, rows = {};
  for (const { path, kind } of s.staged) rows[path] = code[kind] + " ";
  for (const { path, kind } of s.changed) rows[path] = (rows[path]?.[0] ?? " ") + code[kind];
  return {
    folder, index: sort(Object.fromEntries(Object.entries(repo.index).filter(([p]) => !repo.conflicts.includes(p)))), conflicts: [...repo.conflicts].sort(),
    status: [...Object.entries(rows).map(([p, c]) => `${c} ${p}`), ...s.untracked.map((p) => `?? ${p}`)].sort(), head: repo.head,
    refs: sort(Object.fromEntries([...Object.entries(repo.branches), ...Object.entries(repo.tracking).map(([n, id]) => ["origin/" + n, id])].map(([n, id]) => [n, line(id)]))),
    server: repo.remote ? sort(Object.fromEntries(Object.entries(repo.remote).map(([n, id]) => [n, line(id).messages && repo.commits[id].message.split("\n")[0].replace(" of the shop's server", " of the server")]))) : null,
  };
}
// Conflicted lines of the short status are compared through "conflicts".
// The ids of commits differ: they hold the date and the author.
const noIds = (o) => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.replace(/^>>>>>>> (parent of )?[0-9a-f]{7,40}/gm, ">>>>>>> $1id")]));
const tidy = (p) => ({ ...p, folder: noIds(p.folder), ...(p.status ? { index: noIds(p.index), status: p.status.filter((l) => !p.conflicts.includes(l.slice(3))), refs: Object.fromEntries(Object.entries(p.refs).map(([k, v]) => [k, { ...v, tree: noIds(v.tree) }])) } : {}) });
export function compare(setup, lines) {
  const real = realRepository(setup);
  try {
    assert.deepEqual(tidy(picture(runCommands(setup, "").repo)), tidy(real.picture()), "the starting folder");
    for (let i = 0; i < lines.length; i++) {
      const told = lines.slice(0, i + 1).join("\n");
      const { repo, steps } = runCommands(setup, told);
      const r = real.run(lines[i]);
      assert.equal(steps.at(-1).code === 0, r.code === 0, `success of the last line\n${told}\n--- simulated\n${steps.at(-1).output.join("\n")}\n--- real (${r.code})\n${r.output}`);
      assert.deepEqual(tidy(picture(repo)), tidy(real.picture()), `state after\n${told}\n--- real\n${r.output}`);
    }
  } finally { real.close(); }
}

const LINE = "one\ntwo\nthree\nfour\nfive\nsix\nseven\neight\n";
const BASE = { commits: [{ message: "Start", files: { "a.txt": LINE, "b.txt": "b\n", "css/s.css": "x\n" } }, { message: "Second", files: { "b.txt": "b\nbb\n" } }] };
const TEAM = {
  remote: true,
  commits: [
    { message: "Start", files: { "a.txt": LINE, "b.txt": "b\n" } },
    { message: "Colleague", colleague: true, author: "Ana", files: { "a.txt": LINE.replace("one", "ONE") } },
    { message: "Mine", pushed: false, files: { "a.txt": LINE.replace("eight", "EIGHT") } },
  ],
};
const SCENES = {
  "a first commit": [{ files: { "a.txt": "a\n", "secret.env": "k\n" } }, ["git status", "git init", "git commit -m 'Empty'", "echo 'secret.env' > .gitignore", "git add .", "git status", "git commit -m 'First'", "git add secret.env", "git log --oneline", "git add nothing.txt"]],
  "staging in two parts": [BASE, ["echo 'c' >> a.txt", "echo 'd' >> b.txt", "git add a.txt", "echo 'e' >> a.txt", "git status", "git diff", "git diff --staged", "git commit -m 'One'", "git restore b.txt", "git restore --staged a.txt", "git restore .", "git commit -m 'None'"]],
  "a deleted file comes back": [BASE, ["rm a.txt", "git status", "git restore a.txt", "git rm b.txt", "git restore --staged b.txt", "git restore b.txt", "git restore --source HEAD~1 b.txt", "git rm --cached css/s.css", "git commit -m 'Untrack'", "git status"]],
  "branches": [BASE, ["git switch -c x", "echo 'c' >> a.txt", "git switch main", "git commit -am 'On main'", "git switch x", "echo 'z' >> a.txt", "git switch main", "git commit -am 'X'", "git switch main", "git merge x", "git status", "git merge --abort", "git merge x", "echo 'both' > a.txt", "git commit -m 'Too soon'", "git add a.txt", "git commit -m 'Merged'", "git branch -d x", "git branch -d x"]],
  "merges, with and without a commit": [BASE, ["git switch -c x", "echo 'n' > n.txt", "git add n.txt", 'git commit -m"New"', "git switch main", "git merge --ff-only x", "git reset --hard HEAD~1", "git merge --no-ff x", "git merge --no-ff x", "git merge --ff-only x", "git switch -c y", "echo 'c' >> a.txt", "git commit -am'On y'", "git switch main", "echo 'd' >> b.txt", "git commit -am 'On main'", "git merge --ff-only y", "echo 'e' >> css/s.css", "git merge --no-ff y -m'Both'", "echo 'f' >> a.txt", "git switch y", "echo 'g' >> a.txt", "git commit -am 'Late'", "git switch main", "git commit -am 'Here'", "git merge --no-ff y", "git merge --abort", "git commit -ma 'Wrong'"]],
  "a pull that only moves forward": [TEAM, ["git pull --ff-only", "git reset --hard HEAD~1", "git pull --ff-only", "git push"]],
  "revert and reset": [BASE, ["git revert --no-edit HEAD", "git revert --no-edit HEAD", "git reset --soft HEAD~1", "git reset", "git reset --hard HEAD~1", "git reset --hard HEAD", "git revert HEAD~9"]],
  "a revert that collides": [BASE, ["echo 'x' > b.txt", "git commit -am 'Third'", "git revert --no-edit HEAD~1", "git revert --abort", "git revert --no-edit HEAD~1", "echo 'y' > b.txt", "git add b.txt", "git revert --continue"]],
  "a team": [TEAM, ["git push", "git fetch", "git status", "git push", "git pull", "git push", "git switch -c x", "echo 'n' > n.txt", "git add n.txt", "git commit -m 'New'", "git push", "git push -u origin x", "git branch -a", "git switch main", "git branch -d x", "git merge x", "git push"]],
  "a new computer": [{ files: { "a.txt": "a\n" }, newComputer: true }, ["git config user.name", "git config user.name Noor", "git config --local user.name Noor", "git init", "git add .", "git commit -m 'First'", "git config --global user.name 'Noor Haddad'", "git config user.name", "git commit -m 'First'", "git config --global USER.EMAIL noor@example.com", "git config user.email", "git commit -m 'First'", "git config a b", "git config user.name Noor Haddad Again Twice", "git config --unset user.name", "git config user.name Ada", "git config --unset user.name", "git config --global --unset user.name", "echo 'b' >> a.txt", "git commit -am 'Second'"]],
  "a new computer that starts with main": [{ files: { "a.txt": "a\n" }, newComputer: true }, ["git config --global init.defaultBranch main", "git init", "git config --global --list"]],
  "a new computer in a team": [{ ...TEAM, newComputer: true }, ["git status", "git pull", "git merge origin/main", "git pull --no-rebase", "git config --global user.name Noor", "git config --global user.email n@example.com", "git pull", "git pull --ff-only", "git config --global pull.ff only", "git pull", "git config --global --unset pull.ff", "git config --global pull.rebase false", "git pull", "git push"]],
  "a new computer that only receives": [{ ...TEAM, commits: TEAM.commits.slice(0, 2), newComputer: true }, ["git pull", "git revert HEAD", "git status"]],
  "a colleague's branch": [{ remote: true, commits: [...TEAM.commits, { message: "Theirs", colleague: true, branch: "promo", files: { "p.txt": "p\n" } }] }, ["git switch promo", "git fetch", "git switch promo", "git log --oneline", "git switch main", "git merge promo", "git merge origin/main"]],
};
for (const [name, [setup, lines]] of Object.entries(SCENES)) test(`like the real Git: ${name}`, { skip }, () => compare(setup, lines));

// Every solution of the module, and the start of every exercise. git pull and
// git revert name commits by HEAD, never by an id: ids differ from the real ones.
for (const item of GIT_ITEMS) test(`like the real Git: ${item.id}`, { skip }, () => compare(item.setup, item.solution.split("\n").filter((l) => l && !/^git show [0-9a-f]{7}$/.test(l))));

// Random work, always the same: a generator with a fixed start.
export function randomLines(seed, count) {
  let x = seed * 2654435761 >>> 0 || 1;
  const pick = (list) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return list[x % list.length]; };
  const file = () => pick(["a.txt", "b.txt", "css/s.css", "new.txt", "."].slice(0, 4)), any = () => pick(["a.txt", "b.txt", "new.txt", "css", "."]);
  const branch = () => pick(["main", "x", "y"]), word = () => pick(["red", "blue", "one", "two"]);
  let n = 0;
  return Array.from({ length: count }, () => pick([
    () => `echo '${word()}' >> ${file()}`, () => `echo '${word()}' >> ${file()}`, () => `echo '${word()}' > ${file()}`, () => `rm ${file()}`,
    () => `git add ${any()}`, () => `git add ${any()}`, () => `git commit -m 'c${++n}'`, () => `git commit -am 'c${++n}'`, () => `git commit -am 'c${++n}'`,
    () => `git restore ${any()}`, () => `git restore --staged ${any()}`, () => `git restore --source HEAD~1 ${any()}`,
    () => `git switch ${branch()}`, () => `git switch ${branch()}`, () => `git switch -c ${pick(["x", "y"])}`, () => `git merge ${branch()}`, () => `git merge ${branch()}`,
    () => "git merge --abort", () => `git reset --${pick(["soft", "mixed", "hard"])} ${pick(["HEAD", "HEAD~1"])}`, () => `git reset ${file()}`, () => `git revert --no-edit ${pick(["HEAD", "HEAD~1"])}`,
    () => "git revert --abort", () => `git rm ${pick(["", "--cached "])}${file()}`, () => `git branch -d ${branch()}`, () => "git pull", () => "git push", () => `git push -u origin ${branch()}`, () => "git fetch",
    () => `echo '${pick(["new.txt", "*.css", "css/", "!new.txt"])}' >> .gitignore`,
  ])());
}
test("like the real Git: random work", { skip }, () => {
  for (let seed = 1; seed <= 12; seed++) compare(seed % 2 ? TEAM : BASE, randomLines(seed, 14));
  for (let seed = 21; seed <= 32; seed++) compare(seed % 2 ? TEAM : BASE, ["git switch -c x", "git commit -am 'x'", "git switch main", ...randomLines(seed, 14)].map((l) => l.replace(/^git merge (?!-)/, seed % 3 ? "git merge --no-ff " : "git merge --ff-only ").replace(/ -(a?)m '/, " -$1m'")));
});

// What the reading commands answer, not only the state they leave. Ids, dates,
// hints and the words after @@ are set aside; the rest is compared line by line.
const READING = ["git diff", "git diff --staged", "git diff HEAD", "git status", "git status --short", "git log", "git log --oneline", "git log --oneline --all", "git log --oneline -- a.txt", "git log --oneline -- a.txt b.txt", "git log --oneline main..x", "git log --oneline x..", "git log --oneline main..x -- a.txt", "git log --stat --oneline", "git log --name-only --oneline -3", "git show", "git show --stat", "git show HEAD -- b.txt", "git diff main x", "git diff main..x -- a.txt", "git diff x...main", "git diff --stat x...main", "git diff --name-only HEAD~1", "git diff HEAD~1 -- b.txt", "git diff nothing -- b.txt", "git branch"];
const spoken = (text) => text.replace(/\b[0-9a-f]{7,40}\b/g, "id").replace(/^(index |new file|deleted file|hint:|Author:|Date:|Use '--'|'git <command>|\s*\().*\n?/gm, "").replace(/ of (the shop's server|\/\S+)/g, " of the server").replace(/ \((HEAD|origin|main|x)[^)]*\)/g, "").replace(/^(@@ .*? @@).*/gm, "$1").replace(/^fatal: .*/gm, "fatal").replace(/reverting commit id/, "reverting a commit").split("\n").map((l) => l.trimEnd()).filter(Boolean);
test("like the real Git: what the reading commands answer", { skip }, () => {
  for (const [setup, lines] of [
    [BASE, ["git switch -c x", "echo 'n' > css/n.css", "echo 'k' > new/n.txt", "git add css", "git commit -m 'On x'", "echo 'c' >> a.txt", "git commit -am 'Two files'", "git switch main", "echo 'z' >> b.txt", "echo 'd' > a.txt"]],
    [BASE, ["git switch -c x", "echo 'c' >> a.txt", "git commit -am 'On x'", "git switch main", "echo 'z' >> b.txt", "git commit -am 'On main'", "git merge x", "git revert --no-edit HEAD~1", "rm css/s.css"]],
    [BASE, ["git switch -c x", "echo 'c' >> a.txt", "git commit -am 'On x'", "git switch main", "git rm a.txt", "git commit -m 'No more a'", "echo 'n' > n.txt"]],
    [TEAM, ["git pull", "git switch -c x", "git reset --hard HEAD~1", "echo 'c' >> b.txt", "git add b.txt"]],
  ]) {
    const real = realRepository(setup);
    try {
      for (const line of lines) real.run(line);
      for (const line of READING) {
        const said = runCommands(setup, [...lines, line].join("\n")).steps.at(-1), r = real.run(line);
        assert.deepEqual({ ok: said.code === 0, said: spoken(said.output.join("\n")) }, { ok: r.code === 0, said: spoken(r.output) }, `${lines.join("\n")}\n> ${line}`);
      }
    } finally { real.close(); }
  }
  // Work that follows you to another branch, and work taken out of the next commit.
  const real = realRepository(TEAM);
  try {
    const told = [];
    for (const line of ["git switch -c x", "echo 'c' >> b.txt", "git commit -am 'On x'", "echo 'n' > n.txt", "git add n.txt", "echo 'c' >> a.txt", "git switch main", "git switch main", "git reset", "git add .", "git reset a.txt", "git switch x"]) {
      told.push(line);
      const r = real.run(line), said = runCommands(TEAM, told.join("\n")).steps.at(-1);
      if (/switch \w|reset/.test(line)) assert.deepEqual(spoken(said.output.join("\n")).sort(), spoken(r.output).sort(), told.join("\n"));
    }
  } finally { real.close(); }
  // Two sides of a conflict where one deleted the file.
  const lines = [...["git switch -c x", "echo 'c' >> a.txt", "git commit -am 'On x'", "git switch main", "git rm a.txt", "git commit -m 'No more a'", "git merge x"]];
  assert.deepEqual(runCommands(BASE, [...lines, "git status --short"].join("\n")).steps.at(-1).output, ["DU a.txt"]);
  assert.match(runCommands(BASE, [...lines, "git status"].join("\n")).steps.at(-1).output.join("\n"), /deleted by us: +a\.txt/);
});
