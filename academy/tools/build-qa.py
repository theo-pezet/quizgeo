"""Build two static QA bundles. No network, credentials or deployment here."""
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ACADEMY = ROOT / "academy"
OUT = ROOT / "qa-dist"
HOST = "https://skilltrail-qa.theo-pezet.fr"
RUNNER = "https://skilltrail-qa-runner.fico0012.workers.dev"
CORE = {"package.json", "pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"}
PACKAGES = ["numpy", "pandas", "matplotlib", "scipy", "tzdata"]
# QA4 approved product (CONSOLIDATION). The bundle must equal this commit,
# apart from the deployment tooling listed below; verify-qa.py independently
# pins the same product and refuses any difference outside the reviewed QA
# fixes list (empty for QA4: QA-001..QA-004 are part of the product).
PRODUCT = "011d770ee7ea62d0e789ff08e8c7466b6960a7c4"
requested = os.environ.get("QA_PRODUCT_COMMIT")
if requested and requested != PRODUCT:
    raise SystemExit("QA_PRODUCT_COMMIT override refused: QA4 product is pinned to " + PRODUCT)
TOOLING = [":(exclude)academy/tools/build-qa.py", ":(exclude)academy/tools/verify-qa.py", ":(exclude)academy/tools/check-qa-live.py", ":(exclude)academy/deploy", ":(exclude)academy/DEPLOY-QA.md"]

def copy(src, dest):
    if not src.is_file() or src.is_symlink():
        raise ValueError(f"Not a regular file: {src}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)

def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + "\n")

def main():
    if OUT.exists():
        raise SystemExit("Remove qa-dist before building again")
    app, runner = OUT / "academy", OUT / "runner"
    tracked = subprocess.check_output(["git", "ls-files", "-z", "academy"], cwd=ROOT).decode().split("\0")
    for name in filter(None, tracked):
        rel = pathlib.PurePosixPath(name).relative_to("academy")
        if rel.parts[0] in {"tests", "tools", "python-runner", "deploy"} or any(p.startswith(".") for p in rel.parts):
            continue
        if rel.name.endswith(".test.mjs"):
            continue
        if rel.parts[0] == "vendor" and rel.as_posix() not in {"vendor/codemirror/codemirror.bundle.mjs", "vendor/codemirror/LICENSES.txt"}:
            continue
        if rel.suffix in {".html", ".css", ".mjs", ".js", ".json", ".csv", ".svg", ".png", ".webp", ".woff2"} or rel.name == "LICENSES.txt":
            copy(ROOT / name, app / rel)
    for name in ("index.html", "runner.mjs", "worker.mjs", "sw.js", "harness.py"):
        copy(ACADEMY / "python-runner" / name, runner / name)
    runtime = ACADEMY / "python-runner" / "pyodide"
    assert json.loads((runtime / "package.json").read_text())["version"] == "314.0.8"
    lock = json.loads((runtime / "pyodide-lock.json").read_text())["packages"]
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
    write(app / "python/runner-origin.json", {"runnerOrigin": RUNNER})
    write(runner / "config.json", {"hostOrigins": [HOST], "packages": PACKAGES})
    (app / "_headers").write_text((ACADEMY / "_headers.example").read_text().replace("RUNNER_ORIGIN", RUNNER))
    (runner / "_headers").write_text((ACADEMY / "python-runner/_headers").read_text().replace("https://academy.example.org", HOST))
    for root in (app, runner):
        files = sorted(p for p in root.rglob("*") if p.is_file())
        if len(files) > 20000 or any(p.stat().st_size > 25 * 1024**2 for p in files):
            raise ValueError("Static asset limit exceeded")
        if not (root / "index.html").is_file():
            raise ValueError("Missing index")
        write(OUT / (root.name + "-manifest.json"), {"files": [{"path": p.relative_to(root).as_posix(), "bytes": p.stat().st_size, "sha256": hashlib.sha256(p.read_bytes()).hexdigest()} for p in files]})
        print(root.name, len(files), sum(p.stat().st_size for p in files), "bytes")
    assert not (app / "python-runner").exists()
    assert not (runner / "academy.mjs").exists()
    try:
        resolved = subprocess.check_output(["git", "rev-parse", "--verify", PRODUCT + "^{commit}"], cwd=ROOT, stderr=subprocess.DEVNULL).decode().strip()
        if resolved != PRODUCT:
            raise SystemExit("Pinned QA product does not resolve to its exact commit: " + PRODUCT)
        subprocess.check_call(["git", "merge-base", "--is-ancestor", PRODUCT, "HEAD"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except subprocess.CalledProcessError:
        raise SystemExit("Pinned QA product commit is missing or is not an ancestor of HEAD: " + PRODUCT)
    diff = subprocess.check_output(["git", "diff", "--name-only", PRODUCT, "HEAD", "--", "academy", *TOOLING], cwd=ROOT).decode().split()
    fixes = json.loads((ROOT / "academy" / "deploy" / "qa-fixes.json").read_text())["fixes"]
    write(OUT / "release.json", {"source": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT).decode().strip(), "product": PRODUCT, "productDiff": diff, "qaFixes": [{"id": f["id"], "files": f["files"]} for f in fixes], "academyOrigin": HOST, "runnerOrigin": RUNNER, "pyodide": "314.0.8", "packages": PACKAGES})

if __name__ == "__main__":
    main()
