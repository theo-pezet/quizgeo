"""Developer check of the pandas exercises with the CPython on this machine.

The real check runs in Pyodide in CI (job "Python scientific stack":
node --test academy/python/content.test.mjs with the wheels fetched). This
script gives the same verdicts faster on a computer that has pandas and
matplotlib installed (pip install pandas matplotlib), with no browser:

    python3 academy/tests/scientific/check_content_cpython.py

Paths "/data/…" in the exercises are rewritten to a temporary folder.
Versions may differ from the workspace's (see the report it prints).
"""
import asyncio, json, os, pathlib, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
os.environ["MPLBACKEND"] = "Agg"
dump = subprocess.run(["node", "--input-type=module", "-e",
    "const m = await import(process.argv[1]); console.log(JSON.stringify(m.EXERCISES.filter(e => e.requires?.length)))",
    str(ROOT / "python" / "content" / "index.mjs")], capture_output=True, text=True, check=True).stdout
exercises = json.loads(dump)
harness = {}
exec(compile((ROOT / "python-runner" / "harness.py").read_text(), "harness.py", "exec"), harness)
import matplotlib, pandas  # noqa: E402
print(f"CPython {sys.version.split()[0]}, pandas {pandas.__version__}, matplotlib {matplotlib.__version__}")
failures = 0


def run(ex, code, seed):
    import matplotlib.pyplot as plt
    plt.close("all")
    data = tempfile.mkdtemp()
    fix = lambda s: s.replace("/data/", data + "/")
    for name, text in ex.get("files", {}).items():
        pathlib.Path(data, name).write_text(text, encoding="utf-8")
    for name, rel in ex.get("dataFiles", {}).items():
        pathlib.Path(data, name).write_text((ROOT / "python" / rel).read_text(encoding="utf-8"), encoding="utf-8")
    ns = {"__name__": "__main__"}
    cwd = os.getcwd()
    os.chdir(data)
    import contextlib, io
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            asyncio.run(harness["run_main"](fix(code), ns))
    except Exception as e:
        return f"{type(e).__name__}: {e}", []
    finally:
        os.chdir(cwd)
    os.chdir(data)
    try:
        return None, harness["run_tests"](ns, fix(ex["tests"]), seed, "")
    finally:
        os.chdir(cwd)


for ex in exercises:
    for seed in (1, 2, 3, 12345):
        err, res = run(ex, ex["solution"], seed)
        bad = [r for r in res if not r["ok"]]
        if err or bad or len(res) < 2:
            failures += 1
            print(f"FAIL {ex['id']} solution (seed {seed}): {err or [(r['name'], r['message'][:200]) for r in bad]}")
    for label, code in [("starter", ex["starter"])] + [(f"wrong #{i + 1}", w) for i, w in enumerate(ex["wrong"])]:
        err, res = run(ex, code, 7)
        if not err and all(r["ok"] for r in res):
            failures += 1
            print(f"FAIL {ex['id']}: the {label} passes the tests")
    print(f"checked {ex['id']} (failures so far: {failures})")
sys.exit(1 if failures else 0)
