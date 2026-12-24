"""Missions: the Harbor & Pine path links the labs and shows what is really saved."""
import pytest

from conftest import act
from test_atlas_forms import open_item, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401


def step(p, item):
    return p.locator(f"[data-journey='{item}']")


def test_the_path_follows_my_work_across_labs(jspage):  # noqa: F811
    p = jspage
    act(p, "mission")
    p.wait_for_selector("#journey [data-journey='atlas.company-page'][data-state=new]")
    assert p.locator("#journey [data-journey]").count() == 8
    assert "Next" in step(p, "atlas.company-page").inner_text()
    open_item(p, "list-shop")
    write(p, solution(p, "list-shop"))
    run_tests(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    act(p, "mission")
    p.wait_for_selector("[data-journey='atlas.forms-list-shop'][data-state=passed]")
    # Every step opens its own lab.
    for item, expected in (("atlas.company-page", "company presentation page"), ("atlas.forms-checkout", "Harbor & Pine checkout"),
                           ("harbor-pine-orders", "projects"), ("mission.quarter", "Run a quarter")):
        act(p, "mission")
        step(p, item).click()
        p.wait_for_function("(t) => document.querySelector('#main').textContent.includes(t)", arg=expected)
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(jspage, width):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": width, "height": 844})
    p.locator('[data-action="mission"]:visible').first.click()
    p.wait_for_selector("#journey [data-state=new]")
    assert p.evaluate("document.documentElement.scrollWidth") <= width
    assert p.errors == []


def test_learn_page_opens_what_it_lists(jspage):  # noqa: F811
    p = jspage

    def focused(text):
        p.wait_for_function("(t) => document.activeElement?.tagName === 'H2' && document.activeElement.textContent.startsWith(t)", arg=text)

    act(p, "lab")
    act(p, "learn-tab-finance")
    p.get_by_role("button", name="Customer Economics").click()
    assert "Customer Economics" in p.inner_text("#main h1")
    act(p, "lab")
    act(p, "learn-tab-python")
    p.locator(".trail li").nth(2).locator("button").click()
    focused("Module 2")
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.get_by_role("button", name="Talk to a server").click()
    focused("Module 7")
    # The suggested path says where each part really is.
    act(p, "lab")
    act(p, "route")
    path = p.locator("#path")
    assert "Planned" not in path.inner_text()
    path.get_by_role("button", name="Open Strategy & leadership in Finance").click()
    assert "Executive Decision-Making" in p.inner_text("#main h1")
    act(p, "lab")
    act(p, "route")
    path.get_by_role("button", name="Open Web development & AI in ATLAS").click()
    assert p.get_attribute("#learn-tab-atlas", "aria-selected") == "true"
    for width in (390, 320):
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    assert p.errors == []


def test_passport_rules_stay_in_a_small_box(jspage):  # noqa: F811
    p = jspage
    act(p, "skill")
    box = p.get_by_role("region", name="Technical reference")
    box.wait_for()
    for width in (1000, 390, 320):
        p.set_viewport_size({"width": width, "height": 844})
        assert box.bounding_box()["height"] <= 181
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    # Everything is still there, and the keyboard can reach the end.
    assert "never a professional certification" in box.inner_text()
    box.focus()
    p.keyboard.press("End")
    p.wait_for_function("(b) => b.scrollTop + b.clientHeight >= b.scrollHeight - 2", arg=box.element_handle())
    assert p.errors == []


def test_exercise_lists_use_the_width_of_a_phone(jspage):  # noqa: F811
    p = jspage
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.locator("#learn-labpanel .btn.primary").click()
    row = p.locator(".atlas-row").first
    row.wait_for()
    for width in (390, 320):
        p.set_viewport_size({"width": width, "height": 844})
        text, status, whole = (row.locator(s).bounding_box() for s in (".grow", ".status", "strong"))
        assert text["width"] >= width * 0.6
        assert status["y"] >= whole["y"] + whole["height"]
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    p.set_viewport_size({"width": 1000, "height": 844})
    assert row.locator(".status").bounding_box()["x"] > row.locator(".grow").bounding_box()["x"] + 200


def test_finance_lists_use_the_width_of_a_phone(jspage):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 390, "height": 844})
    act(p, "lab")
    act(p, "lab-0")
    for action in ("l-chapter-acquisition", "l-lesson-acq.cac"):
        row = p.locator(f".listrow[data-action='{action}']")
        text, status = (row.locator(s).bounding_box() for s in (".grow", ".status"))
        assert status["y"] >= text["y"] + text["height"] and text["width"] > 260
        assert p.evaluate("document.documentElement.scrollWidth") <= 390
        row.click()
