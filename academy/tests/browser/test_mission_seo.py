"""The SEO plan, from the Missions page to the advice."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_seo_plan_from_the_report_to_the_advice(page):
    page.locator('#nav [data-nav="missions"]').click()
    assert "Planned" not in page.locator("#main").inner_text()
    act(page, "l-lesson-mission.seo")
    assert "Should I pay?" in page.locator("#main").inner_text()
    for item in ("report", "orders", "ads", "payback"):
        act(page, f"l-item-mission.seo|{item}")
        fill_expected(page, f"ex:mission.seo/{item}")
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.seo"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.seo|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_of_the_seo_plan_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.seo")
    act(page, "l-item-mission.seo|payback")
    for key, value in (("year", "641.12"), ("later", "1423.76"), ("month", "13")):
        page.fill(f'#item input[name="{key}"]', value)
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("full gain from the first month", "€40 of each month", "after 14 months"):
        assert said in text, text
