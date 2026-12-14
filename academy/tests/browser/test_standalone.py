"""The single-file build opens from disk (file://) and works like the site."""
import pathlib
import subprocess

from conftest import act

ROOT = pathlib.Path(__file__).resolve().parents[2]


def test_standalone_file_works_offline(browser, tmp_path):
    out = tmp_path / "skilltrail-academy.html"
    subprocess.run(["node", str(ROOT / "tools" / "build-standalone.mjs"), str(out)], check=True, capture_output=True)
    ctx = browser.new_context()
    page = ctx.new_page()
    errors, requests = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    page.goto(out.as_uri())
    page.wait_for_selector("#nav button")
    assert page.locator("#warning").inner_text().strip() == "", "writable: Web Locks and storage work from file://"
    act(page, "l-lesson-math.ratios")
    import json
    state = json.loads(page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')"))
    expected = state["pending"]["ex:math.ratios/check"]["snapshot"]["fields"][0]["expected"]
    page.locator(f'#item input[name="choice"][value="{expected}"]').check()
    page.click("#item button.primary")
    assert "1/1 correct" in page.locator("#review").inner_text()
    page.reload()
    page.wait_for_selector("#nav button")
    assert "Continue: Fractions and ratios" in page.locator("main").inner_text(), "progress kept after reload"
    assert errors == []
    assert all(u.startswith(("file:", "blob:", "data:")) for u in requests), "no network request"
    ctx.close()
