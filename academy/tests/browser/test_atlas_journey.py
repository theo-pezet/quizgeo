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
