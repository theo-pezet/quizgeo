"""When the whole backup is refused, the page says how to save the work anyway."""
import json

from conftest import act
from test_global_v2 import gb_browser, new_page, open_backup, seed_all, wait_until  # noqa: F401


def test_a_full_finance_store_still_leaves_a_way_to_save(gb_browser, base_url):
    ctx, p = new_page(gb_browser, base_url)
    try:
        seed_all(p)
        p.evaluate("""() => {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, v) {
            if (k === 'skilltrail.academy.finance.v3') throw new DOMException('full', 'QuotaExceededError');
            return set.call(this, k, v);
          };
        }""")
        open_backup(p)
        act(p, "global-export")
        wait_until(p, "document.getElementById('backupStatus').textContent.includes('Global export failed')")
        assert "save each part on its own" in p.inner_text("#backupStatus")
        for part, name in (("finance", "academy-backup"), ("python", "python"), ("atlas", "atlas")):
            with p.expect_download() as dl:
                act(p, f"global-export-{part}")
            assert name in dl.value.suggested_filename
            json.loads(open(dl.value.path(), encoding="utf-8").read())
        assert not p.errors
    finally:
        ctx.close()
