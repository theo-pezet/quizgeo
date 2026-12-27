// ATLAS Module 12: Git commands played in memory.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import * as C from "./forms-curriculum.mjs";
import * as S from "./forms-storage.mjs";
import { GIT_ITEMS, GIT_SKILLS, playGit } from "./git-curriculum.mjs";
import { GIT_LIMITS, history, mergeText, runCommands, words } from "./git-engine.mjs";
import { GIT_COMMANDS, folderWords, gitViewHtml } from "./git-view.mjs";

const item = (name) => GIT_ITEMS.find((i) => i.id === `atlas.forms-git-${name}`);
const grade = (exercise, code) => C.gradeForms(exercise, 0, C.observeRules(exercise, code));
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);
const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

test("every exercise is well formed, and every skill can be proven", () => {
  const covered = new Set();
  for (const i of GIT_ITEMS) {
    assert.deepEqual(Object.keys(i.skillChecks).sort(), [...i.skills].sort(), i.id);
    for (const [skill, checks] of Object.entries(i.skillChecks)) {
      covered.add(skill);
      assert.ok(checks.length && checks.every((c) => i.checks[c]), `${i.id} ${skill}`);
    }
    assert.deepEqual(i.rules.map((r) => r.check), Object.keys(i.checks), i.id);
    assert.equal(i.hints.length, 3);
    assert.equal(C.courseOf(i).module, 12);
  }
  assert.deepEqual([...covered].sort(), Object.keys(GIT_SKILLS).sort());
  assert.ok(C.FORMS_ALL_ITEMS.length <= S.FORMS_STORAGE_LIMITS.works);
});

test("each solution passes; each starter and an empty list fail every check", () => {
  for (const i of GIT_ITEMS) {
    const solved = grade(i, i.solution);
    assert.deepEqual(solved.results.filter((r) => !r.passed), [], i.id);
    assert.ok(Object.values(solved.skills).every(Boolean));
    for (const code of [i.starter, ""]) assert.deepEqual(failed(grade(i, code)), Object.keys(i.checks), i.id);
  }
});

test("every command of a lesson exists here, and every example is written with them", () => {
  const known = /is not a git command|not part of this course|command not found|Use > only|special meaning/;
  for (const i of GIT_ITEMS) for (const text of [i.example, i.solution, i.starter]) for (const s of runCommands({ commits: [{ message: "a b", files: { "menu.txt": "x\n" } }], remote: true }, text).steps) assert.doesNotMatch(s.output.join("\n"), known, `${i.id}: ${s.command}`);
  for (const [command] of GIT_COMMANDS) for (const line of command.replace("git fetch / git pull / git push", "git fetch\ngit pull\ngit push").replace("ls, cat file.txt, rm file.txt", "ls\ncat file.txt\nrm file.txt").split("\n"))
    assert.doesNotMatch(runCommands({ commits: [{ message: "a b", files: { "page.html": "x\n" } }] }, line).steps[0].output.join("\n"), known, line);
});

// [exercise, mistake, text of the solution, replacement, checks that must fail, words of the explanation]
const MUTANTS = [
  ["first", "the hours were not added", "git add hours.txt\n", "", ["second-save"], "only one commit"],
  ["first", "the change came first", /^git init\n/, 'echo "Open from 10 to 19" > hours.txt\ngit init\n', ["first-save", "second-save"], "the old ones are lost"],
  ["first", "one file only", "git add .", "git add index.html", ["first-save"], "hours.txt"],
  ["first", "a message that says nothing", '"Open one hour later"', '"update"', ["messages"], "does not say what changed"],
  ["first", "first commit", '"Add the home page and the opening hours"', '"First commit"', ["messages"], "does not say what changed"],
  ["first", "twice the same message", '"Open one hour later"', '"Add the home page and the opening hours"', ["messages"], "same message"],
  ["first", "another text", '"Open from 10 to 19"', '"Open 10-19"', ["second-save"], "Open 10-19"],
  ["staging", "git add .", "git add prices.txt", "git add .", ["one-idea", "private"], "changes"],
  ["staging", "commit -a", 'git add prices.txt\ngit diff --staged\ngit commit -m', "git commit -am", ["one-idea"], "changes"],
  ["staging", "only the first", 'git add style.css\ngit commit -m "Use navy for the buttons"\n', "", ["one-idea", "all-saved"], "style.css"],
  ["staging", "the private list was deleted", /$/, "rm todo.txt\n", ["private"], "no longer in the folder"],
  ["staging", "the colour was thrown away", "git add style.css", "git restore style.css", ["one-idea", "all-saved"], "style.css"],
  ["read", "the commit with the right title", /462312d/g, "d69f516", ["right-commit"], "from €5 to €7"],
  ["read", "the last commit about it", /462312d/g, "ff7f41c", ["right-commit"], "from €9 to €9"],
  ["read", "not a commit", "echo \"462312d\"", "echo \"summer\"", ["right-commit"], "not the name of a commit"],
  ["read", "the first price", '"€7"', '"€5"', ["old-price"], "€5"],
  ["lost", "the message that looks guilty", /ca70709/g, "2f647a7", ["right-commit"], "still has a phone number"],
  ["lost", "the last commit of the page", /ca70709/g, "b3f5137", ["right-commit"], "already gone"],
  ["lost", "the newest commit", /ca70709/g, "c9e6814", ["right-commit"], "already gone"],
  ["lost", "the commit just before", /ca70709/g, "8c94761", ["right-commit"], "still has a phone number"],
  ["lost", "the older number", "555 0142", "555 0100", ["right-number"], "This number is older"],
  ["lost", "no number", 'echo "555 0142" >> answer.txt\n', "", ["right-number"], "no second line"],
  ["lost", "the page was repaired at once", /$/, 'echo "<p>Phone: 555 0142</p>" >> contact.html\n', ["only-read"], "contact.html"],
  ["read", "one > too few", ">> answer.txt", "> answer.txt", ["right-commit", "old-price"], "not the name of a commit"],
  ["read", "the answer was committed", /$/, 'git add .\ngit commit -m "The answer"\n', ["only-read"], "history has moved"],
  ["undo", "restore everything", "git restore style.css", "git restore .", ["price-saved"], "good work was lost"],
  ["undo", "the draft was deleted", "git restore --staged draft.txt", "git rm --cached draft.txt\nrm draft.txt", ["draft-kept"], "its text is lost"],
  ["undo", "the draft is still chosen", "git restore --staged draft.txt\n", "", ["draft-kept", "price-saved"], "draft.txt"],
  ["undo", "the broken style was saved", "git restore style.css\ngit restore about.html\ngit restore --staged draft.txt\ngit add prices.txt", "git restore about.html\ngit restore --staged draft.txt\ngit add prices.txt style.css", ["style-back", "price-saved"], "broken"],
  ["undo", "the page is still deleted", "git restore about.html\n", "", ["deleted-back"], "not in the folder"],
  ["ignore", "only the rule", "git rm --cached .env\n", "", ["key-out"], "still follows"],
  ["ignore", "the file was deleted too", "git rm --cached .env\necho \"MAIL_KEY=red-harbor-7\" > .env", "git rm .env", ["site-works"], "no .env"],
  ["ignore", "one > too few", '"dist/" >>', '"dist/" >', ["rules-right"], ".env"],
  ["ignore", "too large a rule", '"dist/" >>', '"*" >>', ["rules-right"], "also hide the pages"],
  ["ignore", "the new key was committed", "git rm --cached .env\n", "", ["key-out"], "still follows"],
  ["ignore", "the key first, then everything", /^[\s\S]*$/, 'echo "MAIL_KEY=red-harbor-7" > .env\ngit add .\ngit commit -m "Change the mail key"\n', ["rules-right", "key-out", "new-key-safe"], ".gitignore"],
  ["ignore", "the rules were not chosen", "git add .gitignore\n", "", ["rules-right"], "not in a commit"],
  ["ignore", "the old key", '"MAIL_KEY=red-harbor-7"', '"MAIL_KEY=blue-boat-4"', ["site-works"], "blue-boat-4"],
  ["branches", "everything on main", /git switch -c summer\n|git switch main\n|git merge summer\n|git branch -d summer\n/g, "", ["apart"], "on top of the summer page"],
  ["branches", "the repair on the branch", "git switch main\necho", "echo", ["apart", "together", "tidy"], "on top of the summer page"],
  ["branches", "no merge", "git merge summer\ngit branch -d summer\n", "", ["together", "tidy"], "Welcome"],
  ["branches", "the name is still there", "git branch -d summer\n", "", ["tidy"], "summer"],
  ["conflict", "marks were saved", /echo "Oak lamp" > offer\.txt\n.*\n.*\n/, "", ["right-text", "no-marks"], "<<<<<<< HEAD"],
  ["conflict", "no commit", /git commit -m .*\n/, "", ["merged", "right-text", "no-marks", "nothing-lost"], "no commit yet"],
  ["conflict", "not said to be solved", "git add offer.txt\n", "", ["merged", "right-text", "no-marks", "nothing-lost"], "not solved"],
  ["conflict", "my side only", '"Price: €20 until Sunday"', '"Price: €24, taxes included"', ["right-text"], "€24"],
  ["conflict", "their delivery", '"Delivery: €6"', '"Delivery: €5"', ["right-text"], "€5"],
  ["conflict", "written by hand without a merge", /git merge sale\n/, "", ["merged", "no-marks", "nothing-lost"], "does not have the commits"],
  ["conflict", "gave up", /git add offer.txt[\s\S]*/, "git merge --abort\n", ["merged", "right-text", "no-marks", "nothing-lost"], "does not have the commits"],
  ["share", "stopped at the refusal", "git pull\ngit log --oneline\ngit push\n", "", ["both-there", "in-step"], "not on the server"],
  ["share", "the branch stays here", "git push -u origin gift-cards\n", "", ["branch-shared", "in-step"], "on your computer only"],
  ["share", "push without a name", "git push -u origin gift-cards", "git push", ["branch-shared", "in-step"], "on your computer only"],
  ["share", "the cards on main", /git switch -c gift-cards\n/, "", ["branch-shared", "main-ready", "in-step"], "no branch"],
  ["back", "reset instead of revert", "git revert HEAD~2", "git reset --hard HEAD~3", ["redone", "others-kept", "sent"], "lost"],
  ["back", "faq.txt was forgotten again", "git add faq.txt\n", "", ["redone"], "returns.txt"],
  ["back", "wip again", '"Explain how to send back a lamp"', '"wip"', ["redone"], "wip"],
  ["back", "the wrong commit was reversed", "git revert HEAD~2", "git revert HEAD~1", ["prices-right", "others-kept"], "€12"],
  ["back", "nothing was sent", "git push\n", "", ["sent"], "received nothing"],
  ["back", "--hard loses the work", "git reset --soft", "git reset --hard", ["redone"], "lost"],
  ["computer", "for this folder only", /--global user/g, "user", ["who"], "for this folder only"],
  ["computer", "no quotes around the name", '"Noor Haddad"', "Noor Haddad", ["who", "signed"], "only the first word"],
  ["computer", "the name of the example", '"Noor Haddad"', '"Your Name"', ["who", "signed"], "Your Name"],
  ["computer", "another name wins in the folder", "git config --global init", "git config user.name Ana\ngit config --global init", ["who", "signed"], "wins over"],
  ["computer", "no choice for pull", "git config --global pull.rebase false\n", "", ["choices", "both-there"], "pull.rebase has no value"],
  ["computer", "rebase", "pull.rebase false", "pull.rebase true", ["choices", "both-there"], "true"],
  ["computer", "master", "defaultBranch main", "defaultBranch master", ["choices"], "master"],
  ["computer", "never committed", /git commit.*\n/g, "", ["signed", "both-there"], "in no commit"],
  ["computer", "a message that says nothing", /"Open one hour later"/g, '"update"', ["signed"], "does not say what changed"],
  ["computer", "not sent", "git push\n", "", ["both-there"], "received nothing"],
  ["week", "the key was committed", /^echo.*\ngit add .gitignore\n/, "git add .\n", ["key-safe"], "holds the key"],
  ["week", "the rule was not saved", /^git add .gitignore\ngit commit.*\n/m, "", ["key-safe"], "not saved on main"],
  ["week", "no branch", /git switch .*\n|git merge winter\n/g, "", ["winter-branch"], "no branch called winter"],
  ["week", "winter was not merged", "git merge winter\n", "", ["winter-branch"], "does not have the commits of winter"],
  ["week", "the notice was forgotten", /git restore .*\n.*\n/, "", ["legal-back"], "empty"],
  ["week", "the history was cut", "git restore --source HEAD~3 legal.txt\ngit commit -am \"Bring back the legal notice\"", "git reset --hard HEAD~3", ["legal-back"], "empty"],
  ["week", "Ana's prices were ignored", '"Pine desk: €99"', '"Pine desk: €96"', ["prices-agreed"], "€96"],
  ["week", "nothing was pulled", /git pull[\s\S]*git push/, "git push", ["prices-agreed", "team-kept", "all-sent"], "does not have the commit of Ana"],
  ["week", "not sent", "git push\n", "", ["all-sent"], "received nothing"],
];
test("plausible mistakes fail the check that targets them, with a useful sentence", () => {
  for (const [name, mistake, from, to, checks, told] of MUTANTS) {
    const exercise = item(name), code = exercise.solution.replace(from, to);
    assert.notEqual(code, exercise.solution, `${name}: ${mistake}`);
    const g = grade(exercise, code), got = failed(g);
    for (const c of checks) assert.ok(got.includes(c), `${name}, ${mistake}: ${c} should fail (${got})`);
    assert.ok(got.length <= checks.length + 1, `${name}, ${mistake}: too much fails (${got})`);
    const why = g.results.filter((r) => !r.passed).map((r) => r.actual).join(" ");
    assert.ok(why.includes(told), `${name}, ${mistake}: ${why}`);
  }
});

const OTHERS = [
  ["first", "add the files by name, checkout words", /git add \.\n/, "git add index.html\ngit add hours.txt\n"],
  ["first", "commit -am", /git add hours\.txt\ngit commit -m "Open/, 'git commit -am "Open'],
  ["staging", "the colour first", /^[\s\S]*$/, 'git add style.css\ngit commit -m "Navy buttons"\ngit commit -am "Raise the lamp"\n'],
  ["staging", "take back a wrong choice", "git add prices.txt", "git add .\ngit restore --staged .\ngit add prices.txt"],
  ["lost", "a whole line, and dashes", 'echo "555 0142"', 'echo "Phone: 555-0142"'],
  ["read", "a longer answer", '"462312d"', '"commit 462312d"'],
  ["undo", "the older commands", /^[\s\S]*$/, 'git checkout -- style.css about.html\ngit reset draft.txt\ngit commit -am "Lower the lamp"\n'],
  ["ignore", "the rules in another form", 'echo ".env" > .gitignore\necho "dist/"', 'echo "/.env" > .gitignore\necho "dist"'],
  ["ignore", "in two commits", "git rm --cached .env\n", 'git add .gitignore\ngit commit -m "Hide the key"\ngit rm --cached .env\n'],
  ["branches", "the older commands", "git switch -c summer", "git checkout -b summer"],
  ["branches", "the repair first in time", /^[\s\S]*$/, 'git branch summer\necho "Phone: 555 0142" > contact.txt\ngit commit -am "Correct the phone"\ngit switch summer\necho "Summer days: free delivery" > banner.txt\ngit commit -am "Summer banner"\ngit switch main\ngit merge summer\ngit branch -d summer\n'],
  ["conflict", "abort, then again", /^/, "git merge sale\ngit merge --abort\n"],
  ["conflict", "commit -am", /git add offer\.txt\ngit status\ngit commit -m/, "git commit -am"],
  ["conflict", "from the other branch", /^git merge sale\n/, "git switch sale\ngit merge main\n", (code) => `${code}git switch main\ngit merge sale\n`],
  ["share", "fetch, then merge", "git pull\n", "git fetch\ngit status\ngit merge origin/main\n"],
  ["back", "by its name", "git revert HEAD~2", () => `git revert ${history(playGit(item("back"), "").repo).find((c) => c.message === "Prepare the new list").id}`],
  ["back", "without revert", "git revert HEAD~2", 'git restore --source HEAD~3 prices.txt\ngit commit -am "Put the full prices back"'],
  ["back", "keeps the last commit in two steps", "git reset --soft HEAD~1\ngit add faq.txt", "git reset HEAD~1\ngit add returns.txt faq.txt"],
  ...["branches", "conflict", "week"].map((name) => [name, "a merge with its own commit", /git merge (?!-)/g, "git merge --no-ff "]),
  ...["first", "staging", "share"].map((name) => [name, "a message glued to -m", / -m "/g, ' -m"']),
  ["computer", "the choices first, the email in capitals of the key", /^[\s\S]*$/, 'git config --global pull.rebase false\ngit config --global init.defaultbranch main\ngit config --global USER.NAME "Noor Haddad"\ngit config --global user.email noor@harborpine.example\ngit add .\ngit commit -m "Open one hour later"\ngit fetch\ngit merge origin/main\ngit push\n'],
  ["computer", "a wrong name, corrected before the commit", 'user.name "Noor Haddad"', 'user.name Noor\ngit config --global user.name "Noor Haddad"'],
  ["week", "a full revert", /git restore --source.*\n.*\n/, "git revert HEAD~2\n"],
  ["week", "pull before the branch", /git switch -c winter\n/, "git switch -c winter\ngit switch main\ngit pull\ngit switch winter\n", (code) => code.replace("HEAD~3", history(playGit(item("week"), "").repo).at(-1).id)],
];
test("other right ways pass", () => {
  for (const [name, way, from, to, more = (c) => c] of OTHERS) {
    const exercise = item(name), code = more(exercise.solution.replace(from, to));
    assert.deepEqual(grade(exercise, code).results.filter((r) => !r.passed), [], `${name}: ${way}`);
  }
});

test("the messages of Git and the marks of a conflict are the usual ones", () => {
  const out = (setup, code) => runCommands(setup, code).steps.at(-1).output.join("\n");
  assert.match(out(item("share").setup, "git push"), /! \[rejected\] +main -> main \(fetch first\)/);
  assert.match(out(item("first").setup, "git status"), /^fatal: not a git repository/);
  assert.match(out(item("undo").setup, "git status"), /Changes to be committed:[\s\S]*new file: +draft\.txt[\s\S]*Changes not staged[\s\S]*deleted: +about\.html/);
  assert.match(out(item("branches").setup, "git comit -m 'a'"), /'comit' is not a git command\. Did you mean git commit\?/);
  assert.match(out(item("branches").setup, "git stash"), /exists, but it is not part of this course/);
  assert.match(out(item("branches").setup, "git push --force"), /not part of this course/);
  assert.match(out(item("computer").setup, item("computer").starter), /Please tell me who you are/);
  assert.match(out(item("computer").setup, "git config --global user.name A\ngit config --global user.email a@b.c\ngit commit -am 'New hours here'\ngit pull"), /Need to specify how to reconcile divergent branches/);
  assert.equal(out(item("branches").setup, "git config user.name"), "You");
  assert.equal(out(item("branches").setup, "git config user.name Ada\ngit config --global user.name Noor\ngit config user.name"), "Ada", "the folder wins over the computer");
  assert.match(out(item("branches").setup, "commit -m 'a'"), /Did you mean git commit\?/);
  assert.match(out(item("branches").setup, "git commit -m Correct the phone"), /between quotes/);
  assert.match(out(item("branches").setup, "echo 'a' > contact.txt\ngit commit -a"), /git commit -m/);
  assert.equal(mergeText("a\nb\n", "a\nx\n", "a\ny\n", "sale").text, "a\n<<<<<<< HEAD\nx\n=======\ny\n>>>>>>> sale\n");
  assert.equal(mergeText("a\nb\nc\n", "x\nb\nc\n", "a\nb\ny\n", "sale").text, "x\nb\ny\n");
});

test("nothing a learner writes leaves the simulation, or reaches the page as code", () => {
  const setup = item("branches").setup;
  const before = JSON.stringify(setup);
  for (const line of ["cat /etc/passwd", "cat ../x", "echo a > /tmp/x", "echo a > ../x", "rm .git/config", "echo a > .git/hooks", "echo $(ls) > a", "echo `ls`", "ls | cat", "ls; ls", "ls && ls", "curl x", "node -e 1", "git clone x", "git config a b", "git push https://example.test main", "git remote add x y", "echo a > a > b", "echo 'open"]) assert.notEqual(runCommands(setup, line).steps[0].code, 0, line);
  const nasty = 'echo "<img src=x onerror=alert(1)>" > "b.txt"\ncat b.txt\ngit add b.txt\ngit commit -m "<script>alert(1)</script>"\ngit switch -c "<b>"\n<i>';
  const html = gitViewHtml(esc, runCommands(setup, nasty));
  assert.doesNotMatch(html, /<img|<script|<b>|<i>/);
  assert.match(html, /&lt;script&gt;/);
  for (const name of ["__proto__", "constructor", "toString"]) {
    const { repo } = runCommands(setup, `echo a > ${name}\ngit add ${name}\ngit commit -m 'Add ${name} here'\ngit switch -c ${name}\ngit ${name}\n${name}`);
    assert.ok(repo && {}.a === undefined);
  }
  assert.equal(JSON.stringify(setup), before, "an exercise never changes its own start");
  assert.deepEqual(words("echo 'a b' \"c\\\"d\" e # f").map((w) => w.text), ["echo", "a b", 'c"d', "e"]);
});

test("a long or strange list ends quickly", () => {
  const start = performance.now();
  const many = Array.from({ length: 400 }, (_, i) => `echo '${"x".repeat(80)}${i}' >> a.txt`).join("\n");
  assert.equal(runCommands(item("first").setup, many).steps.length, GIT_LIMITS.lines + 1);
  for (const code of [many, "git ".repeat(2900), "'".repeat(11999), "echo '" + "*".repeat(300) + "a' > .gitignore\ngit init\ngit status", "\u0000\n".repeat(4000), "git log -n -1", "git show HEAD~99999999", "git switch -c", "git commit -m"]) for (const i of GIT_ITEMS) grade(i, code);
  const rules = `git init\n${Array.from({ length: 12 }, () => `echo '${"*a".repeat(40)}' >> .gitignore`).join("\n")}\necho 'x' > ${"a".repeat(120)}b\ngit status`;
  runCommands(item("first").setup, rules);
  assert.ok(performance.now() - start < 8000, String(performance.now() - start));
});

test("the folder says one clear thing about each file", () => {
  const { repo } = playGit(item("undo"), "echo 'dist' > .gitignore\necho 'x' > dist\ngit add prices.txt\necho 'y' >> prices.txt\ngit rm --cached style.css");
  assert.deepEqual(Object.fromEntries(folderWords(repo)), { ".gitignore": "not followed", "about.html": "deleted, not chosen", "dist": "hidden by .gitignore", "draft.txt": "new, chosen", "prices.txt": "changed, chosen + changed, not chosen", "style.css": "no longer followed, chosen" });
  assert.equal(Object.fromEntries(folderWords(playGit(item("conflict"), "git merge sale").repo))["offer.txt"], "conflict to solve");
});

test("an attempt stores what was wrong, and its verdict is always computed again", () => {
  const data = S.createFormsData(), i = item("back");
  const save = (code, minute) => S.saveFormsAttempt(data, { activityId: i.id, code, seed: 5, observations: C.observeRules(i, code), at: new Date(Date.UTC(2026, 11, 25, 9, minute)).toISOString() });
  save(i.starter, 0);
  save(i.solution, 1);
  assert.ok(S.validateFormsData(JSON.parse(JSON.stringify(data))));
  const evidence = S.formsEvidence(data, C.GIT_COURSE);
  assert.deepEqual(evidence.verdicts.map((v) => v.outcome), ["not-yet", "independent"]);
  assert.equal(evidence.skills["web.git-undo.apply"].status, "independent");
});

// Frozen once published: any difference needs a new version, not a new value here.
const FINGERPRINTS = {
  "atlas.forms-git-back@1": "365139b23137fcbdd80e6894a68a5d50",
  "atlas.forms-git-branches@1": "19eccfa3b9a3df3957613267c7294df8",
  "atlas.forms-git-computer@1": "8f5156594fc55fbe40da2766d9b49167",
  "atlas.forms-git-conflict@1": "1e32fb187c2e23d45d52baa37515bb8f",
  "atlas.forms-git-first@1": "a013285d2c42eb43b41f88d0fbc45c89",
  "atlas.forms-git-ignore@1": "74d5d0857a0cb06137a0258e007dfa10",
  "atlas.forms-git-lost@1": "bf9e1bb3d0672aed3368756d710a2fdd",
  "atlas.forms-git-read@1": "3da8f82b410c4e2a77c2cfc1b3a49926",
  "atlas.forms-git-share@1": "d57c665f5e2f562dfb9b34affdf18bfd",
  "atlas.forms-git-staging@1": "662057bdb104529eae09bbfcf6deb762",
  "atlas.forms-git-undo@1": "28485d6e420d15bdbac326ad982c0b4a",
  "atlas.forms-git-week@1": "248c6dc46ea8eee36b4706e7888e5fe2",
};
test("published exercises are frozen: v1 fingerprints", () => {
  const facts = (i) => { const { solution, solutionNote, hints, concept, example, rules, ...frozen } = i; return { ...frozen, start: playGit(i, "").repo, plan: C.buildFormsPlan(i, 0) }; };
  assert.deepEqual(Object.fromEntries(GIT_ITEMS.map((i) => [`${i.id}@${i.version}`, createHash("sha256").update(JSON.stringify(facts(i))).digest("hex").slice(0, 32)])), FINGERPRINTS);
});

test("a real command that is left out says what to do here", () => {
  const { setup } = item("branches"), said = (line) => runCommands(setup, line).steps[0];
  for (const [line, advice, code] of [
    ["git stash", /commit them on your branch/, 1], ["git rebase main", /use git merge/, 1], ["git reflog", /find a lost commit/, 1], ["git clone x", /already in place/, 1],
    ["git commit --amend", /make another commit/, 129], ["git push --force", /git pull first/, 129], ["git push -f", /git pull first/, 129], ["git pull --rebase", /it merges/, 129],
    ["nano prices.txt", /no text editor here/, 127], ["touch a.txt", /echo "text" > file\.txt/, 127], ["cd shop", /top of the project/, 127], ["sudo git status", /never needs it/, 127],
    ['git commit \u2013m "x"', /dash is too long/, 1],
  ]) {
    const step = said(line);
    assert.equal(step.code, code, line);
    assert.match(step.output.join(" "), advice, line);
  }
  assert.match(said("git stauts").output.join(" "), /Did you mean git status/);
  assert.match(said("git frob").output.join(" "), /is not a git command\.$/);
});
