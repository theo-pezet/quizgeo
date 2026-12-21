"""Core learner flows of the Finance lab (Claude's audit scenarios, 14 Dec 2026)."""
import json

from conftest import act, open_mode, saved, cac_answer


def test_loads_without_errors(page):
    assert page.errors == []
    assert page.locator("#warning").inner_text().strip() == ""


def test_training_case_and_pending_attempt_saved(page):
    open_mode(page, "train")
    import re
    assert re.search(r"finance-v2-\w+-100001", page.locator(".lesson").inner_text())
    assert "Simulated" in page.locator(".lesson").inner_text()
    assert "train" in saved(page)["pending"]


def test_correct_answer_is_independent_and_focus_moves(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', cac_answer(page))
    page.click("#answers button.primary")
    assert "1/1 correct · Solved on your own" in page.locator("#review").inner_text()
    assert page.evaluate("document.activeElement.id") == "review"


def test_double_submit_records_one_attempt(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', cac_answer(page))
    page.click("#answers button.primary")
    if page.locator("#answers button.primary").count():
        page.click("#answers button.primary")
    assert len(saved(page)["attempts"]) == 1


def test_retry_next_case_and_hint_are_labelled(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', cac_answer(page))
    page.click("#answers button.primary")
    act(page, "retry")
    assert "Solved with the worked solution" in page.locator(".tag").first.inner_text()
    act(page, "next")
    assert page.locator(".tag").first.inner_text() == "Counts as: Solved on your own"
    act(page, "hint")
    assert "Solved with guidance · CAC hint 1" in page.locator(".tag").first.inner_text()
    page.reload()
    page.wait_for_selector("#nav button")
    s = saved(page)
    labels = [e["label"] for e in s["helpEvents"] if e["attemptId"] == s["pending"]["train"]["id"]]
    assert labels == ["CAC hint 1"]


def test_invalid_input_refused_accessibly(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', "1,000")
    page.click("#answers button.primary")
    assert "at most two decimal" in page.locator("#error").inner_text()
    assert page.get_attribute('input[name="paidMediaCAC"]', "aria-invalid") == "true"


def test_recommendation_is_escaped(page):
    open_mode(page, "pro")
    page.fill("#decision", '<img src=x onerror="window.__x=1">')
    act(page, "note")
    act(page, "skill")
    for s in page.locator("details summary").all():
        s.click()
    assert page.evaluate("window.__x") is None


def test_second_tab_is_read_only(page, context, base_url):
    other = context.new_page()
    other.goto(base_url)
    other.wait_for_selector("#warning:not(:empty)")
    assert "Another tab" in other.locator("#warning").inner_text()


def test_corrupt_save_left_untouched(page):
    page.evaluate("localStorage.setItem('skilltrail.academy.finance.v3','{broken')")
    page.reload()
    page.wait_for_selector("#warning:not(:empty)")
    assert "unreadable" in page.locator("#warning").inner_text()
    assert page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") == "{broken"


def test_v1_history_visible_in_passport(page):
    v1 = {"version": 1, "seed": 7, "attempts": [{"caseId": "finance-v1-3", "kind": "independent", "score": 4,
          "correctKeys": ["grossProfit", "roas", "grossMarginRate", "paidMediaCAC"], "answers": {},
          "at": "2026-12-12T10:00:00Z"}], "recommendations": {"finance-v1-3": "Keep budget"}}
    page.evaluate("v => localStorage.setItem('skilltrail.academy.finance.v1', v)", json.dumps(v1))
    page.reload()
    page.wait_for_selector("#nav button")
    act(page, "skill")
    assert "finance-v1-3" in page.locator("main").text_content()


def test_no_horizontal_overflow_at_320px(page):
    """Sentier V2 Lot 2: every destination stays reachable and fits at 320 px.

    Mobile uses the bottom tab bar (Today · Learn · Missions · Passport · More);
    More exposes Reviews, Library, Backup and Settings. Legacy action aliases
    (home, route, lab, mission, book, skill) remain reachable.
    """
    page.set_viewport_size({"width": 320, "height": 700})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for tab in ["today", "learn", "missions", "passport", "more"]:
        page.locator(f'#tabbar [data-nav="{tab}"]:visible').click()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), tab
    for action in ["review", "book", "backup", "settings"]:
        page.locator('#tabbar [data-nav="more"]:visible').click()
        page.locator(f'#main [data-action="{action}"]:visible').first.click()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), action
    # Historical aliases: home/route from Today, lab via Learn, mission, skill, book.
    act(page, "home")
    act(page, "route")
    act(page, "lab")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "learn"
    act(page, "mission")
    act(page, "skill")
    act(page, "home")
    page.locator('#tabbar [data-nav="more"]:visible').click()
    act(page, "book")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "library-alias"


def test_contrast_meets_wcag_aa_in_both_themes(page):
    open_mode(page, "pro")
    script = """() => {
      const lum = c => { const [r,g,b] = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4 }); return 0.2126*r+0.7152*g+0.0722*b };
      const bg = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (c && !c.endsWith(', 0)') && c !== 'transparent') return c; e = e.parentElement } return 'rgb(255,255,255)' };
      const bad = [];
      for (const e of document.querySelectorAll('main *, nav *')) {
        if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') continue;
        const a = lum(s.color), b = lum(bg(e)); const r = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
        const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
        if (r < (big ? 3 : 4.5)) bad.push(e.tagName + ' ' + r.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
      }
      return bad;
    }"""
    assert page.evaluate(script) == []
    page.evaluate("document.body.classList.add('dark')")
    assert page.evaluate(script) == []


def test_controls_have_accessible_names(page):
    open_mode(page, "pro")
    unnamed = page.evaluate("""[...document.querySelectorAll('input,select,textarea,button')].filter(e =>
        !(e.getAttribute('aria-label') || [...(e.labels || [])].map(l => l.textContent).join('') || e.textContent).trim()
      ).map(e => e.outerHTML.slice(0, 80))""")
    assert unnamed == []


def test_v2_save_migrates_and_stays_untouched(page):
    import pathlib
    v2 = (pathlib.Path(__file__).parents[1] / "fixtures" / "v2-abb5743.json").read_text()
    page.evaluate("v => localStorage.setItem('skilltrail.academy.finance.v2', v)", v2)
    page.reload()
    page.wait_for_selector("#nav button")
    assert page.locator("#warning").inner_text().strip() == ""
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', "1")
    page.click("#answers button.primary")
    assert page.evaluate("localStorage.getItem('skilltrail.academy.finance.v2')") == v2
    assert len(saved(page)["attempts"]) == len(json.loads(v2)["attempts"]) + 1
    act(page, "skill")
    assert "Keep the budget until retention data arrives." in page.locator("main").text_content()


def test_backup_keeps_unreadable_save_and_set_aside_recovers(page):
    """Fixed audit defect D2 (Bedrock lot 3)."""
    page.evaluate("localStorage.setItem('skilltrail.academy.finance.v3','{broken')")
    page.reload()
    page.wait_for_selector("#warning:not(:empty)")
    with page.expect_download() as dl:
        page.locator('#recovery [data-action="export"]').click()
    bundle = json.loads(open(dl.value.path()).read())
    assert bundle["raw"]["skilltrail.academy.finance.v3"] == "{broken"
    act(page, "aside-ask")
    page.locator('[data-action="aside-confirm"]').click()
    page.wait_for_load_state()
    page.wait_for_selector("#nav button")
    assert page.locator("#warning").inner_text().strip() == ""
    kept = page.evaluate("""Object.keys(localStorage).filter(k => k.startsWith('skilltrail.academy.finance.quarantine.'))
        .map(k => localStorage.getItem(k))""")
    assert kept == ["{broken"]


def test_import_preview_then_merge_without_duplicates(page, tmp_path):
    import pathlib
    v2 = (pathlib.Path(__file__).parents[1] / "fixtures" / "v2-abb5743.json").read_text()
    file = tmp_path / "old-export.json"
    file.write_text(v2)
    act(page, "skill")
    page.set_input_files("#importFile", str(file))
    page.wait_for_selector('[data-action="import-confirm"]')
    preview = page.locator("#importPreview").inner_text()
    assert "new records" in preview
    assert saved(page) is None, "preview changes nothing"
    page.locator('[data-action="import-confirm"]').click()
    assert "Imported" in page.locator("#importPreview").inner_text()
    n = len(saved(page)["attempts"])
    assert n == len(json.loads(v2)["attempts"])
    page.set_input_files("#importFile", str(file))
    page.wait_for_selector('[data-action="import-confirm"]')
    assert "0 new records" in page.locator("#importPreview").inner_text()
    page.locator('[data-action="import-cancel"]').click()
    assert len(saved(page)["attempts"]) == n
    assert page.errors == []


def test_calculator_rounds_and_chains(page):
    """Fixed audit defect D1 (Bedrock lot 5)."""
    open_mode(page, "train")
    page.locator("#calc").evaluate("f => f.closest('details').open = true")
    page.fill('#calc input[name="left"]', "18000")
    page.fill('#calc input[name="right"]', "597")
    page.click("#calc button.btn:not([data-action])")
    assert page.locator("#calc output").inner_text() == "30.15"
    assert "Exact: 30.1507537688" in page.locator("#calcExact").inner_text()
    act(page, "calc-reuse")
    page.select_option('#calc select[name="op"]', "×")
    page.fill('#calc input[name="right"]', "597")
    page.click("#calc button.btn:not([data-action])")
    assert page.locator("#calc output").inner_text() == "18000"
    page.fill('input[name="paidMediaCAC"]', cac_answer(page) + " €")
    page.click("#answers button.primary")
    assert "1/1 correct · Solved on your own" in page.locator("#review").inner_text()


def test_favicon_and_no_missing_resources(page, base_url):
    """Fixed audit defect D3 (Bedrock lot 5)."""
    assert page.evaluate("!!document.querySelector('link[rel~=icon]')")
    page.wait_for_timeout(300)
    assert page.failed == []


def _wait_version(page, expected):
    for _ in range(60):
        if expected in page.inner_text("#versionBadge"):
            return
        page.wait_for_timeout(100)
    raise AssertionError(f"version badge never showed {expected!r}: {page.inner_text('#versionBadge')!r}")


def test_ux003_version_badge_local_packaged_invalid_and_absent(page):
    """UX-003: local build shows no invented SHA; valid version.json shows QA5/release SHAs; invalid/missing fall back honestly."""
    badge = page.locator("#versionBadge")
    _wait_version(page, "Version locale non packagée")
    assert badge.get_attribute("title") == "Build local ou fichier version.json absent : aucune version packagée vérifiée."
    assert badge.get_attribute("data-version-state") == "local"
    assert page.evaluate("document.querySelector('#versionBadge').dataset.versionState") == "local"
    # A valid packaged metadata file is displayed discreetly with full SHAs in the title.
    source = "a" * 40
    product = "b" * 40
    payload = {
        "schema": "skilltrail.academy.version",
        "version": 1,
        "release": "qa5",
        "source": source,
        "product": product,
        "pyodide": "314.0.8",
        "packages": ["numpy", "pandas", "matplotlib", "scipy", "tzdata"],
        "unexpectedPrivate": "must-not-appear",
    }
    page.route("**/version.json", lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps(payload)))
    page.reload()
    page.wait_for_selector("#nav button")
    _wait_version(page, "QA5 · source aaaaaaaa · produit bbbbbbbb")
    title = badge.get_attribute("title")
    assert source in title and product in title and "Pyodide 314.0.8" in title and "must-not-appear" not in title
    assert page.evaluate("document.querySelector('#versionBadge').dataset.versionState") == "packaged"
    assert page.errors == []
    # Invalid metadata never claims a version.
    page.unroute("**/version.json")
    page.route("**/version.json", lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps({"schema": "skilltrail.academy.version", "version": 1, "release": "qa5", "source": "short"})))
    page.reload()
    page.wait_for_selector("#nav button")
    _wait_version(page, "Version non vérifiée")
    assert "invalide" in badge.get_attribute("title")
    assert page.evaluate("document.querySelector('#versionBadge').dataset.versionState") == "invalid"
    # Missing file (404) behaves as a local build.
    page.unroute("**/version.json")
    page.route("**/version.json", lambda route: route.fulfill(status=404, content_type="application/json", body="{}"))
    page.reload()
    page.wait_for_selector("#nav button")
    _wait_version(page, "Version locale non packagée")
    assert page.evaluate("document.querySelector('#versionBadge').dataset.versionState") == "local"
    page.unroute("**/version.json")
    assert page.errors == []


def test_theme_is_remembered(page):
    dark = page.evaluate("document.body.classList.contains('dark')")
    act(page, "theme")
    page.reload()
    page.wait_for_selector("#nav button")
    assert page.evaluate("document.body.classList.contains('dark')") != dark


def test_unit_mismatch_explained(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', "30.15 %")
    page.click("#answers button.primary")
    assert "percentage" in page.locator("#error").inner_text()
    assert page.get_attribute('input[name="paidMediaCAC"]', "aria-invalid") == "true"
    assert "A unit is optional" in page.locator("main").inner_text()


def test_lesson_records_help_only_when_shown(page):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-acquisition")
    act(page, "l-lesson-acq.cac")  # Light lesson, step 0: context only
    act(page, "mode-train")
    assert page.locator(".tag").first.inner_text() == "Counts as: Solved on your own"
    act(page, "mode-learn")
    act(page, "step-next")  # formula shown
    act(page, "mode-train")
    assert "Solved with a reference · lesson formula" in page.locator(".tag").first.inner_text()


def test_library_example_is_separate_from_definition(page):
    open_mode(page, "train")
    act(page, "book")
    page.fill("#search", "cac")
    page.locator('#formulaList details[data-index="0"] > summary').click()
    assert "reference recorded" in page.locator("#aid").inner_text()
    page.locator('#formulaList details[data-example="0"] > summary').click()
    assert "worked example recorded" in page.locator("#aid").inner_text()
    act(page, "mode-train")
    assert "Solved with guidance" in page.locator(".tag").first.inner_text()


def test_full_restore_resumes_open_exercise(page, context, base_url, tmp_path):
    open_mode(page, "train")
    act(page, "hint")
    act(page, "skill")
    with page.expect_download() as dl:
        act(page, "export")
    file = tmp_path / "backup.json"
    file.write_text(open(dl.value.path()).read())
    other = context.browser.new_context(accept_downloads=True).new_page()
    other.goto(base_url)
    other.wait_for_selector("#nav button")
    act(other, "skill")
    other.set_input_files("#importFile", str(file))
    other.wait_for_selector("#restoreSession")
    other.check("#restoreSession")
    other.locator('[data-action="import-confirm"]').click()
    assert "Open exercise restored: Training" in other.locator("#importPreview").inner_text()
    open_mode(other, "train")
    assert "CAC hint 1" in other.locator(".tag").first.inner_text()
    other.fill('input[name="paidMediaCAC"]', cac_answer(other))
    other.click("#answers button.primary")
    assert "Solved with guidance" in other.locator("#review").inner_text()
