"""A lab that cannot be loaded is asked once per visit of the page, never in a loop."""
import pytest

from conftest import act
from test_global_v2 import gb_browser, new_page, wait_until  # noqa: F401


def open_learn_atlas(p):
    act(p, "lab")
    act(p, "learn-tab-atlas")


@pytest.mark.parametrize("open_it, error", [(lambda p: act(p, "skill"), "#passportLoadError"), (open_learn_atlas, "#learnAtlasLoadError")], ids=["passport", "learn"])
def test_a_lab_that_fails_is_asked_once_per_visit(gb_browser, base_url, open_it, error):  # noqa: F811
    ctx, p = new_page(gb_browser, base_url)
    asked = []
    try:
        ctx.route("**/atlas/css.mjs", lambda r: r.abort())
        p.on("request", lambda q: asked.append(q.url) if "/atlas/ui.mjs" in q.url else None)
        open_it(p)
        p.wait_for_selector(error)
        p.wait_for_timeout(1500)
        assert len(asked) == 1, len(asked)
        p.wait_for_selector(f"{error} [data-action=retry-load-lab-atlas]")
        act(p, "today")
        open_it(p)
        p.wait_for_selector(error)
        p.wait_for_timeout(800)
        assert len(asked) == 2, "coming back tries again, once"
    finally:
        ctx.close()
