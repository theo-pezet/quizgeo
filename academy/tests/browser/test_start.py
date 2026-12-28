"""What a learner sees before the Academy has started, and when it cannot."""
import functools
import http.server
import threading

import pytest

from conftest import ACADEMY


@pytest.fixture
def blank(context):
    page = context.new_page()
    page.set_viewport_size({"width": 390, "height": 844})
    page.set_default_timeout(15000)
    return page


def test_a_missing_file_is_explained_and_can_be_tried_again(blank, base_url):
    blank.route("**/atlas/catalog.mjs", lambda r: r.abort())
    blank.goto(base_url)
    alert = blank.get_by_role("alert").filter(has_text="could not start")
    alert.wait_for()
    assert "Your saved work is not affected" in alert.inner_text()
    assert not blank.locator("#saveIndicator").is_visible(), "no endless Loading…"
    assert blank.evaluate("document.documentElement.scrollWidth <= innerWidth")
    blank.unroute("**/atlas/catalog.mjs")
    blank.get_by_role("button", name="Try again").click()
    blank.wait_for_selector("#today")
    assert blank.locator("#start").count() == 0
    assert blank.locator("#saveIndicator").is_visible()


def test_one_press_is_enough_after_a_cut(browser):
    """Safari's engine keeps a failed file in memory for one reload: a server of
    our own, that drops one file and then gives it."""
    state = {"broken": True}

    class Cuts(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            if state["broken"] and self.path.endswith("/atlas/catalog.mjs"):
                self.close_connection = True
                return self.connection.close()
            try:
                super().do_GET()
            except OSError:
                pass

    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Cuts, directory=str(ACADEMY)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    context = browser.new_context()
    page = context.new_page()
    page.set_default_timeout(15000)
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    alert = page.get_by_role("alert").filter(has_text="could not start")
    alert.wait_for()
    page.get_by_role("button", name="Try again").click()
    alert.filter(has_text="still does not arrive").wait_for()
    state["broken"] = False
    page.get_by_role("button", name="Try again").click()
    page.wait_for_selector("#today")
    context.close()
    server.shutdown()


def test_a_start_that_breaks_is_explained_too(blank, base_url):
    blank.route("**/keep-work.mjs", lambda r: r.fulfill(content_type="text/javascript", body='throw Error("broken");'))
    blank.goto(base_url)
    blank.get_by_role("alert").filter(has_text="could not start").wait_for()


def test_a_browser_that_is_too_old_is_told_so(blank, base_url):
    """Safari before 15.4: a check of the connection would send people the wrong way."""
    blank.add_init_script("delete Object.hasOwn")
    blank.goto(base_url)
    alert = blank.get_by_role("alert").filter(has_text="could not start")
    alert.wait_for()
    assert "too old" in alert.inner_text() and "connection" not in alert.inner_text()
    assert blank.evaluate("document.documentElement.scrollWidth <= innerWidth")


def test_words_that_the_browser_cannot_read(blank, base_url):
    blank.route("**/keep-work.mjs", lambda r: r.fulfill(content_type="text/javascript", body="const x = @new;"))
    blank.goto(base_url)
    blank.get_by_role("alert").filter(has_text="too old").wait_for()


def test_waiting_is_not_an_empty_page(blank, base_url):
    held = []
    blank.route("**/atlas/catalog.mjs", lambda r: held.append(r))
    blank.goto(base_url, wait_until="commit")
    blank.get_by_text("Loading the Academy…").wait_for()
    more = blank.get_by_text("The first time takes longer")
    assert not more.is_visible()
    more.wait_for()
    for _ in range(50):
        if held:
            break
        blank.wait_for_timeout(100)
    held[0].continue_()
    blank.wait_for_selector("#today")
    assert blank.locator("#start").count() == 0


def test_without_javascript_the_page_says_so(browser, base_url):
    context = browser.new_context(java_script_enabled=False)
    page = context.new_page()
    page.goto(base_url)
    assert "needs JavaScript" in page.inner_text("#main")
    context.close()


# The browser may take its time to say which tab saves. Until then nothing is
# open yet, and a quick finger already taps.
SLOW_LOCK = """() => {
  const ask = navigator.locks.request.bind(navigator.locks);
  navigator.locks.request = async (...a) => { await new Promise((ok) => setTimeout(ok, 1500)); return ask(...a); };
}"""


def test_a_tap_before_the_saved_work_is_open_is_kept(context, base_url):
    p = context.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script(f"({SLOW_LOCK})()")
    p.goto(base_url)
    p.locator("#theme[data-action]").wait_for()  # the page listens, and nothing is open yet
    assert p.locator("#main h1").count() == 0, "the page is not open yet"
    dark = p.evaluate("document.body.classList.contains('dark')")
    p.evaluate("""() => { document.getElementById('theme').click();
      const b = document.createElement('button'); b.dataset.action = 'book'; document.getElementById('main').append(b); b.click(); b.remove(); }""")
    p.locator("#main h1", has_text="Formulas, words and code").wait_for(timeout=8000)
    assert p.evaluate("document.body.classList.contains('dark')") != dark
    assert errors == []
