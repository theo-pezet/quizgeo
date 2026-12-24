import assert from "node:assert/strict";
import test from "node:test";
import { createUnsent } from "./unsent.mjs";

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
