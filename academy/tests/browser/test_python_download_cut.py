"""The biggest file of Python is lost on the way: say so at once, and Try again works when the network is back."""
from conftest import act
from test_python import origins, pybrowser, wait_until  # noqa: F401
from test_python_first_lines import open_python


def test_a_cut_download_is_said_and_can_be_tried_again(pybrowser, origins):  # noqa: F811
    ctx = pybrowser.new_context()
    try:
        p = ctx.new_page()
        p.set_default_timeout(20000)
        ctx.route("**/pyodide.asm.wasm*", lambda route: route.abort())
        p.goto(origins[0] + "/")
        p.wait_for_selector("#nav button")
        open_python(p)
        act(p, "py-open-py0.first-print")
        wait_until(p, "document.getElementById('pyStatus')?.textContent === 'Python did not start'", 25000)
        assert "Python could not be loaded" in p.inner_text("#pyExplain")
        ctx.unroute("**/pyodide.asm.wasm*")
        act(p, "py-retry")
        wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    finally:
        ctx.close()
