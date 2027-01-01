// A date shown to the learner is the one of their own clock, never of Greenwich.
process.env.TZ = "Europe/Paris";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { longDate, longTime } from "./ui-kit.mjs";

test("half past midnight in Paris is already the new day", () => {
  assert.equal(longDate("2027-01-01T23:30:00.000Z"), "2 Jan 2027");
  assert.match(longTime("2027-01-01T23:30:00.000Z"), /^2 Jan 2027,? (at )?00:30$/);
});

test("no page cuts a saved date as text: it would show the time of Greenwich", () => {
  for (const file of ["academy.mjs", "lessons-ui.mjs", "python/ui.mjs", "python/evidence.mjs", "atlas/ui.mjs", "atlas/js-workspace.mjs", "atlas/forms-workspace.mjs"]) {
    const shown = readFileSync(new URL(file, import.meta.url), "utf8")
      .split("\n")
      // The name of a downloaded file, and the sentence that repeats it, keep the date of the backup itself.
      .filter((line) => /(\bat|At|At \?\? "")\)?\.slice\(0, 1[069]\)|countsFrom\.slice/.test(line) && !/download/.test(line));
    assert.deepEqual(shown, [], file);
  }
});
