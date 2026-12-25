import test from "node:test";
import assert from "node:assert/strict";
import { splitSign, toggleSign } from "./answer-sign.mjs";
import { parseNumber, readAnswer } from "./progress.mjs";

test("a loss can be written the way the page writes it", () => {
  for (const text of ["-120", "−120", "–120", "- 120", "-€120", "−€120", "€-120", "€ −120", "−120 €", "- 120 EUR"]) {
    const { text: read, error } = readAnswer(text, "€");
    assert.equal(error, undefined, text);
    assert.equal(parseNumber(read), -120, text);
  }
  for (const text of ["−€120", "€−120", "−120", "-120 €"]) assert.equal(parseNumber(text), -120, text);
  assert.equal(parseNumber(readAnswer("−2,5 pp", "pp").text), -2.5);
  assert.equal(parseNumber(readAnswer("+5 %", "%").text), 5);
  // Still refused: two signs, a sign alone, another unit, grouping separators.
  for (const text of ["--5", "-€-5", "-", "−€", "1 000", "5-3"]) assert.equal(parseNumber(readAnswer(text, "€").text ?? ""), null, text);
  assert.match(readAnswer("−5 %", "€").error, /percentage/);
});

test("the ± key changes the sign and nothing else", () => {
  assert.equal(toggleSign("120"), "-120");
  assert.equal(toggleSign("-120"), "120");
  assert.equal(toggleSign("−€12,5"), "€12,5");
  assert.equal(toggleSign(""), "-");
  assert.equal(toggleSign("-"), "");
  assert.deepEqual(splitSign("abc"), { sign: "", rest: "abc" });
});
