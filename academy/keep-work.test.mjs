import assert from "node:assert/strict";
import test from "node:test";
import { askToKeep, firstBackupDue, keepState } from "./keep-work.mjs";

test("the first backup is suggested once there is work to lose, and never after a download", () => {
  assert.equal(firstBackupDue({ checked: 9, downloads: {} }), false);
  assert.equal(firstBackupDue({ checked: 10, downloads: {} }), true);
  assert.equal(firstBackupDue({ checked: 500, downloads: { pythonNative: "2026-12-01T00:00:00.000Z" } }), false);
});

test("the browser's own answer is reported, and nothing when it has none", async () => {
  const browser = (persisted, persist) => ({ persisted: async () => persisted, persist: async () => persist });
  assert.equal(await keepState(browser(false)), "ask");
  assert.equal(await keepState(browser(true)), "kept");
  assert.equal(await keepState(undefined), "");
  assert.equal(await keepState({ persisted: async () => { throw Error("no"); }, persist() {} }), "");
  assert.equal(await askToKeep(browser(false, true)), "kept");
  assert.equal(await askToKeep(browser(false, false)), "refused");
  assert.equal(await askToKeep({ persist: async () => { throw Error("no"); } }), "refused");
});
