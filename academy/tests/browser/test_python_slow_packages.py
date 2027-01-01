"""Neither the arrival nor the start of pandas counts in the time a program may run."""
import functools
import time

import pytest

from test_python import act, open_exercise, page, pybrowser, run, serve_python, wait_until  # noqa: F401

DELAY = 11  # the limit of an exercise is 8 seconds


@pytest.fixture(scope="module")
def origins():
    academy, runner, servers = serve_python.start(0, 0)
    fast = servers[1].RequestHandlerClass

    class Slow(fast.func):
        def do_GET(self):
            if "/pandas-" in self.path:
                time.sleep(DELAY)
            super().do_GET()

    servers[1].RequestHandlerClass = functools.partial(Slow, **fast.keywords)
    yield academy, runner
    for s in servers:
        s.shutdown()


@pytest.mark.skipif("pandas" not in serve_python.packages_present(), reason="pandas not fetched in this copy; the scientific workflow runs this test")
def test_pandas_has_the_time_to_arrive(page):  # noqa: F811
    open_exercise(page)
    page.fill("#pyCode", "import time\nt = time.perf_counter()\nimport pandas as pd\nprint(pd.Series([1, 2]).sum(), time.perf_counter() - t < 0.5)")
    act(page, "py-run-py0.ctr")
    wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Loading pandas')", 10000)
    seen = "['pyConsole', 'pyStatus', 'pyResult', 'pyExplain'].map((id) => document.getElementById(id).textContent)"
    try:
        wait_until(page, "document.getElementById('pyConsole').textContent.trim() === '3 True'", 60000)
    except AssertionError:
        raise AssertionError(f"the page shows {page.evaluate(seen)}")
    assert page.inner_text("#pyExplain") == ""
    assert page.errors == []
