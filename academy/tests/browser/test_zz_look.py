"""Throwaway: the loading state in WebKit (never merged)."""
import time
from test_sentier_v2_lot4 import lot4_browser, lot4_origins  # noqa
def test_zz(lot4_browser, lot4_origins):
    for how in ("indexedDB.open = %s", "IDBFactory.prototype.open = %s"):
        ctx = lot4_browser.new_context(viewport={"width": 1440, "height": 900})
        ctx.add_init_script("(() => { window.asked = []; const orig = indexedDB.open.bind(indexedDB); const mine = function (name, version) { window.asked.push(name); if (name === 'skilltrail-python') return {}; return orig(name, version); }; " + how % "mine" + "; })()")
        p = ctx.new_page(); p.goto(lot4_origins["academy"] + "/"); p.wait_for_selector("#nav button"); last = None; t0 = time.time()
        while time.time() - t0 < 6:
            now = p.evaluate("[document.getElementById('saveIndicator')?.dataset.saveState, String(indexedDB.open).slice(0, 40), window.asked.join()].join(' | ')")
            if now != last: print(f"\nZZ {how[:12]} {time.time()-t0:.1f}s {now}"); last = now
            time.sleep(.05)
        ctx.close()
