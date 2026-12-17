"""DR-002: native Finance and Python backups restored in isolated browser profiles.

Uses only synthetic versioned fixtures under tests/fixtures/recovery. Never
touches a real browser profile or real user data. Checks the downloaded
files, restores into a new context, reloads, re-imports twice (idempotence),
and checks conflicts keep the current record.
"""
import json
import os
import pathlib
import time

import pytest

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
FIXTURES = pathlib.Path(__file__).resolve().parents[1] / "fixtures" / "recovery"
FINANCE_FIXTURE = json.loads((FIXTURES / "finance-state-v3.json").read_text(encoding="utf-8"))
PYTHON_FIXTURE = json.loads((FIXTURES / "python-workspace-v2.json").read_text(encoding="utf-8"))
HAS_PYODIDE = (ACADEMY / "python-runner" / "pyodide" / "pyodide.asm.wasm").exists()
pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched: run academy/python-runner/fetch-pyodide.sh")
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]

import importlib.util

spec = importlib.util.spec_from_file_location("serve_python", ACADEMY / "tools" / "serve-python.py")
serve_python = importlib.util.module_from_spec(spec)
spec.loader.exec_module(serve_python)


@pytest.fixture(scope="module")
def origins():
    academy, runner, servers = serve_python.start(0, 0)
    yield academy, runner
    for s in servers:
        s.shutdown()


@pytest.fixture(scope="module", params=BROWSERS)
def pybrowser(request, pw):
    kind = getattr(pw, request.param)
    kwargs = {}
    if request.param == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    try:
        b = kind.launch(**kwargs)
    except Exception as e:
        pytest.skip(f"{request.param} not available: {str(e).splitlines()[0][:120]}")
    b.kind = request.param
    yield b
    b.close()


def new_page(pybrowser, origins):
    ctx = pybrowser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(20000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.goto(origins[0] + "/")
    p.wait_for_selector("#nav button")
    return ctx, p


def wait_until(p, expr, timeout=20000):
    end = time.time() + timeout / 1000
    while time.time() < end:
        if p.evaluate(expr):
            return
        time.sleep(0.1)
    raise AssertionError("timed out waiting for: " + expr)


IDB_READ = """async (key) => {
  const db = await new Promise((ok, ko) => { const r = indexedDB.open('skilltrail-python'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  if (!db.objectStoreNames.contains('kv')) { db.close(); return null; }
  const v = await new Promise((ok, ko) => { const r = db.transaction('kv').objectStore('kv').get(key); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  db.close();
  return v ?? null;
}"""

IDB_WRITE = """async ([text]) => {
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open('skilltrail-python', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('blocked'));
  });
  await new Promise((ok, ko) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ text, rev: 1 }, 'state');
    tx.objectStore('kv').put({ verified: true, verifiedAt: '2026-12-17T00:00:00.000Z' }, 'meta');
    tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error);
  });
  db.close();
}"""


def saved(p, check=lambda s: True, timeout=5):
    end = time.time() + timeout
    while True:
        v = p.evaluate(IDB_READ, "state")
        s = json.loads(v["text"]) if v else None
        if (s is not None and check(s)) or time.time() > end:
            return s
        time.sleep(0.1)


def act(p, action):
    p.locator(f'[data-action="{action}"]:visible').first.click()


def reload(p):
    p.reload()
    p.wait_for_selector("#nav button")


def open_python_home(p):
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()


def business_finance(s):
    return {k: s.get(k) for k in ["attempts", "helpEvents", "notes", "games", "pending", "seeds", "exerciseSeeds"]}


def download_click(p, selector):
    with p.expect_download() as dl:
        p.locator(selector).first.click()
    return dl.value


def test_native_finance_and_python_restore_in_isolated_profiles(pybrowser, origins, tmp_path):
    ctx_a, a = new_page(pybrowser, origins)
    try:
        # ---------- Profile A: synthetic data in both native stores ----------
        a.evaluate("s => localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify(s))", FINANCE_FIXTURE["state"])
        a.evaluate("v => localStorage.setItem('skilltrail.academy.prefs.theme', v)", FINANCE_FIXTURE["preferences"]["theme"])
        a.evaluate(IDB_WRITE, [json.dumps(PYTHON_FIXTURE["data"])])
        reload(a)
        reload(a)

        # 1. Finance native export
        act(a, "skill")
        finance_dl = download_click(a, '[data-action="export"]:visible')
        finance_path = tmp_path / "finance-backup.json"
        finance_dl.save_as(finance_path)
        finance_backup = json.loads(finance_path.read_text(encoding="utf-8"))
        assert finance_backup["format"] == "skilltrail.academy.backup" and finance_backup["version"] == 1
        assert finance_backup["raw"]["skilltrail.academy.prefs.theme"] == "dark"
        assert business_finance(finance_backup["state"]) == business_finance(FINANCE_FIXTURE["state"])

        # 2. Python native export
        open_python_home(a)
        a.wait_for_selector('[data-action="py-backup"]')
        py_dl = download_click(a, '[data-action="py-backup"]')
        py_path = tmp_path / "python-backup.json"
        py_dl.save_as(py_path)
        py_backup = json.loads(py_path.read_text(encoding="utf-8"))
        assert py_backup["format"] == "skilltrail.python.backup" and py_backup["version"] == 2
        assert py_backup["data"] == PYTHON_FIXTURE["data"]

        # 3. Both files are readable/validated by the actual import UI below.

        # 4-7. Import into a blank isolated browser profile, reload and verify persistence.
        ctx_b, b = new_page(pybrowser, origins)
        try:
            assert b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None
            assert saved(b) in (None, {"schema": "skilltrail.python", "version": 1, "exercises": {}, "attempts": [], "help": []})
            act(b, "skill")
            b.set_input_files("#importFile", str(finance_path))
            wait_until(b, "document.getElementById('importPreview').textContent.includes('new record')")
            assert b.locator("#restoreSession").count() == 1
            b.locator("#restoreSession").check()
            act(b, "import-confirm")
            wait_until(b, "document.getElementById('importPreview').textContent.includes('Imported')")
            reload(b)
            restored_finance = json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
            assert business_finance(restored_finance) == business_finance(FINANCE_FIXTURE["state"])
            assert b.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "dark"

            open_python_home(b)
            b.wait_for_selector("#pyImport", state="attached")
            b.set_input_files("#pyImport", str(py_path))
            wait_until(b, "document.getElementById('pyImportResult').textContent.startsWith('Imported:')")
            reload(b)
            imported_python = saved(b)
            assert imported_python == PYTHON_FIXTURE["data"], "Python restored data must match the synthetic source exactly"

            # 8-10. Second import of both files: no duplicates, nothing lost, histories kept.
            act(b, "skill")
            b.set_input_files("#importFile", str(finance_path))
            wait_until(b, "document.getElementById('importPreview').textContent.includes('0 new records')")
            act(b, "import-confirm")
            wait_until(b, "document.getElementById('importPreview').textContent.includes('Imported 0')")
            reload(b)
            applied_finance = json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
            assert applied_finance == restored_finance

            open_python_home(b)
            before_second_py = saved(b)
            b.set_input_files("#pyImport", str(py_path))
            wait_until(b, "document.getElementById('pyImportResult').textContent.includes('Imported:')")
            assert "0 code versions, 0 test runs, 0 help records" in b.inner_text("#pyImportResult")
            assert saved(b) == before_second_py
            reload(b)
            assert saved(b) == PYTHON_FIXTURE["data"]

            # 11. Conflicts: same ids with different content keep the current record in both stores.
            conflict_state = json.loads(json.dumps(FINANCE_FIXTURE["state"]))
            conflict_state["notes"][0]["text"] = "CONFLICTING synthetic Finance note"
            conflict_path = tmp_path / "finance-conflict.json"
            conflict_path.write_text(json.dumps(conflict_state), encoding="utf-8")
            act(b, "skill")
            b.set_input_files("#importFile", str(conflict_path))
            wait_until(b, "document.getElementById('importPreview').textContent.includes('conflict')")
            act(b, "import-confirm")
            wait_until(b, "document.getElementById('importPreview').textContent.includes('conflict')")
            reload(b)
            after_conflict = json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
            assert after_conflict == applied_finance
            assert after_conflict["notes"][0]["text"] != "CONFLICTING synthetic Finance note"

            py_conflict = json.loads(py_path.read_text(encoding="utf-8"))
            py_conflict["data"]["exercises"]["py0.ctr"]["revisions"][0]["code"] = "# CONFLICTING synthetic Python revision\n"
            py_conflict_path = tmp_path / "python-conflict.json"
            py_conflict_path.write_text(json.dumps(py_conflict), encoding="utf-8")
            open_python_home(b)
            b.set_input_files("#pyImport", str(py_conflict_path))
            wait_until(b, "document.getElementById('pyImportResult').textContent.includes('Imported:')")
            assert "conflict" in b.inner_text("#pyImportResult")
            assert saved(b) == PYTHON_FIXTURE["data"]
            reload(b)
            assert saved(b) == PYTHON_FIXTURE["data"]
            assert not b.errors and not a.errors
        finally:
            ctx_b.close()
    finally:
        ctx_a.close()
