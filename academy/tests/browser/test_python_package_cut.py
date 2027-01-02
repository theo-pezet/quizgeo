"""The download of pandas is lost on the way: the page says so, and not that the learner should install it."""
import pytest

from test_python import act, open_exercise, page, pybrowser, serve_python, wait_until  # noqa: F401

asked = []


@pytest.fixture(scope="module")
def origins():
    present = serve_python.packages_present
    serve_python.packages_present = lambda: ["pandas"]  # announced, and its files never arrive
    academy, runner, servers = serve_python.start(0, 0)
    serve = servers[1].RequestHandlerClass.func
    real = serve.do_GET
    serve.do_GET = lambda self: (asked.append(self.path), self.send_error(503)) if self.path.endswith(".whl") else real(self)
    yield academy, runner
    serve_python.packages_present = present
    for s in servers:
        s.shutdown()


def test_a_package_lost_on_the_way_is_said(page):  # noqa: F811
    open_exercise(page)
    page.fill("#pyCode", "import pandas as pd\nprint(pd.Series([1, 2]).sum())")
    act(page, "py-run-py0.ctr")
    wait_until(page, "document.getElementById('pyConsole').textContent.includes('ModuleNotFoundError')", 60000)
    shown = page.inner_text("#pyConsole") + page.inner_text("#pyExplain")
    assert "pandas could not be loaded here" in shown and "Pyodide" not in shown, shown
    assert "press Run again" in shown, shown
    first = len(asked)
    act(page, "py-run-py0.ctr")  # what the page advises: the files are asked for again
    for _ in range(100):
        if len(asked) >= 2 * first:
            break
        page.wait_for_timeout(100)
    assert first and len(asked) >= 2 * first, asked
