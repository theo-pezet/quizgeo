"""One question, three labs: the delivery case from the first calculation to the advice."""
from conftest import act
from phone import open_item_on_phone
from test_atlas_forms import PREVIEW, open_item, run, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_lessons import fill_expected


def step(p, key):
    return p.locator(f"#deliveryCase [data-journey='{key}']")


def go(p, key):
    act(p, "mission")
    step(p, key).click()


def test_the_case_goes_from_hand_to_page_to_advice(jspage):  # noqa: F811
    p = jspage
    act(p, "mission")
    p.wait_for_selector("#deliveryCase [data-state=new]")
    assert p.locator("#deliveryCase [data-journey]").count() == 4
    assert "Next" in step(p, "case-hand").inner_text()

    # 1. By hand.
    go(p, "case-hand")
    p.wait_for_function("document.querySelector('#main h1').textContent === 'The delivery question'")
    for item in ("today", "limit", "leave", "compare"):
        act(p, f"l-item-mission.delivery|{item}")
        fill_expected(p, f"ex:mission.delivery/{item}")
        p.click("#item button.primary")
    p.locator("aside", has_text="4/4 steps solved").wait_for()

    # 3. The page, with the real isolated Runner.
    act(p, "mission")
    p.wait_for_selector("[data-journey='case-hand'][data-state=passed]")
    assert "Next" in step(p, "case-all").inner_text()
    go(p, "case-page")
    p.wait_for_selector("#formsCode")
    assert "module 9" in p.inner_text(".ws-head").lower()
    write(p, solution(p, "case-delivery"))
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=false]").count() == 0
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")

    # 4. The advice: written means done, reading the page does not.
    act(p, "mission")
    p.wait_for_selector("[data-journey='case-page'][data-state=passed]")
    go(p, "case-advice")
    p.fill("#missionText", "Try 130 euros for two months. Change your mind if three quarters of the customers leave.")
    p.locator("#missionNote button").click()
    p.wait_for_function("document.querySelector('#missionSaved').textContent.startsWith('Saved')")
    act(p, "mission")
    p.wait_for_selector("[data-journey='case-advice'][data-state=passed]")
    assert p.errors == []


def test_the_case_fits_a_phone(jspage):  # noqa: F811
    p = jspage
    for width in (390, 320):
        p.set_viewport_size({"width": width, "height": 844})
        p.locator('[data-action="mission"]:visible').first.click()
        p.wait_for_selector("#deliveryCase [data-state=new]")
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        step(p, "case-hand").click()
        act(p, "l-item-mission.delivery|compare")
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    open_item_on_phone(p, "case-delivery")
    assert p.evaluate("document.documentElement.scrollWidth") <= 320
    assert p.errors == []


def test_today_leads_to_the_text_of_a_solved_mission(jspage):
    p = jspage
    p.wait_for_selector('#today[data-today-loaded="true"]')
    act(p, "mission")
    act(p, "l-lesson-mission.delivery")
    for item in ("today", "limit", "leave", "compare"):
        act(p, f"l-item-mission.delivery|{item}")
        fill_expected(p, f"ex:mission.delivery/{item}")
        p.click("#item button.primary")
    p.locator("aside", has_text="4/4 steps solved").wait_for()
    act(p, "home")
    following = p.locator("#today-resume .next-step")
    assert following.inner_text() == "Next: Write the recommendation →"
    following.click()
    assert p.locator("#main textarea").first.is_visible()
    assert not p.errors


def test_the_page_of_the_carriers_says_if_a_wrong_guess_matters(jspage):  # noqa: F811
    p = jspage
    open_item(p, "case-carrier")
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "case-carrier"))
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=false]").count() == 0
    page = p.locator(PREVIEW)
    run(p)
    assert "Choose North Post: €30 less than today each month." in page.locator("#advice").inner_text()
    assert page.locator("#doubt").inner_text() == "Half as many parcels: Blue Van. Twice as many: North Post."
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    for width in (390, 320):
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    assert p.errors == []
