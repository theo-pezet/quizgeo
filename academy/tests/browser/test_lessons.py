"""Finance Lab lessons (Summit): navigation, learning without calculation,
levelled practice with hints, corrections, resume and passport."""
import json

from conftest import act, saved

CONTRAST = """() => {
  const lum = c => { const [r,g,b] = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4 }); return 0.2126*r+0.7152*g+0.0722*b };
  const bg = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (c && !c.endsWith(', 0)') && c !== 'transparent') return c; e = e.parentElement } return 'rgb(255,255,255)' };
  const bad = [];
  for (const e of document.querySelectorAll('main *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') continue;
    const a = lum(s.color), b = lum(bg(e)); const r = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (r < (big ? 3 : 4.5)) bad.push(e.tagName + ' ' + r.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
  }
  return bad;
}"""


def open_lesson(page, chapter, lesson):
    act(page, "lab")
    act(page, "lab-0")
    act(page, f"l-chapter-{chapter}")
    act(page, f"l-lesson-{lesson}")


# Reference formulas for spreadsheet items (their answers are formulas).
SHEET_ANSWERS = {
    "D2": "=(B2-C2)/B2*100", "D3": "=(B3-C3)/B3*100", "D4": "=(B4-C4)/B4*100",
    "B6": "=SUM(B2:B5)", "C6": "=SUM(C2:C5)", "E6": "=B6/C6",
    "B7": "=B1-B2-B3-B1*B4/100", "B8": "=B5/B7",
}
# Budgeting sheets (exercises/budget-sheet.mjs SHEET_SOLUTIONS), by generator.
BUDGET_SHEETS = {
    "sheet-forecast": {f"B{r}": f"=B{r-1}*(1+$B$1/100)" for r in range(4, 9)},
    "sheet-cohorts": {**{f"F{r}": f"=SUM(B{r}:E{r})" for r in range(2, 6)}, "E6": "=SUM(E2:E5)", "E7": "=(E6-E5)/E6*100"},
    "sheet-scenarios": {**{f"{c}4": f"={c}2*$B$7*$B$8/100" for c in "BCD"}, **{f"{c}5": f"={c}4-$B$9" for c in "BCD"}},
    "sheet-variance": {**{f"D{r}": f"=C{r}-B{r}" for r in range(2, 5)}, **{f"E{r}": f"=D{r}/B{r}*100" for r in range(2, 5)}},
    # Statistics sheets (exercises/stats-sheet.mjs SHEET_SOLUTIONS)
    "sheet-spread": {"B11": "=AVERAGE(B2:B9)", **{f"C{r}": f"=(B{r}-$B$11)*(B{r}-$B$11)" for r in range(2, 10)}, "B12": "=SUM(C2:C9)/7", "B13": "=SQRT(B12)", "B14": "=MAX(B2:B9)-MIN(B2:B9)"},
    "sheet-compare": {**{f"{c}11": f"=AVERAGE({c}3:{c}9)" for c in "BC"}, **{f"{c}12": f"=MIN({c}3:{c}9)" for c in "BC"}, **{f"{c}13": f"=MAX({c}3:{c}9)" for c in "BC"}, **{f"D{r}": f"=IF(B{r}<$E$1,1,0)" for r in range(3, 10)}, "D11": "=SUM(D3:D9)"},
    # Sheets on tables (exercises/tables-sheet.mjs SHEET_SOLUTIONS)
    "amounts": {f"D{r}": f"=B{r}*C{r}" for r in range(2, 6)},
    "budget": {"B8": "=SUM(B2:B6)", "B10": "=B9-B8"},
    "fee": {**{f"C{r}": f"=B{r}+$B$1" for r in range(4, 9)}, "C10": "=SUM(C4:C8)"},
    "by-channel": {**{f"F{r}": f"=SUMIF($B$2:$B$11,E{r},$C$2:$C$11)" for r in range(2, 5)}, **{f"G{r}": f"=COUNTIF($B$2:$B$11,E{r})" for r in range(2, 5)}},
    "threshold": {"E3": '=COUNTIF(B2:B11,">="&E1)', "E4": '=SUMIF(B2:B11,">="&E1)', "E5": "=E4/SUM(B2:B11)*100", "E6": '=AVERAGEIF(B2:B11,"<"&E1)'},
    "pivot": {f"{c}{r}": f"=SUMIFS($C$2:$C$15,$A$2:$A$15,$E{r},$B$2:$B$15,{c}$1)" for r in range(2, 5) for c in "FGH"},
    "prices": {**{f"C{r}": f"=XLOOKUP(A{r},$F$2:$F$6,$H$2:$H$6)" for r in range(2, 7)}, **{f"D{r}": f"=B{r}*C{r}" for r in range(2, 7)}},
    "bands": {**{f"C{r}": f"=VLOOKUP(B{r},$F$2:$G$5,2,TRUE)" for r in range(2, 7)}, **{f"D{r}": f"=B{r}*(1-C{r}/100)" for r in range(2, 7)}},
    "missing": {**{f"C{r}": f"=XLOOKUP(A{r},$F$2:$F$5,$G$2:$G$5,0)" for r in range(2, 7)}, **{f"D{r}": f"=B{r}*C{r}" for r in range(2, 7)}, "D8": "=SUM(D2:D6)", "D9": "=COUNTIF(C2:C6,0)"},
    "text-amounts": {"E3": "=COUNTA(B2:B10)", "E4": "=COUNT(B2:B10)", "E5": "=E3-E4", "E6": "=E1-SUM(B2:B10)"},
    "duplicates": {**{f"C{r}": f"=COUNTIF($A$2:$A$8,A{r})" for r in range(2, 9)}, **{f"D{r}": f"=IF(COUNTIF($A$2:A{r},A{r})=1,1,0)" for r in range(2, 9)}, "B10": "=SUMIF(D2:D8,1,B2:B8)", "B11": "=COUNTIF(D2:D8,0)"},
    "reconcile": {**{f"C{r}": f"=XLOOKUP(A{r},$F$2:$F$6,$G$2:$G$6,0)" for r in range(2, 8)}, **{f"D{r}": f"=B{r}-C{r}" for r in range(2, 8)}, "D9": "=SUM(D2:D7)", "D10": '=COUNTIF(D2:D7,"<>0")', "D11": "=COUNTIF(C2:C7,0)"},
    "months": {**{f"C{r}": f"=XLOOKUP(A{r},$G$2:$G$5,$H$2:$H$5,0)" for r in range(2, 6)}, **{f"D{r}": f"=B{r}-C{r}" for r in range(2, 6)}, **{f"E{r}": f"=IF(C{r}=0,0,D{r}/C{r}*100)" for r in range(2, 6)}, "B7": "=SUM(B2:B5)", "C7": "=SUM(H2:H5)", "D7": "=B7-C7", "E7": "=D7/C7*100"},
    "margin-report": {**{f"D{r}": f"=C{r}*XLOOKUP(B{r},$G$2:$G$5,$H$2:$H$5)" for r in range(2, 10)}, **{f"E{r}": f"=C{r}*XLOOKUP(B{r},$G$2:$G$5,$I$2:$I$5)" for r in range(2, 10)}, **{f"L{r}": f"=SUMIF($A$2:$A$9,K{r},$D$2:$D$9)" for r in range(2, 5)}, **{f"M{r}": f"=(L{r}-SUMIF($A$2:$A$9,K{r},$E$2:$E$9))/L{r}*100" for r in range(2, 5)}},
    "report-checks": {**{f"E{r}": f"=IF(COUNTIF($A$2:A{r},A{r})=1,1,0)" for r in range(2, 10)}, **{f"F{r}": f"=E{r}*D{r}*XLOOKUP(C{r},$H$2:$H$5,$I$2:$I$5,0)" for r in range(2, 10)}, **{f"L{r}": f"=SUMIF($B$2:$B$9,K{r},$F$2:$F$9)" for r in range(2, 5)}, "L6": "=SUM(F2:F9)", "L7": "=L6-SUM(L2:L4)", "L8": "=COUNTIF(E2:E9,0)", "L9": "=COUNTIFS(F2:F9,0,E2:E9,1)"},
    # Sheets on texts (exercises/text-sheet.mjs TEXT_SOLUTIONS)
    "clean-names": {**{f"C{r}": f"=LOWER(TRIM(A{r}))" for r in range(2, 8)}, **{f"F{r}": f"=SUMIF($C$2:$C$7,E{r},$B$2:$B$7)" for r in range(2, 5)}, "F6": "=SUM(B2:B7)-SUM(F2:F4)"},
    "campaign-names": {**{f"C{r}": f"=LEFT(A{r},2)" for r in range(2, 8)}, **{f"D{r}": f'=MID(A{r},4,FIND("_",A{r},4)-4)' for r in range(2, 8)}, **{f"G{r}": f"=SUMIF($C$2:$C$7,F{r},$B$2:$B$7)" for r in range(2, 5)}},
    "text-costs": {**{f"C{r}": f'=VALUE(SUBSTITUTE(B{r}," EUR",""))' for r in range(2, 8)}, **{f"D{r}": f'=IF(ISNUMBER(SEARCH($G$1,A{r})),"Shop","Other")' for r in range(2, 8)}, "G3": '=SUMIF(D2:D7,"Shop",C2:C7)', "G4": '=SUMIF(D2:D7,"Other",C2:C7)'},
    # Sheets on dates (exercises/date-sheet.mjs DATE_SOLUTIONS)
    "delivery-days": {**{f"D{r}": f"=C{r}-B{r}" for r in range(2, 9)}, "G3": "=AVERAGE(D2:D8)", "G4": '=COUNTIF(D2:D8,">"&G1)', "G5": "=G4/COUNT(D2:D8)*100"},
    "month-totals": {**{f"D{r}": f"=EDATE(D{r - 1},1)" for r in range(3, 6)}, **{f"E{r}": f'=SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D{r},$A$2:$A$11,"<"&D{r + 1})' for r in range(2, 5)}, "E7": "=SUM(B2:B11)-SUM(E2:E4)"},
    "weekdays": {**{f"C{r}": f"=WEEKDAY(A{r},2)" for r in range(2, 16)}, "F2": '=AVERAGEIF(C2:C15,"<6",B2:B15)', "F3": '=AVERAGEIF(C2:C15,">5",B2:B15)', "F5": "=(B15/B14-1)*100", "F6": "=(B15/B8-1)*100"},
}


def fill_expected(page, slot, wrong=False):
    fields = saved(page)["pending"][slot]["snapshot"]["fields"]
    for f in fields:
        if f["type"] == "formula":
            item = slot.split("/")[-1]
            answer = BUDGET_SHEETS[item][f["key"]] if item in BUDGET_SHEETS else SHEET_ANSWERS[f["key"]]
            page.fill(f'#item input[name="{f["key"]}"]', answer)
        elif f["type"] == "choice":
            choice = f["expected"] if not wrong else (f["expected"] + 1) % len(f["options"])
            page.locator(f'#item input[name="{f["key"]}"][value="{choice}"]').check()
        else:
            value = f["expected"] + (1 if wrong else 0)
            page.fill(f'#item input[name="{f["key"]}"]', str(round(value, f["decimals"])))
    return fields


def test_programme_lists_nine_chapters_with_status(page):
    act(page, "lab")
    act(page, "lab-0")
    text = page.locator("main").inner_text()
    for title in ["Mathematical Foundations", "Business Finance", "Acquisition Economics", "Customer Economics", "Executive Decision-Making"]:
        assert title in text
    assert text.count("Planned") == 0
    assert text.count("Partly available") == 1, "Business Finance still has planned lessons"
    act(page, "l-chapter-acquisition")
    text = page.locator("main").inner_text()
    for title in ["CPM, CPC and CPA", "ROAS and MER", "First-order profitability", "Attributed vs incremental performance"]:
        assert title in text
    act(page, "l-overview")
    act(page, "l-chapter-business")
    assert "Planned in this chapter" in page.locator("main").inner_text()
    assert "Income statement" in page.locator("main").inner_text()


def test_learn_without_calculation_then_quick_check(page):
    open_lesson(page, "math", "math.ratios")
    main = page.locator("main")
    assert "Ratio = quantity A ÷ quantity B" in main.inner_text()
    assert page.locator(".workedsteps").count() == 0, "worked example hidden until asked"
    act(page, "l-example-math.ratios")
    assert "€6,000 ÷ 150 = €40" in main.inner_text()
    fill_expected(page, "ex:math.ratios/check")
    page.click("#item button.primary")
    assert "1/1 correct" in page.locator("#review").inner_text()
    first = saved(page)["attempts"][-1]["caseId"]
    act(page, "l-next-math.ratios|check")
    assert saved(page)["pending"]["ex:math.ratios/check"]["caseId"] != first, "another question from the bank"
    labels = [e["label"] for e in saved(page)["helpEvents"]]
    assert "Fractions and ratios lesson" in labels and "Fractions and ratios worked example" in labels


def test_practice_levels_hints_diagnosis_and_new_case(page):
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    slot = "ex:math.percentages/percent-of"
    assert "Counts as:" in page.locator(".lesson .item .tag").inner_text()
    act(page, "l-hint-math.percentages|percent-of")
    act(page, "l-hint-math.percentages|percent-of")
    assert "Hint 2" in page.locator("#hint").inner_text()
    data = saved(page)["pending"][slot]["snapshot"]
    case = saved(page)["pending"][slot]["caseId"]
    # Typical mistake: multiply by the rate without dividing by 100.
    f = data["fields"][0]
    base = float(data["data"][0]["value"].replace("€", "").replace(",", ""))
    rate = float(data["data"][1]["value"].replace("%", ""))
    page.fill('#item input[name="value"]', str(round(base * rate, 2)))
    page.click("#item button.primary")
    review = page.locator("#review").inner_text()
    assert "0/1 correct" in review and "divide by 100" in review
    assert "Expected: " + str(f["expected"]) in review.replace(".0 ", " ")
    act(page, "l-next-math.percentages|percent-of")
    assert saved(page)["pending"][slot]["caseId"] != case
    assert page.locator('[data-action^="l-item-math.percentages|"]').count() == 3


def test_unit_mismatch_is_explained_on_the_field(page):
    open_lesson(page, "math", "math.points")
    act(page, "l-tab-practice")
    fields = saved(page)["pending"]["ex:math.points/points"]["snapshot"]["fields"]
    page.fill('#item input[name="pp"]', f'{fields[0]["expected"]} %')
    page.fill('#item input[name="rel"]', str(fields[1]["expected"]))
    page.click("#item button.primary")
    assert page.get_attribute('#item input[name="pp"]', "aria-invalid") == "true"
    assert "percentage points" in page.locator("#err-pp").inner_text()


def test_every_lesson_and_level_can_be_completed_in_the_browser(page):
    from content_ids import LESSONS
    for chapter, lesson, items in LESSONS:
        open_lesson(page, chapter, lesson)
        act(page, "l-tab-practice")
        for item in items:
            act(page, f"l-item-{lesson}|{item}")
            slot = f"ex:{lesson}/{item}"
            fields = fill_expected(page, slot)
            page.click("#item button.primary")
            review = page.locator("#review").inner_text()
            assert f"{len(fields)}/{len(fields)} correct" in review, f"{lesson}/{item}: {review[:120]}"
    assert page.errors == []


def test_chart_is_drawn_from_zero_and_described(page):
    open_lesson(page, "math", "math.data")
    act(page, "l-tab-practice")
    label = page.get_attribute(".chart svg", "aria-label")
    assert "Axis starts at zero" in label and "Jan:" in label


def test_resume_and_passport(page):
    open_lesson(page, "business", "fin.markup")
    act(page, "home")
    assert "Continue: Markup" in page.locator("main").inner_text()
    act(page, "l-lesson-fin.markup")
    act(page, "l-tab-practice")
    fill_expected(page, "ex:fin.markup/markup")
    page.click("#item button.primary")
    act(page, "skill")
    row = page.locator("tr", has_text="Compute and convert markup").inner_text()
    assert "Solved with a reference" in row and "1/1" in row
    assert "BUSINESS FINANCE" in page.locator("table").first.inner_text().upper()


def test_lesson_pages_are_accessible(page):
    open_lesson(page, "business", "fin.contribution")
    act(page, "l-example-fin.contribution")
    assert page.evaluate(CONTRAST) == []
    act(page, "l-tab-practice")
    assert page.evaluate(CONTRAST) == []
    page.evaluate("document.body.classList.add('dark')")
    assert page.evaluate(CONTRAST) == []
    unnamed = page.evaluate("""[...document.querySelectorAll('main input, main button')].filter(e =>
        !(e.getAttribute('aria-label') || [...(e.labels || [])].map(l => l.textContent).join('') || e.textContent).trim()
      ).length""")
    assert unnamed == 0
    page.set_viewport_size({"width": 320, "height": 700})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def test_review_queue_opens_new_cases_without_the_lesson(page):
    # Practise once, then pretend three days have passed.
    open_lesson(page, "business", "fin.markup")
    act(page, "l-tab-practice")
    fill_expected(page, "ex:fin.markup/markup")
    page.click("#item button.primary")
    first_case = saved(page)["attempts"][-1]["caseId"]
    page.evaluate("""() => {
      const s = JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3'));
      const back = (t) => new Date(Date.parse(t) - 3 * 86400000).toISOString();
      for (const a of s.attempts) { a.at = back(a.at); a.startedAt = back(a.startedAt); }
      for (const e of s.helpEvents) e.at = back(e.at);
      localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify(s));
    }""")
    page.reload()
    page.wait_for_selector("#nav button")
    assert "ready" in page.locator("main").inner_text()
    act(page, "review")
    assert "Compute and convert markup" in page.locator("main").inner_text()
    button = page.locator('[data-action^="l-review-fin.markup|"]').first
    _, item, skill = button.get_attribute("data-action").split("|")
    button.click()
    assert "REVIEW" in page.locator("main").inner_text().upper()
    assert "Markup (%) = (price − cost)" not in page.locator("main").inner_text(), "no formula shown first"
    slot = f"rv:fin.markup/{item}@{skill}"  # reviews have their own slot (phase 3)
    assert saved(page)["pending"][slot]["caseId"] != first_case
    assert "Counts as: Solved on your own" in page.locator(".item .tag").inner_text()
    fill_expected(page, slot)
    page.click("#item button.primary")
    assert "Solved on your own" in page.locator("#review").inner_text()
    assert page.errors == []


def test_spreadsheet_live_results_keyboard_and_typed_values(page):
    open_lesson(page, "business", "fin.sheet")
    act(page, "l-tab-practice")
    cell = page.locator('#item input[name="D2"]')
    cell.fill("=(B2-C2)/B2*100")
    expected = saved(page)["pending"]["ex:fin.sheet/margins"]["snapshot"]["fields"][0]["expected"]
    live = page.locator('[data-live="D2"]').inner_text().replace(",", "")
    assert abs(float(live) - expected) < 0.01, "live result shown while typing"
    cell.press("ArrowDown")
    assert page.evaluate("document.activeElement.name") == "D3"
    page.keyboard.type(str(saved(page)["pending"]["ex:fin.sheet/margins"]["snapshot"]["fields"][1]["expected"]))
    page.keyboard.press("Enter")
    assert page.evaluate("document.activeElement.name") == "D4"
    page.keyboard.type("=(B4-C4")
    page.keyboard.press("Enter")  # last cell: submits
    assert "#SYNTAX!" in page.locator("#err-D4").inner_text()
    page.fill('#item input[name="D4"]', "=(B4-C4)/B4*100")
    page.click("#item button.primary")
    review = page.locator("#review").inner_text()
    assert "2/3 correct" in review
    assert "typed in" in review, "a typed number is not accepted as a formula"
    assert page.errors == []


def test_ltv_demo_updates_and_records_nothing(page):
    open_lesson(page, "customer", "cust.ltv")
    before = json.dumps(saved(page))
    out = page.locator("#demoOut").inner_text()
    assert "12-month contribution LTV" in out and "Payback" in out
    slider = page.locator('#demo input[name="ret"]')
    slider.fill("35")
    slider.dispatch_event("input")
    after = page.locator("#demoOut").inner_text()
    assert after != out
    assert "35%" in page.locator('#demo output[data-for="ret"]').inner_text()
    label = page.get_attribute("#demoOut .chart svg", "aria-label")
    assert "Axis starts at zero" in label and "CAC" in label
    page.locator('#demo input[name="cac"]').fill("120")
    page.locator('#demo input[name="cac"]').dispatch_event("input")
    assert "First order, after CAC" in page.locator("#demoOut").inner_text()
    # Exploring the demo is not evidence: attempts and help are unchanged.
    a, b = json.loads(before), saved(page)
    assert a.get("attempts") == b.get("attempts") and a.get("helpEvents") == b.get("helpEvents")
    assert page.evaluate(CONTRAST) == []


def test_cohort_items_show_simulated_table_and_line_chart(page):
    open_lesson(page, "customer", "cust.cohorts")
    act(page, "l-tab-practice")
    text = page.locator(".item").first.inner_text()
    assert "Simulated data" in text and "0 (first order)" in text
    assert page.locator(".datatable th[scope=col]").count() == 3
    act(page, "l-item-cust.cohorts|cohort-compare")
    label = page.get_attribute(".chart.line svg", "aria-label")
    assert "Discount campaign" in label and "Search ads" in label and "Axis starts at zero" in label
    assert page.evaluate(CONTRAST) == []
    page.set_viewport_size({"width": 320, "height": 700})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def test_spreadsheet_fill_down_and_safe_csv_downloads(page):
    open_lesson(page, "business", "fin.sheet")
    act(page, "l-tab-practice")
    page.fill('#item input[name="D2"]', "=(B2-C2)/B2*100")
    page.focus('#item input[name="D2"]')
    act(page, "l-filldown")
    assert page.input_value('#item input[name="D3"]') == "=(B3-C3)/B3*100"
    assert page.input_value('#item input[name="D4"]') == "=(B4-C4)/B4*100"
    assert "Filled D3, D4" in page.locator("#sheetToolNote").inner_text()
    page.fill('#item input[name="D3"]', "")
    page.focus('#item input[name="D3"]')
    page.keyboard.press("Control+d")
    assert page.input_value('#item input[name="D3"]') == "=(B3-C3)/B3*100"
    with page.expect_download() as d:
        act(page, "l-csv-formulas")
    text = open(d.value.path(), encoding="utf-8-sig").read()
    assert "=(B2-C2)/B2*100" in text and "Product" in text
    with page.expect_download() as d:
        act(page, "l-csv-values")
    text = open(d.value.path(), encoding="utf-8-sig").read()
    assert "=(" not in text and "Margin %" in text
    page.click("#item button.primary")
    assert "3/3 correct" in page.locator("#review").inner_text()
    assert page.errors == []


def test_marginal_demo_explains_the_next_euro(page):
    open_lesson(page, "budgeting", "bud.marginal")
    before = json.dumps(saved(page).get("attempts"))
    out = page.locator("#demoOut").inner_text()
    assert "Marginal CAC" in out and "Best spend" in out
    spend = page.locator('#demo input[name="spend"]')
    spend.fill("40000")
    spend.dispatch_event("input")
    assert "past the point" in page.locator("#demoOut").inner_text()
    label = page.get_attribute("#demoOut .chart svg", "aria-label")
    assert "Value of new customers" in label and "Ad spend" in label
    assert json.dumps(saved(page).get("attempts")) == before
    assert page.evaluate(CONTRAST) == []


def test_mission_steps_recommendation_grid_and_model_answer(page):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-budgeting")
    assert "Professional mission" in page.locator("main").inner_text()
    act(page, "l-lesson-mission.qbr")
    assert "Fictional company" in page.locator("main").inner_text()
    act(page, "l-item-mission.qbr|pnl")
    assert page.locator("[data-action^='l-next-']").count() == 0, "one fixed case: no new case to skip to"
    fill_expected(page, "ex:mission.qbr/pnl")
    page.click("#item button.primary")
    assert "3/3 correct" in page.locator("#review").inner_text()
    act(page, "l-item-mission.qbr|channels")
    act(page, "l-item-mission.qbr|recommend")
    assert "Write yours first" in page.locator("main").inner_text()
    page.fill("#missionText", "Plan B: cut Social to 14000 because its marginal CAC is 50 against a 38 LTV.")
    page.locator("#missionText").dispatch_event("input")
    assert "16 words" in page.locator("#wordCount").inner_text()
    page.click("#missionNote button.primary")
    assert "Saved" in page.locator("#missionSaved").inner_text()
    page.locator('#missionGrid input[value="2"]').check()
    assert "1/9" in page.locator("#gridScore").inner_text()
    notes = {n["caseId"]: n["text"] for n in saved(page)["notes"]}
    assert notes["mission.qbr@1"].startswith("Plan B") and notes["mission.qbr@1#self-assessment"] == "2"
    act(page, "l-model-mission.qbr")
    text = page.locator("main").inner_text()
    assert "Other defensible answers" in text and "Plan A (no change)" in text
    assert page.evaluate(CONTRAST) == []
    page.reload()
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-budgeting")
    assert "recommendation written" in page.locator("main").inner_text()
    assert page.errors == []


def test_statistics_demos_are_reproducible_and_not_recorded(page):
    open_lesson(page, "statistics", "stat.centre")
    before = json.dumps(saved(page).get("attempts"))
    big = page.locator('#demo input[name="big"]')
    big.fill("1500")
    big.dispatch_event("input")
    text = page.locator("#demoOut").inner_text()
    assert "Median\n60" in text
    assert "almost no real day" in text
    act(page, "l-chapter-statistics")
    act(page, "l-lesson-stat.confidence")
    first = page.locator("#demoOut").inner_text()
    assert "of 100" in first
    label = page.get_attribute("#demoOut .chart.intervals svg", "aria-label")
    assert "intervals contain the true value" in label
    act(page, "l-redraw-stat.confidence")
    assert "Simulation 2" in page.locator("main").inner_text()
    second = page.locator("#demoOut").inner_text()
    act(page, "l-chapter-statistics")
    act(page, "l-lesson-stat.confidence")
    assert page.locator("#demoOut").inner_text() == second, "same seed, same draw"
    act(page, "l-chapter-statistics")
    act(page, "l-lesson-stat.standard-error")
    n = page.locator('#demo input[name="n"]')
    n.fill("4000")
    n.dispatch_event("input")
    assert "Standard error (formula)" in page.locator("#demoOut").inner_text()
    assert json.dumps(saved(page).get("attempts")) == before
    assert page.evaluate(CONTRAST) == []
    assert page.errors == []


def test_experimentation_demos(page):
    open_lesson(page, "experimentation", "exp.ztest")
    before = json.dumps(saved(page).get("attempts"))
    n = page.locator('#demo input[name="n"]')
    n.fill("400")
    n.dispatch_event("input")
    assert "Not significant ≠ no effect" in page.locator("#demoOut").inner_text()
    n.fill("50000")
    n.dispatch_event("input")
    assert "plausible lifts are all positive" in page.locator("#demoOut").inner_text()
    act(page, "l-chapter-experimentation")
    act(page, "l-lesson-exp.power")
    lift = page.locator('#demo input[name="lift"]')
    lift.fill("0")
    lift.dispatch_event("input")
    out = page.locator("#demoOut").inner_text()
    assert "False positives (simulated)" in out and "spread evenly" in out
    act(page, "l-chapter-experimentation")
    act(page, "l-lesson-exp.peeking")
    looks = page.locator('#demo input[name="looks"]')
    looks.fill("20")
    looks.dispatch_event("input")
    assert "Looks used (divides the test evenly)\n20" in page.locator("#demoOut").inner_text()
    act(page, "l-chapter-experimentation")
    act(page, "l-lesson-exp.business")
    cost = page.locator('#demo input[name="cost"]')
    cost.fill("500000")
    cost.dispatch_event("input")
    assert "not worth deploying" in page.locator("#demoOut").inner_text()
    assert json.dumps(saved(page).get("attempts")) == before
    assert page.evaluate(CONTRAST) == []
    assert page.errors == []


def test_experimentation_review_mission(page):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-experimentation")
    act(page, "l-lesson-mission.exp")
    assert "Experiment dossier" in page.locator("main").inner_text()
    act(page, "l-item-mission.exp|quality")
    fill_expected(page, "ex:mission.exp/quality")
    page.click("#item button.primary")
    assert "3/3 correct" in page.locator("#review").inner_text()
    act(page, "l-item-mission.exp|recommend")
    page.fill("#missionText", "E1 do not deploy. E2 continue. E3 rerun after fixing the split. E4 deploy and monitor margin.")
    page.click("#missionNote button.primary")
    act(page, "l-model-mission.exp")
    text = page.locator("main").inner_text()
    assert "E3 — Email subject" in text and "Other defensible answers" in text
    assert page.evaluate(CONTRAST) == []
    assert page.errors == []


def test_analytics_and_executive_demos(page):
    open_lesson(page, "advanced", "ana.regression")
    before = json.dumps(saved(page).get("attempts"))
    x = page.locator('#demo input[name="x"]')
    x.fill("90")
    x.dispatch_event("input")
    assert "Extrapolation" in page.locator("#demoOut").inner_text()
    act(page, "l-chapter-advanced")
    act(page, "l-lesson-ana.mmm")
    lam = page.locator('#demo input[name="lambda"]')
    lam.fill("0.9")
    lam.dispatch_event("input")
    assert "after the campaign" in page.locator("#demoOut").inner_text()
    open_lesson(page, "executive", "exec.risk")
    lose = page.locator('#demo input[name="lose"]')
    lose.fill("1000")
    lose.dispatch_event("input")
    assert "risks the company" in page.locator("#demoOut").inner_text()
    assert json.dumps(saved(page).get("attempts")) == before
    assert page.evaluate(CONTRAST) == []
    assert page.errors == []
