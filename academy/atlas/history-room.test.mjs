// A long practice history never makes saving, or the backup file, impossible.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import { createAtlasState, exportAtlasBackup, parseAtlasBackup, utf8ByteLength } from "./contract.mjs";
import * as C from "./forms-curriculum.mjs";
import * as S from "./forms-storage.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";
import { makeRoom } from "./storage.mjs";

const size = (state) => utf8ByteLength(JSON.stringify(state));
// A start code that cannot be read is never graded, so never saved: another wrong program takes its place.
const startOf = (item) => (item.id === "atlas.forms-first-repair" ? item.solution.replace("product +", "price +") : item.starter);
const T = Date.UTC(2026, 11, 25);

test("many checks on every exercise: the backup stays possible, the evidence stays", async () => {
  const runner = await createNodeFormsRunner();
  const facts = new Map();
  for (const item of C.FORMS_ALL_ITEMS) {
    const run = async (code) => {
      if (C.isRuleItem(item)) return C.observeRules(item, code);
      const seen = [];
      for (const s of C.buildFormsPlan(item, 4)) seen.push(C.observeFormsResult(s, (await runner.evaluateForm({ code: C.withHarness(code, s.append), document: s.document ?? item.document, actions: s.actions, observeIds: s.observeIds })).result));
      return seen;
    };
    facts.set(item, { good: await run(item.solution), bad: await run(startOf(item)) });
  }
  // With the old rule alone, the document becomes too large to export.
  const fill = (room) => {
    const state = createAtlasState();
    state.forms = S.createFormsData();
    let n = 0;
    for (let round = 0; round < 45; round++) {
      for (const [item, { good, bad }] of facts) {
        const pass = round === 0 || round > 30;
        S.saveFormsAttempt(state.forms, { activityId: item.id, code: `${item.solution}\n// ${round} ${"note ".repeat(300)}`, seed: 4, observations: pass ? good : bad, at: new Date(T + ++n * 60000).toISOString() });
      }
      if (room) makeRoom(state);
    }
    return state;
  };
  const before = fill(false);
  assert.throws(() => exportAtlasBackup(before), /UTF-8 bytes/);

  const after = fill(true);
  assert.ok(size(after) <= ATLAS_LIMITS.veryLargeStateBytes, String(size(after)));
  const backup = exportAtlasBackup(after);
  assert.deepEqual(parseAtlasBackup(JSON.parse(JSON.stringify(backup))).data.forms, after.forms);
  const [kept, full] = [after, before].map((s) => S.formsEvidence(s.forms));
  for (const [id, skill] of Object.entries(full.skills)) assert.equal(kept.skills[id].status, skill.status, id);
  assert.deepEqual(kept.passedItemIds, full.passedItemIds);
  assert.deepEqual(after.forms.drafts, before.forms.drafts);
});

test("an exercise passed once stays passed, even when it proved nothing new", async () => {
  const runner = await createNodeFormsRunner();
  let shown = 0;
  for (const item of C.FORMS_ALL_ITEMS.filter((i) => i.skills.length > 1)) {
    const run = async (code) => {
      if (C.isRuleItem(item)) return C.observeRules(item, code);
      const seen = [];
      for (const s of C.buildFormsPlan(item, 4)) seen.push(C.observeFormsResult(s, (await runner.evaluateForm({ code: C.withHarness(code, s.append), document: s.document ?? item.document, actions: s.actions, observeIds: s.observeIds })).result));
      return seen;
    };
    const good = await run(item.solution), bad = await run(startOf(item));
    const data = S.createFormsData();
    let n = 0;
    const attempt = (observations) => S.saveFormsAttempt(data, { activityId: item.id, code: `// ${++n}`, seed: 4, observations, at: new Date(T + n * 60000).toISOString() });
    // Every skill first, one answer wrong each time, then the whole exercise.
    for (let wrong = 0; wrong < good.length; wrong++) attempt(good.map((o, i) => (i === wrong ? bad[i] : o)));
    if (S.formsEvidence(data, { items: [item], skills: {} }).passedItemIds.length) continue;
    const credited = new Set(data.attempts.flatMap((a) => Object.keys(S.formsVerdict(data, a).credits)));
    if (credited.size < item.skills.length) continue;
    shown++;
    attempt(good);
    for (let i = 0; i < 60; i++) attempt(bad);
    assert.ok(data.attempts.some((a) => S.formsVerdict(data, a).passed), item.id);
  }
  assert.ok(shown > 0, "at least one exercise shows the case");
});

test("a normal history is left alone; a large one keeps the newest versions", () => {
  const state = createAtlasState();
  const id = "atlas.html-document";
  state.revisions[id] = Array.from({ length: 40 }, (_, i) => ({ id: `r${i}`, at: new Date(T + i * 1000).toISOString(), kind: "autosave", html: "x", css: "" }));
  assert.equal(makeRoom(state), false);
  assert.equal(state.revisions[id].length, 40);
  state.drafts[id] = { html: "x".repeat(ATLAS_LIMITS.largeStateBytes), css: "", updatedAt: new Date(T).toISOString() };
  assert.equal(makeRoom(state), true);
  assert.deepEqual(state.revisions[id].map((r) => r.id), Array.from({ length: ATLAS_LIMITS.historyWhenLarge }, (_, i) => `r${30 + i}`));
});

test("a long history is not graded again at each save", async () => {
  const runner = await createNodeFormsRunner();
  const data = S.createFormsData();
  let n = 0;
  // The quickest exercises to run, as often as each may be kept.
  const cost = (item) => (C.isRuleItem(item) ? 0 : C.buildFormsPlan(item, 1).length);
  for (const item of [...C.FORMS_ALL_ITEMS].sort((a, b) => cost(a) - cost(b)).slice(0, 26)) {
    for (let seed = 1; seed <= 40; seed++) {
      let seen = [];
      if (C.isRuleItem(item)) seen = C.observeRules(item, item.solution);
      else for (const s of C.buildFormsPlan(item, seed)) seen.push(C.observeFormsResult(s, (await runner.evaluateForm({ code: C.withHarness(item.solution, s.append), document: s.document ?? item.document, actions: s.actions, observeIds: s.observeIds })).result));
      S.saveFormsAttempt(data, { activityId: item.id, code: item.solution, seed, observations: seen, at: new Date(T + ++n * 60000).toISOString() });
    }
  }
  assert.ok(data.attempts.length > 1000, String(data.attempts.length));
  S.validateFormsData(data);
  // Each save checks the whole document. What it reads of the exercises, when nothing has changed:
  const from = Object.fromEntries;
  let plans = 0;
  Object.fromEntries = (...a) => { plans++; return from(...a); };
  try { S.validateFormsData(structuredClone(data)); } finally { Object.fromEntries = from; }
  assert.ok(plans < 200, String(plans));
  // Facts that do not fit are refused all the same.
  const wrong = structuredClone(data);
  wrong.attempts.at(-1).observations.pop();
  assert.throws(() => S.validateFormsData(wrong), /invalid attempt/);
});
