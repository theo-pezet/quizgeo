"""Test harness for Skilltrail Python exercises (runs inside the runner).

Tests are plain functions named test_*; their docstring says what they
check. They run in a copy of the learner's namespace, after the learner's
code, so they can call the learner's functions. SEED drives hidden data.
OUTPUT holds what the learner's program printed. This harness gives
feedback; it is not tamper-proof: learner code can interfere with it.
"""
import traceback as _tb


def expected_tests(tests_src):
    """The test functions the exercise defines, in order (parsed, not run)."""
    import ast

    return [n.name for n in ast.parse(tests_src).body if isinstance(n, ast.FunctionDef) and n.name.startswith("test_")]


def run_tests(learner_ns, tests_src, seed, output):
    """Runs exactly the exercise's tests. A test_* function written by the
    learner is never run nor reported; a missing expected test fails."""
    expected = expected_tests(tests_src)
    ns = dict(learner_ns)
    # The learner's own test_ functions are given to the checker of
    # test-writing exercises as LEARNER_TESTS, never run as results.
    learner_tests = {k: v for k, v in ns.items() if k.startswith("test_") and callable(v)}
    for name in learner_tests:
        del ns[name]
    ns["LEARNER_TESTS"] = learner_tests
    ns["SEED"] = seed
    ns["OUTPUT"] = output
    ns["__name__"] = "skilltrail_tests"
    exec(compile(tests_src, "tests.py", "exec"), ns)
    results = []
    for name in expected:
        fn = ns.get(name)
        if not callable(fn):
            results.append({"name": name, "doc": name, "ok": False, "message": "This test could not be found."})
            continue
        doc = (fn.__doc__ or name).strip()
        try:
            fn()
            results.append({"name": name, "doc": doc, "ok": True, "message": ""})
        except AssertionError as e:
            results.append({"name": name, "doc": doc, "ok": False, "message": str(e) or "The check failed."})
        except Exception as e:
            frames = [f for f in _tb.extract_tb(e.__traceback__) if f.filename == "main.py" or f.filename.startswith("/project/")]
            where = (f" (line {frames[-1].lineno} of your code)" if frames[-1].filename == "main.py" else f" ({frames[-1].filename[9:]}, line {frames[-1].lineno})") if frames else ""
            results.append({"name": name, "doc": doc, "ok": False, "message": f"{type(e).__name__}: {e}{where}"})
    return results


async def run_main(code, ns, filename="main.py"):
    """Run the learner's program (top-level await allowed). Returns the exit
    code: sys.exit(0) or no exit is 0; other exceptions propagate."""
    import ast

    ns["__file__"] = filename
    compiled = compile(code, filename, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
    try:
        result = eval(compiled, ns)
        if result is not None and hasattr(result, "__await__"):
            await result
    except SystemExit as e:
        if e.code in (None, 0):
            return 0
        return e.code if isinstance(e.code, int) else 1
    return 0


def run_test_files(paths):
    """The learner's own test files in a project (always in a fresh
    interpreter): each file is imported as a module from /project, then each
    of its test_* functions is called. This is a small test runner, not
    pytest (no fixtures, no parametrize). One result per test, or one per
    file that cannot be imported."""
    import importlib, sys

    results = []
    for path in paths:
        mod_name = path[:-3].replace("/", ".")
        try:
            if path.startswith("tests/") and "/project/tests" not in sys.path:
                sys.path.insert(1, "/project/tests")
            mod = importlib.import_module(mod_name)
        except Exception as e:
            frames = [f for f in _tb.extract_tb(e.__traceback__) if f.filename.startswith("/project/")]
            where = f" ({frames[-1].filename[9:]}, line {frames[-1].lineno})" if frames else ""
            results.append({"name": path, "doc": f"{path} could not be imported", "ok": False, "message": f"{type(e).__name__}: {e}{where}", "file": path})
            continue
        names = [n for n, v in vars(mod).items() if n.startswith("test_") and callable(v) and getattr(v, "__module__", None) == mod.__name__]
        if not names:
            results.append({"name": path, "doc": f"{path} has no test_ function", "ok": False, "message": "Write functions named test_… in this file.", "file": path})
        for n in names:
            fn = getattr(mod, n)
            doc = (fn.__doc__ or n).strip()
            try:
                fn()
                results.append({"name": n, "doc": doc, "ok": True, "message": "", "file": path})
            except AssertionError as e:
                results.append({"name": n, "doc": doc, "ok": False, "message": str(e) or "The check failed.", "file": path})
            except Exception as e:
                frames = [f for f in _tb.extract_tb(e.__traceback__) if f.filename.startswith("/project/")]
                where = f" ({frames[-1].filename[9:]}, line {frames[-1].lineno})" if frames else ""
                results.append({"name": n, "doc": doc, "ok": False, "message": f"{type(e).__name__}: {e}{where}", "file": path})
    return results


# ---------- Partial reset between plain runs ----------
# A new namespace is not a new interpreter: modules, builtins, sys settings
# and files outside /data would survive from one run to the next. This puts
# back what we know how to put back. It is not a complete reset: test runs
# use a fresh interpreter instead (see runner.mjs). Changes made to library
# modules (standard library or packages) survive a plain run.
_baseline = None


def take_baseline():
    import builtins, os, sys
    global _baseline
    _baseline = {
        "modules": set(sys.modules),
        "builtins": dict(vars(builtins)),
        "path": list(sys.path),
        "recursion": sys.getrecursionlimit(),
        "environ": dict(os.environ),
    }


def restore_baseline():
    import builtins, os, shutil, sys
    b = _baseline
    # Only the learner's OWN modules (files under /project, /data, /tmp or
    # /home/learner) are dropped, so that edits are picked up. Library
    # modules stay: compiled extensions (NumPy, pandas…) cannot be loaded
    # twice in one process, and a library changed by learner code is
    # handled by the fresh interpreter of every test run.
    learner_dirs = ("/project/", "/data/", "/tmp/", "/home/learner/")
    for name in [m for m in sys.modules if m not in b["modules"]]:
        f = getattr(sys.modules[name], "__file__", None) or ""
        if f.startswith(learner_dirs):
            del sys.modules[name]
    d = vars(builtins)
    for k in [k for k in d if k not in b["builtins"]]:
        del d[k]
    d.update(b["builtins"])
    sys.path[:] = b["path"]
    sys.setrecursionlimit(b["recursion"])
    sys.settrace(None)
    sys.setprofile(None)
    os.environ.clear()
    os.environ.update(b["environ"])
    os.chdir("/")
    for folder in ("/tmp", "/home/learner"):
        shutil.rmtree(folder, ignore_errors=True)
        os.makedirs(folder, exist_ok=True)
