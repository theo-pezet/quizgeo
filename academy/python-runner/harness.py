"""Test harness for Skilltrail Python exercises (runs inside the runner).

Tests are plain functions named test_*; their docstring says what they
check. They run in a copy of the learner's namespace, after the learner's
code, so they can call the learner's functions. SEED drives hidden data.
OUTPUT holds what the learner's program printed. This harness gives
feedback; it is not tamper-proof: learner code can interfere with it.
"""
import traceback as _tb


def run_tests(learner_ns, tests_src, seed, output):
    ns = dict(learner_ns)
    ns["SEED"] = seed
    ns["OUTPUT"] = output
    ns["__name__"] = "skilltrail_tests"
    exec(compile(tests_src, "tests.py", "exec"), ns)
    results = []
    for name, fn in list(ns.items()):
        if not (name.startswith("test_") and callable(fn)):
            continue
        doc = (fn.__doc__ or name).strip()
        try:
            fn()
            results.append({"name": name, "doc": doc, "ok": True, "message": ""})
        except AssertionError as e:
            results.append({"name": name, "doc": doc, "ok": False, "message": str(e) or "The check failed."})
        except Exception as e:
            frames = [f for f in _tb.extract_tb(e.__traceback__) if f.filename == "main.py"]
            where = f" (line {frames[-1].lineno} of your code)" if frames else ""
            results.append({"name": name, "doc": doc, "ok": False, "message": f"{type(e).__name__}: {e}{where}"})
    return results
