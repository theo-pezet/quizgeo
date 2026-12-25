"""One way to build a long Python exercise: the steps can be tried in the page."""
import json
import subprocess

from test_python import ACADEMY, act, open_exercise, origins, page, pybrowser, wait_until  # noqa: F401

EX = "py6.retry"


def solution(ex):
    code = f"import('./python/content/index.mjs').then((m) => console.log(JSON.stringify(m.EXERCISES.find((e) => e.id === '{ex}').solution)))"
    return json.loads(subprocess.run(["node", "-e", code], cwd=ACADEMY, capture_output=True, text=True, check=True).stdout)


def step(p, n):
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    p.locator(f'[data-action="py-step-{n - 1}:{EX}"]').click()
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    return p.inner_text("#pyResult")


def test_a_step_is_added_run_and_compared(page):  # noqa: F811
    p = page
    open_exercise(p, EX)
    assert "in 5 steps" in p.inner_text("#pyPlan summary")
    p.locator("#pyPlan summary").click()
    # The start code does nothing yet.
    assert "Step 1: not the same yet" in step(p, 1)
    assert "200 waits: []" in p.inner_text("#pyExplain")
    # One call is enough for step 1, not for step 2.
    one = "import time\n\n\ndef fetch_with_retry(transport, url, headers, *, max_attempts=4, base_delay=1.0, max_delay=30.0, timeout=5.0, sleep=time.sleep):\n    return transport(url, headers, timeout)\n"
    p.fill("#pyCode", one)
    assert "Step 1 works" in step(p, 1) and "Go on with step 2" in p.inner_text("#pyResult")
    assert "Step 2: not the same yet" in step(p, 2)
    code = p.input_value("#pyCode")
    assert code.startswith(one) and code.count("of the plan. You can delete these lines.") == 1
    # The whole solution, up to the last step, then the real check.
    p.fill("#pyCode", solution(EX))
    assert "It was the last step" in step(p, 5)
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(p, f"py-test-{EX}")
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert p.locator("#pyTests li.fail").count() == 0
    # A plan is not help.
    assert "Passed on your own" in p.inner_text("#pyResult")
    assert p.errors == [] and p.csp == []


def test_a_short_exercise_has_no_plan(page):  # noqa: F811
    open_exercise(page, "py0.ctr")
    assert page.locator("#pyPlan").count() == 0


def test_an_open_block_of_code_never_cuts_the_brief(page):  # noqa: F811
    p = page
    open_exercise(p, EX)
    for width in (390, 1280):
        p.set_viewport_size({"width": width, "height": 844})
        p.evaluate("document.querySelectorAll('.ws-brief details').forEach((d) => { d.open = true; })")
        inside, content = p.evaluate("(() => { const b = document.querySelector('.ws-brief'); return [b.clientWidth, b.scrollWidth]; })()")
        assert content <= inside, f"at {width}px the text of the brief is cut"
