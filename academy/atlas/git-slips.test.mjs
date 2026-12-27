// One small slip in a right command: what Git says, then what to write.
import assert from "node:assert/strict";
import test from "node:test";
import { runCommands } from "./git-engine.mjs";

const setup = { commits: [{ files: { "hours.txt": "10 to 18\n", "style.css": "p {}\n" }, message: "Start" }, { branch: "sale", files: { "offer.txt": "one\n" }, message: "Offer" }], head: "main" };
const said = (command) => { const step = runCommands(setup, command).steps[0]; return { ...step, text: step.output.join("\n") }; };
const CASES = [
  ["gti status", /Did you mean git\?/],
  ["gitstatus", /Write a space after git: git status/],
  ["show", /Did you mean git show\?/],
  ["git log -oneline", /Two dashes here: --oneline/],
  ["git log oneline", /option starts with dashes: --oneline/],
  ["git commit \"Open later\"", /The message comes after -m/],
  ["git commit -m Open later", /Write the message between quotes/],
  ["git add hours", /Did you mean hours\.txt\?/],
  ["git restore syle.css", /Did you mean style\.css\?/],
  ["cat hors.txt", /Did you mean hours\.txt\?/],
  ["git switch sal", /Did you mean sale\?/],
  ["git merge sle", /Did you mean sale\?/],
  // Words and signs that people try (D-341)
  ["git save", /git commit -m/],
  ["git undo", /git restore/],
  ["git remove hours.txt", /git rm and its name/],
  ["git upload", /git push/],
  ["git add everything", /write a dot: git add \./],
  ["git commit -m", /after -m, between quotes/],
  ["git commit --m \"Open\"", /One dash is enough/],
  ["git log --one-line", /Write it --oneline/],
  ["git diff --stage", /Write it --staged/],
  ["git switch -b winter", /the letter is -c/],
  ["git switch -c new page", /new-page/],
  ["git switch winter", /To create it: git switch -c winter/],
  ["git merge winter", /No branch has this name/],
  ["git reset HEAD-1", /HEAD~1/],
  ["git revert HEAD-1", /HEAD~1/],
  ["git reset --hard HEAD~50", /not that many commits/],
  ["rm -rf .git", /only names of files/],
  ["del hours.txt", /Write rm/],
];
for (const [command, expected] of CASES) test(command, () => { const step = said(command); assert.notEqual(step.code, 0); assert.match(step.text, expected); });

test("no name is proposed when none is close, and right commands say nothing more", () => {
  for (const command of ["git add banner.html", "git switch winter", "cat notes"]) assert.doesNotMatch(said(command).text, /Did you mean/, command);
  assert.equal(said("git log --oneline").code, 0);
  assert.equal(said("cat hours.txt").text, "10 to 18");
});
