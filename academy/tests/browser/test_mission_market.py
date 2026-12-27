"""The marketplace wants all our products, from one sale to the advice."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_marketplace_from_one_sale_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "l-lesson-mission.market")
    assert "Shall we put everything there?" in page.locator("#main").inner_text()
    for item in ("sale", "trial", "moved", "plan"):
        act(page, f"l-item-mission.market|{item}")
        fill_expected(page, f"ex:mission.market/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.market"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.market|recommend")
    assert page.errors == []


def test_the_usual_mistakes_of_the_trial_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.market")
    act(page, "l-item-mission.market|moved")
    for key, value in (("lamps", "25"), ("shelves", "13"), ("lost", "1212"), ("added", "2500")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").first.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("The season took 5 lamps", "The season took 3 shelves", "This is the result of the trial", "The trial is over"):
        assert said in text, text
