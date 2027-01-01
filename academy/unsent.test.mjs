import assert from "node:assert/strict";
import test from "node:test";
import { createAnswers, createUnsent } from "./unsent.mjs";

function tab() {
  const data = new Map();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
}

test("a text not saved is offered after a reload, once, and never when it was saved", () => {
  const t = tab();
  const first = createUnsent(() => t);
  assert.equal(first.offer("m", ""), null);
  first.keep("m", "My advice");
  assert.equal(first.offer("m", ""), null, "still on screen: nothing to offer");
  const second = createUnsent(() => t);
  assert.equal(second.offer("m", ""), "My advice");
  assert.equal(second.offer("m", "My advice"), null, "already saved");
  assert.equal(second.bringBack("m", ""), "My advice");
  assert.equal(second.offer("m", ""), null);
  second.saved("m");
  assert.equal(t.data.size, 0);
});

test("text typed before asking is kept too", () => {
  const t = tab();
  createUnsent(() => t).keep("m", "Old");
  const u = createUnsent(() => t);
  u.keep("m", "New");
  assert.equal(u.bringBack("m", "New"), "Old\n\nNew");
  const long = tab();
  createUnsent(() => long).keep("m", "a".repeat(3000));
  const v = createUnsent(() => long);
  assert.equal(v.bringBack("m", "b".repeat(3000)), null, "too long together: nothing is cut");
  assert.ok(v.offer("m", ""));
  v.keep("m", "");
  assert.ok(createUnsent(() => long).offer("m", ""), "emptying the field does not lose the offer");
});

test("damaged or refused storage is harmless", () => {
  for (const raw of ["{", "null", "[]", '{"m":5}', '{"m":"  "}']) {
    const t = tab();
    t.setItem("skilltrail.academy.finance.unsent.v1", raw);
    assert.equal(createUnsent(() => t).offer("m", ""), null, raw);
  }
  const refused = createUnsent(() => { throw Error("refused"); });
  refused.keep("m", "x");
  refused.saved("m");
});

test("answers typed in an exercise come back after a reload, for the same case only", () => {
  const t = tab();
  const first = createAnswers(() => t);
  first.keep("a|1", "case-1", { x: "=B2*2", y: "" });
  first.keep("b|1", "case-9", { z: "0,3" });
  const second = createAnswers(() => t);
  assert.deepEqual(second.of("a|1", "case-1"), { x: "=B2*2", y: "" });
  assert.equal(second.of("a|1", "case-2"), undefined, "another case has other figures");
  second.sent("a|1");
  assert.equal(createAnswers(() => t).of("a|1", "case-1"), undefined);
  assert.deepEqual(createAnswers(() => t).of("b|1", "case-9"), { z: "0,3" });
  second.sent("b|1");
  assert.equal(t.data.size, 0);
});

test("damaged or refused answers are harmless", () => {
  for (const raw of ["{", "null", "[]", '{"a":5}', '{"a":{"of":"c","values":[1]}}', '{"a":{"of":"c","values":{"x":5}}}']) {
    const t = tab();
    t.setItem("skilltrail.academy.finance.answers.v1", raw);
    assert.equal(createAnswers(() => t).of("a", "c"), undefined, raw);
  }
  const refused = createAnswers(() => { throw Error("refused"); });
  refused.keep("a", "c", { x: "1" });
  assert.deepEqual(refused.of("a", "c"), { x: "1" }, "still known until the page closes");
  refused.sent("a");
});
