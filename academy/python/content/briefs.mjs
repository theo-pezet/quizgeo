// The same instructions, laid out to be read on a phone: one rule on each
// line, code set apart. Only for the exercises whose text was a wall.
// `instructions` stays the reference. briefs.test.mjs checks that no name, no
// number and no special value of it is lost or added here.
// ¦ stands for the back quote of Markdown, which ends a JavaScript template.
const md = (text) => String.raw(text).trim().replaceAll("¦", "`");

export const BRIEFS = Object.freeze({
"py2.validate-row": md`
Write ¦problems(row)¦. The row is a dictionary of text values, as read by ¦csv.DictReader¦. Return a list of messages, empty when the row is fine.

- ¦"missing <field>"¦ for each of ¦date¦, ¦channel¦, ¦spend¦ and ¦conversions¦ that is absent or blank
- ¦"bad date"¦ if ¦date¦ is not a real YYYY-MM-DD date
- ¦"bad spend"¦ if ¦spend¦ is not a number, or is negative
- ¦"bad conversions"¦ if ¦conversions¦ is not a whole number ≥ 0

A missing field gets no other message. The order of the messages does not matter.`,

"py2.traceback-chain": md`
A report script crashed with this traceback:

¦¦¦
Traceback (most recent call last):
  File "report.py", line 21, in <module>
    print(summary(rows))
  File "report.py", line 15, in summary
    total = sum(cpa(r) for r in rows)
  File "report.py", line 15, in <genexpr>
  File "report.py", line 9, in cpa
    return r["spend"] / conv
TypeError: unsupported operand type(s) for /: 'float' and 'NoneType'
¦¦¦

Here are lines 5–9 of the script:

¦¦¦
def conversions(r):
    if r["clicks"]: return r["orders"]
def cpa(r):
    conv = conversions(r)
    return r["spend"] / conv
¦¦¦`,

"py3.channel-kpis": md`
Write ¦channel_kpis(path)¦. It returns, for each channel, a dictionary with ¦spend¦, ¦impressions¦, ¦clicks¦, ¦conversions¦, ¦revenue¦, ¦ctr¦, ¦conversion_rate¦, ¦cpa¦ and ¦roas¦.

**Clean the rows:**

1. Drop the TOTAL line (campaign ¦"TOTAL"¦) and exact duplicate rows. Keep the first.
2. Trim and capitalise the channel: ¦"social "¦ → ¦"Social"¦.
3. Read amounts like ¦"€1 204,50"¦, with your ¦parse_amount¦ from Module 2.
4. Leave out a row whose spend, conversions or revenue is missing or unreadable, whose spend is negative, or whose conversions exceed its clicks.

**Then compute, from the totals of the channel:**

- CTR % = clicks ÷ impressions × 100
- conversion rate % = conversions ÷ clicks × 100
- CPA = spend ÷ conversions
- ROAS = revenue ÷ spend

Round spend, revenue and every ratio to 2 decimals at the end, not row by row.`,

"py3.pd-clean": md`
Write ¦clean(df)¦ returning ¦(kept, anomalies, report)¦. The data arrive as text (from py3.pd-load), and ¦parse_amount¦ is given.

**The rules, the same as in the standard-library analysis:**

1. Remove the TOTAL line and exact duplicate rows. Keep the first.
2. Correct the channel spellings (¦strip¦, ¦capitalize¦), the DD/MM/YYYY dates (→ YYYY-MM-DD) and amounts written like ¦"€1 204,50"¦.
3. Exclude, and list with the reason, rows whose spend, conversions or revenue is missing or unreadable, whose spend is negative, or whose conversions exceed clicks.
4. Keep the rest.

**What you return:**

- ¦kept¦: the cleaned DataFrame. Spend and revenue are floats; impressions, clicks and conversions are integers.
- ¦anomalies¦: the excluded rows, with a ¦"problems"¦ column. Reasons are separated by ¦"; "¦.
- ¦report¦: a dictionary with the five keys below.

¦¦¦
{"rows_in",
 "removed": {"total_line", "duplicates"},
 "corrected": {"channel", "date", "spend", "revenue"},
 "excluded",
 "rows_used"}
¦¦¦`,

"py3.pd-kpis": md`
¦clean()¦ from the previous step is given. Write ¦channel_kpis(df)¦ returning a DataFrame indexed by channel, with these columns:

- the totals: ¦spend¦, ¦impressions¦, ¦clicks¦, ¦conversions¦, ¦revenue¦
- ¦ctr¦ and ¦conversion_rate¦, in %
- ¦cpa¦ and ¦roas¦

Compute the last four from the totals, and round to 2 decimals at the end.

Why not the mean of each row's CPA? Print this line next to your result, and compare Search:

¦¦¦
df.assign(cpa=df.spend / df.conversions).groupby("channel")["cpa"].mean()
¦¦¦`,

"py3.pd-read-results": md`
The cleaned quarter gives, by channel:

- Search: CPA 20.12 €, ROAS 3.49
- Social: CPA 38.45 €, ROAS 1.91
- Display: CPA 81.19 €, ROAS 0.86
- Email: CPA 4.29 €, ROAS 17.17
- Affiliates: CPA 14.26 €, ROAS 4.98

5 rows were excluded.`,

"py3.pd-monthly": md`
The file ¦/data/daily-de.csv¦ has one row per day: date (DD.MM.YYYY), sessions, orders, revenue and spend. It uses decimal commas, and semicolons between the columns. One day was exported twice.

**Write two functions:**

- ¦load_de(path)¦ returns a clean DataFrame: numbers as numbers, ¦date¦ as datetime, the duplicate removed.
- ¦monthly(df)¦ returns a DataFrame indexed by month (¦"2026-01"¦ …).

**The columns of ¦monthly¦:**

- ¦sessions¦, ¦orders¦, ¦revenue¦ and ¦spend¦: sums, with revenue and spend rounded to 2 decimals
- ¦roas¦ = revenue ÷ spend, from the monthly totals, rounded to 2`,

"py4.ab-test": md`
Write ¦ab_test(k1, n1, k2, n2)¦. The control has ¦k1¦ conversions out of ¦n1¦ users, the treatment ¦k2¦ out of ¦n2¦. Return a dictionary:

- ¦abs¦: the difference of the rates, as a fraction
- ¦rel¦: the relative lift, as a fraction
- ¦z¦ and ¦p¦: the two-sided pooled two-proportion z-test
- ¦ci¦: the 95% Newcombe interval for the difference, a pair

Counts must be whole numbers with ¦n >= 1¦ and ¦0 <= k <= n¦. Otherwise raise ¦ValueError¦.

**An undefined result is None, never zero:**

- ¦rel¦ is ¦None¦ when the control rate p1 is 0.
- ¦z¦ and ¦p¦ are ¦None¦ when the pooled variance is zero (both groups 0% or both 100%): the test is not applicable. ¦abs¦ and the 95% interval are still returned. This is not evidence of no effect.

**Newcombe's interval** combines the Wilson interval ¦(l, u)¦ of each rate, given by ¦scipy.stats.binomtest(k, n).proportion_ci(method="wilson")¦:

- low = d − √((p2 − l2)² + (u1 − p1)²)
- high = d + √((u2 − p2)² + (p1 − l1)²)

**Check yourself** on the Finance Lab's Brightleaf dossier:

- E1: 9,600/400,000 vs 10,080/400,000
- E2: 48/1,500 vs 63/1,500
- E4: 2,100/60,000 vs 2,400/60,000
- Newcombe's published example: 48/80 vs 56/70 → 0.0524 to 0.3339`,

"py4.power": md`
Write ¦sample_size(p1, p2, power=0.8, alpha=0.05)¦: the users per group for a two-sided test (normal approximation, as in the Finance Lab), rounded up.

- n = (z₁₋α/₂ √(2 p̄ (1 − p̄)) + z_power √(p1 (1 − p1) + p2 (1 − p2)))² / (p2 − p1)²
- p̄ = (p1 + p2) / 2

Write ¦simulate_power(p1, p2, n, sims=2000, seed=1)¦:

1. Draw ¦sims¦ tests of ¦n¦ users per group with ¦numpy.random.default_rng(seed)¦ and ¦rng.binomial¦.
2. Run the pooled z-test on each.
3. Return the share with p < 0.05.

10% → 12% needs 3,841 per group (the Finance Lab's figure). Does your simulation find about 80%?`,

"py4.paired": md`
The file ¦/data/prompt-eval.csv¦ has 400 support questions, each answered by prompt A and by prompt B. In ¦a_correct¦ and ¦b_correct¦, 1 is right and 0 is wrong. It is the shape of an AI evaluation.

Write ¦mcnemar(a, b)¦ returning a dictionary:

- ¦acc_a¦ and ¦acc_b¦
- ¦a_wrong_b_right¦ and ¦a_right_b_wrong¦
- ¦p¦, from McNemar's exact test

**The exact test.** Only the questions where A and B disagree inform the comparison. Under H0, each disagreement goes either way with probability 1/2. So p is:

¦¦¦
scipy.stats.binomtest(min(b01, b10), b01 + b10, 0.5).pvalue
¦¦¦

Then compare with a two-proportion z-test on the accuracies, as if they were independent groups. Why is it so different?`,

"py5.periods": md`
Write ¦report_periods(today)¦ for a report produced on the date ¦today¦ (a ¦datetime.date¦). Return a dictionary of ¦(start, end)¦ pairs, both included:

- ¦"week"¦: the last complete ISO week (Monday–Sunday) ending before today
- ¦"previous_week"¦: the week before it
- ¦"month_to_date"¦: from the 1st of today's month to yesterday
- ¦"rolling_28"¦: the 28 days ending yesterday. It is a rolling window, not a calendar period.

**On the 1st of any month,** ¦month_to_date¦ is ¦None¦: no day of the month is complete yet. Never return an interval whose end is before its start.

A month to date is incomplete by nature: compare it only with the same days of another month.

A report run on a Wednesday must not use the current week: it has only two days.`,

"py5.forecast": md`
Write ¦forecasts(series, split, horizon)¦ for a daily Series (calendar index) and a split date. It forecasts the ¦horizon¦ days after ¦split¦, using ONLY values up to ¦split¦.

**Return a DataFrame with two columns:**

- ¦naive¦: the last value on or before ¦split¦, repeated
- ¦seasonal¦ (seasonal naive): the value on the same weekday of the last observed week, y[T + h − 7k] with k = ceil(h / 7)

Then write ¦mae(actual, forecast)¦, and compare the two baselines on 1–29 November 2026.

Then try the tempting version, y[t − 7] for every day. It reads November values to forecast November: this is leakage.

Any real model must beat these baselines on the same chronological split before it is trusted.`,

"py5.log-validation": md`
Write ¦validate(rows, logger)¦ for a list of dictionaries read from a CSV. All values are text, and ¦"line"¦ holds the CSV line number.

A row is valid when ¦spend¦ and ¦revenue¦ are numbers ≥ 0 and ¦orders¦ is a whole number ≥ 0. Return the list of valid rows, with numbers converted.

**What to log:**

- For each rejected row, a WARNING ¦"line N: <reason>"¦. One message per row, reasons separated by ¦"; "¦.
- At the end, an INFO ¦"K valid rows, R rejected"¦.
- For an empty list, an ERROR. Return ¦[]¦.`,

"py6.normalize-url": md`
Write ¦canonical_url(url)¦ returning a canonical http(s) URL string. Strip surrounding spaces first.

**Refuse** with a ¦ValueError¦ quoting the original text:

- a non-string, or empty text
- whitespace inside
- a scheme other than http/https
- a missing host
- credentials (¦user:password@¦)
- an invalid port

**The address:**

- Lowercase the scheme and the host.
- Drop default ports (80 for http, 443 for https). Keep a non-default port.
- Use ¦"/"¦ when the path is empty. Keep the path's case.
- Drop the fragment.
- Percent-encoding: decode unreserved characters (A-Z a-z 0-9 - . _ ~) and uppercase the hex digits of the others.

**The query:**

- Drop tracking parameters, in any case: ¦utm_*¦, ¦gclid¦, ¦fbclid¦, ¦mc_cid¦, ¦mc_eid¦, ¦msclkid¦. Keep all others.
- Keep blank values and duplicates.
- Sort pairs by (key, value), and encode them with ¦urlencode¦.`,

"py6.link-map": md`
Write ¦link_inventory(html_text, base_url)¦ with ¦html.parser.HTMLParser¦. Only ¦<a href="...">¦ anchors count.

**Skip an anchor,** and increment ¦skipped¦, when:

- ¦href¦ is missing or blank
- it starts with ¦"#"¦ (same-page fragment)
- the resolved URL is not http(s): ¦mailto:¦, ¦tel:¦, ¦javascript:¦, ¦data:¦

**For the other links:**

1. Strip surrounding spaces, and resolve relative links with ¦urljoin(base_url, href)¦.
2. Lowercase the scheme and the host, and drop default ports.
3. Drop the fragment and the tracking parameters (¦utm_*¦, ¦gclid¦, ¦fbclid¦).
4. Sort the remaining query pairs.
5. Use ¦"/"¦ for an empty path. The path's case stays as written.

**Return a dictionary:**

- ¦"internal"¦: sorted distinct links on the base URL's host
- ¦"external"¦: sorted distinct links on other hosts
- ¦"duplicates"¦: sorted links, internal or external, that appeared more than once in the anchors
- ¦"skipped"¦: the number of skipped anchors`,

"py6.seo-duplicates": md`
Write ¦duplicate_findings(pages, min_words=20, threshold=0.8)¦. Each page is a dictionary with ¦url¦ and optional ¦title¦, ¦description¦ and ¦text¦.

Return ¦{"titles": [...], "descriptions": [...], "content": [...]}¦. Each value is a list of groups. A group is a sorted list of at least 2 URLs, and groups are sorted by their first URL.

**Titles and descriptions:**

- Collapse whitespace and casefold, then group the URLs that share the same text.
- Never group missing, blank, ¦None¦ or whitespace-only values.

**Content:**

1. Cut the text into lowercase words: ¦re.findall(r"[^\W_]+", text.casefold())¦.
2. Ignore pages with fewer than ¦min_words¦ words. Short snippets are not enough evidence.
3. For the others, build the set of contiguous 3-word shingles: all overlapping triples.
4. Link two pages when their Jaccard similarity (|intersection| / |union|) is at least ¦threshold¦.
5. Pages linked directly or transitively form one group.

The same pages must always give the same report.`,

"py6.http-status": md`
Write ¦read_response(response)¦. A response is a dictionary with ¦status¦ (integer), optional ¦headers¦ (dictionary, names case-insensitive) and optional ¦body¦ (text).

Always return four keys: ¦"status"¦, ¦"kind"¦, ¦"retryable"¦ and ¦"data"¦. ¦data¦ is ¦None¦ for every response that is not a success.

**Success (2xx):** kind ¦"success"¦, retryable ¦False¦.

- 204 has no body: ¦data¦ is ¦None¦, and the content type is not checked.
- Any other 2xx must have a Content-Type header containing ¦application/json¦ (case-insensitive). ¦data¦ is the body decoded with ¦json.loads¦.

**The other families:**

- 1xx: kind ¦"informational"¦, not retryable
- 3xx: kind ¦"redirect"¦, not retryable
- 429: kind ¦"rate_limited"¦, retryable ¦True¦
- 408: kind ¦"client_error"¦, retryable ¦True¦
- other 4xx: ¦client_error¦, not retryable
- 5xx: kind ¦"server_error"¦, retryable only for 500, 502, 503 and 504

**Raise ¦ValueError¦** for:

- a missing, non-integer or out-of-range (100..599) status
- a 2xx without the JSON content type. Never treat an HTML error page as a success.
- invalid JSON`,

"py6.pagination": md`
Write ¦collect_items(fetch_page, max_pages=5)¦. Collect the items in page order and return one list.

¦fetch_page(cursor)¦ returns a page: ¦{"items": [...], "next": cursor_or_None}¦. The first call receives the cursor ¦None¦. Stop when ¦page["next"]¦ is ¦None¦.

**Raise ¦ValueError¦ when:**

- ¦max_pages¦ is not an integer >= 1
- a page is not a dict, or its ¦items¦ is not a list
- ¦next¦ is not ¦None¦, a string or an integer (a boolean is refused)
- a next cursor has already been seen, even on a page pointing to itself. The message says ¦"repeated cursor"¦. Do not loop, and do not stop silently.
- ¦max_pages¦ pages were fetched and the last one still asks for another cursor. The message mentions ¦max_pages¦. Never return a truncated list.

Track the seen cursors, starting with ¦None¦. Do not fetch an extra page just to discover the overflow.`,

"py6.retry": md`
Write this function. It returns the first 2xx response.

¦¦¦
fetch_with_retry(transport, url, headers, *,
    max_attempts=4, base_delay=1.0, max_delay=30.0,
    timeout=5.0, sleep=time.sleep)
¦¦¦

¦transport(url, headers, timeout)¦ returns a dictionary with ¦status¦ and optional ¦headers¦, or raises ¦TimeoutError¦. Keep the same headers for each call.

**What to retry:**

- Retry: statuses 408, 429, 500, 502, 503 and 504, or a ¦TimeoutError¦.
- Return at once: every other status, including 3xx, 400, 401, 403, 404 and 501.
- Any other exception from ¦transport¦ goes up at once. Do not retry it.

**How long to wait before each retry:**

- A valid non-negative numeric Retry-After header (case-insensitive name): that many seconds.
- Otherwise, and for a timeout: ¦base_delay * 2 ** (attempt - 1)¦.
- Never more than ¦max_delay¦.
- Call ¦sleep(delay)¦ instead of sleeping directly, so tests are instant.

**When the last attempt fails:**

- temporary status: ¦RuntimeError('HTTP <status> after <max_attempts> attempts')¦
- timeout: ¦TimeoutError('request timed out after <max_attempts> attempts')¦

An error message must never contain the headers or any secret value.`,

"py6.api-key": md`
Write ¦auth_headers(env=None, var="API_TOKEN")¦:

1. Read ¦var¦ (default ¦API_TOKEN¦) in ¦env¦, or in ¦os.environ¦ when ¦env¦ is ¦None¦. Do not change ¦env¦.
2. Strip surrounding spaces.
3. Raise ¦ValueError¦ if the value is missing, not a string, blank, or contains whitespace or control characters inside.
4. Return ¦{"Authorization": "Bearer <token>"}¦.

The error names the variable, never the token value.

Write ¦redact_secret(text, secret)¦:

- Return ¦text¦ with every occurrence of ¦secret¦ replaced by ¦"[redacted]"¦.
- Also replace its URL-encoded form, ¦urllib.parse.quote(secret, safe="")¦, when it differs. A token in a URL query or in a log line is then covered too.
- If ¦secret¦ is empty or not a string, return ¦text¦ unchanged.

Neither function prints or logs anything.`,

"py6.sql-schema": md`
Write ¦create_schema(conn)¦ using ¦sqlite3¦:

1. Enable foreign keys on the connection: ¦PRAGMA foreign_keys = ON¦.
2. Create the two tables below if they do not exist.
3. Create an index named ¦idx_daily_stats_day¦ on ¦daily_stats(day)¦.
4. Commit at the end.

**Table ¦campaigns¦:**

- ¦campaign_id TEXT PRIMARY KEY¦
- ¦name TEXT NOT NULL¦
- ¦channel TEXT NOT NULL¦
- ¦owner TEXT¦ (may be NULL)

**Table ¦daily_stats¦:**

- ¦campaign_id TEXT NOT NULL REFERENCES campaigns(campaign_id) ON DELETE CASCADE¦
- ¦day TEXT NOT NULL¦
- ¦spend REAL NOT NULL CHECK (spend >= 0)¦
- ¦clicks INTEGER NOT NULL CHECK (clicks >= 0)¦
- ¦conversions INTEGER CHECK (conversions IS NULL OR conversions >= 0)¦. A missing count is NULL, not zero.
- ¦PRIMARY KEY (campaign_id, day)¦

Calling ¦create_schema¦ twice must be safe and keep existing rows.`,

"py6.sql-queries": md`
**The tables:**

- ¦campaigns(campaign_id, name, channel, owner)¦
- ¦daily_stats(campaign_id, day, spend, clicks, conversions)¦

Write ¦channel_kpis(conn, min_spend=0.0)¦. It returns a list of dictionaries sorted by channel, one for each channel of ¦campaigns¦, even a channel with no stats rows:

- ¦"channel"¦
- ¦"campaigns"¦ = ¦COUNT(DISTINCT c.campaign_id)¦
- ¦"days"¦ = ¦COUNT(s.day)¦, 0 with no stats
- ¦"spend"¦ = total spend rounded to 2 decimals, 0.0 when none
- ¦"conversions"¦ = total of the non-NULL conversions, 0 when none
- ¦"missing_conversions"¦ = number of stats rows whose conversions IS NULL

Keep channels with ¦COALESCE(SUM(s.spend), 0) >= min_spend¦, using a bound parameter, not a formatted string.

Write ¦campaign_days(conn, campaign_id)¦. It returns a list of dictionaries for that campaign only, ordered by day: ¦{"day", "spend", "clicks", "conversions"}¦.

- A NULL conversion stays ¦None¦.
- Use a placeholder (¦?¦) for ¦campaign_id¦. It may contain quotes, semicolons or SQL injection attempts: it is data.`,

"py6.load-sqlite": md`
Write ¦load_orders(conn, rows)¦. It returns the total number of rows now in ¦orders¦ (an integer).

**1. Check every row before writing.** Each must be a dict:

- ¦id¦, ¦campaign¦, ¦channel¦, ¦day¦: non-empty strings
- ¦amount¦: a finite non-negative number (not bool)
- ¦discount¦ (optional): ¦None¦, or a finite number between 0 and ¦amount¦

If any row is invalid, raise ¦ValueError¦ naming the row index, and leave the database unchanged.

**2. Create the table ¦orders¦** if it does not exist:

- ¦id TEXT PRIMARY KEY¦
- ¦campaign TEXT NOT NULL¦
- ¦channel TEXT NOT NULL¦
- ¦day TEXT NOT NULL¦
- ¦amount REAL NOT NULL CHECK (amount >= 0)¦
- ¦discount REAL CHECK (discount IS NULL OR (discount >= 0 AND discount <= amount))¦

**3. Upsert every row,** inside one transaction:

¦¦¦
INSERT ... ON CONFLICT(id) DO UPDATE SET
  campaign = excluded.campaign,
  channel = excluded.channel,
  day = excluded.day,
  amount = excluded.amount,
  discount = excluded.discount
¦¦¦

A missing discount is stored as SQL NULL, never 0.

**Run it again:**

- The same rows leave the same row count and values.
- A changed amount for an existing ¦id¦ updates that row.
- Rows not in the current batch are not deleted.`,

"py6.transform": md`
Write ¦transform_orders(records)¦ returning ¦{"rows": [...], "rejects": [...]}¦. A raw record should be a dictionary with ¦id¦, ¦campaign¦, ¦channel¦, ¦day¦, ¦amount¦ and optional ¦discount¦.

**1. Check, in this order.** List only the checks that fail:

1. ¦"invalid id"¦: not a string, or empty after strip
2. ¦"invalid campaign"¦: not a string, or empty after strip and whitespace collapse
3. ¦"invalid channel"¦: not one of search, social, email, direct, after strip and lowercasing
4. ¦"invalid day"¦: not a real ISO YYYY-MM-DD date
5. ¦"invalid amount"¦: a bool, a non-finite, negative or non-numeric value, or a string that is not digits with at most two decimals. ¦"45.5"¦ is valid, ¦"1,200"¦ and ¦"12.345"¦ are not.
6. ¦"invalid discount"¦: it breaks the same rules as the amount, or it is more than the amount. Absent, ¦None¦ or blank, it is valid and stays ¦None¦.

A record that is not a dictionary is rejected with the problems ¦["invalid record"]¦ and the id ¦None¦.

**2. Clean the accepted rows,** kept in input order, with exactly these six keys:

- ¦id¦ stripped
- ¦campaign¦ stripped, with internal whitespace collapsed
- ¦channel¦ lowercased
- ¦day¦ as YYYY-MM-DD
- ¦amount¦ as a float rounded to 2 decimals
- ¦discount¦: ¦None¦, or a float rounded to 2 decimals. A real 0 stays ¦0.0¦, distinct from ¦None¦.

**3. Refuse duplicates.** When a record passes all the checks but its id was already accepted, reject it with ¦["duplicate id"]¦: the first valid one wins. An earlier invalid record does not block a later valid one.

**Each reject** is ¦{"index": i, "id": ..., "problems": [...]}¦. ¦index¦ is the 0-based position in ¦records¦, and ¦id¦ the stripped string or ¦None¦.`,

"py6.export": md`
Write ¦export_orders(rows, out_dir)¦. It writes ¦out_dir/orders.csv¦ and ¦out_dir/orders.json¦ (create the directory if needed) and returns ¦{"csv": csv_path, "json": json_path, "count": number_of_rows}¦.

**Check the rows.** Raise ¦ValueError¦ on an invalid one. Each is a dictionary with:

- ¦id¦, ¦campaign¦, ¦channel¦, ¦day¦: non-empty strings
- ¦amount¦: finite and >= 0
- ¦discount¦ (optional): ¦None¦, ¦""¦, or finite between 0 and ¦amount¦. Missing or blank means ¦None¦, never zero.

**Sort the rows by ¦id¦ before writing.** The same rows, in any order, must give byte-identical files.

**The CSV file:**

- header ¦id,campaign,channel,day,amount,discount¦
- UTF-8, with Unix newlines, and the quoting of the ¦csv¦ module for commas, quotes and newlines
- amount and discount with two decimals, like ¦45.50¦
- an empty field for a ¦None¦ discount

**The JSON file:** UTF-8, readable indentation, trailing newline.

¦¦¦
{"schema": "skilltrail.api-pipeline.orders",
 "version": 1,
 "count": n,
 "orders": [...]}
¦¦¦

¦orders¦ holds the sorted rows: amount as a number, discount as null or a number, ids and text unchanged.

With no rows, the CSV has only its header, and the JSON a count of 0.`,

"py7.numpy-shapes": md`
Write ¦column_profile(X)¦ for a 2D numeric array-like of shape (rows, columns). Convert ¦X¦ to a float NumPy array first.

Raise ¦ValueError¦ for an input that is not 2D, an empty array (at least one row and one column), or non-finite values.

**Return a dictionary:**

- ¦"shape"¦: ¦(rows, columns)¦, a tuple of Python ints
- ¦"means"¦: the mean of each column (axis 0)
- ¦"stds"¦: the population standard deviation of each column (NumPy default, ¦ddof=0¦)
- ¦"centered"¦: ¦X - means¦ using broadcasting, same shape as ¦X¦

Means and stds are per column, not per row: a NumPy reduction follows the axis you give. Each column loses its own mean, on every row.`,

"py7.numpy-masks": md`
Write ¦class_profile(X, y)¦.

- ¦X¦: a 2D numeric feature matrix of shape ¦(n, d)¦, non-empty and finite
- ¦y¦: a 1D label array of length ¦n¦, with only 0 (negative) and 1 (positive), both present

Raise ¦ValueError¦ on wrong dimensions, a length mismatch, non-finite values, labels other than 0/1, or a missing class.

**Return a dictionary:**

- ¦"counts"¦: ¦{"negative": int, "positive": int}¦
- ¦"positive_rate"¦: a float, positive / n, between 0 and 1
- ¦"means"¦: ¦{"negative": 1D array, "positive": 1D array}¦, each of shape ¦(d,)¦

Select the rows with a NumPy boolean mask, for example ¦mask = y == 1¦ then ¦X[mask]¦, and reduce along axis 0. The two arrays compare feature by feature: do not return per-row averages.`,

"py7.numpy-linear": md`
**Write ¦linear_scores(X, w, b)¦.** It returns a 1D float NumPy array of length ¦n¦, equal to ¦X @ w + b¦.

- ¦X¦: a 2D finite matrix ¦(n, d)¦
- ¦w¦: a 1D finite weight vector of length ¦d¦
- ¦b¦: a finite number (not a bool)

Raise ¦ValueError¦ for wrong shapes, empty input or non-finite values.

**Write ¦scale_with(X, mean, std)¦.** It returns ¦(X - mean) / scale¦, a float array of shape ¦(n, d)¦.

- ¦mean¦ and ¦std¦: 1D finite arrays of length ¦d¦, with ¦std >= 0¦
- ¦scale¦ is ¦std¦, but a std of 0 is replaced by 1.0. A constant column is then only centred, never divided by zero, and gives no NaN or inf.

Both functions use NumPy operations (matrix product, broadcasting), not Python loops over rows.`,

"py7.sigmoid-stable": md`
Write ¦sigmoid(z)¦ for a scalar or an array-like of finite real numbers. It returns a float NumPy array of the same shape (a 0-d array for a scalar). Raise ¦ValueError¦ for NaN/inf or non-numeric input.

The definition is ¦1 / (1 + exp(-z))¦, but ¦exp(-z)¦ overflows for a large negative z. **Use the stable form,** with ¦e = exp(-|z|)¦:

- ¦1 / (1 + e)¦ where ¦z >= 0¦
- ¦e / (1 + e)¦ where ¦z < 0¦

Both use exp of a non-positive number, so neither overflows.

**The result must be:**

- finite, and in [0, 1]
- equal to 0.5 at ¦z = 0¦
- symmetric: ¦sigmoid(-z) == 1 - sigmoid(z)¦
- without any overflow or invalid warning, even under ¦np.errstate(over="raise", invalid="raise", divide="raise")¦`,

"py7.log-loss-gradient": md`
Write ¦loss_and_grads(X, y, w, b, l2=0.0)¦ returning ¦(loss, grad_w, grad_b)¦.

- ¦X¦: an ¦(n, d)¦ finite matrix
- ¦y¦: a binary vector of length ¦n¦, values 0/1
- ¦w¦: a finite vector of length ¦d¦
- ¦b¦: a finite scalar
- ¦l2¦: a finite non-negative number

Raise ¦ValueError¦ on invalid shapes, labels, empty data or non-finite values.

**The loss,** a Python float, with ¦z = X @ w + b¦:

1. Take the mean of ¦log(1 + exp(z)) - y*z¦.
2. Compute it stably with ¦np.logaddexp(0, z)¦, never ¦log(1 + exp(z))¦ directly.
3. Add the L2 regularisation: ¦0.5 * l2 * sum(w*w)¦.

**The gradients,** with ¦p = sigmoid(z)¦ computed stably (use ¦exp(-|z|)¦):

- ¦grad_w = (X.T @ (p - y)) / n + l2 * w¦, a 1D array of length ¦d¦
- ¦grad_b = mean(p - y)¦, a Python float

No overflow or invalid warnings for extreme logits. The gradients must match finite differences of the loss.`,

"py7.logistic-train": md`
Write ¦train_logistic(X, y, lr=0.5, steps=200, l2=0.0)¦.

- ¦X¦: an ¦(n, d)¦ finite matrix
- ¦y¦: a binary 0/1 vector of length ¦n¦
- ¦lr > 0¦, ¦steps¦ an integer >= 1, ¦l2 >= 0¦

Raise ¦ValueError¦ for invalid inputs or non-finite values.

**Start** from ¦w = np.zeros(d)¦ and ¦b = 0.0¦. **At each step:**

1. ¦z = X @ w + b¦
2. Record in the history the mean data loss plus ¦0.5 * l2 * sum(w*w)¦, BEFORE updating.
3. Compute ¦p¦ with a stable sigmoid.
4. ¦grad_w = (X.T @ (p - y)) / n + l2*w¦ and ¦grad_b = mean(p - y)¦
5. Update ¦w¦ and ¦b¦ together, from these gradients.

**Return a dictionary:**

- ¦"w"¦: the final weights, a 1D array of length ¦d¦
- ¦"b"¦: the final bias, a Python float
- ¦"history"¦: a 1D float array of length ¦steps¦

Use vectorised NumPy operations, a stable loss (¦np.logaddexp¦) and a stable sigmoid (¦exp(-|z|)¦).`,

"py7.logistic-predict": md`
**Write ¦predict_proba(X, w, b)¦.** It returns a 1D float array of length ¦n¦ equal to ¦sigmoid(X @ w + b)¦, with the stable sigmoid: no overflow for extreme logits.

- ¦X¦: a 2D finite matrix ¦(n, d)¦
- ¦w¦: a finite 1D weight vector of length ¦d¦
- ¦b¦: a finite scalar

Raise ¦ValueError¦ on wrong shapes, empty or non-finite values, or a bias that is a bool or not a scalar.

**Write ¦predict_class(X, w, b, threshold=0.5)¦:**

1. Check that ¦threshold¦ is a finite number (not bool) between 0 and 1 inclusive. Otherwise raise ¦ValueError¦.
2. Compute the probabilities with ¦predict_proba¦.
3. Return a 1D integer array of 0/1: class 1 where ¦probability >= threshold¦. A value exactly on the threshold is positive.

Threshold 0 predicts class 1 for every row. Threshold 1 predicts it only where the probability is exactly 1.

The threshold is a business decision given by the caller. Never choose it silently from the data being scored.`,

"py7.split-scale": md`
Write ¦split_and_scale(X, y, seed=0, train=0.6, val=0.2)¦.

- ¦X¦: a non-empty finite 2D matrix ¦(n, d)¦
- ¦y¦: a 1D finite numeric vector of length ¦n¦
- ¦train¦ and ¦val¦: ¦0 < train < 1¦, ¦0 < val < 1¦, ¦train + val < 1¦
- ¦seed¦: an integer

Raise ¦ValueError¦ on invalid inputs, non-finite values, or when a split would be empty.

**1. Split:**

- ¦n_train = floor(n * train)¦ and ¦n_val = floor(n * val)¦. The test split gets the remainder. All three sizes must be >= 1.
- Shuffle with ¦np.random.default_rng(seed).permutation(n)¦. Train gets the first ¦n_train¦ indices, validation the next ¦n_val¦, test the rest.
- Keep each row's label with its features.

**2. Fit the scaler on ¦X_train¦ ONLY:**

- ¦mean¦: the column mean of ¦X_train¦
- ¦raw_std¦: its column population std (¦ddof=0¦)
- ¦scale¦ = ¦raw_std¦, with 1.0 where ¦raw_std == 0¦

**3. Transform** the three splits with these statistics: ¦(X_split - mean) / scale¦.

**Return** these eight keys. Labels are 1D, features 2D floats, ¦mean¦ and ¦scale¦ 1D arrays of length ¦d¦:

¦¦¦
{"X_train", "y_train", "X_val", "y_val",
 "X_test", "y_test", "mean", "scale"}
¦¦¦

Changing validation or test features must never change ¦mean¦, ¦scale¦ or the scaled training split.`,

"py7.metrics": md`
Write ¦binary_metrics(y_true, y_pred)¦ for two non-empty 1D arrays of the same length, containing only 0 and 1. Raise ¦ValueError¦ on wrong shapes, a length mismatch, empty input, or values that are non-finite, non-binary or non-numeric.

**Return a dictionary:**

- ¦"tp"¦: true 1, predicted 1
- ¦"fp"¦: true 0, predicted 1
- ¦"tn"¦: true 0, predicted 0
- ¦"fn"¦: true 1, predicted 0
- ¦"accuracy"¦ = ¦(tp + tn) / n¦
- ¦"precision"¦ = ¦tp / (tp + fp)¦
- ¦"recall"¦ = ¦tp / (tp + fn)¦
- ¦"f1"¦ = ¦2 * precision * recall / (precision + recall)¦. It is the harmonic mean, not the arithmetic average.

**An undefined metric is None, never 0:**

- precision is ¦None¦ when ¦tp + fp == 0¦ (no predicted positives)
- recall is ¦None¦ when ¦tp + fn == 0¦ (no actual positives)
- f1 is ¦None¦ if precision or recall is ¦None¦. If ¦precision + recall == 0¦, f1 is 0.0.

Use NumPy boolean masks and sums. The counts are plain Python ints; the other values are floats or ¦None¦.`,

"py7.baseline": md`
Write ¦majority_baseline(y_train, y_val)¦. Both are non-empty 1D binary arrays containing only 0 and 1. Raise ¦ValueError¦ on invalid shapes, non-binary values, empty input or non-numeric data.

1. Choose the majority class from ¦y_train¦ ONLY: 1 if the ones are strictly more numerous than the zeros, otherwise 0. A tie chooses 0.
2. Predict that class for every validation row.
3. Evaluate with the same rules as ¦binary_metrics¦.

**Return a dictionary:**

- ¦"majority"¦: an int
- ¦"val_positive_rate"¦ = ¦mean(y_val)¦, a float, as a fraction
- ¦"tp"¦, ¦"fp"¦, ¦"tn"¦, ¦"fn"¦: Python ints
- ¦"accuracy"¦, ¦"precision"¦, ¦"recall"¦, ¦"f1"¦: floats or ¦None¦

**The undefined cases:**

- precision is ¦None¦ if ¦tp+fp == 0¦
- recall is ¦None¦ if ¦tp+fn == 0¦
- f1 is ¦None¦ if either is ¦None¦, else the harmonic mean (0.0 when both are 0)`,

"py7.threshold": md`
Write ¦choose_threshold(y_val, proba_val, fn_cost=5.0, fp_cost=1.0)¦.

- ¦y_val¦: a non-empty 1D binary 0/1 array
- ¦proba_val¦: a 1D array of the same length, finite probabilities in [0, 1]
- ¦fn_cost¦ and ¦fp_cost¦: finite numbers >= 0 (not bool)

Raise ¦ValueError¦ on invalid inputs.

1. The candidates are the sorted unique values of ¦[0.0, 1.0]¦ plus all validation probabilities. Every distinct cut is then considered, including the boundaries at 0 and 1.
2. For each candidate ¦t¦, predict positive when ¦proba >= t¦, and count ¦fp¦ and ¦fn¦ on the validation rows.
3. ¦cost = fn_cost * fn + fp_cost * fp¦
4. Choose the smallest cost. On a tie, choose the HIGHEST threshold: more evidence is required before flagging a customer.

**Return a dictionary:**

- ¦"threshold"¦ and ¦"cost"¦: floats
- ¦"fp"¦ and ¦"fn"¦: ints
- ¦"precision"¦: a float, or ¦None¦ if no predicted positives
- ¦"recall"¦: a float, or ¦None¦ if no actual positives

These are the zero-denominator rules of ¦binary_metrics¦.

The function receives validation data only. Never use test labels here: the chosen threshold is frozen, then applied once to the test set for an honest final evaluation.`,

"py7.early-stop": md`
Write ¦early_stop_epoch(val_losses, patience=3, min_delta=1e-4)¦.

- ¦val_losses¦: a non-empty 1D array of finite validation losses, one per epoch, starting at epoch 0
- ¦patience¦: an integer >= 0
- ¦min_delta¦: a finite number >= 0

Reject bools. Raise ¦ValueError¦ on invalid inputs.

**Start** with ¦best_loss = val_losses[0]¦ and ¦best_epoch = 0¦. **From epoch 1 onward:**

1. It is an improvement only when ¦val_losses[i] < best_loss - min_delta¦. Update ¦best_loss¦ and ¦best_epoch¦, and set the counter back to 0.
2. Otherwise add 1 to the counter. If ¦counter > patience¦, stop at once, at that epoch ¦i¦.

**Return a dictionary:**

- ¦"best_epoch"¦ (int) and ¦"best_loss"¦ (float): the best validation loss seen
- ¦"stopped_at"¦ (int): the 0-based epoch where patience was exceeded, or ¦len(val_losses) - 1¦ if training reaches the end

The function accepts no test data: overfitting is watched on validation.`,

"py7.debug-leakage": md`
Fix this function:

¦¦¦
evaluate_pipeline(X_train, y_train, X_val, y_val, X_test, y_test,
    lr=0.5, steps=200, l2=0.0, fn_cost=5.0, fp_cost=1.0)
¦¦¦

**1. Check the inputs.** Raise ¦ValueError¦ unless:

- the feature matrices are finite and 2D, with the same number of columns, and no split is empty
- the labels are 1D, binary 0/1, one per row
- ¦lr > 0¦, ¦steps¦ is an integer >= 1, ¦l2 >= 0¦
- ¦fn_cost¦ and ¦fp_cost¦ are finite and non-negative (reject bools)

**2. Learn from the training split ONLY:**

- Fit the scaler, mean and population std, on ¦X_train¦. A zero std becomes a scale of 1.0.
- Scale all splits with these training statistics.
- Train a logistic regression on the scaled training split: zero initial weights and bias, gradient descent for ¦steps¦ updates, stable sigmoid and log-loss, optional L2.
- Compute the validation and test probabilities.

**3. Choose the threshold on VALIDATION only:**

- The candidates are the sorted unique values of ¦[0.0, 1.0]¦ plus the validation probabilities.
- Predict with ¦>=¦. ¦cost = fn_cost*fn + fp_cost*fp¦. A tie picks the highest threshold.

Never fit the scaler, train, or choose the threshold using ¦X_test¦ or ¦y_test¦.

**4. Return a dictionary:**

- ¦"mean"¦, ¦"scale"¦, ¦"w"¦, ¦"b"¦ and ¦"threshold"¦
- ¦"majority"¦: the training majority class, 1 only if train positives > train negatives, else 0
- ¦"baseline_val"¦: the metrics of constant-majority predictions on validation
- ¦"val"¦ and ¦"test"¦: the metrics of each split at the chosen threshold

**The metrics of a split:** ¦tp¦, ¦fp¦, ¦tn¦, ¦fn¦ (ints), ¦accuracy¦, ¦precision¦, ¦recall¦ and ¦f1¦. Undefined precision, recall or f1 is ¦None¦. F1 is the harmonic mean, 0.0 when both are 0.`,
});
