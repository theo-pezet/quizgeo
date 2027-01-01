"""A lesson says where the mobile app teaches the same idea (one trial: ROAS)."""
from test_lessons import open_lesson


def test_the_roas_lesson_names_its_mobile_unit_and_others_say_nothing(page):
    page.set_viewport_size({"width": 390, "height": 844})
    open_lesson(page, "acquisition", "acq.roas-mer")
    assert page.locator("#seenOnMobile").inner_text() == "Seen on mobile: Ads: the basics"
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    open_lesson(page, "acquisition", "acq.cac")
    assert page.locator("#seenOnMobile").count() == 0
    assert page.errors == []
