// The pages of “Download my page”, with every test of every exercise: what a
// person does, and what must be seen. Printed as JSON for test_atlas_take_away.py,
// which plays them in a real browser, without the Runner. Not shipped.
import { FORMS_ALL_ITEMS, buildFormsPlan } from "../atlas/forms-curriculum.mjs";
import { takeAway } from "../atlas/take-away.mjs";

const files = (item, code) => Object.fromEntries(takeAway(item, code, new Date(0)).files.map(([name, text]) => [name.split("/").pop(), text]));
const cases = [];
for (const item of FORMS_ALL_ITEMS) {
  if (!item.document) continue;
  for (const s of buildFormsPlan(item, 7)) {
    // The data of this test, in the page and in the shop's code.
    const own = { ...item, document: s.document ?? item.document, harness: s.append ? () => s.append : undefined };
    cases.push({ id: item.id, label: s.label, files: files(own, item.solution), actions: s.actions, see: s.see, expected: s.expected });
  }
}
// undefined: “not looked at here”, which is not the same as null.
console.log(JSON.stringify(cases, (_, value) => (value === undefined ? "(any)" : value)));
