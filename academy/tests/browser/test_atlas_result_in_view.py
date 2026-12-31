"""After Run tests, the learner sees the verdict, or why there is none, without having to scroll for it."""
import pytest

from phone import open_item_on_phone
from test_atlas_forms import open_item, write
from test_atlas_js import js_browser, js_origins, jspage, wait_until  # noqa: F401

DESKTOP, PHONE = {"width": 1280, "height": 800}, {"width": 390, "height": 844}


def seen(p, selector):
    # A verdict under the navigation bar of a phone is not seen either.
    wait_until(p, f"""(() => {{ const e = document.querySelector("{selector}"); if (!e) return false;
      const b = e.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.bottom - 2);
      return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight && e.contains(top); }})()""", 5000)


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
    wait_until(p, """(() => { const b = document.getElementById("formsPreview").getBoundingClientRect();
      return b.height > 0 && b.top < innerHeight - 80 - Math.min(b.height, 200) && b.bottom > 200; })()""", 5000)
    assert p.errors == []
