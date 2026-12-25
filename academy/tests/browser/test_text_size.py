"""The browser's text size setting really enlarges the Academy, and nothing is cut."""


def start(browser, base_url, width, height, size):
    page = browser.new_context(viewport={"width": width, "height": height}).new_page()
    page.goto(base_url)
    page.wait_for_selector("#nav button", state="attached")
    # What the "font size" setting of a browser changes: the size of the root.
    page.evaluate("(size) => { document.documentElement.style.fontSize = size; }", size)
    return page


def test_text_follows_the_browser_setting_on_a_phone(browser, base_url):
    page = start(browser, base_url, 390, 844, "32px")
    size = "e => parseFloat(getComputedStyle(e).fontSize)"
    assert page.locator("#main p").first.evaluate(size) >= 24
    for tab in page.locator(".tabbar .tab").all():
        tab.click()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.inner_text("#main h1")
    # The five words of the bottom bar stay on one line.
    heights = page.locator(".tabbar .tab").evaluate_all("(tabs) => tabs.map((t) => t.getBoundingClientRect().height)")
    assert max(heights) - min(heights) < 1 and max(heights) < 70
    page.context.close()


def test_the_foot_of_the_menu_never_covers_a_link(browser, base_url):
    for height, size in ((800, "32px"), (420, "16px")):
        page = start(browser, base_url, 1280, height, size)
        last = page.locator(".sidebar #nav").bounding_box()
        foot = page.locator(".sidebar .bottom").bounding_box()
        assert foot["y"] >= last["y"] + last["height"], (height, size)
        content = page.locator(".sidebar #nav button").last.bounding_box()
        assert foot["y"] >= content["y"] + content["height"], (height, size)
        page.context.close()
