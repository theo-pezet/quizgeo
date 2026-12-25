"""The Python tab of the Library: search an explanation, open its activity."""
from test_python import origins, page, pybrowser  # noqa: F401


def test_find_an_explanation_and_open_its_activity(page):  # noqa: F811
    p = page
    p.locator('#nav [data-nav="library"]').click()
    p.locator("#lib-tab-python").click()
    assert p.locator("#pythonNotes details").count() > 15 and p.locator("#pythonNotes details[open]").count() == 0
    p.fill("#pythonSearch", "left join")
    first = p.locator("#pythonNotes .refnote").first
    assert "LEFT JOIN" in first.inner_text()
    assert "explanation" in p.inner_text("#pythonNotes [role=status]")
    p.fill("#pythonSearch", "<b>zz</b>")
    assert "Nothing found" in p.inner_text("#pythonNotes") and p.locator("#pythonNotes b").count() == 0
    p.fill("#pythonSearch", "sorted")
    p.locator("#pythonNotes .refnote .linkish").first.click()
    p.locator("#pyCode").wait_for()
    assert p.errors == [] and p.csp == []


def test_the_search_of_the_academy_finds_a_function_by_its_name(page):  # noqa: F811
    p = page
    p.locator("#globalSearchBtn").click()
    p.fill("#globalSearchInput", "setdefault")
    p.locator(".search-result", has_text="Python explanation").first.click()
    p.locator("#pythonSearch").wait_for()
    assert p.input_value("#pythonSearch") and "setdefault" in p.inner_text("#pythonNotes .refnote >> nth=0")
    assert p.errors == [] and p.csp == []


def test_the_tabs_of_the_library_work_with_the_arrow_keys(page):  # noqa: F811
    p = page
    p.locator('#nav [data-nav="library"]').click()
    p.locator("#lib-tab-formulas").focus()
    p.keyboard.press("ArrowLeft")
    p.locator("#lib-tab-python[aria-selected=true]").wait_for()
    assert p.evaluate("document.activeElement.id") == "lib-tab-python"
    assert p.locator("#pythonSearch").is_visible()
