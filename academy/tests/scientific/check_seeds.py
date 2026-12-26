"""A right answer must pass whatever the random data.

Runs the official solution of every standard-library Python exercise on many
seeds, with the harness of the runner, then the other right answers of
alternatives.py. An unlucky draw that refuses a right
answer (py6.export@1 did, about 9 times out of 100) is an error here.

    python3 academy/tests/scientific/check_seeds.py [seeds] [seconds for one exercise]
"""
import asyncio, contextlib, io, json, os, pathlib, random, subprocess, sys, tempfile, time

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from alternatives import ALTERNATIVES

ROOT = pathlib.Path(__file__).resolve().parents[2]
SEEDS = int(sys.argv[1]) if len(sys.argv) > 1 else 60
SECONDS = float(sys.argv[2]) if len(sys.argv) > 2 else 4  # at most, for one slow exercise
exercises = json.loads(subprocess.run(["node", "--input-type=module", "-e",
    "const m = await import(process.argv[1]); console.log(JSON.stringify(m.EXERCISES.filter(e => e.tests && !e.requires?.length)))",
    (ROOT / "python" / "content" / "index.mjs").as_uri()], capture_output=True, text=True, check=True).stdout)
harness = {}
exec(compile((ROOT / "python-runner" / "harness.py").read_text(encoding="utf-8"), "harness.py", "exec"), harness)
failures = runs = 0
home = os.getcwd()
unknown = set(ALTERNATIVES) - {ex["id"] for ex in exercises}
assert not unknown, f"alternatives for unknown exercises: {unknown}"
cases = [(ex, ex["solution"], ex["id"]) for ex in exercises]
cases += [(ex, code, f"{ex['id']}, other answer {n}") for ex in exercises for n, code in enumerate(ALTERNATIVES.get(ex["id"], []), 1)]
for ex, solution, label in cases:
    start = time.time()
    draw = random.Random(label)  # its own seeds: a new exercise does not change those of the others
    with tempfile.TemporaryDirectory() as data:
        fix = lambda s: s.replace("/data/", data + "/").replace('"/data"', f'"{data}"')
        for i in range(SEEDS):
            if i and time.time() - start > SECONDS:
                break
            for name, text in (ex.get("files") or {}).items():
                pathlib.Path(data, name).write_text(text, encoding="utf-8")
            for name, rel in (ex.get("dataFiles") or {}).items():
                pathlib.Path(data, name).write_text((ROOT / "python" / rel).read_text(encoding="utf-8"), encoding="utf-8")
            os.chdir(data)
            ns, out, seed = {"__name__": "__main__"}, io.StringIO(), draw.randrange(1, 2_000_000_000)
            try:
                with contextlib.redirect_stdout(out), contextlib.redirect_stderr(io.StringIO()):
                    asyncio.run(harness["run_main"](fix(solution), ns))
                    results = harness["run_tests"](ns, fix(ex["tests"]), seed, out.getvalue())
                bad = [f"{r['name']}: {r['message'][:200]}" for r in results if not r["ok"]] or ([] if results else ["no test ran"])
            except Exception as e:
                bad = [f"{type(e).__name__}: {e}"]
            finally:
                os.chdir(home)
            runs += 1
            if bad:
                failures += 1
                print(f"FAIL {label} (seed {seed}): {bad}")
                break
print(f"{len(exercises)} exercises, {len(cases) - len(exercises)} other right answers, {runs} runs, {failures} failures")
sys.exit(1 if failures or not exercises else 0)
