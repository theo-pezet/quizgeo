import test from "node:test";
import assert from "node:assert/strict";
import { tablePieces } from "./console-tables.mjs";

const tables = (text) => tablePieces(text).filter((p) => p.table).map((p) => p.text.replace(/\n$/, ""));
const FRAME = "          campaign channel  clicks\n0  brand_search_fr  Search    1200\n1   retargeting_eu  Social     880";
const GROUPED = "           cost  clicks\nchannel                \nEmail      12.0     310\nSearch    540.5    1200";

test("a printed table is kept whole, the text around it is not in it", () => {
  assert.deepEqual(tables(`Three campaigns:\n${FRAME}\n\nDone.`), [FRAME]);
  assert.deepEqual(tables(GROUPED), [GROUPED]);
  assert.deepEqual(tables(`${FRAME}\n\n${GROUPED}\n`), [FRAME, GROUPED]);
  assert.deepEqual(tables("channel\nEmail      12.0\nSearch    540.5\nName: cost, dtype: float64"), ["Email      12.0\nSearch    540.5"]);
  assert.deepEqual(tables("       cost\nEmail  12.0\nSocial  1.0"), ["       cost\nEmail  12.0\nSocial  1.0"]);
});

test("an array of arrays is a table", () => {
  assert.deepEqual(tables("Matrix\n[[1.25 3.5 ]\n [2.   4.75]]\nend"), ["[[1.25 3.5 ]\n [2.   4.75]]"]);
});

test("sentences, dictionaries, short lists and one lone line fold as before", () => {
  for (const text of ["", "\n", "Hello", "{'Search': {'cost': 540.5, 'clicks': 1200}, 'Social': {'cost': 320.1}}", "[1, 2, 3]\n[4, 5, 6]", "Total:  12", "  - first point, a long sentence\n  - second point, a long sentence", "[[1, 2], [3, 4]]"]) assert.deepEqual(tables(text), [], text);
});

test("no character is lost", () => {
  for (const text of ["", "\n\n", FRAME, FRAME + "\n", `a\n${FRAME}\n\n\n${GROUPED}\nb\n`, "[[1 2]\n [3 4]]\n[[5 6]\n [7 8]]\n"]) assert.equal(tablePieces(text).map((p) => p.text).join(""), text);
});
