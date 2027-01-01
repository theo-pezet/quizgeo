"""After Run tests, the learner sees the verdict, or why there is none, without having to scroll for it."""
import pytest

from phone import open_item_on_phone, unfold_and_click
from test_atlas_forms import open_item, solution, write
from test_atlas_js import js_browser, js_origins, jspage, wait_until  # noqa: F401
from test_atlas_lessons import item_of, open_lesson

DESKTOP, PHONE = {"width": 1280, "height": 800}, {"width": 390, "height": 844}


def seen(p, selector):
    # A verdict under the navigation bar of a phone is not seen either.
    wait_until(p, f"""(() => {{ const e = document.querySelector("{selector}"); if (!e) return false;
      const b = e.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.bottom - 2);
      return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight && e.contains(top); }})()""", 5000)


def page_seen(p, host):
    # The page can be taller than the screen: a good part of it is enough.
    wait_until(p, f"""(() => {{ const b = document.getElementById("{host}").getBoundingClientRect();
      return b.height > 0 && b.top < innerHeight - 80 - Math.min(b.height, 200) && b.bottom > 200; }})()""", 5000)


def button_low(p):
    """The button at the bottom of the screen, as after writing in the editor."""
    p.evaluate("document.getElementById('formsTest').scrollIntoView({ block: 'center' })")
    p.evaluate("scrollBy(0, -200)")


@pytest.mark.parametrize("size", [DESKTOP, PHONE])
def test_the_verdict_is_seen(jspage, size):  # noqa: F811
    p = jspage
    p.set_viewport_size(size)
    (open_item if size is DESKTOP else open_item_on_phone)(p, "start-title")
    for code, verdict in [
        ("<h1>Harbor Lamps</h1>\n<p>We make lamps from old boats.<p>", "2 of 3 checks passed."),
        ("<h1>Harbor Lamps</h1>\n<p>We make lamps from old boats.</p>", "All checks passed."),
    ]:
        write(p, code)
        button_low(p)
        p.click("#formsTest")
        p.locator("#formsVerdict", has_text=verdict).wait_for()
        p.wait_for_selector("#formsResultSaved[data-saved=saved]")
        seen(p, "#formsVerdict")
    assert p.errors == []


def test_on_a_phone_code_that_cannot_run_says_so_in_view(jspage):  # noqa: F811
    p = jspage
    p.set_viewport_size(PHONE)
    open_item_on_phone(p, "reading")
    write(p, "const = 3;")
    button_low(p)
    p.click("#formsTest")
    wait_until(p, "document.getElementById('formsStop').disabled && !document.getElementById('formsTest').disabled")
    seen(p, "#formsMessage")
    assert p.errors == []


@pytest.mark.parametrize("name", ["start-title", "git-branches"])
def test_on_a_phone_the_updated_page_is_seen(jspage, name):  # noqa: F811
    p = jspage
    p.set_viewport_size(PHONE)
    open_item_on_phone(p, name)
    button_low(p)
    p.click("#formsRun")
    page_seen(p, "formsPreview")
    assert p.errors == []


def open_lesson_at(p, size, name):
    p.set_viewport_size(size)
    if size is PHONE:
        p.locator('[data-action="lab"]:visible').first.click()
        p.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        p.wait_for_selector("#atlasPath")
        unfold_and_click(p, f"atlas-lesson-open-atlas.js-{name}")
        p.wait_for_selector("#lessonRun:not([disabled])")
    else:
        open_lesson(p, name)


def press(p, button, code):
    """Write, put the button at the bottom of the screen, press it, wait for the end."""
    p.fill("#atlasJsCode", code)
    p.evaluate("(id) => { document.getElementById(id).scrollIntoView({ block: 'center' }); scrollBy(0, -200); }", button)
    p.click("#" + button)
    wait_until(p, "document.getElementById('lessonStop').disabled && !document.getElementById('lessonTest').disabled")


@pytest.mark.parametrize("size", [DESKTOP, PHONE])
def test_in_a_javascript_lesson_too(jspage, size):  # noqa: F811
    p = jspage
    open_lesson_at(p, size, "variables-types")
    solution = item_of(p, "variables-types")["solution"]
    press(p, "lessonTest", solution)
    p.wait_for_selector("#lessonResultSaved[data-saved=saved]")
    seen(p, "#lessonVerdict")
    press(p, "lessonRun", solution)
    seen(p, "#lessonOutput")
    press(p, "lessonTest", "const = 3;")
    seen(p, "#lessonError")
    assert p.errors == []


def test_clicking_in_the_page_of_a_lesson_does_not_move_the_screen(jspage):  # noqa: F811
    p = jspage
    open_lesson_at(p, PHONE, "dom-interactive-cart")
    press(p, "lessonRun", item_of(p, "dom-interactive-cart")["solution"])
    page_seen(p, "lessonPreview")
    button = p.locator("#lessonPreview #add-item")
    button.wait_for()
    button.scroll_into_view_if_needed()
    p.evaluate("scrollBy(0, 60)")
    at = p.evaluate("scrollY")
    button.evaluate("(b) => b.click()")
    p.locator("#lessonPreview #cart-status", has_text="1 item in cart.").wait_for()
    assert p.evaluate("scrollY") == at


def test_on_a_phone_the_reason_of_an_error_is_seen(jspage):  # noqa: F811
    p = jspage
    p.set_viewport_size(PHONE)
    open_item_on_phone(p, "reading")
    write(p, "const = 3;")
    button_low(p)
    p.click("#formsTest")
    wait_until(p, "document.getElementById('formsStop').disabled && !document.getElementById('formsTest').disabled")
    seen(p, "#formsError")
    write(p, solution(p, "reading"))
    button_low(p)
    p.click("#formsRun")
    p.wait_for_selector("#formsPreview[data-live=true]")
    page_seen(p, "formsPreview")
