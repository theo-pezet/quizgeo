"""Defects found in the 14 Dec 2026 audit, tracked explicitly.

Each one is a strict xfail: the suite stays green while the defect exists,
and turns red as soon as it is fixed, so the marker must be removed in the
fixing commit. A new regression elsewhere is never hidden by these markers.
"""
import json

import pytest

from conftest import act, open_mode


@pytest.mark.xfail(strict=True, reason="D1 calculator shows 15 decimals; answers accept 2")
def test_calculator_result_can_be_reused(page):
    open_mode(page, "train")
    page.locator("#calc").evaluate("f => f.closest('details').open = true")
    page.fill('#calc input[name="left"]', "18000")
    page.fill('#calc input[name="right"]', "597")
    page.click("#calc button")
    out = page.locator("#calc output").inner_text()
    assert len(out.split(".")[-1]) <= 2, out


@pytest.mark.xfail(strict=True, reason="D2 export after an unreadable save contains no original data")
def test_export_keeps_unreadable_save(page):
    page.evaluate("localStorage.setItem('skilltrail.academy.finance.v2','{broken')")
    page.reload()
    page.wait_for_selector("#warning:not(:empty)")
    act(page, "skill")
    with page.expect_download() as dl:
        act(page, "export")
    text = open(dl.value.path()).read()
    assert "{broken" in text


@pytest.mark.xfail(strict=True, reason="D3 favicon.ico missing (404)")
def test_favicon_served(page, base_url):
    # Browsers request /favicon.ico when the page declares no icon.
    declared = page.evaluate("!!document.querySelector('link[rel~=icon]')")
    assert declared or page.request.get(base_url + "favicon.ico").status == 200
