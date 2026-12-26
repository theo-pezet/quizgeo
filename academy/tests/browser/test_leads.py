"""Selling to companies: the three exercises on a phone, then the silent quote."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_lead_lesson(page):
    open_lesson(page, "acquisition", "acq.leads")
    assert "Several people decide" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("source", "quotes", "goal"):
        act(page, f"l-item-acq.leads|{item}")
        fill_expected(page, f"ex:acq.leads/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "acq.leads"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []






def test_the_silent_quote_is_named(page):
    open_lesson(page, "acquisition", "acq.leads")
    act(page, "l-tab-practice")
    act(page, "l-item-acq.leads|quotes")
    raw = page.evaluate("""(seed) => import('/exercises/leads.mjs').then((m) => m.openQuotes(Number(seed)).raw)""", str(saved(page)["pending"]["ex:acq.leads/quotes"]["caseId"].split("-")[-1]))
    paper = sum(x["amount"] for x in raw["quotes"])
    everything = sum(x["amount"] * raw["chances"][x["stage"]] / 100 for x in raw["quotes"])
    silent = next(x["name"] for x in raw["quotes"] if x["days"] > 90)
    for key, value in (("paper", paper), ("expected", everything), ("missing", raw["goal"] - raw["signed"] - paper)):
        page.fill(f'#item input[name="{key}"]', str(round(value, 2)))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert f"{silent} has been silent" in text and "counts the quotes on paper" in text, text
