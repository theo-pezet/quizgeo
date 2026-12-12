import test from "node:test";
import assert from "node:assert/strict";
import {
  load,
  key,
  legacy,
  openStore,
  begin,
  assist,
  submit,
  compute,
} from "./progress.mjs";
const fresh = () => load(null, null);
test("invalid input, first answer, duplicate, retry after reload", () => {
  const s = fresh();
  begin(s, "train");
  assert.equal(submit(s, "train", { paidMediaCAC: "1e2" }), null);
  const a = submit(s, "train", { paidMediaCAC: "30,15" }).attempt;
  assert.equal(a.score, 1);
  assert.equal(a.kind, "independent");
  assert.equal(submit(s, "train", {}), null);
  assert.deepEqual(begin(load(JSON.stringify(s), null), "train").help, [
    "retry",
  ]);
});
test("library relevance and persistence", () => {
  const s = fresh();
  begin(s, "train");
  begin(s, "pro");
  assist(s, "ROAS", true);
  assert.deepEqual(s.pending.train.help, []);
  assert.deepEqual(s.pending.pro.help, ["ROAS"]);
  assist(s, "CAC");
  assert.equal(
    submit(load(JSON.stringify(s), null), "train", { paidMediaCAC: "0" })
      .attempt.kind,
    "assisted",
  );
});
test("preserve legacy, reject competing write", () => {
  const old = JSON.stringify({
    version: 1,
    seed: 3,
    attempts: [],
    recommendations: { x: "note" },
  });
  const map = new Map([[legacy, old]]);
  const storage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
  const a = openStore(storage, true, () => {}),
    b = openStore(storage, true, () => {});
  assert.equal(a.state.recommendations.x, "note");
  assert.ok(a.save());
  assert.ok(!b.save());
  assert.equal(map.get(legacy), old);
  assert.equal(JSON.parse(map.get(key)).version, 2);
});
test("corrupt, blocked and full storage", () => {
  for (const getItem of [
    () => "{",
    () => {
      throw Error();
    },
    () => null,
  ]) {
    let warning = "";
    const store = openStore(
      {
        getItem,
        setItem() {
          throw Error();
        },
      },
      true,
      (m) => (warning = m),
    );
    assert.ok(!store.save());
    assert.match(warning, /disabled/);
  }
});
test("calculator", () => {
  assert.equal(compute("2,5", "×", "4"), 10);
  assert.equal(compute("1", "÷", "0"), null);
});
