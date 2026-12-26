import test from "node:test";
import assert from "node:assert/strict";
import { FORMS_ALL_ITEMS, formsPageSource } from "./forms-curriculum.mjs";

test("the data of the page is shown one item per line, and stays the same data", () => {
  let seen = 0;
  for (const item of FORMS_ALL_ITEMS.filter((i) => i.document?.nodes)) {
    const source = formsPageSource(item.document), shown = /<script[^>]*>([\s\S]*?)<\/script>/.exec(source)?.[1];
    if (!shown) continue;
    seen++;
    const given = item.document.nodes.find((n) => n.tag === "script").children[0].text;
    assert.deepEqual(JSON.parse(shown), JSON.parse(given), item.id);
    assert.doesNotMatch(shown, /&quot;/, item.id);
    for (const line of source.split("\n")) assert.ok(line.length <= 140, `${item.id}: ${line.length} ${line}`);
  }
  assert.ok(seen >= 6, String(seen));
});

test("signs of HTML stay written as HTML needs them, quotes of a text stay quotes", () => {
  const p = (text, attrs = {}) => ({ type: "element", tag: "p", attrs, children: [{ type: "text", text }] });
  assert.equal(formsPageSource({ nodes: [p('Oak & "Pine" <b>', { title: 'a "b"' })] }), '<p title="a &quot;b&quot;">Oak &amp; "Pine" &lt;b&gt;</p>');
});
