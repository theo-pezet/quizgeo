// One more test for exercises whose checks let a plain mistake through.
//
// Small faults were put into every solution of the course, and each faulty
// program was run against the exercise's own tests. The exercises below let
// through a mistake that their instructions rule out: "less than" at the exact
// limit, a 90% interval given for a 95% one, and so on.
//
// The instructions, the solution and the earlier tests are unchanged. The
// version goes up by one, and the earlier referential stays, so a proof already
// earned keeps its meaning (python/referentials.mjs).

const run = String.raw;

export const STRICTER = {
  "py0.top-campaigns": run`
def test_exact_minimum():
    """A campaign that spent exactly min_spend is ranked: only those below it are ignored."""
    c = [{"name": "Just enough", "spend": 500, "revenue": 4000}, {"name": "One euro less", "spend": 499, "revenue": 9000}, {"name": "Brand", "spend": 2000, "revenue": 6000}]
    got = top_campaigns(c)
    assert got == ["Just enough", "Brand"], f"min_spend is 500. Expected ['Just enough', 'Brand'], yours is {got}"
`,
  "py3.channel-kpis": run`
def test_limits_are_kept():
    """A row that spent 0, and a row with as many conversions as clicks, both count."""
    import csv as _csv
    names = ["date", "campaign", "channel", "spend", "impressions", "clicks", "conversions", "revenue"]
    rows = [
        ["2026-11-02", "Free post", "Social", "0", "1000", "50", "5", "100"],
        ["2026-11-03", "Paid post", "Social", "200", "1000", "50", "5", "300"],
        ["2026-11-02", "VIP mail", "Email", "10", "40", "4", "4", "80"],
        ["2026-11-03", "VIP mail", "Email", "10", "40", "4", "5", "80"],
    ]
    with open("/data/limits.csv", "w", newline="", encoding="utf-8") as f:
        w = _csv.writer(f); w.writerow(names); w.writerows(rows)
    got = channel_kpis("/data/limits.csv")
    assert got.get("Social", {}).get("conversions") == 10, f"a spend of 0 is not negative, so the row stays: 10 conversions for Social expected, got {got.get('Social')}"
    assert got.get("Email", {}).get("conversions") == 4, f"4 conversions for 4 clicks is possible, 5 is not: 4 conversions for Email expected, got {got.get('Email')}"
`,
  "py3.pd-clean": run`
def test_limits_are_kept():
    """A row that spent 0, and a row with as many conversions as clicks, are kept."""
    import pandas as _pd
    names = ["date", "campaign", "channel", "spend", "impressions", "clicks", "conversions", "revenue"]
    rows = [
        ["2026-11-02", "Free post", "Social", "0", "1000", "50", "5", "100"],
        ["2026-11-02", "VIP mail", "Email", "10", "40", "4", "4", "80"],
        ["2026-11-03", "VIP mail", "Email", "10", "40", "4", "5", "80"],
        ["2026-11-04", "Refund", "Social", "-1", "40", "4", "1", "80"],
    ]
    kept, anomalies, report = clean(_pd.DataFrame(rows, columns=names))
    assert "Free post" in list(kept["campaign"]), "a spend of 0 is not negative: the row 'Free post' must be kept"
    assert len(kept) == 2 and report["excluded"] == 2, f"4 conversions for 4 clicks is possible, 5 is not. Expected 2 rows kept and 2 excluded, got {len(kept)} and {report['excluded']}"
`,
  "py4.bootstrap": run`
def test_width_follows_conf():
    """conf=0.95 leaves 2.5% on each side, and conf=0.8 leaves 10%: the width says so."""
    xs = _values("/data/orders.csv", "Search")
    se = _st.stdev(xs) / _m.sqrt(len(xs))
    for conf in (0.95, 0.8):
        est, lo, hi = bootstrap_ci(xs, stat=_np.mean, conf=conf, seed=SEED)
        side = (1 - conf) / 2
        want = 2 * _N.inv_cdf(1 - side) * se
        assert abs((hi - lo) / want - 1) < 0.09, f"conf={conf}: {side:.1%} of the resamples must be below low, and as many above high. Your interval is {hi - lo:.2f} wide, about {want:.2f} expected"
`,
  "py5.log-validation": run`
def test_zero_is_valid():
    """0 is allowed for spend, revenue and orders: only numbers below 0 are refused."""
    valid, rec = _run([{"line": "2", "spend": "0", "revenue": "0", "orders": "0"}, {"line": "3", "spend": "-0.01", "revenue": "0", "orders": "0"}])
    assert len(valid) == 1, f"line 2 holds only zeros and is valid, line 3 is not: 1 valid row expected, got {len(valid)}"
    assert [m.split(":")[0] for lv, m in rec if lv == "WARNING"] == ["line 3"], rec
`,
  "py6.link-map": run`
def test_ports_schemes_and_tracking():
    """A default port is dropped and another one kept; tracking parameters go in any case; an empty value stays."""
    html = '<a href="HTTP://Shop.Example:80/a">1</a><a href="http://shop.example:8080/a">2</a><a href="/b?UTM_Source=x&GCLID=1&size=">3</a><a href="ftp://shop.example/f">4</a>'
    got = link_inventory(html, "http://shop.example/")
    expected = ["http://shop.example/a", "http://shop.example/b?size=", "http://shop.example:8080/a"]
    assert got["internal"] == expected, f"expected {expected}, yours is {got['internal']}"
    assert got["external"] == [] and got["skipped"] == 1, f"only the ftp link is skipped: {got}"
`,
  "py6.http-status": run`
def test_edges_of_each_family():
    """The first status of each family, 100 and 300 included, belongs to it."""
    for status, kind in [(100, "informational"), (199, "informational"), (300, "redirect"), (399, "redirect"), (400, "client_error"), (499, "client_error"), (500, "server_error")]:
        got = read_response({"status": status, "headers": {}, "body": ""})
        assert got["kind"] == kind and got["data"] is None, f"status {status}: kind {kind!r} expected, got {got}"
`,
  "py6.retry": run`
def test_timeouts_wait_longer_each_time():
    """After each timeout the wait doubles, up to max_delay; Retry-After: 0 means no wait."""
    waits = []
    t = Fake([TimeoutError("slow"), TimeoutError("slow"), TimeoutError("slow"), _r(200)])
    got = fetch_with_retry(t, "u", {}, base_delay=1.0, max_delay=3.0, sleep=waits.append)
    assert got["status"] == 200 and waits == [1.0, 2.0, 3.0], f"waits of 1, 2 then 3 seconds expected, got {waits}"
    waits.clear()
    fetch_with_retry(Fake([_r(429, {"Retry-After": "0"}), _r(200)]), "u", {}, sleep=waits.append)
    assert sum(waits) == 0, f"the server says Retry-After: 0. Expected no wait, got {waits}"
`,
  "py6.seo-duplicates": run`
def test_exact_limits():
    """A page of exactly min_words words is compared, and a similarity equal to the threshold is enough."""
    text = _words("a", 10)
    pages = [{"url": "https://shop.example/1", "text": text}, {"url": "https://shop.example/2", "text": text.upper()}]
    pair = [["https://shop.example/1", "https://shop.example/2"]]
    got = duplicate_findings(pages, min_words=10)["content"]
    assert got == pair, f"10 words are not fewer than min_words=10, so both pages count: {got}"
    assert duplicate_findings(pages, min_words=11)["content"] == [], "10 words are fewer than min_words=11: these pages are ignored"
    # 4 groups of three words in common, 8 in total: exactly 0.5.
    half = [{"url": "https://shop.example/1", "text": _words("a", 8)}, {"url": "https://shop.example/2", "text": _words("a", 6) + " b1 b2"}]
    got = duplicate_findings(half, min_words=5, threshold=0.5)["content"]
    assert got == pair, f"the similarity is exactly 0.5, at least the threshold: {got}"
`,
  "py6.transform": run`
def test_whole_discount_and_spaces():
    """A discount equal to the amount is valid, one cent more is not; spaces around a value are removed."""
    base = {"id": " O-1 ", "campaign": "Brand", "channel": " Search ", "day": "2026-11-02", "amount": " 45.50 ", "discount": " 45.50 "}
    got = transform_orders([base, {**base, "id": "O-2", "discount": "45.51"}])
    assert got["rows"] == [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 45.5, "discount": 45.5}], f"a discount equal to the amount is valid, and spaces go: O-1 must be the only row. Yours: {got['rows']}"
    assert got["rejects"] == [{"index": 1, "id": "O-2", "problems": ["invalid discount"]}], f"the discount of O-2 is one cent more than its amount. Yours: {got['rejects']}"
`,
  "py7.debug-leakage": run`
def test_weights_come_from_the_scaled_training_rows():
    """The weights are those of gradient descent on the scaled training rows, with and without L2."""
    X, y = _data(SEED + 2)
    Xtr, ytr, Xva, yva, Xte, yte = _split(X, y)
    Z = (Xtr - Xtr.mean(axis=0)) / Xtr.std(axis=0)
    for l2 in (0.0, 0.3):
        w, b = np.zeros(Z.shape[1]), 0.0
        for _ in range(30):
            gap = _proba(Z, w, b) - ytr
            w, b = w - 0.4 * (Z.T @ gap / len(ytr) + l2 * w), b - 0.4 * gap.mean()
        out = evaluate_pipeline(Xtr, ytr, Xva, yva, Xte, yte, lr=0.4, steps=30, l2=l2)
        assert_allclose(out["w"], w, rtol=1e-6, atol=1e-9, err_msg=f"weights after 30 steps, l2={l2}")
        assert_allclose(out["b"], b, rtol=1e-6, atol=1e-9, err_msg=f"b after 30 steps, l2={l2}")
`,
  "py9.llm-actions": run`
def test_unknown_with_an_amount():
    """An action that nobody allowed is refused, even with a small amount on her own order."""
    _say({"action": "give_voucher", "order": 1042, "amount": 5}, "refuse")
`,
};

// The mistakes these tests refuse, as a change to the solution: they join the
// wrong answers of the exercise, which must all fail (content.test.mjs).
export const REFUSED = {
  "py0.top-campaigns": [['c["spend"] >= min_spend', 'c["spend"] > min_spend']],
  "py3.channel-kpis": [["spend < 0 or conversions > clicks", "spend <= 0 or conversions > clicks"], ["spend < 0 or conversions > clicks", "spend < 0 or conversions >= clicks"]],
  "py3.pd-clean": [['df["spend"] < 0', 'df["spend"] <= 0'], ['df["conversions"] > df["clicks"]', 'df["conversions"] >= df["clicks"]']],
  "py4.bootstrap": [["(1 - conf) / 2", "1 - conf"]],
  "py5.log-validation": [["if out[key] < 0", "if out[key] <= 0"]],
  "py6.link-map": [['host += f":{port}"', "pass"], ["low = key.lower()", "low = key"], ["keep_blank_values=True", "keep_blank_values=False"]],
  "py6.http-status": [["300 <= status", "300 < status"]],
  "py6.retry": [["sleep(min(base_delay * (2 ** (attempt - 1)), max_delay))", "sleep(min(base_delay, max_delay))"], ["seconds >= 0", "seconds > 0"]],
  "py6.seo-duplicates": [["len(words) >= min_words", "len(words) > min_words"], [">= threshold", "> threshold"]],
  "py6.transform": [["discount > amount + 1e-9", "discount >= amount"]],
  "py7.debug-leakage": [["residual = p - ytr_f", "residual = p + ytr_f"], ["/ n + l2 * w", "/ n"]],
  "py9.llm-actions": [['    if call["action"] == "refund":\n', "    if True:\n"]],
};

// The exercise as it is now served.
export function withStricterTests(exercise) {
  const more = STRICTER[exercise.id];
  if (!more) return exercise;
  const slips = REFUSED[exercise.id].map(([from, to]) => exercise.solution.replace(from, () => to));
  return { ...exercise, version: exercise.version + 1, tests: exercise.tests.trimEnd() + "\n" + more, wrong: [...(exercise.wrong ?? []), ...slips] };
}
