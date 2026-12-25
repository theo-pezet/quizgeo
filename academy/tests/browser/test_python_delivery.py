"""Step 2 of the delivery case, with the real Python Runner."""
import json

from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_the_python_step_gives_the_file_of_the_page(page):  # noqa: F811
    """The template fails its tests, the model passes them in the Runner, and its output is the data of ATLAS Module 9."""
    act(page, "mission")
    page.locator("#deliveryCase [data-journey='case-all']").click()
    page.wait_for_selector("#pyNewTemplate")
    page.fill("#pyNewName", "delivery")
    page.select_option("#pyNewTemplate", "harbor-pine-delivery")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    assert "Compare five delivery rules" in page.inner_text("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)

    def go_and_wait(action):
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, action)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)

    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.pass").count() == 0
    model, rows = page.evaluate("import('/python/content/harbor-delivery.mjs').then(m => [m.HARBOR_DELIVERY_TEMPLATE.modelFiles, m.DELIVERY_ROWS])")
    act(page, "py-pjfile-shop/limits.py")
    page.fill("#pyCode", model["shop/limits.py"])
    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.fail").count() == 0 and page.locator("#pyTests li.pass").count() == 6, page.inner_text("#pyTests")
    act(page, "py-pjfile-main.py")
    main = page.input_value("#pyCode")
    page.fill("#pyCode", main.replace('        f.write("\\n")\n', '        f.write("\\n")\n    print("FILE" + json.dumps(rows))\n'))
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "40 % leave: best limit 130 €, result  1032.69 €" in out, out
    assert json.loads(out.split("FILE")[1].splitlines()[0]) == rows
    assert page.csp == [] and page.errors == []
