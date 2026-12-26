"""Creators: the three exercises on a phone, then the orders that the code counts."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_creator_lesson(page):
    open_lesson(page, "acquisition", "acq.creators")
    assert "The number of followers says little" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("views", "days", "deal"):
        act(page, f"l-item-acq.creators|{item}")
        fill_expected(page, f"ex:acq.creators/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "acq.creators"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []






def test_the_orders_of_the_code_are_named(page):
    open_lesson(page, "acquisition", "acq.creators")
    act(page, "l-tab-practice")
    act(page, "l-item-acq.creators|days")
    raw = page.evaluate("""(seed) => import('/exercises/creators.mjs').then((m) => m.creatorDays(Number(seed)).raw)""", str(saved(page)["pending"]["ex:acq.creators/days"]["caseId"].split("-")[-1]))
    for key, value in (("usual", raw["before"]), ("added", raw["code"]), ("result", round(raw["code"] * (raw["leaves"] - raw["off"]) - raw["fee"], 2))):
        page.fill(f'#item input[name="{key}"]', str(value))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "This is two weeks" in text and "This is what the code counts" in text and "only the orders with the code" in text, text
