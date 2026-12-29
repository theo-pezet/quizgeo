"""QA13-RETRY-01/02 (review 02): protect unsaved Finance/tableur work before the
automatic reload of a failed on-demand lab, and never apply a late retry
success after the learner navigated or a newer request replaced it.

Runs in Chromium by default; set PY_BROWSERS=firefox,webkit to run the same
tests on the other engines (CI atlas lessons jobs run this file on all three).
"""
import json
import pathlib

import pytest

from conftest import act, r2
from test_atlas_js import _make_page, js_browser, js_origins, wait_until

LABS = {
    "python": {
        "label": "Python Workspace",
        "static": "**/python/content/index.mjs",
        "entry": "**/python/ui.mjs",
        "action": "py-open-py0.first-print",
        "lab_ready": "#pyImport",
        "exercise_ready": "#pyWorkspace",
        "exercise_other": "#formsBrief",
    },
    "atlas": {
        "label": "ATLAS",
        "static": "**/atlas/forms-curriculum.mjs",
        "entry": "**/atlas/ui.mjs",
        "action": "atlas-forms-open-atlas.forms-start-title",
        "lab_ready": '[data-action="atlas-open-atlas.html-document"]',
        "exercise_ready": "#formsBrief",
        "exercise_other": "#pyWorkspace",
    },
}
LAB_IDS = list(LABS)


def _open_page(ctx, url):
    ctx.add_init_script("""(() => {
      window.__qaBootRej = [];
      addEventListener('unhandledrejection', (e) => { window.__qaBootRej.push(String((e.reason && (e.reason.stack || e.reason.message || e.reason)) || e.reason)); });
      addEventListener('error', (e) => { if (e.target && e.target.tagName === 'SCRIPT') window.__qaBootRej.push('SCRIPT ' + e.target.src); }, true);
    })();""")
    last = None
    for _ in range(3):
        try:
            return _make_page(ctx, url)
        except AssertionError as exc:
            detail = None
            try:
                detail = ctx.pages[-1].evaluate("window.__qaBootRej")
            except Exception as inner:
                detail = f"unavailable: {inner}"
            last = f"{exc}; bootRejections={detail}"
            for old in list(ctx.pages):
                try:
                    old.close()
                except Exception:
                    pass
    raise AssertionError(last)


def _fresh(js_browser, js_origins, blocks=(), init_script=None):
    ctx = js_browser.new_context(accept_downloads=True)
    if init_script:
        ctx.add_init_script(init_script)
    for pattern in blocks:
        ctx.route(pattern, lambda route: route.abort())
    page = _open_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    page.evaluate("window.__qaNoReload = 'kept'")
    return ctx, page


def _open_finance_train(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="Finance").first.click()
    act(page, "l-chapter-acquisition")
    act(page, "l-lesson-acq.cac")
    act(page, "mode-train")
    page.wait_for_selector("#answers")


def _submit_first_training_case(page):
    d = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))["pending"]["train"]["snapshot"]
    answer = f"{r2(d['adSpend'] / d['newCustomers']):.2f}"
    page.locator('#answers input[name="paidMediaCAC"]').fill(answer)
    page.locator("#answers button.primary").click()
    page.wait_for_selector("#review")


def _prepare_finance_draft(page):
    """Submit one real case, move to the next one and type an unsent answer."""
    _open_finance_train(page)
    _submit_first_training_case(page)
    page.locator('[data-action="next"]').click()
    page.wait_for_selector("#answers")
    field = page.locator('#answers input[name="paidMediaCAC"]')
    field.fill("123.75")
    wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'")
    assert field.input_value() == "123.75"
    state = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
    assert len(state["attempts"]) == 1
    return state


def _trigger_lab_error_from_learn(page, lab):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text=LABS[lab]["label"]).first.click()
    page.wait_for_selector("#labLoadError")


def _retry_button(page, lab):
    return page.locator(f"#labLoadError [data-action='retry-load-lab-{lab}']")


def _arm_static_failure(ctx, page, pattern):
    """Fail the next dependency request if the engine retries it (Firefox),
    and stop failing as soon as a reload navigation starts. Chromium/WebKit
    keep the failed module in the document module map, so the retry fails
    without a new request and the reload succeeds after the arm is disarmed."""
    state = {"arm": True}

    def on_nav(frame):
        if frame == page.main_frame:
            state["arm"] = False

    page.on("framenavigated", on_nav)

    def handler(route):
        if state["arm"]:
            state["arm"] = False
            route.abort()
        else:
            route.continue_()

    ctx.route(pattern, handler)
    return state


def _wait_until_held(held, page, count=1, timeout_ms=15000):
    waited = 0
    while len(held) < count and waited < timeout_ms:
        page.wait_for_timeout(40)
        waited += 40
    assert len(held) >= count, f"expected {count} held request(s), got {len(held)}"


def _back_to_finance_train(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="Finance").first.click()
    act(page, "l-chapter-acquisition")
    act(page, "l-lesson-acq.cac")
    act(page, "mode-train")
    page.wait_for_selector("#answers")


@pytest.mark.parametrize("lab", LAB_IDS)
def test_finance_draft_is_kept_when_static_lab_retry_needs_reload(js_browser, js_origins, lab):
    spec = LABS[lab]
    ctx, page = _fresh(js_browser, js_origins, blocks=[spec["static"]])
    try:
        before = _prepare_finance_draft(page)
        _trigger_lab_error_from_learn(page, lab)
        ctx.unroute(spec["static"])
        _arm_static_failure(ctx, page, spec["static"])
        _retry_button(page, lab).click()
        page.wait_for_selector("#labRetryKeptWork")
        assert page.evaluate("window.__qaNoReload") == "kept", "no reload while Finance work is unsaved"
        assert page.locator("#labLoadError").count() == 1
        notice = page.inner_text("#labRetryKeptWork").lower()
        assert "not confirmed saved" in notice or "unsaved" in notice
        assert "reload" in notice
        assert page.locator(spec["lab_ready"] + ", " + spec["exercise_other"]).count() == 0
        assert page.evaluate("sessionStorage.getItem('skilltrail.academy.lab-retry')") is None
        page.locator("#labRetryKeptWork [data-action='retry-keep-work']").click()
        page.wait_for_selector('#answers input[name="paidMediaCAC"]')
        assert page.input_value('#answers input[name="paidMediaCAC"]') == "123.75"
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'")
        after = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
        assert after == before, "saved answers, progression and pending case are unchanged"
        assert len(after["attempts"]) == 1
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_spreadsheet_draft_is_kept_when_static_lab_retry_needs_reload(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins, blocks=[LABS["python"]["static"]])
    try:
        act(page, "lab")
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Finance").first.click()
        act(page, "l-chapter-business")
        act(page, "l-lesson-fin.sheet")
        act(page, "l-tab-practice")
        cell = page.locator('#item input[name="D2"]')
        cell.fill("=(B2-C2)/B2*100")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'")
        before = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
        _trigger_lab_error_from_learn(page, "python")
        ctx.unroute(LABS["python"]["static"])
        _arm_static_failure(ctx, page, LABS["python"]["static"])
        _retry_button(page, "python").click()
        page.wait_for_selector("#labRetryKeptWork")
        assert page.evaluate("window.__qaNoReload") == "kept"
        assert page.evaluate("sessionStorage.getItem('skilltrail.academy.lab-retry')") is None
        page.locator("#labRetryKeptWork [data-action='retry-keep-work']").click()
        page.wait_for_selector('#item input[name="D2"]')
        assert page.input_value('#item input[name="D2"]') == "=(B2-C2)/B2*100"
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'")
        assert json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')")) == before
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_retry_with_dependency_still_unavailable_keeps_draft(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins, blocks=[LABS["python"]["static"]])
    try:
        _prepare_finance_draft(page)
        _trigger_lab_error_from_learn(page, "python")
        _retry_button(page, "python").click()  # route stays blocked on purpose
        page.wait_for_selector("#labRetryKeptWork")
        assert page.evaluate("window.__qaNoReload") == "kept"
        assert page.evaluate("sessionStorage.getItem('skilltrail.academy.lab-retry')") is None
        page.locator("#labRetryKeptWork [data-action='retry-keep-work']").click()
        page.wait_for_selector('#answers input[name="paidMediaCAC"]')
        assert page.input_value('#answers input[name="paidMediaCAC"]') == "123.75"
        assert page.errors == [], page.errors
    finally:
        ctx.close()


@pytest.mark.parametrize("lab", LAB_IDS)
def test_entry_file_retry_succeeds_without_reload_and_keeps_draft(js_browser, js_origins, lab):
    spec = LABS[lab]
    entry_pattern = spec["entry"] + "*"
    ctx, page = _fresh(js_browser, js_origins, blocks=[entry_pattern])
    try:
        _prepare_finance_draft(page)
        _trigger_lab_error_from_learn(page, lab)
        ctx.unroute(entry_pattern)
        _retry_button(page, lab).click()
        page.wait_for_selector(spec["lab_ready"], state="attached")
        assert page.evaluate("window.__qaNoReload") == "kept", "a working retry never reloads the page"
        assert page.locator("#labRetryKeptWork").count() == 0
        _back_to_finance_train(page)
        assert page.input_value('#answers input[name="paidMediaCAC"]') == "123.75"
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'")
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def _storage_failure_script(mode):
    throw = "throw new DOMException('Session storage refused', 'QuotaExceededError');" if mode == "set-throws" else ""
    bad_get = "return 'not-json';" if mode == "get-mismatch" else ""
    return f"""(() => {{
      const origGet = Storage.prototype.getItem;
      const origSet = Storage.prototype.setItem;
      window.__qaOriginalGet = (key) => origGet.call(window.sessionStorage, key);
      Storage.prototype.setItem = function (key, value) {{
        if (this === window.sessionStorage && key === 'skilltrail.academy.lab-retry') {{ {throw} }}
        return origSet.call(this, key, value);
      }};
      Storage.prototype.getItem = function (key) {{
        if (this === window.sessionStorage && key === 'skilltrail.academy.lab-retry') {{ {bad_get} }}
        return origGet.call(this, key);
      }};
    }})();"""


@pytest.mark.parametrize("mode", ["set-throws", "get-mismatch"])
def test_resume_intent_failure_never_reloads_or_loops(js_browser, js_origins, mode):
    ctx, page = _fresh(
        js_browser,
        js_origins,
        blocks=[LABS["python"]["static"]],
        init_script=_storage_failure_script(mode),
    )
    try:
        page.locator('[data-action="py-open-py0.first-print"]').click()
        page.wait_for_selector("#labLoadError")
        ctx.unroute(LABS["python"]["static"])
        _arm_static_failure(ctx, page, LABS["python"]["static"])
        _retry_button(page, "python").click()
        page.wait_for_selector("#labRetryStorageError")
        assert page.evaluate("window.__qaNoReload") == "kept", "without a persisted intent there is no reload"
        message = page.inner_text("#labRetryStorageError").lower()
        assert "reload" in message and ("could not" in message or "unavailable" in message)
        assert "guaranteed" not in message
        assert page.locator("#labLoadError").count() == 1
        assert page.locator(LABS["python"]["lab_ready"]).count() == 0
        assert page.evaluate("window.__qaOriginalGet('skilltrail.academy.lab-retry')") is None
        # Pressing Try again does not start a reload loop either; an engine that
        # can now load the lab directly may open it, otherwise the message stays.
        _retry_button(page, "python").click()
        page.wait_for_timeout(400)
        assert page.evaluate("window.__qaNoReload") == "kept"
        assert page.locator("#labRetryStorageError").count() == 1 or page.locator("#pyWorkspace").count() == 1
        assert page.evaluate("window.__qaOriginalGet('skilltrail.academy.lab-retry')") is None
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def _arm_lab_entry(js_browser, js_origins, lab):
    spec = LABS[lab]
    ctx = js_browser.new_context(accept_downloads=True)
    page = _open_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    held = []
    seen = []

    def handler(route):
        seen.append(route.request.url)
        if len(seen) == 1:
            route.abort()
        else:
            held.append(route)

    page.route(spec["entry"] + "*", handler)
    page.locator(f'[data-action="{spec["action"]}"]').click()
    page.wait_for_selector("#labLoadError")
    _retry_button(page, lab).click()
    _wait_until_held(held, page)
    return ctx, page, held


@pytest.mark.parametrize("lab", LAB_IDS)
def test_stale_retry_success_keeps_later_settings_page(js_browser, js_origins, lab):
    spec = LABS[lab]
    ctx, page, held = _arm_lab_entry(js_browser, js_origins, lab)
    try:
        page.locator('#nav [data-nav="settings"]').first.click()
        wait_until(page, "document.querySelector('#main h1')?.textContent.trim() === 'Settings'")
        focus_before = page.evaluate("document.activeElement?.tagName + '|' + document.activeElement?.textContent?.trim()")
        held[0].continue_()
        try:
            page.wait_for_load_state("networkidle", timeout=5000)
        except Exception:
            pass
        page.wait_for_timeout(600)
        assert page.locator("#main h1").first.inner_text().strip() == "Settings"
        assert page.evaluate("document.activeElement?.tagName + '|' + document.activeElement?.textContent?.trim()") == focus_before
        assert page.locator(spec["exercise_ready"] + ", " + spec["exercise_other"]).count() == 0
        assert page.errors == [], page.errors
    finally:
        ctx.close()


@pytest.mark.parametrize("lab", LAB_IDS)
def test_stale_retry_success_after_departure_and_return_to_same_page(js_browser, js_origins, lab):
    spec = LABS[lab]
    ctx, page, held = _arm_lab_entry(js_browser, js_origins, lab)
    try:
        page.locator('#nav [data-nav="settings"]').first.click()
        wait_until(page, "document.querySelector('#main h1')?.textContent.trim() === 'Settings'")
        page.locator('#nav [data-nav="today"]').first.click()
        page.wait_for_selector("#today")
        held[0].continue_()
        try:
            page.wait_for_load_state("networkidle", timeout=5000)
        except Exception:
            pass
        page.wait_for_timeout(600)
        assert page.locator("#today").count() == 1, "leaving then returning to Today keeps Today"
        assert page.locator(spec["exercise_ready"] + ", " + spec["exercise_other"]).count() == 0
        assert page.errors == [], page.errors
    finally:
        ctx.close()


@pytest.mark.parametrize("lab", LAB_IDS)
def test_stale_session_intent_action_does_not_run_after_navigation(js_browser, js_origins, lab):
    spec = LABS[lab]
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        ctx.route(spec["static"], lambda route: route.abort())
        page = _open_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.locator(f'[data-action="{spec["action"]}"]').click()
        page.wait_for_selector("#labLoadError")
        ctx.unroute(spec["static"])
        _arm_static_failure(ctx, page, spec["static"])
        held = []

        def hold_script(route):
            url = route.request.url
            if "retry=1" in url or route.request.resource_type != "script":
                route.continue_()
            else:
                held.append(route)

        page.route(spec["entry"] + "*", hold_script)
        _retry_button(page, lab).click()
        _wait_until_held(held, page, timeout_ms=20000)
        wait_until(page, "document.getElementById('nav') !== null")
        page.locator('#nav [data-nav="settings"]').first.click()
        wait_until(page, "document.querySelector('#main h1')?.textContent.trim() === 'Settings'")
        focus_before = page.evaluate("document.activeElement?.tagName + '|' + document.activeElement?.textContent?.trim()")
        held[0].continue_()
        try:
            page.wait_for_load_state("networkidle", timeout=5000)
        except Exception:
            pass
        page.wait_for_timeout(600)
        assert page.locator("#main h1").first.inner_text().strip() == "Settings"
        assert page.evaluate("document.activeElement?.tagName + '|' + document.activeElement?.textContent?.trim()") == focus_before
        assert page.locator(spec["exercise_ready"] + ", " + spec["exercise_other"]).count() == 0
        assert page.evaluate("sessionStorage.getItem('skilltrail.academy.lab-retry')") is None
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_double_retry_click_writes_one_intent_and_runs_action_once(js_browser, js_origins):
    init = """(() => {
      const origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.sessionStorage && key === 'skilltrail.academy.lab-retry') {
          try { localStorage.setItem('__qaIntentWrites', String(Number(localStorage.getItem('__qaIntentWrites') || '0') + 1)); } catch {}
        }
        return origSet.call(this, key, value);
      };
    })();"""
    ctx, page = _fresh(js_browser, js_origins, blocks=[LABS["python"]["static"]], init_script=init)
    try:
        page.locator('[data-action="py-open-py0.first-print"]').click()
        page.wait_for_selector("#labLoadError")
        ctx.unroute(LABS["python"]["static"])
        page.evaluate("""() => {
          const button = document.querySelector("#labLoadError [data-action='retry-load-lab-python']");
          button.click();
          button.click();
        }""")
        wait_until(page, "!document.getElementById('labLoadError') && document.getElementById('pyWorkspace') !== null", timeout=20000)
        assert page.locator("#pyWorkspace").count() == 1
        assert page.evaluate("localStorage.getItem('__qaIntentWrites')") in (None, "1"), "at most one resume marker is written for a double click"
        assert page.evaluate("sessionStorage.getItem('skilltrail.academy.lab-retry')") is None
        assert page.errors == [], page.errors
    finally:
        ctx.close()


GLOBAL_FIXTURE = pathlib.Path(__file__).resolve().parents[1] / "fixtures" / "atlas-js" / "qa7-global-backup-v2.json"


def test_global_import_preview_blocks_reload_and_is_preserved(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins, blocks=[LABS["python"]["static"]])
    try:
        act(page, "backup")
        page.wait_for_selector("#globalImportFile", state="attached")
        page.set_input_files("#globalImportFile", str(GLOBAL_FIXTURE))
        wait_until(page, "document.querySelector('#globalImportPreview [data-action=\"global-import-confirm\"]') !== null")
        preview_before = page.inner_text("#globalImportPreview")
        assert "Import" in preview_before
        page.locator('#nav [data-nav="today"]').first.click()
        page.wait_for_selector("#today")
        page.locator('[data-action="py-open-py0.first-print"]').click()
        page.wait_for_selector("#labLoadError")
        ctx.unroute(LABS["python"]["static"])
        _arm_static_failure(ctx, page, LABS["python"]["static"])
        _retry_button(page, "python").click()
        page.wait_for_selector("#labRetryKeptWork")
        assert page.evaluate("window.__qaNoReload") == "kept"
        assert page.evaluate("sessionStorage.getItem('skilltrail.academy.lab-retry')") is None
        page.locator("#labRetryKeptWork [data-action='retry-keep-work']").click()
        page.wait_for_selector("#globalImportPreview [data-action='global-import-confirm']")
        assert page.inner_text("#globalImportPreview") == preview_before
        assert page.evaluate("window.__qaNoReload") == "kept"
        assert page.errors == [], page.errors
    finally:
        ctx.close()


def test_initial_load_failure_after_navigation_does_not_hijack_page(js_browser, js_origins):
    spec = LABS["python"]
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _open_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        held = []

        def hold(route):
            held.append(route)

        page.route(spec["entry"] + "*", hold)
        page.locator(f'[data-action="{spec["action"]}"]').click()
        _wait_until_held(held, page)
        page.locator('#nav [data-nav="settings"]').first.click()
        wait_until(page, "document.querySelector('#main h1')?.textContent.trim() === 'Settings'")
        focus_before = page.evaluate("document.activeElement?.tagName + '|' + document.activeElement?.textContent?.trim()")
        held[0].abort()
        try:
            page.wait_for_load_state("networkidle", timeout=5000)
        except Exception:
            pass
        page.wait_for_timeout(500)
        assert page.locator("#main h1").first.inner_text().strip() == "Settings"
        assert page.evaluate("document.activeElement?.tagName + '|' + document.activeElement?.textContent?.trim()") == focus_before
        assert page.locator("#labLoadError").count() == 0
        assert page.errors == [], page.errors
    finally:
        ctx.close()


@pytest.mark.parametrize("reject_draft", [False, True])
def test_readonly_atlas_draft_blocks_python_reload(js_browser, js_origins, reject_draft):
    # Use the same context to hold the write lock in the first tab. Even if
    # a big draft cannot fit, a much smaller resume marker could still fit.
    spec = LABS["python"]
    ctx, writer = _fresh(js_browser, js_origins, blocks=[spec["static"]])
    try:
        if reject_draft:
            ctx.add_init_script("""(() => {
              const set = Storage.prototype.setItem;
              Storage.prototype.setItem = function(key, value) {
                if (this === sessionStorage && key === "skilltrail.atlas.draft") {
                  window.__draftRefused = true;
                  throw new DOMException("Full", "QuotaExceededError");
                }
                return set.call(this, key, value);
              };
            })()""")
        page = _make_page(ctx, writer.url)
        assert "Another tab" in page.inner_text("#warning")
        page.evaluate("window.__qaNoReload = 'kept'")
        act(page, "lab")
        page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        page.wait_for_selector(LABS["atlas"]["lab_ready"])
        act(page, "atlas-open-atlas.html-document")
        page.wait_for_selector('#atlasSaveStatus[data-save-state="read-only"]')
        draft = "<h1>Keep this draft</h1>" + "x" * 850
        page.fill("#atlasHtml", draft)
        assert page.input_value("#atlasHtml") == draft
        if reject_draft:
            assert page.evaluate("window.__draftRefused === true")
            assert page.evaluate("sessionStorage.getItem('skilltrail.atlas.draft')") is None
        _trigger_lab_error_from_learn(page, "python")
        ctx.unroute(spec["static"])
        _arm_static_failure(ctx, page, spec["static"])
        _retry_button(page, "python").click()
        page.wait_for_selector("#labRetryKeptWork")
        assert page.evaluate("window.__qaNoReload") == "kept"
        assert page.evaluate("sessionStorage.getItem('skilltrail.academy.lab-retry')") is None
        act(page, "retry-keep-work")
        page.wait_for_selector("#atlasHtml")
        assert page.input_value("#atlasHtml") == draft
        assert page.errors == []
    finally:
        ctx.close()


@pytest.mark.parametrize("lab", LAB_IDS)
def test_retry_lab_home_does_not_replay_abandoned_exercise(js_browser, js_origins, lab):
    spec = LABS[lab]
    pattern = spec["entry"] + "*"
    ctx, page = _fresh(js_browser, js_origins, blocks=[pattern])
    try:
        act(page, spec["action"])
        page.wait_for_selector("#labLoadError")
        page.locator('#nav [data-nav="settings"]').first.click()
        wait_until(page, "document.querySelector('#main h1')?.textContent.trim() === 'Settings'")
        _trigger_lab_error_from_learn(page, lab)
        ctx.unroute(pattern)
        _retry_button(page, lab).click()
        page.wait_for_selector(spec["lab_ready"], state="attached")
        assert page.locator(spec["exercise_ready"]).count() == 0
        assert page.evaluate("window.__qaNoReload") == "kept"
        assert page.errors == []
    finally:
        ctx.close()
