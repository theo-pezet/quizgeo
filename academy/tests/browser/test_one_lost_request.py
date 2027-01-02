"""One request lost on the way (a phone changing network): Backup asks again before it bothers the learner."""
from conftest import act
from test_global_v2 import gb_browser, new_page, wait_until  # noqa: F401


def test_backup_asks_again_for_a_lost_file(gb_browser, base_url):  # noqa: F811
    ctx, p = new_page(gb_browser, base_url)
    asked = []

    def first_is_lost(route):
        asked.append(route.request.url)
        route.abort() if len(asked) == 1 else route.continue_()

    try:
        p.route(lambda url: "/global-backup.mjs" in url, first_is_lost)
        act(p, "backup")
        wait_until(p, "document.querySelector('#importPanel, #backupLoadError')")
        assert p.locator("#backupLoadError").count() == 0
        assert len(asked) > 1 and not p.errors
    finally:
        ctx.close()
