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
