"""End-to-end scenario written by Codex (originaux/check.py, handoff of
14 Dec 2026), adapted to the shared fixtures. Its keyboard-return assertion
targets commit a3a95f5 and is skipped until that feature exists here.
"""
import json

from conftest import act, cac_answer, pro_answers, saved


def test_codex_full_flow(page, context, base_url):
    p = page

    def check(t):
        assert t in p.inner_text("body"), t

    def width():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")

    act(p, "start")
    for _ in range(3):
        act(p, "step-next")
    check("€8 short")
    act(p, "mode-train")
    p.fill("[name=paidMediaCAC]", "0")
    act(p, "book")
    p.fill("#search", "cac")
    p.locator("#formulaList summary").first.press("Enter")
    act(p, "mode-train")
    # Was "Assisted" (v0.2). Policy v2: the lesson's worked example was seen
    # just before, so the attempt counts as guided.
    check("Solved with guidance")
    check("worked lesson (just before)")
    for _ in range(3):
        act(p, "hint")
    check(cac_answer(p))  # was "30.15": new cases come from finance@2 (Summit)
    if p.locator('[data-action="answer-focus"]').count():
        p.keyboard.press("Tab")
        p.keyboard.press("Enter")
        assert p.evaluate("document.activeElement.name") == "paidMediaCAC"
    p.click("#answers button")
    check("0/1")
    act(p, "retry")
    check("retry")
    act(p, "next")
    p.fill("[name=paidMediaCAC]", "abc")
    p.click("#answers button")
    check("Enter a number")
    # Was check("independent"). The lesson seen minutes ago still counts
    # for a new case started within the 30-minute window (policy v2).
    check("Counts as: Solved with guidance")
    p.fill("[name=paidMediaCAC]", "0")
    p.click("#answers button")
    check("correction shown")
    act(p, "mode-pro")
    p.fill("#decision", "Test <safe>")
    act(p, "note")
    # Was the fixed finance@1 case 1; answers now come from the figures shown.
    pro_case = saved(p)["pending"]["pro"]["caseId"]
    for k, v in pro_answers(p).items():
        p.fill(f"[name={k}]", v.replace(".", ",") if k == "paidMediaCAC" else v)
    p.click("#answers button")
    check("5/5")
    p.reload()
    p.wait_for_selector("#nav button")
    act(p, "skill")
    check("Recommendation")
    with p.expect_download() as dl:
        act(p, "export")
    data = json.load(open(dl.value.path()))["state"]  # backup bundle (lot 3)
    assert len(data["attempts"]) == 3
    # Save format v3 (Bedrock lot 2): recommendations are versioned notes.
    assert [n["text"] for n in data["notes"] if n["caseId"] == pro_case][-1] == "Test <safe>"
    q = context.new_page()
    q.goto(base_url)
    q.wait_for_selector("#warning:not(:empty)")
    q.close()
    p.set_viewport_size(dict(width=320, height=740))
    act(p, "theme")
    # Sentier V2 mobile: bottom tab bar + More for Library/Backup/Settings;
    # historical aliases remain reachable (home/route on Today, book in More).
    for s in ["home", "route", "lab", "mission", "professional"]:
        act(p, s)
        width()
    p.locator('#tabbar [data-nav="more"]:visible').click()
    width()
    act(p, "book")
    width()
    act(p, "skill")
    width()
    act(p, "mission")
    act(p, "professional")
    p.locator("#calc").locator("..").locator("summary").click()
    p.fill("[name=left]", "12,5")
    p.fill("[name=right]", "2")
    p.click("#calc button")
    check("6.25")
    p.evaluate("localStorage.setItem('skilltrail.academy.finance.v3','{')")
    p.reload()
    p.wait_for_selector("#warning:not(:empty)")
    assert p.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") == "{"
    assert p.errors == []
