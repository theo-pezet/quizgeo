"""Build three static QA13.4 bundles (Academy, Python Runner, JavaScript Runner). No network, credentials or deployment here."""
import hashlib
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ACADEMY = ROOT / "academy"
OUT = ROOT / "qa-dist"
RELEASE = "qa13-4"
HOST = "https://skilltrail-qa.theo-pezet.fr"
RUNNER = "https://skilltrail-qa-runner.fico0012.workers.dev"
JS_RUNNER = "https://skilltrail-qa-js-runner.fico0012.workers.dev"
JS_SOURCE = "prototypes/atlas-js-isolation-poc"
# Exact JavaScript Runner inventory, besides the vendored engine directory.
# Tests, the CSP probe Worker, the prototype host page and servers stay out.
JS_RUNNER_FILES = {
    "index.html": "runner/index.html",
    "runner.js": "runner/runner.js",
    "worker.js": "runner/worker.js",
    "guest-bootstrap.mjs": "runner/guest-bootstrap.mjs",
    "virtual-dom.mjs": "runner/virtual-dom.mjs",
    "shared/protocol.mjs": "shared/protocol.mjs",
    "shared/js-subset.mjs": "shared/js-subset.mjs",
    "forms-runtime.mjs": "runner/forms-runtime.mjs",
    "forms-dom.mjs": "runner/forms-dom.mjs",
    "forms-guest.mjs": "runner/forms-guest.mjs",
    "shared/forms-protocol.mjs": "shared/forms-protocol.mjs",
}
JS_VENDOR = "runner/vendor/quickjs/"
PRODUCT_PATHS = ["academy", JS_SOURCE + "/runner", JS_SOURCE + "/shared"]
CORE = {"package.json", "pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"}
PACKAGES = ["numpy", "pandas", "matplotlib", "scipy", "tzdata"]
# QA7-PKG-001: include exactly these three approved OFL font licences, never all TXT files.
FONT_LICENSES = {"fonts/JetBrainsMono-OFL.txt", "fonts/Nunito-OFL.txt", "fonts/NunitoSans-OFL.txt"}
# QA13.4 approved product (P13.4: QA13.3 as deployed plus the fixes of pull request 241: imports confirmed only once saved, engine start outside the learner's time, translated pages, library kept open).
# The bundle must equal this commit, apart from the deployment tooling listed
# below; verify-qa.py independently pins the same product and refuses any
# difference outside the reviewed QA fixes list (empty for QA13.4: the QA fixes
# belong to the pinned product itself). The JavaScript Runner is a separate
# bundle on its own origin; none of its assets may enter the Academy or Python
# Runner bundles.
PRODUCT = "0565cd58ea147a3d9337375928b47f7f75d08856"
requested = os.environ.get("QA_PRODUCT_COMMIT")
if requested and requested != PRODUCT:
    raise SystemExit("QA_PRODUCT_COMMIT override refused: QA13.4 product is pinned to " + PRODUCT)
TOOLING = [":(exclude)academy/tools/build-qa.py", ":(exclude)academy/tools/verify-qa.py", ":(exclude)academy/tools/check-qa-live.py", ":(exclude)academy/deploy", ":(exclude)academy/DEPLOY-QA.md"]


def git_text(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, stderr=subprocess.DEVNULL).decode("utf-8").strip()


def require_clean_tracked_academy():
    result = subprocess.run(
        ["git", "status", "--porcelain=v1", "--untracked-files=no", "--", *PRODUCT_PATHS],
        cwd=ROOT,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if result.returncode != 0:
        raise SystemExit("Cannot inspect Git status: " + result.stderr.decode("utf-8", errors="replace").strip())
    dirty = [line for line in result.stdout.decode("utf-8", errors="replace").splitlines() if line.strip()]
    if dirty:
        raise SystemExit(
            "Refusing to build QA bundles: tracked files under academy/ have uncommitted changes ("
            + "; ".join(dirty[:5])
            + "). Commit them first. Untracked files are excluded from the bundles; ignored generated dependencies such as python-runner/pyodide are allowed."
        )


def resolve_source_commit():
    source = git_text("rev-parse", "HEAD")
    if not re.fullmatch(r"[0-9a-f]{40}", source):
        raise SystemExit("Cannot resolve the source commit (HEAD).")
    return source


def pinned_product_diff(source):
    try:
        resolved = git_text("rev-parse", "--verify", PRODUCT + "^{commit}")
    except subprocess.CalledProcessError:
        resolved = ""
    if resolved != PRODUCT:
        raise SystemExit("Pinned QA product does not resolve to its exact commit: " + PRODUCT)
    ancestor = subprocess.run(
        ["git", "merge-base", "--is-ancestor", PRODUCT, source],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    if ancestor.returncode != 0:
        raise SystemExit("Pinned QA product commit is missing or is not an ancestor of HEAD: " + PRODUCT)
    return subprocess.check_output(
        ["git", "diff", "--name-only", PRODUCT, source, "--", *PRODUCT_PATHS, *TOOLING], cwd=ROOT, stderr=subprocess.DEVNULL
    ).decode("utf-8").split()


def copy(src, dest):
    if not src.is_file() or src.is_symlink():
        raise ValueError(f"Not a regular file: {src}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)


def copy_committed(name, dest):
    data = subprocess.check_output(["git", "show", "HEAD:" + name], cwd=ROOT)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)


def committed_text(name):
    return subprocess.check_output(["git", "show", "HEAD:" + name], cwd=ROOT).decode("utf-8")


def hosted_module():
    descriptor = json.dumps({"academyOrigin": HOST, "jsRunnerOrigin": JS_RUNNER})
    return "// Generated by academy/tools/build-qa.py for the private QA bundle.\nexport const ATLAS_HOSTED = Object.freeze(" + descriptor + ");\n"


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def require_experimental_hosted_boundaries(app, runner):
    """Keep JavaScript Runner/prototype assets out of the other two bundles."""
    config_path = app / "atlas" / "js-runner-origin.json"
    if not config_path.is_file():
        raise SystemExit("QA13.4 packaging: academy/atlas/js-runner-origin.json missing from the hosted Academy bundle")
    try:
        config = json.loads(config_path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise SystemExit(f"QA13.4 packaging: academy/atlas/js-runner-origin.json unreadable: {exc}")
    if config.get("runnerOrigin") != JS_RUNNER:
        raise SystemExit(
            "QA13.4 packaging: hosted Academy bundle must point academy/atlas/js-runner-origin.json at the approved JavaScript Runner origin only."
        )
    for root, label in ((app, "academy"), (runner, "runner")):
        for path in sorted(root.rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(root).as_posix()
            lower = rel.lower()
            parts = pathlib.PurePosixPath(lower).parts
            forbidden = (
                "quickjs" in lower
                or "prototype" in lower
                or "atlas-js-isolation" in lower
                or lower.endswith(".test.mjs")
                or any(part in {"tests", "tools", "deploy"} for part in parts)
                or lower in {"runner.js", "worker.js", "serve-atlas-js.py"}
            )
            if label == "academy" and (lower.endswith(".wasm") or "pyodide" in parts):
                forbidden = True
            if label == "runner" and lower.endswith(".wasm") and rel != "pyodide/pyodide.asm.wasm":
                forbidden = True
            if forbidden:
                raise SystemExit(f"QA13.4 packaging: development/experimental-runner artifact refused in {label} bundle: {rel}")


def main():
    require_clean_tracked_academy()
    if OUT.exists():
        raise SystemExit("Remove qa-dist before building again")
    source = resolve_source_commit()
    diff = pinned_product_diff(source)
    app, runner, js_runner = OUT / "academy", OUT / "runner", OUT / "js-runner"
    tracked = subprocess.check_output(["git", "ls-files", "-z", "--", "academy"], cwd=ROOT).decode("utf-8").split("\0")
    for name in filter(None, tracked):
        rel = pathlib.PurePosixPath(name).relative_to("academy")
        if rel.parts[0] in {"tests", "tools", "python-runner", "deploy"} or any(p.startswith(".") for p in rel.parts):
            continue
        if rel.name.endswith(".test.mjs"):
            continue
        if rel.parts[0] == "vendor" and rel.as_posix() not in {"vendor/codemirror/codemirror.bundle.mjs", "vendor/codemirror/LICENSES.txt"}:
            continue
        if rel.suffix in {".html", ".css", ".mjs", ".js", ".json", ".csv", ".svg", ".png", ".webp", ".woff2"} or rel.name == "LICENSES.txt" or rel.as_posix() in FONT_LICENSES:
            copy_committed(name, app / rel)
    for name in ("index.html", "runner.mjs", "worker.mjs", "sw.js", "harness.py"):
        copy_committed("academy/python-runner/" + name, runner / name)
    runtime = ACADEMY / "python-runner" / "pyodide"
    assert json.loads((runtime / "package.json").read_text(encoding="utf-8"))["version"] == "314.0.8"
    lock = json.loads((runtime / "pyodide-lock.json").read_text(encoding="utf-8"))["packages"]
    todo, seen = list(PACKAGES), set()
    while todo:
        name = todo.pop()
        if name in seen:
            continue
        seen.add(name)
        p = lock[name]
        file = p["file_name"]
        if pathlib.Path(file).name != file:
            raise ValueError("Invalid wheel path")
        src = runtime / file
        if hashlib.sha256(src.read_bytes()).hexdigest() != p["sha256"]:
            raise ValueError(f"Hash mismatch: {file}")
        copy(src, runner / "pyodide" / file)
        todo.extend(p["depends"])
    for file in CORE:
        copy(runtime / file, runner / "pyodide" / file)
    for rel, name in JS_RUNNER_FILES.items():
        copy_committed(f"{JS_SOURCE}/{name}", js_runner / rel)
    vendored = git_text("ls-files", "--", f"{JS_SOURCE}/{JS_VENDOR}").splitlines()
    if not any(name.endswith("/emscripten-module.wasm") for name in vendored):
        raise SystemExit("QA13.4 packaging: vendored QuickJS engine missing")
    for name in vendored:
        copy_committed(name, js_runner / name.removeprefix(JS_SOURCE + "/runner/"))
    write(js_runner / "config.json", {"hostOrigin": HOST, "servedSha": source})
    (js_runner / "_headers").write_bytes(committed_text(JS_SOURCE + "/runner/_headers").replace("https://academy.example.org", HOST).encode("utf-8"))
    write(app / "python/runner-origin.json", {"runnerOrigin": RUNNER})
    # ATLAS-HOST-01: the only place where hosted ATLAS activation is granted.
    write(app / "atlas/js-runner-origin.json", {"runnerOrigin": JS_RUNNER, "servedSha": source})
    (app / "atlas/hosted.mjs").write_bytes(hosted_module().encode("utf-8"))
    write(runner / "config.json", {"hostOrigins": [HOST], "packages": PACKAGES})
    # UX-003: generated static metadata from the same values as release.json.
    # The tracked source academy/version.json only carries the local marker.
    write(app / "version.json", {
        "schema": "skilltrail.academy.version",
        "version": 1,
        "release": RELEASE,
        "source": source,
        "product": PRODUCT,
        "pyodide": "314.0.8",
        "packages": PACKAGES,
    })
    (app / "_headers").write_bytes(committed_text("academy/_headers.example").replace("RUNNER_ORIGIN", RUNNER + " " + JS_RUNNER).encode("utf-8"))
    (runner / "_headers").write_bytes(committed_text("academy/python-runner/_headers").replace("https://academy.example.org", HOST).encode("utf-8"))
    require_experimental_hosted_boundaries(app, runner)
    for root in (app, runner, js_runner):
        files = sorted(p for p in root.rglob("*") if p.is_file())
        if len(files) > 20000 or any(p.stat().st_size > 25 * 1024**2 for p in files):
            raise ValueError("Static asset limit exceeded")
        if not (root / "index.html").is_file():
            raise ValueError("Missing index")
        write(OUT / (root.name + "-manifest.json"), {"files": [{"path": p.relative_to(root).as_posix(), "bytes": p.stat().st_size, "sha256": hashlib.sha256(p.read_bytes()).hexdigest()} for p in files]})
        print(root.name, len(files), sum(p.stat().st_size for p in files), "bytes")
    assert not (app / "python-runner").exists()
    assert not (runner / "academy.mjs").exists()
    fixes = json.loads((ROOT / "academy" / "deploy" / "qa-fixes.json").read_text(encoding="utf-8"))["fixes"]
    write(OUT / "release.json", {"release": RELEASE, "source": source, "product": PRODUCT, "productDiff": diff, "qaFixes": [{"id": f["id"], "files": f["files"]} for f in fixes], "academyOrigin": HOST, "runnerOrigin": RUNNER, "jsRunnerOrigin": JS_RUNNER, "pyodide": "314.0.8", "packages": PACKAGES})


if __name__ == "__main__":
    main()
