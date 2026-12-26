"""First charts: the chart is seen on a phone, and three checks pass."""
import pytest

from phone import unfold_and_click
from test_python import ACADEMY, act, origins, page, pybrowser, wait_until  # noqa: F401


@pytest.mark.skipif(not any((ACADEMY / "python-runner" / "pyodide").glob("matplotlib-*.whl")), reason="matplotlib not fetched in this copy; the scientific workflow runs this test")
def test_a_chart_is_drawn_and_checked_on_a_phone(page):  # noqa: F811
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    unfold_and_click(page, "py-open-py9.chart-bars")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    act(page, "py-pane-main")
    page.locator("#pyCode").fill(
        "import matplotlib.pyplot as plt\n\n"
        "def draw_sales(names, sales):\n"
        "    fig, ax = plt.subplots()\n"
        "    ax.bar(names, sales)\n"
        "    ax.set(title=\"Sales\", ylabel=\"Sales (€)\")\n"
        "    return ax\n\n"
        "draw_sales([\"Search\", \"Email\"], [4200, 3100])\n"
    )
    act(page, "py-test-py9.chart-bars")
    page.locator("#pyFigures img").wait_for(state="attached", timeout=60_000)
    page.get_by_text("3 / 3").first.wait_for(state="attached", timeout=60_000)
    act(page, "py-pane-out")
    chart = page.locator("#pyFigures img")
    assert chart.count() == 1, "the charts drawn by the checks are not shown"
    assert chart.is_visible() and not page.locator("#pyConsole").is_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
