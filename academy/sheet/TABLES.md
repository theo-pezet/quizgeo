# Sheets for tables (sheet-tables@1)

What the spreadsheet of the Finance lab reads when an exercise says `tables: true`, and why.

## Contract

- The flag is stored in the frozen snapshot of the exercise. A sheet without it keeps the published grammar: the same formulas are read, and the same ones are refused with the same words.
- Added: texts between quotes (60 characters at most), `&`, `SUMIF(S)`, `COUNTIF(S)`, `AVERAGEIF(S)`, `COUNT`, `COUNTA`, `XLOOKUP` (four parts at most), `VLOOKUP`, `IFERROR`, `ABS`, and `AND` / `OR` inside `IF`.
- An answer is always a number. A text can be read, compared and joined, never expected.
- The limits do not change: 200 characters, 120 tokens, 20 levels, 13 columns, 30 rows.

## Safety

| Risk | Answer |
| --- | --- |
| A formula run as code | Never: it is read by a parser and evaluated by walking the tree, as before. No `eval`, no `Function`. |
| A criterion used as a pattern that freezes the page | `*` and `?` are matched by a linear function; no criterion becomes a `RegExp`. |
| A text shown as HTML | Values and the formula line are escaped (browser test with an `<img onerror>`). |
| A dangerous formula in the CSV | Only formulas this parser accepts are written as formulas. `HYPERLINK`, `WEBSERVICE`, `INDIRECT` and DDE are unknown names. |

## Grading

Each exercise has nine hidden variants, and the generator places in them the case that gives a slip away (each channel on the last line, each code missing in turn). With three random variants, a list one line too short passed 39 times out of 200, and a missing `IFERROR` 101 times. Now: never on 200 cases.

Advice is given only when the repaired formula is right on the sheet and on every variant.

## Compared with a real spreadsheet

On 25 December 2026, 3,912 results were compared with LibreOffice 24.2 (the solutions, and formulas drawn at random). It found one defect, now corrected: an empty cell joined with `&` gives nothing, not 0. `XLOOKUP` does not exist in that version; it was compared with `INDEX` and `MATCH`. This comparison is not part of the CI. The remaining differences:

- `"*"` finds texts only, as Excel documents; LibreOffice also finds numbers.
- The criterion `20` finds the text “20”; LibreOffice does not.
- `VLOOKUP(…, TRUE)` on an empty cell looks for 0; LibreOffice answers #N/A.
- A sign joined to an empty cell or to a text (`">="&B6`) is refused with an explanation, instead of 0.
- `VLOOKUP` and `XLOOKUP` do not read wildcards.
- `VLOOKUP` without `FALSE` on a list that is not sorted is refused. A real spreadsheet may answer anything.

Excel itself was not available: its behaviour above comes from its documentation, not from a test.
