"""Negative tests for QA16 packaging guards (local, no network, no secret).

Runs build-qa.py and verify-qa.py in a temporary detached Git worktree of the
current commit, with the ignored generated Pyodide dependencies copied in.
Covers: dirty tracked product changes (unstaged and staged), untracked product
files excluded, source SHA falsification, unauthorized committed product
change hidden by a forged release.json productDiff, pin/qaFixes/packages
falsification, unauthorized QA_PRODUCT_COMMIT override, version.json presence
and exact correspondence with release.json, compatibility with ignored
generated dependencies, and QA5-PKG-001 (preserved for QA16) bundle integrity attacks with
recomputed manifests (tampered/deleted/added Academy file, altered CSP,
altered Runner script, altered wheel, inconsistent generated files, duplicate
manifest entries, symlink and non-empty qa-fixes.json), QA16 experimental
boundaries (ATLAS-HOST-01: generated activation files name only the approved
origins, JavaScript Runner bundle rebuilt from its allowlist, no QuickJS/
prototype/dev artifact in the Academy or Python Runner bundle), and QA7-PKG-001 font licences (three approved OFL TXT
files present with exact Git bytes, refused when deleted/modified even with
recomputed manifest; other TXT files never copied), always keeping the
authentic bundle accepted.
"""
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
PY = sys.executable
EXPECTED_PRODUCT = "6b475c521e8a9f730f1958560deb9461ca536a94"
JS_RUNNER = "https://skilltrail-qa-js-runner.fico0012.workers.dev"
EXPECTED_PACKAGES = ["numpy", "pandas", "matplotlib", "scipy", "tzdata"]
BASE = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT).decode().strip()
WORK = pathlib.Path(tempfile.mkdtemp(prefix="qa13-packaging-test-"))
WORK.rmdir()
ENV = {k: v for k, v in os.environ.items() if k != "QA_PRODUCT_COMMIT"}


def git(*args):
    return subprocess.run(["git", *args], cwd=WORK, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def run(script, *args, env=None):
    return subprocess.run([PY, f"academy/tools/{script}", *args], cwd=WORK, env=env or ENV, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def build(env=None):
    return run("build-qa.py", env=env)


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


def version_path():
    return WORK / "qa-dist" / "academy" / "version.json"


def read_version():
    return json.loads(version_path().read_text(encoding="utf-8"))


def write_version(data):
    version_path().write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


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

    # 1. Clean build, verify, version.json generation and ignored generated dependencies.
    clean_dist()
    b = build()
    check("clean build succeeds with ignored generated dependencies", b, True)
    rel = release()
    assert rel["release"] == "qa16" and rel["product"] == EXPECTED_PRODUCT and rel["source"] == BASE, rel
    assert rel["productDiff"] == [] and rel["qaFixes"] == [], rel
    expected_version = {
        "schema": "skilltrail.academy.version",
        "version": 1,
        "release": "qa16",
        "source": BASE,
        "product": EXPECTED_PRODUCT,
        "pyodide": "314.0.8",
        "packages": EXPECTED_PACKAGES,
    }
    assert read_version() == expected_version, read_version()
    app_manifest_doc = json.loads((WORK / "qa-dist" / "academy-manifest.json").read_text(encoding="utf-8"))
    manifest_paths = [f["path"] for f in app_manifest_doc["files"]]
    runner_manifest_doc = json.loads((WORK / "qa-dist" / "runner-manifest.json").read_text(encoding="utf-8"))
    runner_paths = [f["path"] for f in runner_manifest_doc["files"]]
    assert "version.json" in manifest_paths, "generated version.json missing from Academy manifest"
    font_licenses = ("fonts/JetBrainsMono-OFL.txt", "fonts/Nunito-OFL.txt", "fonts/NunitoSans-OFL.txt")
    for license_rel in font_licenses:
        assert license_rel in manifest_paths, f"approved font licence missing from Academy manifest: {license_rel}"
        approved = git("show", f"{EXPECTED_PRODUCT}:academy/{license_rel}")
        assert approved.returncode == 0, output(approved)
        actual = (WORK / "qa-dist" / "academy" / license_rel).read_bytes()
        assert actual == approved.stdout, f"font licence bytes differ from approved Git blob: {license_rel}"
        entry = next(entry for entry in app_manifest_doc["files"] if entry["path"] == license_rel)
        assert entry == {
            "path": license_rel,
            "bytes": len(approved.stdout),
            "sha256": hashlib.sha256(approved.stdout).hexdigest(),
        }, entry
    print("PASS three approved font licences are present in the bundle and manifest with exact Git bytes")
    assert json.loads((WORK / "qa-dist" / "academy" / "atlas" / "js-runner-origin.json").read_text(encoding="utf-8")) == {"runnerOrigin": JS_RUNNER, "servedSha": BASE}
    js_paths = [f["path"] for f in json.loads((WORK / "qa-dist" / "js-runner-manifest.json").read_text(encoding="utf-8"))["files"]]
    assert {"index.html", "runner.js", "worker.js", "guest-bootstrap.mjs", "virtual-dom.mjs", "shared/protocol.mjs", "shared/js-subset.mjs", "forms-runtime.mjs", "forms-dom.mjs", "forms-guest.mjs", "shared/forms-protocol.mjs", "config.json", "_headers"} == {p for p in js_paths if not p.startswith("vendor/quickjs/")}, js_paths
    assert [p for p in js_paths if p.endswith(".wasm")] == ["vendor/quickjs/emscripten-module.wasm"]
    all_bundle_paths = [p.lower() for p in manifest_paths + runner_paths]
    for forbidden in ("quickjs", "prototype", "atlas-js-isolation", "serve-atlas-js.py"):
        assert not any(forbidden in p for p in all_bundle_paths), forbidden
    assert not any(p.endswith(".test.mjs") or p.startswith(("tests/", "tools/", "deploy/")) for p in all_bundle_paths)
    assert not any(p.endswith(".wasm") for p in manifest_paths), "Academy bundle must contain no WebAssembly"
    assert [p for p in runner_paths if p.endswith(".wasm")] == ["pyodide/pyodide.asm.wasm"]
    check("clean verify succeeds with empty product diff", verify(), True, "product " + EXPECTED_PRODUCT + " + fixes []")
    assert not (WORK / "academy" / "python-runner" / "pyodide").is_symlink()

    # 2. Unauthorized product override environment variable is refused.
    clean_dist()
    override_env = dict(ENV, QA_PRODUCT_COMMIT="0" * 40)
    check("unauthorized QA_PRODUCT_COMMIT override is refused", build(env=override_env), False, "QA_PRODUCT_COMMIT override refused")
    assert not (WORK / "qa-dist").exists(), "refused override must not leave qa-dist"

    # 3. Uncommitted tracked product changes are refused (unstaged and staged).
    target = WORK / "academy" / "academy.mjs"
    target.write_text(target.read_text(encoding="utf-8") + "\n/* DIRTY_QA16_PROBE */\n", encoding="utf-8")
    clean_dist()
    check("dirty tracked product change refused by build", build(), False, "uncommitted changes")
    assert not (WORK / "qa-dist").exists(), "refused build must not leave qa-dist"
    git("add", "academy/academy.mjs")
    check("staged product change refused by build", build(), False, "uncommitted changes")
    reset_state()

    # 4. Untracked product files are excluded from the bundles.
    probe = WORK / "academy" / "untracked-probe.mjs"
    probe.write_text("export const untracked = true;\n", encoding="utf-8")
    clean_dist()
    check("build succeeds with an untracked product file", build(), True)
    check("verify succeeds with an untracked product file", verify(), True)
    assert not (WORK / "qa-dist" / "academy" / "untracked-probe.mjs").exists(), "untracked product file leaked into bundle"
    reset_state()

    # 5. UX-003 version.json must be present and exactly match release.json.
    clean_dist()
    check("clean build before version metadata falsification", build(), True)
    original_version = read_version()
    write_version(dict(original_version, product="0" * 40))
    check("falsified version product is refused", verify(), False, "version.json does not match release.json")
    write_version(dict(original_version, source="0" * 40))
    check("falsified version source is refused", verify(), False, "version.json does not match release.json")
    write_version(dict(original_version, release="qa4"))
    check("falsified version release is refused", verify(), False, "version.json does not match release.json")
    write_version(dict(original_version, packages=["numpy"]))
    check("falsified version packages list is refused", verify(), False, "version.json does not match release.json")
    write_version(dict(original_version, extra="field"))
    check("extra version.json field is refused", verify(), False, "version.json does not match release.json")
    version_path().unlink()
    check("missing version.json is refused", verify(), False, "version.json missing or unreadable")
    write_version(original_version)
    check("restored version.json verifies", verify(), True)

    # 6. A falsified release source SHA does not match the checked-out commit.
    clean_dist()
    check("clean build before source falsification", build(), True)
    rel = release()
    rel["source"] = "0" * 40
    write_release(rel)
    check("falsified release source SHA is refused", verify(), False, "does not match the checked-out commit")
    reset_state()

    # 7. An unauthorized committed product change cannot be hidden by forging release.json.
    target.write_text(target.read_text(encoding="utf-8") + "\n/* UNAUTHORIZED_COMMIT_QA16_PROBE */\n", encoding="utf-8")
    git("add", "academy/academy.mjs")
    commit = git("-c", "user.name=QA16 Packaging Test", "-c", "user.email=qa13-test@example.invalid", "commit", "-m", "probe: unauthorized product change")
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

    # 7b. A non-allowlisted TXT file is not copied into the bundle (QA7-PKG-001).
    extra_txt = WORK / "academy" / "fonts" / "NOT-APPROVED.txt"
    extra_txt.write_text("not an approved font licence\n", encoding="utf-8")
    git("add", "academy/fonts/NOT-APPROVED.txt")
    commit = git("-c", "user.name=QA16 Packaging Test", "-c", "user.email=qa13-test@example.invalid", "commit", "-m", "probe: unapproved TXT file")
    if commit.returncode != 0:
        raise AssertionError("could not create temporary TXT probe commit: " + output(commit))
    clean_dist()
    check("build succeeds but leaves unapproved TXT out of the Academy bundle", build(), True)
    assert release()["productDiff"] == ["academy/fonts/NOT-APPROVED.txt"], release()
    assert not (WORK / "qa-dist" / "academy" / "fonts" / "NOT-APPROVED.txt").exists(), "unapproved TXT leaked into bundle"
    check("unapproved committed TXT file is refused by verify", verify(), False, "outside the listed QA fixes")
    reset_state()
    assert not extra_txt.exists(), "reset_state did not remove the unapproved TXT probe"

    # 8. Pin, release, qaFixes and package metadata cannot be forged in release.json.
    clean_dist()
    check("clean build before metadata falsification", build(), True)
    original = release()
    forged = dict(original, product="41c82ca4bae89a8b859d54a702d9b963eb6674f0")
    write_release(forged)
    check("falsified product pin is refused", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="08452ac9f57e4e140230a4354863c99c8d38eee1"))
    check("deployed QA5 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="855d41b5b82263d1eaf2f795fadee6c4d7813ae5"))
    check("deployed QA6 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="2c0485a9c939d772fee549236d3d8edc46cb5a4a"))
    check("deployed QA7 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="4036c4ce20ed7f1e250c42691ab392e851ef34da"))
    check("QA8 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="478d2dc2bad8dc6f53c68db2d86b2a2d9bac0f61"))
    check("deployed QA9 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="18b8ff41169da9f5c3806012233d61935dfef5d7"))
    check("QA10 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="697eaa888eba9358c9feebee1e712c2bc6d748c7"))
    check("QA11 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="42e421644c2c4355c4ed51a7def45840d743d5fe"))
    check("QA12 final product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="2e028c37c2c6caad61d943e3ea38b29be6f95bfa"))
    check("deployed QA13 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="e5a0f2f90c287aea0d4e878424bc2af9925cd383"))
    check("deployed QA13.1 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="0c5627d002b8baf6a0a993d94e8ae0e985bf06f1"))
    check("deployed QA13.2 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="8031f2eeb15154c0c5efd050f90c2887235afea1"))
    check("deployed QA13.3 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="0565cd58ea147a3d9337375928b47f7f75d08856"))
    check("previous QA13.4 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="0862ec50fcfe908d630eeee1a6841e231b54c365"))
    check("previous QA14 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="b827d483b47ef81554838f823b8821d9b821123f"))
    check("previous QA15 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, product="22ce0cf1e4244314b015231836d54748dfad0806"))
    check("obsolete QA12 product pin is refused for QA16", verify(), False, "is not the approved QA16 product")
    write_release(dict(original, jsRunnerOrigin="https://evil.invalid"))
    check("falsified JavaScript Runner origin is refused", verify(), False, "unexpected origins")
    write_release(dict(original, release="qa4"))
    check("falsified release label is refused", verify(), False, "unexpected release")
    write_release(dict(original, qaFixes=[{"id": "FAKE", "files": []}]))
    check("falsified qaFixes is refused", verify(), False, "does not match academy/deploy/qa-fixes.json")
    write_release(dict(original, packages=["numpy"]))
    check("falsified packages list is refused", verify(), False, "unexpected packages")
    write_release(original)
    check("restored release.json verifies", verify(), True)

    # 9. QA5-PKG-001 (preserved for QA16): even when the manifest is recomputed to look internally
    # consistent, every file is checked against approved P8 blobs, approved
    # templates, expected generated values and Pyodide integrity references.
    def update_manifest(name, rel, add=False, remove=False):
        mp = WORK / "qa-dist" / f"{name}-manifest.json"
        doc = json.loads(mp.read_text(encoding="utf-8"))
        if remove:
            doc["files"] = [entry for entry in doc["files"] if entry.get("path") != rel]
        else:
            data = (WORK / "qa-dist" / name / rel).read_bytes()
            digest = hashlib.sha256(data).hexdigest()
            matched = False
            for entry in doc["files"]:
                if entry.get("path") == rel:
                    entry["bytes"] = len(data)
                    entry["sha256"] = digest
                    matched = True
            if not matched and add:
                doc["files"].append({"path": rel, "bytes": len(data), "sha256": digest})
            doc["files"].sort(key=lambda entry: entry["path"])
        mp.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")

    academy_manifest = WORK / "qa-dist" / "academy-manifest.json"
    runner_manifest = WORK / "qa-dist" / "runner-manifest.json"
    orig_academy_manifest = academy_manifest.read_bytes()
    orig_runner_manifest = runner_manifest.read_bytes()

    # 9a. Tampered product file with a recomputed manifest.
    target = WORK / "qa-dist" / "academy" / "academy.mjs"
    orig_product = target.read_bytes()
    target.write_bytes(orig_product + b"\n/* QA5-PKG-001 TAMPER (QA16) */\n")
    update_manifest("academy", "academy.mjs")
    check("tampered product file is refused with recomputed manifest", verify(), False, "differs from the approved expected")
    target.write_bytes(orig_product)
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9b. Deleted product file with its manifest entry removed.
    target.unlink()
    update_manifest("academy", "academy.mjs", remove=True)
    check("deleted product file is refused with updated manifest", verify(), False, "missing expected file academy.mjs")
    target.write_bytes(orig_product)
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9b2. QA16 on-demand modules: a missing or altered lazily loaded module is
    # refused even when the manifest is recomputed to match the tampered bundle.
    lazy_missing = WORK / "qa-dist" / "academy" / "python" / "ui.mjs"
    orig_lazy_missing = lazy_missing.read_bytes()
    lazy_missing.unlink()
    update_manifest("academy", "python/ui.mjs", remove=True)
    check("missing lazily loaded Python UI module is refused with updated manifest", verify(), False, "missing expected file python/ui.mjs")
    lazy_missing.write_bytes(orig_lazy_missing)
    academy_manifest.write_bytes(orig_academy_manifest)

    lazy_altered = WORK / "qa-dist" / "academy" / "global-backup.mjs"
    orig_lazy_altered = lazy_altered.read_bytes()
    lazy_altered.write_bytes(orig_lazy_altered + b"\n/* QA16 on-demand module tamper */\n")
    update_manifest("academy", "global-backup.mjs")
    check("altered lazily loaded backup module is refused with recomputed manifest", verify(), False, "differs from the approved expected")
    lazy_altered.write_bytes(orig_lazy_altered)
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9c. Unauthorized added file with an apparently valid manifest entry.
    added = WORK / "qa-dist" / "academy" / "not-approved.mjs"
    added.write_bytes(b"export const injected = true;\n")
    update_manifest("academy", "not-approved.mjs", add=True)
    check("unexpected added product file is refused with valid manifest entry", verify(), False, "unexpected file not-approved.mjs")
    added.unlink()
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9d. Altered CSP header with a recomputed manifest.
    headers = WORK / "qa-dist" / "academy" / "_headers"
    orig_headers = headers.read_bytes()
    headers.write_bytes(orig_headers.replace(b"object-src 'none'", b"object-src *"))
    update_manifest("academy", "_headers")
    check("altered Academy CSP is refused with recomputed manifest", verify(), False, "does not exactly match the approved template")
    headers.write_bytes(orig_headers)
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9d2. Academy frame-src cannot be widened to a local/experimental JS Runner origin.
    headers.write_bytes(orig_headers.replace(
        b"frame-src https://skilltrail-qa-runner.fico0012.workers.dev " + JS_RUNNER.encode() + b";",
        b"frame-src https://skilltrail-qa-runner.fico0012.workers.dev " + JS_RUNNER.encode() + b" http://localhost:18877;",
    ))
    update_manifest("academy", "_headers")
    check("widened Academy frame-src is refused with recomputed manifest", verify(), False, "does not exactly match the approved template")
    headers.write_bytes(orig_headers)
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9d3. Altered Runner CSP with a recomputed manifest.
    runner_headers = WORK / "qa-dist" / "runner" / "_headers"
    orig_runner_headers = runner_headers.read_bytes()
    runner_headers.write_bytes(orig_runner_headers.replace(b"'wasm-unsafe-eval'", b"'wasm-unsafe-eval' 'unsafe-eval'"))
    update_manifest("runner", "_headers")
    check("altered Runner CSP is refused with recomputed manifest", verify(), False, "does not exactly match the approved template")
    runner_headers.write_bytes(orig_runner_headers)
    runner_manifest.write_bytes(orig_runner_manifest)

    # 9e. Altered Runner script with a recomputed manifest.
    runner_file = WORK / "qa-dist" / "runner" / "runner.mjs"
    orig_runner_file = runner_file.read_bytes()
    runner_file.write_bytes(orig_runner_file + b"\n// QA5-PKG-001 RUNNER TAMPER (QA16)\n")
    update_manifest("runner", "runner.mjs")
    check("altered Runner file is refused with recomputed manifest", verify(), False, "differs from the approved expected")
    runner_file.write_bytes(orig_runner_file)
    runner_manifest.write_bytes(orig_runner_manifest)

    # 9f. Altered Pyodide wheel with a recomputed manifest.
    runner_doc = json.loads(orig_runner_manifest.decode("utf-8"))
    wheel_entry = min((entry for entry in runner_doc["files"] if entry["path"].startswith("pyodide/") and entry["path"].endswith(".whl")), key=lambda entry: entry["bytes"])
    wheel_rel = wheel_entry["path"]
    wheel_path = WORK / "qa-dist" / "runner" / wheel_rel
    orig_wheel = wheel_path.read_bytes()
    wheel_path.write_bytes(orig_wheel + b"\x00QA5-PKG-001-QA16")
    update_manifest("runner", wheel_rel)
    check("altered Pyodide wheel is refused with recomputed manifest", verify(), False, "differs from the approved expected")
    wheel_path.write_bytes(orig_wheel)
    runner_manifest.write_bytes(orig_runner_manifest)

    # 9g. Inconsistent generated file (version metadata and runner config) with recomputed manifest.
    version_file = WORK / "qa-dist" / "academy" / "version.json"
    orig_version_bytes = version_file.read_bytes()
    version_file.write_text(json.dumps(dict(original_version, release="qa4"), indent=2) + "\n", encoding="utf-8")
    update_manifest("academy", "version.json")
    check("inconsistent generated version.json is refused with recomputed manifest", verify(), False, "version.json does not match release.json")
    version_file.write_bytes(orig_version_bytes)
    academy_manifest.write_bytes(orig_academy_manifest)
    config_file = WORK / "qa-dist" / "runner" / "config.json"
    orig_config = config_file.read_bytes()
    config_file.write_text(json.dumps({"hostOrigins": ["https://evil.invalid"], "packages": EXPECTED_PACKAGES}, indent=2) + "\n", encoding="utf-8")
    update_manifest("runner", "config.json")
    check("inconsistent generated runner config.json is refused with recomputed manifest", verify(), False, "runner config.json hostOrigins")
    config_file.write_bytes(orig_config)
    runner_manifest.write_bytes(orig_runner_manifest)

    # 9g2. ATLAS-HOST-01: generated activation files can only name the approved origins.
    def refuse_tampered(bundle, rel, change, label, message, delete=False):
        manifest = WORK / "qa-dist" / f"{bundle}-manifest.json"
        saved_manifest = manifest.read_bytes()
        path = WORK / "qa-dist" / bundle / rel
        saved = path.read_bytes() if path.exists() else None
        if delete:
            path.unlink()
            update_manifest(bundle, rel, remove=True)
        else:
            path.write_bytes(change(saved))
            update_manifest(bundle, rel, add=saved is None)
        check(label, verify(), False, message)
        if saved is None:
            path.unlink()
        else:
            path.write_bytes(saved)
        manifest.write_bytes(saved_manifest)

    evil = lambda data: data.replace(JS_RUNNER.encode(), b"https://evil.invalid")
    refuse_tampered("academy", "atlas/js-runner-origin.json", evil, "another JavaScript Runner origin is refused", "must name only the approved JavaScript Runner origin")
    refuse_tampered("academy", "atlas/hosted.mjs", evil, "altered hosted activation descriptor is refused", "atlas/hosted.mjs differs from the approved expected")
    refuse_tampered("js-runner", "worker.js", lambda d: d + b"\n// tamper\n", "altered JavaScript Runner Worker is refused", "js-runner: worker.js differs from the approved expected")
    refuse_tampered("js-runner", "vendor/quickjs/emscripten-module.wasm", lambda d: d + b"\x00", "altered QuickJS engine is refused", "differs from the approved expected")
    refuse_tampered("js-runner", "shared/js-subset.mjs", None, "missing subset validator is refused", "js-runner: missing expected file shared/js-subset.mjs", delete=True)
    refuse_tampered("js-runner", "csp-probe-worker.js", lambda d: b"// probe\n", "unlisted JavaScript Runner file is refused", "js-runner: unexpected file csp-probe-worker.js")
    refuse_tampered("js-runner", "config.json", lambda d: d.replace(b"skilltrail-qa.theo-pezet.fr", b"evil.invalid"), "another Academy origin in the JavaScript Runner is refused", "js-runner: config.json differs from the approved expected")
    refuse_tampered("js-runner", "_headers", lambda d: d.replace(b"connect-src 'self'", b"connect-src *"), "widened JavaScript Runner CSP is refused", "js-runner _headers does not exactly match")

    # 9g3. Generated Python runner origin cannot point to another origin.
    runner_origin_file = WORK / "qa-dist" / "academy" / "python" / "runner-origin.json"
    orig_runner_origin = runner_origin_file.read_bytes()
    runner_origin_file.write_text(json.dumps({"runnerOrigin": "https://evil.invalid"}, indent=2) + "\n", encoding="utf-8")
    update_manifest("academy", "python/runner-origin.json")
    check("altered Academy runner-origin.json is refused with recomputed manifest", verify(), False, "academy runner-origin.json")
    runner_origin_file.write_bytes(orig_runner_origin)
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9h. Duplicate manifest entry.
    doc = json.loads(orig_academy_manifest.decode("utf-8"))
    doc["files"].append(dict(doc["files"][0]))
    academy_manifest.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    check("duplicate manifest entries are refused", verify(), False, "duplicate manifest entry")
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9i. Non-empty qa-fixes.json is refused for QA16 and preserved requirement.
    fixes_file = WORK / "academy" / "deploy" / "qa-fixes.json"
    orig_fixes = fixes_file.read_bytes()
    fixes_file.write_text(json.dumps({"comment": "probe", "fixes": [{"id": "FAKE", "files": ["academy/academy.mjs"]}]}, indent=2) + "\n", encoding="utf-8")
    check("non-empty qa-fixes.json is refused for QA16", verify(), False, "must remain empty for QA16")
    fixes_file.write_bytes(orig_fixes)

    # 9i2. Experimental JavaScript Runner/QuickJS artifacts are refused in either bundle.
    experimental = WORK / "qa-dist" / "academy" / "quickjs-emscripten.wasm"
    experimental.write_bytes(b"\x00asm\x01\x00\x00\x00")
    update_manifest("academy", "quickjs-emscripten.wasm", add=True)
    check("experimental QuickJS artifact in Academy is refused with valid manifest entry", verify(), False, "forbidden development/experimental-runner artifact")
    experimental.unlink()
    academy_manifest.write_bytes(orig_academy_manifest)
    runner_experimental = WORK / "qa-dist" / "runner" / "worker.js"
    runner_experimental.write_bytes(b"// experimental JavaScript runner probe\n")
    update_manifest("runner", "worker.js", add=True)
    check("experimental JS Runner artifact in Runner is refused with valid manifest entry", verify(), False, "forbidden development/experimental-runner artifact")
    runner_experimental.unlink()
    runner_manifest.write_bytes(orig_runner_manifest)

    # 9i3. QA7-PKG-001: a deleted or modified approved font licence is refused even with recomputed manifest.
    license_rel = "fonts/NunitoSans-OFL.txt"
    license_path = WORK / "qa-dist" / "academy" / license_rel
    orig_license = license_path.read_bytes()
    license_path.unlink()
    update_manifest("academy", license_rel, remove=True)
    check("deleted approved font licence is refused with updated manifest", verify(), False, "missing expected file " + license_rel)
    license_path.write_bytes(orig_license + b"\nQA7-PKG-001 TAMPER\n")
    update_manifest("academy", license_rel)
    check("modified approved font licence is refused with recomputed manifest", verify(), False, "differs from the approved expected source/dependency content")
    license_path.write_bytes(orig_license)
    academy_manifest.write_bytes(orig_academy_manifest)

    # 9j. Symlink (or Windows directory junction fallback) in the bundle is refused.
    link = WORK / "qa-dist" / "academy" / "symlink-probe.mjs"
    link_dir = WORK / "qa-dist" / "academy" / "junction-probe"
    made_link = None
    try:
        os.symlink(target.name, link)
        made_link = "symlink"
    except (OSError, NotImplementedError, AttributeError):
        if os.name == "nt":
            made = subprocess.run(["cmd", "/c", "mklink", "/J", str(link_dir), str(WORK / "qa-dist" / "academy" / "python")],
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            if made.returncode == 0:
                made_link = "junction"
    if made_link == "symlink":
        update_manifest("academy", "symlink-probe.mjs", add=True)
        check("symlink in bundle is refused", verify(), False, "symlink/junction not allowed")
        link.unlink()
        academy_manifest.write_bytes(orig_academy_manifest)
    elif made_link == "junction":
        check("directory junction in bundle is refused", verify(), False, "symlink/junction not allowed")
        os.rmdir(link_dir)
    else:
        print("SKIP symlink/junction creation not permitted on this host")

    # 9k. The authentic bundle must still be accepted after restoring all probes.
    target.write_bytes(orig_product)
    academy_manifest.write_bytes(orig_academy_manifest)
    runner_manifest.write_bytes(orig_runner_manifest)
    check("authentic bundle still verifies after integrity tests", verify(), True, "product " + EXPECTED_PRODUCT + " + fixes []")

    print("ALL QA16 PACKAGING NEGATIVE TESTS PASSED")
finally:
    clean_dist()
    subprocess.run(["git", "worktree", "remove", "--force", str(WORK)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    shutil.rmtree(WORK, ignore_errors=True)
