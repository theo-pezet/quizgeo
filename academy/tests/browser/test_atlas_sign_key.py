"""A loss is a possible answer: it can be typed on the number pad of a phone."""
import pytest

from conftest import act
from test_atlas_code_keys import _phone, _touch_only
from test_atlas_js import js_browser, js_origins  # noqa: F401


def _open(p):
    act(p, "lab")
    p.locator('[data-action="lab-0"]:visible').first.click()
    act(p, "l-chapter-business")
    act(p, "l-lesson-fin.gross-profit")
    act(p, "l-tab-practice")
    act(p, "l-item-fin.gross-profit|gp-loss")
    p.wait_for_selector("#item input[name=gp]")


def test_a_loss_can_be_answered_on_a_phone(js_browser, js_origins):  # noqa: F811
    context, p = _phone(js_browser, js_origins["academy"] + "/")
    try:
        _open(p)
        expected = p.evaluate("async () => { const { exerciseFor } = await import('/content/index.mjs'); return exerciseFor({ id: 'fin.gp-loss', version: 1, seed: 1 }).fields[0].expected; }")
        assert expected < 0
        field, key = p.locator("#item input[name=gp]"), p.locator("#item .signkey")
        if _touch_only(p):
            field.fill(str(-expected))
            key.tap()
            assert field.input_value() == str(expected)
            assert p.evaluate("document.activeElement.name") == "gp"
            box = key.bounding_box()
            assert box["width"] >= 44 and box["height"] >= 44
            assert p.evaluate("document.documentElement.scrollWidth") <= 390
        else:  # a mouse and a keyboard: no extra key
            assert key.is_hidden()
            field.fill(str(expected))
        p.locator("#item button.primary").click()
        p.wait_for_selector("#item", state="detached")
        assert "correct" in p.inner_text("#main").lower() and "wrong sign" not in p.inner_text("#main")
        assert p.errors == []
    finally:
        context.close()


@pytest.mark.parametrize("before, after", [("−€", ""), ("-", " €")])
def test_a_loss_can_be_written_like_on_the_page(js_browser, js_origins, before, after):  # noqa: F811
    context, p = _phone(js_browser, js_origins["academy"] + "/")
    try:
        _open(p)
        expected = p.evaluate("async () => { const { exerciseFor } = await import('/content/index.mjs'); return exerciseFor({ id: 'fin.gp-loss', version: 1, seed: 1 }).fields[0].expected; }")
        p.fill("#item input[name=gp]", f"{before}{-expected}{after}")
        p.locator("#item button.primary").click()
        p.wait_for_selector("#item", state="detached")
        attempt = p.evaluate("JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3')).attempts.at(-1)")
        assert list(attempt["results"].values()) == ["correct"]
    finally:
        context.close()
