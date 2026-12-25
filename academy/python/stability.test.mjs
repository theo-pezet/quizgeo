// A right answer passes whatever the random data of its checks.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const real = spawnSync("python3", ["-c", "import sys; print(sys.version_info >= (3, 12))"], { encoding: "utf8" }).stdout?.trim() === "True";
test("official solutions pass on many random draws", { skip: real ? false : "needs Python 3.12" }, () => {
  const made = spawnSync("python3", [fileURLToPath(new URL("../tests/scientific/check_seeds.py", import.meta.url)), "60"], { encoding: "utf8" });
  assert.equal(made.status, 0, made.stdout + made.stderr);
});
