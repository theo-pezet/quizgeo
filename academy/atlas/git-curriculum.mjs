// ATLAS Module 12 — Git: save, compare, share (atlas-git-curriculum@1).
//
// The learner writes commands, one on each line. git-engine.mjs plays them in
// memory on a small shop folder. Each rule then reads the folder, the commits
// and the server: never the text of the commands, so every way that gives the
// right result passes. A rule says what is wrong in one sentence, or nothing.
import { history, runCommands, state } from "./git-engine.mjs";

export const GIT_POLICY = "atlas-git-durable@1";
export const GIT_SKILLS = Object.freeze({
  "web.git-save.apply": "Save work in commits, one idea at a time",
  "web.git-read.apply": "Find in the history what changed, and when",
  "web.git-undo.apply": "Undo a mistake without losing good work",
  "web.git-private.apply": "Keep keys and generated files out of the commits",
  "web.git-branches.apply": "Work on a branch, then bring it back",
  "web.git-conflict.apply": "Solve a conflict between two versions",
  "web.git-share.apply": "Exchange work with a team through a server",
});

const say = (v) => `“${v}”`;
const names = (list) => list.map(say).join(", ");
const title = (c) => c.message.split("\n")[0];
const tipOf = (repo, branch = repo.head) => repo.branches[branch] ?? null;
const treeOf = (repo, id) => (id ? repo.commits[id].tree : {});
const touched = (repo, c) => {
  const before = treeOf(repo, c.parents[0]);
  return [...new Set([...Object.keys(before), ...Object.keys(c.tree)])].filter((p) => before[p] !== c.tree[p]).sort();
};
const within = (repo, id, from) => Boolean(from) && history(repo, from).some((c) => c.id === id);
const startOf = (item) => runCommands(item.setup, "").repo;
// Commits written by the learner, the oldest first. Merges are apart.
const written = (repo, start, from = tipOf(repo)) => history(repo, from).filter((c) => !Object.hasOwn(start.commits, c.id)).reverse();
const own = (list) => list.filter((c) => c.parents.length < 2);
const text = (repo, path, id = tipOf(repo)) => treeOf(repo, id)[path];
const oneLine = (v) => (v === undefined ? "missing" : v.trim() === "" ? "empty" : say(v.trim().split("\n").join(" / ").slice(0, 160)));
const has = (v, want) => (v ?? "").replace(/[ \t]+$/gm, "").trim() === want.trim();
const MARKERS = /^(<{7}|={7}|>{7})/m;
const VAGUE = /^(my |the |a |some |first |second |third |last |new |initial |small |other )*(commit|version|save|change|update|fix|work|wip|test|stuff|file|modification|message|done|ok)s?[.! ]*\d*$/i;
const messageProblem = (list) => {
  for (const c of list) if (VAGUE.test(title(c)) || title(c).trim().split(/\s+/).length < 2) return `The message ${say(title(c))} does not say what changed.`;
  const twin = list.find((c, i) => list.findIndex((o) => title(o).toLowerCase() === title(c).toLowerCase()) < i);
  return twin ? `Two commits have the same message, ${say(title(twin))}.` : "";
};
const unsaved = (repo, except = []) => {
  if (!repo.index) return "There is no Git repository in this folder yet.";
  const s = state(repo);
  if (repo.merging) return `A ${repo.merging.kind} is not finished. It needs a commit.`;
  const files = [...s.conflicts, ...s.staged.map((d) => d.path), ...s.changed.map((d) => d.path)].filter((p) => !except.includes(p));
  return files.length ? `${names([...new Set(files)])} ${files.length > 1 ? "are" : "is"} changed, but not saved in a commit.` : "";
};
const rebuilt = (repo, start, from = tipOf(repo)) => history(start, start.branches.main).every((c) => within(repo, c.id, from)) ? "" : "Commits that were there at the start are gone from main.";

// The commit named on the first line of answer.txt, or what is wrong with it.
function namedCommit(repo) {
  const line = (repo.files["answer.txt"] ?? "").split("\n")[0].trim();
  if (!line) return repo.files["answer.txt"] === undefined ? "answer.txt does not exist yet." : "The first line of answer.txt is empty.";
  const id = /\b[0-9a-f]{4,40}\b/.exec(line)?.[0], found = history(repo).filter((c) => id && (c.id.startsWith(id) || id.startsWith(c.id)));
  return found.length === 1 ? found[0] : `${say(line)} is not the name of a commit of this repository.`;
}
// Reading leaves the history and the site as they were.
const onlyRead = { check: "only-read", label: "Comparing the repository with the start", wants: "the same commits, and the same files apart from answer.txt", read: ({ repo, start }) => {
  if (repo.files["answer.txt"] === undefined) return "answer.txt does not exist yet, so the search is not finished.";
  if (tipOf(repo) !== tipOf(start) || repo.head !== start.head) return "The history has moved. This exercise only needs commands that read.";
  const moved = [...new Set([...Object.keys(repo.files), ...Object.keys(start.files)])].filter((p) => p !== "answer.txt" && repo.files[p] !== start.files[p]);
  return moved.length ? `${names(moved)} changed in the folder.` : "";
} };

// ---- 1. The first save -----------------------------------------------------------

const first = {
  id: "atlas.forms-git-first", kind: "activity",
  title: "The first save",
  summary: "Start a repository, choose the files, save them, and do it again after a change.",
  skills: ["web.git-save.apply"],
  concept: [
    "Git keeps the versions of a folder. Each version is a commit: a photo of the files, with a message and a name of seven signs, like 3f2a1bc. You can compare two versions, or go back to one.",
    "git init starts a repository in the folder. You do it once.",
    "Then saving has two steps. git add chooses what goes in the next photo: git add page.html for one file, git add . for all of them. git commit -m \"…\" takes the photo. The chosen files wait in a place called the staging area.",
    "git status says where you are: what is chosen, what is not, what Git does not know yet. Write it as often as you like. It changes nothing.",
    "The message is for the person who reads the history in six months, often you. “Update” says nothing. “Raise the delivery price” does.",
  ],
  example: "git init\ngit add .\ngit status\ngit commit -m \"Add the menu of the café\"\necho \"Soup: €6\" > menu.txt\ngit add menu.txt\ngit commit -m \"Lower the price of the soup\"\ngit log --oneline",
  brief: "The shop's site is one folder, without any earlier version. Yesterday someone wrote over a file and it was lost. Make sure that this cannot happen again.",
  tasks: [
    "Start a repository in the folder.",
    "Save the two files, index.html and hours.txt, in a first commit.",
    "The hours change. Write Open from 10 to 19 in hours.txt, with: echo \"Open from 10 to 19\" > hours.txt",
    "Save this change in a second commit.",
    "Each message says what the commit brings.",
  ],
  setup: { files: { "index.html": "<h1>Harbor & Pine</h1>\n<p>Oak lamp: €24</p>\n", "hours.txt": "Open from 9 to 18\n" } },
  starter: "git status\n",
  solution: "git init\ngit add .\ngit status\ngit commit -m \"Add the home page and the opening hours\"\necho \"Open from 10 to 19\" > hours.txt\ngit diff\ngit add hours.txt\ngit commit -m \"Open one hour later\"\ngit log --oneline\n",
  solutionNote: "git diff shows the change before you choose it. git log --oneline shows the two commits, the newest first. Both only read. On your own computer, Git first asks for your name and your email: “A new computer”, the last activity of this module, shows how to answer.",
  hints: [
    "The answer of git status says that this is not a repository. Which command starts one?",
    "A commit takes only what was added. After echo, the new text of hours.txt is in the folder, but not yet chosen.",
    "The order is: git init, git add ., git commit -m \"…\", echo …, git add hours.txt, git commit -m \"…\".",
  ],
  checks: { "first-save": "The first commit holds the two files", "second-save": "The new hours have their own commit", "messages": "The messages say what changed" },
  skillChecks: { "web.git-save.apply": ["first-save", "second-save", "messages"] },
  rules: [
    { check: "first-save", label: "Opening the oldest commit", wants: "index.html and hours.txt, as they were at the start", read: ({ repo, start }) => {
      if (!repo.index) return "There is no Git repository in this folder yet.";
      const c = history(repo).at(-1);
      if (!c) return "There is no commit yet.";
      const missing = Object.keys(start.files).filter((p) => !Object.hasOwn(c.tree, p));
      if (missing.length) return `The first commit does not hold ${names(missing)}.`;
      return c.tree["hours.txt"] === start.files["hours.txt"] ? "" : "The first commit already has the new hours, so the old ones are lost.";
    } },
    { check: "second-save", label: "Comparing the two commits", wants: "a second commit where only hours.txt changes, with nothing left to save", read: ({ repo }) => {
      const list = repo.index ? history(repo).reverse() : [];
      if (list.length < 2) return `There ${list.length ? "is only one commit" : "is no commit yet"}.`;
      if (!has(repo.files["hours.txt"], "Open from 10 to 19")) return `hours.txt is ${oneLine(repo.files["hours.txt"])}.`;
      if (!has(text(repo, "hours.txt"), "Open from 10 to 19")) return "The new hours are in the folder, but in no commit.";
      const c = list.find((x) => has(x.tree["hours.txt"], "Open from 10 to 19"));
      return touched(repo, c).length > 1 ? `The commit ${say(title(c))} changes ${names(touched(repo, c))}.` : unsaved(repo);
    } },
    { check: "messages", label: "Reading the messages six months later", wants: "at least two words that say what changed", read: ({ repo }) => (repo.index && tipOf(repo) ? messageProblem(history(repo).reverse()) : "There is no commit yet.") },
  ],
};

// ---- 2. Two ideas -------------------------------------------------------------------

const stage = {
  id: "atlas.forms-git-staging", kind: "activity",
  title: "Two changes, two saves",
  summary: "Look at what changed, then choose what goes together.",
  skills: ["web.git-save.apply"],
  concept: [
    "A good commit holds one idea. Then its message is easy to write, and you can undo this idea alone later.",
    "git add with the name of a file chooses only this file. git add . takes everything, also what you did not want.",
    "git diff shows the changes that are not chosen yet. A line with - was removed, a line with + is new. git diff --staged shows what the next commit will hold.",
    "Untracked means that Git sees the file, and has never saved it. It can stay like that.",
  ],
  example: "git status\ngit diff\ngit add menu.txt\ngit diff --staged\ngit commit -m \"Add the soup of the day\"\ngit add style.css\ngit commit -m \"Make the titles bigger\"",
  brief: "This morning you changed the colour of the buttons and the price of the lamp. You also wrote a private list, todo.txt. The three things have nothing to do with each other.",
  tasks: [
    "Look at the changes with git status and git diff.",
    "Save the new price in one commit, and the new colour in another. The order is free.",
    "todo.txt stays in the folder, and goes in no commit.",
    "Each message says what the commit brings.",
  ],
  setup: {
    commits: [{ message: "Add the shop page", files: { "index.html": "<h1>Harbor & Pine</h1>\n", "prices.txt": "Oak lamp: €24\nPine shelf: €48\n", "style.css": "body { margin: 0; }\nbutton { background: teal; }\n" } }],
    files: { "prices.txt": "Oak lamp: €26\nPine shelf: €48\n", "style.css": "body { margin: 0; }\nbutton { background: navy; }\n", "todo.txt": "Call the bank\nGift for Ana\n" },
  },
  starter: "git status\ngit diff\n",
  solution: "git status\ngit diff\ngit add prices.txt\ngit diff --staged\ngit commit -m \"Raise the price of the oak lamp\"\ngit add style.css\ngit commit -m \"Use navy for the buttons\"\ngit status\n",
  solutionNote: "git commit -am would have put both changes in one commit, because -a takes every file that Git already follows. At the end, git status still shows todo.txt as untracked: that is what we want.",
  hints: [
    "Do not write git add . here: it would choose the three files.",
    "Add one file, commit, then add the other one, and commit again.",
    "git add prices.txt, git commit -m \"Raise the price of the oak lamp\", then the same two commands for style.css.",
  ],
  checks: { "one-idea": "Each commit holds one idea", "all-saved": "The two changes are saved", "private": "The private list is in no commit", "messages": "The messages say what changed" },
  skillChecks: { "web.git-save.apply": ["one-idea", "all-saved", "private", "messages"] },
  rules: [
    { check: "one-idea", label: "Opening each new commit", wants: "one commit for prices.txt, and one for style.css", read: ({ repo, start }) => {
      const list = written(repo, start);
      if (!list.length) return "There is no new commit yet.";
      const mixed = list.find((c) => touched(repo, c).filter((p) => p !== "todo.txt").length > 1);
      if (mixed) return `The commit ${say(title(mixed))} changes ${names(touched(repo, mixed))}.`;
      const missing = ["prices.txt", "style.css"].find((p) => !list.some((c) => touched(repo, c).includes(p)));
      return missing ? `No new commit changes ${say(missing)}.` : "";
    } },
    { check: "all-saved", label: "Looking for work that is not saved", wants: "the price of €26 and the navy buttons in the last commit", read: ({ repo, start }) => {
      for (const p of ["prices.txt", "style.css"]) if (text(repo, p) !== start.files[p]) return repo.files[p] === start.files[p] ? `The change of ${say(p)} is in the folder, but in no commit.` : `The change of ${say(p)} is lost.`;
      return unsaved(repo, ["todo.txt"]);
    } },
    { check: "private", label: "Looking for todo.txt", wants: "the file in the folder, and in no commit", read: ({ repo }) => {
      if (repo.files["todo.txt"] === undefined) return "todo.txt is no longer in the folder.";
      if (history(repo).some((c) => Object.hasOwn(c.tree, "todo.txt"))) return "todo.txt is in a commit: everybody who gets the repository can read it.";
      if (Object.hasOwn(repo.index, "todo.txt")) return "todo.txt is chosen for the next commit.";
      return written(repo, startOf(stage)).length ? "" : "There is no new commit yet, so nothing is proven.";
    } },
    { check: "messages", label: "Reading the messages six months later", wants: "at least two words that say what changed", read: ({ repo, start }) => (written(repo, start).length ? messageProblem(written(repo, start)) : "There is no new commit yet.") },
  ],
};

// ---- 3. Read the past -------------------------------------------------------------------

const read = {
  id: "atlas.forms-git-read", kind: "activity",
  title: "Who changed the delivery price?",
  summary: "Search the history: the list, one file, one commit.",
  skills: ["web.git-read.apply"],
  concept: [
    "git log shows the commits, the newest first. git log --oneline writes one line for each. The seven signs at the start are the name of the commit.",
    "A long history is easier with one file: git log --oneline -- menu.txt shows only the commits that changed menu.txt.",
    "git show 3f2a1bc opens one commit: its message and its changes. A message can forget something, or be wrong. The lines with - and + are what really happened.",
    "HEAD is the commit where you are. HEAD~1 is the one before, HEAD~2 two before. git show HEAD~2:menu.txt shows a file as it was then.",
  ],
  example: "git log --oneline\ngit log --oneline -- menu.txt\ngit show HEAD~1\ngit show HEAD~2:menu.txt\ngit diff HEAD~3 HEAD -- menu.txt",
  brief: "A customer says that the delivery was cheaper before. The boss wants to know which commit raised the price to €9, and what the price was just before.",
  tasks: [
    "Find the commit that raised the delivery price to €9.",
    "Write its name in answer.txt, with: echo \"the seven signs\" > answer.txt",
    "Add the price just before, with: echo \"€…\" >> answer.txt",
    "Only read the history: do not change anything else, and do not commit.",
  ],
  setup: {
    commits: [
      { message: "Add the delivery page", files: { "delivery.txt": "Delivery in 3 days\nPrice: €5\n", "index.html": "<h1>Harbor & Pine</h1>\n" } },
      { message: "Sell the pine shelf", files: { "index.html": "<h1>Harbor & Pine</h1>\n<p>Pine shelf: €48</p>\n" } },
      { message: "Raise the delivery price", author: "Ana", files: { "delivery.txt": "Delivery in 3 days\nPrice: €7\n" } },
      { message: "Prepare the summer texts", author: "Sam", files: { "delivery.txt": "Delivery in 2 days, all summer\nPrice: €9\n", "index.html": "<h1>Harbor & Pine, summer days</h1>\n<p>Pine shelf: €48</p>\n" } },
      { message: "Check the delivery price", author: "Ana", files: { "delivery.txt": "Delivery in 2 days, all summer\nPrice: €9\nTaxes included\n" } },
      { message: "Add a link to the workshop", files: { "index.html": "<h1>Harbor & Pine, summer days</h1>\n<p>Pine shelf: €48</p>\n<a href=\"workshop.html\">Our workshop</a>\n" } },
    ],
  },
  starter: "git log --oneline\n",
  solution: "git log --oneline -- delivery.txt\ngit show 462312d\necho \"462312d\" > answer.txt\necho \"€7\" >> answer.txt\ncat answer.txt\n",
  solutionNote: "Two messages speak about the delivery price, and neither is the right one. Only the lines with - and + show that Sam's commit went from €7 to €9.",
  hints: [
    "Do not trust the messages alone. Which commits changed delivery.txt?",
    "git log --oneline -- delivery.txt gives four names. Open them with git show and look at the line of the price.",
    "The price went from €5 to €7, then from €7 to €9. The second change is in the commit about the summer texts.",
  ],
  checks: { "right-commit": "The right commit is named", "old-price": "The price before is right", "only-read": "The history and the site are unchanged" },
  skillChecks: { "web.git-read.apply": ["right-commit", "old-price", "only-read"] },
  rules: [
    { check: "right-commit", label: "Reading the first line of answer.txt", wants: "the name of the commit that raised the price to €9", read: ({ repo }) => {
      const c = namedCommit(repo);
      if (typeof c === "string") return c;
      const before = treeOf(repo, c.parents[0])["delivery.txt"];
      if (/€9/.test(c.tree["delivery.txt"]) && !/€9/.test(before ?? "")) return "";
      return `${say(c.id)} is the commit ${say(title(c))}. ${before === c.tree["delivery.txt"] ? "It does not change delivery.txt." : `Its price goes from ${/€\d+/.exec(before ?? "")?.[0] ?? "nothing"} to ${/€\d+/.exec(c.tree["delivery.txt"])[0]}.`}`;
    } },
    { check: "old-price", label: "Reading the last line of answer.txt", wants: "the price just before that commit", read: ({ repo }) => {
      const lines = (repo.files["answer.txt"] ?? "").trim().split("\n");
      if (lines.length < 2) return "answer.txt has no second line yet.";
      return /(^|\D)7($|\D)/.test(lines.at(-1)) ? "" : `The last line of answer.txt is ${say(lines.at(-1).trim())}.`;
    } },
    onlyRead,
  ],
};

// ---- 4. Undo before the commit ----------------------------------------------------------------

const undo = {
  id: "atlas.forms-git-undo", kind: "activity",
  title: "Undo before the save",
  summary: "Bring back a file, take one out of the next commit, and keep the good work.",
  skills: ["web.git-undo.apply"],
  concept: [
    "git restore page.html puts the file back as it was at the last save. It works for a changed file and for a deleted one. Be careful: the changes that you throw away were in no commit, so nothing can bring them back.",
    "git restore --staged page.html is different: it takes the file out of the next commit, and does not touch the text in the folder. Think: --staged speaks about the choice, not about the file.",
    "Look before you throw away. git status gives the list, and git diff page.html shows what would be lost.",
  ],
  example: "git status\ngit diff menu.txt\ngit restore menu.txt\ngit restore --staged ideas.txt\ngit status",
  brief: "It was a hard afternoon. You broke style.css, you deleted about.html by mistake, and you chose draft.txt for the next commit although it is not ready. Only the new price is good.",
  tasks: [
    "Put style.css back as it was in the last commit.",
    "Bring about.html back.",
    "Take draft.txt out of the next commit. The file stays in the folder, with its text.",
    "Save the new price of prices.txt, alone, in a commit.",
  ],
  setup: {
    commits: [{ message: "Add the shop page", files: { "about.html": "<h1>Our workshop</h1>\n<p>Since 1987</p>\n", "prices.txt": "Oak lamp: €24\n", "style.css": "body { margin: 0; }\nh1 { color: teal; }\n" } }],
    files: { "about.html": null, "prices.txt": "Oak lamp: €22\n", "style.css": "body { margin: 0;\nh1 color teal\n", "draft.txt": "A lamp for the winter?\n" },
    play: ["git add draft.txt"],
  },
  starter: "git status\n",
  solution: "git status\ngit diff style.css\ngit restore style.css\ngit restore about.html\ngit restore --staged draft.txt\ngit add prices.txt\ngit commit -m \"Lower the price of the oak lamp\"\ngit status\n",
  solutionNote: "git restore . would have brought back style.css and about.html in one command, and it would have thrown away the new price with them. Naming the files is safer.",
  hints: [
    "git status already writes the two commands you need, between brackets.",
    "git restore style.css changes the folder. git restore --staged draft.txt changes only the next commit.",
    "Restore style.css and about.html, restore --staged draft.txt, then add prices.txt and commit.",
  ],
  checks: { "style-back": "The broken file is repaired", "deleted-back": "The deleted file is back", "draft-kept": "The draft is kept, but in no commit", "price-saved": "The new price is saved alone" },
  skillChecks: { "web.git-undo.apply": ["style-back", "deleted-back", "draft-kept", "price-saved"] },
  rules: [
    { check: "style-back", label: "Opening style.css", wants: "the text of the last commit", read: ({ repo, start }) => (repo.files["style.css"] === text(start, "style.css") ? "" : repo.files["style.css"] === undefined ? "style.css is no longer in the folder." : "style.css still has the broken text.") },
    { check: "deleted-back", label: "Opening about.html", wants: "the text of the last commit", read: ({ repo, start }) => (repo.files["about.html"] === text(start, "about.html") ? "" : repo.files["about.html"] === undefined ? "about.html is not in the folder." : "about.html is there, with another text.") },
    { check: "draft-kept", label: "Looking for draft.txt", wants: "the file in the folder, not chosen, and in no commit", read: ({ repo, start }) => {
      if (repo.files["draft.txt"] !== start.files["draft.txt"]) return repo.files["draft.txt"] === undefined ? "draft.txt is no longer in the folder: its text is lost." : "The text of draft.txt has changed.";
      if (history(repo).some((c) => Object.hasOwn(c.tree, "draft.txt"))) return "draft.txt is in a commit.";
      return Object.hasOwn(repo.index, "draft.txt") ? "draft.txt is still chosen for the next commit." : "";
    } },
    { check: "price-saved", label: "Opening the new commit", wants: "one new commit that changes only prices.txt", read: ({ repo, start }) => {
      if (!has(repo.files["prices.txt"], "Oak lamp: €22")) return `prices.txt is ${oneLine(repo.files["prices.txt"])}. The good work was lost.`;
      const list = written(repo, start);
      if (!list.length) return "There is no new commit yet.";
      const c = list.find((x) => touched(repo, x).join() !== "prices.txt");
      return c ? `The commit ${say(title(c))} changes ${touched(repo, c).length ? names(touched(repo, c)) : "nothing"}.` : has(text(repo, "prices.txt"), "Oak lamp: €22") ? "" : "The new price is in no commit.";
    } },
  ],
};

// ---- 5. Private files -----------------------------------------------------------------------------

const KEY = "MAIL_KEY=blue-boat-4\n";
const ignore = {
  id: "atlas.forms-git-ignore", kind: "activity",
  title: "What must never be saved",
  summary: "Leave keys and generated files out, and repair a key that was already saved.",
  skills: ["web.git-private.apply"],
  concept: [
    "Some files have no place in a commit: keys and passwords, because everybody who gets the repository can read them; and files that a program makes again by itself.",
    "A file called .gitignore lists what Git must not see, one rule on each line. photos/ is a whole folder, *.log is every name that ends with .log.",
    ".gitignore changes nothing for a file that is already in a commit. Git still follows it. git rm --cached secret.txt stops that, and leaves the file in the folder.",
    "The old commits still hold the key. Deleting it today does not erase the past. The only safe answer is to ask for a new key, and to stop the old one.",
  ],
  example: "echo \"*.log\" > .gitignore\necho \"photos/\" >> .gitignore\ngit rm --cached errors.log\ngit add .gitignore\ngit status\ngit commit -m \"Stop following the logs\"",
  brief: "The key that sends the shop's emails is in .env, and .env is in the first commit. A program has also filled the dist folder. The mail company has just given you a new key: red-harbor-7.",
  tasks: [
    "Write a .gitignore that hides .env and the dist folder.",
    "Make Git stop following .env. The file stays in the folder: the site needs it.",
    "Put the new key in .env, with: echo \"MAIL_KEY=red-harbor-7\" > .env",
    "Save this in a commit. dist and the new key go in no commit.",
  ],
  setup: {
    commits: [{ message: "Add the shop page", files: { ".env": KEY, "index.html": "<h1>Harbor & Pine</h1>\n" } }],
    files: { "dist/index.html": "<h1>Harbor & Pine</h1>\n", "dist/style.css": "h1{color:teal}\n" },
  },
  starter: "git status\ncat .env\n",
  solution: "echo \".env\" > .gitignore\necho \"dist/\" >> .gitignore\ngit rm --cached .env\necho \"MAIL_KEY=red-harbor-7\" > .env\ngit add .gitignore\ngit status\ngit commit -m \"Stop following the mail key and the dist folder\"\ngit status\n",
  solutionNote: "The last git status is empty: .env and dist are in the folder, and Git no longer speaks about them. The old key is still in the first commit, but it opens nothing any more.",
  hints: [
    "The first echo uses > to make the file. The second uses >> to add a line. With > twice, only the last rule stays.",
    "git status still shows .env after .gitignore: it is in a commit. git rm --cached is made for that.",
    "Write the two rules, git rm --cached .env, the new key with echo, git add .gitignore, then the commit.",
  ],
  checks: { "rules-right": ".env and dist are hidden", "key-out": "The last commit does not hold the key", "site-works": "The site still has its new key", "new-key-safe": "The new key and dist are in no commit" },
  skillChecks: { "web.git-private.apply": ["rules-right", "key-out", "site-works", "new-key-safe"] },
  rules: [
    { check: "rules-right", label: "Reading .gitignore in the last commit", wants: "rules that hide .env and dist, and nothing else", read: ({ repo }) => {
      if (repo.files[".gitignore"] === undefined) return "There is no .gitignore in the folder.";
      const seen = (files) => state({ ...repo, files: { ".gitignore": repo.files[".gitignore"], ...files }, index: {}, conflicts: [] }).untracked;
      const shown = seen({ ".env": "", "dist/index.html": "", "dist/new.css": "" }).filter((p) => p !== ".gitignore");
      if (shown.length) return `Git still sees ${names(shown)}.`;
      if (seen({ "index.html": "", "style.css": "" }).filter((p) => p !== ".gitignore").length < 2) return "The rules also hide the pages of the site.";
      return text(repo, ".gitignore") === repo.files[".gitignore"] ? "" : "The rules are in the folder, but not in a commit: the team does not have them.";
    } },
    { check: "key-out", label: "Opening the last commit", wants: "index.html, without .env", read: ({ repo }) => {
      if (Object.hasOwn(treeOf(repo, tipOf(repo)), ".env")) return Object.hasOwn(repo.index, ".env") ? "Git still follows .env." : "Git no longer follows .env, but this is not saved in a commit yet.";
      return text(repo, "index.html") === undefined ? "index.html is no longer in the last commit." : "";
    } },
    { check: "site-works", label: "Starting the site", wants: ".env in the folder, with the new key", read: ({ repo }) => (repo.files[".env"] === undefined ? "There is no .env in the folder: the site cannot send emails." : has(repo.files[".env"], "MAIL_KEY=red-harbor-7") ? "" : `.env holds ${oneLine(repo.files[".env"])}.`) },
    { check: "new-key-safe", label: "Searching every new commit", wants: "no new key, and no file of dist", read: ({ repo, start }) => {
      const list = written(repo, start);
      if (!list.length) return "There is no new commit yet.";
      const bad = list.find((c) => /red-harbor-7/.test(Object.values(c.tree).join())), made = list.find((c) => Object.keys(c.tree).some((p) => p.startsWith("dist/")));
      return bad ? `The commit ${say(title(bad))} holds the new key.` : made ? `The commit ${say(title(made))} holds the dist folder.` : "";
    } },
  ],
};

// ---- 6. Branches --------------------------------------------------------------------------------------

const branches = {
  id: "atlas.forms-git-branches", kind: "activity",
  title: "Two works at the same time",
  summary: "Open a branch for the long work, repair the site on main, then bring both together.",
  skills: ["web.git-branches.apply"],
  concept: [
    "A branch is a line of commits with a name. main is the first one: what the customers see. A new branch starts from where you are, and its commits do not touch main.",
    "git switch -c autumn makes the branch autumn and goes there. git switch main comes back. The files of the folder change with the branch: that is normal, nothing is lost.",
    "git merge autumn brings the work of autumn into the branch where you are. So go to main first. If both sides have new commits, Git writes a commit that joins them.",
    "When a branch is merged, its name is no longer useful. git branch -d autumn removes the name, never the commits. If the work is not merged yet, Git refuses.",
  ],
  example: "git switch -c autumn\necho \"Soup: €6\" > menu.txt\ngit commit -am \"Add the autumn soup\"\ngit switch main\ngit merge autumn\ngit branch -d autumn\ngit log --oneline",
  brief: "You prepare the summer page. It will take days. In the middle of it, a customer says that the phone number of the site is wrong. It must be repaired now, without showing the summer page.",
  tasks: [
    "Make a branch called summer. There, write Summer days: free delivery in banner.txt and save it in a commit.",
    "Go back to main. There, write Phone: 555 0142 in contact.txt and save it in a commit.",
    "Still on main, bring the work of summer in.",
    "Remove the name of the branch summer.",
  ],
  setup: { commits: [{ message: "Add the shop page", files: { "banner.txt": "Welcome\n", "contact.txt": "Phone: 555 0124\n", "index.html": "<h1>Harbor & Pine</h1>\n" } }] },
  starter: "git branch\n",
  solution: "git switch -c summer\necho \"Summer days: free delivery\" > banner.txt\ngit commit -am \"Announce the free delivery of the summer\"\ngit switch main\necho \"Phone: 555 0142\" > contact.txt\ngit commit -am \"Correct the phone number\"\ngit merge summer\ngit branch -d summer\ngit log --oneline\n",
  solutionNote: "Between the two commits, main had the right phone number and the old banner: the customers never saw a half-finished page. The merge kept both changes because they are in different files.",
  hints: [
    "After git switch main, look with cat banner.txt: the summer text is not there. It waits on its branch.",
    "git merge brings the other branch to where you are. If you are on summer, it goes the wrong way.",
    "Switch to a new branch, echo, commit, switch to main, echo, commit, merge summer, branch -d summer.",
  ],
  checks: { "apart": "The two works were done apart", "together": "main has both", "tidy": "You are on main, and the old name is gone" },
  skillChecks: { "web.git-branches.apply": ["apart", "together", "tidy"] },
  rules: [
    { check: "apart", label: "Following the two lines of commits", wants: "a line with only the summer text, and a line with only the phone number", read: ({ repo, start }) => {
      const all = own(Object.values(repo.commits).filter((c) => !Object.hasOwn(start.commits, c.id)));
      const [summer, phone] = ["banner.txt", "contact.txt"].map((p) => all.find((c) => touched(repo, c).includes(p)));
      if (!summer) return "No commit changes banner.txt yet.";
      if (!phone) return "No commit changes contact.txt yet.";
      if (summer === phone) return `The commit ${say(title(summer))} holds both works.`;
      if (within(repo, summer.id, phone.id)) return "The phone number was repaired on top of the summer page. The customers would see both.";
      return within(repo, phone.id, summer.id) ? "The summer page was started after the repair. Here, it comes first, on its own branch." : "";
    } },
    { check: "together", label: "Opening the last commit of main", wants: "the summer text and the right phone number", read: ({ repo }) => {
      const main = tipOf(repo, "main");
      if (!has(text(repo, "contact.txt", main), "Phone: 555 0142")) return `On main, contact.txt is ${oneLine(text(repo, "contact.txt", main))}.`;
      if (!has(text(repo, "banner.txt", main), "Summer days: free delivery")) return `On main, banner.txt is ${oneLine(text(repo, "banner.txt", main))}.`;
      return unsaved(repo);
    } },
    { check: "tidy", label: "Writing git branch", wants: "only main", read: ({ repo, start }) => {
      if (!written(repo, start, tipOf(repo, "main")).length) return "main has no new commit yet.";
      if (repo.head !== "main") return `You are on ${say(repo.head)}.`;
      const rest = Object.keys(repo.branches).filter((b) => b !== "main");
      return rest.length ? `There is still a branch called ${names(rest)}.` : "";
    } },
  ],
};

// ---- 7. A conflict ----------------------------------------------------------------------------------------

const conflict = {
  id: "atlas.forms-git-conflict", kind: "activity",
  title: "The same line, changed twice",
  summary: "Read the marks of a conflict, decide, and finish the merge.",
  skills: ["web.git-conflict.apply"],
  concept: [
    "When two branches change the same lines, Git cannot choose. It stops the merge and asks you. This is not an error, and nothing is lost.",
    "In the file, Git writes both versions. Between <<<<<<< HEAD and ======= is the text of the branch where you are. Between ======= and >>>>>>> autumn is the text of the other branch.",
    "Decide what the file must say. It can be one side, the other, or a mix of both. Write that text and remove the three marks. In an editor, you change the lines. Here, write the whole file again with echo.",
    "Then git add says: this file is solved. git commit finishes the merge. If you are lost, git merge --abort goes back to before the merge.",
  ],
  example: "git merge autumn\ngit status\ncat menu.txt\necho \"Soup: €6\" > menu.txt\necho \"Bread: free\" >> menu.txt\ngit add menu.txt\ngit commit -m \"Merge the autumn menu\"",
  brief: "On main, you raised the delivery to €6. At the same time, Ana prepared a sale on the branch sale: the lamp at €20 until Sunday. Both of you changed offer.txt. The boss wants the new delivery and the sale price.",
  tasks: [
    "Bring the branch sale into main. Git stops on offer.txt: read the two versions.",
    "Write offer.txt again with three lines: Oak lamp, then Price: €20 until Sunday, then Delivery: €6.",
    "Tell Git that the file is solved, and finish the merge.",
    "Keep the other changes of both branches.",
  ],
  setup: {
    commits: [
      { message: "Add the offer of the week", files: { "offer.txt": "Oak lamp\nPrice: €24\nDelivery: €5\n", "banner.txt": "Welcome\n", "terms.txt": "Returns: 14 days\n" } },
      { message: "Prepare the sale of the oak lamp", branch: "sale", author: "Ana", files: { "offer.txt": "Oak lamp\nPrice: €20 until Sunday\nDelivery: €5\n", "banner.txt": "Sale until Sunday\n" } },
      { message: "Raise the delivery price", files: { "offer.txt": "Oak lamp\nPrice: €24, taxes included\nDelivery: €6\n", "terms.txt": "Returns: 30 days\n" } },
    ],
  },
  starter: "git log --oneline --all\ngit merge sale\ngit status\ncat offer.txt\n",
  solution: "git merge sale\ncat offer.txt\necho \"Oak lamp\" > offer.txt\necho \"Price: €20 until Sunday\" >> offer.txt\necho \"Delivery: €6\" >> offer.txt\ngit add offer.txt\ngit status\ngit commit -m \"Merge the sale, with the new delivery price\"\ngit log --oneline\n",
  solutionNote: "Only offer.txt needed you. Git had already joined banner.txt, which only Ana changed, and terms.txt, which only you changed.",
  hints: [
    "cat offer.txt shows the two versions. Neither one alone is what the boss wants.",
    "The first echo uses > and starts the file again, so the marks disappear. The next two use >> and add a line.",
    "After the three lines: git add offer.txt, then git commit -m \"…\". Without the commit, the merge is not finished.",
  ],
  checks: { "merged": "The two branches are joined", "right-text": "The offer says what the boss wants", "no-marks": "No mark of the conflict is left", "nothing-lost": "The other changes are kept" },
  skillChecks: { "web.git-conflict.apply": ["merged", "right-text", "no-marks", "nothing-lost"] },
  rules: [
    { check: "merged", label: "Following the history of main", wants: "a finished merge that holds the commits of both branches", read: ({ repo, start }) => {
      if (repo.merging) return repo.conflicts.length ? `The merge waits for you: ${names(repo.conflicts)} is not solved.` : "The conflict is solved, but the merge has no commit yet.";
      const main = tipOf(repo, "main");
      if (rebuilt(repo, start, main)) return rebuilt(repo, start, main);
      return within(repo, start.branches.sale, main) ? "" : "main does not have the commits of the branch sale.";
    } },
    { check: "right-text", label: "Opening offer.txt on main", wants: "Oak lamp / Price: €20 until Sunday / Delivery: €6", read: ({ repo }) => { const v = text(repo, "offer.txt", tipOf(repo, "main")); return has(v, "Oak lamp\nPrice: €20 until Sunday\nDelivery: €6") ? "" : `The last commit says ${oneLine(v)}.`; } },
    { check: "no-marks", label: "Searching for <<<<<<<, ======= and >>>>>>>", wants: "no mark in the folder, and none in a commit", read: ({ repo, start }) => {
      const file = Object.keys(repo.files).find((p) => MARKERS.test(repo.files[p]));
      if (file) return `${file} still has marks of the conflict.`;
      const c = written(repo, start).find((x) => MARKERS.test(Object.values(x.tree).join("\n")));
      if (c) return `The commit ${say(title(c))} holds marks of the conflict.`;
      return within(repo, start.branches.sale, tipOf(repo, "main")) ? "" : "The branches are not joined yet, so nothing is proven.";
    } },
    { check: "nothing-lost", label: "Opening the two other files on main", wants: "the banner of Ana, and your 30 days", read: ({ repo }) => {
      const main = tipOf(repo, "main");
      if (!has(text(repo, "banner.txt", main), "Sale until Sunday")) return `On main, banner.txt is ${oneLine(text(repo, "banner.txt", main))}.`;
      return has(text(repo, "terms.txt", main), "Returns: 30 days") ? "" : `On main, terms.txt is ${oneLine(text(repo, "terms.txt", main))}.`;
    } },
  ],
};

// ---- 8. A team -----------------------------------------------------------------------------------------------

const share = {
  id: "atlas.forms-git-share", kind: "activity",
  title: "Work with a team",
  summary: "Send your commits, receive those of the others, and share a branch.",
  skills: ["web.git-share.apply"],
  concept: [
    "A team shares one repository on a server, such as GitHub. Each person has a full copy. The server is called origin.",
    "git push sends your commits. git pull brings those of the others and joins them with yours. Nothing leaves your computer before a push.",
    "If somebody pushed before you, the server refuses your push: it has commits that you do not have. Pull first, then push again. Never answer with --force: it would erase the work of the others.",
    "git fetch only looks: it updates origin/main, your picture of the server, and changes none of your files. Then git status says if you are ahead or behind.",
    "The server does not know a new branch. The first time, write git push -u origin and its name. After that, git push is enough.",
  ],
  example: "git push\ngit pull\ngit push\ngit switch -c autumn\necho \"Soup: €6\" > autumn.txt\ngit add autumn.txt\ngit commit -m \"Add the autumn soup\"\ngit push -u origin autumn",
  brief: "You have saved a new stool page, but nobody else can see it. Ana has worked too. Send your commit, then start the gift cards on a branch that Ana can read.",
  tasks: [
    "Send your commit to the server. If the server refuses, read why.",
    "The work of Ana and yours are both in main, on your computer and on the server.",
    "Make a branch called gift-cards. There, write Gift cards from €10 in gift.txt and save it in a commit.",
    "Send this branch to the server. main does not have gift.txt yet.",
  ],
  setup: {
    remote: true,
    commits: [
      { message: "Add the shop page", files: { "index.html": "<h1>Harbor & Pine</h1>\n", "hours.txt": "Open from 9 to 18\n" } },
      { message: "Open on Saturday", colleague: true, author: "Ana", files: { "hours.txt": "Open from 9 to 18, also on Saturday\n" } },
      { message: "Add the stool page", pushed: false, files: { "stool.html": "<h1>Bar stool: €35</h1>\n" } },
    ],
  },
  starter: "git status\ngit push\n",
  solution: "git push\ngit pull\ngit log --oneline\ngit push\ngit switch -c gift-cards\necho \"Gift cards from €10\" > gift.txt\ngit add gift.txt\ngit commit -m \"Start the gift cards\"\ngit push -u origin gift-cards\n",
  solutionNote: "The first push was refused and nothing was lost. git pull wrote a commit that joins the work of Ana and yours, and the server accepted the second push. On a new computer, the first git pull may ask how to join the two works: see “A new computer”, at the end of this module.",
  hints: [
    "The answer of the server says what to do: it has work that you do not have.",
    "git pull, then git push. Look at git log --oneline between the two.",
    "For the branch: git switch -c gift-cards, echo, git add gift.txt, git commit, then git push -u origin gift-cards.",
  ],
  checks: { "both-there": "The server has the work of Ana and yours", "branch-shared": "The server has the branch gift-cards", "main-ready": "main does not have the gift cards yet", "in-step": "You and the server have the same commits" },
  skillChecks: { "web.git-share.apply": ["both-there", "branch-shared", "main-ready", "in-step"] },
  rules: [
    { check: "both-there", label: "Opening main on the server", wants: "the hours of Ana and your stool page", read: ({ repo, start }) => {
      const main = repo.remote.main, tree = treeOf(repo, main);
      if (!within(repo, start.remote.main, main)) return "The commit of Ana is no longer on the server.";
      if (tree["stool.html"] === undefined) return "The stool page is not on the server.";
      return has(tree["hours.txt"], "Open from 9 to 18, also on Saturday") ? "" : `On the server, hours.txt is ${oneLine(tree["hours.txt"])}.`;
    } },
    { check: "branch-shared", label: "Opening gift-cards on the server", wants: "gift.txt with the text of the brief", read: ({ repo }) => {
      const id = repo.remote["gift-cards"];
      if (!id) return repo.branches["gift-cards"] ? "The branch gift-cards is on your computer only." : "There is no branch called gift-cards.";
      return has(treeOf(repo, id)["gift.txt"], "Gift cards from €10") ? "" : `On this branch, gift.txt is ${oneLine(treeOf(repo, id)["gift.txt"])}.`;
    } },
    { check: "main-ready", label: "Looking for gift.txt in main", wants: "no gift.txt, here or on the server", read: ({ repo }) => {
      if (!history(repo, tipOf(repo, "gift-cards")).some((c) => Object.hasOwn(c.tree, "gift.txt"))) return Object.hasOwn(treeOf(repo, tipOf(repo, "main")), "gift.txt") ? "gift.txt was saved on main." : "gift.txt is in no commit of the branch gift-cards yet.";
      return [tipOf(repo, "main"), repo.remote.main].some((id) => Object.hasOwn(treeOf(repo, id), "gift.txt")) ? "gift.txt was saved on main." : "";
    } },
    { check: "in-step", label: "Comparing each branch with the server", wants: "the same last commit on both sides, and nothing left to save", read: ({ repo }) => {
      for (const b of ["main", "gift-cards"]) if (!tipOf(repo, b) || tipOf(repo, b) !== repo.remote[b]) return `${b} is not the same here and on the server.`;
      return unsaved(repo);
    } },
  ],
};

// ---- 9. Undo what is shared ---------------------------------------------------------------------------------------

const back = {
  id: "atlas.forms-git-back", kind: "activity",
  title: "Undo what is already saved",
  summary: "Rewrite a commit that is only yours, and reverse one that everybody has.",
  skills: ["web.git-undo.apply", "web.git-share.apply"],
  concept: [
    "There are two ways to undo a commit. The question is always the same: does somebody else already have it?",
    "Nobody has it: git reset --soft HEAD~1 takes the last commit back, and keeps its changes, already chosen. You can add something and commit again. git reset --hard also throws away the changes, so think twice.",
    "It is on the server: do not remove it. git revert 3f2a1bc writes a new commit that does the opposite. The history stays true, and your colleagues have no problem at the next pull.",
    "git revert works for an old commit too, and leaves the later ones in place.",
  ],
  example: "git log --oneline\ngit reset --soft HEAD~1\ngit add menu.txt\ngit commit -m \"Add the soup and its price\"\ngit revert HEAD~1\ngit push",
  brief: "On the server, a commit divided every price by two: the shop loses money. And your last commit, called wip, is not ready: it forgot faq.txt. It is still only on your computer.",
  tasks: [
    "Take back your last commit, wip, and save its work again with faq.txt in the same commit, and a useful message.",
    "Find the commit that divided the prices, and reverse it with a new commit. Everything done after it stays.",
    "Send your work. Every commit that was on the server is still there.",
  ],
  setup: {
    remote: true,
    commits: [
      { message: "Add the price list", files: { "prices.txt": "Oak lamp: €24\nPine desk: €96\n", "index.html": "<h1>Harbor & Pine</h1>\n" } },
      { message: "Prepare the new list", author: "Sam", files: { "prices.txt": "Oak lamp: €12\nPine desk: €48\n" } },
      { message: "Add the opening hours", author: "Ana", files: { "hours.txt": "Open from 9 to 18\n" } },
      { message: "wip", pushed: false, files: { "returns.txt": "You can send back a lamp for 30 days.\n" } },
    ],
    files: { "faq.txt": "Can I send back a lamp? Yes: see returns.txt\n" },
  },
  starter: "git status\ngit log --oneline\n",
  solution: "git log --oneline\ngit reset --soft HEAD~1\ngit add faq.txt\ngit commit -m \"Explain how to send back a lamp\"\ngit log --oneline -- prices.txt\ngit show HEAD~2\ngit revert HEAD~2\ngit push\ngit log --oneline\n",
  solutionNote: "The order matters: reset takes back the last commit, so it comes before the revert. After the new commit, the one of Sam is two steps before HEAD. Its name works too, in place of HEAD~2.",
  hints: [
    "Which of the two commits is on the server? git status says how many commits are only yours.",
    "git reset --soft HEAD~1 keeps returns.txt, already chosen. Add faq.txt and commit again.",
    "git log --oneline -- prices.txt gives the name of the wrong commit. Write git revert and this name, then git push.",
  ],
  checks: { "redone": "wip is replaced by one complete commit", "prices-right": "The prices are right again", "others-kept": "The work of the others is still there", "sent": "The server has everything" },
  skillChecks: { "web.git-undo.apply": ["redone", "prices-right", "others-kept"], "web.git-share.apply": ["others-kept", "sent"] },
  rules: [
    { check: "redone", label: "Looking for returns.txt in the history", wants: "one commit that holds returns.txt and faq.txt, and no commit called wip", read: ({ repo, start }) => {
      if (history(repo).some((c) => title(c) === "wip")) return "The commit wip is still there.";
      const c = own(history(repo)).find((x) => touched(repo, x).includes("returns.txt") && Object.hasOwn(x.tree, "returns.txt"));
      if (!c) return repo.files["returns.txt"] === undefined ? "returns.txt is lost." : "returns.txt is in no commit.";
      if (touched(repo, c).join() !== "faq.txt,returns.txt") return `The commit ${say(title(c))} changes ${names(touched(repo, c))}.`;
      return messageProblem([c]) || (text(repo, "faq.txt") === start.files["faq.txt"] ? "" : "The text of faq.txt has changed.");
    } },
    { check: "prices-right", label: "Opening prices.txt in the last commit", wants: "Oak lamp: €24 / Pine desk: €96", read: ({ repo }) => (has(text(repo, "prices.txt"), "Oak lamp: €24\nPine desk: €96") ? "" : `The last commit says ${oneLine(text(repo, "prices.txt"))}.`) },
    { check: "others-kept", label: "Looking for the old commits", wants: "the three commits of the server, the hours of Ana, and a new commit that reverses", read: ({ repo, start }) => {
      if (!within(repo, start.remote.main, tipOf(repo))) return "A commit that the server has is gone from your history.";
      if (!has(text(repo, "hours.txt"), "Open from 9 to 18")) return "The opening hours of Ana are gone.";
      return own(written(repo, start)).some((c) => touched(repo, c).includes("prices.txt")) ? "" : "No new commit changes prices.txt yet.";
    } },
    { check: "sent", label: "Comparing main with the server", wants: "the same last commit on both sides, and nothing left to save", read: ({ repo, start }) => (repo.remote.main === start.remote.main ? "The server has received nothing." : repo.remote.main !== tipOf(repo, "main") ? "main is not the same here and on the server." : unsaved(repo)) },
  ],
};

// ---- Project -----------------------------------------------------------------------------------------------------------

const LEGAL = "Harbor & Pine, 12 Dock Road\nReturns: 30 days\n";
const project = {
  id: "atlas.forms-git-week", kind: "project",
  title: "Project: a week at the shop",
  summary: "A key, a branch, a mistake of last month, a colleague and a conflict: bring all of it to the server.",
  skills: ["web.git-save.apply", "web.git-private.apply", "web.git-branches.apply", "web.git-undo.apply", "web.git-conflict.apply", "web.git-share.apply"],
  concept: [
    "This project uses the commands of the whole module. No new one is needed.",
    "Work in small steps, and look after each one: git status for the folder, git log --oneline --all for the history.",
    "Before you undo a commit, ask if somebody else has it. Before you push, ask if somebody pushed before you.",
  ],
  example: "git status\ngit log --oneline --all\ngit log --oneline -- menu.txt\ngit show HEAD~1\ngit diff main autumn",
  brief: "It is Monday. The winter sale starts on Friday. A key lies in the folder, the legal notice has disappeared from the site, and Ana works on the same files as you.",
  tasks: [
    "The key of .env goes in no commit: hide it with a .gitignore, and save this rule.",
    "On a branch called winter, put the oak lamp at €22 in prices.txt, write Winter sale: until 31 January in winter.txt, and save. Keep this branch until the end.",
    "On main, a commit that is already on the server removed the text of legal.txt. Find it, and reverse it with a new commit.",
    "Bring winter and the work of Ana into main. prices.txt must say Oak lamp: €22, then Pine desk: €99, then Bar stool: €35.",
    "Send main to the server.",
  ],
  setup: {
    remote: true,
    commits: [
      { message: "Add the shop page", files: { "index.html": "<h1>Harbor & Pine</h1>\n", "legal.txt": LEGAL, "prices.txt": "Oak lamp: €24\nPine desk: €96\n" } },
      { message: "Shorten the pages", author: "Sam", files: { "legal.txt": "\n", "index.html": "<h1>Harbor & Pine</h1>\n<p>Lamps and desks</p>\n" } },
      { message: "Add the opening hours", files: { "hours.txt": "Open from 9 to 18\n" } },
      { message: "Raise two prices and sell the stool", colleague: true, author: "Ana", files: { "prices.txt": "Oak lamp: €25\nPine desk: €99\nBar stool: €35\n" } },
    ],
    files: { ".env": "MAIL_KEY=red-harbor-7\n" },
  },
  starter: "git status\ngit log --oneline\n",
  solution: `echo ".env" > .gitignore
git add .gitignore
git commit -m "Hide the mail key"

git switch -c winter
echo "Oak lamp: €22" > prices.txt
echo "Pine desk: €96" >> prices.txt
echo "Winter sale: until 31 January" > winter.txt
git add prices.txt winter.txt
git commit -m "Prepare the winter sale"

git switch main
git log --oneline -- legal.txt
git show HEAD~2
git restore --source HEAD~3 legal.txt
git commit -am "Bring back the legal notice"
git merge winter

git pull
cat prices.txt
echo "Oak lamp: €22" > prices.txt
echo "Pine desk: €99" >> prices.txt
echo "Bar stool: €35" >> prices.txt
git add prices.txt
git commit -m "Merge the prices of Ana with the winter sale"
git push
git status
`,
  solutionNote: "git revert would also have removed “Lamps and desks” from index.html, because the commit of Sam did two things. Here, only the file was brought back, from the commit before. This is why a commit should hold one idea. A full revert is accepted too.",
  hints: [
    "Start with .gitignore: then git add . can no longer take the key by mistake.",
    "git log --oneline -- legal.txt shows two commits. git show says which one removed the text. git revert and its name write the opposite.",
    "git push is refused because Ana pushed before you. After git pull, prices.txt has a conflict: write its three lines again, git add, git commit, git push.",
  ],
  checks: {
    "key-safe": "The key is hidden, and in no commit", "winter-branch": "The sale was prepared on its branch", "legal-back": "The legal notice is back, and the history is whole",
    "prices-agreed": "The prices of both are there", "team-kept": "The work of Ana is kept", "all-sent": "The server has everything",
  },
  skillChecks: {
    "web.git-save.apply": ["winter-branch", "all-sent"], "web.git-private.apply": ["key-safe"], "web.git-branches.apply": ["winter-branch"],
    "web.git-undo.apply": ["legal-back"], "web.git-conflict.apply": ["prices-agreed", "team-kept"], "web.git-share.apply": ["team-kept", "all-sent"],
  },
  rules: [
    { check: "key-safe", label: "Searching for the key", wants: ".env in the folder, hidden by a saved .gitignore, and in no commit", read: ({ repo }) => {
      if (repo.files[".env"] === undefined) return ".env is no longer in the folder: the site cannot send emails.";
      const c = Object.values(repo.commits).find((x) => /red-harbor-7/.test(Object.values(x.tree).join()));
      if (c) return `The commit ${say(title(c))} holds the key.`;
      if (Object.hasOwn(repo.index, ".env")) return ".env is chosen for the next commit.";
      if (state(repo).untracked.includes(".env")) return "Git still sees .env.";
      return text(repo, ".gitignore", tipOf(repo, "main")) === undefined ? "The rule that hides .env is not saved on main." : "";
    } },
    { check: "winter-branch", label: "Following the branch winter", wants: "a branch with the lamp at €22 and winter.txt, joined to main", read: ({ repo, start }) => {
      const id = tipOf(repo, "winter");
      if (!id) return "There is no branch called winter.";
      const list = own(written(repo, start, id)).filter((c) => touched(repo, c).includes("winter.txt"));
      if (!list.length) return "No commit of this branch adds winter.txt.";
      if (!has(treeOf(repo, id)["winter.txt"], "Winter sale: until 31 January")) return `On winter, winter.txt is ${oneLine(treeOf(repo, id)["winter.txt"])}.`;
      if (!/^Oak lamp: €22$/m.test(treeOf(repo, id)["prices.txt"] ?? "")) return `On winter, prices.txt is ${oneLine(treeOf(repo, id)["prices.txt"])}.`;
      return messageProblem(list) || (within(repo, id, tipOf(repo, "main")) ? "" : "main does not have the commits of winter.");
    } },
    { check: "legal-back", label: "Opening legal.txt on main", wants: "the address and the 30 days, in a new commit, with every old commit still there", read: ({ repo, start }) => {
      const main = tipOf(repo, "main");
      return rebuilt(repo, start, main) || (has(text(repo, "legal.txt", main), LEGAL) ? "" : `On main, legal.txt is ${oneLine(text(repo, "legal.txt", main))}.`);
    } },
    { check: "prices-agreed", label: "Opening prices.txt on main", wants: "Oak lamp: €22 / Pine desk: €99 / Bar stool: €35", read: ({ repo }) => { const v = text(repo, "prices.txt", tipOf(repo, "main")); return has(v, "Oak lamp: €22\nPine desk: €99\nBar stool: €35") ? "" : MARKERS.test(v ?? "") ? "prices.txt was saved with the marks of the conflict." : `The last commit says ${oneLine(v)}.`; } },
    { check: "team-kept", label: "Looking for the commit of Ana", wants: "her commit in your main, and the opening hours", read: ({ repo, start }) => (!within(repo, start.remote.main, tipOf(repo, "main")) ? "main does not have the commit of Ana." : has(text(repo, "hours.txt", tipOf(repo, "main")), "Open from 9 to 18") ? "" : "The opening hours are gone.") },
    { check: "all-sent", label: "Comparing main with the server", wants: "the same last commit on both sides, and nothing left to save", read: ({ repo, start }) => (repo.remote.main === start.remote.main ? "The server has received nothing." : repo.remote.main !== tipOf(repo, "main") ? "main is not the same here and on the server." : repo.head !== "main" ? `You are on ${say(repo.head)}, not on main.` : unsaved(repo)) },
  ],
};

// ---- 11. A second search in the history --------------------------------------------

const PHONE = /555 ?01\d\d/;
const phoneOf = (tree) => PHONE.exec(tree["contact.html"] ?? "")?.[0].replace(" ", "") ?? null;
const lost = {
  id: "atlas.forms-git-lost", kind: "activity",
  title: "The phone number that disappeared",
  summary: "A line has left a page and nobody said so: find when, and what it was.",
  skills: ["web.git-read.apply"],
  concept: [
    "A line that is not in the file any more cannot be found in the file. It is in the history: each commit keeps the whole folder as it was.",
    "Two ways lead to it. Open the commits of one file, one by one, with git show, and look for a line that starts with -. Or read the file at several moments, with git show HEAD~3:menu.txt, and find the first one where the line is missing.",
    "A line with - followed by a similar line with + is a change. A line with - alone has really gone.",
    "People often remove a line by accident, while they do something else. The message then speaks about the other thing. This is one more reason to run git diff before each commit.",
  ],
  example: "git log --oneline -- menu.txt\ngit show HEAD~2\ngit show HEAD~3:menu.txt\ngit diff HEAD~3 HEAD -- menu.txt",
  brief: "Harbor & Pine used to get ten calls a day. For two weeks, the phone has been silent: the number is not on the contact page any more. The boss wants to know which commit took it away, and which number to put back.",
  tasks: [
    "Find the commit after which contact.html has no phone number.",
    "Write its name in answer.txt, with: echo \"the seven signs\" > answer.txt",
    "Add the number that customers could read just before, with: echo \"the number\" >> answer.txt",
    "Only read the history: do not repair the page yet, and do not commit.",
  ],
  setup: {
    commits: [
      { message: "Add the contact page", files: { "contact.html": "<h1>Contact</h1>\n<p>Open from 9 to 18</p>\n<p>Phone: 555 0100</p>\n", "index.html": "<h1>Harbor & Pine</h1>\n" } },
      { message: "Remove the old phone number", author: "Ana", files: { "contact.html": "<h1>Contact</h1>\n<p>Open from 9 to 18</p>\n<p>Phone: 555 0142</p>\n" } },
      { message: "Show the oak lamp", files: { "index.html": "<h1>Harbor & Pine</h1>\n<p>Oak lamp: €24</p>\n" } },
      { message: "Add the address to the contact page", author: "Ana", files: { "contact.html": "<h1>Contact</h1>\n<p>Open from 9 to 18</p>\n<p>Phone: 555 0142</p>\n<p>12 Harbor Street</p>\n" } },
      { message: "Correct the opening hours", author: "Sam", files: { "contact.html": "<h1>Contact</h1>\n<p>Open from 10 to 18</p>\n<p>12 Harbor Street</p>\n" } },
      { message: "Check the contact page", author: "Ana", files: { "contact.html": "<h1>Contact us</h1>\n<p>Open from 10 to 18</p>\n<p>12 Harbor Street</p>\n" } },
      { message: "Prepare the spring sale", files: { "index.html": "<h1>Harbor & Pine, spring sale</h1>\n<p>Oak lamp: €24</p>\n" } },
    ],
  },
  starter: "git log --oneline\n",
  solution: "git log --oneline -- contact.html\ngit show ca70709\necho \"ca70709\" > answer.txt\necho \"555 0142\" >> answer.txt\ncat answer.txt\n",
  solutionNote: "Sam corrected the hours, and the line of the phone left at the same time. “Remove the old phone number” looks guilty, but it wrote the new number. The number to put back is 555 0142, not the 555 0100 of the first commit. The next step would be a small commit that puts the line back, with a message that says so.",
  hints: [
    "Start with the commits of the page: git log --oneline -- contact.html. One message speaks about the phone. Check it before you believe it.",
    "Open them with git show. In a change, a line with + follows the line with -. Look for a phone line with - and no phone line with +.",
    "The commit about the opening hours also removed the phone. The lines with - show the number as it was just before.",
  ],
  checks: { "right-commit": "The right commit is named", "right-number": "The number to put back is right", "only-read": "The history and the site are unchanged" },
  skillChecks: { "web.git-read.apply": ["right-commit", "right-number", "only-read"] },
  rules: [
    { check: "right-commit", label: "Reading the first line of answer.txt", wants: "the name of the commit that took the number away", read: ({ repo }) => {
      const found = namedCommit(repo);
      if (typeof found === "string") return found;
      const before = phoneOf(treeOf(repo, found.parents[0])), after = phoneOf(found.tree);
      if (before && !after) return "";
      return `${say(found.id)} is the commit ${say(title(found))}. ${after ? "After it, the page still has a phone number." : "Before it, the number was already gone."}`;
    } },
    { check: "right-number", label: "Reading the last line of answer.txt", wants: "the number that customers could read just before that commit", read: ({ repo }) => {
      const lines = (repo.files["answer.txt"] ?? "").trim().split("\n");
      if (lines.length < 2) return "answer.txt has no second line yet.";
      const digits = lines.at(-1).replace(/\D/g, "");
      if (digits === "5550142") return "";
      return `The last line of answer.txt is ${say(lines.at(-1).trim())}.${digits === "5550100" ? " This number is older: the page had another one later." : ""}`;
    } },
    onlyRead,
  ],
};

// ---- 12. A computer that Git does not know ---------------------------------------------------------------------------------------

const settings = (repo) => ({ all: repo.settings?.global ?? {}, here: repo.settings?.local ?? {} });
const computer = {
  id: "atlas.forms-git-computer", kind: "activity",
  title: "A new computer",
  summary: "The first day with Git on a real computer: say who you are, and make three choices once.",
  skills: ["web.git-share.apply"],
  concept: [
    "Until now, the computer of this module was ready. On yours, Git knows nobody. At the first commit, it stops: “Please tell me who you are.” Nothing is broken, and you answer once.",
    "git config keeps a setting: a name, then its value. git config user.name shows it. git config user.name \"Ana Silva\" writes it. Put quotes around a value of several words: without them, Git keeps only the first one, and says nothing.",
    "--global means: for all the repositories of this computer. Without it, the setting is for this folder only, and the next project asks the same question again.",
    "Your name and your email go in each commit, and everybody who can read the repository can read them. For a public project, use an address that you accept to show. GitHub can give you one that hides yours.",
    "git pull may stop too, the first time that you and somebody else have both worked: “Need to specify how to reconcile divergent branches.” Git asks how to join the two. pull.rebase false means: with a commit that joins them, as in this module. The other way, rebase, writes your commits again. Follow the habit of your team.",
    "Last, a new repository starts on a branch called master, or main, depending on the settings. init.defaultBranch main gives the name that GitHub uses.",
  ],
  example: "git config --global user.name \"Ana Silva\"\ngit config --global user.email ana@example.com\ngit config user.name\ngit config --global --list",
  brief: "Noor starts today at Harbor & Pine, with a new computer. The folder of the shop is on it, and Noor has already changed the hours. Ana has sent her work in the meantime. Set up the computer, then send the new hours.",
  tasks: [
    "Tell Git the name Noor Haddad and the email noor@harborpine.example, for all the repositories of this computer.",
    "Save the change of hours.txt in a commit, with a message that says what it brings.",
    "For all the repositories too, choose main as the name of the first branch, and false for pull.rebase.",
    "Bring the work of Ana, then send yours. Ana's commit and yours are both on the server.",
  ],
  setup: {
    remote: true, newComputer: true,
    commits: [
      { message: "Add the shop page", author: "Ana", files: { "index.html": "<h1>Harbor & Pine</h1>\n", "hours.txt": "Open from 9 to 18\n" } },
      { message: "Show the bar stool", colleague: true, author: "Ana", files: { "index.html": "<h1>Harbor & Pine</h1>\n<p>Bar stool: €35</p>\n" } },
    ],
    files: { "hours.txt": "Open from 10 to 19\n" },
  },
  starter: "git status\ngit commit -am \"Open one hour later\"\n",
  solution: "git commit -am \"Open one hour later\"\ngit config --global user.name \"Noor Haddad\"\ngit config --global user.email noor@harborpine.example\ngit config --global init.defaultBranch main\ngit commit -am \"Open one hour later\"\ngit pull\ngit config --global pull.rebase false\ngit pull\ngit push\ngit log\n",
  solutionNote: "Two refusals, and nothing was lost: Git asked a question each time, and gave the commands of the answer. On a real computer, you do this once. A shared computer is different: leave out --global there, or your name goes in the commits of the next person.",
  hints: [
    "Run the starter and read the answer from the top. Git writes the two commands that it needs: change the name and the email in them.",
    "git config --global user.name \"Noor Haddad\", with the quotes. Then the commit again. The two choices are init.defaultBranch and pull.rebase.",
    "After the commit: git config --global init.defaultBranch main, git config --global pull.rebase false, git pull, git push.",
  ],
  checks: { "who": "Git knows the name and the email, for every repository", "signed": "The new hours are in a commit signed by Noor", "choices": "The two choices are made for every repository", "both-there": "The server has the work of Ana and of Noor" },
  skillChecks: { "web.git-share.apply": ["who", "signed", "choices", "both-there"] },
  rules: [
    { check: "who", label: "Reading the settings of the computer", wants: "Noor Haddad and noor@harborpine.example, with --global", read: ({ repo }) => {
      const { all, here } = settings(repo);
      for (const [key, want] of [["user.name", "Noor Haddad"], ["user.email", "noor@harborpine.example"]]) {
        if (all[key] === undefined) return here[key] === undefined ? `${key} has no value yet.` : `${key} is set for this folder only: the next repository will ask again.`;
        if (all[key].trim() !== want) return `${key} is ${say(all[key])}.${want.startsWith(all[key].trim() + " ") ? " Without quotes, Git keeps only the first word." : ""}`;
        if (here[key] !== undefined && here[key].trim() !== want) return `In this folder, ${key} is ${say(here[key])}, and this one wins over the --global one.`;
      }
      return "";
    } },
    { check: "signed", label: "Opening the commit of the new hours", wants: "the new hours, and Noor Haddad <noor@harborpine.example>", read: ({ repo, start }) => {
      const list = own(written(repo, start)), c = list.find((x) => touched(repo, x).includes("hours.txt"));
      if (!c) return "The new hours are in no commit yet.";
      if (!has(text(repo, "hours.txt"), "Open from 10 to 19")) return `In the last commit, hours.txt is ${oneLine(text(repo, "hours.txt"))}.`;
      const other = list.find((x) => x.author !== "Noor Haddad <noor@harborpine.example>");
      return other ? `The commit ${say(title(other))} is signed ${say(other.author)}. A setting does not change the commits already made.` : messageProblem(list);
    } },
    { check: "choices", label: "Reading the two choices", wants: "init.defaultBranch main and pull.rebase false, with --global", read: ({ repo }) => {
      const { all, here } = settings(repo);
      for (const [key, want] of [["init.defaultBranch", ["main"]], ["pull.rebase", ["false", "no", "off", "0"]]]) {
        const k = key.toLowerCase();
        if (all[k] === undefined) return here[k] === undefined ? `${key} has no value yet.` : `${key} is set for this folder only.`;
        if (!want.includes(all[k].trim())) return `${key} is ${say(all[k])}.`;
      }
      return "";
    } },
    { check: "both-there", label: "Opening main on the server", wants: "the bar stool of Ana and the new hours", read: ({ repo, start }) => {
      const tree = treeOf(repo, repo.remote.main);
      if (repo.remote.main === start.remote.main) return "The server has received nothing from this computer yet.";
      if (!within(repo, start.remote.main, repo.remote.main)) return "The commit of Ana is no longer on the server.";
      return has(tree["hours.txt"], "Open from 10 to 19") ? "" : `On the server, hours.txt is ${oneLine(tree["hours.txt"])}.`;
    } },
  ],
};

export const GIT_ITEMS = Object.freeze([first, stage, read, undo, ignore, branches, conflict, share, back, project, lost, computer].map((item, index) => Object.freeze({ ...item, language: "git", version: 1, number: index + 1 })));

// Everything a rule needs: the end of the work, and the folder as it was.
export function playGit(item, code) {
  return { ...runCommands(item.setup, code), start: startOf(item) };
}
