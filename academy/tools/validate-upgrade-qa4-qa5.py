"""QA5 LOT C: QA4 -> QA5 upgrade, backup and rollback check in isolated profiles.

Runs the real QA4 source (default: a worktree of 8c3be697dfac7302d194e922322eafa7b5129949
passed with --qa4-root) and the current QA5 checkout on the same local
origins, with fresh persistent Chromium profiles under the system temp folder.
Only synthetic progress is created through the UI. It never opens or touches a
real browser profile and never touches founder data.

Checks:
- create Finance progress (hint + solved attempt) and Python progress
  (project revisions, template project, exercise run/tests) on QA4;
- export QA4 global, native Finance and native Python backups;
- switch to QA5 on the same origins/profile and prove the exact stored
  business data (localStorage and IndexedDB) is preserved;
- export QA5 backups and compare sections to the QA4 baseline;
- import QA4 backups into blank QA5 profiles: native, global, double import,
  conflicts, injected Finance localStorage and Python IndexedDB failures with
  journal recovery;
- roll back the served code to QA4 in the upgraded profile: QA4 loads the
  current data as-is, no automatic data restore is claimed or observed.

Usage:
    python academy/tools/validate-upgrade-qa4-qa5.py --qa4-root <worktree>
"""
import argparse
import functools
import importlib.util
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import time

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
QA4_SOURCE = "8c3be697dfac7302d194e922322eafa7b5129949"
QA4_PRODUCT = "011d770ee7ea62d0e789ff08e8c7466b6960a7c4"
sys.path.insert(0, str(ROOT / "academy" / "tests" / "browser"))


def load_serve_python():
    spec = importlib.util.spec_from_file_location("serve_python", ROOT / "academy" / "tools" / "serve-python.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


serve_python = load_serve_python()


def wait_until(p, expr, timeout=20000):
    end = time.time() + timeout / 1000
    while time.time() < end:
        if p.evaluate(expr):
            return
        time.sleep(0.1)
    raise AssertionError("timed out waiting for: " + expr)


def act(p, action):
    p.locator(f'[data-action="{action}"]:visible').first.click()


def reload(p):
    p.reload()
    p.wait_for_selector("#nav button")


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


def saved_py(p, check=lambda s: True, timeout=8):
    end = time.time() + timeout
    while True:
        v = p.evaluate(IDB_READ, "state")
        s = json.loads(v["text"]) if v else None
        if (s is not None and check(s)) or time.time() > end:
            return s
        time.sleep(0.1)


def local_storage(p):
    return p.evaluate("() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))")


def finance_state(p):
    raw = p.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')")
    return json.loads(raw) if raw else None


def idb_pair(p):
    return {"state": p.evaluate(IDB_READ, "state"), "meta": p.evaluate(IDB_READ, "meta")}


def read_download(p, selector, path, wait_status=None):
    with p.expect_download() as dl:
        p.locator(selector).first.click()
    dl.value.save_as(path)
    if wait_status:
        wait_until(p, wait_status, 10000)
    return json.loads(path.read_text(encoding="utf-8"))


def r2(x):
    from decimal import Decimal, ROUND_HALF_UP
    return float(Decimal(repr(x)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def open_finance_training(p):
    act(p, "lab")
    act(p, "lab-0")
    act(p, "l-chapter-acquisition")
    act(p, "l-lesson-acq.cac")
    act(p, "mode-train")
    wait_until(p, "!!(JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3') || '{}').pending || {}).train")
    d = finance_state(p)["pending"]["train"]["snapshot"]
    act(p, "hint")
    wait_until(p, "JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3')).helpEvents.length > 0")
    p.fill('input[name="paidMediaCAC"]', f'{r2(d["adSpend"] / d["newCustomers"]):.2f}')
    p.click("#answers button.primary")
    wait_until(p, "document.getElementById('review').textContent.includes('Solved with guidance')")
    assert "Solved with guidance" in p.inner_text("#review")


def open_python_home(p):
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    p.wait_for_selector('[data-action="py-projects"]')


def create_qa4_progress(p):
    # Finance: hint + solved assisted attempt (attempt, help, pending, evidence).
    open_finance_training(p)
    # Python: project with revisions and own tests.
    open_python_home(p)
    act(p, "py-projects")
    p.fill("#pyNewName", "qa4-demo")
    p.select_option("#pyNewTemplate", "empty")
    act(p, "py-pjnew")
    wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    assert p.locator(".pyfile").inner_text() == "main.py"
    original = p.input_value("#pyCode")
    p.fill("#pyCode", original + "\n# QA4 revision before upgrade\n")
    doc = saved_py(p, lambda s: "qa4-demo" in s.get("projects", {}) and "# QA4 revision before upgrade" in s["projects"]["qa4-demo"]["files"]["main.py"]["revisions"][-1]["content"])
    assert doc and any("# QA4 revision before upgrade" in r["content"] for r in doc["projects"]["qa4-demo"]["files"]["main.py"]["revisions"])
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(p, "py-pjtest")
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "1 / 1 passed" in p.inner_text("#pyTests"), p.inner_text("#pyTests")
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(p, "py-pjrun")
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "Hello, Skilltrail!" in p.inner_text("#pyConsole")
    # A template project with data files and its own history.
    act(p, "py-projects")
    p.fill("#pyNewName", "qa4-report")
    p.select_option("#pyNewTemplate", "campaign-report")
    act(p, "py-pjnew")
    doc = saved_py(p, lambda s: "qa4-report" in s.get("projects", {}) and "data/campaigns.csv" in s["projects"]["qa4-report"]["files"])
    assert doc and doc["projects"]["qa4-report"]["template"] == "campaign-report"
    # Exercise: run + own tests (attempt with evaluationRef, revisions).
    act(p, "py-projects")
    act(p, "py-home")
    act(p, "py-open-py0.ctr")
    wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    solution = p.evaluate("import('/python/content/module0.mjs').then(m => m.MODULE0.exercises[0].solution)")
    p.fill("#pyCode", solution)
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(p, "py-run-py0.ctr")
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(p, "py-test-py0.ctr")
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "2 / 2 passed" in p.inner_text("#pyTests"), p.inner_text("#pyTests")
    assert p.errors == [], p.errors
    assert p.csp == [] if hasattr(p, "csp") else True


def export_backups(p, out_dir, tag):
    act(p, "backup")
    p.wait_for_selector("#exportPanel")
    global_path = out_dir / f"{tag}-global.json"
    global_dl = read_download(p, '[data-action="global-export"]', global_path,
                              "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
    act(p, "skill")
    finance_path = out_dir / f"{tag}-finance-native.json"
    finance_dl = None
    with p.expect_download() as dl:
        p.locator('[data-action="export"]:visible').first.click()
    dl.value.save_as(finance_path)
    finance_dl = json.loads(finance_path.read_text(encoding="utf-8"))
    open_python_home(p)
    p.wait_for_selector('[data-action="py-backup"]')
    python_path = out_dir / f"{tag}-python-native.json"
    with p.expect_download() as dl:
        p.locator('[data-action="py-backup"]').first.click()
    dl.value.save_as(python_path)
    python_dl = json.loads(python_path.read_text(encoding="utf-8"))
    return {"global": global_dl, "finance": finance_dl, "python": python_dl,
            "paths": {"global": str(global_path), "finance": str(finance_path), "python": str(python_path)}}


def launch_profile(pw, profile_dir):
    ctx = pw.chromium.launch_persistent_context(str(profile_dir), headless=True, accept_downloads=True, args=["--no-sandbox"])
    ctx.set_default_timeout(20000)
    return ctx


def new_page(ctx, origin):
    p = ctx.new_page()
    p.set_default_timeout(20000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.goto(origin + "/")
    p.wait_for_selector("#nav button")
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--qa4-root", required=True, help="Worktree of QA4 source " + QA4_SOURCE)
    ap.add_argument("--out", default=os.environ.get("LOCALAPPDATA", tempfile.gettempdir()) + "/Temp/opencode/qa5-upgrade-evidence")
    args = ap.parse_args()
    qa4_root = pathlib.Path(args.qa4_root).resolve()
    out = pathlib.Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=qa4_root).decode().strip()
    if head != QA4_SOURCE:
        raise SystemExit(f"QA4 root HEAD is {head}, expected {QA4_SOURCE}")
    for rel in ("academy/index.html", "academy/python-runner/runner.mjs", "academy/python-runner/pyodide/pyodide.asm.wasm"):
        if not (qa4_root / rel).exists():
            raise SystemExit(f"QA4 root is missing {rel} (copy the ignored Pyodide runtime there first)")
    if not (ROOT / "academy" / "python-runner" / "pyodide" / "pyodide.asm.wasm").exists():
        raise SystemExit("Local QA5 Pyodide runtime is missing")

    tmp = pathlib.Path(tempfile.mkdtemp(prefix="qa5-upgrade-profiles-"))
    servers = []
    results = {}
    try:
        academy_origin, runner_origin, servers = serve_python.start(0, 0)

        def set_phase(root):
            servers[0].RequestHandlerClass.keywords["directory"] = str(pathlib.Path(root) / "academy")
            servers[1].RequestHandlerClass.keywords["directory"] = str(pathlib.Path(root) / "academy" / "python-runner")

        assert academy_origin != runner_origin
        # Local source trees have unrelated mtimes (QA4 worktree newer than the
        # QA5 checkout): no-store makes phase switching deterministic without
        # changing product headers. The runner service worker cache is not
        # bypassed by this: its own update behaviour is checked below.
        for srv in servers:
            base = srv.RequestHandlerClass.func
            keywords = dict(srv.RequestHandlerClass.keywords)

            class NoStore(base):
                def end_headers(self):
                    self.send_header("Cache-Control", "no-store")
                    super().end_headers()

            srv.RequestHandlerClass = functools.partial(NoStore, **keywords)

        with sync_playwright() as pw:
            # ---------- Phase 1: QA4 source, persistent synthetic profile ----------
            profile_a = tmp / "profile-a"
            set_phase(qa4_root)
            ctx = launch_profile(pw, profile_a)
            try:
                p = new_page(ctx, academy_origin)
                p.csp = []
                # Spy on CSP messages too.
                p.on("console", lambda m: p.csp.append(m.text) if "Content Security Policy" in m.text else None)
                create_qa4_progress(p)
                assert not p.errors, p.errors
                assert not p.csp, p.csp
                # Capture exact QA4 storage before export.
                qa4_ls = local_storage(p)
                qa4_finance = json.loads(qa4_ls["skilltrail.academy.finance.v3"])
                qa4_idb = idb_pair(p)
                qa4_python = json.loads(qa4_idb["state"]["text"])
                assert len(qa4_finance.get("attempts", [])) >= 1 and len(qa4_finance.get("helpEvents", [])) >= 1
                assert any(a.get("evaluationRef") for a in qa4_python.get("attempts", [])), "QA4 attempt must keep its frozen evaluation reference"
                assert len(qa4_python["exercises"]["py0.ctr"]["revisions"]) >= 1
                assert len(qa4_python["projects"]["qa4-demo"]["files"]["main.py"]["revisions"]) >= 2
                assert len(qa4_python["projects"]["qa4-report"]["files"]) >= 1
                backups = export_backups(p, out, "qa4")
                assert backups["global"]["format"] == "skilltrail.academy.global-backup" and backups["global"]["version"] == 1
                assert backups["finance"]["format"] == "skilltrail.academy.backup" and backups["finance"]["version"] == 1
                assert backups["python"]["format"] == "skilltrail.python.backup" and backups["python"]["version"] == 2
                assert backups["global"]["sections"]["finance"]["data"]["state"] == qa4_finance
                assert backups["global"]["sections"]["python"]["data"] == qa4_python
                assert backups["finance"]["state"] == qa4_finance
                assert backups["python"]["data"] == qa4_python
                assert not p.errors, p.errors
                results["qa4"] = {"academy": academy_origin, "runner": runner_origin, "localStorage": qa4_ls,
                                  "finance": qa4_finance, "idb": qa4_idb, "python": qa4_python,
                                  "exportPaths": backups["paths"], "errors": p.errors}
            finally:
                ctx.close()

            # ---------- Phase 2: QA5 source, same origins and same profile ----------
            set_phase(ROOT)
            ctx = launch_profile(pw, profile_a)
            try:
                p = new_page(ctx, academy_origin)
                qa5_ls = local_storage(p)
                assert qa5_ls == qa4_ls, "QA5 changed localStorage when loading QA4 data"
                qa5_idb = idb_pair(p)
                assert qa5_idb["state"] == qa4_idb["state"], "QA5 changed the persisted Python document on load"
                assert qa5_idb["meta"] == qa4_idb["meta"], "QA5 changed Python IndexedDB metadata on load"
                badge = p.inner_text("#versionBadge")
                assert "Version locale non packagée" in badge, badge
                assert p.evaluate("document.querySelector('#versionBadge').dataset.versionState") == "local"
                # Saved UI and Runner still work on the upgraded data without mutating storage first.
                open_python_home(p)
                act(p, "py-projects")
                assert "qa4-demo" in p.inner_text("main") and "qa4-report" in p.inner_text("main")
                act(p, "py-pjopen-qa4-demo")
                assert "# QA4 revision before upgrade" in p.input_value("#pyCode")
                act(p, "skill")
                assert "Skill passport" in p.inner_text("main") or "Training" in p.inner_text("main"), p.inner_text("main")[:200]
                assert local_storage(p) == qa4_ls and idb_pair(p)["state"] == qa4_idb["state"]
                # QA5 exports preserve exactly the QA4 business data and proofs.
                qa5_backups = export_backups(p, out, "qa5-after-upgrade")
                assert qa5_backups["global"]["sections"]["finance"]["data"]["state"] == qa4_finance
                assert qa5_backups["global"]["sections"]["python"]["data"] == qa4_python
                assert qa5_backups["finance"]["state"] == qa4_finance
                assert qa5_backups["python"]["data"] == qa4_python
                # QA5 Runner feature delivered after QA4: an inert .html project
                # file must work in the upgraded profile too (service worker
                # cache update check). Direct client run does not alter storage.
                project_run = """async () => {
                  const m = await import('/python/client.mjs');
                  const pc = m.createClient();
                  await pc.start();
                  const project = { entry: 'main.py', files: [
                    { path: 'main.py', text: "print(open('data/page.html', encoding='utf-8').read())\\n" },
                    { path: 'data/page.html', text: '<script>window.__htmlExecuted=1</script>inert-ok' },
                  ] };
                  return await pc.run(project.files[0].text, { timeoutMs: 20000, project });
                }"""
                attempts = []
                for attempt in range(2):
                    pr = p.evaluate(project_run)
                    attempts.append(pr["type"])
                    if pr["type"] == "done" and "inert-ok" in "".join(x[1] for x in pr["out"]):
                        break
                    p.reload()
                    p.wait_for_selector("#nav button")
                    time.sleep(2)
                assert attempts[-1] == "done", ("QA5 runner feature failed after QA4 profile upgrade", pr, attempts)
                results["runnerServiceWorker"] = {"htmlProjectAttempts": attempts}
                assert p.evaluate("window.__htmlExecuted") is None
                # A QA5 UI mutation, then rollback to QA4 code in the same profile.
                open_python_home(p)
                act(p, "py-projects")
                act(p, "py-pjopen-qa4-demo")
                p.fill("#pyCode", p.input_value("#pyCode") + "\n# QA5 revision after upgrade\n")
                doc = saved_py(p, lambda s: "qa5-demo" not in s and "# QA5 revision after upgrade" in s["projects"]["qa4-demo"]["files"]["main.py"]["revisions"][-1]["content"])
                assert doc
                after_qa5_ls = local_storage(p)
                after_qa5_idb = idb_pair(p)
                assert after_qa5_ls == qa4_ls, "Python-only QA5 edit must not change Finance localStorage"
                assert not p.errors, p.errors
                results["qa5"] = {"versionBadge": badge, "localStorageEqual": qa5_ls == qa4_ls,
                                  "idbEqual": qa5_idb == qa4_idb,
                                  "exportEqualsQa4": True, "errors": p.errors,
                                  "afterMutationPythonRevision": doc["projects"]["qa4-demo"]["files"]["main.py"]["revisions"][-1]["content"]}
            finally:
                ctx.close()

            # ---------- Phase 3: QA4 code rollback in the upgraded profile ----------
            set_phase(qa4_root)
            ctx = launch_profile(pw, profile_a)
            try:
                p = new_page(ctx, academy_origin)
                p.csp = []
                p.on("console", lambda m: p.csp.append(m.text) if "Content Security Policy" in m.text else None)
                assert p.locator("#versionBadge").count() == 0, "QA4 code must be served after code rollback"
                assert local_storage(p) == after_qa5_ls, "QA4 rollback must not rewrite or restore Finance data automatically"
                rollback_idb = idb_pair(p)
                assert rollback_idb == after_qa5_idb, "QA4 rollback must not rewrite or restore Python data automatically"
                # The QA5 revision is still the current data: rollback is code-only, not a backup restore.
                open_python_home(p)
                act(p, "py-projects")
                act(p, "py-pjopen-qa4-demo")
                assert "# QA5 revision after upgrade" in p.input_value("#pyCode")
                assert not p.errors, p.errors
                assert not p.csp, p.csp
                results["rollback"] = {"qa4Loaded": True, "dataKeptAsIs": True, "automaticRestore": False,
                                       "revisionStillPresent": True, "errors": p.errors}
            finally:
                ctx.close()
            set_phase(ROOT)

            # ---------- Phase 4: QA4 native exports -> blank QA5 profile ----------
            profile_b = tmp / "profile-b"
            ctx = launch_profile(pw, profile_b)
            try:
                p = new_page(ctx, academy_origin)
                act(p, "skill")
                p.set_input_files("#importFile", out / "qa4-finance-native.json")
                wait_until(p, "document.getElementById('importPreview').textContent.includes('new record')")
                if p.locator("#restoreSession").count():
                    p.locator("#restoreSession").check()
                act(p, "import-confirm")
                wait_until(p, "document.getElementById('importPreview').textContent.includes('Imported')")
                reload(p)
                assert finance_state(p) == qa4_finance
                open_python_home(p)
                p.wait_for_selector("#pyImport", state="attached")
                p.set_input_files("#pyImport", str(out / "qa4-python-native.json"))
                wait_until(p, "document.getElementById('pyImportResult').textContent.startsWith('Imported:')")
                reload(p)
                assert saved_py(p) == qa4_python
                # Double import: no duplicates, no loss.
                act(p, "skill")
                p.set_input_files("#importFile", str(out / "qa4-finance-native.json"))
                wait_until(p, "document.getElementById('importPreview').textContent.includes('0 new records')")
                act(p, "import-confirm")
                wait_until(p, "document.getElementById('importPreview').textContent.includes('Imported 0')")
                reload(p)
                assert finance_state(p) == qa4_finance
                open_python_home(p)
                p.set_input_files("#pyImport", str(out / "qa4-python-native.json"))
                wait_until(p, "document.getElementById('pyImportResult').textContent.includes('Imported:')")
                assert "0 code versions, 0 test runs, 0 help records" in p.inner_text("#pyImportResult")
                reload(p)
                assert saved_py(p) == qa4_python
                assert not p.errors, p.errors
                results["nativeImport"] = {"financeExact": True, "pythonExact": True, "doubleImportIdempotent": True}
            finally:
                ctx.close()

            # ---------- Phase 5: QA4 global export -> blank QA5 profile, double/conflict ----------
            profile_c = tmp / "profile-c"
            ctx = launch_profile(pw, profile_c)
            try:
                p = new_page(ctx, academy_origin)
                act(p, "backup")
                p.set_input_files("#globalImportFile", str(out / "qa4-global.json"))
                wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
                act(p, "global-import-confirm")
                wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
                reload(p)
                assert finance_state(p) == qa4_finance
                assert saved_py(p) == qa4_python
                # Second import is idempotent.
                act(p, "backup")
                p.set_input_files("#globalImportFile", str(out / "qa4-global.json"))
                wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('0 new records')")
                act(p, "global-import-confirm")
                wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
                reload(p)
                assert finance_state(p) == qa4_finance and saved_py(p) == qa4_python
                # Conflict copy: changed Finance attempt and Python revision keep the current record.
                conflict = json.loads((out / "qa4-global.json").read_text(encoding="utf-8"))
                conflict["sections"]["finance"]["data"]["state"]["attempts"][0]["answers"]["paidMediaCAC"] = "999999"
                conflict["sections"]["python"]["data"]["exercises"]["py0.ctr"]["revisions"][0]["code"] = "# CONFLICTING QA4 export code\n"
                conflict_path = out / "qa4-global-conflict.json"
                conflict_path.write_text(json.dumps(conflict), encoding="utf-8")
                act(p, "backup")
                p.set_input_files("#globalImportFile", str(conflict_path))
                wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('conflict')")
                assert "conflict" in p.inner_text("#globalImportPreview").lower()
                act(p, "global-import-confirm")
                wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
                reload(p)
                assert finance_state(p) == qa4_finance, "conflicting Finance record must not overwrite current data"
                assert saved_py(p) == qa4_python, "conflicting Python record must not overwrite current data"
                assert not p.errors, p.errors
                results["globalImport"] = {"blankExact": True, "doubleImportIdempotent": True, "conflictsKeepCurrent": True}
            finally:
                ctx.close()

            # ---------- Phase 6: injected storage failures with QA4 export ----------
            profile_d = tmp / "profile-d"
            ctx = launch_profile(pw, profile_d)
            try:
                p = new_page(ctx, academy_origin)
                existing = {
                    "schema": "skilltrail.python", "version": 2,
                    "exercises": {"py0.ctr": {"head": "r-existing", "revisions": [{"id": "r-existing", "at": "2026-12-01T10:00:00.000Z", "kind": "start", "code": "# existing local code\n"}]}},
                    "attempts": [], "help": [], "projects": {},
                }
                p.evaluate(IDB_WRITE, [json.dumps(existing)])
                reload(p)
                assert saved_py(p) == existing
                p.evaluate("""() => {
                  const orig = IDBObjectStore.prototype.put;
                  window.__origPut = orig;
                  IDBObjectStore.prototype.put = function(value, key) {
                    if (key === 'state' && value && Number(value.rev) > 1) throw new DOMException('Synthetic IndexedDB quota failure', 'QuotaExceededError');
                    return orig.call(this, value, key);
                  };
                }""")
                act(p, "backup")
                p.set_input_files("#globalImportFile", str(out / "qa4-global.json"))
                wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
                act(p, "global-import-confirm")
                wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
                outcome = p.inner_text("#globalOutcome")
                assert "Finance & Analytics: imported" in outcome and "Python workspace: failed" in outcome, outcome
                assert finance_state(p) == qa4_finance
                assert saved_py(p) == existing, "failed IndexedDB write must preserve existing Python data"
                journal = json.loads(p.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
                assert journal["sections"] == {"finance": "done", "python": "failed", "preferences": "done"}
                reload(p)
                act(p, "backup")
                assert p.locator("#globalJournalNotice").count() == 1
                p.set_input_files("#globalImportFile", str(out / "qa4-global.json"))
                wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
                act(p, "global-import-confirm")
                wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
                assert p.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
                merged = saved_py(p)
                assert merged["exercises"]["py0.ctr"]["head"] == "r-existing"
                assert len(merged["attempts"]) == len(qa4_python["attempts"]) and "qa4-report" in merged["projects"]
                assert not p.errors, p.errors
                results["cp008IndexedDB"] = {"existingKept": True, "journalRecovered": True}
            finally:
                ctx.close()

            profile_e = tmp / "profile-e"
            ctx = launch_profile(pw, profile_e)
            try:
                p = new_page(ctx, academy_origin)
                p.evaluate("localStorage.setItem('skilltrail.academy.prefs.theme', 'light')")
                reload(p)
                p.evaluate("""() => {
                  const orig = Storage.prototype.setItem;
                  window.__origSetItem = orig;
                  Storage.prototype.setItem = function(k, v) {
                    if (k === 'skilltrail.academy.finance.v3') throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
                    return orig.call(this, k, v);
                  };
                }""")
                act(p, "backup")
                p.set_input_files("#globalImportFile", str(out / "qa4-global.json"))
                wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
                act(p, "global-import-confirm")
                wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
                outcome = p.inner_text("#globalOutcome")
                assert "Finance & Analytics: failed" in outcome and "Python workspace: imported" in outcome, outcome
                assert p.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None
                assert saved_py(p) == qa4_python
                assert p.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
                reload(p)
                act(p, "backup")
                assert p.locator("#globalJournalNotice").count() == 1
                p.set_input_files("#globalImportFile", str(out / "qa4-global.json"))
                wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
                act(p, "global-import-confirm")
                wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
                assert finance_state(p) == qa4_finance and saved_py(p) == qa4_python
                assert p.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
                assert not p.errors, p.errors
                results["cp008LocalStorage"] = {"existingPreferenceKept": True, "journalRecovered": True}
            finally:
                ctx.close()

        summary = {"qa4Source": QA4_SOURCE, "qa4Product": QA4_PRODUCT, "academyOrigin": academy_origin,
                   "runnerOrigin": runner_origin, "syntheticProfilesRemoved": True, "results": results}
        (out / "summary.json").write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
        print("QA4->QA5 UPGRADE VALIDATION PASSED")
        print(json.dumps({k: v for k, v in results.items() if k != "qa4"}, indent=2))
    finally:
        for s in servers:
            s.shutdown()
            s.server_close()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
