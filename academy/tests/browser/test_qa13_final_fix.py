"""QA13 independent final fix 01: summary validation/status, session drafts,
Python consistency and the D-362 display-only correction in real browsers."""
import json
import pathlib
import time

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, wait_until  # noqa: F401

FIXTURES = pathlib.Path(__file__).resolve().parents[1] / "fixtures" / "recovery"
PY_FIXTURE = json.loads((FIXTURES / "python-workspace-v2.json").read_text(encoding="utf-8"))["data"]
PY_HEAD = next(r["code"] for r in PY_FIXTURE["exercises"]["py0.ctr"]["revisions"] if r["id"] == PY_FIXTURE["exercises"]["py0.ctr"]["head"])
T0 = "2027-01-10T10:00:00.000Z"


def _seed_atlas(page, state_text, meta=None, rev=1):
    page.evaluate(
        """async ([stateText, meta, rev]) => {
          await new Promise((ok, ko) => {
            const req = indexedDB.open('skilltrail-atlas', 1);
            req.onupgradeneeded = () => req.result.createObjectStore('kv');
            req.onsuccess = () => {
              const db = req.result;
              const tx = db.transaction('kv', 'readwrite');
              tx.objectStore('kv').put({ text: stateText, rev }, 'state');
              if (meta) tx.objectStore('kv').put(meta, 'meta');
              tx.oncomplete = () => { db.close(); ok(); };
              tx.onerror = () => { db.close(); ko(tx.error); };
            };
            req.onerror = () => ko(req.error);
          });
        }""",
        [state_text, meta, rev],
    )


def _meta(rev=1):
    return {"schema": "skilltrail.atlas", "version": 2, "rev": rev, "createdAt": T0, "updatedAt": T0}


def _seed_python(page, data):
    page.evaluate(
        """async ([text]) => {
          await new Promise((ok, ko) => {
            const req = indexedDB.open('skilltrail-python', 1);
            req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); };
            req.onsuccess = () => {
              const db = req.result;
              const tx = db.transaction('kv', 'readwrite');
              tx.objectStore('kv').put({ text, rev: 1 }, 'state');
              tx.objectStore('kv').put({ verified: true, verifiedAt: '2027-01-10T10:00:00.000Z' }, 'meta');
              tx.oncomplete = () => { db.close(); ok(); };
              tx.onerror = () => { db.close(); ko(tx.error); };
            };
            req.onerror = () => ko(req.error);
          });
        }""",
        [json.dumps(data)],
    )


def _reload_today(page):
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#nav button")
    wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'", timeout=15000)


def _save_state(page):
    wait_until(page, "['saved','notsaved','storage-error','readonly','read-only','loading','saving'].includes(document.getElementById('saveIndicator')?.dataset.saveState)", timeout=15000)
    return page.get_attribute("#saveIndicator", "data-save-state")


def _valid_state(extra=None):
    state = {
        "schema": "skilltrail.atlas", "version": 2, "attempts": [], "helpEvents": [], "drafts": {}, "revisions": {},
        "javascript": {
            "schema": "skilltrail.atlas.javascript", "version": 2, "drafts": {}, "revisions": {}, "attempts": [],
            "assistanceEvents": [], "preferences": {"lastActivityId": None, "lastScope": "module2"},
            "module3": {
                "schema": "skilltrail.atlas.javascript.module3", "version": 1, "drafts": {}, "revisions": {},
                "attempts": [], "assistanceEvents": [], "preferences": {"lastActivityId": None},
            },
        },
    }
    if extra:
        extra(state)
    return json.dumps(state)


def test_invalid_atlas_state_is_storage_error_not_saved(js_browser, js_origins):
    cases = []
    cases.append(("future-js", _valid_state(lambda s: s["javascript"].__setitem__("version", 999))))
    cases.append(("incomplete-attempt", _valid_state(lambda s: s["attempts"].append({
        "id": "bad-attempt", "activityId": "atlas.html-document", "version": 1, "at": T0, "passed": True,
    }))))
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        for name, text in cases:
            _seed_atlas(page, text, _meta(1), 1)
            _reload_today(page)
            state = _save_state(page)
            assert state in ("storage-error", "notsaved", "loading"), (name, state)
            wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'storage-error'", timeout=15000)
            assert page.locator("#todayIssues li[data-today-issue='atlas:error']").count() == 1, name
            assert page.evaluate("indexedDB") is not None
            stored = page.evaluate("""() => new Promise((ok) => {
              const req = indexedDB.open('skilltrail-atlas', 1);
              req.onsuccess = () => {
                const db = req.result, q = db.transaction('kv', 'readonly').objectStore('kv').get('state');
                q.onsuccess = () => { db.close(); ok(q.result?.text ?? null); };
              };
            })""")
            assert stored == text, "the invalid saved document is left byte-identical"
            assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_session_drafts_are_unconfirmed_and_kept(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'", timeout=15000)
        assert _save_state(page) == "saved"
        drafts = {
            "skilltrail.atlas.draft": json.dumps({"atlas.html-document": {"html": "<h1>Tab</h1>", "css": "h1{}", "at": T0, "seq": 1}}),
            "skilltrail.atlas.js.draft": json.dumps({"atlas.js-variables-types": {"code": "const tab = 1;", "at": T0, "seq": 1}}),
            "skilltrail.atlas.forms.drafts": json.dumps({"atlas.forms-reading": "const tab = 2;"}),
        }
        page.evaluate("(d) => { for (const [k, v] of Object.entries(d)) sessionStorage.setItem(k, v); }", drafts)
        _reload_today(page)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", timeout=15000)
        assert "saved" != page.get_attribute("#saveIndicator", "data-save-state")
        for key in ("atlas", "atlas-js", "atlas-forms"):
            assert page.locator(f"#todayUnconfirmed li[data-today-unconfirmed='{key}']").count() == 1, key
        for key, value in drafts.items():
            assert page.evaluate("(k) => sessionStorage.getItem(k)", key) == value, key
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_python_covered_and_uncovered_session_drafts(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'", timeout=15000)
        _seed_python(page, PY_FIXTURE)
        page.evaluate("t => sessionStorage.setItem('skilltrail.python.draft', JSON.stringify({ exercise: 'py0.ctr', text: t }))", PY_HEAD)
        _reload_today(page)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", timeout=15000)
        assert page.locator("#todayUnconfirmed li[data-today-unconfirmed='python']").count() == 0
        assert page.evaluate("JSON.parse(sessionStorage.getItem('skilltrail.python.draft')).text") == PY_HEAD
        newer = PY_HEAD + "\n# newer tab draft\n"
        page.evaluate("t => sessionStorage.setItem('skilltrail.python.draft', JSON.stringify({ exercise: 'py0.ctr', text: t }))", newer)
        _reload_today(page)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", timeout=15000)
        assert page.locator("#todayUnconfirmed li[data-today-unconfirmed='python']").count() == 1
        assert page.evaluate("JSON.parse(sessionStorage.getItem('skilltrail.python.draft')).text") == newer
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_atlas_indexeddb_read_remains_unconfirmed_while_loading(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        ctx.add_init_script("""(() => {
          const proto = IDBFactory.prototype;
          const open = proto.open;
          proto.open = function(name, ...args) {
            const req = open.call(this, name, ...args);
            if (name !== 'skilltrail-atlas') return req;
            return new Proxy(req, {
              get(target, prop) {
                const value = Reflect.get(target, prop, target);
                return typeof value === 'function' ? value.bind(target) : value;
              },
              set(target, prop, value) {
                if (prop === 'onsuccess' || prop === 'onerror') {
                  target[prop] = (event) => setTimeout(() => value.call(target, event), 700);
                  return true;
                }
                target[prop] = value;
                return true;
              },
            });
          };
        })();""")
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        time.sleep(0.2)
        assert _save_state(page) != "saved", "ATLAS read still pending must not be confirmed saved"
        _reload_today(page)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", timeout=15000)
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_editorial_split_task_is_rendered(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        act(page, "lab")
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        page.wait_for_selector('[data-action="atlas-open-atlas.html-document"]')
        page.evaluate("""() => document.querySelector('[data-action="atlas-forms-open-atlas.forms-measure-split"]').click()""")
        page.wait_for_selector("#formsBrief")
        text = page.inner_text("#formsBrief ol")
        assert 'calls record("ordered", { version: … })' in text
        assert 'records("ordered"' not in text
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_learn_python_lab_row_waits_until_runtime_ready(js_browser, js_origins):
    """QA13 on-demand loading race: while python/ui.mjs is still loading, the
    Learn page must show a busy row instead of a clickable lab row; once the
    row appears, opening it renders the real workspace synchronously."""
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/")
        held = []
        page.route("**/python/ui.mjs", lambda route: held.append(route))
        act(page, "lab")
        page.wait_for_selector("#learn")
        for _ in range(100):
            if held:
                break
            page.wait_for_timeout(20)
        assert held, "the Python UI file should be requested when Learn shows its lab row"
        assert page.locator('[data-loading-lab="python"]').count() == 1, "Learn shows a busy Python row while its UI loads"
        assert page.locator('[data-action^="lab-"]', has_text="Python Workspace").count() == 0, "no clickable Python row before the runtime is ready"
        page.locator("#all-labs [data-action^='lab-']", has_text="SEO & GEO").click()
        page.wait_for_selector("#labNote:not([hidden])")
        assert "SEO & GEO is planned." in page.inner_text("#labNote")
        held[0].continue_()
        row = page.locator('[data-action^="lab-"]', has_text="Python Workspace").first
        row.wait_for(timeout=15000)
        assert "SEO & GEO is planned." in page.inner_text("#labNote"), "showing the ready row must not redraw the Learn page"
        row.click()
        assert page.locator("#pyImport").count() == 1, "the full Python workspace opens ready, with no extra wait"
        assert page.locator('[data-action="py-open-py0.ctr"]').count() == 1
        assert page.errors == [], page.errors
    finally:
        for route in held:
            try:
                route.abort()
            except Exception:
                pass
        ctx.close()
