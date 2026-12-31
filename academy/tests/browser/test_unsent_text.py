"""A Finance recommendation written but not saved: a reload never loses it, and never claims it is saved."""
from conftest import act
from test_sentier_v2_integration05 import _open_deep_work, _open_qbr_recommend, _page, i05_browser, i05_origins, wait_until  # noqa: F401

SAVED = "document.getElementById('saveIndicator')?.dataset.saveState === '%s'"


def _reload(page):
    page.reload()
    page.wait_for_selector("#nav button")


def test_mission_text_can_be_brought_back(i05_browser, i05_origins):  # noqa: F811
    ctx, page = _page(i05_browser, i05_origins)
    try:
        _open_qbr_recommend(page)
        assert page.locator(".unsent").count() == 0
        page.fill("#missionText", "Keep the budget <b>and</b> test Social.")
        _reload(page)
        _open_qbr_recommend(page)
        assert page.input_value("#missionText") == ""
        wait_until(page, SAVED % "saved", 10000)
        assert "6 words here without saving" in page.inner_text(".unsent")
        page.fill("#missionText", "New start.")  # typed before noticing the offer
        page.locator(".unsent button").click()
        both = "Keep the budget <b>and</b> test Social.\n\nNew start."
        assert page.input_value("#missionText") == both
        assert page.locator(".unsent").count() == 0
        wait_until(page, SAVED % "notsaved", 5000)
        page.click("#missionNote button.primary")
        wait_until(page, SAVED % "saved", 10000)
        _reload(page)
        _open_qbr_recommend(page)
        assert page.input_value("#missionText") == both
        assert page.locator(".unsent").count() == 0
        for box in page.locator("#missionGrid input").all():
            assert box.bounding_box()["width"] >= 24
        assert page.errors == []
    finally:
        ctx.close()


def test_budget_decision_can_be_brought_back(i05_browser, i05_origins):  # noqa: F811
    ctx, page = _page(i05_browser, i05_origins)
    try:
        _open_deep_work(page)
        page.fill("#decision", "Do not double the spend.")
        _reload(page)
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#decision")
        assert page.input_value("#decision") == ""
        page.locator(".unsent button").click()
        assert page.input_value("#decision") == "Do not double the spend."
        act(page, "note")
        wait_until(page, SAVED % "saved", 10000)
        _reload(page)
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#decision")
        assert page.input_value("#decision") == "Do not double the spend."
        assert page.locator(".unsent").count() == 0
        assert page.errors == []
    finally:
        ctx.close()


def test_the_save_status_does_not_stay_on_loading(i05_browser, i05_origins):  # noqa: F811
    ctx, page = _page(i05_browser, i05_origins)
    try:
        _open_qbr_recommend(page)  # straight to a Finance page, before the other labs are open
        wait_until(page, SAVED % "saved", 5000)
    finally:
        ctx.close()


def test_the_figures_of_a_case_are_still_there_after_a_reload(i05_browser, i05_origins):  # noqa: F811
    ctx, page = _page(i05_browser, i05_origins)
    try:
        _open_deep_work(page)
        page.locator("#answers input").nth(0).fill("12.50")
        page.locator("#answers input").nth(3).fill("4")
        _reload(page)
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#answers")
        assert [page.locator("#answers input").nth(i).input_value() for i in (0, 1, 3)] == ["12.50", "", "4"]
        act(page, "next")  # another case has other figures
        assert page.locator("#answers input").nth(0).input_value() == ""
        assert page.errors == []
    finally:
        ctx.close()
