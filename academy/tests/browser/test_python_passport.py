"""A Python exercise tried without success is not shown as never practised."""
import re

from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401
from test_python_first_lines import open_python


def test_a_failed_try_is_in_the_passport(page):  # noqa: F811
    p = page
    open_python(p)
    p.locator("#pyPath").get_by_role("button", name="Click-through rate").click()
    p.locator("#pyTitle", has_text="Click-through rate").wait_for()
    p.fill("#pyCode", "print('no')")
    p.locator("[data-action='py-test-py0.ctr']").first.click()
    wait_until(p, "['partial', 'failed'].includes(document.getElementById('pyResult').dataset.result)", 60000)
    p.locator('#nav [data-nav="passport"]').click()
    python = p.locator("#passport-python")
    row = python.locator('tr[data-practised="true"]').first
    row.wait_for()
    assert "Tried, not shown yet" in row.inner_text()
    assert re.search(r"Last practised \d{1,2} \w{3,4} \d{4}", row.inner_text())
    assert "No skill practised yet" not in python.inner_text()
    p.locator("#passportRework button", has_text="Click-through rate").click()
    p.locator("#pyTitle", has_text="Click-through rate").wait_for()
    assert p.errors == []
