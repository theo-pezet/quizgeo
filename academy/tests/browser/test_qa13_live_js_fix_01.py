"""QA13.1-LIVE-002: technical Worker setup must not consume the learner's
execution budget, and technical failures must be reported as technical."""
import time

from test_atlas_js import _make_page, js_browser, js_origins, open_atlas, open_js_workspace, run_js, wait_until  # noqa: F401
from test_atlas_lessons import js_data, open_lesson


def close(context):
    # The engine starts again after an error and asks for its files: closing in
    # the middle of a route.fetch() makes the next close of the browser fail.
    context.unroute_all(behavior="wait")
    context.close()


def modify_worker(context, transform):
    def handler(route):
        response = route.fetch()
        body = response.text()
        changed = transform(body)
        assert changed != body, "the injected Worker transform did not apply"
        route.fulfill(response=response, body=changed, content_type="text/javascript")
    context.route("**/worker.js*", handler)


def slow_technical_setup(body):
    needle = "  const step = newStepState(Number.POSITIVE_INFINITY);"
    assert needle in body
    return body.replace(needle, needle + "\n  await new Promise((resolve) => setTimeout(resolve, 1150));")


def fail_evaluation_after_setup(body):
    marker = "async function executeEvaluation(id, code, entry, args, clicks, observeIds, document) {"
    idx = body.index(marker)
    head, tail = body[:idx], body[idx:]
    needle = "    notifyExecutionStart(id);\n    beginLearnerStep(step);\n    const execStart = performance.now();"
    assert needle in tail
    tail = tail.replace(needle, needle + '\n    throw new Error("Synthetic internal engine failure");', 1)
    return head + tail


def fail_forms_runtime(body):
    marker = "function execute(quickjs, request) {"
    idx = body.index(marker)
    head, tail = body[:idx], body[idx:]
    needle = "    const started = performance.now();"
    assert needle in tail
    tail = tail.replace(needle, needle + '\n    throw new Error("Synthetic internal forms failure");', 1)
    return head + tail


def wait_today(page):
    page.wait_for_selector("#nav button")
    wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'", timeout=15000)


def wait_lesson_done(page, timeout=15000):
    wait_until(page, "!document.getElementById('lessonRun').disabled && document.getElementById('lessonStop').disabled", timeout=timeout)


def test_slow_technical_setup_does_not_consume_learner_budget_lesson(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        modify_worker(ctx, slow_technical_setup)
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_today(page)
        open_lesson(page, "variables-types")
        started = time.time()
        page.click("#lessonRun")
        wait_lesson_done(page, timeout=10000)
        elapsed = time.time() - started
        assert page.inner_text("#lessonMessage") == "Your function ran with this example.", page.inner_text("#lessonMessage")
        assert "productPriceLabel(12.5, 4, true)" in page.inner_text("#lessonOutput")
        assert page.locator("#lessonError").count() == 0
        assert "Bootstrap failed" not in page.inner_text("body")
        assert elapsed >= 1.0, "the synthetic technical delay was actually applied"
        assert page.errors == []
    finally:
        close(ctx)


def test_slow_technical_setup_does_not_consume_learner_budget_workspace(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        modify_worker(ctx, slow_technical_setup)
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_today(page)
        open_js_workspace(page)
        started = time.time()
        result = run_js(page, "console.log('workspace', 2 + 3);", timeout=15000)
        elapsed = time.time() - started
        assert result["status"] == "ok", result
        assert len(result["console"]) == 1 and "workspace" in result["console"][0] and "5" in result["console"][0], result
        assert elapsed >= 1.0, "the synthetic technical delay was actually applied"
        assert page.errors == []
    finally:
        close(ctx)


def test_controlled_worker_start_failure_recovers_without_learner_fault(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        requests = {"count": 0}
        def cut_first(route):
            requests["count"] += 1
            if requests["count"] == 1:
                route.abort()
            else:
                route.continue_()
        ctx.route("**/worker.js*", cut_first)
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_today(page)
        open_lesson(page, "variables-types")
        page.click("#lessonRun")
        page.wait_for_selector("#lessonOutput", timeout=15000)
        assert requests["count"] >= 2, "the repeated start request was used after the first Worker failure"
        assert "productPriceLabel(12.5, 4, true)" in page.inner_text("#lessonOutput")
        assert page.locator("#lessonError").count() == 0
        assert page.errors == []
    finally:
        close(ctx)


def test_internal_engine_error_is_not_reported_as_learner_program_error(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        modify_worker(ctx, fail_evaluation_after_setup)
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_today(page)
        open_lesson(page, "variables-types")
        page.click("#lessonTest")
        page.wait_for_selector("#lessonError", timeout=15000)
        wait_lesson_done(page)
        message = page.inner_text("#lessonMessage")
        assert "Tests not evaluated" in message, message
        assert "internal error" in message and "Nothing was recorded" in message, message
        assert "Your code stopped on an error" not in message
        error = page.inner_text("#lessonError")
        assert "JavaScript engine error" in error and "Synthetic internal engine failure" in error, error
        assert "Your code stopped" not in error
        stored = js_data(page)
        assert not stored or stored.get("attempts", []) == []
        assert page.locator("#lessonResultSaved").count() == 0
        assert page.errors == []
    finally:
        close(ctx)


def test_forms_internal_engine_error_is_not_reported_as_learner_program_error(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        def handler(route):
            response = route.fetch()
            body = response.text()
            changed = fail_forms_runtime(body)
            assert changed != body
            route.fulfill(response=response, body=changed, content_type="text/javascript")
        ctx.route("**/forms-runtime.mjs*", handler)
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_today(page)
        open_atlas(page)
        page.locator("[data-action='atlas-forms-open-atlas.forms-reading']").click()
        page.wait_for_selector("#formsRun:not([disabled])")
        page.click("#formsTest")
        page.wait_for_selector("#formsTest:not([disabled])", timeout=15000)
        message = page.inner_text("#formsMessage")
        assert "Tests not evaluated" in message, message
        assert "internal error" in message and "Nothing was recorded" in message, message
        assert "Your code stopped on an error" not in message
        error = page.inner_text("#formsError")
        assert "JavaScript engine error" in error, error
        assert page.locator("#formsResultSaved").count() == 0
        assert page.errors == []
    finally:
        close(ctx)
