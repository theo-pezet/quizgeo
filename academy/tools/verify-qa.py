"""Verify the two QA bundles before any upload. No network, no credentials.

    python3 academy/tools/verify-qa.py [qa-dist]

Fails (exit 1) unless:
- the working tree under academy/ has no uncommitted changes to tracked files
  (untracked files are excluded from bundles; ignored generated dependencies
  such as python-runner/pyodide are allowed);
- every file of academy/ and runner/ matches its manifest (sha256, size),
  with no extra and no missing file;
- the product is the approved QA5 one: release.json names the pinned product
  commit, its source equals the checked-out built commit HEAD, and the Git
  diff from the pinned product to HEAD (tooling excluded) is recomputed here;
  nothing under academy/ may differ outside the reviewed QA fixes listed in
  academy/deploy/qa-fixes.json (empty for QA5);
- UX-003 version.json in the Academy bundle is present and exactly matches
  release.json (schema, version, release, source, product, pyodide, packages);
  it is generated build tooling and is covered by the manifest, not a
  product-source difference;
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
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIST = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "qa-dist"
HOST = "https://skilltrail-qa.theo-pezet.fr"
RUNNER = "https://skilltrail-qa-runner.fico0012.workers.dev"
EXPECTED_RELEASE = "qa5"
EXPECTED_PRODUCT = "08452ac9f57e4e140230a4354863c99c8d38eee1"
EXPECTED_PYODIDE = "314.0.8"
EXPECTED_PACKAGES = ["numpy", "pandas", "matplotlib", "scipy", "tzdata"]
TOOLING = [":(exclude)academy/tools/build-qa.py", ":(exclude)academy/tools/verify-qa.py", ":(exclude)academy/tools/check-qa-live.py", ":(exclude)academy/deploy", ":(exclude)academy/DEPLOY-QA.md"]
problems = []


def fail(msg):
    problems.append(msg)


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def git_command(*args):
    return subprocess.run(["git", *args], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def git_text(result):
    return result.stdout.decode("utf-8", errors="replace").strip() if result.returncode == 0 else ""


release = json.loads((DIST / "release.json").read_text(encoding="utf-8"))
for key in ("source", "product", "release", "academyOrigin", "runnerOrigin"):
    if not release.get(key):
        fail(f"release.json: {key} missing")
if release.get("release") != EXPECTED_RELEASE:
    fail(f"release.json: unexpected release {release.get('release')}")
if release.get("product") != EXPECTED_PRODUCT:
    fail(f"release.json: product {release.get('product')} is not the approved QA5 product {EXPECTED_PRODUCT}")
if release.get("academyOrigin") != HOST or release.get("runnerOrigin") != RUNNER:
    fail("release.json: unexpected origins")
if release.get("pyodide") != EXPECTED_PYODIDE:
    fail(f"release.json: unexpected Pyodide version {release.get('pyodide')}")
if release.get("packages") != EXPECTED_PACKAGES:
    fail(f"release.json: unexpected packages {release.get('packages')}")

# UX-003: generated static metadata, checked against the release values only.
version_path = DIST / "academy" / "version.json"
try:
    version_meta = json.loads(version_path.read_text(encoding="utf-8"))
except Exception as e:
    fail(f"academy/version.json missing or unreadable: {e}")
    version_meta = None
if version_meta is not None:
    expected_version = {
        "schema": "skilltrail.academy.version",
        "version": 1,
        "release": EXPECTED_RELEASE,
        "source": release.get("source"),
        "product": release.get("product"),
        "pyodide": release.get("pyodide"),
        "packages": release.get("packages"),
    }
    if version_meta != expected_version:
        fail("academy/version.json does not match release.json exactly (schema, version, release, source, product, pyodide, packages)")

try:
    qa_fixes = json.loads((ROOT / "academy" / "deploy" / "qa-fixes.json").read_text(encoding="utf-8"))["fixes"]
    expected_fixes = [{"id": fix["id"], "files": fix["files"]} for fix in qa_fixes]
except Exception as e:
    fail(f"qa-fixes.json unreadable: {e}")
    expected_fixes = []
if release.get("qaFixes") != expected_fixes:
    fail("release.json: qaFixes does not match academy/deploy/qa-fixes.json")

# The working tree and HEAD must be the clean commit that was built. Tracked
# product changes are refused; untracked files are not part of the bundles and
# ignored generated dependencies (python-runner/pyodide) remain allowed.
worktree = git_command("status", "--porcelain=v1", "--untracked-files=no", "--", "academy")
if worktree.returncode != 0:
    fail("git: cannot inspect the working tree under academy/")
else:
    dirty = [line.strip() for line in worktree.stdout.decode("utf-8", errors="replace").splitlines() if line.strip()]
    if dirty:
        fail("tracked files under academy/ have uncommitted changes: " + "; ".join(dirty[:3]))

head_result = git_command("rev-parse", "--verify", "HEAD")
head = git_text(head_result)
if not re.fullmatch(r"[0-9a-f]{40}", head):
    fail("git: cannot resolve the checked-out commit HEAD")
    head = ""
if not isinstance(release.get("source"), str) or not re.fullmatch(r"[0-9a-f]{40}", release.get("source") or ""):
    fail("release.json: source must be a full commit SHA")
if release.get("source") != head:
    fail(f"release.json: source {release.get('source')} does not match the checked-out commit {head or '(unknown)'}")

product_result = git_command("rev-parse", "--verify", EXPECTED_PRODUCT + "^{commit}")
if git_text(product_result) != EXPECTED_PRODUCT:
    fail("pinned QA5 product commit is missing or does not resolve exactly: " + EXPECTED_PRODUCT)
else:
    ancestor = git_command("merge-base", "--is-ancestor", EXPECTED_PRODUCT, head) if head else None
    if ancestor is None or ancestor.returncode != 0:
        fail("pinned QA5 product commit is not an ancestor of the checked-out commit")
    elif head:
        diff_result = git_command("diff", "--name-only", EXPECTED_PRODUCT, head, "--", "academy", *TOOLING)
        if diff_result.returncode != 0:
            fail("git: cannot independently recompute the product diff")
        else:
            independent_diff = diff_result.stdout.decode("utf-8", errors="replace").split()
            declared_diff = release.get("productDiff")
            if not isinstance(declared_diff, list) or not all(isinstance(path, str) for path in declared_diff):
                fail("release.json: productDiff must be a list of paths")
                declared_diff = None
            if declared_diff is not None and sorted(declared_diff) != sorted(independent_diff):
                fail("release.json: productDiff does not match the independently recomputed Git diff: " + str(independent_diff))
            allowed = {f for fix in expected_fixes for f in fix.get("files", [])}
            unexpected = [path for path in independent_diff if path not in allowed]
            if unexpected:
                fail(f"product differs from {EXPECTED_PRODUCT} outside the listed QA fixes: {unexpected[:10]}")

for name in ("academy", "runner"):
    root = DIST / name
    manifest = {f["path"]: f for f in json.loads((DIST / f"{name}-manifest.json").read_text(encoding="utf-8"))["files"]}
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
cfg = json.loads((run / "config.json").read_text(encoding="utf-8"))
if cfg.get("hostOrigins") != [HOST]:
    fail(f"runner config.json hostOrigins = {cfg.get('hostOrigins')}")
if json.loads((app / "python/runner-origin.json").read_text(encoding="utf-8")).get("runnerOrigin") != RUNNER:
    fail("academy runner-origin.json")
# Headers.
ah, rh = (app / "_headers").read_text(encoding="utf-8"), (run / "_headers").read_text(encoding="utf-8")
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
