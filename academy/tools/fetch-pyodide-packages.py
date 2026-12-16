"""Fetch Pyodide packages (and their dependencies) from official sources.

Used by the CI workflow "Python scientific stack" and, if wanted, on a
computer. Never commits binaries: the wheels go to academy/python-runner/
pyodide/ (git-ignored). Every wheel is checked against the sha256 recorded
in pyodide-lock.json (itself from the npm package, integrity-checked by npm).

Sources, in order:
  1. the official Pyodide CDN:  https://cdn.jsdelivr.net/pyodide/v<version>/full/<wheel>
  2. the official release archive on GitHub (one large .tar.bz2), if 1 fails

Writes a JSON report: version, source, file, size, sha256 check, licence
metadata and the licence files shipped inside each wheel.

    python3 academy/tools/fetch-pyodide-packages.py numpy pandas matplotlib scipy --report /tmp/packages.json
"""
import argparse, hashlib, io, json, pathlib, sys, tarfile, time, urllib.request, zipfile

HERE = pathlib.Path(__file__).resolve().parents[1] / "python-runner" / "pyodide"


def resolve(lock, names):
    want, todo = [], list(names)
    while todo:
        n = todo.pop(0)
        if n not in want:
            want.append(n)
            todo += lock[n]["depends"]
    return want


def get(url, timeout=120):
    req = urllib.request.Request(url, headers={"User-Agent": "skilltrail-academy-ci"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def licence_info(data):
    z = zipfile.ZipFile(io.BytesIO(data))
    meta = next((n for n in z.namelist() if n.endswith(".dist-info/METADATA")), None)
    fields = {"license_expression": None, "license": None, "classifiers": []}
    if meta:
        for line in z.read(meta).decode("utf-8", "replace").splitlines():
            if not line.strip():
                break  # end of headers
            k, _, v = line.partition(":")
            v = v.strip()
            if k == "License-Expression":
                fields["license_expression"] = v
            elif k == "License" and v:
                fields["license"] = v.splitlines()[0][:120]
            elif k == "Classifier" and v.startswith("License ::"):
                fields["classifiers"].append(v)
    fields["license_files"] = sorted(n for n in z.namelist() if ".dist-info/" in n and ("LICEN" in n.upper() or "COPYING" in n.upper() or "/licenses/" in n))[:20]
    return fields


def licence_label(e):
    """License-Expression first (SPDX), then classifiers, then the License field."""
    if e.get("license_expression"):
        return e["license_expression"]
    cls = [c.split(" :: ")[-1] for c in e.get("classifiers", [])]
    return "; ".join(cls) or e.get("license") or "?"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("packages", nargs="+")
    ap.add_argument("--report", required=True)
    ap.add_argument("--dest", default=str(HERE))
    args = ap.parse_args()
    dest = pathlib.Path(args.dest)
    lock_all = json.load(open(dest / "pyodide-lock.json"))
    version = json.load(open(dest / "package.json"))["version"]
    lock = lock_all["packages"]
    names = resolve(lock, args.packages)
    report = {"pyodide": version, "requested": args.packages, "packages": [], "errors": []}
    archive = None
    for name in names:
        p = lock[name]
        target = dest / p["file_name"]
        entry = {"name": name, "version": p["version"], "file": p["file_name"], "depends": p["depends"]}
        t0 = time.time()
        data = target.read_bytes() if target.exists() else None
        source = "cache" if data else None
        if data is None:
            try:
                data = get(f"https://cdn.jsdelivr.net/pyodide/v{version}/full/{p['file_name']}")
                source = "cdn.jsdelivr.net/pyodide (official CDN)"
            except Exception as e:
                report["errors"].append(f"CDN {name}: {e}")
                if archive is None:
                    try:
                        raw = get(f"https://github.com/pyodide/pyodide/releases/download/{version}/pyodide-{version}.tar.bz2", timeout=600)
                        archive = tarfile.open(fileobj=io.BytesIO(raw), mode="r:bz2")
                    except Exception as e2:
                        report["errors"].append(f"GitHub release archive: {e2}")
                        archive = False
                if archive:
                    member = next((m for m in archive.getmembers() if m.name.endswith("/" + p["file_name"])), None)
                    if member:
                        data = archive.extractfile(member).read()
                        source = "github.com/pyodide/pyodide release archive"
        if data is None:
            entry["ok"] = False
            report["packages"].append(entry)
            continue
        digest = hashlib.sha256(data).hexdigest()
        entry.update({"source": source, "bytes": len(data), "sha256_ok": digest == p["sha256"], "seconds": round(time.time() - t0, 2)})
        if digest != p["sha256"]:
            report["errors"].append(f"sha256 mismatch for {p['file_name']}: not written")
            entry["ok"] = False
        else:
            target.write_bytes(data)
            entry["ok"] = True
            entry.update(licence_info(data))
        report["packages"].append(entry)
    report["total_bytes"] = sum(e.get("bytes", 0) for e in report["packages"] if e.get("ok"))
    json.dump(report, open(args.report, "w"), indent=1)
    ok = all(e.get("ok") for e in report["packages"])
    print(f"{len(names)} packages, {report['total_bytes'] / 1e6:.1f} MB, all verified: {ok}")
    for e in report["packages"]:
        lic = licence_label(e)
        print(f"  {e['name']:16} {e['version']:12} {e.get('bytes', 0) / 1e6:6.2f} MB  sha256 {'ok' if e.get('sha256_ok') else 'FAILED'}  licence: {lic}  ({e.get('source')})")
    for err in report["errors"]:
        print("  note:", err)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
