"""Core learner flows of the Finance lab (Claude's audit scenarios, 14 Dec 2026)."""
import json

from conftest import act, open_mode, saved


def test_loads_without_errors(page):
    assert page.errors == []
    assert page.locator("#warning").inner_text().strip() == ""


def test_training_case_and_pending_attempt_saved(page):
    open_mode(page, "train")
    assert "finance-v1-100001" in page.locator(".lesson").inner_text()
    assert "train" in saved(page)["pending"]


def test_correct_answer_is_independent_and_focus_moves(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', "30.15")
    page.click("#answers button.primary")
    assert "1/1 correct · Solved on your own" in page.locator("#review").inner_text()
    assert page.evaluate("document.activeElement.id") == "review"


def test_double_submit_records_one_attempt(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', "30.15")
    page.click("#answers button.primary")
    if page.locator("#answers button.primary").count():
        page.click("#answers button.primary")
    assert len(saved(page)["attempts"]) == 1


def test_retry_next_case_and_hint_are_labelled(page):
    open_mode(page, "train")
    page.fill('input[name="paidMediaCAC"]', "30.15")
    page.click("#answers button.primary")
    act(page, "retry")
    assert "Solved with the worked solution" in page.locator(".tag").first.inner_text()
    act(page, "next")
    assert page.locator(".tag").first.inner_text() == "Counts as: Solved on your own"
    act(page, "hint")
    assert "Solved with a hint · CAC hint 1" in page.locator(".tag").first.inner_text()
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
    page.set_viewport_size({"width": 320, "height": 700})
    for name in ["home", "route", "lab", "mission", "book", "skill"]:
        act(page, name)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name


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
    page.fill('input[name="paidMediaCAC"]', "30.15 €")
    page.click("#answers button.primary")
    assert "1/1 correct · Solved on your own" in page.locator("#review").inner_text()


def test_favicon_and_no_missing_resources(page, base_url):
    """Fixed audit defect D3 (Bedrock lot 5)."""
    assert page.evaluate("!!document.querySelector('link[rel~=icon]')")
    page.wait_for_timeout(300)
    assert page.failed == []


def test_theme_is_remembered(page):
    dark = page.evaluate("document.body.classList.contains('dark')")
    act(page, "theme")
    page.reload()
    page.wait_for_selector("#nav button")
    assert page.evaluate("document.body.classList.contains('dark')") != dark
