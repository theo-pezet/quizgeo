"""After Run or Check my answer, the learner sees what happened without having to scroll for it."""
import pytest

from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401
from test_python_first_lines import open_python

WHOLE = "(e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight; }"


def seen(p, selector):
    # A verdict under the navigation bar of a phone is not seen either.
    wait_until(p, f"""(() => {{ const e = document.querySelector("{selector}"); if (!e || !({WHOLE})(e)) return false;
      const b = e.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.bottom - 2);
      return e.contains(top); }})()""", 5000)


def first_line(p, size):
    p.set_viewport_size(size)
    open_python(p)
    p.locator("#pyPath").get_by_role("button", name="Start").click()
    p.locator("#pyTitle", has_text="Your first line").wait_for()
    p.wait_for_selector("#pyRun:not([disabled])", state="attached", timeout=60000)


def runs(p):
    return int(p.get_attribute("#pyStatus", "data-runs"))


def finish(p, before):
    wait_until(p, f"Number(document.getElementById('pyStatus').dataset.runs) > {before}", 60000)


@pytest.mark.parametrize("size", [{"width": 1280, "height": 800}, {"width": 390, "height": 844}])
def test_the_error_then_the_verdict_are_seen(page, size):  # noqa: F811
    p = page
    first_line(p, size)
    phone = size["width"] <= 900
    for code, button, target in [
        ("print(Harbor & Pine is open)", "#pyRun", "#pyExplain"),
        ('print("Harbor & Pine is open")', "#pyCheck", "#pyResult"),
    ]:
        if phone:
            act(p, "py-pane-main")
        p.fill("#pyCode", code)
        p.evaluate("scrollTo(0, 0)")
        before = runs(p)
        p.click(button)
        finish(p, before)
        seen(p, target)
    assert p.locator("#pyResult[data-result=pass]").count() == 1
    assert p.errors == []


def test_a_result_already_seen_does_not_move_the_page(page):  # noqa: F811
    p = page
    first_line(p, {"width": 1280, "height": 1600})
    before, at = runs(p), p.evaluate("scrollY")
    p.click("#pyRun")
    finish(p, before)
    seen(p, "#pyConsole")
    assert p.evaluate("scrollY") == at


def test_on_a_phone_help_is_one_tap_away_from_an_error(page):  # noqa: F811
    p = page
    first_line(p, {"width": 390, "height": 844})
    act(p, "py-pane-main")
    p.fill("#pyCode", 'print("Harbor & Pine is open")')
    before = runs(p)
    p.click("#pyRun")
    finish(p, before)
    assert not p.locator("#pyGoHelp").is_visible(), "nothing went wrong: no offer"
    for button, code in [("#pyRun", "print(Harbor & Pine is open)"), ("#pyCheck", 'print("Hello")')]:
        act(p, "py-pane-main")
        p.fill("#pyCode", code)
        before = runs(p)
        p.click(button)
        finish(p, before)
        p.click("#pyGoHelp")
        seen(p, "[data-action^='py-hint-']")
        assert p.evaluate("document.activeElement.textContent") == "Help"
    p.set_viewport_size({"width": 1280, "height": 800})
    assert not p.locator("#pyGoHelp").is_visible(), "on a computer, the help is already beside the code"
    assert p.errors == []


def test_a_new_project_opens_on_its_brief_on_a_phone(page):
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "search")
    page.select_option("#pyNewTemplate", "harbor-pine-search")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    page.wait_for_timeout(300)
    assert page.evaluate("document.activeElement.id") == "pyTitle"
    title = page.locator("#pyTitle").bounding_box()
    assert 0 <= title["y"] <= 400
    assert page.errors == []


WRONG = "clicks = 50\nimpressions = 2000\nprint(clicks / impresions)\n"


def test_on_a_computer_the_code_stays_beside_its_error(page, pybrowser):  # noqa: F811
    p = page
    first_line(p, {"width": 1366, "height": 768})
    if not p.evaluate("CSS.supports('field-sizing', 'content')"):
        pytest.skip(f"{pybrowser.kind}: this engine cannot fit the editor to the code")
    p.fill("#pyCode", WRONG)
    before = runs(p)
    p.click("#pyRun")
    finish(p, before)
    for target in ("#pyExplain", "#pyRun"):
        seen(p, target)
    # The three lines of code, under the bar that keeps Run at hand.
    code, bar = (p.locator(s).bounding_box() for s in ("#pyCode", ".ws-head"))
    assert code["y"] >= bar["y"] + bar["height"] - 1, (code, bar)
    assert p.errors == []


@pytest.mark.parametrize("size", [{"width": 1366, "height": 768}, {"width": 390, "height": 844}])
def test_an_error_leads_to_its_line(page, size):  # noqa: F811
    p = page
    first_line(p, size)
    if size["width"] <= 900:
        act(p, "py-pane-main")
    p.fill("#pyCode", "x = 1\n" * 60 + WRONG)
    before = runs(p)
    p.click("#pyRun")
    finish(p, before)
    p.get_by_role("button", name="Go to line 63").click()
    chosen = p.evaluate("(() => { const e = document.activeElement; return [e.id, e.value.slice(e.selectionStart, e.selectionEnd), e.scrollTop > 0]; })()")
    assert chosen == ["pyCode", "print(clicks / impresions)", True]
    seen(p, "#pyCode")
    assert p.errors == []


def test_a_project_error_opens_the_file_where_it_stopped(page):  # noqa: F811
    page.set_viewport_size({"width": 1366, "height": 768})
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "search")
    page.select_option("#pyNewTemplate", "harbor-pine-search")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyRun:not([disabled])", timeout=60000)
    before = runs(page)
    page.click("#pyRun")
    finish(page, before)
    page.get_by_role("button", name="Open search/report.py at line").click()
    assert page.get_attribute("#pyCode", "data-path") == "search/report.py"
    line = page.evaluate("(() => { const e = document.activeElement; return e.value.slice(e.selectionStart, e.selectionEnd); })()")
    assert "raise NotImplementedError" in line
    assert "still to write" in page.inner_text("#pyExplain"), "the advice stays beside the file"
    assert page.errors == []
