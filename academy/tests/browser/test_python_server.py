"""First steps on the side of the server, in a real page."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


@pytest.mark.parametrize("ex, shown, break_it, said", [
    ("py9.srv-route", "DELETE /products/12 → (405", ("if not parts[1].isdecimal() or int", "if int"), "ValueError"),
    ("py9.srv-order", "'total': 90", ('PRODUCTS[product]["price"] * quantity', 'data.get("price", PRODUCTS[product]["price"]) * quantity'), "must come from PRODUCTS"),
    ("py9.srv-own", "(404, {'error': 'No such order'})", (' or order["customer"] != user', ""), "Ada opens 1043"),
    ("py9.srv-once", "'parcels': 1", ('if event["id"] in seen:', "if False:"), "parcels is"),
    ("py9.srv-sign", "amount changed: False", ("hmac.compare_digest(signature(secret, body), received)", "signature(secret, body) == received"), "that time can be measured"),
    ("py9.srv-password", "wrong: None", ("salt = secrets.token_hex(16)", 'salt = "harbor"'), "Both people have the same salt"),
    ("py9.srv-session", "after a break: None", (' or now - session["start"] >= LONGEST', ""), "8 hours after the sign-in"),
    ("py9.srv-limit", "50 wait", ('    failures[email] = recent + [now]', '    failures[email] = [now]'), "'wait' is expected"),
])
def test_a_wrong_answer_is_told_and_a_right_one_passes(page, ex, shown, break_it, said):  # noqa: F811
    p = page
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    assert break_it[0] in right
    check(p, ex, right.replace(*break_it))
    assert said in p.inner_text("#pyTests"), p.inner_text("#pyTests")
    check(p, ex, right)
    assert shown in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))
