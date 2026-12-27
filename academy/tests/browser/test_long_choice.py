"""A long choice in a list never widens the page of a phone (it did in WebKit)."""
from conftest import act


def test_every_template_fits_the_screen_of_a_phone(browser, base_url):
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.set_default_timeout(15000)
    page.goto(base_url)
    page.wait_for_selector("#nav button", state="attached")
    act(page, "mission")
    page.locator("[data-action^='py-pjshow-']:visible").first.click()
    choice = page.locator("#pyNewTemplate")
    choice.wait_for()
    count = choice.locator("option").count()
    assert count > 5
    for index in range(count):
        choice.select_option(index=index)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), choice.evaluate("(e) => e.selectedOptions[0].text")
    context.close()
