import test from "node:test";
import assert from "node:assert/strict";
import { exerciseById } from "./content/index.mjs";
import { pythonEvidence, freshCorrection, PY_POLICY, QUESTION_POLICY } from "./evidence.mjs";
import { REFERENTIALS } from "./referentials.mjs";
import { status } from "./store.mjs";

const ALL = ["q_line", "q_type", "q_cause"];
const at = (days, minutes = 0) => new Date(Date.UTC(2026, 11, 1, 9, minutes) + days * 86_400_000).toISOString();
const answers = (id, when, right, exerciseId = "py2.traceback") => ({ id, exerciseId, version: 1, at: when, seed: 0, mode: "questions", passed: right.length, total: 3, ok: right.length === 3, passedTests: right, failed: ALL.filter((q) => !right.includes(q)) });
const data = (...attempts) => ({ schema: "skilltrail.python", version: 2, exercises: {}, help: [], attempts });
const DEBUG = "python.reading-tracebacks.debug", READ = "python.reading-tracebacks.read";

test("answering again just after the correction is not a proof on your own", () => {
  const miss = answers("a", at(0), ["q_line", "q_type"]), again = answers("b", at(0, 2), ALL);
  let ev = pythonEvidence(data(miss, again), exerciseById);
  assert.equal(ev[DEBUG].status, "with-help");
  assert.equal(ev[DEBUG].proofs[0].level, "correction");
  assert.equal(ev[READ].status, "independent", "what was right the first time stays a proof");
  assert.equal(ev[READ].generalisations, 0, "the same questions are not new data");
  // A week later, the same questions are a proof again, even after a success with help.
  ev = pythonEvidence(data(miss, again, answers("c", at(6), ALL)), exerciseById);
  assert.equal(ev[DEBUG].status, "with-help");
  ev = pythonEvidence(data(miss, again, answers("c", at(6), ALL), answers("d", at(7, 1), ALL)), exerciseById);
  assert.equal(ev[DEBUG].status, "independent");
  // A later miss takes nothing away.
  ev = pythonEvidence(data(answers("a", at(0), ALL), answers("b", at(1), []), answers("c", at(1, 1), ALL)), exerciseById);
  assert.equal(ev[DEBUG].status, "independent");
});

test("a hint on questions fades after a week, a seen solution never does", () => {
  const hint = (type, when) => ({ id: "h" + type, exerciseId: "py2.traceback", type, at: when });
  const read = (help, ...attempts) => pythonEvidence({ ...data(...attempts), help }, exerciseById)[DEBUG];
  const first = answers("a", at(0, 5), ALL);
  assert.equal(read([hint("hint-1", at(0))], first).status, "with-help");
  assert.equal(read([hint("hint-1", at(0))], first, answers("b", at(6), ALL)).status, "with-help");
  const later = read([hint("hint-1", at(0))], first, answers("b", at(7, 1), ALL));
  assert.equal(later.status, "independent");
  assert.equal(later.proofs.length, 2);
  assert.equal(read([hint("solution", at(0))], first, answers("b", at(40), ALL)).status, "with-help");
});

test("code exercises, other exercises and the old reading are not concerned", () => {
  const miss = answers("a", at(0), []), again = answers("b", at(0, 1), ALL);
  assert.equal(freshCorrection([miss], { ...again, mode: "tests" }), null);
  assert.equal(freshCorrection([miss], { ...again, exerciseId: "py9.fix-read" }), null);
  assert.equal(freshCorrection([miss], again), at(0));
  assert.equal(pythonEvidence(data(miss, again), exerciseById, PY_POLICY, REFERENTIALS, null)[DEBUG].status, "independent");
  assert.deepEqual({ ...QUESTION_POLICY }, { id: "python-questions", version: 1, correctionDays: 7 });
});

test("the list of exercises says the same", () => {
  const store = (...attempts) => ({ attemptsOf: () => attempts, helpOf: () => [] });
  const miss = answers("a", at(0), ["q_line"]);
  assert.equal(status(store(miss, answers("b", at(0, 1), ALL)), "py2.traceback").label, "Passed after reading the correction");
  assert.equal(status(store(answers("b", at(0, 1), ALL)), "py2.traceback").level, "independent");
  assert.equal(status(store(miss, answers("b", at(8), ALL)), "py2.traceback").level, "independent");
});
