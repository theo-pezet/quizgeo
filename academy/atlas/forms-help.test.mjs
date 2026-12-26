// Help policy atlas-forms-help@1 (D-165): when a hint stops counting.
import test from "node:test";
import assert from "node:assert/strict";
import * as S from "./forms-storage.mjs";
import { getFormsItem } from "./forms-curriculum.mjs";

const id = "atlas.forms-git-ignore";
const at = (days, minutes = 0) => new Date(Date.UTC(2026, 11, 1, 9, minutes) + days * 86_400_000).toISOString();
const hint = (data, day, index = 1) => S.saveFormsAssistance(data, { activityId: id, kind: "hint", index, at: at(day) });
const move = (data, kind, day, code = "x") => S.saveFormsDraft(data, { activityId: id, code, kind, at: at(day) });
const active = (data, day) => S.activeAssistance(data, id, getFormsItem(id).version, at(day)).length;

test("a hint fades after a new start and seven days, not with one alone", () => {
  const d = S.createFormsData();
  hint(d, 0);
  assert.equal(active(d, 30), 1, "time alone changes nothing");
  move(d, "start", 1);
  assert.equal(active(d, 6), 1, "too early");
  assert.equal(active(d, 7), 0);
  // The earlier code is back: so is the help it was written with.
  move(d, "restore", 8);
  assert.equal(active(d, 9), 1);
  assert.equal(active(d, 7.5), 0, "what was shown before stays shown");
  move(d, "start", 10);
  assert.equal(active(d, 10), 0);
  S.validateFormsData(d);
});

test("a new start before the hint does not count, a seen solution never fades", () => {
  const d = S.createFormsData();
  move(d, "start", 0);
  hint(d, 1);
  assert.equal(active(d, 20), 1);
  const s = S.createFormsData();
  S.saveFormsAssistance(s, { activityId: id, kind: "solution", at: at(0) });
  move(s, "start", 1);
  assert.equal(active(s, 90), 1);
});

test("a faded hint opened again is a new fact; opened twice, it is one", () => {
  const d = S.createFormsData();
  hint(d, 0);
  hint(d, 0.5);
  assert.equal(d.assistanceEvents.length, 1);
  move(d, "start", 1);
  hint(d, 8);
  assert.equal(d.assistanceEvents.length, 2);
  assert.equal(active(d, 9), 1);
  S.validateFormsData(d);
});

test("many saves do not erase the proof of a new start", () => {
  const d = S.createFormsData();
  hint(d, 0);
  move(d, "start", 1);
  for (let i = 0; i < 90; i++) move(d, "check", 2 + i / 100, "v" + i);
  assert.equal(d.revisions[id].length, S.FORMS_STORAGE_LIMITS.revisionsPerWork);
  assert.equal(d.revisions[id].at(-1).code, "v89");
  assert.equal(active(d, 8), 0);
  S.thinFormsHistory(d, 5);
  assert.equal(d.revisions[id].length, 5);
  assert.equal(active(d, 8), 0);
  for (let i = 0; i < 90; i++) move(d, i % 2 ? "restore" : "start", 20 + i / 100, "w" + i);
  assert.equal(d.revisions[id].length, S.FORMS_STORAGE_LIMITS.revisionsPerWork);
  S.thinFormsHistory(d, 1);
  assert.equal(d.revisions[id].length, 1);
  S.validateFormsData(d);
  const back = S.mergeFormsData(null, d);
  assert.equal(back.report.dropped, 0);
});
