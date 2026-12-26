// Test tool: plays the same commands in the real Git, in a temporary folder.
// Never loaded by a page. Used by git-real.test.mjs only.
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const hasGit = () => spawnSync("git", ["--version"]).status === 0;

export function realRepository(setup = {}) {
  const root = mkdtempSync(join(tmpdir(), "atlas-git-"));
  const env = { PATH: process.env.PATH, HOME: root, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: join(root, "config"), GIT_EDITOR: "true", GIT_TERMINAL_PROMPT: "0", LC_ALL: "C" };
  writeFileSync(join(root, "config"), "[user]\n\tname = You\n\temail = you@example.test\n[init]\n\tdefaultBranch = main\n[pull]\n\trebase = false\n[advice]\n\tdetachedHead = false\n[gc]\n\tauto = 0\n");
  let clock = 1700000000;
  const git = (dir, ...args) => {
    const date = `${++clock} +0000`;
    const r = spawnSync("git", args, { cwd: join(root, dir), env: { ...env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }, encoding: "utf8" });
    if (r.status !== 0) throw Error(`git ${args.join(" ")}: ${r.stderr}${r.stdout}`);
    return r.stdout;
  };
  const write = (dir, files) => {
    for (const [path, text] of Object.entries(files)) {
      const full = join(root, dir, path);
      if (text === null) rmSync(full, { force: true });
      else { mkdirSync(dirname(full), { recursive: true }); writeFileSync(full, text); }
    }
  };
  mkdirSync(join(root, "me"));
  const { files = {}, commits = null, remote = false, head = "main" } = setup;
  if (commits) {
    git("me", "init", "-q");
    if (remote) {
      mkdirSync(join(root, "origin"));
      git("origin", "init", "-q", "--bare");
      git("me", "remote", "add", "origin", join(root, "origin"));
      git(".", "clone", "-q", join(root, "origin"), "colleague");
    }
    const seen = { me: new Set(), colleague: new Set() };
    for (const step of commits) {
      const branch = step.branch ?? "main", dir = step.colleague ? "colleague" : "me";
      if (step.colleague) git(dir, "fetch", "-q");
      if (seen[dir].size || step.colleague) {
        if (step.colleague) git(dir, "checkout", "-q", "-B", branch, seen.me.has(branch) || seen.colleague.has(branch) ? `origin/${branch}` : `origin/${step.from ?? "main"}`);
        else if (seen.me.has(branch)) git(dir, "checkout", "-q", branch);
        else git(dir, "checkout", "-q", "-b", branch, step.from ?? "main");
      }
      seen[dir].add(branch);
      write(dir, step.files);
      git(dir, "add", "-A", "-f");
      git(dir, "commit", "-q", "-m", step.message);
      if (remote && (step.colleague || (step.pushed ?? true))) git(dir, "push", "-q", "-u", "origin", branch);
    }
    git("me", "checkout", "-q", head);
  }
  // A new computer: no settings at all, and Git may not guess a name from the system.
  if (setup.newComputer) {
    writeFileSync(join(root, "config"), "");
    writeFileSync(join(root, "system"), "[user]\n\tuseConfigOnly = true\n[gc]\n\tauto = 0\n");
    delete env.GIT_CONFIG_NOSYSTEM;
    env.GIT_CONFIG_SYSTEM = join(root, "system");
  }
  write("me", files);
  for (const line of setup.play ?? []) git("me", ...line.split(" ").slice(1));
  const at = join(root, "me");
  return {
    run(line) {
      // The simulation has no mkdir: writing in a folder creates it.
      const folder = />\s*(\S+)\/[^/]+$/.exec(line)?.[1];
      if (folder) mkdirSync(join(at, folder), { recursive: true });
      const date = `${++clock} +0000`;
      const r = spawnSync("bash", ["-c", line], { cwd: at, env: { ...env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }, encoding: "utf8" });
      spawnSync("find", [".", "-path", "./.git", "-prune", "-o", "-type", "d", "-empty", "-delete"], { cwd: at }); // nor has it empty folders
      return { code: r.status, output: r.stdout + r.stderr };
    },
    picture() {
      const walk = (dir) => readdirSync(join(at, dir), { withFileTypes: true }).flatMap((e) => (dir === "" && e.name === ".git" ? [] : e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
      const folder = Object.fromEntries(walk("").sort().map((p) => [p, readFileSync(join(at, p), "utf8")]));
      if (!existsSync(join(at, ".git"))) return { folder };
      const read = (list) => Object.fromEntries(list.sort().map(([p, id]) => [p, git("me", "cat-file", "blob", id)]));
      const staged = git("me", "ls-files", "-s", "-z").split("\0").filter(Boolean).map((l) => /^\d+ (\w+) (\d)\t(.+)$/s.exec(l));
      const conflicts = [...new Set(staged.filter((m) => m[2] !== "0").map((m) => m[3]))].sort();
      const line = (ref) => ({ messages: git("me", "log", "--format=%s", ref).trimEnd().split("\n").map(plain).sort(), tree: read(git("me", "ls-tree", "-r", "-z", ref).split("\0").filter(Boolean).map((l) => { const m = /^\d+ blob (\w+)\t(.+)$/s.exec(l); return [m[2], m[1]]; })) });
      const refs = git("me", "for-each-ref", "--format=%(refname)").split("\n").filter((r) => r && !r.endsWith("/HEAD")).sort();
      const status = git("me", "status", "--porcelain", "-uall").split("\n").filter(Boolean).sort();
      const server = existsSync(join(root, "origin")) ? Object.fromEntries(git("origin", "for-each-ref", "--format=%(refname:short) %(subject)", "refs/heads").trimEnd().split("\n").filter(Boolean).sort().map((l) => [l.split(" ")[0], plain(l.slice(l.indexOf(" ") + 1))])) : null;
      return {
        folder, index: read(staged.filter((m) => m[2] === "0").map((m) => [m[3], m[1]])), conflicts, status,
        head: git("me", "symbolic-ref", "--short", "HEAD").trim(),
        refs: Object.fromEntries(refs.map((r) => [r.replace("refs/heads/", "").replace("refs/remotes/", ""), line(r)])), server,
      };
    },
    close() { rmSync(root, { recursive: true, force: true }); },
  };
}
// Merge messages name the server by its address: only that part differs.
const plain = (s) => s.replace(/ of \/\S+/, " of the server");
