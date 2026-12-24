// ATLAS JS INTEGRATION 01 — Node unit tests for the execution contract
// surfaces: local-only activation, ATLAS HTML subset button support, bounded
// document model, prototype protocol document validation, client validators
// and absence of new pedagogical content/skills.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { isAtlasPreviewEnabled, isAtlasJsWorkspaceRequested, ATLAS_JS_QUERY_PARAM } from "./activation.mjs";
import { sanitizeHtml, ATLAS_RENDER_TAGS } from "./html.mjs";
import { buildAtlasJsDocument, ATLAS_JS_DOCUMENT_LIMITS } from "./js-document.mjs";
import { ATLAS_JS_DEMO_HTML, ATLAS_JS_DEMO_CSS, ATLAS_JS_DEMO_SCRIPT } from "./js-demo.mjs";
import { createAtlasJsClient, ATLAS_JS_PROTOCOL, ATLAS_JS_ENGINE } from "./js-client.mjs";
import { friendlyJsError, technicalJsError } from "./js-workspace.mjs";
import { ATLAS_SKILLS, ATLAS_WORK_ITEMS } from "./content.mjs";
import { ATLAS_EVALUATION_REFERENTIALS } from "./contract.mjs";
import {
  DOCUMENT_ELEMENT_TAGS,
  LIMITS,
  validateDocumentModel,
  validateHostPortMessage,
  validateWorkerControlMessage,
} from "../../prototypes/atlas-js-isolation-poc/shared/protocol.mjs";

const local = (search, hostname = "127.0.0.1", protocol = "http:") => ({ protocol, hostname, search });

test("JS workspace activation is a distinct local-only double opt-in", () => {
  assert.equal(ATLAS_JS_QUERY_PARAM, "atlas-js");
  assert.equal(isAtlasPreviewEnabled(local("?atlas=1")), true);
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas=1")), false, "normal ATLAS opt-in must not enable JavaScript");
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas-js=1")), false, "JS flag alone must not enable ATLAS or JavaScript");
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas=1&atlas-js=1")), true);
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas=1&atlas-js=0")), false);
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas-js=1&atlas=1", "localhost")), true);
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas=1&atlas-js=1", "skilltrail-qa.theo-pezet.fr", "https:")), false, "hosted/non-loopback origins must stay disabled");
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas=1&atlas-js=1", "127.0.0.1.evil.invalid", "https:")), false);
  assert.equal(isAtlasJsWorkspaceRequested(local("?atlas=1&atlas-js=1", "", "file:")), false);
  assert.equal(isAtlasJsWorkspaceRequested(null), false);
});

test("ATLAS sanitizer accepts inert button/type and keeps dangerous content out", () => {
  assert.ok(ATLAS_RENDER_TAGS.includes("button"));
  const safe = sanitizeHtml('<!doctype html><html lang="en"><body><main id="shop"><button id="add-item" class="btn" type="button">Add</button><button id="bad" type="submit" formaction="https://evil.invalid">Bad</button><script>window.x=1</script></main></body></html>');
  assert.match(safe.html, /<button id="add-item" class="btn" type="button">Add<\/button>/);
  assert.ok(!safe.html.includes("submit"));
  assert.ok(!safe.html.includes("formaction"));
  assert.ok(!safe.html.includes("<script"));
  assert.ok(!safe.html.includes("evil.invalid"));
  const formButton = sanitizeHtml('<form action="https://evil.invalid"><button type="button">Go</button></form>');
  assert.ok(!formButton.html.includes("<button"));
  assert.ok(!formButton.html.includes("<form"));
});

test("JS workspace document model bounds, sanitizer reuse and missing/duplicate ids", () => {
  assert.deepEqual([...ATLAS_RENDER_TAGS].sort(), [...DOCUMENT_ELEMENT_TAGS].sort(), "Academy render allowlist and Runner document allowlist must agree");
  assert.equal(ATLAS_JS_DOCUMENT_LIMITS.maxNodes, LIMITS.maxDocumentNodes);
  assert.equal(ATLAS_JS_DOCUMENT_LIMITS.maxElements, LIMITS.maxDocumentElements);
  assert.equal(ATLAS_JS_DOCUMENT_LIMITS.maxDepth, LIMITS.maxDocumentDepth);
  assert.equal(ATLAS_JS_DOCUMENT_LIMITS.maxTextChars, LIMITS.maxDocumentTextChars);
  assert.equal(ATLAS_JS_DOCUMENT_LIMITS.maxClassesPerElement, LIMITS.maxDocumentClassesPerElement);
  const demo = buildAtlasJsDocument(ATLAS_JS_DEMO_HTML);
  assert.equal(demo.ok, true, demo.error);
  assert.equal(demo.removed, 0);
  assert.equal(validateDocumentModel(demo.document) !== null, true, "demo model must pass the Runner document validator");
  const tags = [];
  const walk = (nodes) => {
    for (const node of nodes) {
      if (node.type === "element") {
        tags.push(node.tag);
        walk(node.children);
      }
    }
  };
  walk(demo.document.nodes);
  assert.ok(tags.includes("main") && tags.includes("button") && tags.includes("span"));
  const demoNodeText = JSON.stringify(demo.document);
  assert.ok(demoNodeText.includes('"id":"add-item"'));
  assert.ok(demoNodeText.includes('"type":"button"'));

  // Reuses sanitizeHtml: scripts/event handlers/unsafe URLs never enter model.
  const hostile = buildAtlasJsDocument('<!doctype html><html lang="en"><body><main id="dup"><p id="dup" onclick="window.x=1">A</p><script>evil()</script><a href="https://evil.invalid">bad</a></main></body></html>');
  assert.equal(hostile.ok, true);
  const hostileText = JSON.stringify(hostile.document);
  assert.ok(!hostileText.includes("script"));
  assert.ok(!hostileText.includes("evil.invalid"));
  assert.ok(!hostileText.includes("onclick"));
  const ids = [];
  const collectIds = (nodes) => {
    for (const node of nodes) {
      if (node.type !== "element") continue;
      if (node.attrs.id) ids.push(node.attrs.id);
      collectIds(node.children);
    }
  };
  collectIds(hostile.document.nodes);
  assert.deepEqual(ids, ["dup", "dup"], "duplicate ids are preserved for deterministic first-in-document-order resolution");
  assert.equal(validateDocumentModel(hostile.document) !== null, true);

  // Explicit bounded limits return a clean error instead of truncating.
  const manyElements = `<body>${Array.from({ length: ATLAS_JS_DOCUMENT_LIMITS.maxElements + 1 }, () => "<p>x</p>").join("")}</body>`;
  const tooMany = buildAtlasJsDocument(manyElements);
  assert.equal(tooMany.ok, false);
  assert.match(tooMany.error, /element limit/);
  const tooMuchText = `<body><p>${"a".repeat(ATLAS_JS_DOCUMENT_LIMITS.maxTextChars + 1)}</p></body>`;
  const tooLarge = buildAtlasJsDocument(tooMuchText);
  assert.equal(tooLarge.ok, false);
  assert.match(tooLarge.error, /text exceeds|character limit/);
  const manyClasses = `<body><p class="${Array.from({ length: 9 }, (_, i) => `c${i}`).join(" ")}">x</p></body>`;
  assert.equal(buildAtlasJsDocument(manyClasses).ok, true, "sanitizer drops the >8 class attribute before the model see it");
});

test("prototype protocol accepts optional bounded document only with exact schemas", () => {
  const demo = buildAtlasJsDocument(ATLAS_JS_DEMO_HTML);
  assert.equal(demo.ok, true);
  const run = { v: 1, type: "run", id: "js-run-1", code: "console.log('ok');", document: demo.document };
  const validHost = validateHostPortMessage(run);
  assert.equal(validHost.ok, true, validHost.reason);
  assert.equal(validateHostPortMessage({ ...run, extra: 1 }).reason, "unexpected-message");
  assert.equal(validateHostPortMessage({ ...run, document: { nodes: [{ type: "element", tag: "script", attrs: {}, children: [] }] } }).reason, "invalid-document");
  assert.equal(validateHostPortMessage({ ...run, document: { nodes: [{ type: "element", tag: "p", attrs: { onclick: "x" }, children: [] }] } }).reason, "invalid-document");
  assert.equal(validateHostPortMessage({ ...run, document: { nodes: [{ type: "element", tag: "p", attrs: { id: "bad id" }, children: [] }] } }).reason, "invalid-document");
  assert.equal(validateHostPortMessage({ ...run, document: { nodes: [{ type: "element", tag: "p", attrs: {}, children: [], extra: 1 }] } }).reason, "invalid-document");
  assert.equal(validateHostPortMessage({ v: 1, type: "run", id: "js-run-1", code: "1" }).ok, true, "existing no-document messages remain valid");
  const exec = { v: 1, type: "execute-run", id: "js-run-1", code: "1", document: demo.document };
  assert.equal(validateWorkerControlMessage(exec).ok, true);
  assert.equal(validateWorkerControlMessage({ ...exec, extra: 1 }).reason, "unexpected-message");
  assert.equal(validateWorkerControlMessage({ ...exec, document: { nodes: [{ type: "text", text: "x".repeat(LIMITS.maxDocumentTextChars + 1) }] } }).reason, "invalid-document");
});

test("Academy JS client validators reject stale, ambiguous or malformed Runner results", () => {
  const client = createAtlasJsClient();
  const { validateResult, validHandshake } = client._internals;
  const base = {
    v: 1, type: "result", id: "js-run-1", kind: "run", status: "ok", console: [],
    snapshotHtml: "<main id=\"shop\"></main>", elements: [], error: null, timings: { executeMs: 1, totalMs: 2 },
  };
  assert.equal(validateResult(base, "js-run-1", "run").ok, true);
  assert.equal(validateResult({ ...base, id: "other" }, "js-run-1", "run").reason, "stale-or-mismatched-command");
  assert.equal(validateResult({ ...base, kind: "event" }, "js-run-1", "run").reason, "stale-or-mismatched-command");
  assert.equal(validateResult({ ...base, elements: [{ id: "x", tag: "p", classes: [], text: "x" }] }, "js-run-1", "run").reason, "invalid-elements");
  assert.equal(validateResult({ ...base, elements: null }, "js-run-1", "run").reason, "inconsistent-snapshot");
  const error = { name: "UncaughtValueError", message: "Uncaught number value: 0", line: null, column: null };
  assert.equal(validateResult({ ...base, status: "error", error }, "js-run-1", "run").ok, true);
  assert.equal(validateResult({ ...base, status: "error", error: null }, "js-run-1", "run").reason, "ambiguous-status-error");
  assert.equal(validateResult({ ...base, error }, "js-run-1", "run").reason, "ambiguous-status-error");
  for (const badError of [0, false, "", null, {}, { name: "", message: "", line: null, column: null }]) {
    assert.equal(validateResult({ ...base, status: "error", error: badError }, "js-run-1", "run").ok, false, JSON.stringify(badError));
  }
  assert.equal(validateResult({ ...base, extra: 1 }, "js-run-1", "run").ok, false);
  assert.equal(validateResult({ ...base, snapshotHtml: "x".repeat(12001) }, "js-run-1", "run").reason, "invalid-snapshot");
  assert.equal(validateResult({ ...base, console: [{ args: [{ type: "object", value: "[object]" }] }] }, "js-run-1", "run").ok, true);
  assert.equal(validateResult({ ...base, timings: { executeMs: -1, totalMs: 0 } }, "js-run-1", "run").reason, "invalid-timings");
  const ready = {
    v: 1, type: "ready", protocol: ATLAS_JS_PROTOCOL, engine: ATLAS_JS_ENGINE,
    limits: { timeoutMs: 1000 }, runner: { workerReadyMs: 1 },
  };
  assert.equal(validHandshake(ready, "ready"), true);
  assert.equal(validHandshake({ ...ready, engine: "other" }, "ready"), false);
  assert.equal(validHandshake({ ...ready, extra: 1 }, "ready"), false);
  assert.equal(validHandshake(ready, "connected"), false);
  assert.equal(client.connected(), false);
  assert.equal(client.busy(), false);
  assert.equal(client.stop(), false);
});

test("JS workspace friendly diagnostics cover contract errors and current/legacy skill referential boundaries", () => {
  assert.match(friendlyJsError({ name: "SyntaxError", message: "unexpected token" }), /Syntax error/);
  assert.match(friendlyJsError({ name: "ReferenceError", message: "'missingName' is not defined" }), /Unknown name/);
  assert.match(friendlyJsError({ name: "ReferenceError", message: "Unsupported browser API: fetch is not available in the isolated runner." }), /Unavailable browser API/);
  assert.match(friendlyJsError({ name: "TypeError", message: "cannot read property" }), /Type problem/);
  assert.match(friendlyJsError({ name: "UncaughtValueError", message: "Uncaught number value: 0" }), /threw a value that is not an Error object/);
  assert.match(friendlyJsError({ name: "UnhandledRejectionError", message: "Unhandled promise rejection" }), /Promise\/async are experimental/);
  assert.match(friendlyJsError({ name: "TimeoutError", message: "Execution exceeded" }), /1000 ms execution limit/);
  assert.match(technicalJsError({ name: "TypeError", message: "bad", line: 2, column: 3 }), /TypeError: bad \(line 2, column 3\)/);
  // Twelve JavaScript skills are registered for the local durable passport
  // (six Module 2 + six Module 3), while HTML/CSS work items and frozen
  // HTML/CSS contract referentials stay separate.
  assert.equal(Object.keys(ATLAS_SKILLS).length, 24);
  assert.equal(ATLAS_WORK_ITEMS.length, 14);
  assert.equal(Object.keys(ATLAS_SKILLS).filter((id) => /^web\.js-/.test(id)).length, 12);
  assert.ok(!Object.keys(ATLAS_EVALUATION_REFERENTIALS).some((id) => /javascript|\bjs\b/i.test(id)));
  const demoSource = readFileSync(new URL("./js-demo.mjs", import.meta.url), "utf8");
  assert.ok(!/\b(?:Promise|async|await)\b/.test(ATLAS_JS_DEMO_SCRIPT), "demo script stays synchronous");
  assert.ok(!/createAtlasAttempt|saveCheck|addHelp|store\./.test(demoSource));
});
