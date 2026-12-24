// ATLAS-HOST-01 — hosted activation fails closed outside the exact packaged origin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ATLAS_HOSTED } from "./hosted.mjs";
import { atlasHostedConfig, isApprovedJsRunnerOrigin, isAtlasHosted, isAtlasJsWorkspaceRequested, isAtlasPreviewEnabled } from "./activation.mjs";

const HOSTED = Object.freeze({ academyOrigin: "https://academy.example", jsRunnerOrigin: "https://js-runner.example" });
const at = (href) => new URL(href);

test("the tracked source never activates ATLAS on a hosted origin", () => {
  assert.equal(ATLAS_HOSTED, null);
  assert.equal(isAtlasPreviewEnabled(at("https://academy.example/?atlas=1&atlas-js=1")), false);
  assert.equal(isAtlasJsWorkspaceRequested(at("https://academy.example/?atlas=1&atlas-js=1")), false);
});

test("the packaged descriptor enables ATLAS and JavaScript only on its exact https origin", () => {
  assert.equal(isAtlasPreviewEnabled(at("https://academy.example/"), HOSTED), true);
  assert.equal(isAtlasJsWorkspaceRequested(at("https://academy.example/"), HOSTED), true);
  for (const href of [
    "http://academy.example/", "https://academy.example:8443/", "https://sub.academy.example/",
    "https://academy.example.evil.invalid/", "https://js-runner.example/", "file:///academy/index.html",
  ]) {
    assert.equal(isAtlasHosted(at(href), HOSTED), false, href);
    assert.equal(isAtlasPreviewEnabled(at(href + "?atlas=1"), HOSTED), false, href);
  }
  assert.equal(isAtlasHosted(null, HOSTED), false);
});

test("malformed descriptors fail closed", () => {
  const page = at("https://academy.example/");
  for (const bad of [
    undefined, null, "x", {}, { academyOrigin: "https://academy.example" },
    { ...HOSTED, jsRunnerOrigin: "http://js-runner.example" },
    { ...HOSTED, jsRunnerOrigin: "https://js-runner.example/path" },
    { ...HOSTED, jsRunnerOrigin: "https://localhost" },
    { ...HOSTED, jsRunnerOrigin: HOSTED.academyOrigin },
    { ...HOSTED, jsRunnerOrigin: "https://user:pw@js-runner.example" },
  ]) assert.equal(atlasHostedConfig(page, bad), null, JSON.stringify(bad));
});

test("a hosted page accepts only its packaged Runner; a local page only loopback", () => {
  const page = at("https://academy.example/");
  assert.equal(isApprovedJsRunnerOrigin(at("https://js-runner.example/"), page, HOSTED), true);
  assert.equal(isApprovedJsRunnerOrigin(at("https://evil.example/"), page, HOSTED), false);
  assert.equal(isApprovedJsRunnerOrigin(at("http://127.0.0.1:8777/"), page, HOSTED), false);
  const local = at("http://127.0.0.1:8775/?atlas=1");
  assert.equal(isApprovedJsRunnerOrigin(at("http://localhost:8777/"), local, HOSTED), true);
  assert.equal(isApprovedJsRunnerOrigin(at("https://js-runner.example/"), local, HOSTED), false);
});
