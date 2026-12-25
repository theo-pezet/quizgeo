"""“20,000” typed as the page writes it: asked again nothing recorded."""
from conftest import saved
from test_lessons import fill_expected


def test_thousands_with_a_comma_are_asked_again(page):
    page.set_viewport_size({"width": 1280, "height": 850})
    page.evaluate("""() => { const b = document.createElement('button'); b.dataset.action = 'l-item-mission.quarter|cash'; document.querySelector('#main').append(b); b.click(); b.remove(); }""")
    page.locator("#item").wait_for()
    fields = fill_expected(page, "ex:mission.quarter/cash")
    first = next(f for f in fields if f["type"] != "choice")
    typed = f"{first['expected']:,}"
    page.fill(f"#item [name={first['key']}]", typed)
    page.click("#item button.primary")
    error = page.locator(".fielderror", has_text="can be read in two ways")
    error.wait_for()
    assert str(first["expected"]) in error.inner_text()
    assert page.input_value(f"#item [name={first['key']}]") == typed
    assert saved(page)["attempts"] == []
    page.fill(f"#item [name={first['key']}]", str(first["expected"]))
    page.click("#item button.primary")
    page.locator("#review").wait_for()
    assert len(saved(page)["attempts"]) == 1
    assert page.errors == []


def test_the_calculator_says_how_it_read_a_comma(page):
    page.set_viewport_size({"width": 1280, "height": 850})
    page.evaluate("""() => { const b = document.createElement('button'); b.dataset.action = 'l-item-mission.quarter|cash'; document.querySelector('#main').append(b); b.click(); b.remove(); }""")
    page.locator("#calc").locator("..").locator("summary").click()
    page.fill("#calc [name=left]", "156,800")
    page.fill("#calc [name=right]", "40")
    page.locator("#calc button.btn").first.click()
    assert page.inner_text("#calc output") == "3.92"
    assert "“156,800” was read as 156.8. If you mean thousands, write 156800." in page.inner_text("#calcExact")
    page.fill("#calc [name=left]", "156800")
    page.locator("#calc button.btn").first.click()
    assert page.inner_text("#calc output").replace(",", "") == "3920" and page.inner_text("#calcExact") == ""
    assert page.errors == []
