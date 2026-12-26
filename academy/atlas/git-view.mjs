// What the learner sees in Module 12: the terminal, the folder, the commits and
// the server. Pure text: every value goes through esc.
import { history, state } from "./git-engine.mjs";

export const GIT_COMMANDS = Object.freeze([
  ["git init", "start a repository in this folder"],
  ["git status", "say where you are"],
  ["git add page.html", "choose a file for the next commit (git add . takes all)"],
  ["git commit -m \"Message\"", "save what is chosen"],
  ["git commit -am \"Message\"", "choose every file that Git follows, and save"],
  ["git diff", "show the changes that are not chosen (--staged: those that are)"],
  ["git log --oneline", "list the commits (-- page.html: those of one file; --all: every branch)"],
  ["git show 3f2a1bc", "open one commit"],
  ["git restore page.html", "throw away the changes of a file, or bring it back"],
  ["git restore --staged page.html", "take a file out of the next commit"],
  ["git rm --cached page.html", "stop following a file, and keep it in the folder"],
  ["git switch -c autumn", "make a branch and go there (without -c: go to a branch)"],
  ["git merge autumn", "bring a branch into this one (--abort: give up)"],
  ["git branch -d autumn", "remove the name of a merged branch"],
  ["git reset --soft HEAD~1", "take back the last commit, and keep its changes"],
  ["git revert 3f2a1bc", "write a commit that does the opposite of another"],
  ["git fetch / git pull / git push", "look at the server / receive / send"],
  ["git config --global user.name \"Ana Silva\"", "keep a setting for this computer (without a value: show it)"],
  ["echo \"text\" > file.txt", "write a file again (>> adds a line)"],
  ["ls, cat file.txt, rm file.txt", "list the files, read one, delete one"],
]);
export const gitCommandsHtml = (esc) => `<div class="tablewrap"><table class="table"><thead><tr><th scope="col">Command</th><th scope="col">What it does</th></tr></thead><tbody>${GIT_COMMANDS.map(([command, does]) => `<tr><td><code>${esc(command)}</code></td><td>${esc(does)}</td></tr>`).join("")}</tbody></table></div>`;

const CHOSEN = { new: "new, chosen", modified: "changed, chosen", deleted: "deleted, chosen" };
const WAITING = { modified: "changed, not chosen", deleted: "deleted, not chosen" };
// One word for each file: [name, what Git thinks of it]
export function folderWords(repo) {
  if (!repo.index) return Object.keys(repo.files).sort().map((path) => [path, "no repository yet"]);
  const s = state(repo), words = {};
  for (const path of Object.keys(repo.files)) words[path] = ["saved"];
  for (const path of Object.keys(repo.files)) if (!Object.hasOwn(repo.index, path)) words[path] = [s.untracked.includes(path) ? "not followed" : "hidden by .gitignore"];
  for (const { path, kind } of s.staged) words[path] = Object.hasOwn(repo.files, path) && kind === "deleted" ? ["no longer followed, chosen"] : [CHOSEN[kind]];
  for (const { path, kind } of s.changed) words[path] = [...(words[path] ?? []).filter((w) => w !== "saved"), WAITING[kind]];
  for (const path of s.conflicts) words[path] = ["conflict to solve"];
  return Object.keys(words).sort().map((path) => [path, words[path].join(" + ")]);
}

export function gitViewHtml(esc, { repo, steps }) {
  const lines = steps.map(({ command, output, code }) => `<li${code ? ' class="refused"' : ""}><strong><span aria-hidden="true">$ </span>${esc(command)}</strong>${output.length ? `<pre>${esc(output.join("\n"))}</pre>` : ""}</li>`).join("");
  const seen = new Map();
  for (const id of [...Object.values(repo.branches), ...Object.values(repo.tracking)]) if (id) for (const c of history(repo, id)) seen.set(c.id, c);
  const commits = [...seen.values()].sort((a, b) => b.n - a.n);
  const labels = (id) => [...Object.keys(repo.branches).filter((b) => repo.branches[b] === id).map((b) => (b === repo.head ? `${b} (you are here)` : b)), ...Object.keys(repo.tracking).filter((b) => repo.tracking[b] === id).map((b) => `origin/${b}`)];
  const row = (c) => `<li><code>${c.id}</code> <span>${esc(c.message.split("\n")[0])}${c.parents.length > 1 ? ` <span class="tiny muted">joins ${c.parents.join(" and ")}</span>` : ""}</span><span class="tiny muted">${[...labels(c.id).map((l) => `<strong>${esc(l)}</strong>`), esc(c.author)].join(" · ")}</span></li>`;
  const server = repo.remote ? Object.entries(repo.remote).map(([b, id]) => `<li><code>${id}</code> <span>${esc(repo.commits[id].message.split("\n")[0])}</span><strong class="tiny">${esc(b)}</strong></li>`).join("") : "";
  return `<div class="git-terminal" id="gitTerminal" role="region" aria-label="What the commands answered" tabindex="0">${lines ? `<ol>${lines}</ol>` : "Write a command, then press Enter."}</div>
<h3>Folder</h3><ul id="gitFolder">${folderWords(repo).map(([path, word]) => `<li><code>${esc(path)}</code> <span class="tiny">${esc(word)}</span></li>`).join("") || "<li>The folder is empty.</li>"}</ul>
<h3>Commits</h3><ul id="gitCommits">${commits.slice(0, 30).map(row).join("") || "<li>No commit yet.</li>"}</ul>${repo.remote ? `<h3>Last commit of each branch on the server</h3><ul id="gitServer">${server || "<li>The server is empty.</li>"}</ul>` : ""}`;
}
