# Sheets for tables (sheet-tables@1)

What the spreadsheet of the Finance lab reads when an exercise says `tables: true`, and why.

## Contract

- The flag is stored in the frozen snapshot of the exercise. A sheet without it keeps the published grammar: the same formulas are read, and the same ones are refused with the same words.
- Added: texts between quotes (60 characters at most), `&`, `SUMIF(S)`, `COUNTIF(S)`, `AVERAGEIF(S)`, `COUNT`, `COUNTA`, `XLOOKUP` (four parts at most), `VLOOKUP`, `IFERROR`, `ABS`, and `AND` / `OR` inside `IF`.
- An answer is always a number. A text can be read, compared and joined, never expected (sheet-texts@1, below, adds this).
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

# Sheets for texts (sheet-texts@1)

Asked with `tables: true` and `texts: true`. A sheet with `tables` alone keeps its grammar, word for word.

## Contract

- Added: `TRIM`, `LEFT`, `RIGHT`, `MID`, `LEN`, `FIND`, `SEARCH`, `SUBSTITUTE`, `UPPER`, `LOWER`, `PROPER`, `VALUE`, `TEXTBEFORE`, `TEXTAFTER`, and `ISNUMBER` / `ISERROR` as the first part of `IF`. Their French names are refused with the name to write.
- In a calculation, a text made only of digits counts as a number (`"45"*2`), as in spreadsheets. `SUM` on a range still skips it.
- An answer may be a text. It is compared letter for letter: capitals and spaces are the exercise. The field stores it as its only option and keeps `expected: 0`, because every published version refuses to read an `expected` that is not a number.
- Spaces at the start, at the end or doubled are shown as ␣ in the grid. The CSV keeps real spaces.
- No text of the learner becomes a `RegExp`. `SEARCH` refuses `*` and `?` instead of reading them as wildcards.

## Compared with a real spreadsheet

On 26 December 2026, 281 formulas were compared with LibreOffice 24.2: 251 give the same result. The others: 27 use `TEXTBEFORE` or `TEXTAFTER`, which this version does not have (checked by hand only); `FIND("", …)` and `SEARCH("", …)` give 1 here, as Excel documents, and an error there; `SUM(A8,1)` with a text in A8 is refused here, as in the published sheets. Not part of the CI. Excel was not available.

# Sheets for dates (sheet-dates@1)

Asked with `tables: true` and `dates: true`. Such a sheet also has the text functions. The other sheets keep their grammar.

## Contract

- A date is a number of days, as in spreadsheets: 4 May 2026 is 46146. The cells listed in `formats` with `"date"` show it as 2026-05-04. An answer keeps a number in `expected`, so nothing changes in what is saved.
- Added: `DATE`, `YEAR`, `MONTH`, `DAY`, `WEEKDAY` (second part 1, 2 or 3), `ISOWEEKNUM`, `EDATE`, `EOMONTH`. `TODAY` and `NOW` are refused with the reason: the answer would change every morning.
- From 1 March 1900 to 31 December 2199, in UTC. Before that, spreadsheets do not agree with each other. An empty cell is refused, where a real spreadsheet reads 30 or 31 December 1899.
- `DATE` asks for the year with four digits. A date typed as text is not turned into a date.
- The CSV writes dates as 2026-05-04.

## Compared with a real spreadsheet

On 26 December 2026, 278 formulas were compared with LibreOffice 24.2 (leap years, ends of months, first and last weeks of 14 years): all give the same result. Not part of the CI. Excel was not available.

# Compared again, with formulas drawn at random

On 27 December 2026, about 32,500 formulas drawn at random (all the functions above, nested) were compared with LibreOffice 24.2. Not part of the CI: the drawing tool is not in the repository. Excel was not available. Three gaps were found and corrected, with tests in `like-a-spreadsheet.test.mjs`:

- An empty cell is now equal to `""` and to 0, and stays empty through `IF`, `IFERROR` and a lookup. Before, `IF(A3="",…)` was never true.
- `AVERAGE(B1,B2,B3)`, `MIN` and `MAX` skip an empty cell given alone, as they did in a range. This one also changes the sheets without `tables`.
- `ROUND` keeps 15 digits before it rounds: `ROUND(8.325,2)` is 8.33. Before, 572 of the 10,000 amounts from 0.005 to 99.995 lost a cent. Also in the sheets without `tables`.

More differences kept on purpose: `ROUND` with a number of decimals below 0 is refused; `LEFT(A1,2.5)` and a text used as a number of characters follow the messages above, and a missing or negative number is an error with its reason.
