"""ACADEMY GLOBAL BACKUP V2 — synthetic browser tests.

Covers the additive global v2 format (Finance + Python + ATLAS + preferences),
restore into a blank distinct origin, idempotent double import, conflicts in
every laboratory, v1 compatibility, explicit refusal of ATLAS v2 imports when
the adapter is unavailable, invalid files/versions, UTF-8/Unicode round-trip,
pending drafts and storage failures, reload journal recovery, tab concurrency
and non-regression of native historical formats. All fixtures are synthetic.
"""
import functools
import http.server
import json
import os
import pathlib
import threading
import time

import pytest

from conftest import act

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
FIXTURES = pathlib.Path(__file__).resolve().parents[1] / "fixtures" / "recovery"
FINANCE_FIXTURE = json.loads((FIXTURES / "finance-state-v3.json").read_text(encoding="utf-8"))
PYTHON_FIXTURE = json.loads((FIXTURES / "python-workspace-v2.json").read_text(encoding="utf-8"))
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]

T0 = "2026-12-19T09:00:00.000Z"
T1 = "2026-12-19T09:30:00.000Z"
T2 = "2026-12-19T09:45:00.000Z"
DOC_CHECKS = [
    "document-structure",
    "css-contradictions",
    "doctype",
    "html-lang",
    "title",
    "charset",
    "viewport",
    "body-content",
    "safe-content",
]


def atlas_state(draft="<h1>Harbor &amp; Pine — é 漢 😀</h1>"):
    return {
        "schema": "skilltrail.atlas",
        "version": 1,
        "attempts": [
            {
                "id": "atlas-attempt-1",
                "activityId": "atlas.html-document",
                "version": 1,
                "evaluationRef": "atlas:atlas.html-document@1",
                "at": T1,
                "passed": True,
                "checks": [{"id": c, "ok": True} for c in DOC_CHECKS],
                "helpEventIds": ["atlas-help-1"],
                "outcome": "with-help",
            }
        ],
        "helpEvents": [{"id": "atlas-help-1", "activityId": "atlas.html-document", "version": 1, "type": "hint", "index": 1, "at": T0}],
        "drafts": {"atlas.html-document": {"html": draft, "css": "body { color: #20282b; }", "updatedAt": T1}},
        "revisions": {
            "atlas.html-document": [
                {"id": "atlas-rev-1", "at": T0, "kind": "import", "html": draft, "css": "body { color: #20282b; }"},
                {"id": "atlas-rev-2", "at": T1, "kind": "check", "html": draft, "css": "body { color: #20282b; }"},
            ]
        },
    }


ATLAS_STATE = atlas_state()


def expected_atlas_doc(state=None):
    """Expected stored v2 ATLAS document after the additive v1 -> v2 migration."""
    src = state or ATLAS_STATE
    return {
        **src,
        "version": 2,
        "javascript": {
            "schema": "skilltrail.atlas.javascript",
            "version": 2,
            "drafts": {},
            "revisions": {},
            "attempts": [],
            "assistanceEvents": [],
            "preferences": {"lastActivityId": None, "lastScope": "module2"},
            "module3": {
                "schema": "skilltrail.atlas.javascript.module3",
                "version": 1,
                "drafts": {},
                "revisions": {},
                "attempts": [],
                "assistanceEvents": [],
                "preferences": {"lastActivityId": None},
            },
        },
    }


@pytest.fixture(scope="module", params=BROWSERS)
def gb_browser(request, pw):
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


@pytest.fixture(scope="module")
def blank_origin():
    """A second loopback Academy origin (distinct port) used as a blank origin."""
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    handler = functools.partial(Quiet, directory=str(ACADEMY))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()


def origin_url(origin, atlas=True):
    return origin.rstrip("/") + ("/?atlas=1" if atlas else "/")


def new_page(pybrowser, origin, atlas=True):
    ctx = pybrowser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(20000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.goto(origin_url(origin, atlas))
    p.wait_for_selector("#nav button")
    return ctx, p


def reload(p):
    p.reload()
    p.wait_for_selector("#nav button")


def open_backup(p):
    act(p, "backup")
    try:
        p.wait_for_selector("#importPanel")
    except Exception as e:  # seen twice in CI under WebKit, cause unknown: say what the page was waiting for
        seen = p.evaluate("""async () => ({main: document.getElementById("main").innerText.slice(0, 400), warning: document.getElementById("warning").innerText, locks: await navigator.locks.query(), files: performance.getEntriesByType("resource").map((r) => r.name.split("/").pop() + " " + Math.round(r.responseEnd))})""")
        raise AssertionError(f"Backup did not open: {seen}; errors={p.errors}") from e


def wait_until(p, expr, timeout=20000):
    end = time.time() + timeout / 1000
    while time.time() < end:
        if p.evaluate(expr):
            return
        time.sleep(0.05)
    raise AssertionError("timed out waiting for: " + expr)


def download_click(p, selector):
    with p.expect_download() as dl:
        p.locator(selector).first.click()
    return dl.value


IDB_WRITE_PY = """async ([text]) => {
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open('skilltrail-python', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('blocked'));
  });
  await new Promise((ok, ko) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ text, rev: 1 }, 'state');
    tx.objectStore('kv').put({ verified: true, verifiedAt: '2026-12-19T09:00:00.000Z' }, 'meta');
    tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error);
  });
  db.close();
}"""

IDB_WRITE_ATLAS = """async ([text]) => {
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open('skilltrail-atlas', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('blocked'));
  });
  await new Promise((ok, ko) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ text, rev: 1 }, 'state');
    tx.objectStore('kv').put({ schema: 'skilltrail.atlas', version: 1, rev: 1, createdAt: '2026-12-19T09:00:00.000Z', updatedAt: '2026-12-19T09:30:00.000Z' }, 'meta');
    tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error);
  });
  db.close();
}"""

IDB_READ_PY = """async (key) => {
  const db = await new Promise((ok, ko) => { const r = indexedDB.open('skilltrail-python'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  if (!db.objectStoreNames.contains('kv')) { db.close(); return null; }
  const v = await new Promise((ok, ko) => { const r = db.transaction('kv').objectStore('kv').get(key); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  db.close();
  return v ?? null;
}"""

IDB_READ_ATLAS = """async () => {
  const db = await new Promise((ok, ko) => { const r = indexedDB.open('skilltrail-atlas'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  if (!db.objectStoreNames.contains('kv')) { db.close(); return { state: null, meta: null }; }
  const get = (key) => new Promise((ok, ko) => { const r = db.transaction('kv', 'readonly').objectStore('kv').get(key); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const state = await get('state');
  const meta = await get('meta');
  db.close();
  return { state: state ? { rev: state.rev, doc: JSON.parse(state.text) } : null, meta: meta ?? null };
}"""


def python_saved(p):
    v = p.evaluate(IDB_READ_PY, "state")
    return json.loads(v["text"]) if v else None


def atlas_saved(p):
    return p.evaluate(IDB_READ_ATLAS)


def finance_saved(p):
    raw = p.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')")
    return json.loads(raw) if raw else None


def seed_finance_python(p, finance=None, python=None, prefs=True):
    p.evaluate("s => localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify(s))", finance or FINANCE_FIXTURE["state"])
    if prefs:
        p.evaluate("() => { localStorage.setItem('skilltrail.academy.prefs.theme', 'dark'); localStorage.setItem('skilltrail.academy.prefs.pyeditor', 'codemirror'); }")
    p.evaluate(IDB_WRITE_PY, [json.dumps(python or PYTHON_FIXTURE["data"])])
    reload(p)
    reload(p)


def seed_all(p, finance=None, python=None, atlas=None, prefs=True):
    seed_finance_python(p, finance, python, prefs)
    p.evaluate(IDB_WRITE_ATLAS, [json.dumps(atlas or ATLAS_STATE)])
    reload(p)
    reload(p)


def export_global_v2(p, tmp_path, name="global-v2.json"):
    open_backup(p)
    p.wait_for_selector("#exportPanel")
    dl = download_click(p, '[data-action="global-export"]')
    path = tmp_path / name
    dl.save_as(path)
    wait_until(p, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
    return path, json.loads(path.read_text(encoding="utf-8"))


def preseed_journal_snapshot(p):
    return {
        "finance": finance_saved(p),
        "python": python_saved(p),
        "atlas": atlas_saved(p),
        "prefs": p.evaluate("() => [localStorage.getItem('skilltrail.academy.prefs.theme'), localStorage.getItem('skilltrail.academy.prefs.pyeditor')]"),
        "journal": p.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"),
    }


def test_global_v2_complete_export_blank_origin_restore_unicode_and_double_import(gb_browser, base_url, blank_origin, tmp_path):
    ctx_a, a = new_page(gb_browser, base_url)
    try:
        seed_all(a)
        open_backup(a)
        a.wait_for_selector("#exportPanel")
        panel = a.inner_text("#exportPanel")
        assert "Export all my Skilltrail data" in panel
        assert "ATLAS" in panel and "Preferences" in panel
        assert "global v2" in panel
        dl = download_click(a, '[data-action="global-export"]')
        source_path = tmp_path / "global-v2-complete.json"
        dl.save_as(source_path)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        status = a.inner_text("#backupStatus")
        assert "global version 2" in status
        raw = source_path.read_text(encoding="utf-8")
        env = json.loads(raw)
        assert env["format"] == "skilltrail.academy.global-backup" and env["version"] == 2
        assert env["product"]["backupVersion"] == 2
        assert list(env["sections"].keys()) == ["finance", "python", "atlas", "preferences"]
        assert env["sections"]["atlas"]["format"] == "skilltrail.atlas.backup"
        assert env["sections"]["atlas"]["version"] == 2
        assert env["sections"]["atlas"]["data"] == expected_atlas_doc()
        assert env["sections"]["python"]["data"] == PYTHON_FIXTURE["data"]
        assert env["sections"]["finance"]["format"] == "skilltrail.academy.backup"
        assert env["sections"]["preferences"]["data"] == {"theme": "dark", "pythonEditor": "codemirror"}
        business_keys = ["attempts", "helpEvents", "notes", "games", "pending", "seeds", "exerciseSeeds"]
        assert {k: env["sections"]["finance"]["data"]["state"].get(k) for k in business_keys} == {k: FINANCE_FIXTURE["state"].get(k) for k in business_keys}
        inv = {x["section"]: x for x in env["inventory"]}
        assert list(inv.keys()) == ["finance", "python", "atlas", "preferences"]
        assert inv["finance"]["counts"]["attempts"] == 2 and inv["finance"]["counts"]["games"] == 1
        assert inv["python"]["counts"]["projects"] == 1 and inv["python"]["counts"]["attempts"] == 4
        assert inv["atlas"]["counts"] == {
            "attempts": 1, "helpEvents": 1, "drafts": 1, "revisions": 2,
            "javascript": {"drafts": 0, "revisions": 0, "attempts": 0, "assistanceEvents": 0, "module3": {"drafts": 0, "revisions": 0, "attempts": 0, "assistanceEvents": 0}},
        }
        assert inv["preferences"]["counts"]["keys"] == 2
        assert "é 漢 😀" in raw
        assert len(raw.encode("utf-8")) > len(raw), "Unicode backup contains multibyte UTF-8 characters"

        # Restore into a blank context on a distinct loopback origin (different port).
        ctx_b, b = new_page(gb_browser, blank_origin)
        try:
            assert finance_saved(b) is None
            assert python_saved(b) in (None, {"schema": "skilltrail.python", "version": 1, "exercises": {}, "attempts": [], "help": []})
            assert atlas_saved(b)["state"] is None
            open_backup(b)
            before_preview = preseed_journal_snapshot(b)
            b.set_input_files("#globalImportFile", str(source_path))
            wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
            preview = b.inner_text("#globalImportPreview")
            assert "global backup v2" in preview
            assert "Sections present: Finance & Analytics, Python workspace, ATLAS, Preferences." in preview
            assert "Finance & Analytics:" in preview and "Python workspace:" in preview and "ATLAS:" in preview and "Preferences:" in preview
            assert "ATLAS: 5 new records to add (1 HTML/CSS draft, 2 HTML/CSS revisions, 1 HTML/CSS attempt, 1 HTML/CSS help event, 0 JavaScript records to add (0 drafts, 0 code revisions, 0 evaluated attempts, 0 assistance events)); 0 already present; 0 conflicts (current kept)." in preview
            assert b.locator('[data-action="global-import-confirm"]').count() == 1
            assert preseed_journal_snapshot(b) == before_preview, "preview must not write any section"
            act(b, "global-import-confirm")
            wait_until(b, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            outcome = b.inner_text("#globalOutcome")
            assert "Finance & Analytics: imported" in outcome
            assert "Python workspace: imported" in outcome
            assert "ATLAS: imported 5 new records (1 HTML/CSS draft, 2 HTML/CSS revisions, 1 HTML/CSS attempt, 1 HTML/CSS help event, 0 JavaScript records (0 drafts, 0 code revisions, 0 evaluated attempts, 0 assistance events)); 0 already present; 0 conflicts kept current." in outcome
            assert "Preferences: added" in outcome
            assert b.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
            reload(b)
            assert {k: finance_saved(b).get(k) for k in business_keys} == {k: FINANCE_FIXTURE["state"].get(k) for k in business_keys}
            assert python_saved(b) == PYTHON_FIXTURE["data"]
            assert atlas_saved(b)["state"]["doc"] == expected_atlas_doc()
            assert b.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "dark"
            assert b.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") == "codemirror"
            # Restored global v2 ATLAS attempt is real durable passport evidence (guidance only, once).
            act(b, "skill")
            wait_until(b, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
            restored_row = b.locator('[data-atlas-skill="web.html-structure.apply"]')
            assert restored_row.get_attribute("data-atlas-evidence") == "with-help"
            assert [c.strip() for c in restored_row.locator("td").all_inner_texts()][2:5] == ["0", "1", "0"]
            assert b.locator("#atlasPassportHistory li").count() == 1
            before_second = preseed_journal_snapshot(b)

            # Double import: 0 new records, duplicates recognised in every section, nothing changes.
            open_backup(b)
            b.set_input_files("#globalImportFile", str(source_path))
            wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('0 new records')")
            preview2 = b.inner_text("#globalImportPreview")
            assert "0 new records to add" in preview2
            assert "ATLAS: 0 new records to add" in preview2
            assert "0 code/file revisions, 0 attempts and 0 help records to add" in preview2
            assert "nothing to add" in preview2
            assert "Import 0 items" in preview2
            act(b, "global-import-confirm")
            wait_until(b, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            reload(b)
            assert preseed_journal_snapshot(b) == before_second
            # Double global v2 import did not double attribution in the durable passport.
            act(b, "skill")
            wait_until(b, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
            after_row = b.locator('[data-atlas-skill="web.html-structure.apply"]')
            assert after_row.get_attribute("data-atlas-evidence") == "with-help"
            assert [c.strip() for c in after_row.locator("td").all_inner_texts()][2:5] == ["0", "1", "0"]
            assert b.locator("#atlasPassportHistory li").count() == 1
            assert not b.errors and not a.errors
        finally:
            ctx_b.close()
    finally:
        ctx_a.close()


def test_global_v2_gb001_legacy_unicode_v1_import_v2_refusal_and_v1_fallback(gb_browser, base_url, tmp_path):
    """GB-001: a QA6-compatible v1 Python section over 5M UTF-8 bytes (<5M chars) imports in v1; v2 refuses explicitly and v1 export remains available."""
    code = "# " + "漢" * 99_998
    assert len(code) == 100_000
    revisions = [
        {"id": f"py-rev-gb001-{i}", "at": f"2026-12-19T10:00:{i:02d}.000Z", "kind": "start" if i == 0 else "autosave", "code": code}
        for i in range(20)
    ]
    python_data = {
        "schema": "skilltrail.python",
        "version": 2,
        "exercises": {"py0.ctr": {"head": revisions[-1]["id"], "revisions": revisions}},
        "attempts": [],
        "help": [],
        "projects": {},
    }
    python_native = {
        "format": "skilltrail.python.backup",
        "version": 2,
        "exportedAt": T2,
        "notice": "Python practice data from this browser. Not a certificate and not tamper-proof.",
        "data": python_data,
    }
    finance_native = {
        "format": "skilltrail.academy.backup",
        "version": 1,
        "notice": "Practice data recorded by this browser. Not a certificate and not tamper-proof.",
        "exportedAt": T2,
        "raw": {"skilltrail.academy.finance.v3": json.dumps(FINANCE_FIXTURE["state"], ensure_ascii=False)},
        "state": FINANCE_FIXTURE["state"],
    }
    envelope = {
        "format": "skilltrail.academy.global-backup",
        "version": 1,
        "exportedAt": T2,
        "product": {"name": "Skilltrail Academy", "backupFormat": "skilltrail.academy.global-backup", "backupVersion": 1},
        "sections": {
            "finance": {
                "format": "skilltrail.academy.backup",
                "version": 1,
                "exportedAt": T2,
                "data": {"notice": finance_native["notice"], "raw": finance_native["raw"], "state": finance_native["state"]},
            },
            "python": {"format": "skilltrail.python.backup", "version": 2, "exportedAt": T2, "data": python_data},
            "preferences": {"format": "skilltrail.academy.preferences", "version": 1, "exportedAt": T2, "data": {}},
        },
        "inventory": [
            {"section": "finance", "format": "skilltrail.academy.backup", "version": 1, "exportedAt": T2, "counts": {}},
            {"section": "python", "format": "skilltrail.python.backup", "version": 2, "exportedAt": T2, "counts": {}},
            {"section": "preferences", "format": "skilltrail.academy.preferences", "version": 1, "exportedAt": T2, "counts": {"keys": 0}},
        ],
    }
    section_text = json.dumps(python_native, ensure_ascii=False)
    assert len(section_text) < 5_000_000
    assert len(section_text.encode("utf-8")) > 5_000_000
    legacy_path = tmp_path / "qa6-python-unicode-v1.json"
    legacy_path.write_text(json.dumps(envelope, ensure_ascii=False), encoding="utf-8")
    assert legacy_path.stat().st_size > 5_000_000 and legacy_path.stat().st_size < 20_000_000

    ctx, p = new_page(gb_browser, base_url, atlas=True)
    try:
        open_backup(p)
        p.set_input_files("#globalImportFile", str(legacy_path))
        wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        preview = p.inner_text("#globalImportPreview")
        assert "Sections present: Finance & Analytics, Python workspace, Preferences (version 1 compatibility; no ATLAS section)." in preview
        assert "20 code/file revisions, 0 attempts and 0 help records to add" in preview
        act(p, "global-import-confirm")
        wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        assert "Python workspace: imported 20 code/file revisions" in p.inner_text("#globalOutcome")
        saved = p.evaluate("""async () => {
          const db = await new Promise((ok, ko) => { const r = indexedDB.open('skilltrail-python'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
          const v = await new Promise((ok, ko) => { const r = db.transaction('kv').objectStore('kv').get('state'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
          db.close();
          const doc = JSON.parse(v.text);
          const ex = doc.exercises['py0.ctr'];
          return { count: ex.revisions.length, head: ex.head, len: ex.revisions[0].code.length, prefix: ex.revisions[0].code.slice(0, 4), sameLast: ex.revisions[19].code === ex.revisions[0].code };
        }""")
        assert saved == {"count": 20, "head": "py-rev-gb001-19", "len": 100000, "prefix": "# 漢漢", "sameLast": True}

        # Global v2 strict UTF-8 section limit: explicit refusal, no download, no truncation.
        downloads = []
        p.on("download", lambda d: downloads.append(d))
        act(p, "global-export")
        wait_until(p, "document.getElementById('backupStatus').textContent.includes('Global export failed')")
        status = p.inner_text("#backupStatus")
        assert "Python section too large for global version 2" in status
        assert "No data was truncated" in status and "global version 1 compatibility export or the native Python export" in status
        assert "No complete global backup was produced" in status
        assert downloads == []

        # Explicit v1 compatibility export remains available and keeps every character.
        with p.expect_download() as dl:
            act(p, "global-export-v1")
        v1_path = tmp_path / "candidate-reexport-v1.json"
        dl.value.save_as(v1_path)
        wait_until(p, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        status_v1 = p.inner_text("#backupStatus")
        assert "version 1 compatibility" in status_v1 and "ATLAS is not included" in status_v1
        reexport = json.loads(v1_path.read_text(encoding="utf-8"))
        assert reexport["version"] == 1 and list(reexport["sections"].keys()) == ["finance", "python", "preferences"]
        revs = reexport["sections"]["python"]["data"]["exercises"]["py0.ctr"]["revisions"]
        assert len(revs) == 20 and len(revs[0]["code"]) == 100_000 and revs[19]["code"] == revs[0]["code"]
        assert v1_path.stat().st_size > 5_000_000
        assert not p.errors
    finally:
        ctx.close()


def test_global_v2_conflicts_keep_current_in_every_lab(gb_browser, base_url, blank_origin, tmp_path):
    ctx_a, a = new_page(gb_browser, base_url)
    try:
        seed_all(a)
        source_path, _ = export_global_v2(a, tmp_path)

        target_finance = json.loads(json.dumps(FINANCE_FIXTURE["state"]))
        target_finance["notes"][0]["text"] = "Current Finance note kept locally"
        target_python = json.loads(json.dumps(PYTHON_FIXTURE["data"]))
        target_python["exercises"]["py0.ctr"]["revisions"][0]["code"] = "# current Python revision kept\n"
        target_atlas = atlas_state(draft="<h1>Current local ATLAS draft kept</h1>")
        target_atlas["revisions"]["atlas.html-document"][0]["html"] = "<h1>Current local ATLAS revision kept</h1>"

        ctx_b, b = new_page(gb_browser, blank_origin)
        try:
            seed_all(b, finance=target_finance, python=target_python, atlas=target_atlas, prefs=False)
            b.evaluate("() => { localStorage.removeItem('skilltrail.academy.prefs.theme'); localStorage.setItem('skilltrail.academy.prefs.theme', 'light'); }")
            reload(b)
            before = preseed_journal_snapshot(b)
            open_backup(b)
            b.set_input_files("#globalImportFile", str(source_path))
            wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
            preview = b.inner_text("#globalImportPreview")
            assert "Finance & Analytics:" in preview and "Python workspace:" in preview and "ATLAS:" in preview and "Preferences:" in preview
            assert "conflict" in preview and "current kept" in preview
            assert "ATLAS: 0 new records to add (0 HTML/CSS drafts, 0 HTML/CSS revisions, 0 HTML/CSS attempts, 0 HTML/CSS help events, 0 JavaScript records to add (0 drafts, 0 code revisions, 0 evaluated attempts, 0 assistance events)); 2 already present; 3 conflicts (current kept)." in preview
            assert "Preferences:" in preview and "1 conflict (current kept)" in preview
            assert preseed_journal_snapshot(b) == before, "preview never changes current conflicted data"
            act(b, "global-import-confirm")
            wait_until(b, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
            outcome = b.inner_text("#globalOutcome")
            assert "Finance & Analytics: imported 0 new records;" in outcome and "1 conflict kept current." in outcome
            assert "Python workspace: imported 0 code/file revisions, 0 attempts, 0 help records;" in outcome
            assert "ATLAS: imported 0 new records (0 HTML/CSS drafts, 0 HTML/CSS revisions, 0 HTML/CSS attempts, 0 HTML/CSS help events, 0 JavaScript records (0 drafts, 0 code revisions, 0 evaluated attempts, 0 assistance events)); 2 already present; 3 conflicts kept current." in outcome
            assert "Preferences: added 1 (pythonEditor); 0 already present; 1 conflict kept current." in outcome
            reload(b)
            fin = finance_saved(b)
            assert fin["notes"][0]["text"] == "Current Finance note kept locally"
            py = python_saved(b)
            assert py["exercises"]["py0.ctr"]["revisions"][0]["code"] == "# current Python revision kept\n"
            at = atlas_saved(b)["state"]["doc"]
            assert at["drafts"]["atlas.html-document"]["html"] == "<h1>Current local ATLAS draft kept</h1>"
            assert at["revisions"]["atlas.html-document"][0]["html"] == "<h1>Current local ATLAS revision kept</h1>"
            assert b.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
            assert b.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") == "codemirror"
            assert not b.errors and not a.errors
        finally:
            ctx_b.close()
    finally:
        ctx_a.close()


def test_global_v2_export_waits_for_pending_python_and_atlas_drafts_and_refuses_storage_failure(gb_browser, base_url, tmp_path):
    # Pending Python draft: typing then immediately opening Backup and exporting v2 must include it.
    ctx_py, p = new_page(gb_browser, base_url)
    try:
        act(p, "lab")
        p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        p.wait_for_selector('[data-action="py-open-py0.ctr"]')
        act(p, "py-open-py0.ctr")
        p.wait_for_selector("#pyCode")
        pending_py = "# pending Python draft before global v2 export\n"
        p.fill("#pyCode", pending_py)
        open_backup(p)
        p.wait_for_selector("#exportPanel")
        dl = download_click(p, '[data-action="global-export"]')
        py_path = tmp_path / "global-v2-pending-python.json"
        dl.save_as(py_path)
        wait_until(p, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        env = json.loads(py_path.read_text(encoding="utf-8"))
        ex = env["sections"]["python"]["data"]["exercises"]["py0.ctr"]
        head = next(r for r in ex["revisions"] if r["id"] == ex["head"])
        assert head["code"] == pending_py
        assert python_saved(p)["exercises"]["py0.ctr"]["revisions"][-1]["code"] == pending_py
        assert not p.errors
    finally:
        ctx_py.close()

    # Pending ATLAS draft: immediately leaving the ATLAS editor and exporting v2 must flush and include the typed draft.
    ctx_at, a = new_page(gb_browser, base_url)
    try:
        act(a, "lab")
        a.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        a.wait_for_selector('[data-action="atlas-open-atlas.html-document"]')
        act(a, "atlas-open-atlas.html-document")
        a.wait_for_selector("#atlasHtml")
        pending_atlas = "<h1>Pending ATLAS draft before v2 export</h1>"
        a.fill("#atlasHtml", pending_atlas)
        open_backup(a)
        a.wait_for_selector("#exportPanel")
        dl = download_click(a, '[data-action="global-export"]')
        atlas_path = tmp_path / "global-v2-pending-atlas.json"
        dl.save_as(atlas_path)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        env = json.loads(atlas_path.read_text(encoding="utf-8"))
        assert env["sections"]["atlas"]["data"]["drafts"]["atlas.html-document"]["html"] == pending_atlas
        assert atlas_saved(a)["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == pending_atlas
        assert not a.errors
    finally:
        ctx_at.close()

    # Storage error on ATLAS: a complete v2 export must be refused without a download or false success.
    ctx_fail, f = new_page(gb_browser, base_url)
    try:
        seed_all(f)
        f.evaluate("""() => {
          const orig = IDBObjectStore.prototype.put;
          window.__origPut = orig;
          IDBObjectStore.prototype.put = function(value, key) {
            if (key === 'state' && value && Number(value.rev) > 1) throw new DOMException('Synthetic quota on ATLAS export state', 'QuotaExceededError');
            return orig.call(this, value, key);
          };
        }""")
        act(f, "lab")
        f.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        act(f, "atlas-open-atlas.html-document")
        f.wait_for_selector("#atlasHtml")
        f.fill("#atlasHtml", "<h1>Quota marker before v2 export</h1>")
        wait_until(f, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'storage-error'", 15000)
        open_backup(f)
        f.wait_for_selector("#exportPanel")
        downloads = []
        f.on("download", lambda d: downloads.append(d))
        act(f, "global-export")
        wait_until(f, "document.getElementById('backupStatus').textContent.includes('Global export failed')")
        status = f.inner_text("#backupStatus")
        assert "No complete global backup was produced" in status
        assert "not in a confirmed" in status or "storage" in status.lower()
        assert downloads == []
        assert not f.errors
    finally:
        ctx_fail.close()


def test_global_v2_normal_mode_explicit_v1_compat_and_refusal_atlas_unavailable(gb_browser, base_url, blank_origin, tmp_path):
    # Normal mode: ATLAS is disabled; its section is visibly unavailable and the
    # default export is an explicit v1 compatibility backup (no silent omission).
    ctx_a, a = new_page(gb_browser, base_url, atlas=False)
    try:
        seed_finance_python(a)
        open_backup(a)
        a.wait_for_selector("#exportPanel")
        panel = a.inner_text("#exportPanel")
        assert "ATLAS" in panel and "unavailable in this normal mode" in panel
        assert "global version 2 backup cannot be produced" in panel
        assert "global v1 compatibility" in panel
        limits_v1 = a.inner_text("#globalLimitsNote")
        assert "Global version 1 compatibility (QA6) limits:" in limits_v1
        assert "5,000,000 JavaScript characters each (historical character count, not UTF-8 bytes)" in limits_v1
        assert "no per-section UTF-8 limit is applied to version 1" in limits_v1
        assert "Version 1 never includes ATLAS" in limits_v1
        limits_v2 = a.inner_text("#globalV2LimitsNote")
        assert "Global version 2 (complete) limits:" in limits_v2
        assert "strict limit of 5,000,000 UTF-8 bytes" in limits_v2
        assert "no data is truncated" in limits_v2
        assert "version 2 export is refused with an explicit message" in limits_v2
        dl = download_click(a, '[data-action="global-export"]')
        v1_path = tmp_path / "global-v1-normal.json"
        dl.save_as(v1_path)
        wait_until(a, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        status = a.inner_text("#backupStatus")
        assert "version 1 compatibility" in status and "ATLAS is not included" in status
        env = json.loads(v1_path.read_text(encoding="utf-8"))
        assert env["format"] == "skilltrail.academy.global-backup" and env["version"] == 1
        assert list(env["sections"].keys()) == ["finance", "python", "preferences"]
        assert "atlas" not in env["sections"]
        assert "atlas" not in {x["section"] for x in env["inventory"]}
    finally:
        ctx_a.close()

    # Normal-mode blank target: v1 imports normally...
    ctx_b, b = new_page(gb_browser, blank_origin, atlas=False)
    try:
        open_backup(b)
        b.set_input_files("#globalImportFile", str(v1_path))
        wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        assert "no ATLAS section" in b.inner_text("#globalImportPreview")
        act(b, "global-import-confirm")
        wait_until(b, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        reload(b)
        assert finance_saved(b)["attempts"] == FINANCE_FIXTURE["state"]["attempts"]
        assert python_saved(b) == PYTHON_FIXTURE["data"]
        open_backup(b)
        b.wait_for_selector("#importPanel")
        # ...but a v2 file containing ATLAS is refused explicitly before any write.
        before = preseed_journal_snapshot(b)
        b.set_input_files("#globalImportFile", str(v1_path))
        wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('global backup v1')")
        act(b, "global-import-cancel")
        v2_path = tmp_path / "v2-for-normal.json"
        # Build a valid v2 file by taking the source from the ATLAS-enabled page below;
        # for this check a minimal v2 file with the canonical four sections is enough.
        # Use the unit-tested envelope shape: sections must validate, so create it in JS.
        v2_path.write_text(
            json.dumps(
                {
                    "format": "skilltrail.academy.global-backup",
                    "version": 2,
                    "exportedAt": T2,
                    "product": {"name": "Skilltrail Academy", "backupFormat": "skilltrail.academy.global-backup", "backupVersion": 2},
                    "sections": {
                        "finance": env["sections"]["finance"],
                        "python": env["sections"]["python"],
                        "atlas": {"format": "skilltrail.atlas.backup", "version": 1, "exportedAt": T2, "data": ATLAS_STATE},
                        "preferences": env["sections"]["preferences"],
                    },
                    "inventory": env["inventory"] + [{"section": "atlas", "format": "skilltrail.atlas.backup", "version": 1, "exportedAt": T2, "counts": {"attempts": 1, "helpEvents": 1, "drafts": 1, "revisions": 2}}],
                }
            ),
            encoding="utf-8",
        )
        b.set_input_files("#globalImportFile", str(v2_path))
        wait_until(b, "document.getElementById('globalPreviewError')?.textContent.includes('ATLAS adapter is not available')")
        err = b.inner_text("#globalPreviewError")
        assert "Nothing imported" in err and "normal mode" in err
        assert b.locator('[data-action="global-import-confirm"]').count() == 0
        assert preseed_journal_snapshot(b) == before, "refusal before any write: no section or journal changed"
        assert not b.errors
    finally:
        ctx_b.close()

    # ATLAS-enabled mode still offers the clearly identified explicit v1 compatibility export.
    ctx_c, c = new_page(gb_browser, base_url, atlas=True)
    try:
        seed_all(c)
        open_backup(c)
        c.wait_for_selector("#exportPanel")
        panel = c.inner_text("#exportPanel")
        assert "global v2" in panel and "Export global v1 compatibility (QA6 — no ATLAS)" in panel
        assert "5,000,000 JavaScript characters each (historical character count, not UTF-8 bytes)" in c.inner_text("#globalLimitsNote")
        assert "strict limit of 5,000,000 UTF-8 bytes" in c.inner_text("#globalV2LimitsNote")
        dl = download_click(c, '[data-action="global-export-v1"]')
        explicit_v1 = tmp_path / "global-v1-atlas-enabled.json"
        dl.save_as(explicit_v1)
        wait_until(c, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        env_v1 = json.loads(explicit_v1.read_text(encoding="utf-8"))
        assert env_v1["version"] == 1 and list(env_v1["sections"].keys()) == ["finance", "python", "preferences"]
        assert "ATLAS is not included" in c.inner_text("#backupStatus")
        assert not c.errors
    finally:
        ctx_c.close()


def test_global_v2_invalid_files_unknown_versions_and_sections_are_refused(gb_browser, base_url, tmp_path):
    ctx, p = new_page(gb_browser, base_url)
    try:
        seed_all(p)
        source_path, valid = export_global_v2(p, tmp_path)
        open_backup(p)
        before = preseed_journal_snapshot(p)
        wrong = tmp_path / "finance-only.json"
        wrong.write_text(json.dumps({"format": "skilltrail.academy.backup", "version": 1, "raw": {}, "state": None}), encoding="utf-8")
        corrupt = tmp_path / "corrupt.json"
        corrupt.write_text("{not json", encoding="utf-8")
        v99 = tmp_path / "version-99.json"
        v99.write_text(json.dumps({**valid, "version": 99}), encoding="utf-8")
        no_atlas = tmp_path / "missing-atlas.json"
        missing = json.loads(json.dumps(valid))
        del missing["sections"]["atlas"]
        no_atlas.write_text(json.dumps(missing), encoding="utf-8")
        bad_atlas_version = tmp_path / "bad-atlas-version.json"
        bad = json.loads(json.dumps(valid))
        bad["sections"]["atlas"]["version"] = 99
        bad_atlas_version.write_text(json.dumps(bad), encoding="utf-8")
        bad_atlas_data = tmp_path / "bad-atlas-data.json"
        bad = json.loads(json.dumps(valid))
        bad["sections"]["atlas"]["data"]["attempts"][0]["checks"][0]["ok"] = "yes"
        bad_atlas_data.write_text(json.dumps(bad), encoding="utf-8")
        bad_python = tmp_path / "bad-python.json"
        bad = json.loads(json.dumps(valid))
        bad["sections"]["python"]["data"]["schema"] = "wrong"
        bad_python.write_text(json.dumps(bad), encoding="utf-8")
        bad_prefs = tmp_path / "bad-prefs.json"
        bad = json.loads(json.dumps(valid))
        bad["sections"]["preferences"]["data"] = {"unknownPref": "x"}
        bad_prefs.write_text(json.dumps(bad), encoding="utf-8")
        cases = [
            (wrong, "Finance-only backup"),
            (corrupt, "not valid JSON"),
            (v99, "Unsupported global backup version"),
            (no_atlas, "Missing backup section: atlas"),
            (bad_atlas_version, "Unsupported ATLAS section version"),
            (bad_atlas_data, "Invalid ATLAS section"),
            (bad_python, "Invalid Python section"),
            (bad_prefs, "Unsupported preference"),
        ]
        for path, expected in cases:
            p.set_input_files("#globalImportFile", str(path))
            wait_until(p, "document.getElementById('globalPreviewError')?.textContent.includes(" + repr(expected) + ")")
            err = p.inner_text("#globalPreviewError")
            assert "Nothing imported" in err
            assert p.locator('[data-action="global-import-confirm"]').count() == 0
            assert preseed_journal_snapshot(p) == before, f"invalid file changed state: {path.name}"
        assert not p.errors
    finally:
        ctx.close()


def test_global_v2_partial_failures_per_engine_recover_after_reload(gb_browser, base_url, blank_origin, tmp_path):
    ctx_src, src = new_page(gb_browser, base_url)
    try:
        seed_all(src)
        source_path, _ = export_global_v2(src, tmp_path)
        assert not src.errors
    finally:
        ctx_src.close()

    # ---------- Finance failure (localStorage quota), then reload + same-file recovery ----------
    ctx_f, f = new_page(gb_browser, blank_origin)
    try:
        f.evaluate("""() => {
          const orig = Storage.prototype.setItem;
          window.__origSetItem = orig;
          Storage.prototype.setItem = function(k, v) {
            if (k === 'skilltrail.academy.finance.v3') throw new DOMException('Synthetic Finance quota', 'QuotaExceededError');
            return window.__origSetItem.call(this, k, v);
          };
        }""")
        open_backup(f)
        f.set_input_files("#globalImportFile", str(source_path))
        wait_until(f, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        act(f, "global-import-confirm")
        wait_until(f, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
        outcome = f.inner_text("#globalOutcome")
        assert "Finance & Analytics: failed" in outcome and "Python workspace: imported" in outcome and "ATLAS: imported" in outcome
        assert finance_saved(f) is None
        assert python_saved(f) == PYTHON_FIXTURE["data"]
        assert atlas_saved(f)["state"]["doc"] == expected_atlas_doc()
        journal = json.loads(f.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
        assert journal["version"] == 2 and journal["backupVersion"] == 2
        assert journal["sections"] == {"finance": "failed", "python": "done", "atlas": "done", "preferences": "done"}
        assert len(journal["backupSha256"]) == 64
        assert f.locator("#globalJournalNotice").count() == 1
        assert "atlas: done" in f.inner_text("#globalJournalNotice")
        reload(f)
        open_backup(f)
        assert f.locator("#globalJournalNotice").count() == 1
        assert "finance: failed" in f.inner_text("#globalJournalNotice")
        f.set_input_files("#globalImportFile", str(source_path))
        wait_until(f, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        assert "Resuming the interrupted import" in f.inner_text("#globalImportPreview")
        act(f, "global-import-confirm")
        wait_until(f, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        assert f.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
        reload(f)
        assert finance_saved(f)["attempts"] == FINANCE_FIXTURE["state"]["attempts"]
        assert python_saved(f) == PYTHON_FIXTURE["data"]
        assert atlas_saved(f)["state"]["doc"] == expected_atlas_doc()
        assert not f.errors
    finally:
        ctx_f.close()

    # ---------- Python failure (IndexedDB quota), existing Python data kept, reload + same-file recovery ----------
    ctx_p, p = new_page(gb_browser, blank_origin)
    try:
        existing_python = {
            "schema": "skilltrail.python",
            "version": 2,
            "exercises": {"py0.ctr": {"head": "r-existing", "revisions": [{"id": "r-existing", "at": "2026-12-01T10:00:00.000Z", "kind": "start", "code": "# existing local Python code\n"}]}},
            "attempts": [],
            "help": [],
            "projects": {},
        }
        p.evaluate(IDB_WRITE_PY, [json.dumps(existing_python)])
        reload(p)
        assert python_saved(p) == existing_python
        p.evaluate("""() => {
          const orig = IDBObjectStore.prototype.put;
          window.__origPut = orig;
          IDBObjectStore.prototype.put = function(value, key) {
            if (this.transaction.db.name === 'skilltrail-python' && key === 'state' && value && Number(value.rev) > 1) throw new DOMException('Synthetic Python IndexedDB quota', 'QuotaExceededError');
            return orig.call(this, value, key);
          };
        }""")
        open_backup(p)
        p.set_input_files("#globalImportFile", str(source_path))
        wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        act(p, "global-import-confirm")
        wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
        outcome = p.inner_text("#globalOutcome")
        assert "Python workspace: failed" in outcome and "Finance & Analytics: imported" in outcome and "ATLAS: imported" in outcome
        assert python_saved(p) == existing_python, "failed Python write leaves persisted IndexedDB document untouched"
        assert atlas_saved(p)["state"]["doc"] == expected_atlas_doc()
        journal = json.loads(p.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
        assert journal["sections"] == {"finance": "done", "python": "failed", "atlas": "done", "preferences": "done"}
        reload(p)
        open_backup(p)
        p.set_input_files("#globalImportFile", str(source_path))
        wait_until(p, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        assert "Resuming the interrupted import" in p.inner_text("#globalImportPreview")
        act(p, "global-import-confirm")
        wait_until(p, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        assert p.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
        merged = python_saved(p)
        assert merged["exercises"]["py0.ctr"]["head"] == "r-existing"
        assert any(r["id"] == "r-existing" and r["code"] == "# existing local Python code\n" for r in merged["exercises"]["py0.ctr"]["revisions"])
        assert len(merged["attempts"]) == len(PYTHON_FIXTURE["data"]["attempts"])
        assert "recovery-project" in merged["projects"]
        assert not p.errors
    finally:
        ctx_p.close()

    # ---------- ATLAS failure (dedicated IndexedDB quota), existing ATLAS document kept, reload + same-file recovery ----------
    ctx_a, a = new_page(gb_browser, blank_origin)
    try:
        existing_atlas = atlas_state(draft="<h1>Existing local ATLAS draft kept</h1>")
        existing_atlas["attempts"] = []
        existing_atlas["helpEvents"] = []
        existing_atlas["revisions"] = {}
        seed_all(a, finance={**FINANCE_FIXTURE["state"], "attempts": []}, python={"schema": "skilltrail.python", "version": 2, "exercises": {}, "attempts": [], "help": [], "projects": {}}, atlas=existing_atlas, prefs=False)
        a.evaluate("""() => {
          const orig = IDBObjectStore.prototype.put;
          window.__origPut = orig;
          IDBObjectStore.prototype.put = function(value, key) {
            if (this.transaction.db.name === 'skilltrail-atlas' && key === 'state' && value && Number(value.rev) > 1) throw new DOMException('Synthetic ATLAS IndexedDB quota', 'QuotaExceededError');
            return orig.call(this, value, key);
          };
        }""")
        open_backup(a)
        a.set_input_files("#globalImportFile", str(source_path))
        wait_until(a, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        preview = a.inner_text("#globalImportPreview")
        assert "ATLAS: 4 new records to add (0 HTML/CSS drafts, 2 HTML/CSS revisions, 1 HTML/CSS attempt, 1 HTML/CSS help event, 0 JavaScript records to add (0 drafts, 0 code revisions, 0 evaluated attempts, 0 assistance events)); 0 already present; 1 conflict (current kept)." in preview
        act(a, "global-import-confirm")
        wait_until(a, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import incomplete')")
        outcome = a.inner_text("#globalOutcome")
        assert "ATLAS: failed" in outcome and "Finance & Analytics: imported" in outcome and "Python workspace: imported" in outcome
        assert atlas_saved(a)["state"]["doc"] == existing_atlas, "failed ATLAS write leaves persisted IndexedDB document untouched"
        journal = json.loads(a.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
        assert journal["sections"] == {"finance": "done", "python": "done", "atlas": "failed", "preferences": "done"}
        reload(a)
        open_backup(a)
        assert "atlas: failed" in a.inner_text("#globalJournalNotice")
        a.set_input_files("#globalImportFile", str(source_path))
        wait_until(a, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        assert "Resuming the interrupted import" in a.inner_text("#globalImportPreview")
        act(a, "global-import-confirm")
        wait_until(a, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        assert a.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
        doc = atlas_saved(a)["state"]["doc"]
        assert doc["drafts"]["atlas.html-document"]["html"] == "<h1>Existing local ATLAS draft kept</h1>"
        assert len(doc["revisions"]["atlas.html-document"]) == 2
        assert doc["attempts"][0]["evaluationRef"] == "atlas:atlas.html-document@1"
        assert doc["helpEvents"][0]["id"] == "atlas-help-1"
        assert finance_saved(a)["attempts"] == FINANCE_FIXTURE["state"]["attempts"]
        assert python_saved(a) == PYTHON_FIXTURE["data"]
        assert not a.errors
    finally:
        ctx_a.close()


def test_global_v2_real_page_close_during_import_resumes_same_file(gb_browser, base_url, blank_origin, tmp_path):
    if gb_browser.kind != "chromium":
        pytest.skip("Deterministic pause for real page close uses Chromium CDP")
    ctx_src, src = new_page(gb_browser, base_url)
    try:
        seed_all(src)
        source_path, _ = export_global_v2(src, tmp_path)
        assert not src.errors
    finally:
        ctx_src.close()

    ctx_c, c = new_page(gb_browser, blank_origin)
    try:
        open_backup(c)
        c.set_input_files("#globalImportFile", str(source_path))
        wait_until(c, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        source = (ACADEMY / "academy.mjs").read_text(encoding="utf-8").splitlines()
        bp_line = next(i for i, line in enumerate(source) if "const report = await atlasUI.applyNativeBackup(p.atlas.backup);" in line)
        client = ctx_c.new_cdp_session(c)
        client.send("Debugger.enable")
        paused = []
        client.on("Debugger.paused", lambda ev: paused.append(ev))
        client.send("Debugger.setBreakpointByUrl", {"url": blank_origin.rstrip("/") + "/academy.mjs", "lineNumber": bp_line, "columnNumber": 0})
        c.evaluate("setTimeout(() => document.querySelector('[data-action=\"global-import-confirm\"]')?.click(), 100)")
        for _ in range(80):
            c.wait_for_timeout(100)
            if paused:
                break
        assert paused, "breakpoint in applyAtlasSection was not reached"
        c.close()

        c2 = ctx_c.new_page()
        c2.set_default_timeout(20000)
        c2.errors = []
        c2.on("pageerror", lambda e: c2.errors.append(str(e)))
        c2.goto(origin_url(blank_origin, True))
        c2.wait_for_selector("#nav button")
        journal = json.loads(c2.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')"))
        assert journal["version"] == 2 and journal["backupVersion"] == 2
        assert journal["sections"] == {"finance": "done", "python": "done", "atlas": "running", "preferences": "pending"}
        assert len(journal["backupSha256"]) == 64
        assert finance_saved(c2)["attempts"] == FINANCE_FIXTURE["state"]["attempts"]
        assert python_saved(c2) == PYTHON_FIXTURE["data"]
        assert atlas_saved(c2)["state"] is None
        assert c2.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") is None
        act(c2, "backup")
        assert "finance: done, python: done, atlas: running, preferences: pending" in c2.inner_text("#globalJournalNotice")
        c2.set_input_files("#globalImportFile", str(source_path))
        wait_until(c2, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        assert "Resuming the interrupted import" in c2.inner_text("#globalImportPreview")
        act(c2, "global-import-confirm")
        wait_until(c2, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        assert c2.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
        reload(c2)
        assert finance_saved(c2)["attempts"] == FINANCE_FIXTURE["state"]["attempts"]
        assert python_saved(c2) == PYTHON_FIXTURE["data"]
        assert atlas_saved(c2)["state"]["doc"] == expected_atlas_doc()
        assert c2.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "dark"
        assert not c2.errors
    finally:
        ctx_c.close()


def test_global_v2_read_only_tab_cannot_confirm_import_or_export_complete(gb_browser, base_url, blank_origin, tmp_path):
    ctx_src, src = new_page(gb_browser, base_url)
    try:
        seed_all(src)
        source_path, _ = export_global_v2(src, tmp_path)
        assert not src.errors
    finally:
        ctx_src.close()

    ctx_a, a = new_page(gb_browser, base_url)
    try:
        open_backup(a)
        a.set_input_files("#globalImportFile", str(source_path))
        wait_until(a, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        assert a.locator('[data-action="global-import-confirm"]').count() == 1
        # Second tab in the same context is read-only while A holds the write lock.
        b = ctx_a.new_page()
        b.set_default_timeout(20000)
        b.errors = []
        b.on("pageerror", lambda e: b.errors.append(str(e)))
        b.goto(origin_url(base_url, True))
        b.wait_for_selector("#nav button")
        assert "Another tab is active" in b.inner_text("#warning")
        open_backup(b)
        b.set_input_files("#globalImportFile", str(source_path))
        wait_until(b, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        preview = b.inner_text("#globalImportPreview")
        assert "This tab is read-only" in preview
        assert b.locator('[data-action="global-import-confirm"]').count() == 0
        before = preseed_journal_snapshot(b)
        # Defense in depth: a synthetic click on the confirmation action is refused in a read-only tab.
        b.evaluate("""() => {
          const x = document.createElement('button');
          x.dataset.action = 'global-import-confirm';
          document.body.append(x);
          x.click();
          x.remove();
        }""")
        wait_until(b, "document.getElementById('globalPreviewError')?.textContent.includes('read-only')")
        assert "Nothing imported" in b.inner_text("#globalPreviewError")
        assert preseed_journal_snapshot(b) == before, "read-only tab wrote nothing"
        # Read-only tab cannot produce a complete global v2 export from an unconfirmed state.
        downloads = []
        b.on("download", lambda d: downloads.append(d))
        act(b, "global-export")
        wait_until(b, "document.getElementById('backupStatus').textContent.includes('Global export failed')")
        assert "No complete global backup was produced" in b.inner_text("#backupStatus")
        assert downloads == []
        b.close()
        assert not b.errors
        # The active tab can still confirm and completes its own import.
        act(a, "global-import-confirm")
        wait_until(a, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        reload(a)
        assert finance_saved(a)["attempts"] == FINANCE_FIXTURE["state"]["attempts"]
        assert python_saved(a) == PYTHON_FIXTURE["data"]
        assert atlas_saved(a)["state"]["doc"] == expected_atlas_doc()
        assert not a.errors
    finally:
        ctx_a.close()


def test_global_v2_review01_qa7_authentic_atlas_backup_restores_uncredited_and_rejects_mutated_plan(gb_browser, base_url, tmp_path):
    """REVIEW 01 JSP-PASS-001: an authentic QA7 native ATLAS backup embedded
    in global v2 restores its @2 attempt without durable credit, survives a
    double import, and an edited @2 scenario plan is refused before any write."""
    fixture = ACADEMY / "tests" / "fixtures" / "atlas-js" / "qa7-global-backup-v2.json"
    env = json.loads(fixture.read_text(encoding="utf-8"))
    ctx, page = new_page(gb_browser, base_url)
    try:
        open_backup(page)
        page.set_input_files("#globalImportFile", str(fixture))
        wait_until(page, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        preview = page.inner_text("#globalImportPreview")
        assert "Sections present: Finance & Analytics, Python workspace, ATLAS, Preferences." in preview
        assert "ATLAS: 3 new records to add (0 HTML/CSS drafts, 0 HTML/CSS revisions, 0 HTML/CSS attempts, 0 HTML/CSS help events, 3 JavaScript records to add (1 draft, 1 code revision, 1 evaluated attempt, 0 assistance events)); 0 already present; 0 conflicts (current kept)." in preview
        assert atlas_saved(page)["state"] is None, "global preview never writes"
        act(page, "global-import-confirm")
        wait_until(page, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        outcome = page.inner_text("#globalOutcome")
        assert "ATLAS: imported 3 new records" in outcome and "3 JavaScript records (1 draft, 1 code revision, 1 evaluated attempt, 0 assistance events)" in outcome
        reload(page)
        saved = atlas_saved(page)
        js = saved["state"]["doc"]["javascript"]
        assert len(js["attempts"]) == 1 and js["attempts"][0]["version"] == 2
        assert js["attempts"][0]["moduleVersion"] == "atlas-js-module2@2"
        assert js["attempts"][0]["evaluationRef"] == "atlas:atlas.js-order-engine@2"
        assert len(js["drafts"]) == 1 and sum(len(v) for v in js["revisions"].values()) == 1

        # Honest passport: @2 stay experimental history, never credited.
        act(page, "skill")
        wait_until(page, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
        for row in page.locator("#atlasPassport [data-atlas-skill]").all():
            assert row.get_attribute("data-atlas-evidence") == "none"
        assert page.locator("#atlasPassportHistory li").count() == 1
        assert page.locator("#atlasPassportNoProject").count() == 1
        experimental = page.inner_text("#atlasPassportExperimentalHistory")
        assert "1 saved attempt" in experimental and "atlas:atlas.js-order-engine@2" in experimental
        history_item = page.locator("#atlasPassportHistory li").first
        assert history_item.get_attribute("data-atlas-experimental-credit") == "false"
        assert history_item.get_attribute("data-atlas-durable-credit") is None

        # Double global import adds nothing and changes nothing.
        open_backup(page)
        before = atlas_saved(page)
        page.set_input_files("#globalImportFile", str(fixture))
        wait_until(page, "document.getElementById('globalImportPreview').textContent.includes('0 new records')")
        preview2 = page.inner_text("#globalImportPreview")
        assert "0 new records to add" in preview2 and "ATLAS: 0 new records to add" in preview2
        act(page, "global-import-confirm")
        wait_until(page, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        reload(page)
        assert atlas_saved(page) == before

        # Mutating a historical @2 scenario id inside global v2 is refused
        # during preview, before any write or confirm action.
        mutated = json.loads(json.dumps(env, ensure_ascii=False))
        mutated["sections"]["atlas"]["data"]["javascript"]["attempts"][0]["results"][0]["scenarioId"] = "invented-scenario-not-in-qa7"
        mutated_path = tmp_path / "qa7-global-mutated-scenario.json"
        mutated_path.write_text(json.dumps(mutated, ensure_ascii=False), encoding="utf-8")
        before_refusal = atlas_saved(page)
        open_backup(page)
        page.set_input_files("#globalImportFile", str(mutated_path))
        wait_until(page, "!!document.getElementById('globalPreviewError')")
        error = page.inner_text("#globalPreviewError")
        assert "Nothing imported" in error and "Invalid ATLAS section" in error
        assert "scenarioId invented-scenario-not-in-qa7 does not match expected scenario subtotal-empty" in error
        assert page.locator('[data-action="global-import-confirm"]').count() == 0
        assert atlas_saved(page) == before_refusal
        assert page.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
        assert page.errors == []
    finally:
        ctx.close()


def test_global_v2_dom_review01_authentic_v3_backup_restores_uncredited_and_rejects_mutations(gb_browser, base_url, tmp_path):
    """ATLAS JS DOM SKILL PASSPORT 01 / DOM PERSIST 01: an authentic @3
    Module 3 global v2 backup restores into a blank profile as experimental
    history without durable credit, survives a double import unchanged, and
    mutated historical results are refused before any write."""
    fixture = ACADEMY / "tests" / "fixtures" / "atlas-js" / "dom-v3-global-backup-v2.json"
    env = json.loads(fixture.read_text(encoding="utf-8"))
    ctx, page = new_page(gb_browser, base_url)
    try:
        open_backup(page)
        page.set_input_files("#globalImportFile", str(fixture))
        wait_until(page, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        preview = page.inner_text("#globalImportPreview")
        assert "Sections present: Finance & Analytics, Python workspace, ATLAS, Preferences." in preview
        assert "ATLAS: 5 new records to add" in preview
        assert "5 JavaScript records to add (0 drafts, 0 code revisions, 0 evaluated attempts, 0 assistance events), Module 3 local history: 5 new records (1 draft, 2 revisions, 1 evaluated attempt, 1 assistance event; saved locally; confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 experimental history never credited)" in preview
        assert atlas_saved(page)["state"] is None, "global preview never writes"
        act(page, "global-import-confirm")
        wait_until(page, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        outcome = page.inner_text("#globalOutcome")
        assert "ATLAS: imported 5 new records" in outcome
        assert "5 JavaScript records (0 drafts, 0 code revisions, 0 evaluated attempts, 0 assistance events), Module 3 local history: 1 evaluated attempt, 1 draft, 2 revisions and 1 assistance event (saved locally; confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 experimental history never credited)" in outcome
        reload(page)
        saved = atlas_saved(page)
        js = saved["state"]["doc"]["javascript"]
        assert js["version"] == 2 and len(js["attempts"]) == 0
        assert len(js["module3"]["attempts"]) == 1 and len(js["module3"]["assistanceEvents"]) == 1
        attempt = js["module3"]["attempts"][0]
        assert attempt["evaluationRef"] == "atlas:atlas.js-dom-updating@3"
        assert attempt["version"] == 3 and attempt["moduleVersion"] == "atlas-js-module3@3"
        assert attempt["policy"] == "atlas-js-module3-experimental@3"
        assert js["module3"]["assistanceEvents"][0]["durable"] is False

        # Honest passport: @3 stays experimental history, never credited.
        act(page, "skill")
        wait_until(page, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
        assert page.locator("#atlasPassport [data-atlas-skill]").count() == 24
        for row in page.locator("#atlasPassport [data-atlas-skill]").all():
            assert row.get_attribute("data-atlas-evidence") == "none"
        assert page.locator("#atlasPassportNoProject").count() == 1
        assert page.locator("#atlasPassportHistory li").count() == 1
        experimental = page.inner_text("#atlasPassportExperimentalHistory")
        assert "1 saved attempt" in experimental and "atlas:atlas.js-dom-updating@3" in experimental
        history_item = page.locator("#atlasPassportHistory li").first
        assert history_item.get_attribute("data-atlas-experimental-credit") == "false"
        assert history_item.get_attribute("data-atlas-durable-credit") is None
        assert "Experimental referential (Module 3)" in history_item.inner_text()
        credit = page.evaluate("""async (d) => {
          const c = await import('/atlas/contract.mjs');
          return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
        }""", saved["state"]["doc"])
        assert credit["credited"] == {}
        assert credit["evidence"]["totals"]["skillsCredited"] == 0
        assert credit["evidence"]["totals"]["experimental"] == 1
        assert credit["evidence"]["experimental"][0]["evaluationRef"] == "atlas:atlas.js-dom-updating@3"
        assert credit["evidence"]["experimental"][0]["durable"] is False

        # Double global import adds nothing and changes nothing.
        open_backup(page)
        before = atlas_saved(page)
        page.set_input_files("#globalImportFile", str(fixture))
        wait_until(page, "document.getElementById('globalImportPreview').textContent.includes('0 new records')")
        preview2 = page.inner_text("#globalImportPreview")
        assert "0 new records to add" in preview2 and "ATLAS: 0 new records to add" in preview2
        act(page, "global-import-confirm")
        wait_until(page, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        reload(page)
        assert atlas_saved(page) == before

        # Mutating the historical @3 scenario id is refused before any write.
        mutated = json.loads(json.dumps(env, ensure_ascii=False))
        mutated["sections"]["atlas"]["data"]["javascript"]["module3"]["attempts"][0]["results"][0]["scenarioId"] = "invented-scenario-not-in-v3"
        mutated_path = tmp_path / "dom-v3-global-mutated-scenario.json"
        mutated_path.write_text(json.dumps(mutated, ensure_ascii=False), encoding="utf-8")
        before_refusal = atlas_saved(page)
        open_backup(page)
        page.set_input_files("#globalImportFile", str(mutated_path))
        wait_until(page, "!!document.getElementById('globalPreviewError')")
        error = page.inner_text("#globalPreviewError")
        assert "Nothing imported" in error and "Invalid ATLAS section" in error
        assert "scenarioId invented-scenario-not-in-v3 does not match expected scenario" in error
        assert page.locator('[data-action="global-import-confirm"]').count() == 0
        assert atlas_saved(page) == before_refusal
        assert page.evaluate("localStorage.getItem('skilltrail.academy.global-import.journal')") is None
        assert page.errors == []
    finally:
        ctx.close()


def test_global_v2_dom_review01_jsdom_pass_001_authentic_v4_backup_restores_without_false_credit(gb_browser, base_url, tmp_path):
    """JSDOM-PASS-001: an authentic @4 Module 3 global backup restores its
    stored attempt and assistance intact, cannot project the false
    web.js-dom-select.apply credit, clearly requests a new @5 evaluation,
    and stays idempotent on double import."""
    fixture = ACADEMY / "tests" / "fixtures" / "atlas-js" / "dom-v4-global-backup-v2.json"
    ctx, page = new_page(gb_browser, base_url)
    try:
        open_backup(page)
        page.set_input_files("#globalImportFile", str(fixture))
        wait_until(page, "document.getElementById('globalImportPreview').textContent.includes('global backup v2')")
        preview = page.inner_text("#globalImportPreview")
        assert "ATLAS: 3 new records to add" in preview
        assert "Module 3 local history: 3 new records (1 draft, 1 revision, 1 evaluated attempt, 0 assistance events; saved locally; confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 experimental history never credited)" in preview
        assert atlas_saved(page)["state"] is None
        act(page, "global-import-confirm")
        wait_until(page, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        outcome = page.inner_text("#globalOutcome")
        assert "ATLAS: imported 3 new records" in outcome
        assert "Module 3 local history: 1 evaluated attempt, 1 draft, 1 revision and 0 assistance events (saved locally; confirmed @5 attempts can credit local skills; historical @4 readable under JSDOM-PASS-001 eligibility; @1/@2/@3 experimental history never credited)" in outcome
        reload(page)
        saved = atlas_saved(page)
        js = saved["state"]["doc"]["javascript"]
        assert len(js["attempts"]) == 0 and len(js["module3"]["attempts"]) == 1
        attempt = js["module3"]["attempts"][0]
        assert attempt["version"] == 4 and attempt["evaluationRef"] == "atlas:atlas.js-dom-interactive-cart@4"
        assert attempt["moduleVersion"] == "atlas-js-module3@4" and attempt["policy"] == "atlas-js-module3-durable@4"
        assert attempt["skills"] and any(skill["id"] == "web.js-dom-select.apply" and skill["status"] == "demonstrated" for skill in attempt["skills"])
        attempt_snapshot = json.dumps(attempt, ensure_ascii=False, sort_keys=True)
        credit = page.evaluate("""async (d) => {
          const c = await import('/atlas/contract.mjs');
          return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
        }""", saved["state"]["doc"])
        assert credit["credited"] == {}
        assert credit["evidence"]["totals"]["skillsCredited"] == 0
        assert credit["evidence"]["experimental"] == []
        row = credit["evidence"]["attempts"][0]
        assert row["version"] == 4 and row["durable"] is True and row["experimental"] is False
        assert row["creditedSkills"] == []
        assert row["historicalIneligibleSkills"] == ["web.js-dom-select.apply"]
        assert row["needsReevaluation"] == ["web.js-dom-select.apply"]
        assert row["historicalIneligibleReasons"]["web.js-dom-select.apply"] == "jsdom-pass-001-reevaluation-required"

        act(page, "skill")
        wait_until(page, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
        assert page.locator("#atlasPassport [data-atlas-skill]").count() == 24
        select_row = page.locator('[data-atlas-skill="web.js-dom-select.apply"]')
        assert select_row.get_attribute("data-atlas-evidence") == "not-yet"
        project_row = page.locator("#atlasPassportProjectsTable tbody tr").first
        project_text = project_row.inner_text()
        assert "Harbor & Pine interactive cart" in project_text and "No skill credited" in project_text
        assert "New @5 evaluation required:" in project_text and "web.js-dom-select.apply" in project_text
        history_row = page.locator('#atlasPassportHistory li[data-atlas-attempt="dom-v4-jsdom-pass-001-noop-seed0"]')
        assert history_row.count() == 1
        assert history_row.get_attribute("data-atlas-reevaluation") == "web.js-dom-select.apply"
        history_text = history_row.inner_text()
        assert "New @5 evaluation required for web.js-dom-select.apply" in history_text
        assert "JSDOM-PASS-001 historical @4 eligibility" in history_text
        assert "Skills credited:" not in history_text
        assert "atlas:atlas.js-dom-interactive-cart@4" in history_text

        open_backup(page)
        before = atlas_saved(page)
        page.set_input_files("#globalImportFile", str(fixture))
        wait_until(page, "document.getElementById('globalImportPreview').textContent.includes('0 new records')")
        preview2 = page.inner_text("#globalImportPreview")
        assert "0 new records to add" in preview2 and "ATLAS: 0 new records to add" in preview2
        act(page, "global-import-confirm")
        wait_until(page, "document.getElementById('globalOutcome') && document.getElementById('globalOutcome').textContent.includes('Global import complete.')")
        reload(page)
        after = atlas_saved(page)
        assert after == before
        assert json.dumps(after["state"]["doc"]["javascript"]["module3"]["attempts"][0], ensure_ascii=False, sort_keys=True) == attempt_snapshot
        assert page.errors == []
    finally:
        ctx.close()
