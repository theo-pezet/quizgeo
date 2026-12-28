// QA12 INDEPENDENT FINAL FIX 01 - LOT D: number fields follow the HTML
// valid floating-point number grammar (and the real QuickJS runtime uses it).
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";

const runner = await createNodeFormsRunner();
const item = C.getFormsItem("atlas.forms-state");
const VALID = {
  "0": "0", "1.5": "1.5", "-2.5": "-2.5", "-0.5": "-0.5", ".5": ".5", "-.5": "-.5",
  "1e2": "1e2", "1E+2": "1E+2", "1e-2": "1e-2", "01": "01", "-0": "-0", "1e-400": "1e-400",
};
const INVALID = {
  "": "", "0b10": "", "0o10": "", "0x10": "", "1.e2": "", "+1": "", "1.": "", ".": "",
  "abc": "", "1e": "", "1e+": "", " 1": "", "1 ": "", "NaN": "", "Infinity": "", "-Infinity": "", "1e400": "",
};

test("D1: the forms protocol keeps only HTML valid floating-point numbers for type=number", () => {
  for (const [raw, expected] of Object.entries({ ...VALID, ...INVALID })) {
    assert.equal(P.sanitizeFormValue("number", raw), expected, `sanitizeFormValue(number, ${JSON.stringify(raw)})`);
  }
  assert.equal(P.sanitizeFormValue("text", "0b10"), "0b10");
  assert.equal(P.sanitizeFormValue("number", "1\n2"), "12");
});

test("D2: the real QuickJS runtime observes the same sanitized number values as the host protocol", async () => {
  for (const [raw, expected] of Object.entries({ ...VALID, ...INVALID })) {
    const answer = await runner.evaluateForm({
      code: "", document: item.document,
      actions: [{ type: "input", target: "quantity", value: raw }],
      observeIds: ["quantity"],
    });
    assert.equal(answer.type, "result", answer.reason);
    assert.equal(answer.result.status, "ok", JSON.stringify(answer.result.error ?? answer.result.validation));
    assert.equal(answer.result.steps.at(-1).readings[0].value, expected, `QuickJS field value for ${JSON.stringify(raw)}`);
  }
});

test("D3: a document whose initial number value is not a valid floating-point number is refused", () => {
  for (const raw of ["0b10", "0o10", "1.e2"]) {
    const document = structuredClone(item.document);
    const walk = (nodes) => nodes.flatMap((n) => n.type === "element" ? [n, ...walk(n.children)] : []);
    const field = walk(document.nodes).find((n) => n.attrs?.id === "quantity");
    field.attrs.value = raw;
    assert.equal(P.validateFormsDocument(document), null, JSON.stringify(raw));
  }
});
