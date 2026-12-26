"""Mission Run a quarter: decisions saved once, refresh-safe, invalid
budgets refused, debrief separating luck from decisions, second tab
read-only."""
from conftest import act, saved
from test_lessons import CONTRAST


def open_quarter(page):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-executive")
    act(page, "l-lesson-mission.quarter")
    act(page, "l-item-mission.quarter|quarter")


def play(page, search, why="Test"):
    page.fill("#quarterWhy", why)
    page.fill('#quarterMonth input[name="Search"]', str(search))
    page.locator("#quarterMonth button").click()


def test_quarter_once_per_month_and_refresh(page, base_url):
    open_quarter(page)
    act(page, "l-gstart-mission.quarter")
    game = saved(page)["games"][0]
    assert game["months"] == [] and game["model"] == {"id": "quarter", "version": 1}
    # Double validation: one month only.
    page.fill("#quarterWhy", "Keep, then learn.")
    page.locator("#quarterMonth button").dblclick()
    page.wait_for_selector("text=Month 2 of 3")
    assert len(saved(page)["games"][0]["months"]) == 1
    # Invalid budget: refused, nothing simulated.
    play(page, 45000)
    assert "Nothing was simulated" in page.inner_text(".quarter")
    assert len(saved(page)["games"][0]["months"]) == 1
    # Refresh mid-quarter: same game, same month, same figures.
    before = page.inner_text(".quarter table")
    page.reload()
    page.wait_for_selector("#nav button")
    open_quarter(page)
    assert "Month 2 of 3" in page.inner_text(".quarter")
    assert page.inner_text(".quarter table") == before
    play(page, 25000, "Search looked cheaper at the margin.")
    play(page, 25000, "Hold.")
    text = page.inner_text(".quarter")
    assert "Debrief" in text and "Expected" in text and "Hindsight" in text
    assert [m["month"] for m in saved(page)["games"][0]["months"]] == [1, 2, 3]
    page.check('input[name="analysis"][value="2"]')
    page.fill("#quarterAnalysis", "Month 1 was unlucky; I moved too slowly.")
    page.locator("#quarterDebrief button").click()
    g = saved(page)["games"][0]
    assert g["closedAt"] and g["debrief"]["ratings"] == {"analysis": 2}
    act(page, "l-gnew-mission.quarter")
    games = saved(page)["games"]
    assert len(games) == 2 and games[0]["months"] == g["months"]
    assert page.evaluate(CONTRAST) == []
    assert page.errors == []


def test_quarter_second_tab_cannot_play(page, context, base_url):
    open_quarter(page)
    act(page, "l-gstart-mission.quarter")
    other = context.new_page()
    other.goto(base_url)
    other.wait_for_selector("#nav button")
    open_quarter(other)
    assert other.locator("#quarterMonth").count() == 0
    assert "can be read here, not played" in other.inner_text(".quarter")
    assert saved(page)["games"][0]["months"] == []
    other.close()


ROW_HEIGHTS = "[...document.querySelectorAll('.quarter tbody tr')].map((r) => r.getBoundingClientRect().height)"


def test_quarter_shows_the_month_just_played_on_a_phone(page):
    """The new results are visible without scrolling sideways, and a refused month keeps what was typed."""
    open_quarter(page)
    act(page, "l-gstart-mission.quarter")
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.locator("#monthResult").count() == 0
    play(page, 45000, "Search looks <cheap>.")
    assert "Nothing was simulated" in page.inner_text(".quarter")
    assert page.input_value("#quarterWhy") == "Search looks <cheap>."
    assert page.input_value('#quarterMonth input[name="Search"]') == "45000"
    assert page.input_value('#quarterMonth input[name="Social"]') == "20000"
    for month in (1, 2, 3):
        play(page, 20000)
        if month == 3:
            break
        assert page.evaluate("document.activeElement.id") == "monthResult"
        assert f"Results of month {month}" in page.inner_text("#monthResult")
        for width in (320, 390):
            page.set_viewport_size({"width": width, "height": 844})
            for cell in page.locator("#monthResult td:last-child").all():
                box = cell.bounding_box()
                assert box["x"] >= 0 and box["x"] + box["width"] <= width, box
            assert page.evaluate("document.documentElement.scrollWidth") <= width
            assert max(page.evaluate(ROW_HEIGHTS)) < 80, "row names must not break letter by letter"
        assert page.input_value("#quarterWhy") == ""
        shown = page.inner_text("#monthResult tbody tr:first-child td:last-child")
        full = page.evaluate("[...document.querySelectorAll('.quarter table')].at(-1).querySelectorAll('tbody tr')[9].lastElementChild.textContent")
        assert shown == full, "same figure as the full table"
    assert max(page.evaluate(ROW_HEIGHTS)) < 100
    text = page.inner_text(".quarter")
    assert "Quarter finished" in text and "deciding the next one" not in text
    assert page.evaluate("document.activeElement.id") == "quarterDebriefTitle"
    assert page.errors == []


def test_quarter_on_a_phone(page, base_url):
    page.set_viewport_size({"width": 390, "height": 844})
    open_quarter(page)
    act(page, "l-gstart-mission.quarter")
    # The figures come first: no field is opened, so no keyboard hides them.
    assert page.evaluate("document.activeElement.id") == "quarterMonthTitle"
    for _ in range(3):
        play(page, 25000)
    text = page.inner_text(".quarter")
    assert "Hindsight: your totals, best split" in text and "With the same money each month" in text
    # The four answers of a question sit on two rows of two.
    tops = page.eval_on_selector_all('input[name="risk"]', "els => els.map((e) => Math.round(e.getBoundingClientRect().top))")
    assert tops[0] == tops[1] < tops[2] == tops[3]
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.evaluate(CONTRAST) == []


def test_a_mission_with_a_wrong_answer_is_started(page, base_url):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-budgeting")
    act(page, "l-lesson-mission.qbr")
    assert "Not started" in page.inner_text("aside")
    act(page, "l-item-mission.qbr|pnl")
    for i in range(3):
        page.locator("main form input[type=text], main form input:not([type])").nth(i).fill("1")
    page.locator("main form button.primary").first.click()
    page.wait_for_selector("text=€190,000 = −4.32%")
    assert "0/4 steps solved" in page.inner_text("aside") and "Not started" not in page.inner_text("aside")


def test_an_answer_built_on_rounded_answers_is_accepted_and_said(page, base_url):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-experimentation")
    lesson = page.evaluate("async () => { const { LESSONS } = await import('/content/index.mjs'); for (const l of LESSONS) for (const e of l.exercises ?? []) if (e.generator.id === 'exp.lift') return [l.id, e.id]; }")
    act(page, f"l-lesson-{lesson[0]}")
    act(page, "l-tab-practice")
    act(page, f"l-item-{lesson[0]}|{lesson[1]}")
    values = page.evaluate("async () => { const { EXERCISES } = await import('/exercises/registry.mjs'); const e = EXERCISES['exp.lift@3'](1); const f = Object.fromEntries(e.fields.map((x) => [x.key, x.expected])); return [f.a, f.b, f.b - f.a, 100 * (f.b / f.a - 1), f.rel].map((x) => x.toFixed(2)); }")
    assert values[3] != values[4]
    for i, value in enumerate(values[:4]):
        page.locator("main form input[type=text], main form input:not([type])").nth(i).fill(value)
    page.locator("main form button.primary").first.click()
    page.wait_for_selector("text=Accepted: you started from your rounded answers")
    assert "incorrect" not in page.inner_text("main")


def test_a_wrong_choice_is_explained_on_a_phone(page, base_url):
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-executive")
    act(page, "l-lesson-mission.quarter")
    act(page, "l-item-mission.quarter|cash")
    fields = page.locator("main form input:not([type=radio])")
    fields.nth(0).fill("156800")
    fields.nth(1).fill("-16000")
    page.locator('main form label:has-text("Ad spend is not a cost") input').check()
    page.locator("main form button.primary").first.click()
    page.wait_for_selector("text=Ads are a cost, and they are paid this month")
    assert "= −€16,000" in page.inner_text("main") and "€−" not in page.inner_text("main")
    assert page.evaluate("document.documentElement.scrollWidth <= 390")
