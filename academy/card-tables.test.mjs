import test from "node:test";
import assert from "node:assert/strict";
import { cardTables } from "./card-tables.mjs";

const TABLE = '<p>Before</p><table class="table" id="x"><thead><tr><th scope="col">Skill</th><th>Best evidence</th><th>On your own</th></tr></thead><tbody><tr data-practised="true" data-group><th colspan="3">Maths</th></tr><tr data-practised="true"><th>Ratios<br><small>apply</small></th><td><span class="tag">Shown</span></td><td>1</td></tr></tbody></table>';

test("each cell says its column, and the table stays a table", () => {
  const made = cardTables(TABLE);
  assert.match(made, /^<p>Before<\/p><table class="table cardtable" role="table" id="x"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Skill</);
  assert.match(made, /<td role="cell" data-label="Best evidence"><span class="tag">Shown<\/span><\/td><td role="cell" data-label="On your own">1</);
  assert.match(made, /<tr role="row" data-practised="true" data-group><th role="rowheader" data-label="Skill" colspan="3">Maths/);
  const bare = made.replace(/ role="[a-z]+"| data-label="[^"]*"/g, "").replace(" cardtable", "");
  assert.equal(bare, TABLE);
});

test("a small table and other markup are left alone", () => {
  for (const html of ["", "<p>a</p>", '<table class="table"><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>', '<table class="sheet"><tr><td>1</td></tr></table>']) assert.equal(cardTables(html), html);
});

test("a table with a caption keeps it first, whole, and only its rows become cards", () => {
  const made = cardTables('<table class="table"><caption class="tiny">Dossier</caption><thead><tr><th scope="col">Test</th><th scope="col">Change</th><th scope="col">Notes</th></tr></thead><tbody><tr><th scope="row">E1</th><td>New page</td><td>“It wins.”</td></tr></tbody></table>');
  assert.match(made, /role="table"><caption class="tiny">Dossier<\/caption><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Test<\/th>/);
  assert.equal(made.match(/<th\b/g).length, 4);
  assert.match(made, /<td role="cell" data-label="Notes">“It wins.”<\/td><\/tr><\/tbody><\/table>$/);
});
