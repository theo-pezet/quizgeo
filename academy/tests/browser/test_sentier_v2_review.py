"""SENTIER V2 INTEGRATION 02 REVIEW 01 - permanent regression tests.

Covers the five independent-review anomalies:
- SNT-NAV-001: no JavaScript resume action when the JS workspace is unavailable.
- SNT-NAV-002: mission notes keep their real mission identity (recommendation/self-assessment).
- SNT-NAV-003: saved quarter games resume in their real screen/month without creating a game.
- SNT-NAV-004: a draft modified after its last check is not presented as validated by that old result.
- SNT-NAV-005: partial/unreadable storage and unconfirmed drafts are reported explicitly.
"""
import importlib.util
import json
import os
import pathlib
import time

import pytest

from conftest import act

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]


def _load_server():
    spec = importlib.util.spec_from_file_location("serve_atlas_js", ACADEMY / "tools" / "serve-atlas-js.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_atlas_js = _load_server()


@pytest.fixture(scope="module")
def review_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def review_browser(request, pw):
    kind = getattr(pw, request.param)
    kwargs = {}
    if request.param == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    try:
        browser = kind.launch(**kwargs)
    except Exception as exc:
        pytest.skip(f"{request.param} not available: {str(exc).splitlines()[0][:120]}")
    browser.review_kind = request.param
    yield browser
    browser.close()


def wait_until(page, expr, timeout=15000, interval=0.05):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        try:
            last = page.evaluate(expr)
            if last:
                return last
        except Exception as exc:
            last = exc
        time.sleep(interval)
    raise AssertionError(f"timed out waiting for {expr}; last={last!r}")


def _page(browser, origins, query="", width=1440, height=900):
    ctx = browser.new_context(viewport={"width": width, "height": height}, accept_downloads=True)
    page = ctx.new_page()
    page.set_default_timeout(20000)
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.goto(origins["academy"] + "/" + query)
    page.wait_for_selector("#nav button")
    page.wait_for_timeout(150)
    return ctx, page


def _wait_today(page, state=None):
    page.wait_for_selector('#today[data-today-loaded="true"]')
    if state:
        page.wait_for_selector(f'#today[data-today-state="{state}"]')


def _reload_today(page):
    page.reload()
    page.wait_for_selector("#nav button")
    _wait_today(page)


IDB_PUT = """async ([dbName, text, meta]) => {
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open(dbName, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('blocked'));
  });
  await new Promise((ok, ko) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ text, rev: 1 }, 'state');
    tx.objectStore('kv').put(meta, 'meta');
    tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error);
  });
  db.close();
}"""

IDB_GET = """async ([dbName, key]) => {
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open(dbName, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
  const v = await new Promise((ok, ko) => {
    const tx = db.transaction('kv', 'readonly');
    const r = tx.objectStore('kv').get(key);
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
  db.close();
  return v ?? null;
}"""

PY_META = {"verified": True, "verifiedAt": "2026-12-19T09:00:00.000Z"}
ATLAS_META = {"schema": "skilltrail.atlas", "version": 2, "rev": 1, "createdAt": "2026-12-19T09:00:00.000Z", "updatedAt": "2026-12-19T09:30:00.000Z"}


def _put_idb(page, db_name, text, meta):
    page.evaluate(IDB_PUT, [db_name, text if isinstance(text, str) else json.dumps(text), meta])


def _seed_finance(page, kind):
    page.evaluate(
        """async ([kind]) => {
          const prog = await import('/progress.mjs');
          const games = await import('/games.mjs');
          const q = await import('/sim/quarter.mjs');
          localStorage.clear();
          const s = prog.initial();
          if (kind === 'quarter-note') {
            prog.note(s, 'mission.quarter@1', 'QA recommendation');
          } else if (kind === 'qbr-self') {
            prog.note(s, 'mission.qbr@1#self-assessment', '0,1');
          } else if (kind === 'cac-v2-note') {
            prog.note(s, 'finance-v2-premium-1', 'Old CAC recommendation');
          } else if (kind === 'lesson') {
            s.prefs.last = { lessonId: 'math.ratios' };
          } else if (kind === 'game-live') {
            games.startGame(s, 'mission.quarter', { id: 'game-live', seed: 777, at: '2026-12-19T10:00:00.000Z' });
            games.playMonth(s, 'game-live', 1, q.world(777).reference, 'Month one plan', '2026-12-20T10:00:00.000Z');
          } else if (kind === 'game-debrief') {
            const decisions = q.referenceStrategies(777)[0].decisions;
            games.startGame(s, 'mission.quarter', { id: 'game-debrief', seed: 777, at: '2026-12-19T10:00:00.000Z' });
            decisions.forEach((d, i) => games.playMonth(s, 'game-debrief', i + 1, d.budgets, 'Plan ' + (i + 1), `2026-12-${20 + i}T10:00:00.000Z`));
          } else if (kind === 'game-closed-note') {
            const decisions = q.referenceStrategies(777)[0].decisions;
            games.startGame(s, 'mission.quarter', { id: 'game-closed', seed: 777, at: '2026-12-19T10:00:00.000Z' });
            decisions.forEach((d, i) => games.playMonth(s, 'game-closed', i + 1, d.budgets, 'Plan ' + (i + 1), `2026-12-${20 + i}T10:00:00.000Z`));
            games.closeGame(s, 'game-closed', { calculations: 3, risk: 2, justification: 3, analysis: 2 }, 'I learnt', '2026-12-23T10:00:00.000Z');
            prog.note(s, 'mission.quarter@1', 'Board recommendation');
            s.notes[s.notes.length - 1].at = '2026-12-24T10:00:00.000Z';
          } else if (kind === 'game-old-model') {
            games.startGame(s, 'mission.quarter', { id: 'game-old', seed: 777, at: '2026-12-19T10:00:00.000Z' });
            s.games[0].model.version = 999;
          }
          localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify(s));
          localStorage.setItem('skilltrail.academy.prefs.theme', 'light');
        }""",
        [kind],
    )


def _seed_atlas_html_stale(page):
    atlas_doc = page.evaluate(
        """async () => {
          const c = await import('/atlas/contract.mjs');
          const s = c.createAtlasState();
          const checks = c.getReferential('atlas.html-document', 1).checks.map((id) => ({ id, ok: true }));
          s.attempts.push(c.createAtlasAttempt({ id: 'atlas-attempt-1', activityId: 'atlas.html-document', version: 1, passed: true, checks, helpEventIds: [], at: '2026-12-20T10:00:00.000Z' }));
          s.drafts['atlas.html-document'] = { html: '<h1>Edited</h1>', css: 'h1 { color: #222; }', updatedAt: '2026-12-21T10:00:00.000Z' };
          s.revisions['atlas.html-document'] = [{ id: 'atlas-rev-new', at: '2026-12-21T10:00:00.000Z', kind: 'autosave', html: '<h1>Edited</h1>', css: 'h1 { color: #222; }' }];
          s.drafts['atlas.css-selectors'] = { html: '<p>Older untested</p>', css: 'p { color: #222; }', updatedAt: '2026-12-19T10:00:00.000Z' };
          s.revisions['atlas.css-selectors'] = [{ id: 'atlas-rev-old', at: '2026-12-19T10:00:00.000Z', kind: 'autosave', html: '<p>Older untested</p>', css: 'p { color: #222; }' }];
          return s;
        }"""
    )
    _put_idb(page, "skilltrail-atlas", atlas_doc, ATLAS_META)


def _open_js_from_learn(page):
    page.locator('[data-action="lab"]:visible').first.click()
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    wait_until(page, "!!document.querySelector('#atlasJsEntryPanel [data-action=\"atlas-js-open\"]')")
    page.locator('#atlasJsEntryPanel [data-action="atlas-js-open"]').click()
    page.wait_for_selector("#atlasJsCode")
    wait_until(page, "!document.getElementById('atlasJsRun')?.disabled")


def test_review_snt_nav_001_js_resume_unavailable_and_data_preserved(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1&atlas-js=1")
    try:
        _wait_today(page)
        _open_js_from_learn(page)
        page.click("#atlasJsLoadActivityStarter")
        wait_until(page, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
        page.fill("#atlasJsCode", "const reviewNav001 = 7;\n")
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        # Enabled mode: Today offers the real resume action.
        act(page, "home")
        _wait_today(page)
        page.wait_for_selector('#today[data-resume-kind="atlas-js"]')
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "atlas-js-open-activity:atlas.js-variables-types"
        # ATLAS only: JS work is preserved but must not be offered as a dead resume button.
        page.goto(review_origins["academy"] + "/?atlas=1")
        page.wait_for_selector("#nav button")
        _wait_today(page)
        assert page.get_attribute("#today", "data-today-state") == "returning"
        assert page.locator('#today [data-action^="atlas-js-open-activity"]').count() == 0
        assert page.locator("#today-resume").count() == 0
        notice = page.inner_text("#todayJsUnavailable")
        assert "JavaScript" in notice and "preserved" in notice.lower() and "?atlas-js=1" in notice
        stored = page.evaluate(IDB_GET, ["skilltrail-atlas", "state"])
        assert "reviewNav001" in stored["text"]
        # ATLAS + JS requested but Runner config unavailable: still no dead resume action.
        ctx.route("**/atlas/js-runner-origin.json", lambda route: route.fulfill(status=503, content_type="application/json", body="{}"))
        page2 = ctx.new_page()
        page2.set_default_timeout(20000)
        page2.errors = []
        page2.on("pageerror", lambda e: page2.errors.append(str(e)))
        page2.goto(review_origins["academy"] + "/?atlas=1&atlas-js=1")
        page2.wait_for_selector("#nav button")
        _wait_today(page2)
        assert page2.locator('#today [data-action^="atlas-js-open-activity"]').count() == 0
        notice2 = page2.inner_text("#todayJsUnavailable")
        assert "JavaScript" in notice2 and ("unavailable" in notice2.lower() or "503" in notice2)
        assert "reviewNav001" in page2.evaluate(IDB_GET, ["skilltrail-atlas", "state"])["text"]
        assert page.errors == [] and page2.errors == []
        page2.close()
        ctx.unroute("**/atlas/js-runner-origin.json")
        # Normal mode: no ATLAS/JS surface at all, same JS data still untouched.
        page3 = ctx.new_page()
        page3.set_default_timeout(20000)
        page3.errors = []
        page3.on("pageerror", lambda e: page3.errors.append(str(e)))
        page3.goto(review_origins["academy"] + "/")
        page3.wait_for_selector("#nav button")
        _wait_today(page3)
        assert page3.get_attribute("#today", "data-today-state") == "first"
        assert "JavaScript Module 2" not in page3.inner_text("#main")
        assert page3.locator('#today [data-action^="atlas-js-"]').count() == 0
        assert "reviewNav001" in page3.evaluate(IDB_GET, ["skilltrail-atlas", "state"])["text"]
        page3.close()
    finally:
        ctx.close()


def test_review_snt_nav_002_mission_notes_resolve_to_real_mission(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1")
    try:
        _wait_today(page)
        _seed_finance(page, "quarter-note")
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="note"]')
        resume = page.inner_text("#today-resume")
        assert "Run a quarter" in resume and "Customer acquisition cost" not in resume
        assert "Recommendation saved on this device" in resume
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-item-mission.quarter|recommend"
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#missionText")
        assert page.input_value("#missionText") == "QA recommendation"
        assert "Run a quarter" in page.inner_text("main")

        _seed_finance(page, "qbr-self")
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="note"]')
        resume = page.inner_text("#today-resume")
        assert "Quarterly Marketing Budget Review" in resume and "Customer acquisition cost" not in resume
        assert "Self-assessment saved on this device" in resume
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-item-mission.qbr|recommend"

        # Current v3 CAC note still maps to the CAC workspace, not a mission.
        _seed_finance(page, "cac-v2-note")
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="note"]')
        assert "Customer acquisition cost" in page.inner_text("#today-resume")
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "mode-pro"

        # Historical v1 CAC note (recommendations map) remains CAC.
        page.evaluate(
            """() => {
              localStorage.clear();
              localStorage.setItem('skilltrail.academy.finance.v1', JSON.stringify({
                version: 1, seed: 7, attempts: [], recommendations: { 'finance-v1-3': 'Keep budget' }
              }));
            }"""
        )
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="note"]')
        assert "Customer acquisition cost" in page.inner_text("#today-resume")
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "mode-pro"
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_nav_003_quarter_games_resume_real_screen_and_month(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1")
    try:
        _wait_today(page)
        # In progress: month 2 is shown directly and no new game is created.
        _seed_finance(page, "game-live")
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="game"]')
        resume = page.inner_text("#today-resume")
        assert "Run a quarter" in resume and "month 2 of 3" in resume.lower()
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-item-mission.quarter|quarter"
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#quarterMonth")
        assert "Month 2 of 3" in page.inner_text(".lesson.quarter")
        games_now = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))["games"]
        assert len(games_now) == 1 and games_now[0]["id"] == "game-live" and len(games_now[0]["months"]) == 1

        # Quarter played, debrief still to do.
        _seed_finance(page, "game-debrief")
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="game"]')
        resume = page.inner_text("#today-resume")
        assert "Run a quarter" in resume and "debrief" in resume.lower()
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-item-mission.quarter|quarter"
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#quarterDebrief")
        assert "Debrief" in page.inner_text(".lesson.quarter")
        games_now = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))["games"]
        assert len(games_now) == 1 and games_now[0]["id"] == "game-debrief"

        # Closed game + saved quarter recommendation: the recommendation resolves to the review screen.
        _seed_finance(page, "game-closed-note")
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="note"]')
        resume = page.inner_text("#today-resume")
        assert "Run a quarter" in resume and "Recommendation saved on this device" in resume
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-item-mission.quarter|recommend"
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#missionText")
        assert page.input_value("#missionText") == "Board recommendation"

        # Historical unsupported simulator: honest consultation, no new game, data unchanged.
        _seed_finance(page, "game-old-model")
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="game"]')
        resume = page.inner_text("#today-resume")
        assert "Run a quarter" in resume and "999" in resume
        assert "cannot" in resume.lower() or "other version" in resume.lower() or "another version" in resume.lower()
        button_text = page.locator("#today-resume .btn.primary").inner_text().lower()
        assert "resume" not in button_text
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-item-mission.quarter|quarter"
        before_games = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))["games"]
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector(".lesson")
        assert "A quarter from another version" in page.inner_text(".lesson")
        after_games = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))["games"]
        assert after_games == before_games and len(after_games) == 1 and after_games[0]["model"]["version"] == 999
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_nav_004_true_drafts_outrank_older_attempts_python_and_html(review_browser, review_origins):
    # Python: edited 21 Dec after a 20 Dec pass; an older untested draft (19 Dec) must not hide it.
    ctx, page = _page(review_browser, review_origins, "?atlas=1")
    try:
        _wait_today(page)
        python_doc = {
            "schema": "skilltrail.python",
            "version": 2,
            "exercises": {
                "py0.ctr": {
                    "head": "rev-ctr-2",
                    "revisions": [
                        {"id": "rev-ctr-1", "at": "2026-12-20T09:00:00.000Z", "kind": "run", "code": "# tested\n"},
                        {"id": "rev-ctr-2", "at": "2026-12-21T09:00:00.000Z", "kind": "autosave", "code": "# edited after test\n"},
                    ],
                },
                "py0.pacing": {
                    "head": "rev-pacing",
                    "revisions": [{"id": "rev-pacing", "at": "2026-12-19T09:00:00.000Z", "kind": "start", "code": "# untested draft\n"}],
                },
            },
            "attempts": [
                {"id": "att-ctr", "exerciseId": "py0.ctr", "version": 1, "at": "2026-12-20T09:05:00.000Z", "seed": 1, "total": 1, "passed": 1, "ok": True, "mode": "tests", "passedTests": ["ctr"]}
            ],
            "help": [],
            "projects": {},
        }
        _put_idb(page, "skilltrail-python", python_doc, PY_META)
        page.reload(); page.wait_for_selector("#nav button"); _wait_today(page)
        page.wait_for_selector('#today[data-resume-kind="py"]')
        resume = page.inner_text("#today-resume")
        assert "Click-through rate" in resume
        action = page.locator("#today-resume .btn.primary").get_attribute("data-action")
        assert action == "py-open-py0.ctr", (action, resume)
        assert "tested" in resume.lower() and "1/1 tests passed" not in resume
        assert "edited" in resume.lower() or "changed" in resume.lower() or "since" in resume.lower()

        # ATLAS HTML/CSS: edited 21 Dec after a 20 Dec pass; older untested draft (19 Dec) must not hide it.
        _put_idb(page, "skilltrail-atlas", page.evaluate("""async () => {
          const c = await import('/atlas/contract.mjs');
          const s = c.createAtlasState();
          const checks = c.getReferential('atlas.html-document', 1).checks.map((id) => ({ id, ok: true }));
          s.attempts.push(c.createAtlasAttempt({ id: 'atlas-attempt-1', activityId: 'atlas.html-document', version: 1, passed: true, checks, helpEventIds: [], at: '2026-12-20T10:00:00.000Z' }));
          s.drafts['atlas.html-document'] = { html: '<h1>Edited</h1>', css: 'h1 { color: #222; }', updatedAt: '2026-12-21T10:00:00.000Z' };
          s.revisions['atlas.html-document'] = [{ id: 'atlas-rev-new', at: '2026-12-21T10:00:00.000Z', kind: 'autosave', html: '<h1>Edited</h1>', css: 'h1 { color: #222; }' }];
          s.drafts['atlas.css-selectors'] = { html: '<p>Older untested</p>', css: 'p { color: #222; }', updatedAt: '2026-12-19T10:00:00.000Z' };
          s.revisions['atlas.css-selectors'] = [{ id: 'atlas-rev-old', at: '2026-12-19T10:00:00.000Z', kind: 'autosave', html: '<p>Older untested</p>', css: 'p { color: #222; }' }];
          return JSON.stringify(s);
        }"""), ATLAS_META)
        page.reload(); page.wait_for_selector("#nav button"); _wait_today(page)
        page.wait_for_selector('#today[data-resume-kind="atlas"]')
        resume = page.inner_text("#today-resume")
        action = page.locator("#today-resume .btn.primary").get_attribute("data-action")
        assert action == "atlas-open-atlas.html-document", (action, resume)
        assert "Last check saved" not in resume and "passed" not in resume.lower()
        assert "edited" in resume.lower() or "changed" in resume.lower() or "not checked" in resume.lower()
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_nav_004_atlas_js_edited_draft_not_validated_by_old_tests(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1&atlas-js=1")
    try:
        _wait_today(page)
        # Seed an older untested HTML draft so a stale JS attempt (old rank 1) would lose to it.
        page.evaluate("""async () => {
          const c = await import('/atlas/contract.mjs');
          const s = c.createAtlasState();
          s.drafts['atlas.html-document'] = { html: '<h1>Older untested</h1>', css: 'h1 { color: #222; }', updatedAt: '2026-12-19T10:00:00.000Z' };
          s.revisions['atlas.html-document'] = [{ id: 'atlas-rev-old-html', at: '2026-12-19T10:00:00.000Z', kind: 'autosave', html: '<h1>Older untested</h1>', css: 'h1 { color: #222; }' }];
          return JSON.stringify(s);
        }""")
        page.goto(review_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.wait_for_selector("#nav button")
        _wait_today(page)
        _open_js_from_learn(page)
        solution = page.evaluate("""async () => {
          const mod = await import('/atlas/js-curriculum-content.mjs');
          return mod.ATLAS_JS_MODULE2_WORK_ITEMS.find((x) => x.id === 'atlas.js-variables-types').solutionCode;
        }""")
        page.fill("#atlasJsCode", solution)
        wait_until(page, "!document.getElementById('atlasJsCurriculumRunTests')?.disabled")
        page.click("#atlasJsCurriculumRunTests")
        wait_until(
            page,
            "(() => { const run=document.getElementById('atlasJsCurriculumRunTests'); const running=document.getElementById('atlasJsCurriculumEvaluationRunning'); const overall=document.getElementById('atlasJsCurriculumEvaluationOverall'); return Boolean(run && !run.disabled && !running && overall); })()",
            timeout=40000,
        )
        wait_until(
            page,
            "async () => { const r = await new Promise((ok, ko) => { const q = indexedDB.open('skilltrail-atlas'); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); const state = await new Promise((ok, ko) => { const tx = r.transaction('kv','readonly'); const g = tx.objectStore('kv').get('state'); tx.oncomplete = () => ok(g.result); tx.onerror = () => ko(tx.error); }); r.close(); return state && JSON.parse(state.text).javascript.attempts.length >= 1; }",
            timeout=30000,
        )
        # Modify the current draft after the test run, then let autosave confirm.
        page.fill("#atlasJsCode", "// edited after the last tests\\n" + solution)
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_until(
            page,
            "async () => { const r = await new Promise((ok, ko) => { const q = indexedDB.open('skilltrail-atlas'); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); const state = await new Promise((ok, ko) => { const tx = r.transaction('kv','readonly'); const g = tx.objectStore('kv').get('state'); tx.oncomplete = () => ok(g.result); tx.onerror = () => ko(tx.error); }); r.close(); const js = JSON.parse(state.text).javascript; return js.attempts.length >= 1 && Date.parse(js.drafts['atlas.js-variables-types'].updatedAt) > Date.parse(js.attempts[0].at); }",
            timeout=15000,
        )
        act(page, "home")
        _wait_today(page)
        page.wait_for_selector('#today[data-resume-kind="atlas-js"]')
        resume = page.inner_text("#today-resume")
        assert "Last result" not in resume and "passed" not in resume.lower()
        assert "edited" in resume.lower() or "changed" in resume.lower() or "since" in resume.lower()
        assert "not tested" in resume.lower() or "not checked" in resume.lower() or "not yet" in resume.lower()
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "atlas-js-open-activity:atlas.js-variables-types"
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_nav_005_partial_errors_unreadable_and_unconfirmed_are_explicit(review_browser, review_origins):
    # 1) Finance progress + Python read error: returning keeps the Finance resume but shows the Python failure.
    ctx, page = _page(review_browser, review_origins, "?atlas=1")
    try:
        _wait_today(page)
        _seed_finance(page, "lesson")
        _put_idb(page, "skilltrail-python", "{not valid json", PY_META)
        _reload_today(page)
        assert page.get_attribute("#today", "data-today-state") == "returning"
        assert page.locator("#todayIssues").count() == 1
        issues = page.inner_text("#todayIssues")
        assert "Python Workspace" in issues and ("could not be read" in issues.lower() or "unavailable" in issues.lower())
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-lesson-math.ratios"
        assert page.evaluate(IDB_GET, ["skilltrail-python", "state"])["text"] == "{not valid json"
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector(".lesson")

        # 2) Finance unreadable save: not first/empty, explicit notice, raw data untouched.
        page.evaluate("() => { localStorage.clear(); localStorage.setItem('skilltrail.academy.finance.v3', '{broken finance'); }")
        _reload_today(page)
        assert page.get_attribute("#today", "data-today-state") != "first"
        assert page.locator("#todayIssues").count() == 1
        fin_issue = page.inner_text("#todayIssues")
        assert "Finance" in fin_issue and ("could not be read" in fin_issue.lower() or "unreadable" in fin_issue.lower())
        assert page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") == "{broken finance"

        # 3) ATLAS storage error alongside Finance progress: explicit ATLAS section notice, raw ATLAS state untouched.
        _seed_finance(page, "lesson")
        _put_idb(page, "skilltrail-atlas", "{broken atlas", ATLAS_META)
        _reload_today(page)
        assert page.get_attribute("#today", "data-today-state") == "returning"
        atlas_issue = page.inner_text("#todayIssues")
        assert "ATLAS" in atlas_issue and ("could not be read" in atlas_issue.lower() or "could not be opened" in atlas_issue.lower() or "unavailable" in atlas_issue.lower())
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-lesson-math.ratios"
        assert page.evaluate(IDB_GET, ["skilltrail-atlas", "state"])["text"] == "{broken atlas"
        assert page.errors == []
    finally:
        ctx.close()

    # 4) Unconfirmed tab-only drafts (read-only tab): not presented as empty or as saved, data kept.
    ctx, holder = _page(review_browser, review_origins, "?atlas=1")
    try:
        _wait_today(holder)
        other = ctx.new_page()
        other.set_default_timeout(20000)
        other.errors = []
        other.on("pageerror", lambda e: other.errors.append(str(e)))
        other.goto(review_origins["academy"] + "/?atlas=1")
        other.wait_for_selector("#nav button")
        assert "Another tab" in other.locator("#warning").inner_text()
        other.evaluate("""() => {
          sessionStorage.setItem('skilltrail.python.draft', JSON.stringify({ exercise: 'py0.ctr', text: "print('tab only')" }));
          sessionStorage.setItem('skilltrail.atlas.draft', JSON.stringify({ 'atlas.html-document': { html: '<h1>Tab only</h1>', css: 'h1{}', at: '2026-12-21T10:00:00.000Z', seq: 1 } }));
        }""")
        other.reload()
        other.wait_for_selector("#nav button")
        _wait_today(other)
        assert other.get_attribute("#today", "data-today-state") == "returning"
        assert other.locator("#todayUnconfirmed").count() == 1
        unconfirmed = other.inner_text("#todayUnconfirmed")
        assert "Python" in unconfirmed and "ATLAS" in unconfirmed
        assert "not been saved" in unconfirmed.lower() or "not confirmed" in unconfirmed.lower() or "not yet" in unconfirmed.lower()
        assert "py0.ctr" in other.evaluate("sessionStorage.getItem('skilltrail.python.draft')")
        assert "Tab only" in other.evaluate("sessionStorage.getItem('skilltrail.atlas.draft')")
        assert other.errors == []
        other.close()
    finally:
        ctx.close()


def test_review_snt_nav_006_today_matches_opened_simulator_game_after_merge(review_browser, review_origins):
    """Today must describe the same open game that quarter(m) really opens.

    Real product policy: openGame(state, mission) returns the last open game in
    storage order. mergeGames appends a distinct imported open game after the
    recent local game, so the imported game is the one quarter(m) opens.
    """
    ctx, page = _page(review_browser, review_origins, "?atlas=1")
    try:
        _wait_today(page)
        setup = page.evaluate(
            """async () => {
              const prog = await import('/progress.mjs');
              const games = await import('/games.mjs');
              const q = await import('/sim/quarter.mjs');
              const s = prog.initial();
              games.startGame(s, 'mission.quarter', { id: 'game-recent', seed: 101, at: '2026-12-20T10:00:00.000Z' });
              games.playMonth(s, 'game-recent', 1, q.world(101).reference, 'recent month 1', '2026-12-20T11:00:00.000Z');
              const older = { games: [] };
              games.startGame(older, 'mission.quarter', { id: 'game-imported', seed: 202, at: '2026-12-18T10:00:00.000Z' });
              const report = { added: 0, duplicates: 0, extended: 0, conflicts: [] };
              games.mergeGames(s, older.games, report);
              localStorage.clear();
              localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify(s));
              return { order: s.games.map((g) => g.id), report, open: games.openGame(s, 'mission.quarter').id };
            }"""
        )
        assert setup["order"] == ["game-recent", "game-imported"]
        assert setup["report"]["added"] == 1
        assert setup["open"] == "game-imported"
        _reload_today(page)
        page.wait_for_selector('#today[data-resume-kind="game"]')
        resume = page.inner_text("#today-resume")
        assert "Run a quarter" in resume and "month 1 of 3" in resume.lower()
        assert "month 2 of 3" not in resume.lower()
        card = page.locator("#today-resume")
        assert card.get_attribute("data-game-id") == "game-imported"
        assert page.locator("#today-resume .btn.primary").get_attribute("data-action") == "l-item-mission.quarter|quarter"
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#quarterMonth")
        quarter = page.locator(".lesson.quarter")
        assert quarter.get_attribute("data-game-id") == "game-imported"
        assert "Month 1 of 3" in quarter.inner_text()
        assert "Month 2 of 3" not in quarter.inner_text()
        stored = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
        assert [g["id"] for g in stored["games"]] == ["game-recent", "game-imported"]
        assert [len(g["months"]) for g in stored["games"]] == [1, 0]
        assert stored["games"][0]["id"] == "game-recent" and len(stored["games"][0]["months"]) == 1
        assert page.errors == []
    finally:
        ctx.close()
