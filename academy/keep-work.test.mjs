import assert from "node:assert/strict";
import test from "node:test";
import { askToKeep, firstBackupDue, forgetsAfterAWeek, keepState } from "./keep-work.mjs";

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

test("the browsers that delete a site's data after a week without a visit", () => {
  const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ";
  for (const agent of [phone + "Version/18.1 Mobile/15E148 Safari/604.1", phone + "CriOS/131.0 Mobile/15E148 Safari/604.1", phone + "FxiOS/133.0 Mobile/15E148 Safari/605.1.15", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15"]) assert.equal(forgetsAfterAWeek(agent), true, agent);
  for (const agent of ["Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0", "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0", "", undefined]) assert.equal(forgetsAfterAWeek(agent), false, agent);
});
