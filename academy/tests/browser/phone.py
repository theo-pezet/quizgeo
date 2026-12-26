"""Open an exercise as on a phone, where the modules of a lab are folded."""


def unfold_and_click(p, action):
    row = p.locator(f"[data-action='{action}']").first
    fold = row.locator("xpath=ancestor::details[contains(@class, 'modulerows')]")
    if fold.count() and fold.get_attribute("open") is None:
        fold.locator("summary").click()
    row.click()


def open_item_on_phone(p, name):
    p.locator('[data-action="lab"]:visible').first.click()
    p.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    p.wait_for_selector("#atlasPath")
    unfold_and_click(p, f"atlas-forms-open-atlas.forms-{name}")
    p.wait_for_selector(f"[data-forms-item='atlas.forms-{name}']")
    p.wait_for_selector("#formsRun:not([disabled])")
