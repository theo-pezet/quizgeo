"""The page stays open for days on a phone: back on it, Today and Reviews say what is due now."""
import copy
import datetime

import pytest

from conftest import act
from test_global_v2 import FINANCE_FIXTURE, gb_browser, new_page, seed_all, wait_until  # noqa: F401

EVENING = datetime.datetime(2026, 12, 17, 20, 0)


@pytest.mark.parametrize("where, nothing", [("today", "Nothing due yet"), ("reviews", "Nothing to review right now.")])
def test_a_page_left_open_says_what_is_due_when_i_come_back(gb_browser, base_url, where, nothing):  # noqa: F811
    finance = copy.deepcopy(FINANCE_FIXTURE["state"])
    first = finance["attempts"][0]
    first["results"] = {skill: "correct" for skill in first["results"]}
    ctx, p = new_page(gb_browser, base_url)
    try:
        p.clock.install(time=EVENING)
        seed_all(p, finance=finance)
        p.clock.set_system_time(EVENING)
        p.reload()
        p.wait_for_selector("#nav button")
        if where == "reviews":
            act(p, "review")
        wait_until(p, f"document.getElementById('main').textContent.includes('{nothing}')")
        p.wait_for_timeout(1000)  # the page has finished opening: nothing else draws it again
        p.clock.set_system_time(EVENING + datetime.timedelta(days=3))
        p.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        wait_until(p, f"!document.getElementById('main').textContent.includes('{nothing}')", 5000)
        assert not p.errors
    finally:
        ctx.close()
