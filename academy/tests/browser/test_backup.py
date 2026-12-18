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


def seed_synthetic_profile(p):
    p.evaluate("s => localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify(s))", FINANCE_FIXTURE["state"])
    p.evaluate("v => localStorage.setItem('skilltrail.academy.prefs.theme', v)", FINANCE_FIXTURE["preferences"]["theme"])
    p.evaluate("v => localStorage.setItem('skilltrail.academy.prefs.pyeditor', v)", "codemirror")
    p.evaluate(IDB_WRITE, [json.dumps(PYTHON_FIXTURE["data"])])
    reload(p)
    reload(p)


def test_global_export_import_blank_profile_double_import_and_invalid_files(pybrowser, origins, tmp_path):
    ctx_a, a = new_page(pybrowser, origins)
    try:
        seed_synthetic_profile(a)
        act(a, "backup")
        a.wait_for_selector("#exportPanel")
        assert "Export all my Skilltrail data" in a.inner_text("#exportPanel")
        assert "Export Finance data only" in a.inner_text("#exportPanel")
        assert "Export Python work only" in a.inner_text("#exportPanel")
        assert "Restore or merge a backup" in a.inner_text("#importPanel")
        global_dl = download_click(a, '[data-action="global-export"]')
        global_path = tmp_path / "global-backup.json"
        global_dl.save_as(global_path)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        env = json.loads(global_path.read_text(encoding="utf-8"))
        assert env["format"] == "skilltrail.academy.global-backup" and env["version"] == 1
        assert env["product"]["name"] == "Skilltrail Academy"
        assert env["sections"]["finance"]["format"] == "skilltrail.academy.backup"
        assert env["sections"]["python"]["format"] == "skilltrail.python.backup"
        assert env["sections"]["preferences"]["data"] == {"theme": "dark", "pythonEditor": "codemirror"}
        assert business_finance(env["sections"]["finance"]["data"]["state"]) == business_finance(FINANCE_FIXTURE["state"])
        assert env["sections"]["python"]["data"] == PYTHON_FIXTURE["data"]
        inv = {x["section"]: x for x in env["inventory"]}
        assert inv["finance"]["counts"]["attempts"] == 2 and inv["finance"]["counts"]["games"] == 1
        assert inv["python"]["counts"]["projects"] == 1 and inv["python"]["counts"]["attempts"] == 4

        ctx_b, b = new_page(pybrowser, origins)
        try:
            act(b, "backup")
            b.set_input_files("#globalImportFile", str(global_path))
            wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
            preview = b.inner_text("#globalImportPreview")
            assert "Finance & Analytics:" in preview and "Python workspace:" in preview and "Preferences:" in preview
            assert "will add theme, pythonEditor" in preview or "will add theme" in preview
            # Preview never changes storage.
            assert b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None
            assert saved(b) in (None, {"schema": "skilltrail.python", "version": 1, "exercises": {}, "attempts": [], "help": []})
            act(b, "global-import-confirm")
            wait_until(b, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            reload(b)
            assert business_finance(json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
            assert saved(b) == PYTHON_FIXTURE["data"]
            assert b.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "dark"
            assert b.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") == "codemirror"
            assert b.evaluate("document.body.classList.contains('dark')") is True
            before_finance = b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')")
            before_python = saved(b)

            # Second import of the same global file: no duplicates, nothing lost.
            act(b, "backup")
            b.set_input_files("#globalImportFile", str(global_path))
            wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('0 new records')")
            preview2 = b.inner_text("#globalImportPreview")
            assert "0 code/file revisions, 0 attempts and 0 help records to add" in preview2
            assert "nothing to add" in preview2
            assert "Import 0 items" in preview2
            act(b, "global-import-confirm")
            wait_until(b, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            reload(b)
            assert b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") == before_finance
            assert saved(b) == before_python

            # Invalid or wrong-format files are refused without changing anything.
            wrong = tmp_path / "finance-only.json"
            wrong.write_text(json.dumps({"format": "skilltrail.academy.backup", "version": 1, "raw": {}, "state": None}), encoding="utf-8")
            act(b, "backup")
            b.set_input_files("#globalImportFile", str(wrong))
            wait_until(b, "document.getElementById('globalPreviewError') && document.getElementById('globalPreviewError').textContent.includes('Finance-only backup')")
            assert "Nothing imported" in b.inner_text("#globalPreviewError")
            bad = tmp_path / "corrupt.json"
            bad.write_text("{not json", encoding="utf-8")
            b.set_input_files("#globalImportFile", str(bad))
            wait_until(b, "document.getElementById('globalPreviewError') && document.getElementById('globalPreviewError').textContent.includes('not valid JSON')")
            assert b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") == before_finance
            assert saved(b) == before_python
            assert not b.errors and not a.errors
        finally:
            ctx_b.close()
    finally:
        ctx_a.close()


def test_global_import_partial_failure_keeps_journal_and_recovers(pybrowser, origins, tmp_path):
    ctx_a, a = new_page(pybrowser, origins)
    try:
        seed_synthetic_profile(a)
        act(a, "backup")
        global_dl = download_click(a, '[data-action="global-export"]')
        global_path = tmp_path / "global-for-partial.json"
        global_dl.save_as(global_path)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")

        ctx_c, c = new_page(pybrowser, origins)
        try:
            # Existing preference differs: it must be kept on conflict.
            c.evaluate("localStorage.setItem('skilltrail.academy.prefs.theme', 'light')")
            reload(c)
            c.evaluate("""() => {
              window.__origSetItem = Storage.prototype.setItem;
              Storage.prototype.setItem = function(k, v) {
                if (k === 'skilltrail.academy.finance.v3') throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
                return window.__origSetItem.call(this, k, v);
              };
            }""")
            act(c, "backup")
            c.set_input_files("#globalImportFile", str(global_path))
            wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
            act(c, "global-import-confirm")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
            outcome = c.inner_text("#globalOutcome")
            assert "Finance & Analytics: failed" in outcome and "Python workspace: imported" in outcome
            assert c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None
            assert saved(c) == PYTHON_FIXTURE["data"]
            assert c.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
            assert c.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") == "codemirror"
            journal = json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
            assert journal["state"] == "incomplete"
            assert journal["sections"] == {"finance": "failed", "python": "done", "preferences": "done"}
            assert c.locator("#globalJournalNotice").count() == 1

            # Reload restores the native localStorage API; the journal survives and offers controlled recovery.
            reload(c)
            act(c, "backup")
            assert c.locator("#globalJournalNotice").count() == 1
            assert "finance: failed" in c.inner_text("#globalJournalNotice")
            c.set_input_files("#globalImportFile", str(global_path))
            wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
            preview = c.inner_text("#globalImportPreview")
            assert "Finance & Analytics:" in preview and "Python workspace: 0 code/file revisions, 0 attempts and 0 help records to add" in preview
            act(c, "global-import-confirm")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            assert c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
            assert business_finance(json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
            assert saved(c) == PYTHON_FIXTURE["data"]
            assert c.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
            assert c.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") == "codemirror"
            reload(c)
            act(c, "backup")
            assert c.locator("#globalJournalNotice").count() == 0
            assert business_finance(json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
            assert saved(c) == PYTHON_FIXTURE["data"]
            assert not c.errors and not a.errors
        finally:
            ctx_c.close()
    finally:
        ctx_a.close()


def test_global_export_waits_for_pending_python_save(pybrowser, origins, tmp_path):
    ctx, p = new_page(pybrowser, origins)
    try:
        open_python_home(p)
        act(p, "py-open-py0.ctr")
        p.wait_for_selector("#pyCode")
        p.fill("#pyCode", "# pending typed code before export\n")
        # Navigate immediately, before the 500 ms autosave timer fires.
        act(p, "backup")
        p.wait_for_selector("#exportPanel")
        dl = download_click(p, '[data-action="global-export"]')
        path = tmp_path / "pending-global.json"
        dl.save_as(path)
        wait_until(p, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        env = json.loads(path.read_text(encoding="utf-8"))
        ex = env["sections"]["python"]["data"]["exercises"]["py0.ctr"]
        head = next(r for r in ex["revisions"] if r["id"] == ex["head"])
        assert head["code"] == "# pending typed code before export\n"
        assert saved(p)["exercises"]["py0.ctr"]["revisions"][-1]["code"] == "# pending typed code before export\n"
        assert not p.errors
    finally:
        ctx.close()


def test_cp007_python_save_failure_is_reported_not_confirmed(pybrowser, origins):
    """CP-007: when IndexedDB refuses a write, the editor never says Saved and the typed code is not persisted."""
    ctx, p = new_page(pybrowser, origins)
    try:
        open_python_home(p)
        p.wait_for_selector('[data-action="py-open-py0.ctr"]')
        act(p, "py-open-py0.ctr")
        p.wait_for_selector("#pyCode")
        wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
        p.evaluate("""() => {
          const orig = IDBObjectStore.prototype.put;
          window.__origPut = orig;
          IDBObjectStore.prototype.put = function(value, key) {
            if (key === 'state') throw new DOMException('Synthetic IndexedDB quota failure', 'QuotaExceededError');
            return orig.call(this, value, key);
          };
        }""")
        p.fill("#pyCode", "# cp007 unsaved code must not be confirmed\n")
        wait_until(p, "document.getElementById('pySaved').textContent.includes('Not saved')", 10000)
        text = p.inner_text("#pySaved")
        assert "Saved on this device" not in text, text
        assert "no room" in text or "Not saved" in text, text
        doc = saved(p)
        revisions = [] if not doc else [r.get("code", "") for e in doc.get("exercises", {}).values() for r in e.get("revisions", [])]
        assert all("cp007 unsaved" not in code for code in revisions), revisions
        assert not p.errors
    finally:
        ctx.close()


def test_global_import_python_indexeddb_failure_keeps_existing_data_and_recovers(pybrowser, origins, tmp_path):
    ctx_a, a = new_page(pybrowser, origins)
    try:
        seed_synthetic_profile(a)
        act(a, "backup")
        dl = download_click(a, '[data-action="global-export"]')
        global_path = tmp_path / "global-python-failure.json"
        dl.save_as(global_path)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")

        ctx_c, c = new_page(pybrowser, origins)
        try:
            existing = {
                "schema": "skilltrail.python", "version": 2,
                "exercises": {"py0.ctr": {"head": "r-existing", "revisions": [{"id": "r-existing", "at": "2026-12-01T10:00:00.000Z", "kind": "start", "code": "# existing local code\n"}]}},
                "attempts": [], "help": [], "projects": {},
            }
            c.evaluate(IDB_WRITE, [json.dumps(existing)])
            reload(c)
            assert saved(c) == existing
            c.evaluate("""() => {
              const orig = IDBObjectStore.prototype.put;
              window.__origPut = orig;
              IDBObjectStore.prototype.put = function(value, key) {
                if (key === 'state' && value && Number(value.rev) > 1) throw new DOMException('Synthetic IndexedDB quota failure', 'QuotaExceededError');
                return orig.call(this, value, key);
              };
            }""")
            act(c, "backup")
            c.set_input_files("#globalImportFile", str(global_path))
            wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
            act(c, "global-import-confirm")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
            outcome = c.inner_text("#globalOutcome")
            assert "Finance & Analytics: imported" in outcome
            assert "Python workspace: failed" in outcome and "Existing saved Python work is unchanged" in outcome
            assert business_finance(json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
            assert saved(c) == existing, "failed IndexedDB write must leave the persisted Python document untouched"
            journal = json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
            assert journal["sections"] == {"finance": "done", "python": "failed", "preferences": "done"}

            reload(c)
            act(c, "backup")
            assert c.locator("#globalJournalNotice").count() == 1
            c.set_input_files("#globalImportFile", str(global_path))
            wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
            act(c, "global-import-confirm")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            assert c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
            merged = saved(c)
            assert merged["exercises"]["py0.ctr"]["head"] == "r-existing", "existing head is kept on conflict"
            assert any(r["id"] == "r-existing" and r["code"] == "# existing local code\n" for r in merged["exercises"]["py0.ctr"]["revisions"])
            assert len(merged["attempts"]) == len(PYTHON_FIXTURE["data"]["attempts"])
            assert "recovery-project" in merged["projects"]
            assert not c.errors and not a.errors
        finally:
            ctx_c.close()
    finally:
        ctx_a.close()


def test_dr003_journal_rejects_different_file_until_explicit_abandon(pybrowser, origins, tmp_path):
    ctx_a, a = new_page(pybrowser, origins)
    try:
        seed_synthetic_profile(a)
        act(a, "backup")
        dl = download_click(a, '[data-action="global-export"]')
        path_a = tmp_path / "dr003-a.json"
        dl.save_as(path_a)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        env_b = json.loads(path_a.read_text(encoding="utf-8"))
        env_b["exportedAt"] = "2026-12-18T10:00:00.000Z"
        env_b["product"]["name"] = "Skilltrail Academy (second test file)"
        path_b = tmp_path / "dr003-b.json"
        path_b.write_text(json.dumps(env_b), encoding="utf-8")

        ctx_c, c = new_page(pybrowser, origins)
        try:
            c.evaluate("localStorage.setItem('skilltrail.academy.prefs.theme', 'light')")
            reload(c)
            c.evaluate("""() => {
              const orig = Storage.prototype.setItem;
              window.__origSetItem = orig;
              Storage.prototype.setItem = function(k, v) {
                if (k === 'skilltrail.academy.finance.v3') throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
                return orig.call(this, k, v);
              };
            }""")
            act(c, "backup")
            c.set_input_files("#globalImportFile", str(path_a))
            wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
            act(c, "global-import-confirm")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
            journal_a = json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
            assert len(journal_a["backupSha256"]) == 64
            assert saved(c) == PYTHON_FIXTURE["data"]

            # Reload restores localStorage; selecting another backup must not replace the journal.
            reload(c)
            act(c, "backup")
            assert c.locator("#globalJournalNotice").count() == 1
            c.set_input_files("#globalImportFile", str(path_b))
            wait_until(c, "document.getElementById('globalJournalConflict') && document.getElementById('globalJournalConflict').textContent.includes('different backup')")
            conflict = c.inner_text("#globalJournalConflict")
            assert "Nothing was imported" in conflict and "not replaced" in conflict and "do not prove authenticity" in conflict
            assert "Abandon recovery notice" in conflict
            assert c.locator('[data-action="global-import-confirm"]').count() == 0
            assert json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')")) == journal_a
            assert c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None
            assert saved(c) == PYTHON_FIXTURE["data"]

            # Explicit abandon clears only the notice: already imported Python data remain.
            act(c, "global-journal-abandon")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Recovery notice abandoned.')")
            assert c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
            assert "nothing was deleted" in c.inner_text("#globalOutcome").lower()
            assert saved(c) == PYTHON_FIXTURE["data"]
            assert c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None

            # The new file can then be imported normally.
            c.set_input_files("#globalImportFile", str(path_b))
            wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
            assert "Resuming the interrupted import" not in c.inner_text("#globalImportPreview")
            act(c, "global-import-confirm")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            assert c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
            assert business_finance(json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
            assert saved(c) == PYTHON_FIXTURE["data"]

            # Legacy journals without fingerprint remain readable, are shown, and require explicit abandon.
            legacy = {"format": "skilltrail.academy.global-import-journal", "version": 1, "startedAt": "2026-12-16T10:00:00.000Z", "sections": {"finance": "failed", "python": "done", "preferences": "done"}}
            c.evaluate("j => localStorage.setItem('skilltrail.academy.global-import.journal', JSON.stringify(j))", legacy)
            reload(c)
            act(c, "backup")
            assert "older recovery notice has no backup fingerprint" in c.inner_text("#globalJournalNotice")
            c.set_input_files("#globalImportFile", str(path_a))
            wait_until(c, "document.getElementById('globalJournalConflict') && document.getElementById('globalJournalConflict').textContent.includes('no fingerprint')")
            assert json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')")) == legacy
            act(c, "global-journal-abandon")
            wait_until(c, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Recovery notice abandoned.')")
            assert c.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
            assert business_finance(json.loads(c.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
            assert saved(c) == PYTHON_FIXTURE["data"]
            assert not c.errors and not a.errors
        finally:
            ctx_c.close()
    finally:
        ctx_a.close()


def test_real_page_close_during_import_leaves_journal_and_resumes_same_file(pybrowser, origins, tmp_path):
    if pybrowser.kind != "chromium":
        pytest.skip("Deterministic pause for real page close uses Chromium CDP")
    ctx_a, a = new_page(pybrowser, origins)
    seed_synthetic_profile(a)
    act(a, "backup")
    dl = download_click(a, '[data-action="global-export"]')
    global_path = tmp_path / "global-real-close.json"
    dl.save_as(global_path)
    wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
    ctx_a.close()

    ctx_c, c = new_page(pybrowser, origins)
    try:
        act(c, "backup")
        c.set_input_files("#globalImportFile", str(global_path))
        wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        # Pause at the first line of the Python section, after Finance was saved
        # and the journal recorded finance=done/python=running. Then close the real page.
        source = (ACADEMY / "academy.mjs").read_text(encoding="utf-8").splitlines()
        bp_line = next(i for i, line in enumerate(source) if "const report = await pythonUI.applyBackupText(p.python.text);" in line)
        client = ctx_c.new_cdp_session(c)
        client.send("Debugger.enable")
        paused = []
        client.on("Debugger.paused", lambda ev: paused.append(ev))
        client.send("Debugger.setBreakpointByUrl", {"url": origins[0] + "/academy.mjs", "lineNumber": bp_line, "columnNumber": 0})
        c.evaluate("setTimeout(() => document.querySelector('[data-action=\"global-import-confirm\"]')?.click(), 100)")
        for _ in range(60):
            c.wait_for_timeout(100)
            if paused:
                break
        assert paused, "breakpoint in applyPythonSection was not reached"
        c.close()  # real page close, not an injected write error

        # New page in the same browser profile: the journal survived with Finance done, Python running.
        c2 = ctx_c.new_page()
        c2.set_default_timeout(20000)
        c2.errors = []
        c2.on("pageerror", lambda e: c2.errors.append(str(e)))
        c2.goto(origins[0] + "/")
        c2.wait_for_selector("#nav button")
        journal = json.loads(c2.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
        assert journal["sections"] == {"finance": "done", "python": "running", "preferences": "pending"}
        assert len(journal["backupSha256"]) == 64
        assert business_finance(json.loads(c2.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
        assert saved(c2) in (None, {"schema": "skilltrail.python", "version": 1, "exercises": {}, "attempts": [], "help": []})
        assert c2.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") is None

        act(c2, "backup")
        assert "finance: done, python: running, preferences: pending" in c2.inner_text("#globalJournalNotice")
        c2.set_input_files("#globalImportFile", str(global_path))
        wait_until(c2, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        preview = c2.inner_text("#globalImportPreview")
        assert "Resuming the interrupted import" in preview and "fingerprint matches" in preview
        act(c2, "global-import-confirm")
        wait_until(c2, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        assert c2.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
        assert business_finance(json.loads(c2.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
        assert saved(c2) == PYTHON_FIXTURE["data"]
        assert c2.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "dark"
        assert c2.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") == "codemirror"
        reload(c2)
        assert business_finance(json.loads(c2.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
        assert saved(c2) == PYTHON_FIXTURE["data"]
        assert not c2.errors
    finally:
        ctx_c.close()


def test_read_only_tab_cannot_abandon_active_import_journal(pybrowser, origins, tmp_path):
    if pybrowser.kind != "chromium":
        pytest.skip("Deterministic pause for the active tab uses Chromium CDP")
    ctx_a, a = new_page(pybrowser, origins)
    seed_synthetic_profile(a)
    act(a, "backup")
    dl = download_click(a, '[data-action="global-export"]')
    global_path = tmp_path / "global-tab-race.json"
    dl.save_as(global_path)
    wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
    ctx_a.close()

    ctx_c, c = new_page(pybrowser, origins)
    try:
        act(c, "backup")
        c.set_input_files("#globalImportFile", str(global_path))
        wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        source = (ACADEMY / "academy.mjs").read_text(encoding="utf-8").splitlines()
        bp_line = next(i for i, line in enumerate(source) if "const report = await pythonUI.applyBackupText(p.python.text);" in line)
        client = ctx_c.new_cdp_session(c)
        client.send("Debugger.enable")
        paused = []
        client.on("Debugger.paused", lambda ev: paused.append(ev))
        client.send("Debugger.setBreakpointByUrl", {"url": origins[0] + "/academy.mjs", "lineNumber": bp_line, "columnNumber": 0})
        c.evaluate("setTimeout(() => document.querySelector('[data-action=\"global-import-confirm\"]')?.click(), 100)")
        for _ in range(60):
            c.wait_for_timeout(100)
            if paused:
                break
        assert paused, "breakpoint in applyPythonSection was not reached"

        # A second tab in the same profile is read-only while tab A holds the lock.
        b = ctx_c.new_page()
        b.set_default_timeout(10000)
        b.errors = []
        b.on("pageerror", lambda e: b.errors.append(str(e)))
        b.goto(origins[0] + "/")
        b.wait_for_selector("#nav button")
        assert "Another tab is active" in b.inner_text("#warning")
        journal = json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
        assert journal["sections"] == {"finance": "done", "python": "running", "preferences": "pending"}
        assert len(journal["backupSha256"]) == 64
        act(b, "backup")
        assert b.locator("#globalJournalNotice").count() == 1
        assert "cannot be abandoned here" in b.inner_text("#globalJournalNotice")
        assert b.locator('[data-action="global-journal-abandon"]').count() == 0
        # Defense in depth: even a synthetic click on the action is refused in a read-only tab.
        b.evaluate("""() => {
          const x = document.createElement('button');
          x.dataset.action = 'global-journal-abandon';
          document.body.append(x);
          x.click();
          x.remove();
        }""")
        assert "read-only" in b.inner_text("#backupStatus").lower()
        assert json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')")) == journal

        # Closing the active tab mid-import leaves the journal intact: partial Finance stays recoverable.
        c.close()
        b.wait_for_timeout(300)
        assert json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')")) == journal
        assert business_finance(json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(FINANCE_FIXTURE["state"])
        assert saved(b) in (None, {"schema": "skilltrail.python", "version": 1, "exercises": {}, "attempts": [], "help": []})
        b.close()
        assert not b.errors
    finally:
        ctx_c.close()


def test_global_import_read_only_tab_does_not_offer_or_run_confirm(pybrowser, origins, tmp_path):
    ctx_b, b = new_page(pybrowser, origins)
    try:
        seed_synthetic_profile(b)
        act(b, "backup")
        dl = download_click(b, '[data-action="global-export"]')
        global_path = tmp_path / "global-readonly.json"
        dl.save_as(global_path)
        wait_until(b, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        # A second tab in the same context cannot take the write lock (read-only).
        second = ctx_b.new_page()
        second.goto(origins[0] + "/")
        second.wait_for_selector("#nav button")
        act(second, "backup")
        second.set_input_files("#globalImportFile", str(global_path))
        wait_until(second, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        preview = second.inner_text("#globalImportPreview")
        assert "This tab is read-only" in preview
        assert second.locator('[data-action="global-import-confirm"]').count() == 0
        assert json.loads(second.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))["attempts"] == FINANCE_FIXTURE["state"]["attempts"]
        assert saved(second) == PYTHON_FIXTURE["data"]
        second.close()
        assert not b.errors
    finally:
        ctx_b.close()


def test_restored_session_labels_distinguish_learning_activities(pybrowser, origins, tmp_path):
    """UX-001: distinct pending activities must not all be labelled Deep work."""
    ctx_a, a = new_page(pybrowser, origins)
    try:
        seed_synthetic_profile(a)
        # The fixture already has the CAC Deep work pending slot; opening these
        # two lessons adds their Quick check pending slots.
        act(a, "lab")
        act(a, "lab-0")
        act(a, "l-chapter-statistics")
        act(a, "l-lesson-stat.centre")
        a.wait_for_selector('#demo input[name="big"]')
        act(a, "l-chapter-statistics")
        act(a, "l-lesson-stat.confidence")
        a.wait_for_selector("#demoOut .chart.intervals svg")
        expected_finance = json.loads(a.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
        pending = expected_finance["pending"]
        assert {"pro", "ex:stat.centre/check", "ex:stat.confidence/check"} <= set(pending)
        act(a, "backup")
        dl = download_click(a, '[data-action="global-export"]')
        global_path = tmp_path / "global-ux001.json"
        dl.save_as(global_path)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
    finally:
        ctx_a.close()

    ctx_b, b = new_page(pybrowser, origins)
    try:
        act(b, "backup")
        b.set_input_files("#globalImportFile", str(global_path))
        wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        act(b, "global-import-confirm")
        wait_until(b, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        outcome = b.inner_text("#globalOutcome")
        assert "Open exercise restored:" in outcome
        restored = outcome.split("Open exercise restored:", 1)[1].split(".", 1)[0]
        expected_labels = "Deep work, Mean, median and mode \u00b7 Quick check, Confidence intervals \u00b7 Quick check"
        assert restored.strip() == expected_labels, restored
        assert restored.count("Deep work") == 1
        assert "Deep work, Deep work" not in outcome
        assert business_finance(json.loads(b.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))) == business_finance(expected_finance)
        assert saved(b) == PYTHON_FIXTURE["data"]
        assert not b.errors
    finally:
        ctx_b.close()
