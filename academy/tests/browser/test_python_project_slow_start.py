"""A guided project whose data is slow to arrive: a second press, or a learner who left, changes nothing."""
import pytest

from conftest import act
from test_python import origins, pybrowser  # noqa: F401
from test_python_first_lines import open_python

START = '[data-action="py-pjguide-harbor-pine-monday"]'


@pytest.fixture
def slow(pybrowser, origins):  # noqa: F811
    ctx = pybrowser.new_context()
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.held = []
    ctx.route("**/datasets/harbor-monday/export.csv*", lambda route: p.held.append(route))
    p.goto(origins[0] + "/")
    p.wait_for_selector("#nav button")
    open_python(p)
    act(p, "py-projects")
    p.locator("#guide-harbor-pine-monday summary").click()
    yield p
    ctx.close()


def let_go(p):
    for _ in range(50):
        if p.held:
            break
        p.wait_for_timeout(100)
    for route in p.held:
        route.continue_()


def test_a_second_press_does_not_leave_the_new_project(slow):
    slow.locator(START).click()
    slow.locator(START).click()
    let_go(slow)
    slow.locator(".pyfile").first.wait_for()
    slow.wait_for_timeout(1000)
    assert slow.locator(".pyfile").count(), slow.inner_text("#main")[:300]


def test_a_learner_who_left_is_not_brought_back(slow):
    slow.locator(START).click()
    act(slow, "book")
    let_go(slow)
    slow.wait_for_timeout(1500)
    assert slow.locator("#search").count(), slow.inner_text("#main")[:300]


def test_a_start_that_fails_says_it_where_the_learner_is(slow):
    slow.locator(START).click()
    for _ in range(50):
        if slow.held:
            break
        slow.wait_for_timeout(100)
    slow.held[0].abort()
    said = slow.get_by_text("Not created:")
    said.first.wait_for()
    box = said.first.bounding_box()
    assert 0 <= box["y"] < slow.viewport_size["height"], box
