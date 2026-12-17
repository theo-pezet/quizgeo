"""Negative tests for QA4 packaging guards (local, no network, no secret).

Runs build-qa.py and verify-qa.py in a temporary detached Git worktree of the
current commit, with the ignored generated Pyodide dependencies copied in.
Covers: dirty tracked product changes (unstaged and staged), untracked product
files excluded, source SHA falsification, unauthorized committed product
change hidden by a forged release.json productDiff, pin/qaFixes/packages
falsification, and compatibility with ignored generated dependencies.
"""
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
PY = sys.executable
EXPECTED_PRODUCT = "011d770ee7ea62d0e789ff08e8c7466b6960a7c4"
BASE = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT).decode().strip()
WORK = pathlib.Path(tempfile.mkdtemp(prefix="qa4-packaging-test-"))
WORK.rmdir()
ENV = {k: v for k, v in os.environ.items() if k != "QA_PRODUCT_COMMIT"}


def git(*args):
    return subprocess.run(["git", *args], cwd=WORK, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def run(script, *args):
    return subprocess.run([PY, f"academy/tools/{script}", *args], cwd=WORK, env=ENV, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def build():
    return run("build-qa.py")


def verify():
    return run("verify-qa.py", "qa-dist")


def output(proc):
    return (proc.stdout + proc.stderr).decode("utf-8", errors="replace")


def clean_dist():
    shutil.rmtree(WORK / "qa-dist", ignore_errors=True)


def reset_state():
    clean_dist()
    probe = WORK / "academy" / "untracked-probe.mjs"
    if probe.exists():
        probe.unlink()
    git("reset", "--hard", BASE)
    if (WORK / "academy" / "academy.mjs").read_text(encoding="utf-8").find("PROBE") >= 0:
        raise AssertionError("reset_state left a probe marker in academy.mjs")


def release():
    return json.loads((WORK / "qa-dist" / "release.json").read_text(encoding="utf-8"))


def write_release(data):
    (WORK / "qa-dist" / "release.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def check(label, proc, expect_ok, message=None):
    ok = (proc.returncode == 0) == expect_ok
    if message is not None:
        ok = ok and message in output(proc)
    if not ok:
        raise AssertionError(f"{label}: exit={proc.returncode}, expected ok={expect_ok}, message={message!r}\n{output(proc)}")
    print("PASS", label)


try:
    subprocess.run(["git", "worktree", "add", "--detach", str(WORK), BASE], cwd=ROOT, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    source_runtime = ROOT / "academy" / "python-runner" / "pyodide"
    if not (source_runtime / "pyodide.asm.wasm").exists():
        raise SystemExit("Generated Pyodide dependencies are missing: fetch-pyodide.sh must be run locally.")
    shutil.copytree(source_runtime, WORK / "academy" / "python-runner" / "pyodide")

    # 1. Clean build, verify and ignored generated dependencies.
    clean_dist()
    b = build()
    check("clean build succeeds with ignored generated dependencies", b, True)
    rel = release()
    assert rel["product"] == EXPECTED_PRODUCT and rel["source"] == BASE, rel
    assert rel["productDiff"] == [] and rel["qaFixes"] == [], rel
    check("clean verify succeeds with empty product diff", verify(), True, "product " + EXPECTED_PRODUCT + " + fixes []")
    assert not (WORK / "academy" / "python-runner" / "pyodide").is_symlink()

    # 2. Uncommitted tracked product changes are refused (unstaged and staged).
    target = WORK / "academy" / "academy.mjs"
    target.write_text(target.read_text(encoding="utf-8") + "\n/* DIRTY_QA4_PROBE */\n", encoding="utf-8")
    clean_dist()
    check("dirty tracked product change refused by build", build(), False, "uncommitted changes")
    assert not (WORK / "qa-dist").exists(), "refused build must not leave qa-dist"
    git("add", "academy/academy.mjs")
    check("staged product change refused by build", build(), False, "uncommitted changes")
    reset_state()

    # 3. Untracked product files are excluded from the bundles.
    probe = WORK / "academy" / "untracked-probe.mjs"
    probe.write_text("export const untracked = true;\n", encoding="utf-8")
    clean_dist()
    check("build succeeds with an untracked product file", build(), True)
    check("verify succeeds with an untracked product file", verify(), True)
    assert not (WORK / "qa-dist" / "academy" / "untracked-probe.mjs").exists(), "untracked product file leaked into bundle"
    reset_state()

    # 4. A falsified source SHA does not match the checked-out commit.
    clean_dist()
    check("clean build before source falsification", build(), True)
    rel = release()
    rel["source"] = "0" * 40
    write_release(rel)
    check("falsified release source SHA is refused", verify(), False, "does not match the checked-out commit")
    reset_state()

    # 5. An unauthorized committed product change cannot be hidden by forging release.json.
    target.write_text(target.read_text(encoding="utf-8") + "\n/* UNAUTHORIZED_COMMIT_QA4_PROBE */\n", encoding="utf-8")
    git("add", "academy/academy.mjs")
    commit = git("-c", "user.name=QA4 Packaging Test", "-c", "user.email=qa4-test@example.invalid", "commit", "-m", "probe: unauthorized product change")
    if commit.returncode != 0:
        raise AssertionError("could not create temporary probe commit: " + output(commit))
    clean_dist()
    check("build of unauthorized product commit succeeds but reports it", build(), True)
    assert release()["productDiff"] == ["academy/academy.mjs"], release()
    check("unauthorized committed product change is refused", verify(), False, "outside the listed QA fixes")
    rel = release()
    rel["productDiff"] = []
    write_release(rel)
    check("forged empty productDiff does not bypass independent Git diff", verify(), False, "does not match the independently recomputed Git diff")
    reset_state()

    # 6. Pin, qaFixes and package metadata cannot be forged in release.json.
    clean_dist()
    check("clean build before metadata falsification", build(), True)
    original = release()
    forged = dict(original, product="41c82ca4bae89a8b859d54a702d9b963eb6674f0")
    write_release(forged)
    check("falsified product pin is refused", verify(), False, "is not the approved QA4 product")
    write_release(dict(original, qaFixes=[{"id": "FAKE", "files": []}]))
    check("falsified qaFixes is refused", verify(), False, "does not match academy/deploy/qa-fixes.json")
    write_release(dict(original, packages=["numpy"]))
    check("falsified packages list is refused", verify(), False, "unexpected packages")
    write_release(original)
    check("restored release.json verifies", verify(), True)

    print("ALL QA4 PACKAGING NEGATIVE TESTS PASSED")
finally:
    clean_dist()
    subprocess.run(["git", "worktree", "remove", "--force", str(WORK)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    shutil.rmtree(WORK, ignore_errors=True)
