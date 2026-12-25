import test from "node:test";
import assert from "node:assert/strict";
import { failureHtml, returnedNothing, silentConditions } from "./check-help.mjs";

const TESTS = `def test_a():
    """One, two."""
    got = f(1)
    assert got == [1, "a, b"]  # both
    assert got, "message"
    assert got == g(
        2)
def test_b():
    assert f(2) == 2
`;
const plain = (text) => text.replace(/</g, "&lt;");

test("None is explained only when the learner's code gave nothing back", () => {
  for (const m of ["None", "got None", "ROAS 4.0 → None", "main returned None", "TypeError: 'NoneType' object is not subscriptable", "TypeError: cannot unpack non-iterable NoneType object"]) assert.ok(returnedNothing(m), m);
  for (const m of ["", "[]", "got []", "got (0, None)", "Display has no conversions: cpa is None.", "The check failed.", "TypeError: 'NoneType' object is not iterable (line 3 of your code)"]) assert.ok(!returnedNothing(m), m);
});

test("a check without a message shows what must be true", () => {
  assert.deepEqual(silentConditions(TESTS, "test_a"), { found: ['got == [1, "a, b"]'], all: false });
  assert.deepEqual(silentConditions(TESTS, "test_b"), { found: ["f(2) == 2"], all: true });
  assert.deepEqual(silentConditions(TESTS, "test_c"), { found: [], all: true });
  assert.match(failureHtml(plain, "The check failed.", TESTS, "test_b"), /This must be true:<br><code>f\(2\) == 2<\/code><\/span>$/);
  assert.match(failureHtml(plain, "The check failed.", TESTS, "test_a"), /The rest is in “See the tests”/);
  assert.match(failureHtml(plain, "got <b>", TESTS, "test_b"), />got &lt;b></);
});

test("the same advice is written once for several failed checks", () => {
  const plain = (x) => x;
  assert.equal(failureHtml(plain, "The check failed.", "", ""), '<span class="tiny">The check failed.</span>', "the learner's own tests have no “See the tests”");
  const help = { code: "for i in 3: pass", told: new Set() };
  const message = "TypeError: 'int' object is not iterable (line 1 of your code)";
  assert.match(failureHtml(plain, message, "", "", help), /range\(5\)/);
  assert.equal(failureHtml(plain, message, "", "", help), `<span class="tiny">${message}</span>`);
});
