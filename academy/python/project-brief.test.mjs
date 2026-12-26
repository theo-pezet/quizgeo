import assert from "node:assert/strict";
import test from "node:test";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { PROJECT_TEMPLATES } from "./content/projects.mjs";
import { MODULES } from "./content/index.mjs";
import { PROJECT_AFTER, PROJECT_GOALS, filesToWrite, instructionsHtml, projectState, writtenAnswer } from "./project-brief.mjs";

const ALL = { ...PROJECT_TEMPLATES, ...PRACTICE_TEMPLATES };

test("every project says its goal, its files to write and its instructions", () => {
  assert.deepEqual(Object.keys(PROJECT_GOALS).sort(), Object.keys(ALL).sort());
  for (const t of Object.values(ALL)) {
    const files = filesToWrite(t, (p) => t.files[p]);
    assert.ok(files.length && files.every((f) => f.state === "to write"), t.id);
    for (const p of Object.keys(t.modelFiles ?? {})) assert.ok(files.some((f) => f.path === p), p);
    const html = instructionsHtml(t.files["README.md"]);
    assert.doesNotMatch(html.replace(/<code>.*?<\/code>/gs, ""), /```|\*\*|<h1/, t.id);
    for (const tag of ["p", "ul", "ol", "li", "h3", "h4", "pre", "code", "strong"]) assert.equal(html.split(`<${tag}>`).length + html.split(`<${tag} `).length, html.split(`</${tag}>`).length + 1, t.id + " " + tag);
  }
  assert.equal(writtenAnswer(ALL["weekly-report"]), null);
  assert.equal(writtenAnswer(ALL["harbor-pine-orders"]), "RECOMMENDATION.md");
});

test("the state of a file follows its content", () => {
  const t = { files: { "a.py": "def f():\n    raise NotImplementedError\n", "b.py": "x = 1\n" } };
  const state = (now) => filesToWrite(t, () => now)[0].state;
  assert.equal(filesToWrite(t, () => "").length, 1);
  assert.equal(state(t.files["a.py"]), "to write");
  assert.equal(state("def f():\n    return 1\n\ndef g():\n    raise NotImplementedError\n"), "started");
  assert.equal(state("def f():\n    return 1\n"), "written");
  assert.equal(state(undefined), "deleted");
});

test("instructions: blocks, and nothing becomes live HTML", () => {
  assert.equal(instructionsHtml("# Title\n\nOne\ntwo `x < y`.\n\n## Do\n\n1. **First**\n2. Second\n   more\n\n- a\n- b\n\n    run me\n\n    again\n\nEnd"),
    '<p>One two <code>x &lt; y</code>.</p><h3>Do</h3><ol><li><strong>First</strong></li><li>Second more</li></ol><ul><li>a</li><li>b</li></ul><pre class="pycode" tabindex="0" role="region" aria-label="Commands">run me\n\nagain</pre><p>End</p>');
  const hostile = instructionsHtml('<img src=x onerror=alert(1)>\n\n[x](javascript:alert(1))\n\n```\n</pre><script>1</script>\n```\n\n`"><b>`');
  assert.doesNotMatch(hostile, /<img|<script|<b>|<a /);
});

test("each project follows a module, in the order of the lab", () => {
  assert.deepEqual(Object.keys(PROJECT_AFTER).sort(), Object.keys(ALL).sort());
  const places = Object.values(PROJECT_AFTER).map((id) => MODULES.findIndex((m) => m.id === id));
  assert.ok(places.every((n, i) => n >= 0 && n >= (places[i - 1] ?? 0)), places.join());
});

test("a project is finished with its code, its conclusion and its self-assessment", () => {
  for (const t of Object.values(ALL)) {
    const all = t.grid.map((_, i) => i), answer = writtenAnswer(t), toWrite = filesToWrite(t, (p) => t.files[p]).map((f) => f.path);
    const with_ = (paths) => (p) => (paths.includes(p) ? "done = True\n" : t.files[p]);
    const left = (paths, ticked) => projectState(t, with_(paths), ticked).left;
    assert.deepEqual(left([], []), ["the code", ...(answer ? [answer] : []), "the self-assessment"], t.id);
    assert.deepEqual(left(toWrite, all), answer ? [answer] : [], t.id);
    assert.deepEqual(left([...toWrite, answer], all.slice(1)), ["the self-assessment"], t.id);
    assert.equal(projectState(t, with_([...toWrite, answer]), all).finished, true, t.id);
    assert.equal(projectState(t, (p) => (p === toWrite[0] ? undefined : "x"), all).finished, false, "a deleted file is not written");
  }
});
