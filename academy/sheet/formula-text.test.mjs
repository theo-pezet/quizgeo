import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "../exercises/registry.mjs";
import { LESSONS } from "../content/index.mjs";
import { formulaParts, formulaText } from "./formula-text.mjs";

const code = (text) => formulaParts(text).filter(([c]) => c).map(([, t]) => t);

test("a formula inside a sentence is found whole", () => {
  assert.deepEqual(code("E2: =IF(COUNTIF($A$2:A2,A2)=1,1,0), filled down to E9."), ["=IF(COUNTIF($A$2:A2,A2)=1,1,0)"]);
  assert.deepEqual(code('Write =COUNTIF(B2:B9,">="&E1). In $A$2:A2 the start is fixed; F$1 keeps the row, B2 is a cell.'), ['=COUNTIF(B2:B9,">="&E1)', "$A$2:A2", "F$1"]);
  assert.deepEqual(code("p = 0.05, x=y, €4 and =SUM(B2:B5 left open"), ["B2:B5"]);
  assert.equal(formulaText("C2: =B2*2   D2: =C2<5 & done"), "C2: <code>=B2*2</code><br>D2: <code>=C2&lt;5</code> &amp; done");
});

test("every text of the sheets keeps its words, and only sheets have formulas", () => {
  const visit = (value, use) => (typeof value === "string" ? use(value) : value && typeof value === "object" ? Object.values(value).forEach((v) => visit(v, use)) : undefined);
  for (const [id, make] of Object.entries(EXERCISES)) {
    const { context, question, takeaway, hints, steps } = make(1);
    let found = 0;
    visit([context, question, takeaway, hints, steps], (t) => {
      assert.equal(formulaParts(t).map(([, x]) => x).join(""), t);
      found += code(t).length;
      for (const [c, x] of formulaParts(t)) if (!c) assert.doesNotMatch(x, /(^|\s)=[A-Z($]/, `${id}: ${x}`);
    });
    assert.equal(found > 0, id.startsWith("sheet."), id);
  }
  for (const l of LESSONS) if (!l.id.includes("sheet")) visit(l, (t) => assert.deepEqual(code(t), [], l.id));
});

test("a sign stays with its amount", () => {
  assert.equal(formulaText("€10 − €24 = −€14, then +€1,250.50."), '€10 − €24 = <span class="whole">−€14</span>, then <span class="whole">+€1,250.50</span>.');
  assert.equal(formulaText("−€200k; =B2*2"), '<span class="whole">−€200k</span>; <code>=B2*2</code>');
});
