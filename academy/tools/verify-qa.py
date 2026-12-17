"""Verify the two QA bundles before any upload. No network, no credentials.

    python3 academy/tools/verify-qa.py [qa-dist]

Fails (exit 1) unless:
- every file of academy/ and runner/ matches its manifest (sha256, size),
  with no extra and no missing file;
- the product is the approved QA4 one: release.json names the pinned product
  commit and nothing under academy/ differs from it except the deployment
  tooling and the reviewed QA fixes listed in academy/deploy/qa-fixes.json
  (empty for QA4; release.json records all three);
- the two bundles are strictly separate (no runner file or wheel in Academy,
  no Academy page, script or data in the runner);
- the origins are the QA ones, in runner config.json, Academy's
  runner-origin.json and both _headers files;
- both _headers keep their CSPs (Academy: frame-src = runner only,
  frame-ancestors 'none'; runner: frame-ancestors = Academy only,
  'wasm-unsafe-eval' and no 'unsafe-eval');
- Cloudflare Workers Free static-asset limits hold (20,000 files, 25 MiB each).
"""
import hashlib
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIST = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "qa-dist"
HOST = "https://skilltrail-qa.theo-pezet.fr"
RUNNER = "https://skilltrail-qa-runner.fico0012.workers.dev"
EXPECTED_PRODUCT = "011d770ee7ea62d0e789ff08e8c7466b6960a7c4"
problems = []


def fail(msg):
    problems.append(msg)


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


release = json.loads((DIST / "release.json").read_text(encoding="utf-8"))
for key in ("source", "product", "academyOrigin", "runnerOrigin"):
    if not release.get(key):
        fail(f"release.json: {key} missing")
if release.get("product") != EXPECTED_PRODUCT:
    fail(f"release.json: product {release.get('product')} is not the approved QA4 product {EXPECTED_PRODUCT}")
if release.get("academyOrigin") != HOST or release.get("runnerOrigin") != RUNNER:
    fail("release.json: unexpected origins")
try:
    qa_fixes = json.loads((ROOT / "academy" / "deploy" / "qa-fixes.json").read_text(encoding="utf-8"))["fixes"]
    expected_fixes = [{"id": fix["id"], "files": fix["files"]} for fix in qa_fixes]
except Exception as e:
    fail(f"qa-fixes.json unreadable: {e}")
    expected_fixes = []
if release.get("qaFixes") != expected_fixes:
    fail("release.json: qaFixes does not match academy/deploy/qa-fixes.json")
# Differences from the pinned product are allowed only for the reviewed QA
# fixes listed in academy/deploy/qa-fixes.json (empty for QA4).
allowed = {f for fix in expected_fixes for f in fix.get("files", [])}
unexpected = [f for f in release.get("productDiff", []) if f not in allowed]
if unexpected:
    fail(f"product differs from {EXPECTED_PRODUCT} outside the listed QA fixes: {unexpected[:10]}")

for name in ("academy", "runner"):
    root = DIST / name
    manifest = {f["path"]: f for f in json.loads((DIST / f"{name}-manifest.json").read_text())["files"]}
    found = {p.relative_to(root).as_posix(): p for p in root.rglob("*") if p.is_file()}
    for rel in sorted(set(manifest) ^ set(found)):
        fail(f"{name}: {rel} {'not in manifest' if rel in found else 'missing'}")
    for rel, p in found.items():
        m = manifest.get(rel)
        if m and (m["bytes"] != p.stat().st_size or m["sha256"] != sha(p)):
            fail(f"{name}: {rel} does not match its manifest")
        if p.is_symlink():
            fail(f"{name}: {rel} is a link")
        if p.stat().st_size > 25 * 1024 ** 2:
            fail(f"{name}: {rel} exceeds 25 MiB")
    if len(found) > 20000:
        fail(f"{name}: more than 20,000 files")
    if "index.html" not in found or "_headers" not in found:
        fail(f"{name}: index.html or _headers missing")

app, run = DIST / "academy", DIST / "runner"
# Separation.
if any(p.suffix == ".whl" or "pyodide" in p.relative_to(app).parts for p in app.rglob("*")):
    fail("academy: contains runtime files")
for forbidden in ("academy.mjs", "academy.css", "python", "content", "stats", "vendor"):
    if (run / forbidden).exists():
        fail(f"runner: contains Academy's {forbidden}")
allowed_runner = {"index.html", "runner.mjs", "worker.mjs", "sw.js", "harness.py", "config.json", "_headers"}
for p in run.rglob("*"):
    rel = p.relative_to(run)
    if p.is_file() and rel.parts[0] != "pyodide" and rel.as_posix() not in allowed_runner:
        fail(f"runner: unexpected file {rel}")
# Origins.
cfg = json.loads((run / "config.json").read_text())
if cfg.get("hostOrigins") != [HOST]:
    fail(f"runner config.json hostOrigins = {cfg.get('hostOrigins')}")
if json.loads((app / "python/runner-origin.json").read_text()).get("runnerOrigin") != RUNNER:
    fail("academy runner-origin.json")
# Headers.
ah, rh = (app / "_headers").read_text(), (run / "_headers").read_text()
for needle in (f"frame-src {RUNNER};", "frame-ancestors 'none'", "script-src 'self';", "connect-src 'self';", "X-Content-Type-Options: nosniff"):
    if needle not in ah:
        fail(f"academy _headers lacks: {needle}")
for needle in (f"frame-ancestors {HOST};", "script-src 'self' 'wasm-unsafe-eval';", "default-src 'none'", "X-Content-Type-Options: nosniff"):
    if needle not in rh:
        fail(f"runner _headers lacks: {needle}")
for text, who in ((ah, "academy"), (rh, "runner")):
    if "'unsafe-eval'" in text.replace("'wasm-unsafe-eval'", "") or "RUNNER_ORIGIN" in text or "example.org" in text:
        fail(f"{who} _headers: placeholder or unsafe-eval")

if problems:
    print("QA bundle verification FAILED:")
    print("\n".join("- " + p for p in problems))
    sys.exit(1)
print(f"QA bundles verified: product {release['product']} + fixes {[f['id'] for f in release.get('qaFixes', [])]}, source {release['source']}")
