// Project 6 — API Data Pipeline (FORGE 6). A multi-file project that uses a
// deterministic simulated API transport (local fixture, no network, no real
// key), retries transient failures with bounded backoff, paginates safely,
// validates and normalises records, deduplicates by id, loads SQLite
// idempotently, exports deterministic CSV/JSON and appends a run log.

const FIXTURE_API_SOURCE = String.raw`"""Deterministic simulated API transport (given; no network, no real key).

The fixture JSON has:
  {"base_url": "...", "script": {"first": [entry, ...], "p2": [entry, ...]}}
A request URL's cursor query parameter selects the script key ("first" when
absent). Each call consumes the next entry for that cursor. An entry is:
  {"status": 200, "headers": {...}, "json": {...}}  or  {"body": "..."}
  {"status": 503, "headers": {}}                  (error without JSON body)
  {"raise": "TimeoutError"}                       (simulated timeout)
"""
import json
from urllib.parse import parse_qs, urlsplit


def load_fixture(path):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict) or not isinstance(data.get("base_url"), str) or not data["base_url"].strip():
        raise ValueError("fixture must contain a non-empty base_url")
    if not isinstance(data.get("script"), dict) or not data["script"]:
        raise ValueError("fixture must contain a non-empty script")
    return data


def _cursor_from_url(url):
    values = parse_qs(urlsplit(url).query, keep_blank_values=True).get("cursor")
    return values[0] if values else "first"


class FixtureTransport:
    def __init__(self, fixture):
        self.base_url = fixture["base_url"]
        self.script = fixture["script"]
        self.positions = {key: 0 for key in self.script}
        self.calls = []

    def __call__(self, url, headers, timeout):
        self.calls.append({"url": url, "headers": dict(headers or {}), "timeout": timeout})
        key = _cursor_from_url(url)
        if key not in self.script:
            raise RuntimeError(f"no scripted responses for cursor {key!r}")
        index = self.positions[key]
        if index >= len(self.script[key]):
            raise RuntimeError(f"no scripted response left for cursor {key!r}")
        entry = self.script[key][index]
        self.positions[key] = index + 1
        if not isinstance(entry, dict):
            raise ValueError(f"invalid fixture entry for cursor {key!r}")
        if "raise" in entry:
            name = entry["raise"]
            if name == "TimeoutError":
                raise TimeoutError("simulated timeout")
            raise RuntimeError(f"simulated error: {name}")
        status = entry.get("status")
        if not isinstance(status, int) or isinstance(status, bool) or not 100 <= status <= 599:
            raise ValueError(f"invalid fixture status for cursor {key!r}")
        out_headers = {str(k): str(v) for k, v in (entry.get("headers") or {}).items()}
        if "json" in entry:
            body = json.dumps(entry["json"])
            if not any(k.lower() == "content-type" for k in out_headers):
                out_headers["Content-Type"] = "application/json"
        else:
            body = entry.get("body", "")
            if not isinstance(body, str):
                body = str(body)
        return {"status": status, "headers": out_headers, "body": body}
`;

const CLIENT_TODO = String.raw`"""Simulated API client (to write).

Implement:
- ApiError (an exception class, subclass of RuntimeError)
- parse_page(response) -> validated envelope {"items": [...], "next_cursor": ...}
- request_page(transport, url, token, ...) -> bounded retry, Retry-After, safe headers
- collect_orders(transport, base_url, token, ...) -> follow cursors, loop guard, max_pages

See README.md and main.py for the exact contract. No network is used.
"""


class ApiError(RuntimeError):
    pass


def parse_page(response):
    raise NotImplementedError


def request_page(transport, url, token, *, max_attempts=4, base_delay=1.0, max_delay=5.0, timeout=5.0, sleep=None, logger=None):
    raise NotImplementedError


def collect_orders(transport, base_url, token, *, max_pages=10, max_attempts=4, base_delay=1.0, max_delay=5.0, timeout=5.0, sleep=None, logger=None):
    raise NotImplementedError
`;

const CLIENT_MODEL = String.raw`"""Simulated API client (model version): auth headers, bounded retries,
Retry-After, response validation, cursor pagination and loop guards.

No network is used: transport is injected (see pipeline/fixture_api.py).
Error messages never include the token, headers or request body.
"""
import json
import math
import time
from urllib.parse import urlencode, urlsplit, urlunsplit

RETRYABLE = {408, 429, 500, 502, 503, 504}


class ApiError(RuntimeError):
    pass


def _auth_headers(token):
    if not isinstance(token, str):
        raise ApiError("invalid API token")
    value = token.strip()
    if not value or any(ch.isspace() or ord(ch) < 32 for ch in value):
        raise ApiError("invalid API token")
    return {"Authorization": f"Bearer {value}", "Accept": "application/json"}


def _retry_after(response, attempt, base_delay, max_delay):
    headers = {str(k).lower(): v for k, v in (response.get("headers") or {}).items()}
    raw = headers.get("retry-after")
    if raw is not None:
        try:
            seconds = float(str(raw).strip())
        except ValueError:
            seconds = None
        if seconds is not None and math.isfinite(seconds) and seconds >= 0:
            return min(seconds, max_delay)
    return min(base_delay * (2 ** (attempt - 1)), max_delay)


def parse_page(response):
    if not isinstance(response, dict):
        raise ApiError("invalid response object")
    status = response.get("status")
    if not isinstance(status, int) or isinstance(status, bool) or not 100 <= status <= 599:
        raise ApiError(f"invalid HTTP status: {status!r}")
    if not 200 <= status < 300:
        raise ApiError(f"HTTP {status}")
    headers = {str(k).lower(): v for k, v in (response.get("headers") or {}).items()}
    content_type = str(headers.get("content-type", ""))
    if "application/json" not in content_type.lower():
        raise ApiError("response is not JSON")
    try:
        payload = json.loads(response.get("body") or "")
    except (TypeError, ValueError):
        raise ApiError("invalid JSON response") from None
    if not isinstance(payload, dict) or not isinstance(payload.get("items"), list):
        raise ApiError("response envelope must contain an items list")
    nxt = payload.get("next_cursor")
    if nxt is not None and (not isinstance(nxt, (str, int)) or isinstance(nxt, bool) or (isinstance(nxt, str) and not nxt)):
        raise ApiError(f"invalid next_cursor: {nxt!r}")
    return payload


def request_page(transport, url, token, *, max_attempts=4, base_delay=1.0, max_delay=5.0, timeout=5.0, sleep=None, logger=None):
    if not isinstance(max_attempts, int) or isinstance(max_attempts, bool) or max_attempts < 1:
        raise ApiError("max_attempts must be a positive integer")
    if sleep is None:
        sleep = time.sleep
    headers = _auth_headers(token)
    for attempt in range(1, max_attempts + 1):
        try:
            response = transport(url, headers, timeout)
        except TimeoutError:
            if attempt >= max_attempts:
                raise ApiError(f"request timed out after {max_attempts} attempts") from None
            delay = min(base_delay * (2 ** (attempt - 1)), max_delay)
            if logger is not None:
                logger.warning("timeout: retry %d/%d in %.2fs", attempt, max_attempts, delay)
            sleep(delay)
            continue
        status = response.get("status") if isinstance(response, dict) else None
        if not isinstance(status, int) or isinstance(status, bool) or not 100 <= status <= 599:
            raise ApiError(f"invalid HTTP status: {status!r}")
        if 200 <= status < 300:
            return response
        if status not in RETRYABLE:
            raise ApiError(f"HTTP {status}")
        if attempt >= max_attempts:
            raise ApiError(f"HTTP {status} after {max_attempts} attempts")
        delay = _retry_after(response, attempt, base_delay, max_delay)
        if logger is not None:
            logger.warning("HTTP %s: retry %d/%d in %.2fs", status, attempt, max_attempts, delay)
        sleep(delay)
    raise ApiError("unreachable")


def _page_url(base_url, cursor):
    if cursor is None:
        return base_url
    parts = urlsplit(base_url)
    extra = urlencode({"cursor": cursor})
    query = parts.query + ("&" if parts.query else "") + extra
    return urlunsplit((parts.scheme, parts.netloc, parts.path, query, ""))


def collect_orders(transport, base_url, token, *, max_pages=10, max_attempts=4, base_delay=1.0, max_delay=5.0, timeout=5.0, sleep=None, logger=None):
    if not isinstance(max_pages, int) or isinstance(max_pages, bool) or max_pages < 1:
        raise ApiError("max_pages must be a positive integer")
    cursor = None
    seen = {None}
    items = []
    for page_no in range(1, max_pages + 1):
        url = _page_url(base_url, cursor)
        response = request_page(transport, url, token, max_attempts=max_attempts, base_delay=base_delay, max_delay=max_delay, timeout=timeout, sleep=sleep, logger=logger)
        payload = parse_page(response)
        items.extend(payload["items"])
        if logger is not None:
            logger.info("fetched page %d: %d item(s)", page_no, len(payload["items"]))
        nxt = payload.get("next_cursor")
        if nxt is None:
            return items
        if nxt in seen:
            raise ApiError(f"repeated cursor: {nxt!r}")
        seen.add(nxt)
        cursor = nxt
    raise ApiError(f"pagination exceeded max_pages={max_pages}")
`;

const TRANSFORM_TODO = String.raw`"""Validate, normalise and deduplicate API records (to write).

Implement transform_orders(records) returning {"rows": [...], "rejects": [...]}.
See README.md for validation rules, duplicate policy and missing discounts.
"""


def transform_orders(records):
    raise NotImplementedError
`;

const TRANSFORM_MODEL = String.raw`"""Validate, normalise and deduplicate API records (model version).

First valid occurrence of an id wins. Missing/blank discount stays None (never
0); every rejected record reports its index, id and problem list.
"""
import math
import re
from datetime import date

CHANNELS = {"search", "social", "email", "direct"}
MONEY = re.compile(r"^[0-9]+(\.[0-9]{1,2})?$")


def _money(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        if not math.isfinite(value) or value < 0:
            return None
        return round(float(value), 2)
    if isinstance(value, str):
        text = value.strip()
        if not MONEY.match(text):
            return None
        return round(float(text), 2)
    return None


def _day(value):
    if not isinstance(value, str):
        return None
    text = value.strip()
    try:
        parsed = date.fromisoformat(text)
    except ValueError:
        return None
    return parsed.isoformat() if parsed.isoformat() == text else None


def transform_orders(records):
    rows, rejects, seen = [], [], set()
    for i, raw in enumerate(records or []):
        if not isinstance(raw, dict):
            rejects.append({"index": i, "id": None, "problems": ["invalid record"]})
            continue
        rid = raw.get("id").strip() if isinstance(raw.get("id"), str) and raw.get("id").strip() else None
        problems = []
        if rid is None:
            problems.append("invalid id")
        campaign = raw.get("campaign")
        campaign = " ".join(campaign.split()) if isinstance(campaign, str) else ""
        if not campaign:
            problems.append("invalid campaign")
        channel = raw.get("channel")
        channel_n = channel.strip().lower() if isinstance(channel, str) else ""
        if channel_n not in CHANNELS:
            problems.append("invalid channel")
        day = _day(raw.get("day"))
        if day is None:
            problems.append("invalid day")
        amount = _money(raw.get("amount"))
        if amount is None:
            problems.append("invalid amount")
        discount_raw = raw.get("discount")
        if discount_raw is None or (isinstance(discount_raw, str) and discount_raw.strip() == ""):
            discount = None
        else:
            discount = _money(discount_raw)
            if discount is None or (amount is not None and discount > amount + 1e-9):
                problems.append("invalid discount")
                discount = None
        if problems:
            rejects.append({"index": i, "id": rid, "problems": problems})
            continue
        if rid in seen:
            rejects.append({"index": i, "id": rid, "problems": ["duplicate id"]})
            continue
        seen.add(rid)
        rows.append({"id": rid, "campaign": campaign, "channel": channel_n, "day": day, "amount": amount, "discount": discount})
    return {"rows": rows, "rejects": rejects}
`;

const STORE_TODO = String.raw`"""Idempotent SQLite load and deterministic exports (to write).

Implement load_orders(conn, rows) and export_orders(conn, rejects, out_dir).
See README.md for the schema, upsert rule, NULL handling and file formats.
"""


def load_orders(conn, rows):
    raise NotImplementedError


def export_orders(conn, rejects, out_dir):
    raise NotImplementedError
`;

const STORE_MODEL = String.raw`"""Idempotent SQLite load and deterministic exports (model version).

load_orders validates the whole batch before writing, upserts by id in one
transaction and returns the total number of stored orders. export_orders reads
the stored rows sorted by id and writes orders.csv, orders.json and
rejects.csv without timestamps, preserving missing discounts as NULL/null.
"""
import csv
import json
import math
import os

ORDER_FIELDS = ["id", "campaign", "channel", "day", "amount", "discount"]
REJECT_FIELDS = ["index", "id", "problems"]


def _check(row, i):
    if not isinstance(row, dict):
        raise ValueError(f"row {i}: not a dictionary")
    for key in ("id", "campaign", "channel", "day"):
        value = row.get(key)
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"row {i}: {key} must be a non-empty string")
    amount = row.get("amount")
    if not isinstance(amount, (int, float)) or isinstance(amount, bool) or not math.isfinite(amount) or amount < 0:
        raise ValueError(f"row {i}: amount must be a non-negative number")
    discount = row.get("discount")
    if discount is not None:
        if not isinstance(discount, (int, float)) or isinstance(discount, bool) or not math.isfinite(discount) or discount < 0 or discount > amount:
            raise ValueError(f"row {i}: discount must be None or between 0 and amount")
    return (
        row["id"].strip(), row["campaign"].strip(), row["channel"].strip(), row["day"].strip(),
        round(float(amount), 2), None if discount is None else round(float(discount), 2),
    )


def load_orders(conn, rows):
    clean = [_check(row, i) for i, row in enumerate(rows or [])]
    with conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                campaign TEXT NOT NULL,
                channel TEXT NOT NULL,
                day TEXT NOT NULL,
                amount REAL NOT NULL CHECK (amount >= 0),
                discount REAL CHECK (discount IS NULL OR (discount >= 0 AND discount <= amount))
            )
        """)
        conn.executemany(
            """
            INSERT INTO orders (id, campaign, channel, day, amount, discount)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                campaign = excluded.campaign,
                channel = excluded.channel,
                day = excluded.day,
                amount = excluded.amount,
                discount = excluded.discount
            """,
            clean,
        )
    return int(conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0])


def export_orders(conn, rejects, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    raw = conn.execute("SELECT id, campaign, channel, day, amount, discount FROM orders ORDER BY id").fetchall()
    orders = [
        {"id": r[0], "campaign": r[1], "channel": r[2], "day": r[3], "amount": round(float(r[4]), 2), "discount": None if r[5] is None else round(float(r[5]), 2)}
        for r in raw
    ]
    rejects = sorted(list(rejects or []), key=lambda r: int(r.get("index", 0)))
    csv_path = os.path.join(out_dir, "orders.csv")
    json_path = os.path.join(out_dir, "orders.json")
    rejects_path = os.path.join(out_dir, "rejects.csv")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=ORDER_FIELDS, lineterminator="\n")
        writer.writeheader()
        for r in orders:
            writer.writerow({
                "id": r["id"], "campaign": r["campaign"], "channel": r["channel"], "day": r["day"],
                "amount": f"{r['amount']:.2f}",
                "discount": "" if r["discount"] is None else f"{r['discount']:.2f}",
            })
    payload = {"schema": "skilltrail.api-pipeline.orders", "version": 1, "count": len(orders), "orders": orders}
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(rejects_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=REJECT_FIELDS, lineterminator="\n")
        writer.writeheader()
        for r in rejects:
            writer.writerow({
                "index": r.get("index", ""),
                "id": "" if r.get("id") is None else r.get("id"),
                "problems": "; ".join(r.get("problems") or []),
            })
    return {"csv": csv_path, "json": json_path, "rejects_csv": rejects_path, "count": len(orders)}
`;

const MAIN_SOURCE = String.raw`"""API data pipeline on a local simulated fixture.

    python main.py
    python main.py --fixture data/api_fixture.json --config config.json --out outputs

Reads the injected fixture transport (no network, no real API key), follows
pagination with bounded retries, validates and deduplicates records, upserts
SQLite idempotently, exports orders.csv / orders.json / rejects.csv and appends
outputs/run.log. Exit code 0 on success, 1 on an error (logged).
"""
import argparse
import json
import logging
import os
import sqlite3
import sys

from pipeline.client import collect_orders
from pipeline.fixture_api import FixtureTransport, load_fixture
from pipeline.store import export_orders, load_orders
from pipeline.transform import transform_orders


def parse_args(argv):
    p = argparse.ArgumentParser(description="API data pipeline (simulated local fixture)")
    p.add_argument("--fixture", default="data/api_fixture.json")
    p.add_argument("--config", default="config.json")
    p.add_argument("--out", default="outputs")
    return p.parse_args(argv)


def run(args, logger):
    with open(args.config, encoding="utf-8") as f:
        config = json.load(f)
    fixture = load_fixture(args.fixture)
    token_env = config.get("token_env", "BRIGHTLEAF_API_TOKEN")
    env_token = os.environ.get(token_env)
    token = env_token or config.get("demo_token")
    if not token:
        raise ValueError(f"no API token: set {token_env} or configure a local demo token")
    if not env_token:
        logger.warning("using the local demo token for the simulated fixture; no real API call is made")
    transport = FixtureTransport(fixture)
    raw = collect_orders(
        transport,
        fixture["base_url"],
        token,
        max_pages=int(config.get("max_pages", 10)),
        max_attempts=int(config.get("max_attempts", 4)),
        base_delay=float(config.get("base_delay", 0.5)),
        max_delay=float(config.get("max_delay", 5.0)),
        timeout=float(config.get("timeout", 5.0)),
        sleep=lambda seconds: None,
        logger=logger,
    )
    result = transform_orders(raw)
    for item in result["rejects"]:
        logger.warning("rejected record index=%s id=%s: %s", item["index"], item["id"], "; ".join(item["problems"]))
    os.makedirs(args.out, exist_ok=True)
    db_path = os.path.join(args.out, "pipeline.db")
    conn = sqlite3.connect(db_path)
    try:
        total = load_orders(conn, result["rows"])
        exported = export_orders(conn, result["rejects"], args.out)
    finally:
        conn.close()
    logger.info("pipeline complete: %d raw records, %d accepted, %d rejected, %d rows in %s", len(raw), len(result["rows"]), len(result["rejects"]), total, db_path)
    logger.info("exports written: %s, %s, %s", exported["csv"], exported["json"], exported["rejects_csv"])
    print(f"Accepted {len(result['rows'])} orders, rejected {len(result['rejects'])} records; {total} rows in pipeline.db")
    print(f"Exports: {exported['csv']}, {exported['json']}, {exported['rejects_csv']}")
    return 0


def main(argv=None):
    args = parse_args(sys.argv[1:] if argv is None else argv)
    os.makedirs(args.out, exist_ok=True)
    logger = logging.getLogger("api_pipeline")
    logger.setLevel(logging.INFO)
    logger.propagate = False
    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()
    file_handler = logging.FileHandler(os.path.join(args.out, "run.log"), mode="a", encoding="utf-8")
    file_handler.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
    logger.addHandler(file_handler)
    logger.addHandler(logging.StreamHandler(sys.stderr))
    try:
        return run(args, logger)
    except Exception as e:
        logger.error("pipeline failed: %s", e)
        return 1


if __name__ == "__main__":
    sys.exit(main())
`;

const TESTS = String.raw`"""Tests on hand-made transports and fixtures (not the bundled Brightleaf fixture).

Plain test functions with assert: they run with pytest on your computer and
with the workspace's small test runner. No network and no real key is used.
"""
import csv
import json
import os
import shutil
import sqlite3
import tempfile

import main
from pipeline.client import ApiError, collect_orders, parse_page, request_page
from pipeline.store import export_orders, load_orders
from pipeline.transform import transform_orders


def _json_body(payload):
    return {"status": 200, "headers": {"Content-Type": "application/json"}, "body": json.dumps(payload)}


class ScriptedTransport:
    def __init__(self, script):
        self.script = {k: list(v) for k, v in script.items()}
        self.calls = []

    def __call__(self, url, headers, timeout):
        self.calls.append({"url": url, "headers": dict(headers), "timeout": timeout})
        cursor = "first"
        if "cursor=" in url:
            cursor = url.split("cursor=", 1)[1].split("&", 1)[0]
        queue = self.script[cursor]
        entry = queue.pop(0)
        if isinstance(entry, BaseException):
            raise entry
        return entry


def _err(status, headers=None):
    return {"status": status, "headers": headers or {}, "body": ""}


def _row(i, amount=10.0, discount=None, **kw):
    base = {"id": f"O-{i}", "campaign": f"Campaign {i}", "channel": "search", "day": f"2026-11-{10 + i:02d}", "amount": amount, "discount": discount}
    base.update(kw)
    return base


def test_client_retries_paginates_and_sends_auth():
    """Transient failures and timeouts retry with bounded waits; cursors chain pages; auth stays in headers."""
    t = ScriptedTransport({
        "first": [_err(503), _err(429, {"Retry-After": "2"}), _json_body({"items": [{"id": "a"}], "next_cursor": "p2"})],
        "p2": [TimeoutError("slow"), _json_body({"items": [{"id": "b"}], "next_cursor": None})],
    })
    waits = []
    items = collect_orders(t, "https://api.test/orders", "test-secret-token", max_attempts=3, base_delay=0.5, max_delay=5.0, timeout=4.0, sleep=waits.append)
    assert items == [{"id": "a"}, {"id": "b"}], items
    assert waits == [0.5, 2.0, 0.5], waits
    assert len(t.calls) == 5
    assert [c["url"] for c in t.calls] == ["https://api.test/orders"] * 3 + ["https://api.test/orders?cursor=p2"] * 2
    assert all(c["headers"]["Authorization"] == "Bearer test-secret-token" for c in t.calls)
    assert all(c["headers"]["Accept"] == "application/json" and c["timeout"] == 4.0 for c in t.calls)

def test_client_errors_loops_validation_and_no_secret_leak():
    """401 is not retried; malformed JSON/envelopes, loops and max_pages raise ApiError; messages never leak the token."""
    class One:
        def __init__(self, response=None, exc=None):
            self.calls = 0
            self.response, self.exc = response, exc
        def __call__(self, url, headers, timeout):
            self.calls += 1
            if self.exc:
                raise self.exc
            return self.response
    token = "do-not-leak-this-token"
    t = One(_err(401))
    try:
        request_page(t, "https://api.test/x", token, sleep=lambda s: None)
    except ApiError as e:
        assert "do-not-leak-this-token" not in str(e) and t.calls == 1
    else:
        raise AssertionError("401 did not raise")
    t = One(_err(503))
    try:
        request_page(t, "https://api.test/x", token, max_attempts=2, sleep=lambda s: None)
    except ApiError as e:
        assert "do-not-leak-this-token" not in str(e) and "Bearer" not in str(e) and t.calls == 2
    else:
        raise AssertionError("persistent 503 did not raise")
    for bad in [
        {"status": 200, "headers": {"Content-Type": "text/html"}, "body": "{}"},
        {"status": 200, "headers": {"Content-Type": "application/json"}, "body": "{not json"},
        _json_body({"items": "not a list", "next_cursor": None}),
        _json_body({"next_cursor": None}),
        _json_body({"items": [], "next_cursor": ["bad"]}),
    ]:
        try:
            parse_page(bad)
        except ApiError:
            continue
        raise AssertionError(f"accepted invalid response {bad}")
    loop = ScriptedTransport({"first": [_json_body({"items": [1], "next_cursor": "again"})], "again": [_json_body({"items": [2], "next_cursor": "again"})]})
    try:
        collect_orders(loop, "https://api.test/x", token, max_pages=5, sleep=lambda s: None)
    except ApiError as e:
        assert "repeated cursor" in str(e), e
    else:
        raise AssertionError("repeated cursor was accepted")
    chain = ScriptedTransport({"first": [_json_body({"items": [1], "next_cursor": "p2"})], "p2": [_json_body({"items": [2], "next_cursor": "p3"})]})
    try:
        collect_orders(chain, "https://api.test/x", token, max_pages=2, sleep=lambda s: None)
    except ApiError as e:
        assert "max_pages" in str(e), e
    else:
        raise AssertionError("max_pages overflow was accepted")


def test_transform_normalises_dedupes_missing_and_reports():
    """Missing discount remains None, 0 stays 0.0, first valid id wins and invalid rows list their problems."""
    records = [
        {"id": " A1 ", "campaign": "  Brand   Search ", "channel": "SEARCH", "day": "2026-11-02", "amount": "120.5", "discount": None},
        {"id": "A2", "campaign": "Social", "channel": "social", "day": "2026-11-02", "amount": 60, "discount": "0"},
        {"id": "A3", "campaign": "Email", "channel": "email", "day": "2026-11-02", "amount": "45.5", "discount": ""},
        {"id": "A1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": "999", "discount": None},
        {"id": "A4", "campaign": "", "channel": "affiliate", "day": "2026-02-30", "amount": "-5", "discount": "20"},
        None,
    ]
    got = transform_orders(records)
    assert got["rows"] == [
        {"id": "A1", "campaign": "Brand Search", "channel": "search", "day": "2026-11-02", "amount": 120.5, "discount": None},
        {"id": "A2", "campaign": "Social", "channel": "social", "day": "2026-11-02", "amount": 60.0, "discount": 0.0},
        {"id": "A3", "campaign": "Email", "channel": "email", "day": "2026-11-02", "amount": 45.5, "discount": None},
    ], got["rows"]
    assert got["rejects"] == [
        {"index": 3, "id": "A1", "problems": ["duplicate id"]},
        {"index": 4, "id": "A4", "problems": ["invalid campaign", "invalid channel", "invalid day", "invalid amount"]},
        {"index": 5, "id": None, "problems": ["invalid record"]},
    ], got["rejects"]


def test_store_idempotent_load_rollback_null_and_deterministic_exports():
    """Loading twice leaves the same rows, updates work, invalid batches roll back, NULL stays distinct from 0, exports repeat byte-for-byte."""
    c = sqlite3.connect(":memory:")
    rows = [_row(2, 45.5, None), _row(1, 200, 0), _row(3, 80, 5)]
    assert load_orders(c, rows) == 3
    before = c.execute("SELECT * FROM orders ORDER BY id").fetchall()
    assert load_orders(c, rows) == 3 and c.execute("SELECT * FROM orders ORDER BY id").fetchall() == before
    assert load_orders(c, [_row(2, 50.0, None, campaign="Renamed")]) == 3
    assert c.execute("SELECT campaign, amount FROM orders WHERE id = 'O-2'").fetchone() == ("Renamed", 50.0)
    before = c.execute("SELECT * FROM orders ORDER BY id").fetchall()
    try:
        load_orders(c, [_row(4), _row(5, -1)])
    except ValueError:
        pass
    else:
        raise AssertionError("invalid batch accepted")
    assert c.execute("SELECT * FROM orders ORDER BY id").fetchall() == before
    got = dict(c.execute("SELECT id, discount FROM orders ORDER BY id").fetchall())
    assert got["O-2"] is None and got["O-1"] == 0.0, got
    root = tempfile.mkdtemp(prefix="api-store-test-")
    try:
        rejects = [{"index": 5, "id": None, "problems": ["invalid record"]}, {"index": 2, "id": "X", "problems": ["invalid amount", "duplicate id"]}]
        first = export_orders(c, rejects, root)
        assert first["count"] == 3 and os.path.exists(first["rejects_csv"])
        loaded = {}
        for name in ["orders.csv", "orders.json", "rejects.csv"]:
            with open(os.path.join(root, name), "rb") as f:
                loaded[name] = f.read()
        export_orders(c, rejects, root)
        for name, data in loaded.items():
            with open(os.path.join(root, name), "rb") as f:
                assert f.read() == data, f"{name} changed on rerun"
        payload = json.loads(loaded["orders.json"])
        assert payload["schema"] == "skilltrail.api-pipeline.orders" and payload["version"] == 1 and payload["count"] == 3
        assert [r["id"] for r in payload["orders"]] == ["O-1", "O-2", "O-3"]
        assert payload["orders"][1]["discount"] is None and payload["orders"][0]["discount"] == 0.0
        with open(os.path.join(root, "orders.csv"), encoding="utf-8", newline="") as f:
            cr = list(csv.DictReader(f))
        assert [r["id"] for r in cr] == ["O-1", "O-2", "O-3"] and cr[1]["discount"] == "" and cr[0]["discount"] == "0.00"
        with open(os.path.join(root, "rejects.csv"), encoding="utf-8", newline="") as f:
            rr = list(csv.DictReader(f))
        assert [r["index"] for r in rr] == ["2", "5"] and rr[0]["problems"] == "invalid amount; duplicate id"
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_end_to_end_main_logs_idempotence_and_no_token_leak():
    """main runs the scripted fixture twice, keeps DB rows/exports identical, logs retries/rejects, never logs the token, and fails with exit 1 on a missing fixture."""
    root = tempfile.mkdtemp(prefix="api-main-test-")
    token = "env-secret-token-test-123"
    saved = os.environ.get("TEST_PIPELINE_TOKEN")
    try:
        fixture = {
            "base_url": "https://api.test/orders",
            "script": {
                "first": [
                    {"status": 503, "headers": {}},
                    {"status": 200, "headers": {"Content-Type": "application/json"}, "json": {"items": [
                        {"id": "A1", "campaign": "Brand", "channel": "Search", "day": "2026-11-02", "amount": "120.50", "discount": None},
                        {"id": "A2", "campaign": "Social", "channel": "social", "day": "2026-11-02", "amount": 60, "discount": "0"},
                        {"id": "A1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": "999", "discount": None},
                        {"id": "A3", "campaign": "Broken", "channel": "search", "day": "2026-02-30", "amount": "10", "discount": None},
                    ], "next_cursor": "p2"}},
                ],
                "p2": [
                    {"raise": "TimeoutError"},
                    {"status": 200, "headers": {"Content-Type": "application/json"}, "json": {"items": [
                        {"id": "A4", "campaign": "Email", "channel": "email", "day": "2026-11-03", "amount": "45.5", "discount": ""},
                    ], "next_cursor": None}},
                ],
            },
        }
        fixture_path = os.path.join(root, "fixture.json")
        with open(fixture_path, "w", encoding="utf-8") as f:
            json.dump(fixture, f)
        config_path = os.path.join(root, "config.json")
        with open(config_path, "w", encoding="utf-8") as f:
            json.dump({"token_env": "TEST_PIPELINE_TOKEN", "demo_token": "local-demo-token", "max_pages": 5, "max_attempts": 4, "base_delay": 0.5, "max_delay": 5.0, "timeout": 5.0}, f)
        os.environ["TEST_PIPELINE_TOKEN"] = token
        out = os.path.join(root, "out")
        args = ["--fixture", fixture_path, "--config", config_path, "--out", out]
        assert main.main(args) == 0, "main failed; check outputs/run.log"
        for name in ["pipeline.db", "orders.csv", "orders.json", "rejects.csv", "run.log"]:
            assert os.path.exists(os.path.join(out, name)), name
        with open(os.path.join(out, "orders.json"), encoding="utf-8") as f:
            first_json = f.read()
        payload = json.loads(first_json)
        assert payload["count"] == 3 and [r["id"] for r in payload["orders"]] == ["A1", "A2", "A4"], payload
        by_id = {r["id"]: r for r in payload["orders"]}
        assert by_id["A1"]["discount"] is None and by_id["A2"]["discount"] == 0.0 and by_id["A4"]["discount"] is None
        with open(os.path.join(out, "run.log"), encoding="utf-8") as f:
            log1 = f.read()
        assert "retry" in log1 and "rejected record index=2" in log1 and "rejected record index=3" in log1 and "pipeline complete" in log1, log1
        assert token not in log1 and "Bearer" not in log1
        assert main.main(args) == 0
        with open(os.path.join(out, "orders.json"), encoding="utf-8") as f:
            assert f.read() == first_json, "orders.json changed on rerun"
        conn = sqlite3.connect(os.path.join(out, "pipeline.db"))
        try:
            assert conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0] == 3
        finally:
            conn.close()
        with open(os.path.join(out, "run.log"), encoding="utf-8") as f:
            log2 = f.read()
        assert log2.count("pipeline complete") == 2 and token not in log2 and "Bearer" not in log2
        assert main.main(["--fixture", os.path.join(root, "missing.json"), "--config", config_path, "--out", out]) == 1
        with open(os.path.join(out, "run.log"), encoding="utf-8") as f:
            assert "pipeline failed" in f.read()
    finally:
        if saved is None:
            os.environ.pop("TEST_PIPELINE_TOKEN", None)
        else:
            os.environ["TEST_PIPELINE_TOKEN"] = saved
        shutil.rmtree(root, ignore_errors=True)
`;

const CONFIG = JSON.stringify(
  {
    token_env: "BRIGHTLEAF_API_TOKEN",
    demo_token: "local-demo-token",
    max_pages: 10,
    max_attempts: 4,
    base_delay: 0.5,
    max_delay: 5.0,
    timeout: 5.0,
  },
  null,
  2,
) + "\n";

const README = String.raw`# API Data Pipeline

A Skilltrail project (Python Workspace, Module 6 — Web & Data Engineering).
Runs a local simulated API transport (no network, no real API key), paginates
with bounded retries, validates and deduplicates records, loads SQLite
idempotently and exports deterministic CSV/JSON files plus a run log.

## Run it in the workspace

The project starts with three files to complete: \`pipeline/client.py\`,
\`pipeline/transform.py\` and \`pipeline/store.py\` (plus \`SYNTHESIS.md\`).
Run "Run my tests" until the project's own tests pass, then "Run main.py".
No internet access is used. The bundled fixture uses a clearly fake demo token
unless the environment variable named in \`config.json\` is set.

On your own computer (after "Export (.zip)"):

    python -m venv .venv
    source .venv/bin/activate          # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    python -m pytest
    python main.py                     # data/api_fixture.json -> outputs/
    python main.py --fixture data/api_fixture.json --config config.json --out outputs

Outputs: \`outputs/pipeline.db\` (SQLite), \`outputs/orders.csv\`,
\`outputs/orders.json\`, \`outputs/rejects.csv\` and an appended
\`outputs/run.log\`. Exit code is 0 on success and 1 on error.

## Simulated API fixture

\`data/api_fixture.json\` is read only by given \`pipeline/fixture_api.py\`:

    {"base_url": "https://api.brightleaf.example/v1/orders",
     "script": {"first": [ {"status": 503, "headers": {}},
                           {"status": 200, "headers": {"Content-Type": "application/json"},
                            "json": {"items": [...], "next_cursor": "p2"}} ],
                "p2": [ {"status": 429, "headers": {"Retry-After": "2"}}, ... ]}}

- A request URL's \`cursor\` query parameter picks the script key ("first" when absent); each call consumes the next entry for that cursor.
- Entries may have \`json\` (serialised as the JSON body), \`body\`, an error \`status\` (e.g. 503/429) or \`{"raise": "TimeoutError"}\`.
- \`FixtureTransport\` never touches the network; its URLs use the reserved \`.example\` domain.

## What to implement

### \`pipeline/client.py\`

- \`ApiError(RuntimeError)\`.
- \`request_page(transport, url, token, *, max_attempts=4, base_delay=1.0, max_delay=5.0, timeout=5.0, sleep=None, logger=None)\`:
  - Validate the token (non-empty string, no internal whitespace/control characters) and build \`Authorization: Bearer <token>\` and \`Accept: application/json\` himself. Never put the token in a URL, log line or error message.
  - Call \`transport(url, headers, timeout)\`. Retry only statuses 408, 429, 500, 502, 503, 504 and \`TimeoutError\`. Return the response for 2xx.
  - Wait with \`sleep(delay)\`: honour a case-insensitive numeric non-negative \`Retry-After\` header capped by \`max_delay\`, otherwise \`base_delay * 2 ** (attempt - 1)\` capped by \`max_delay\`. On the last attempt raise \`ApiError\` without headers/body/token. Non-retryable statuses (e.g. 400, 401, 404, 501) raise \`ApiError\` immediately with one call. Log retries via \`logger.warning(...)\` without secrets.
  - The function itself may use \`time.sleep\` only when \`sleep\` is \`None\`; main passes a no-op sleep because the fixture is simulated.
- \`parse_page(response)\`: 2xx only; content-type must contain \`application/json\`; body must parse as JSON; payload must be a dict with an \`items\` list and \`next_cursor\` either \`None\`, a non-empty string or an integer (not bool). Raise \`ApiError\` otherwise.
- \`collect_orders(transport, base_url, token, *, max_pages=10, max_attempts=4, base_delay=1.0, max_delay=5.0, timeout=5.0, sleep=None, logger=None)\`: start at cursor \`None\`; append \`items\` in page order; stop at \`next_cursor\` \`None\`; encode subsequent cursor as \`?cursor=<urlencoded>\`; track seen cursors (including the first) and raise \`ApiError\` with "repeated cursor" on a loop; if \`max_pages\` pages are fetched and another cursor remains, raise \`ApiError\` mentioning \`max_pages\` instead of truncating silently.

### \`pipeline/transform.py\`

\`transform_orders(records)\` returns \`{"rows": [...], "rejects": [...]}\`.

- A non-dict record is rejected as \`{"index": i, "id": None, "problems": ["invalid record"]}\`.
- Validate in order: \`invalid id\` (non-empty string after strip), \`invalid campaign\` (non-empty string after strip/collapse whitespace), \`invalid channel\` (one of search, social, email, direct after strip/lowercase), \`invalid day\` (real ISO YYYY-MM-DD), \`invalid amount\` (finite number >= 0 or string matching digits with at most 2 decimals, bool rejected), \`invalid discount\` (absent/None/blank means valid None; otherwise same money rules and <= amount, the comparison applying only when amount is valid). Append only failing problems.
- Normalised row: stripped id, collapsed campaign, lower-case channel, ISO day, rounded amount float, discount None or rounded float. Preserve input order; exactly keys id, campaign, channel, day, amount, discount.
- After field checks, a duplicate id already accepted is rejected with \`["duplicate id"]\` (first valid wins). Reject entry: \`{"index": i, "id": stripped id or None, "problems": [...]}\`.

### \`pipeline/store.py\`

- \`load_orders(conn, rows)\`: validate every row before writing (dict with non-empty id/campaign/channel/day strings; amount finite number >= 0 not bool; discount None or number 0..amount else \`ValueError\` naming row index). Create table \`orders(id TEXT PRIMARY KEY, campaign TEXT NOT NULL, channel TEXT NOT NULL, day TEXT NOT NULL, amount REAL NOT NULL CHECK (amount >= 0), discount REAL CHECK (discount IS NULL OR (discount >= 0 AND discount <= amount)))\` if absent. In one transaction upsert with \`ON CONFLICT(id) DO UPDATE SET ...\`. Missing discount stays SQL NULL. Return total rows in \`orders\`.
- \`export_orders(conn, rejects, out_dir)\`: read stored orders sorted by id. Write:
  - \`orders.csv\`: header \`id,campaign,channel,day,amount,discount\`, Unix newlines, UTF-8, amount and non-null discount with 2 decimals, empty field for None discount; csv quoting handles commas/quotes/newlines.
  - \`orders.json\`: \`{"schema": "skilltrail.api-pipeline.orders", "version": 1, "count": n, "orders": [...]}\`, sorted rows with numeric amount and discount null or number, indent 2, trailing newline, UTF-8.
  - \`rejects.csv\`: header \`index,id,problems\`, sorted by index, problems joined with \`"; "\`.
  Return \`{"csv": path, "json": path, "rejects_csv": path, "count": n}\`. No timestamps: reruns produce byte-identical files.

## Files

- \`main.py\`, \`pipeline/fixture_api.py\` — given: orchestration/logging and simulated transport.
- \`pipeline/client.py\`, \`pipeline/transform.py\`, \`pipeline/store.py\` — to write (model versions appear after the self-assessment).
- \`tests/test_pipeline.py\` — own tests on hand-made transports/fixtures.
- \`data/api_fixture.json\`, \`config.json\` — synthetic fixture and settings.
- \`SYNTHESIS.md\` — short synthesis and limits.

## Limits and safety

This project never calls a real API and ships no real key. The fixture token is a local placeholder; if you adapt the transport on your own computer for a real API, read the token from an environment variable, never commit it, respect rate limits and only query APIs you are authorised to use. The pipeline handles one resource with cursor pagination, local SQLite and small bounded batches; it is not a distributed scheduler, and SQLite is single-writer.
`;

const SYNTHESIS_TODO = String.raw`# Brightleaf — API pipeline synthesis

Write a short synthesis (5–10 lines):

1. How many records were fetched, accepted and rejected on the bundled fixture? Why were they rejected?
2. What does the run log prove about retries, pagination and errors (without showing the token)?
3. Why is rerunning the pipeline safe (idempotent load, deterministic exports)?
4. What are the limits (simulated transport, no real API/keys, single resource, missing-vs-zero policy)?
`;

const MODEL = [
  "On the bundled fixture the pipeline fetches 3 pages (12 raw records), retries a 503 and a 429 with Retry-After, survives one simulated timeout, accepts 5 orders and rejects 7 records: one invalid campaign, two duplicates (later occurrences of O-1001 and O-1002), one invalid channel, one discount above amount, one impossible date and one negative amount. Missing discounts stay None; a real 0 discount (O-1006) stays 0.0.",
  "The run log records page fetches, bounded retry waits, one warning per rejected record with its index/id/reasons, the pipeline summary and the export paths. It never contains the token or headers; the transport receives the token only in the Authorization header, and the bundled token is a local demo placeholder, not a secret.",
  "Design choices: the client uses an injected transport, retries only 408/429/500/502/503/504 and TimeoutError, caps waits and honours numeric Retry-After, validates JSON/envelope, tracks seen cursors and caps max_pages. Transform validates field by field, keeps the first valid id and reports rejects. Store validates before a single transaction, upserts by primary key, keeps SQL NULL distinct from 0 and sorts exports by id with no timestamps, so reruns leave the same database rows and byte-identical CSV/JSON; rejects.csv is deterministic too.",
  "Limits: this is a local simulation on one cursor-paginated resource with a small synthetic fixture. There is no live network, no real key, no distributed concurrency, no retry on non-temporary 4xx and no automatic schema migration. SQLite is single-writer. A production pipeline would add monitoring/alerting, secret management, larger backfills and API-specific rate limits.",
];

export const API_DATA_PIPELINE_TEMPLATE = {
  id: "api-data-pipeline",
  label: "Project 6 — API Data Pipeline",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN_SOURCE,
    "pipeline/__init__.py": "",
    "pipeline/fixture_api.py": FIXTURE_API_SOURCE,
    "pipeline/client.py": CLIENT_TODO,
    "pipeline/transform.py": TRANSFORM_TODO,
    "pipeline/store.py": STORE_TODO,
    "tests/test_pipeline.py": TESTS,
    "config.json": CONFIG,
    "README.md": README.replaceAll("\\`", "`"),
    "SYNTHESIS.md": SYNTHESIS_TODO,
    "requirements.txt": "pytest>=8\n",
  },
  dataFiles: { "data/api_fixture.json": "datasets/api/fixture.json" },
  modelFiles: {
    "pipeline/client.py": CLIENT_MODEL,
    "pipeline/transform.py": TRANSFORM_MODEL,
    "pipeline/store.py": STORE_MODEL,
  },
  grid: [
    "The pipeline uses only the simulated local fixture transport: no live network, no real API key, credentials only in an Authorization header and never in URLs/logs/errors.",
    "Transient errors (408/429/5xx selected, timeouts) retry with bounded exponential backoff or numeric Retry-After capped by max_delay; non-retryable statuses fail immediately.",
    "Pagination follows next cursors, stops at None, rejects repeated cursors and refuses to truncate beyond max_pages.",
    "Responses and fields are validated: JSON content type, envelope shape, required columns, types, valid dates and ranges; rejected records list their reasons.",
    "Normalisation and deduplication keep the first valid occurrence of each id, normalise campaign/channel/day/amount and preserve a missing discount as None, distinct from a real 0.",
    "SQLite loading validates the batch, upserts by primary key in a transaction and is idempotent on rerun; invalid batches roll back without partial writes.",
    "Exports orders.csv, orders.json and rejects.csv deterministically sorted by id/index, with NULL discounts preserved; run.log records retries/rejects/summary without the token.",
    "The project tests use hand-made transports and fixtures, demonstrate rerun idempotence and token redaction, and the README states local-only limits.",
  ],
  model: MODEL,
};
