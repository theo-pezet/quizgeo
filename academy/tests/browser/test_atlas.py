"""ATLAS foundation (Module 0): local prototype, deterministic evaluation,
help/independent distinction, safe sandboxed preview, keyboard and responsive
behaviour. Runs in Chromium by default; PY_BROWSERS=firefox,webkit runs the
same tests in those engines too (Playwright WebKit, not Safari)."""
import json
import os
import pathlib
import time

import pytest

from conftest import act

BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]
MODULE0_WORK_IDS = [
    "atlas.html-document",
    "atlas.html-headings",
    "atlas.html-sections-links",
    "atlas.html-accessibility",
    "atlas.css-selectors",
    "atlas.css-box-model",
    "atlas.company-page",
]
MODULE1_WORK_IDS = [
    "atlas.layout-flex-row",
    "atlas.layout-align-distribute",
    "atlas.layout-grid-cards",
    "atlas.layout-fluid-panel",
    "atlas.layout-media-query",
    "atlas.layout-mobile-first",
    "atlas.storefront-collection",
]
WORK_IDS = MODULE0_WORK_IDS + MODULE1_WORK_IDS
TOTAL_WORK_ITEMS = len(WORK_IDS)
TOTAL_SKILLS = 24


@pytest.fixture(scope="module", params=BROWSERS)
def atlas_browser(request, pw):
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


@pytest.fixture
def apage(atlas_browser, base_url):
    # ATLAS is a local prototype disabled by default; tests explicitly opt in.
    ctx = atlas_browser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.goto(base_url + "?atlas=1")
    p.wait_for_selector("#nav button")
    yield p
    ctx.close()


@pytest.fixture
def default_page(atlas_browser, base_url):
    ctx = atlas_browser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.goto(base_url)
    p.wait_for_selector("#nav button")
    yield p
    ctx.close()


def open_atlas(p):
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    p.wait_for_selector('[data-action="atlas-open-atlas.html-document"]')


def open_work(p, work_id):
    open_atlas(p)
    act(p, f"atlas-open-{work_id}")
    p.wait_for_selector("#atlasHtml")


def solution(p, work_id):
    return p.evaluate(
        """async (id) => {
          const m = await import('/atlas/content.mjs');
          const w = m.atlasWorkItem(id);
          return { html: w.solutionHtml, css: w.solutionCss };
        }""",
        work_id,
    )


def fill_solution(p, work_id):
    sol = solution(p, work_id)
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"])


def preview_frame(p, ready_selector):
    """Return the sandboxed preview frame after its current srcdoc has parsed.

    Re-rendering replaces the iframe synchronously, but its new about:srcdoc
    document loads asynchronously: evaluating immediately can hit the initial
    empty document (no .card yet). Wait on a real element of the expected
    rendered document instead of adding an arbitrary sleep/timeout.
    """
    p.frame_locator("#atlasPreview").locator(ready_selector).first.wait_for()
    frame = next((f for f in p.frames if f != p.main_frame), None)
    assert frame is not None, "sandboxed ATLAS preview frame should exist"
    return frame


def wait_until(p, expr, timeout=10000):
    end = time.time() + timeout / 1000
    while time.time() < end:
        if p.evaluate(expr):
            return
        time.sleep(0.05)
    raise AssertionError("timed out waiting for: " + expr)


def wait_status(p, state="saved", timeout=10000):
    wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === " + repr(state), timeout)
    return p.inner_text("#atlasSaveStatus")


def wait_atlas_db(p, predicate, timeout=10000):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        last = atlas_db_state(p)
        if predicate(last):
            return last
        time.sleep(0.05)
    raise AssertionError("timed out waiting for ATLAS database condition; last=" + repr(last))


def atlas_db_state(p):
    """Read the dedicated skilltrail-atlas IndexedDB document/meta as JSON."""
    return p.evaluate("""async () => {
      const db = await new Promise((ok, ko) => {
        const r = indexedDB.open('skilltrail-atlas');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      const get = (key) => new Promise((ok, ko) => {
        const tx = db.transaction('kv', 'readonly');
        const r = tx.objectStore('kv').get(key);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      const state = await get('state');
      const meta = await get('meta');
      db.close();
      return { state: state ? { rev: state.rev, doc: JSON.parse(state.text) } : null, meta: meta ?? null };
    }""")


def wait_frame(frame, expr, timeout=5000):
    end = time.time() + timeout / 1000
    while time.time() < end:
        if frame.evaluate(expr):
            return
        time.sleep(0.05)
    raise AssertionError("timed out waiting in preview frame for: " + expr)


def test_atlas_disabled_by_default_and_no_direct_access(default_page):
    p = default_page
    assert "?atlas=1" not in p.url
    act(p, "lab")
    labs = p.inner_text("main")
    assert "Web Development" in labs and "Planned" in labs
    assert "ATLAS" not in labs
    assert p.locator('[data-action^="atlas-open-"]').count() == 0
    # Clicking the planned Web Development row only says it is planned.
    p.locator('[data-action^="lab-"]', has_text="Web Development").first.click()
    assert "Web Development is planned." in p.inner_text("#labNote")
    assert p.locator("#atlasHtml").count() == 0
    # A diverted action cannot open ATLAS or render its page.
    p.evaluate("""() => {
      const b = document.createElement('button');
      b.id = 'atlasDivertedAction';
      b.dataset.action = 'atlas-open-atlas.html-document';
      b.textContent = 'probe';
      document.body.appendChild(b);
      b.click();
    }""")
    assert p.locator("#atlasHtml").count() == 0
    assert "Build pages you can explain" not in p.inner_text("main")
    # The existing passport is unchanged and has no ATLAS section.
    act(p, "skill")
    assert p.locator("#atlasPassport").count() == 0
    assert "ATLAS · Web development" not in p.inner_text("main")
    assert p.evaluate("Object.keys(localStorage).filter((k) => k.toLowerCase().includes('atlas')).length") == 0
    assert p.errors == []


def test_atlas_disabled_on_simulated_hosted_origin_even_with_query(pw, base_url):
    """A non-local hosted origin cannot activate ATLAS with ?atlas=1."""
    import urllib.parse
    port = urllib.parse.urlparse(base_url).port
    try:
        browser = pw.chromium.launch(args=["--no-sandbox", "--host-resolver-rules=MAP skilltrail-qa.test 127.0.0.1"])
    except Exception as e:
        pytest.skip(f"chromium host-resolver simulation unavailable: {str(e).splitlines()[0][:120]}")
    try:
        p = browser.new_page()
        p.set_default_timeout(15000)
        p.errors = []
        p.on("pageerror", lambda e: p.errors.append(str(e)))
        p.goto(f"http://skilltrail-qa.test:{port}/?atlas=1")
        p.wait_for_selector("#nav button")
        act(p, "lab")
        labs = p.inner_text("main")
        assert "Web Development" in labs and "Planned" in labs
        assert "ATLAS" not in labs
        assert p.locator('[data-action^="atlas-open-"]').count() == 0
        p.evaluate("""() => {
          const b = document.createElement('button');
          b.dataset.action = 'atlas-open-atlas.html-document';
          document.body.appendChild(b);
          b.click();
        }""")
        assert p.locator("#atlasHtml").count() == 0
        assert "Build pages you can explain" not in p.inner_text("main")
        act(p, "skill")
        assert p.locator("#atlasPassport").count() == 0
        assert p.errors == []
    finally:
        browser.close()


def test_atlas_home_explains_prototype_roadmap_and_limits(apage):
    p = apage
    open_atlas(p)
    text = p.inner_text("main")
    assert "Build pages you can explain" in text
    assert "Foundation prototype — local only" in text
    assert "dedicated browser database (IndexedDB)" in text
    assert "included in the complete global version 2 backup" in text
    assert "global version 1 compatibility export does not include ATLAS" in text
    assert "shown in the Skill passport" in text
    assert "not included in Backup" not in text
    assert "Public activation stays blocked" in text
    assert "Module 0 · HTML and CSS foundations" in text
    assert "Module 1 · CSS layout and responsive design" in text
    assert "HTML semantics and accessibility" in text
    assert "DOM manipulation and browser events" in text
    assert "Interactive web applications" in text
    assert "DOM manipulation, events and interactive web applications" not in text
    assert "Professional projects" in text
    assert p.locator('[data-action^="atlas-open-"]').count() == TOTAL_WORK_ITEMS
    assert "0 of 14 work items checked successfully" in p.inner_text("#atlasSessionSummary")
    assert p.inner_text("#atlasSaveStatus") == "Saved on this device."
    assert p.locator('[data-action="atlas-export"]').count() == 1
    assert p.locator("#atlasImport").count() == 1
    # The lab catalog includes ATLAS as available and no longer lists a fake Web Development placeholder.
    act(p, "lab")
    labs = p.inner_text("main")
    assert "ATLAS" in labs and "Available" in labs
    assert "Web Development" not in labs
    assert p.errors == []


def test_atlas_all_work_items_starter_fails_and_solution_passes(apage):
    p = apage
    for work_id in WORK_IDS:
        open_work(p, work_id)
        assert p.locator("#atlasPreview").count() == 1
        assert p.locator("#atlasPreview").get_attribute("sandbox") == ""
        assert p.locator("#atlasPreview").get_attribute("title") == "ATLAS learner page preview"
        act(p, "atlas-check")
        assert p.inner_text("#atlasOutcomeTag") == "Not yet complete", work_id
        assert p.locator("#atlasChecks li.fail").count() >= 1, work_id
        assert p.locator("#atlasChecks li.pass").count() >= 1, work_id
        assert p.locator("#atlasDiagnostics").count() == 0, f"{work_id}: starter should be safe and supported"
        fill_solution(p, work_id)
        act(p, "atlas-check")
        assert p.inner_text("#atlasOutcomeTag") == "Solved on your own", f"{work_id}: {p.inner_text('#atlasFeedback')}"
        assert p.locator("#atlasChecks li.fail").count() == 0, f"{work_id}: {p.inner_text('#atlasChecks')}"
        assert p.locator("#atlasChecks li.pass").count() >= (13 if work_id == "atlas.company-page" else 4)
        assert p.locator("#atlasDiagnostics").count() == 0
        assert "No hint was opened" in p.inner_text("#atlasResultSummary")
        act(p, "atlas-home")
        assert p.locator('[data-action="atlas-open-atlas.html-document"]').count() == 1
        assert p.locator('[data-action^="atlas-open-"]').count() == TOTAL_WORK_ITEMS
    assert p.errors == []


def test_atlas_hints_mark_guidance_and_never_count_as_independent(apage):
    p = apage
    open_work(p, "atlas.html-document")
    assert "No hint opened yet" in p.inner_text("#atlasHints")
    act(p, "atlas-hint")
    assert "Hint 1" in p.inner_text("#atlasHints")
    assert "Show hint 2 of 3" in p.inner_text("main")
    act(p, "atlas-hint")
    assert "Hint 2" in p.inner_text("#atlasHints")
    fill_solution(p, "atlas.html-document")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    assert "2 hints opened before this check" in p.inner_text("#atlasResultSummary")
    assert "not independent success" in p.inner_text("#atlasResultSummary")
    # A fresh activity without help counts as independent.
    act(p, "atlas-home")
    act(p, "atlas-open-atlas.html-accessibility")
    fill_solution(p, "atlas.html-accessibility")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    assert "No hint was opened" in p.inner_text("#atlasResultSummary")
    # Hints after a successful check do not retroactively erase the past attempt,
    # but the next check is recorded with guidance.
    act(p, "atlas-hint")
    assert "Hint 1" in p.inner_text("#atlasHints")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    assert "1 hint opened before this check" in p.inner_text("#atlasResultSummary")
    assert p.errors == []


def test_atlas_skill_passport_evidence_partial_project_history_and_reload(apage):
    """ATLAS SKILL PASSPORT 01: durable passport statuses, partial project, real checks and reload."""
    p = apage

    def open_passport_ready():
        act(p, "skill")
        wait_until(p, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")

    def skill_row(skill):
        return p.locator(f'[data-atlas-skill="{skill}"]')

    # No practice: all 24 HTML/CSS/JavaScript (Module 2 + Module 3 DOM) skills shown honestly, no project/history, no retention claim.
    open_passport_ready()
    assert p.locator("#atlasPassport [data-atlas-skill]").count() == TOTAL_SKILLS
    for skill in (
        "web.html-structure.apply",
        "web.html-headings.apply",
        "web.html-sections-links.apply",
        "web.html-accessibility.apply",
        "web.css-selectors.apply",
        "web.css-box-model.apply",
        "web.flexbox-layout.apply",
        "web.flex-alignment.apply",
        "web.grid-layout.apply",
        "web.relative-sizing.apply",
        "web.media-queries.apply",
        "web.mobile-first-layout.apply",
    ):
        row = skill_row(skill)
        assert row.get_attribute("data-atlas-evidence") == "none"
        cells = [c.strip() for c in row.locator("td").all_inner_texts()]
        assert cells[1] == "Not practised yet"
        assert cells[2:5] == ["0", "0", "0"]
        assert "Retention not assessed yet" in cells[5]
    passport_text = p.inner_text("#atlasPassport")
    assert "does not display or credit" not in passport_text
    assert "Retention not assessed yet" in passport_text
    assert "not enough distinct, spaced activities" in passport_text
    assert "included in the complete global version 2 backup" in passport_text
    assert "not part of the version 1 compatibility export" in passport_text
    assert p.locator("#atlasPassportNoProject").count() == 1
    assert p.locator("#atlasPassportNoHistory").count() == 1

    # Assisted success on atlas.html-document -> guidance only, never independent.
    open_work(p, "atlas.html-document")
    assert "included in the complete global version 2 backup" in p.inner_text("main")
    assert "not in the version 1 compatibility export" in p.inner_text("main")
    act(p, "atlas-hint")
    wait_status(p, "saved")
    fill_solution(p, "atlas.html-document")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    open_passport_ready()
    row = skill_row("web.html-structure.apply")
    assert row.get_attribute("data-atlas-evidence") == "with-help"
    cells = [c.strip() for c in row.locator("td").all_inner_texts()]
    assert cells[1] == "Solved with guidance"
    assert cells[2:5] == ["0", "1", "0"]
    assert skill_row("web.css-selectors.apply").get_attribute("data-atlas-evidence") == "none"
    assert p.locator("#atlasPassportHistory li").count() == 1
    history = p.inner_text("#atlasPassportHistory")
    assert "Solved with guidance" in history and "1 hint" in history
    assert "atlas:atlas.html-document@1" in history
    assert "Skills credited:" in history and "web.html-structure.apply" in history

    # Independent success on atlas.css-box-model -> solved on your own.
    open_work(p, "atlas.css-box-model")
    fill_solution(p, "atlas.css-box-model")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    open_passport_ready()
    own_row = skill_row("web.css-box-model.apply")
    assert own_row.get_attribute("data-atlas-evidence") == "independent"
    own_cells = [c.strip() for c in own_row.locator("td").all_inner_texts()]
    assert own_cells[1] == "Solved on your own"
    assert own_cells[2:5] == ["1", "0", "0"]
    assert p.locator("#atlasPassportHistory li").count() == 2

    # Partial project: one real deterministic check fails (heading hierarchy).
    # Only the checks mapped to each skill plus the integrity gates decide credit:
    # five skills are demonstrated, heading skill is NOT credited, never all six.
    open_work(p, "atlas.company-page")
    sol = solution(p, "atlas.company-page")
    partial_html = sol["html"].replace(
        "<h2>About us</h2>",
        "<h1>About Harbor &amp; Pine</h1>\n        <h2>About us</h2>",
    )
    assert partial_html != sol["html"]
    p.fill("#atlasHtml", partial_html)
    p.fill("#atlasCss", sol["css"])
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    failed = p.locator("#atlasChecks li.fail")
    assert failed.count() == 1
    assert "One h1 and no skipped heading levels" in failed.first.inner_text()
    assert p.locator("#atlasChecks li.pass").count() == 15
    open_passport_ready()
    wait_until(p, "document.querySelector('[data-atlas-skill=\"web.html-headings.apply\"]')?.dataset.atlasEvidence === 'not-yet'")
    heading_row = skill_row("web.html-headings.apply")
    assert heading_row.get_attribute("data-atlas-evidence") == "not-yet"
    heading_cells = [c.strip() for c in heading_row.locator("td").all_inner_texts()]
    assert heading_cells[1] == "Not yet complete"
    assert heading_cells[2:5] == ["0", "0", "1"]
    # Five other skills demonstrated by the project checks; structure also keeps its assisted proof.
    for skill in (
        "web.html-sections-links.apply",
        "web.html-accessibility.apply",
        "web.css-selectors.apply",
    ):
        assert skill_row(skill).get_attribute("data-atlas-evidence") == "independent", skill
    structure_cells = [c.strip() for c in skill_row("web.html-structure.apply").locator("td").all_inner_texts()]
    assert structure_cells[2:5] == ["1", "1", "0"]
    projects = p.locator("#atlasPassportProjectsTable tbody tr")
    assert projects.count() == 1
    project_text = projects.first.inner_text()
    assert "15 / 16" in project_text and "Not yet complete" in project_text
    assert "Not yet:" in project_text and "web.html-headings.apply" in project_text

    # Complete project now independently demonstrates heading skill too; history keeps the partial attempt.
    open_work(p, "atlas.company-page")
    fill_solution(p, "atlas.company-page")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    open_passport_ready()
    wait_until(p, "document.querySelector('[data-atlas-skill=\"web.html-headings.apply\"]')?.dataset.atlasEvidence === 'independent'")
    heading_row = skill_row("web.html-headings.apply")
    heading_cells = [c.strip() for c in heading_row.locator("td").all_inner_texts()]
    assert heading_cells[1] == "Solved on your own"
    assert "Last practised" in heading_cells[0]
    assert heading_cells[2:5] == ["1", "0", "1"]
    projects = p.locator("#atlasPassportProjectsTable tbody tr")
    assert projects.count() == 2
    assert "16 / 16" in projects.nth(0).inner_text() and "Solved on your own" in projects.nth(0).inner_text()
    assert "15 / 16" in projects.nth(1).inner_text() and "Not yet complete" in projects.nth(1).inner_text()
    assert p.locator("#atlasPassportHistory li").count() == 4
    assert "Retention not assessed yet" in p.inner_text("#atlasPassportRetention")

    # History and evidence survive reload from the dedicated IndexedDB document.
    p.reload()
    p.wait_for_selector("#nav button")
    open_passport_ready()
    wait_until(p, "document.querySelector('[data-atlas-skill=\"web.html-headings.apply\"]')?.dataset.atlasEvidence === 'independent'")
    assert p.locator("#atlasPassportHistory li").count() == 4
    assert p.locator("#atlasPassportProjectsTable tbody tr").count() == 2
    assert skill_row("web.html-structure.apply").get_attribute("data-atlas-evidence") == "independent"
    assert [c.strip() for c in skill_row("web.html-structure.apply").locator("td").all_inner_texts()][2:5] == ["2", "1", "0"]
    assert skill_row("web.html-headings.apply").get_attribute("data-atlas-evidence") == "independent"
    assert [c.strip() for c in skill_row("web.html-headings.apply").locator("td").all_inner_texts()][1] == "Solved on your own"
    assert p.errors == []


def test_atlas_passport_rejected_validation_attempt_not_credited_and_warns(apage):
    """LOT A: a storage-limit validation rejection of an attempt is never credited and is explained."""
    p = apage
    seeded = p.evaluate("""async () => {
      const enc = new TextEncoder();
      const now = '2026-12-19T10:00:00.000Z';
      const cjk = '漢';
      const drafts = {};
      for (let i = 0; i < 66; i++) drafts[`atlas.bulk-${i}`] = { html: cjk.repeat(20000), css: '', updatedAt: now };
      const state = { schema: 'skilltrail.atlas', version: 1, attempts: [], helpEvents: [], drafts, revisions: {} };
      state.drafts['atlas.bulk-last'] = { html: '', css: '', updatedAt: now };
      const emptyBytes = enc.encode(JSON.stringify(state)).length;
      if (emptyBytes >= 4000000) throw Error('seed already at limit');
      const chars = Math.min(20000, Math.floor((4000000 - emptyBytes - 700) / 3));
      state.drafts['atlas.bulk-last'].html = cjk.repeat(chars);
      const text = JSON.stringify(state);
      const bytes = enc.encode(text).length;
      if (!(bytes <= 4000000 && 4000000 - bytes < 1200)) throw Error('seed not near the limit: ' + bytes);
      const db = await new Promise((ok, ko) => {
        const r = indexedDB.open('skilltrail-atlas', 1);
        r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      await new Promise((ok, ko) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put({ text, rev: 1 }, 'state');
        tx.objectStore('kv').put({ schema: 'skilltrail.atlas', version: 1, rev: 1, createdAt: now, updatedAt: now }, 'meta');
        tx.oncomplete = () => ok();
        tx.onerror = tx.onabort = () => ko(tx.error);
      });
      db.close();
      return { bytes, headRoom: 4000000 - bytes, chars };
    }""")
    assert seeded["bytes"] <= 4_000_000 and seeded["headRoom"] < 1200
    p.reload()
    p.wait_for_selector("#nav button")
    open_work(p, "atlas.html-document")
    sol = solution(p, "atlas.html-document")
    # Bypass the input/autosave timer and run the real check action directly:
    # saveCheck's validation rejection is recorded in pendingRejection and lastWriteError,
    # not in store.error(), and must still be explained by the passport.
    p.evaluate(
        """([html, css]) => {
          document.getElementById('atlasHtml').value = html;
          document.getElementById('atlasCss').value = css;
          document.querySelector('[data-action="atlas-check"]').click();
        }""",
        [sol["html"], sol["css"]],
    )
    wait_status(p, "storage-error", 10000)
    status = p.inner_text("#atlasSaveStatus")
    assert "4,000,000-byte storage limit" in status and "Not saved" in status
    act(p, "skill")
    wait_until(p, "document.getElementById('atlasPassportStorageNotice')?.textContent.includes('write refused by storage validation')")
    notice = p.inner_text("#atlasPassportStorageNotice")
    assert "write refused by storage validation" in notice
    assert "not credited here" in notice and "4,000,000-byte storage limit" in notice
    row = p.locator('[data-atlas-skill="web.html-structure.apply"]')
    assert row.get_attribute("data-atlas-evidence") == "none"
    assert [c.strip() for c in row.locator("td").all_inner_texts()][1:5] == ["Not practised yet", "0", "0", "0"]
    assert p.locator("#atlasPassportNoHistory").count() == 1
    assert "Solved on your own" not in p.inner_text("#atlasPassportSkills")
    assert p.errors == []


def test_atlas_passport_read_only_tab_does_not_credit_new_attempt(apage):
    """LOT A: read-only tab keeps confirmed evidence visible but never credits a new local attempt."""
    p = apage
    open_work(p, "atlas.html-document")
    fill_solution(p, "atlas.html-document")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"

    other = p.context.new_page()
    other.set_default_timeout(15000)
    other_errors = []
    other.on("pageerror", lambda e: other_errors.append(str(e)))
    other.goto(p.url)
    other.wait_for_selector("#nav button")
    assert "Another tab" in other.locator("#warning").inner_text()
    act(other, "skill")
    wait_until(other, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    notice = other.locator("#atlasPassportReadOnlyNotice")
    assert notice.count() == 1
    assert "Read-only ATLAS tab" in notice.inner_text() and "not saved and are not credited" in notice.inner_text()
    assert other.locator('[data-atlas-skill="web.html-structure.apply"]').get_attribute("data-atlas-evidence") == "independent"
    assert other.locator("#atlasPassportHistory li").count() == 1

    # A new check in the read-only tab looks solved in memory, but is not confirmed or credited.
    open_work(other, "atlas.css-box-model")
    fill_solution(other, "atlas.css-box-model")
    act(other, "atlas-check")
    wait_until(other, "document.getElementById('atlasOutcomeTag')?.textContent === 'Solved on your own'")
    assert "Read-only" in other.inner_text("#atlasSaveStatus")
    act(other, "skill")
    wait_until(other, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    row = other.locator('[data-atlas-skill="web.css-box-model.apply"]')
    assert row.get_attribute("data-atlas-evidence") == "none"
    assert [c.strip() for c in row.locator("td").all_inner_texts()][1:5] == ["Not practised yet", "0", "0", "0"]
    assert other.locator("#atlasPassportReadOnlyNotice").count() == 1
    assert other.locator("#atlasPassportHistory li").count() == 1
    assert len(atlas_db_state(other)["state"]["doc"]["attempts"]) == 1
    assert other_errors == []


def test_atlas_module1_guided_example_preview_widths_rendering_and_passport(apage):
    """MODULE 01: guided examples, mobile/desktop preview viewports, media-query rendering and passport credit."""
    p = apage
    open_work(p, "atlas.storefront-collection")
    assert p.locator("#atlasConceptPanel").count() == 1
    concept = p.inner_text("#atlasConceptPanel")
    assert "Concept" in concept and "Guided example" in concept
    assert "min-width" in concept and "grid-template-columns" in concept
    assert "not a full responsive rendering audit" in p.inner_text("#atlasPreviewWidthStatus")

    fill_solution(p, "atlas.storefront-collection")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    assert p.locator("#atlasChecks li.fail").count() == 0
    assert p.locator("#atlasChecks li.pass").count() == 20

    def preview_styles():
        frame = preview_frame(p, ".product-grid")
        return frame.evaluate("""() => {
          const header = getComputedStyle(document.querySelector('.header-inner'));
          const nav = getComputedStyle(document.querySelector('.site-nav'));
          const grid = getComputedStyle(document.querySelector('.product-grid'));
          const card = getComputedStyle(document.querySelector('.product-card'));
          return {
            headerDir: header.flexDirection,
            headerJustify: header.justifyContent,
            headerAlign: header.alignItems,
            navDir: nav.flexDirection,
            gridCols: grid.gridTemplateColumns.split(' ').filter(Boolean).length,
            gridGap: grid.gap,
            cardPadding: card.paddingTop,
            cardBorder: card.borderTopWidth,
          };
        }""")

    # Mobile preview: real narrow CSS viewport, media query inactive, stacked mobile base.
    act(p, "atlas-preview-width-mobile")
    wait_until(p, "document.getElementById('atlasPreview')?.classList.contains('atlas-preview-mobile') && document.getElementById('atlasPreview').clientWidth < 400")
    assert "375px mobile" in p.inner_text("#atlasPreviewWidthStatus")
    mobile = preview_styles()
    assert mobile["headerDir"] == "column" and mobile["navDir"] == "column"
    assert mobile["gridCols"] == 1
    assert mobile["gridGap"].startswith("16px")
    assert mobile["cardPadding"] == "16px" and mobile["cardBorder"] == "1px"

    # Desktop preview: real wide CSS viewport, min-width media query active, row header and three grid columns.
    act(p, "atlas-preview-width-desktop")
    wait_until(p, "document.getElementById('atlasPreview')?.classList.contains('atlas-preview-desktop') && document.getElementById('atlasPreview').clientWidth > 850")
    assert "900px desktop" in p.inner_text("#atlasPreviewWidthStatus")
    desktop = preview_styles()
    assert desktop["headerDir"] == "row"
    assert desktop["headerJustify"] == "space-between" and desktop["headerAlign"] == "center"
    assert desktop["navDir"] == "row"
    assert desktop["gridCols"] == 3
    assert desktop["gridGap"].startswith("24px")
    # Direct proof the media query is real browser CSS, not a static declaration report.
    frame = preview_frame(p, ".product-grid")
    media_state = frame.evaluate("""() => ({
      matchesDesktop: matchMedia('(min-width: 48rem)').matches,
      innerWidth: window.innerWidth,
    })""")
    assert media_state["matchesDesktop"] is True and media_state["innerWidth"] > 800

    # Desktop preview inside a narrow Academy viewport scrolls inside its shell, not the page.
    p.set_viewport_size({"width": 320, "height": 720})
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.set_viewport_size({"width": 1280, "height": 900})

    # Module 1 project solution credits all twelve skills and records its real project result once.
    act(p, "skill")
    wait_until(p, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    for skill in (
        "web.flexbox-layout.apply",
        "web.flex-alignment.apply",
        "web.grid-layout.apply",
        "web.relative-sizing.apply",
        "web.media-queries.apply",
        "web.mobile-first-layout.apply",
    ):
        row = p.locator(f'[data-atlas-skill="{skill}"]')
        assert row.get_attribute("data-atlas-evidence") == "independent", skill
        assert [c.strip() for c in row.locator("td").all_inner_texts()][2:5] == ["1", "0", "0"], skill
    projects = p.locator("#atlasPassportProjectsTable tbody tr")
    assert projects.count() == 1
    project_text = projects.first.inner_text()
    assert "responsive collection page" in project_text and "20 / 20" in project_text and "Solved on your own" in project_text
    assert "atlas:atlas.storefront-collection@1" in p.inner_text("#atlasPassportHistory")
    assert p.errors == []


def test_atlas_module1_review01_viewport_alignment_grid_limits_and_credit(apage):
    """MODULE 01 REVIEW 01: AT-M1-001 grid false positives and AT-M1-002 viewport/preview alignment."""
    p = apage
    open_work(p, "atlas.storefront-collection")
    sol = solution(p, "atlas.storefront-collection")
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"])

    def grid_styles():
        frame = preview_frame(p, ".product-grid")
        return frame.evaluate("""() => {
          const grid = getComputedStyle(document.querySelector('.product-grid'));
          const header = getComputedStyle(document.querySelector('.header-inner'));
          return {
            innerWidth: window.innerWidth,
            cols: grid.gridTemplateColumns,
            colCount: grid.gridTemplateColumns.split(' ').filter(Boolean).length,
            headerDir: header.flexDirection,
            matches48rem: matchMedia('(min-width: 48rem)').matches,
            matches64rem: matchMedia('(min-width: 64rem)').matches,
            scrollWidth: document.documentElement.scrollWidth,
          };
        }""")

    # Reference previews are real 375px/900px iframes matching the checker's static widths.
    act(p, "atlas-preview-width-mobile")
    wait_until(p, "document.getElementById('atlasPreview')?.classList.contains('atlas-preview-mobile') && document.getElementById('atlasPreview').clientWidth === 375")
    status = p.inner_text("#atlasPreviewWidthStatus")
    assert "375px mobile" in status
    assert "not a full responsive rendering audit" in status and "intermediate width" in status
    mobile = grid_styles()
    assert mobile["innerWidth"] == 375, mobile
    assert mobile["colCount"] == 1 and mobile["headerDir"] == "column" and mobile["matches48rem"] is False, mobile
    assert mobile["scrollWidth"] <= 375, mobile

    act(p, "atlas-preview-width-desktop")
    wait_until(p, "document.getElementById('atlasPreview')?.classList.contains('atlas-preview-desktop') && document.getElementById('atlasPreview').clientWidth === 900")
    assert "900px desktop" in p.inner_text("#atlasPreviewWidthStatus")
    desktop = grid_styles()
    assert desktop["innerWidth"] == 900, desktop
    assert desktop["headerDir"] == "row" and desktop["colCount"] == 3 and desktop["matches48rem"] is True, desktop
    assert desktop["matches64rem"] is False, desktop
    assert desktop["scrollWidth"] <= 900, desktop

    # AT-M1-002: 64rem is inactive at the real 900px desktop preview, so the project must fail.
    css64 = sol["css"].replace("48rem", "64rem")
    assert css64 != sol["css"]
    p.fill("#atlasCss", css64)
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert "16 / 20 deterministic checks passed." in p.inner_text("#atlasResultSummary")
    failed64 = p.locator("#atlasChecks li.fail")
    assert failed64.count() == 4
    failed64_text = " | ".join(failed64.all_inner_texts())
    assert "product grid adapts" in failed64_text and "media query" in failed64_text and "mobile-first" in failed64_text, failed64_text
    act(p, "atlas-preview-width-desktop")
    wait_until(p, "document.getElementById('atlasPreview')?.classList.contains('atlas-preview-desktop') && document.getElementById('atlasPreview').clientWidth === 900")
    after64 = grid_styles()
    assert after64["innerWidth"] == 900 and after64["colCount"] == 1 and after64["headerDir"] == "column", after64
    assert after64["matches48rem"] is True and after64["matches64rem"] is False, after64

    # AT-M1-001: zero-sized and 1000px fixed tracks must fail instead of scoring 20/20.
    for label, tracks in (("zero", "0px 0px 0px"), ("huge", "1000px 1000px 1000px")):
        variant = sol["css"].replace("grid-template-columns: 1fr 1fr 1fr", f"grid-template-columns: {tracks}")
        assert variant != sol["css"]
        p.fill("#atlasCss", variant)
        act(p, "atlas-check")
        wait_status(p, "saved")
        assert p.inner_text("#atlasOutcomeTag") == "Not yet complete", label
        assert "18 / 20 deterministic checks passed." in p.inner_text("#atlasResultSummary"), label
        failed = p.locator("#atlasChecks li.fail")
        assert failed.count() == 2, label
        failed_text = " | ".join(failed.all_inner_texts())
        assert "product grid adapts" in failed_text and "mobile-first" in failed_text, (label, failed_text)
        act(p, "atlas-preview-width-desktop")
        wait_until(p, "document.getElementById('atlasPreview')?.classList.contains('atlas-preview-desktop') && document.getElementById('atlasPreview').clientWidth === 900")
        rendered = grid_styles()
        tokens = rendered["cols"].split()
        assert rendered["innerWidth"] == 900 and len(tokens) == 3, (label, rendered)
        expected = "0" if label == "zero" else "1000"
        assert all(token == expected + "px" for token in tokens), (label, tokens)
        if label == "huge":
            assert rendered["scrollWidth"] > 900, rendered

    # Failed project attempts never credit the Grid or responsive mobile-first skills in the durable passport.
    act(p, "skill")
    wait_until(p, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    for skill in ("web.grid-layout.apply", "web.mobile-first-layout.apply"):
        row = p.locator(f'[data-atlas-skill="{skill}"]')
        assert row.get_attribute("data-atlas-evidence") == "not-yet", skill
        cells = [c.strip() for c in row.locator("td").all_inner_texts()]
        assert cells[1] == "Not yet complete" and cells[2:5] == ["0", "0", "3"], (skill, cells)
    projects = p.locator("#atlasPassportProjectsTable tbody tr")
    assert projects.count() == 3
    for index in range(projects.count()):
        text = projects.nth(index).inner_text()
        assert "Not yet complete" in text and "20 / 20" not in text, text
    # Partial credit stays honest: checks demonstrated in the same failed attempts still credit their own skills.
    assert p.locator('[data-atlas-skill="web.flexbox-layout.apply"]').get_attribute("data-atlas-evidence") == "independent"
    assert p.locator('[data-atlas-skill="web.html-structure.apply"]').get_attribute("data-atlas-evidence") == "independent"
    assert p.errors == []


def test_atlas_persists_drafts_history_attempts_help_and_progress_after_reload(apage):
    p = apage
    baseline = p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))")
    open_work(p, "atlas.css-box-model")
    sol = solution(p, "atlas.css-box-model")
    # Autosave: type a distinct draft, wait for confirmed Saved, then check.
    draft_html = sol["html"].replace("Plan your visit", "Plan your visit persisted marker.")
    p.fill("#atlasHtml", draft_html)
    p.fill("#atlasCss", sol["css"])
    assert wait_status(p, "saved") == "Saved on this device."
    assert "1 saved version" in p.inner_text("#atlasRevisionSummary")
    act(p, "atlas-hint")
    wait_status(p, "saved")
    assert "Hint 1" in p.inner_text("#atlasHints")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    assert "1 hint opened before this check" in p.inner_text("#atlasResultSummary")
    # A new edit after a check creates another autosave revision and marks the old feedback stale.
    p.fill("#atlasHtml", draft_html.replace("Plan your visit persisted marker.", "Plan your visit persisted marker plus edit."))
    assert p.locator("#atlasStaleResult").count() == 1
    assert wait_status(p, "saved") == "Saved on this device."
    assert "1 saved version" not in p.inner_text("#atlasRevisionSummary")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    # The project work item shares the same persistence path.
    open_work(p, "atlas.company-page")
    fill_solution(p, "atlas.company-page")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    # No ATLAS data in localStorage; the dedicated IndexedDB document holds everything.
    assert p.evaluate("Object.keys(localStorage).filter((k) => k.toLowerCase().includes('atlas')).length") == 0
    assert p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))") == baseline
    state = atlas_db_state(p)
    assert state["meta"]["schema"] == "skilltrail.atlas" and state["meta"]["version"] == 2
    doc = state["state"]["doc"]
    assert doc["schema"] == "skilltrail.atlas" and doc["version"] == 2
    assert doc["javascript"]["schema"] == "skilltrail.atlas.javascript" and doc["javascript"]["version"] == 2
    assert "persisted marker plus edit." in doc["drafts"]["atlas.css-box-model"]["html"]
    assert doc["drafts"]["atlas.company-page"]["html"] and doc["drafts"]["atlas.company-page"]["css"]
    revisions = doc["revisions"]["atlas.css-box-model"]
    assert len(revisions) >= 4, [r["kind"] for r in revisions]
    assert {r["kind"] for r in revisions} >= {"autosave", "check"}
    assert any("Plan your visit persisted marker plus edit." in r["html"] for r in revisions)
    assert len([a for a in doc["attempts"] if a["activityId"] == "atlas.css-box-model"]) >= 2
    project_attempts = [a for a in doc["attempts"] if a["activityId"] == "atlas.company-page"]
    assert project_attempts and project_attempts[-1]["passed"] is True
    assert project_attempts[-1]["evaluationRef"] == "atlas:atlas.company-page@1"
    assert all(isinstance(c.get("ok"), bool) for c in project_attempts[-1]["checks"])
    assert any(e["activityId"] == "atlas.css-box-model" and e["index"] == 1 for e in doc["helpEvents"])
    assert any(r["id"].startswith("atlas-revision-") for r in revisions)

    act(p, "atlas-home")
    assert "2 of 14 work items checked successfully" in p.inner_text("#atlasSessionSummary")
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "2 of 14 work items checked successfully" in p.inner_text("#atlasSessionSummary")
    assert p.inner_text("#atlasSaveStatus") == "Saved on this device."
    act(p, "atlas-open-atlas.css-box-model")
    wait_status(p, "saved")
    assert "persisted marker plus edit." in p.input_value("#atlasHtml")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    assert "1 hint opened before this check" in p.inner_text("#atlasResultSummary")
    assert "Hint 1" in p.inner_text("#atlasHints")
    assert p.locator("#atlasHint1").count() == 1
    assert p.locator("#atlasHint2").count() == 0
    assert "saved version" in p.inner_text("#atlasRevisionSummary")
    assert p.locator("#atlasChecks li.pass").count() >= 4
    assert p.errors == []


def test_atlas_preview_reflects_solution_css_in_sandbox(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    fill_solution(p, "atlas.css-box-model")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    styles = frame.evaluate("""() => {
      const card = document.querySelector('.card');
      const s = getComputedStyle(card);
      const body = getComputedStyle(document.body);
      return { boxSizing: s.boxSizing, padding: s.paddingTop, border: s.borderTopWidth, margin: s.marginTop, bodyColor: body.color };
    }""")
    assert styles["boxSizing"] == "border-box"
    assert styles["padding"] == "24px"
    assert styles["border"] == "1px"
    assert styles["margin"] == "24px"
    assert styles["bodyColor"] == "rgb(32, 40, 43)"
    assert frame.locator("text=Plan your visit").count() == 1
    assert p.errors == []


def test_atlas_cascade_declaration_order_matches_evaluation_and_preview(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    sol = solution(p, "atlas.css-box-model")
    # padding-top 40px is cancelled by the later padding: 0 in the same rule.
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"].replace("padding: 24px;", "padding-top: 40px;\n  padding: 0;"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text=".card padding").count() == 1
    frame = preview_frame(p, ".card")
    styles = frame.evaluate("""() => {
      const s = getComputedStyle(document.querySelector('.card'));
      return { top: s.paddingTop, right: s.paddingRight, bottom: s.paddingBottom, left: s.paddingLeft };
    }""")
    assert styles == {"top": "0px", "right": "0px", "bottom": "0px", "left": "0px"}
    # Legitimate alternative: repeated padding, last declaration wins in both evaluator and real preview.
    p.fill("#atlasCss", sol["css"].replace("padding: 24px;", "padding: 4px;\n  padding: 24px;"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    assert frame.evaluate("getComputedStyle(document.querySelector('.card')).paddingTop") == "24px"
    assert p.errors == []


def test_atlas_invisible_inherited_text_is_refused_and_visible_in_preview(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    sol = solution(p, "atlas.css-box-model")
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"] + "\nbody { font-size: 0; }\n")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text="No contradictory CSS").count() == 1
    frame = preview_frame(p, ".card")
    size = frame.evaluate("""() => ({
      body: getComputedStyle(document.body).fontSize,
      card: getComputedStyle(document.querySelector('.card')).fontSize,
      hasText: document.querySelector('.card').textContent.includes('Plan your visit'),
    })""")
    assert size == {"body": "0px", "card": "0px", "hasText": True}
    # Legitimate alternative: positive inherited size renders and passes.
    p.fill("#atlasCss", sol["css"] + "\nbody { font-size: 16px; }\n")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    assert frame.evaluate("getComputedStyle(document.querySelector('.card')).fontSize") == "16px"
    assert p.errors == []


def test_atlas_transparent_colours_are_refused_and_reflected_in_preview(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    sol = solution(p, "atlas.css-box-model")
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"].replace("border: 1px solid #d6dde0;", "border: 2px solid rgba(0,0,0,0);"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text=".card visible border").count() == 1
    frame = preview_frame(p, ".card")
    border = frame.evaluate("""() => {
      const s = getComputedStyle(document.querySelector('.card'));
      return { width: s.borderTopWidth, style: s.borderTopStyle, color: s.borderTopColor };
    }""")
    assert border == {"width": "2px", "style": "solid", "color": "rgba(0, 0, 0, 0)"}
    # Visible alpha > 0 border passes and renders its real colour.
    p.fill("#atlasCss", sol["css"].replace("border: 1px solid #d6dde0;", "border: 2px solid rgba(0,0,0,0.2);"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    assert frame.evaluate("getComputedStyle(document.querySelector('.card')).borderTopColor") == "rgba(0, 0, 0, 0.2)"
    # Link colour rgba(...,0) in css-selectors is refused and rendered transparent.
    open_work(p, "atlas.css-selectors")
    sel = solution(p, "atlas.css-selectors")
    p.fill("#atlasHtml", sel["html"])
    p.fill("#atlasCss", sel["css"] + "\na { color: rgba(0,0,0,0); }\n")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text="a visible color").count() == 1
    frame = preview_frame(p, ".site-header")
    assert frame.evaluate("getComputedStyle(document.querySelector('a')).color") == "rgba(0, 0, 0, 0)"
    assert p.errors == []


def test_atlas_body_class_shared_between_evaluation_and_preview(apage):
    p = apage
    open_work(p, "atlas.css-selectors")
    sel = solution(p, "atlas.css-selectors")
    html = sel["html"].replace("<body>", '<body class="design">')
    css = sel["css"].replace("body {", "body.design {").replace("color: #20282b;", "color: #123456;")
    p.fill("#atlasHtml", html)
    p.fill("#atlasCss", css)
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    assert p.locator("#atlasChecks li.fail").count() == 0
    frame = preview_frame(p, ".site-header")
    state = frame.evaluate("""() => ({
      bodyClass: document.body.className,
      bodyColor: getComputedStyle(document.body).color,
    })""")
    assert state == {"bodyClass": "design", "bodyColor": "rgb(18, 52, 86)"}
    assert p.errors == []


def test_atlas_keyboard_shortcut_responsive_and_accessible_controls(apage):
    p = apage
    open_atlas(p)
    p.set_viewport_size({"width": 320, "height": 720})
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    act(p, "atlas-open-atlas.css-selectors")
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Labels and keyboard activation of the editor/button.
    assert p.locator('label[for="atlasHtml"]').inner_text() == "HTML"
    assert p.locator('label[for="atlasCss"]').inner_text() == "CSS"
    p.locator("#atlasHtml").focus()
    fill_solution(p, "atlas.css-selectors")
    p.locator("#atlasHtml").focus()
    p.keyboard.press("Control+Enter")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    # Native button activates with Enter from the keyboard.
    p.locator('[data-action="atlas-hint"]').first.focus()
    p.keyboard.press("Enter")
    assert "Hint 1" in p.inner_text("#atlasHints")
    box = p.locator("#atlasPreview").bounding_box()
    assert box and box["width"] <= 320 and box["height"] > 0
    p.set_viewport_size({"width": 1280, "height": 900})
    p.locator('[data-action="atlas-home"]').first.click()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert p.errors == []


def test_atlas_malicious_content_is_sanitized_and_cannot_escape_the_sandbox(apage):
    p = apage
    ctx = p.context
    base_url = p.url
    baseline_storage = p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))")
    requests, dialogs, downloads, popups = [], [], [], []
    p.on("request", lambda r: requests.append(r.url))
    p.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))
    p.on("download", lambda d: downloads.append(d.suggested_filename))
    ctx.on("page", lambda pg: popups.append(pg.url))
    open_work(p, "atlas.html-document")
    requests.clear()
    payload_html = """<!doctype html>
<html>
  <head>
    <title>unsafe</title>
    <meta http-equiv="refresh" content="0;url=http://127.0.0.1:9/refresh">
    <link rel="stylesheet" href="http://127.0.0.1:9/link.css">
  </head>
  <body onload="window.__atlasXss=1">
    <script>window.__atlasXss=1; parent.postMessage('x','*');</script>
    <img src="http://127.0.0.1:9/img.png" onerror="window.__atlasXss=1">
    <svg onload="window.__atlasXss=1"><script>window.__atlasXss=1</script></svg>
    <iframe src="http://127.0.0.1:9/frame"></iframe>
    <object data="http://127.0.0.1:9/object"></object>
    <form action="http://127.0.0.1:9/form"><input name="q"><button formaction="http://127.0.0.1:9/button">Go</button></form>
    <a id="ext" href="http://127.0.0.1:9/ext" onclick="window.__atlasXss=1">External</a>
    <a id="js" href="javascript:alert(1)">JS</a>
    <a id="internal" href="#ok">Internal</a>
    <section id="ok" onclick="window.__atlasXss=1" style="background:url(http://127.0.0.1:9/bg.png)">Safe text</section>
  </body>
</html>"""
    payload_css = """body { color: #20282b; background: url(http://127.0.0.1:9/bg.png); }
@import url("http://127.0.0.1:9/import.css");
a { color: expression(alert(1)); }
@font-face { font-family: Evil; src: url("http://127.0.0.1:9/f.woff2"); }
"""
    p.fill("#atlasHtml", payload_html)
    p.fill("#atlasCss", payload_css)
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    diag = p.inner_text("#atlasDiagnostics")
    assert "removed" in diag and "unsafe HTML" in diag and "@import" in diag and "event attributes" in diag
    assert p.locator("#atlasChecks li.fail").count() >= 1
    assert p.locator("#atlasChecks li.fail", has_text="Safe, supported HTML and CSS").count() == 1
    # No request to the synthetic targets, no dialog, popup or download.
    assert not [u for u in requests if "127.0.0.1:9" in u or "evil" in u], requests
    assert dialogs == [] and downloads == [] and popups == []
    assert p.evaluate("window.__atlasXss") is None
    assert p.url == base_url
    assert p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))") == baseline_storage
    frame = preview_frame(p, "#ok")
    # The frame has its own strict CSP and contains only sanitized markup.
    csp = frame.evaluate("document.querySelector('meta[http-equiv=\"Content-Security-Policy\"]').content")
    assert "default-src 'none'" in csp and "script-src 'none'" in csp
    frame_state = frame.evaluate("""() => ({
      html: document.documentElement.outerHTML,
      text: document.body.innerText,
      dangerous: document.querySelectorAll('script,iframe,img,svg,form,input,button,object,embed').length,
      events: document.querySelectorAll('[onclick],[onload],[onerror],[onmouseover]').length,
      styled: document.querySelectorAll('[style]').length,
      links: [...document.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')]),
      internalHref: document.querySelector('#internal')?.getAttribute('href'),
      safeText: document.querySelector('#ok')?.textContent,
      background: getComputedStyle(document.body).backgroundImage,
      color: getComputedStyle(document.body).color,
      xss: window.__atlasXss,
    })""")
    assert " ".join(frame_state["text"].split()) == "External JS Internal Safe text"
    assert frame_state["dangerous"] == 0 and frame_state["events"] == 0 and frame_state["styled"] == 0
    assert frame_state["internalHref"] == "about:srcdoc#ok"
    assert frame_state["safeText"] == "Safe text"
    assert frame_state["background"] == "none"
    assert frame_state["color"] == "rgb(32, 40, 43)"
    assert frame_state["xss"] is None
    assert "127.0.0.1:9" not in frame_state["html"] and "javascript:" not in frame_state["html"]
    assert "@import" not in frame_state["html"] and "expression" not in frame_state["html"]
    # Storage and parent DOM are unreachable from the sandboxed unique origin.
    isolation = frame.evaluate("""() => {
      const out = {};
      try { localStorage.setItem('x', '1'); out.storage = 'accessible'; } catch (e) { out.storage = e.name; }
      try { out.parentDoc = window.parent.document.body.textContent.slice(0, 20); } catch (e) { out.parentDoc = e.name; }
      try { out.cookie = document.cookie; } catch (e) { out.cookie = e.name; }
      return out;
    }""")
    assert isolation["storage"] == "SecurityError"
    assert isolation["parentDoc"] == "SecurityError"
    assert isolation["cookie"] in ("", "SecurityError")
    # Clicking the only surviving link is an internal fragment navigation inside the preview; top URL is untouched.
    frame.evaluate("document.querySelector('#internal').click()")
    wait_frame(frame, "location.hash === '#ok' && document.querySelector(':target')?.id === 'ok'")
    assert p.url == base_url
    assert dialogs == [] and downloads == [] and popups == []
    assert not [u for u in requests if "127.0.0.1:9" in u], requests
    assert p.errors == []


def test_atlas_internal_links_and_skip_link_work_in_sandboxed_preview(apage):
    p = apage
    open_work(p, "atlas.html-accessibility")
    fill_solution(p, "atlas.html-accessibility")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    wait_status(p, "saved")
    frame = preview_frame(p, "#main")
    parent_url = p.url
    assert frame.locator("text=Skip to main content").count() == 1
    frame.locator('a[href$="#main"]').first.click()
    wait_frame(frame, "location.hash === '#main' && document.querySelector(':target')?.id === 'main'")
    state = frame.evaluate("""() => ({
      hash: location.hash,
      target: document.querySelector(':target')?.id ?? null,
      main: document.querySelector('main#main')?.id ?? null,
      skipHref: document.querySelector('a')?.getAttribute('href'),
    })""")
    assert state == {"hash": "#main", "target": "main", "main": "main", "skipHref": "about:srcdoc#main"}
    # Internal navigation links to other fragment targets work too, without touching the parent URL.
    frame.locator('a[href$="#contact"]').first.click()
    wait_frame(frame, "location.hash === '#contact' && document.querySelector(':target')?.id === 'contact'")
    assert frame.evaluate("document.querySelector(':target')?.textContent.includes('Contact')") is True
    assert p.url == parent_url
    assert p.errors == []


def test_atlas_shows_saving_until_storage_confirms(apage):
    p = apage
    open_work(p, "atlas.html-document")
    p.evaluate("""() => {
      const desc = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
      window.__origOnComplete = desc;
      window.__atlasTxPending = false;
      window.__atlasDelayedCount = 0;
      Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
        configurable: true,
        get() { return desc.get.call(this); },
        set(fn) {
          desc.set.call(this, function(ev) {
            const self = this;
            window.__atlasTxPending = true;
            setTimeout(() => {
              window.__atlasDelayedCount++;
              window.__atlasTxPending = false;
              fn.call(self, ev);
            }, 900);
          });
        },
      });
    }""")
    sol = solution(p, "atlas.html-document")
    p.fill("#atlasHtml", sol["html"])
    assert p.evaluate("document.getElementById('atlasSaveStatus').dataset.saveState") == "saving"
    assert p.inner_text("#atlasSaveStatus") == "Saving…"
    wait_until(p, "window.__atlasTxPending === true", 10000)
    assert p.inner_text("#atlasSaveStatus") == "Saving…"
    assert "Saved on this device" not in p.inner_text("#atlasSaveStatus")
    assert wait_status(p, "saved", 10000) == "Saved on this device."
    assert p.evaluate("window.__atlasDelayedCount >= 1") is True
    doc = atlas_db_state(p)["state"]["doc"]
    assert doc["drafts"]["atlas.html-document"]["html"] == sol["html"]
    assert p.errors == []


def test_atlas_native_backup_export_restore_blank_profile_and_double_import(apage, tmp_path):
    p = apage
    base_url = p.url
    open_work(p, "atlas.html-document")
    act(p, "atlas-hint")
    wait_status(p, "saved")
    fill_solution(p, "atlas.html-document")
    act(p, "atlas-check")
    wait_status(p, "saved")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    act(p, "atlas-home")
    wait_status(p, "saved")
    with p.expect_download() as dl:
        act(p, "atlas-export")
    download = dl.value
    assert download.suggested_filename.startswith("skilltrail-atlas-") and download.suggested_filename.endswith(".json")
    file = tmp_path / "skilltrail-atlas-backup.json"
    download.save_as(str(file))
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.includes('ATLAS backup complete')")
    backup = json.loads(file.read_text(encoding="utf-8"))
    assert backup["format"] == "skilltrail.atlas.backup" and backup["version"] == 2
    data = backup["data"]
    assert data["schema"] == "skilltrail.atlas" and data["version"] == 2
    assert data["javascript"]["schema"] == "skilltrail.atlas.javascript" and data["javascript"]["version"] == 2
    sol = solution(p, "atlas.html-document")
    assert data["drafts"]["atlas.html-document"]["html"] == sol["html"]
    assert len(data["revisions"]["atlas.html-document"]) >= 1
    assert len(data["attempts"]) == 1 and data["attempts"][0]["evaluationRef"] == "atlas:atlas.html-document@1"
    assert len(data["attempts"][0]["checks"]) >= 7 and all(isinstance(c["ok"], bool) for c in data["attempts"][0]["checks"])
    assert len(data["helpEvents"]) == 1 and data["helpEvents"][0]["activityId"] == "atlas.html-document"

    # Restore into a completely blank browser profile (new context).
    ctx2 = p.context.browser.new_context(accept_downloads=True)
    page2 = ctx2.new_page()
    page2.set_default_timeout(15000)
    errors = []
    page2.on("pageerror", lambda e: errors.append(str(e)))
    page2.goto(base_url)
    page2.wait_for_selector("#nav button")
    open_atlas(page2)
    assert "0 of 14 work items checked successfully" in page2.inner_text("#atlasSessionSummary")
    page2.set_input_files("#atlasImport", str(file))
    page2.wait_for_selector("#atlasImportBox")
    preview = page2.inner_text("#atlasImportPreview")
    assert "new record" in preview and "already here" in preview and "conflict" in preview
    assert page2.locator('[data-action="atlas-import-confirm"]').count() == 1
    page2.click('[data-action="atlas-import-confirm"]')
    wait_until(page2, "document.getElementById('atlasBackupStatus').textContent.startsWith('Imported:')")
    wait_status(page2, "saved")
    assert "1 of 14 work items checked successfully" in page2.inner_text("#atlasSessionSummary")
    state2 = atlas_db_state(page2)
    doc2 = state2["state"]["doc"]
    counts_before = (
        len(doc2["attempts"]),
        len(doc2["helpEvents"]),
        len(doc2["revisions"]["atlas.html-document"]),
        len(doc2["drafts"]),
    )
    open_work(page2, "atlas.html-document")
    wait_status(page2, "saved")
    assert page2.input_value("#atlasHtml") == sol["html"]
    assert page2.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    assert page2.locator("#atlasHint1").count() == 1
    assert page2.locator("#atlasChecks li.pass").count() >= 7
    # Restored native backup produces the real passport evidence (guidance only, once).
    act(page2, "skill")
    wait_until(page2, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    restored_row = page2.locator('[data-atlas-skill="web.html-structure.apply"]')
    assert restored_row.get_attribute("data-atlas-evidence") == "with-help"
    assert [c.strip() for c in restored_row.locator("td").all_inner_texts()][2:5] == ["0", "1", "0"]
    assert page2.locator("#atlasPassportHistory li").count() == 1
    open_work(page2, "atlas.html-document")
    wait_status(page2, "saved")

    # Double import: preview shows duplicates and confirming adds nothing.
    act(page2, "atlas-home")
    wait_status(page2, "saved")
    page2.set_input_files("#atlasImport", str(file))
    page2.wait_for_selector("#atlasImportBox")
    preview2 = page2.inner_text("#atlasImportPreview")
    assert "0 new records" in preview2 and "already here" in preview2
    page2.click('[data-action="atlas-import-confirm"]')
    wait_until(page2, "document.getElementById('atlasBackupStatus').textContent.startsWith('Imported:')")
    wait_status(page2, "saved")
    doc3 = atlas_db_state(page2)["state"]["doc"]
    assert (
        len(doc3["attempts"]),
        len(doc3["helpEvents"]),
        len(doc3["revisions"]["atlas.html-document"]),
        len(doc3["drafts"]),
    ) == counts_before
    page2.reload()
    page2.wait_for_selector("#nav button")
    open_atlas(page2)
    assert "1 of 14 work items checked successfully" in page2.inner_text("#atlasSessionSummary")
    # Double import did not double attribution: same single guided success in the passport.
    act(page2, "skill")
    wait_until(page2, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    after_double_row = page2.locator('[data-atlas-skill="web.html-structure.apply"]')
    assert after_double_row.get_attribute("data-atlas-evidence") == "with-help"
    assert [c.strip() for c in after_double_row.locator("td").all_inner_texts()][2:5] == ["0", "1", "0"]
    assert page2.locator("#atlasPassportHistory li").count() == 1
    assert errors == []
    ctx2.close()


def test_atlas_backup_conflicts_keep_current_and_bad_files_are_refused(apage, tmp_path):
    p = apage
    open_work(p, "atlas.html-document")
    fill_solution(p, "atlas.html-document")
    act(p, "atlas-check")
    wait_status(p, "saved")
    act(p, "atlas-home")
    wait_status(p, "saved")
    with p.expect_download() as dl:
        act(p, "atlas-export")
    file = tmp_path / "base.json"
    dl.value.save_as(str(file))
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.includes('ATLAS backup complete')")
    backup = json.loads(file.read_text(encoding="utf-8"))
    original_html = backup["data"]["drafts"]["atlas.html-document"]["html"]

    # Local edit after the export: current draft must win on import conflict.
    act(p, "atlas-open-atlas.html-document")
    wait_status(p, "saved")
    current_html = original_html.replace("Harbor &amp; Pine", "Harbor &amp; Pine local edit")
    assert current_html != original_html
    p.fill("#atlasHtml", current_html)
    wait_status(p, "saved")
    act(p, "atlas-home")
    wait_status(p, "saved")
    before = atlas_db_state(p)["state"]["doc"]
    p.set_input_files("#atlasImport", str(file))
    p.wait_for_selector("#atlasImportBox")
    preview = p.inner_text("#atlasImportPreview")
    assert "conflict" in preview and "kept" in preview and "Drafts:" in preview
    p.click('[data-action="atlas-import-confirm"]')
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.startsWith('Imported:')")
    wait_status(p, "saved")
    assert "conflict" in p.inner_text("#atlasBackupStatus") and "kept your current version" in p.inner_text("#atlasBackupStatus")
    after = atlas_db_state(p)["state"]["doc"]
    assert after["drafts"]["atlas.html-document"]["html"] == current_html
    assert after["drafts"]["atlas.html-document"]["html"] != original_html
    assert len(after["attempts"]) == len(before["attempts"])
    assert len(after["revisions"]["atlas.html-document"]) == len(before["revisions"]["atlas.html-document"])

    # Corrupted / incompatible files are refused completely before any write.
    state_before = atlas_db_state(p)
    cases = [
        ("bad-json.json", "{not json", "not valid JSON"),
        ("wrong-format.json", json.dumps({**backup, "format": "wrong.format"}), "format must be"),
        ("newer-version.json", json.dumps({**backup, "version": 3}), "unsupported version"),
    ]
    bad_data = json.loads(json.dumps(backup))
    bad_data["data"]["attempts"] = [{"id": "forged"}]
    cases.append(("bad-data.json", json.dumps(bad_data), "attempt"))
    for name, content, expected in cases:
        path = tmp_path / name
        path.write_text(content, encoding="utf-8")
        p.set_input_files("#atlasImport", str(path))
        wait_until(p, "document.getElementById('atlasImportError')?.textContent.includes(" + repr(expected) + ")")
        assert "Nothing imported" in p.inner_text("#atlasImportError")
        assert p.locator('[data-action="atlas-import-confirm"]').count() == 0
        assert atlas_db_state(p) == state_before


def test_atlas_storage_quota_failure_reports_storage_error_and_preserves_draft(apage, tmp_path):
    p = apage
    open_work(p, "atlas.html-document")
    p.evaluate("""() => {
      const orig = IDBObjectStore.prototype.put;
      window.__origPut = orig;
      IDBObjectStore.prototype.put = function(value, key) {
        if (key === 'state') throw new DOMException('Synthetic IndexedDB quota failure', 'QuotaExceededError');
        return orig.call(this, value, key);
      };
    }""")
    sol = solution(p, "atlas.html-document")
    marker_html = sol["html"].replace("Outdoor furniture made from reused wood.", "Quota failure marker preserved.")
    p.fill("#atlasHtml", marker_html)
    wait_status(p, "storage-error", 10000)
    status_text = p.inner_text("#atlasSaveStatus")
    assert "Storage error" in status_text and "Not saved" in status_text and "no room left" in status_text
    assert "Saved on this device" not in status_text
    assert "Quota failure marker preserved." in p.input_value("#atlasHtml")
    assert atlas_db_state(p)["state"] is None, "the failed transaction did not write a partial state"
    # A successful-looking check under the same failed store is only an
    # optimistic memory result: it must never credit the durable passport.
    p.fill("#atlasHtml", marker_html)
    p.fill("#atlasCss", sol["css"])
    act(p, "atlas-check")
    wait_status(p, "storage-error", 10000)
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    assert atlas_db_state(p)["state"] is None
    # Export still captures the on-screen draft so nothing is silently lost.
    act(p, "atlas-home")
    with p.expect_download() as dl:
        act(p, "atlas-export")
    exported = tmp_path / "unsaved-export.json"
    dl.value.save_as(str(exported))
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.includes('ATLAS backup complete')")
    data = json.loads(exported.read_text(encoding="utf-8"))
    assert "Quota failure marker preserved." in data["data"]["drafts"]["atlas.html-document"]["html"]
    assert "not saved" in p.inner_text("#atlasBackupStatus")
    act(p, "skill")
    wait_until(p, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    assert p.locator("#atlasPassportStorageNotice").count() == 1
    notice = p.inner_text("#atlasPassportStorageNotice")
    assert "not confirmed as saved and are not credited" in notice
    assert "no room left" in notice
    row = p.locator('[data-atlas-skill="web.html-structure.apply"]')
    assert row.get_attribute("data-atlas-evidence") == "none"
    assert [c.strip() for c in row.locator("td").all_inner_texts()][1:5] == ["Not practised yet", "0", "0", "0"]
    assert p.locator("#atlasPassportNoHistory").count() == 1
    assert "Solved on your own" not in p.inner_text("#atlasPassportSkills")
    assert p.errors == []


def test_atlas_storage_interrupted_transaction_reports_not_saved_and_keeps_draft(apage):
    p = apage
    open_work(p, "atlas.html-document")
    p.evaluate("""() => {
      const orig = IDBObjectStore.prototype.put;
      window.__origPut = orig;
      IDBObjectStore.prototype.put = function(value, key) {
        if (key === 'state') throw new DOMException('Synthetic interrupted transaction', 'AbortError');
        return orig.call(this, value, key);
      };
    }""")
    sol = solution(p, "atlas.html-document")
    marker_html = sol["html"].replace("Outdoor furniture made from reused wood.", "Interrupted marker preserved.")
    p.fill("#atlasHtml", marker_html)
    wait_status(p, "storage-error", 10000)
    text = p.inner_text("#atlasSaveStatus")
    assert "Storage error" in text and "interrupted before confirmation" in text and "Not saved" in text
    assert "Interrupted marker preserved." in p.input_value("#atlasHtml")
    assert atlas_db_state(p)["state"] is None
    assert p.errors == []


def test_atlas_two_tabs_read_only_resume_keeps_typed_draft_and_history(apage):
    p = apage
    open_work(p, "atlas.html-document")
    sol = solution(p, "atlas.html-document")
    first_html = sol["html"].replace("Outdoor furniture made from reused wood.", "First tab marker.")
    p.fill("#atlasHtml", first_html)
    wait_status(p, "saved")
    other = p.context.new_page()
    other.set_default_timeout(15000)
    other_errors = []
    other.on("pageerror", lambda e: other_errors.append(str(e)))
    other.goto(p.url)
    other.wait_for_selector("#nav button")
    assert "Another tab" in other.locator("#warning").inner_text()
    open_work(other, "atlas.html-document")
    wait_until(other, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'read-only'")
    assert "Read-only" in other.inner_text("#atlasSaveStatus")
    assert "Another tab" in other.inner_text("#atlasSaveStatus")
    assert "First tab marker." in other.input_value("#atlasHtml")
    # The read-only tab never writes; its typed draft is kept on screen/session.
    readonly_html = first_html.replace("First tab marker.", "Read-only tab marker.")
    other.fill("#atlasHtml", readonly_html)
    assert "Read-only" in other.inner_text("#atlasSaveStatus")
    assert "Read-only tab marker." in other.input_value("#atlasHtml")
    assert "First tab marker." in atlas_db_state(other)["state"]["doc"]["drafts"]["atlas.html-document"]["html"]
    assert other.locator('[data-action="resume-writing"]').count() == 0
    # Explicit resume only after the writing tab closes; reloaded page restores the typed draft as a new revision.
    p.close()
    other.locator('[data-action="resume-writing"]').wait_for(timeout=10000)
    other.locator('[data-action="resume-writing"]').click()
    other.wait_for_selector("#nav button")
    assert "Another tab" not in other.locator("#warning").inner_text()
    open_work(other, "atlas.html-document")
    wait_status(other, "saved", 10000)
    assert "Read-only tab marker." in other.input_value("#atlasHtml")
    assert "First tab marker." not in other.input_value("#atlasHtml")
    doc = atlas_db_state(other)["state"]["doc"]
    assert doc["drafts"]["atlas.html-document"]["html"] == readonly_html
    revisions = doc["revisions"]["atlas.html-document"]
    assert any("First tab marker." in r["html"] for r in revisions)
    assert any("Read-only tab marker." in r["html"] for r in revisions)
    assert any(r["kind"] == "import" for r in revisions)
    assert other_errors == []


def test_atlas_historical_unknown_references_reopen_and_credit_nothing(apage, tmp_path):
    """PERSISTENCE REVIEW 01 AP-001: unknown historical version stays readable/writable after reopen and credits no skill."""
    p = apage
    legacy_html = "<p>Legacy é 漢 😀</p>"
    now = "2026-12-19T10:00:00.000Z"
    state = {
        "schema": "skilltrail.atlas",
        "version": 1,
        "attempts": [
            {
                "id": "attempt-legacy-v999",
                "activityId": "atlas.html-document",
                "version": 999,
                "evaluationRef": "atlas:atlas.html-document@999",
                "at": now,
                "passed": True,
                "checks": [{"id": "legacy-check", "ok": True}],
                "helpEventIds": [],
                "outcome": "independent",
            }
        ],
        "helpEvents": [],
        "drafts": {"atlas.html-document": {"html": legacy_html, "css": "", "updatedAt": now}},
        "revisions": {"atlas.html-document": [{"id": "rev-legacy", "at": now, "kind": "import", "html": legacy_html, "css": ""}]},
    }
    backup = {"format": "skilltrail.atlas.backup", "version": 1, "exportedAt": "2026-12-19T10:00:01.000Z", "data": state}
    path = tmp_path / "legacy-v999.json"
    path.write_text(json.dumps(backup, ensure_ascii=False), encoding="utf-8")
    open_atlas(p)
    p.set_input_files("#atlasImport", str(path))
    p.wait_for_selector("#atlasImportBox")
    assert "3 new records to add" in p.inner_text("#atlasImportPreview")
    p.click('[data-action="atlas-import-confirm"]')
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.startsWith('Imported:')")
    wait_status(p, "saved")
    doc = atlas_db_state(p)["state"]["doc"]
    assert doc["attempts"][0]["evaluationRef"] == "atlas:atlas.html-document@999"
    assert doc["drafts"]["atlas.html-document"]["html"] == legacy_html
    assert p.evaluate("async (d) => (await import('/atlas/contract.mjs')).creditedSkills(d)", doc) == {}

    # Close and reopen the exact same saved document: it must stay writable, not become unreadable/read-only.
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    wait_status(p, "saved")
    assert "Storage error" not in p.inner_text("#atlasSaveStatus")
    doc2 = atlas_db_state(p)["state"]["doc"]
    assert doc2["attempts"][0]["evaluationRef"] == "atlas:atlas.html-document@999"
    assert doc2["drafts"]["atlas.html-document"]["html"] == legacy_html
    assert p.evaluate("async (d) => (await import('/atlas/contract.mjs')).creditedSkills(d)", doc2) == {}
    p.click('[data-action="atlas-open-atlas.html-document"]')
    p.wait_for_selector("#atlasHtml")
    assert p.input_value("#atlasHtml") == legacy_html
    p.fill("#atlasHtml", "<h1>Still writable after reopen</h1>")
    wait_status(p, "saved")
    doc3 = atlas_db_state(p)["state"]["doc"]
    assert doc3["drafts"]["atlas.html-document"]["html"] == "<h1>Still writable after reopen</h1>"
    assert doc3["attempts"][0]["evaluationRef"] == "atlas:atlas.html-document@999"
    assert p.evaluate("async (d) => (await import('/atlas/contract.mjs')).creditedSkills(d)", doc3) == {}
    # The durable passport keeps the unknown historical attempt visible but credits nothing.
    act(p, "skill")
    wait_until(p, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    assert p.locator("#atlasPassportUnresolved").count() == 1
    unresolved_text = p.inner_text("#atlasPassportUnresolved")
    assert "atlas:atlas.html-document@999" in unresolved_text and "not credited to any skill" in unresolved_text
    assert p.locator("#atlasPassport [data-atlas-skill]").count() == TOTAL_SKILLS
    for row in p.locator("#atlasPassport [data-atlas-skill]").all():
        assert row.get_attribute("data-atlas-evidence") == "none"
        assert [c.strip() for c in row.locator("td").all_inner_texts()][2:5] == ["0", "0", "0"]
    history_item = p.locator('#atlasPassportHistory li[data-atlas-attempt="attempt-legacy-v999"]')
    assert history_item.count() == 1
    assert history_item.get_attribute("data-atlas-known") == "false"
    assert "not recognised: preserved, not credited" in history_item.inner_text()
    assert p.errors == []


def test_atlas_export_refuses_indented_utf8_backup_above_byte_limit(apage):
    """PERSISTENCE REVIEW 01 AP-002: compact state under 4 MB but indented JSON over 5,000,000 UTF-8 bytes is never exported."""
    p = apage
    seeded = p.evaluate("""async () => {
      const now = '2026-12-19T10:00:00.000Z';
      const checks = Array.from({ length: 100 }, (_, c) => ({ id: 'c' + c, ok: true }));
      const attempts = Array.from({ length: 1000 }, (_, a) => ({
        id: 'a' + a,
        activityId: 'atlas.html-document',
        version: 999,
        evaluationRef: 'atlas:atlas.html-document@999',
        at: now,
        passed: true,
        checks,
        helpEventIds: [],
        outcome: 'independent',
      }));
      const state = { schema: 'skilltrail.atlas', version: 1, attempts, helpEvents: [], drafts: {}, revisions: {} };
      const text = JSON.stringify(state);
      const db = await new Promise((ok, ko) => {
        const r = indexedDB.open('skilltrail-atlas', 1);
        r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      await new Promise((ok, ko) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put({ text, rev: 1 }, 'state');
        tx.objectStore('kv').put({ schema: 'skilltrail.atlas', version: 1, rev: 1, createdAt: now, updatedAt: now }, 'meta');
        tx.oncomplete = () => ok();
        tx.onerror = () => ko(tx.error);
        tx.onabort = () => ko(tx.error);
      });
      db.close();
      const encoder = new TextEncoder();
      const backup = { format: 'skilltrail.atlas.backup', version: 1, exportedAt: now, data: state };
      return {
        stateChars: text.length,
        stateBytes: encoder.encode(text).length,
        prettyBackupBytes: encoder.encode(JSON.stringify(backup, null, 1)).length,
      };
    }""")
    assert seeded["stateChars"] < 4_000_000
    assert seeded["stateBytes"] < 4_000_000
    assert seeded["prettyBackupBytes"] > 5_000_000
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    wait_status(p, "saved")
    downloads = []
    p.on("download", lambda d: downloads.append(d))
    act(p, "atlas-export")
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.includes('ATLAS backup was not exported')")
    status = p.inner_text("#atlasBackupStatus")
    assert "UTF-8 bytes after JSON indentation" in status
    assert "5,000,000-byte limit" in status
    assert "No complete ATLAS backup was produced" in status
    assert "ATLAS backup complete" not in status
    assert downloads == [], "an oversized native backup must not be downloaded"
    assert wait_status(p, "saved") == "Saved on this device."
    assert p.errors == []


def test_atlas_unsaved_draft_blocks_complete_export_and_offers_raw_recovery(apage, tmp_path):
    """PERSISTENCE REVIEW 01 AP-003: a rejected newer draft is preserved, never silently omitted from a 'complete' export, and has separate raw recovery."""
    p = apage
    open_work(p, "atlas.html-document")
    old_html = "<h1>Old saved draft</h1>"
    p.fill("#atlasHtml", old_html)
    wait_status(p, "saved")
    assert atlas_db_state(p)["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == old_html

    big_html = "<p>" + "x" * 20000 + "</p>"
    assert len(big_html) > 20000
    p.evaluate("""(value) => {
      const el = document.getElementById('atlasHtml');
      el.removeAttribute('maxlength');
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }""", big_html)
    wait_status(p, "storage-error", 10000)
    status_text = p.inner_text("#atlasSaveStatus")
    assert "Storage error" in status_text and "Not saved" in status_text and "size limit" in status_text
    assert "Saved on this device" not in status_text
    assert p.evaluate("document.getElementById('atlasHtml').value") == big_html
    assert atlas_db_state(p)["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == old_html
    assert p.evaluate("JSON.parse(sessionStorage.getItem('skilltrail.atlas.draft'))['atlas.html-document'].html") == big_html

    # A later successful write (hint) must not hide or replace the newer rejected draft.
    act(p, "atlas-hint")
    wait_atlas_db(p, lambda s: len(s["state"]["doc"]["helpEvents"]) == 1)
    wait_status(p, "storage-error", 10000)
    assert "Not saved" in p.inner_text("#atlasSaveStatus")
    assert p.evaluate("document.getElementById('atlasHtml').value") == big_html
    assert atlas_db_state(p)["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == old_html

    # Navigating home immediately after typing flushes what can be saved; export must not claim complete coverage of the rejected draft.
    act(p, "atlas-home")
    p.wait_for_selector('[data-action="atlas-export-recovery"]')
    assert "Not saved" in p.inner_text("#atlasSaveStatus")
    downloads = []
    p.on("download", lambda d: downloads.append(d))
    act(p, "atlas-export")
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.includes('ATLAS backup was not exported')")
    backup_status = p.inner_text("#atlasBackupStatus")
    assert "not in the saved native document" in backup_status
    assert "No complete ATLAS backup was produced" in backup_status
    assert "ATLAS backup complete" not in backup_status
    assert downloads == []

    # Distinct explicit raw-text recovery (plain text, not an importable native backup).
    with p.expect_download() as dl:
        act(p, "atlas-export-recovery")
    assert dl.value.suggested_filename.endswith(".txt")
    recovery = tmp_path / "recovery.txt"
    dl.value.save_as(str(recovery))
    content = recovery.read_text(encoding="utf-8")
    assert "NOT A NATIVE BACKUP" in content
    assert "cannot be imported" in content
    assert "WORK ITEM: atlas.html-document" in content
    assert big_html in content
    assert old_html not in content
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.startsWith('Raw draft recovery downloaded')")

    # Reload: the newer rejected draft is still shown and recoverable, still not claimed saved, saved DB unchanged.
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    wait_status(p, "storage-error", 10000)
    assert "Not saved" in p.inner_text("#atlasSaveStatus")
    assert p.locator('[data-action="atlas-export-recovery"]').count() == 1
    assert atlas_db_state(p)["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == old_html
    act(p, "atlas-open-atlas.html-document")
    p.wait_for_selector("#atlasHtml")
    assert p.input_value("#atlasHtml") == big_html
    # Fixing the draft to a valid size saves it normally and supersedes the stale rejected session draft.
    fixed_html = "<h1>Fixed draft after rejection</h1>"
    p.fill("#atlasHtml", fixed_html)
    wait_status(p, "saved")
    assert atlas_db_state(p)["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == fixed_html
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    wait_status(p, "saved")
    assert p.locator('[data-action="atlas-export-recovery"]').count() == 0
    act(p, "atlas-open-atlas.html-document")
    p.wait_for_selector("#atlasHtml")
    assert p.input_value("#atlasHtml") == fixed_html
    assert p.errors == []


def test_atlas_unsaved_draft_survives_navigation_and_session_storage_failure(apage, tmp_path):
    """PERSISTENCE REVIEW 01 AP-003: immediate navigation flushes valid edits; unavailable sessionStorage still preserves/recoveries the on-screen draft."""
    p = apage
    open_work(p, "atlas.html-document")
    typed_quick = "<h1>Typed just before leaving</h1>"
    p.fill("#atlasHtml", typed_quick)
    p.click('[data-action="atlas-home"]')
    wait_status(p, "saved")
    with p.expect_download() as dl:
        act(p, "atlas-export")
    quick_file = tmp_path / "quick.json"
    dl.value.save_as(str(quick_file))
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.includes('ATLAS backup complete')")
    quick_backup = json.loads(quick_file.read_text(encoding="utf-8"))
    assert quick_backup["data"]["drafts"]["atlas.html-document"]["html"] == typed_quick

    act(p, "atlas-open-atlas.html-document")
    p.wait_for_selector("#atlasHtml")
    p.evaluate("""() => {
      const fail = function() { throw new DOMException('sessionStorage unavailable', 'SecurityError'); };
      for (const name of ['getItem', 'setItem', 'removeItem']) {
        const orig = Storage.prototype[name];
        Storage.prototype[name] = function(...args) {
          if (this === window.sessionStorage) return fail();
          return orig.apply(this, args);
        };
      }
    }""")
    big_html = "<p>" + "y" * 20005 + "</p>"
    p.evaluate("""(value) => {
      const el = document.getElementById('atlasHtml');
      el.removeAttribute('maxlength');
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }""", big_html)
    wait_status(p, "storage-error", 10000)
    assert "Not saved" in p.inner_text("#atlasSaveStatus")
    assert p.evaluate("document.getElementById('atlasHtml').value") == big_html
    act(p, "atlas-home")
    p.wait_for_selector('[data-action="atlas-export-recovery"]')
    with p.expect_download() as dl2:
        act(p, "atlas-export-recovery")
    recovery = tmp_path / "recovery-no-session.txt"
    dl2.value.save_as(str(recovery))
    recovery_text = recovery.read_text(encoding="utf-8")
    assert "NOT A NATIVE BACKUP" in recovery_text and big_html in recovery_text
    act(p, "atlas-open-atlas.html-document")
    p.wait_for_selector("#atlasHtml")
    assert p.input_value("#atlasHtml") == big_html
    assert p.errors == []


def test_atlas_newer_rejected_draft_is_not_replaced_by_older_successful_save(apage, tmp_path):
    """PERSISTENCE REVIEW 01 AP-003: when an older save finally commits, the newer rejected draft stays current and blocks a 'complete' export."""
    p = apage
    open_work(p, "atlas.html-document")
    p.evaluate("""() => {
      window.__atlasPutSeen = false;
      const origPut = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function(value, key) {
        if (key === 'state') window.__atlasPutSeen = true;
        return origPut.call(this, value, key);
      };
      const desc = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
      window.__origOnComplete = desc;
      window.__atlasDelayedCount = 0;
      Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
        configurable: true,
        get() { return desc.get.call(this); },
        set(fn) {
          desc.set.call(this, function(ev) {
            const self = this;
            setTimeout(() => {
              window.__atlasDelayedCount++;
              fn.call(self, ev);
            }, 1500);
          });
        },
      });
    }""")
    older_html = "<h1>Older valid save</h1>"
    p.fill("#atlasHtml", older_html)
    wait_until(p, "window.__atlasPutSeen === true", 10000)
    big_html = "<p>" + "z" * 20007 + "</p>"
    p.evaluate("""(value) => {
      const el = document.getElementById('atlasHtml');
      el.removeAttribute('maxlength');
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }""", big_html)
    wait_status(p, "storage-error", 10000)
    wait_until(p, "window.__atlasDelayedCount >= 1", 10000)
    saved = wait_atlas_db(p, lambda s: s["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == older_html)
    assert saved["state"]["doc"]["drafts"]["atlas.html-document"]["html"] == older_html
    # The older save succeeded, but the newer rejected draft remains current on screen and not claimed saved.
    assert p.evaluate("document.getElementById('atlasHtml').value") == big_html
    wait_status(p, "storage-error", 10000)
    assert "Not saved" in p.inner_text("#atlasSaveStatus")
    assert "Saved on this device" not in p.inner_text("#atlasSaveStatus")
    act(p, "atlas-home")
    p.wait_for_selector('[data-action="atlas-export-recovery"]')
    downloads = []
    p.on("download", lambda d: downloads.append(d))
    act(p, "atlas-export")
    wait_until(p, "document.getElementById('atlasBackupStatus').textContent.includes('ATLAS backup was not exported')")
    assert "not in the saved native document" in p.inner_text("#atlasBackupStatus")
    assert downloads == []
    with p.expect_download() as dl:
        act(p, "atlas-export-recovery")
    recovery = tmp_path / "recovery-older-save.txt"
    dl.value.save_as(str(recovery))
    text = recovery.read_text(encoding="utf-8")
    assert big_html in text and older_html not in text
    act(p, "atlas-open-atlas.html-document")
    p.wait_for_selector("#atlasHtml")
    assert p.input_value("#atlasHtml") == big_html
    assert p.errors == []
