"""Test harness for Skilltrail Python exercises (runs inside the runner).

Tests are plain functions named test_*; their docstring says what they
check. They run in a copy of the learner's namespace, after the learner's
code, so they can call the learner's functions. SEED drives hidden data.
OUTPUT holds what the learner's program printed. This harness gives
feedback; it is not tamper-proof: learner code can interfere with it.
"""
import traceback as _tb


# ---------- A check that says what it saw ----------
# "assert total(orders) == 12" says nothing when it fails. As pytest does, the
# test is read before it runs, and each assert without a message gets one: the
# condition, then the value of each side. "assert total(orders) == 12, total(orders)"
# gets the same: a value alone does not say what it is. Every part is still calculated once,
# in the same order; the message is built only after a failure.
# One message stays under the 600 characters that the page keeps.


def _show(value, most=170):
    import reprlib

    try:
        big = type(value) in (list, tuple, dict, set, frozenset, range) and len(value) > 200
        text = reprlib.repr(value) if big else repr(value)
    except Exception as e:
        return f"a value that cannot be shown ({type(e).__name__})"
    if "\n" in text:
        text = " ".join(text.split())
    return text if len(text) <= most else text[:most] + " …"


def _difference(a, b, path=""):
    """Where two lists, dicts or long texts first differ, or None."""
    kind = type(a)
    if kind is not type(b) or kind not in (dict, list, tuple, str):
        if not path or (type(a) in (int, float) and type(b) in (int, float) and a == b):
            return None
        return f"{path} is {_show(a, 50)} on the left, {_show(b, 50)} on the right"
    if kind is str:
        at = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
        if min(len(a), len(b)) <= 40:
            return f"{path} is {_show(a, 50)} on the left, {_show(b, 50)} on the right" if path else None
        start = max(0, at - 10)
        return f"{path} character {at + 1}, in {a[start:at + 15]!r} on the left, {b[start:at + 15]!r} on the right".strip()
    if kind is dict:
        for side, one, other in (("left", b, a), ("right", a, b)):
            missing = [k for k in one if k not in other]
            if missing:
                return f"{path + ': ' if path else ''}{_show(missing[0], 50)} is missing on the {side}"
        keys = list(b)
    else:
        if len(a) != len(b):
            return f"{path + ': ' if path else ''}{len(a)} item{'s' * (len(a) != 1)} on the left, {len(b)} on the right"
        keys = range(len(b))
    for k in keys:
        if a[k] != b[k]:
            return _difference(a[k], b[k], f"{path}[{_show(k, 30)}]")
    return None


def _explain(source, *sides, compared=None):
    lines, last = [f"This must be true: {source}"], []
    try:
        found = _difference(*compared) if compared else None
        if found and len(found) <= 200:
            last = [f"First difference: {found}"]
    except Exception:
        pass
    for name, value, given in sides:
        if given and (callable(value) or type(value).__name__ == "module"):
            continue
        line = f"{name} is: {_show(value, 90 if given else 170)}"
        if line not in lines and sum(map(len, lines + last)) + len(line) < 580:
            lines.append(line)
    return "\n".join(lines + last)


def speaking_asserts(src, filename):
    """The parsed file, where a failed assert explains itself."""
    import ast

    tree = ast.parse(src, filename)

    def text(node, most=130):
        found = " ".join((ast.get_source_segment(src, node) or ast.unparse(node)).split())
        return found if len(found) <= most else found[:most] + " …"

    def is_plain(node):
        try:
            ast.literal_eval(node)
            return True
        except Exception:
            return False

    def side(i, store=False):
        return ast.Name(f"_skilltrail_side_{i}", ast.Store() if store else ast.Load())

    def parts(test):
        """What to show, and the same condition written with these parts."""
        if isinstance(test, ast.Compare) and len(test.ops) == 1:
            left, right = test.left, test.comparators[0]
            # abs(a - b) < 0.01: a and b say more than their difference.
            if isinstance(left, ast.Call) and isinstance(left.func, ast.Name) and left.func.id == "abs" and len(left.args) == 1 and isinstance(left.args[0], ast.BinOp) and isinstance(left.args[0].op, ast.Sub):
                gap = left.args[0]
                near = ast.Call(left.func, [ast.BinOp(side(0), ast.Sub(), side(1))], [])
                return [gap.left, gap.right], ast.Compare(near, test.ops, [right])
            return [left, right], ast.Compare(side(0), test.ops, [side(1)])
        if isinstance(test, ast.Call) and len(test.args) >= 2 and not any(isinstance(a, ast.Starred) for a in test.args):
            name = test.func.id if isinstance(test.func, ast.Name) else getattr(test.func, "attr", "")
            if name.lstrip("_") in ("close", "isclose", "allclose", "near"):
                return test.args[:2], ast.Call(test.func, [side(0), side(1), *test.args[2:]], test.keywords)
            if name == "isinstance":
                return test.args[:1], ast.Call(test.func, [side(0), *test.args[1:]], test.keywords)
        if isinstance(test, ast.UnaryOp) and isinstance(test.op, ast.Not):
            return [test.operand], ast.UnaryOp(test.op, side(0))
        return [], test

    def given(node):
        """total(orders)["sum"] -> orders: the names handed to the function."""
        while isinstance(node, (ast.Subscript, ast.Attribute)):
            node = node.value
        return [a for a in node.args if isinstance(a, ast.Name)][:2] if isinstance(node, ast.Call) else []

    def bare(node):
        """The values given as a message without a word; None: a real message."""
        if node.msg is None:
            return []
        if isinstance(node.msg, ast.Tuple):
            texts = [e for e in node.msg.elts if isinstance(e, (ast.JoinedStr, ast.Starred)) or isinstance(e, ast.Constant) and isinstance(e.value, str)]
            return None if texts else node.msg.elts
        if isinstance(node.msg, (ast.Name, ast.Call, ast.Subscript, ast.Attribute)) and any(ast.dump(part) == ast.dump(node.msg) for part in ast.walk(node.test)):
            return [node.msg]
        return None

    class Speak(ast.NodeTransformer):
        def visit_Assert(self, node, extra=None):
            extra = bare(node) if extra is None else extra
            if extra is None:
                return node
            # "A and B": two asserts, one after the other, to name the wrong one.
            if isinstance(node.test, ast.BoolOp) and isinstance(node.test.op, ast.And):
                return [one for v in node.test.values for one in self.visit_Assert(ast.copy_location(ast.Assert(v, node.msg), v), extra)]
            shown, test = parts(node.test)
            equal = isinstance(test, ast.Compare) and len(test.ops) == 1 and isinstance(test.ops[0], ast.Eq) and len(shown) == 2
            before = [ast.Assign([side(i, True)], part) for i, part in enumerate(shown)]
            say = [ast.Tuple([ast.Constant(text(part)), side(i), ast.Constant(False)], ast.Load()) for i, part in enumerate(shown) if not is_plain(part)]
            say += [ast.Tuple([ast.Constant(a.id), ast.Name(a.id, ast.Load()), ast.Constant(True)], ast.Load()) for part in shown for a in given(part)]
            say += [ast.Tuple([ast.Constant(text(part)), part, ast.Constant(False)], ast.Load()) for part in extra if not is_plain(part)]
            message = ast.Call(ast.Name("_skilltrail_explain", ast.Load()), [ast.Constant(text(node.test, 200)), *say], [ast.keyword("compared", ast.Tuple([side(0), side(1)], ast.Load()))] if equal else [])
            return [ast.copy_location(one, node) for one in (*before, ast.Assert(test, message))]

    return ast.fix_missing_locations(Speak().visit(tree))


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
    ns["_skilltrail_explain"] = _explain
    exec(compile(speaking_asserts(tests_src, "tests.py"), "tests.py", "exec"), ns)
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


def preload(sources, packages):
    """Import what the program will import from these packages: starting pandas
    takes seconds on a phone, and that is not the learner's time. An import that
    fails is left to the program, which reports it."""
    import ast, importlib
    for source in sources:
        try:
            nodes = list(ast.walk(ast.parse(source)))
        except (SyntaxError, ValueError):
            continue
        names = [a.name for n in nodes if isinstance(n, ast.Import) for a in n.names]
        for n in nodes:
            if isinstance(n, ast.ImportFrom) and n.module and not n.level:
                names += [n.module, *(f"{n.module}.{a.name}" for a in n.names)]
        for name in names:
            if name.split(".")[0] in packages:
                try:
                    importlib.import_module(name)
                except Exception:
                    pass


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
    import importlib, importlib.machinery, importlib.util, sys

    # The test files, and only them, are read with speaking_asserts.
    class Reader(importlib.machinery.SourceFileLoader):
        def get_code(self, fullname):
            file = self.get_filename(fullname)
            return compile(speaking_asserts(importlib.util.decode_source(self.get_data(file)), file), file, "exec", dont_inherit=True)

        def exec_module(self, module):
            module.__dict__["_skilltrail_explain"] = _explain
            super().exec_module(module)

    class Finder:
        files = {path[:-3].replace("/", "."): "/project/" + path for path in paths}

        @classmethod
        def find_spec(cls, name, path=None, target=None):
            file = cls.files.get(name)
            return importlib.util.spec_from_file_location(name, file, loader=Reader(name, file)) if file else None

    sys.meta_path.insert(0, Finder)
    try:
        return _run_test_files(paths)
    finally:
        sys.meta_path.remove(Finder)


def _run_test_files(paths):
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
# end of file
