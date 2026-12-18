// Project 5 — SEO Crawl Audit (FORGE 6). A multi-file project that combines
// a local synthetic HTML corpus with an explicit crawl export (statuses,
// redirects, network errors). It never performs a live crawl, never executes
// fixture HTML and never claims a full-site audit or ranking results.

const CRAWL_SOURCE = String.raw`"""Load the explicit crawl export (given).

Columns: url, page_file, status, redirect_to, content_type, error.
HTTP statuses, redirects and network errors come ONLY from this file: they
are never inferred from saved HTML.
"""
import csv
import re

PAGE_FILE = re.compile(r"^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,63}$")
FIELDS = ["url", "page_file", "status", "redirect_to", "content_type", "error"]


def load_crawl(path):
    try:
        f = open(path, newline="", encoding="utf-8")
    except FileNotFoundError:
        raise FileNotFoundError(f"crawl export not found: {path}") from None
    with f:
        reader = csv.DictReader(f)
        if reader.fieldnames is None or "url" not in reader.fieldnames or "status" not in reader.fieldnames:
            raise ValueError("crawl export needs columns url,status,page_file,redirect_to,content_type,error")
        rows = []
        for line_no, r in enumerate(reader, start=2):
            url = (r.get("url") or "").strip()
            if not url:
                raise ValueError(f"line {line_no}: missing url")
            raw_status = (r.get("status") or "").strip()
            if raw_status:
                if not raw_status.isdigit():
                    raise ValueError(f"line {line_no}: invalid status {raw_status!r}")
                status = int(raw_status)
                if not 100 <= status <= 599:
                    raise ValueError(f"line {line_no}: status out of range")
            else:
                status = None
            page_file = (r.get("page_file") or "").strip()
            if page_file and not PAGE_FILE.fullmatch(page_file):
                raise ValueError(f"line {line_no}: invalid page_file {page_file!r}")
            error = (r.get("error") or "").strip()
            if status is None and not error:
                raise ValueError(f"line {line_no}: row has neither status nor error")
            rows.append({
                "url": url,
                "page_file": page_file,
                "status": status,
                "redirect_to": (r.get("redirect_to") or "").strip(),
                "content_type": (r.get("content_type") or "").strip(),
                "error": error,
            })
    return rows
`;

const EXTRACT_TODO = String.raw`"""Observable facts from saved HTML (to write).

Implement parse_page(html_text, base_url) with html.parser.HTMLParser.
Never execute scripts or fetch anything. Read the instructions in README.md
and main.py for the exact keys expected by seo/audit.py.
"""


def parse_page(html_text, base_url):
    raise NotImplementedError
`;

const EXTRACT_MODEL = String.raw`"""Observable facts from saved HTML (model version).

Only markup is read: metadata, headings, links and visible text. A saved HTML
file says nothing reliable about HTTP status, redirects or accessibility.
"""
from html.parser import HTMLParser
from urllib.parse import urljoin

IGNORED = {"script", "style", "template", "noscript"}


def _clean(text):
    return " ".join((text or "").split())


class _PageParser(HTMLParser):
    def __init__(self, base_url):
        super().__init__()
        self.base_url = base_url
        self.titles = []
        self.descriptions = []
        self.robots = []
        self.canonicals = []
        self.headings = []
        self.links = []
        self.text_parts = []
        self.in_head = False
        self.ignore = 0
        self.title_parts = None
        self.heading = None

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        if self.ignore:
            if tag in IGNORED:
                self.ignore += 1
            return
        if tag in IGNORED:
            self.ignore = 1
            return
        attrs = {k.lower(): v for k, v in attrs}
        if tag == "head":
            self.in_head = True
        elif tag == "body":
            self.in_head = False
        if tag == "title":
            self.titles.append([])
            self.title_parts = self.titles[-1]
        elif tag == "meta":
            name = (attrs.get("name") or "").strip().lower()
            if name == "description":
                self.descriptions.append(attrs.get("content") or "")
            elif name == "robots":
                self.robots.append(attrs.get("content") or "")
        elif tag == "link":
            rels = (attrs.get("rel") or "").lower().split()
            if "canonical" in rels:
                self.canonicals.append((attrs.get("href") or "").strip())
        elif tag == "a":
            href = (attrs.get("href") or "").strip()
            if href:
                self.links.append({"href": href, "url": urljoin(self.base_url, href)})
        elif len(tag) == 2 and tag[0] == "h" and tag[1] in "123456":
            self.heading = {"level": int(tag[1]), "parts": []}

    def handle_endtag(self, tag):
        tag = tag.lower()
        if self.ignore:
            if tag in IGNORED:
                self.ignore = max(0, self.ignore - 1)
            return
        if tag == "head":
            self.in_head = False
        elif tag == "title":
            self.title_parts = None
        elif len(tag) == 2 and tag[0] == "h" and tag[1] in "123456" and self.heading and self.heading["level"] == int(tag[1]):
            self.headings.append({"level": self.heading["level"], "text": _clean("".join(self.heading["parts"]))})
            self.heading = None

    def handle_data(self, data):
        if self.ignore:
            return
        if self.title_parts is not None:
            self.title_parts.append(data)
        if self.heading is not None:
            self.heading["parts"].append(data)
        if not self.in_head and self.title_parts is None:
            self.text_parts.append(data)


def parse_page(html_text, base_url):
    parser = _PageParser(base_url)
    parser.feed(html_text or "")
    titles = [_clean("".join(parts)) for parts in parser.titles]
    descriptions = [_clean(x) for x in parser.descriptions]
    robots = [_clean(x).lower() for x in parser.robots]
    canonical = next((urljoin(base_url, x) for x in parser.canonicals if x), None)
    return {
        "title": next((x for x in titles if x), None),
        "title_count": len(titles),
        "description": next((x for x in descriptions if x), None),
        "description_count": len(descriptions),
        "robots": next((x for x in robots if x), ""),
        "canonical": canonical,
        "headings": parser.headings,
        "links": parser.links,
        "text": _clean("".join(parser.text_parts)),
    }
`;

const AUDIT_TODO = String.raw`"""Audit crawl rows and saved pages into prioritised issues (to write).

Implement audit_site(crawl_rows, site_dir, config). Read the rules in
README.md and seo/report.py: statuses/redirects/network errors come only from
crawl_rows; metadata, headings, canonical, robots, links and duplicate
findings come from saved HTML pages (only for 200 rows with a page_file).
"""


def audit_site(crawl_rows, site_dir, config):
    raise NotImplementedError
`;

const AUDIT_MODEL = String.raw`"""Audit crawl rows and saved pages into prioritised issues (model version).

Statuses, redirects and network errors come only from crawl_rows. HTML facts
are parsed with html.parser for 200 rows that have a saved page file.
"""
import os
import re
from urllib.parse import parse_qsl, urlencode, urlsplit

from seo.crawl import PAGE_FILE
from seo.extract import parse_page

TRACKING = {"gclid", "fbclid", "mc_cid", "mc_eid", "msclkid"}
WORD = re.compile(r"[^\W_]+")
NO_INDEX = re.compile(r"^[a-z0-9_-]{20,40}$")


def _site_config(config):
    if not isinstance(config, dict):
        raise ValueError("config must be a dictionary")
    site = config.get("site")
    if not isinstance(site, str) or not site.strip():
        raise ValueError("config.site must be a non-empty string")
    min_words = config.get("duplicate_min_words", 20)
    if not isinstance(min_words, int) or isinstance(min_words, bool) or min_words < 1:
        raise ValueError("config.duplicate_min_words must be a positive integer")
    threshold = config.get("duplicate_threshold", 0.8)
    if not isinstance(threshold, (int, float)) or isinstance(threshold, bool) or not 0 <= float(threshold) <= 1:
        raise ValueError("config.duplicate_threshold must be between 0 and 1")
    return site.strip(), min_words, float(threshold)


def normalise_url(url):
    if not isinstance(url, str) or not url.strip() or re.search(r"\s", url.strip()):
        return None
    raw = url.strip()
    try:
        parts = urlsplit(raw)
        port = parts.port
    except ValueError:
        return None
    scheme = parts.scheme.lower()
    host = (parts.hostname or "").lower()
    if scheme not in {"http", "https"} or not host or parts.username is not None or parts.password is not None:
        return None
    if ":" in host:
        host = "[" + host + "]"
    default = 80 if scheme == "http" else 443
    netloc = host + (f":{port}" if port is not None and port != default else "")
    path = parts.path or "/"
    pairs = []
    for key, value in parse_qsl(parts.query, keep_blank_values=True):
        low = key.lower()
        if low.startswith("utm_") or low in TRACKING:
            continue
        pairs.append((key, value))
    pairs.sort()
    query = urlencode(pairs)
    return f"{scheme}://{netloc}{path}" + (f"?{query}" if pairs else "")


def _issue(severity, kind, url, evidence, recommendation):
    return {"severity": severity, "type": kind, "url": url, "evidence": evidence, "recommendation": recommendation}


def _collapse(text):
    return " ".join((text or "").split()).casefold()


def _shingles(text):
    words = WORD.findall((text or "").casefold())
    if len(words) < 3:
        return {tuple(words)} if words else set()
    return {tuple(words[i:i + 3]) for i in range(len(words) - 2)}


def _duplicate_findings(pages, min_words, threshold):
    title_buckets, desc_buckets = {}, {}
    for p in pages:
        t = _collapse(p.get("title"))
        if t:
            title_buckets.setdefault(t, []).append(p["url"])
        d = _collapse(p.get("description"))
        if d:
            desc_buckets.setdefault(d, []).append(p["url"])
    titles = sorted((sorted(set(v)) for v in title_buckets.values() if len(set(v)) >= 2), key=lambda g: g[0])
    descriptions = sorted((sorted(set(v)) for v in desc_buckets.values() if len(set(v)) >= 2), key=lambda g: g[0])
    candidates = []
    for p in pages:
        words = WORD.findall((p.get("text") or "").casefold())
        if len(words) >= min_words:
            candidates.append((p["url"], _shingles(p.get("text"))))
    parent = {i: i for i in range(len(candidates))}

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in range(len(candidates)):
        for j in range(i + 1, len(candidates)):
            a, b = candidates[i][1], candidates[j][1]
            union = a | b
            if union and len(a & b) / len(union) >= threshold:
                parent[find(i)] = find(j)
    groups = {}
    for i, (url, _) in enumerate(candidates):
        groups.setdefault(find(i), set()).add(url)
    content = sorted((sorted(urls) for urls in groups.values() if len(urls) >= 2), key=lambda g: g[0])
    return {"titles": titles, "descriptions": descriptions, "content": content}


def audit_site(crawl_rows, site_dir, config):
    site, min_words, threshold = _site_config(config)
    pages = []
    by_url = {}
    issues = []
    for idx, row in enumerate(crawl_rows or [], start=1):
        if not isinstance(row, dict):
            raise ValueError(f"crawl row {idx}: not a dictionary")
        url = row.get("url", "")
        norm = normalise_url(url)
        if norm is None:
            raise ValueError(f"crawl row {idx}: invalid url {url!r}")
        if norm in by_url:
            raise ValueError(f"crawl row {idx}: duplicate url {url!r}")
        status = row.get("status")
        error = (row.get("error") or "").strip()
        if status is not None and (not isinstance(status, int) or isinstance(status, bool) or not 100 <= status <= 599):
            raise ValueError(f"crawl row {idx}: invalid status {status!r}")
        if status is None and not error:
            raise ValueError(f"crawl row {idx}: row has neither status nor error")
        page_file = (row.get("page_file") or "").strip()
        if page_file and not PAGE_FILE.fullmatch(page_file):
            raise ValueError(f"crawl row {idx}: invalid page_file {page_file!r}")
        parsed = None
        if status == 200 and page_file:
            path = os.path.join(site_dir, page_file)
            with open(path, encoding="utf-8") as f:
                parsed = parse_page(f.read(), url)
        page = {
            "url": url,
            "normalised_url": norm,
            "status": status,
            "redirect_to": (row.get("redirect_to") or "").strip(),
            "content_type": (row.get("content_type") or "").strip(),
            "error": error,
            "page_file": page_file,
            "checked_html": parsed is not None,
            "title": parsed["title"] if parsed else None,
            "description": parsed["description"] if parsed else None,
            "robots": parsed["robots"] if parsed else "",
            "canonical": parsed["canonical"] if parsed else None,
            "headings": [h["level"] for h in parsed["headings"]] if parsed else [],
            "link_counts": {"internal": 0, "external": 0, "duplicates": 0, "skipped": 0},
            "_parsed": parsed,
        }
        pages.append(page)
        by_url[norm] = page

    # Status and redirect issues come strictly from the explicit crawl export.
    for page in pages:
        url, status, error = page["url"], page["status"], page["error"]
        if status is None:
            issues.append(_issue("high", "network_error", url, f"network error: {error}", "check the URL, host and server connectivity, then crawl again; no HTML snapshot is trusted for this URL"))
        elif status >= 500:
            issues.append(_issue("high", "http_5xx", url, f"HTTP {status}", "fix the server error or remove internal links to this URL"))
        elif 400 <= status < 400 + 100:
            issues.append(_issue("medium", "http_4xx", url, f"HTTP {status}", "restore the page, redirect it to a relevant URL, or remove internal links to it"))
        elif 300 <= status < 400:
            target = page["redirect_to"] or "(no Location in export)"
            issues.append(_issue("medium", "redirect", url, f"HTTP {status} -> {target}", "point internal links directly at the final URL; keep one permanent redirect only if the old URL must stay reachable"))

    # Metadata, heading, canonical, robots and link facts from saved 200 pages.
    link_total = {"internal": 0, "external": 0, "duplicates": 0, "skipped": 0}
    for page in pages:
        parsed = page["_parsed"]
        if not parsed:
            continue
        url = page["url"]
        norm = page["normalised_url"]
        base_host = urlsplit(url).hostname.lower() if urlsplit(url).hostname else ""
        if parsed["title"] is None:
            issues.append(_issue("high", "missing_title", url, "no non-empty <title>", "add one descriptive, unique title"))
        elif parsed["title_count"] > 1:
            issues.append(_issue("medium", "multiple_titles", url, f"{parsed['title_count']} <title> tags", "keep a single title tag"))
        if parsed["description"] is None:
            issues.append(_issue("medium", "missing_description", url, "no non-empty meta description", "add one honest description of the page"))
        elif parsed["description_count"] > 1:
            issues.append(_issue("low", "multiple_descriptions", url, f"{parsed['description_count']} meta description tags", "keep a single meta description tag"))
        levels = [h["level"] for h in parsed["headings"]]
        h1 = levels.count(1)
        if h1 == 0:
            issues.append(_issue("medium", "missing_h1", url, "no <h1> heading", "add one main heading that states the page topic"))
        elif h1 > 1:
            issues.append(_issue("medium", "multiple_h1", url, f"{h1} <h1> headings", "keep one main heading and use h2/h3 for sections"))
        jumps = [f"h{levels[i]} -> h{levels[i + 1]}" for i in range(len(levels) - 1) if levels[i + 1] > levels[i] + 1]
        if jumps:
            issues.append(_issue("low", "skipped_heading_level", url, ", ".join(sorted(set(jumps))), "do not skip heading levels; use the next level for subsections"))
        canonical = parsed["canonical"]
        canon_norm = normalise_url(canonical) if canonical else None
        if not canonical:
            issues.append(_issue("low", "missing_canonical", url, "no canonical link", "add a self-referencing canonical URL when pages can be reached through variants"))
        elif canon_norm is None:
            issues.append(_issue("medium", "invalid_canonical", url, f"canonical is not an http(s) URL: {canonical}", "point the canonical link at a valid preferred URL"))
        elif canon_norm != norm:
            issues.append(_issue("medium", "canonical_points_elsewhere", url, f"canonical -> {canonical}", "confirm the canonical target is deliberate and consistent with redirects and internal links"))
        if "noindex" in parsed["robots"].replace(",", " ").split():
            issues.append(_issue("medium", "noindex", url, f"robots: {parsed['robots']}", "remove noindex if this page should appear in search; confirm with the owner if intentional"))

        # Link analysis per saved page.
        internal, external, counts, skipped = [], [], {}, 0
        for link in parsed["links"]:
            href = (link.get("href") or "").strip()
            if not href or href.startswith("#"):
                skipped += 1
                continue
            target = normalise_url(link.get("url"))
            if target is None:
                skipped += 1
                continue
            counts[target] = counts.get(target, 0) + 1
            if urlsplit(target).hostname == base_host:
                internal.append(target)
            else:
                external.append(target)
        internal, external = sorted(set(internal)), sorted(set(external))
        duplicates = sorted(t for t, n in counts.items() if n > 1 and urlsplit(t).hostname == base_host)
        page["link_counts"] = {"internal": len(internal), "external": len(external), "duplicates": len(duplicates), "skipped": skipped}
        for key in link_total:
            link_total[key] += page["link_counts"][key]
        for target in duplicates:
            issues.append(_issue("low", "duplicate_internal_link", url, f"{target} linked {counts[target]} times", "keep one link per destination on the page"))
        for target in internal:
            target_page = by_url.get(target)
            if target_page is None:
                continue
            if target_page["status"] is None:
                issues.append(_issue("high", "broken_internal_link", url, f"links to {target} (network error: {target_page['error']})", "update or remove the internal link"))
            elif target_page["status"] >= 400:
                issues.append(_issue("high", "broken_internal_link", url, f"links to {target} (HTTP {target_page['status']})", "update or remove the internal link"))
            elif 300 <= target_page["status"] < 400:
                issues.append(_issue("low", "internal_link_to_redirect", url, f"links to {target} (HTTP {target_page['status']})", "link directly to the final destination URL"))

    # Duplicate findings across saved 200 pages.
    candidates = [{"url": p["url"], "title": p["title"], "description": p["description"], "text": p["_parsed"]["text"]} for p in pages if p["_parsed"]]
    dupes = _duplicate_findings(candidates, min_words, threshold)
    for kind, field, severity, label in [
        ("titles", "title", "medium", "duplicate_title"),
        ("descriptions", "description", "low", "duplicate_description"),
        ("content", "text", "medium", "duplicate_content"),
    ]:
        for group in dupes[kind]:
            for url in group:
                others = ", ".join(x for x in group if x != url)
                evidence = f"near-duplicate content with {others}" if kind == "content" else f"same {field} as {others}"
                rec = "consolidate with the other URL (redirect/canonical) or rewrite this page so it serves a distinct purpose"
                issues.append(_issue(severity, label, url, evidence, rec))

    for page in pages:
        page.pop("_parsed", None)
    pages.sort(key=lambda p: p["normalised_url"])
    issues.sort(key=lambda x: ({"high": 1, "medium": 2, "low": 3}[x["severity"]], x["type"], x["url"], x["evidence"]))
    saved = sum(1 for p in pages if p["checked_html"])
    by_severity = {"high": 0, "medium": 0, "low": 0}
    by_type = {}
    for issue in issues:
        by_severity[issue["severity"]] += 1
        by_type[issue["type"]] = by_type.get(issue["type"], 0) + 1
    return {
        "site": site,
        "scope": f"{len(pages)} crawl rows and {saved} saved HTML pages supplied locally",
        "pages": pages,
        "issues": issues,
        "summary": {
            "pages_crawled": len(pages),
            "pages_ok": sum(1 for p in pages if isinstance(p["status"], int) and 200 <= p["status"] < 300),
            "pages_with_saved_html": saved,
            "issues_by_severity": by_severity,
            "issues_by_type": dict(sorted(by_type.items())),
            "link_counts": link_total,
        },
    }
`;

const REPORT_SOURCE = String.raw`"""Deterministic JSON, CSV and Markdown reports (given).

No timestamps are written, so rerunning on the same fixture produces the same
files. The Markdown report escapes table cells and states the scope limits.
"""
import csv
import json
import os

PRIORITY = {"high": 1, "medium": 2, "low": 3}
FIELDS = ["priority", "severity", "type", "url", "evidence", "recommendation"]


def sort_issues(issues):
    return sorted(issues, key=lambda i: (PRIORITY.get(i["severity"], 9), i["type"], i["url"], i["evidence"]))


def _cell(value):
    return " ".join(str(value).split()).replace("|", "\\|")


def write_reports(result, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    issues = sort_issues([{**issue, "priority": PRIORITY.get(issue["severity"], 9)} for issue in result["issues"]])
    payload = {
        "schema": "skilltrail.seo-audit",
        "version": 1,
        "site": result["site"],
        "scope": result["scope"],
        "summary": result["summary"],
        "pages": result["pages"],
        "issues": issues,
    }
    json_path = os.path.join(out_dir, "audit.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")
    csv_path = os.path.join(out_dir, "issues.csv")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        for issue in issues:
            writer.writerow({k: issue[k] for k in FIELDS})
    md_path = os.path.join(out_dir, "report.md")
    summary = result["summary"]
    lines = [
        f"# {result['site']} — technical SEO audit",
        "",
        "## Scope and limits",
        "",
        f"- Supplied data: {result['scope']}.",
        "- This is a local synthetic audit, not a full-site crawl. It says nothing about rankings, traffic, conversions or pages that were not supplied.",
        "- HTTP statuses, redirects and network errors come only from the explicit crawl export; they are never inferred from saved HTML.",
        "- Saved HTML is parsed as text and never executed; scripts and remote resources are not loaded.",
        "",
        "## Summary",
        "",
        f"- Pages crawled: {summary['pages_crawled']} (successful 2xx: {summary['pages_ok']}); saved HTML parsed: {summary['pages_with_saved_html']}.",
        f"- Issues: {summary['issues_by_severity']['high']} high, {summary['issues_by_severity']['medium']} medium, {summary['issues_by_severity']['low']} low.",
        f"- Link counts across saved pages: {summary['link_counts']['internal']} internal, {summary['link_counts']['external']} external, {summary['link_counts']['duplicates']} duplicate internal target(s), {summary['link_counts']['skipped']} skipped anchor(s).",
        "",
        "## Issues (prioritised)",
        "",
    ]
    if issues:
        lines += ["| Priority | Severity | Type | URL | Evidence | Recommendation |", "|---|---|---|---|---|---|"]
        for issue in issues:
            lines.append("| " + " | ".join(_cell(issue[k]) for k in FIELDS) + " |")
    else:
        lines.append("No issues found in the supplied scope.")
    lines += ["", "Priority 1 = high, 2 = medium, 3 = low. Each row is traceable to a supplied crawl row or saved page.", ""]
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return {"json": json_path, "csv": csv_path, "markdown": md_path, "issues": len(issues)}
`;

const MAIN_SOURCE = String.raw`"""SEO crawl audit on local synthetic data.

    python main.py
    python main.py --crawl data/crawl.csv --site data/site --config config.json --out outputs

Reads the explicit crawl export and saved local HTML pages, then writes
outputs/audit.json, issues.csv, report.md and appends to outputs/audit.log.
No network is used and saved HTML is never executed. Exit code 0 on success,
1 on an error (logged).
"""
import argparse
import json
import logging
import os
import sys

from seo.audit import audit_site
from seo.crawl import load_crawl
from seo.report import write_reports


def parse_args(argv):
    p = argparse.ArgumentParser(description="SEO crawl audit (local synthetic fixtures)")
    p.add_argument("--crawl", default="data/crawl.csv")
    p.add_argument("--site", default="data/site")
    p.add_argument("--config", default="config.json")
    p.add_argument("--out", default="outputs")
    return p.parse_args(argv)


def run(args, logger):
    with open(args.config, encoding="utf-8") as f:
        config = json.load(f)
    crawl_rows = load_crawl(args.crawl)
    result = audit_site(crawl_rows, args.site, config)
    written = write_reports(result, args.out)
    logger.info("audit written: %d crawl rows, %d issues -> %s", len(result["pages"]), len(result["issues"]), written["json"])
    print(f"Audited {len(result['pages'])} crawl rows: {len(result['issues'])} issues - {written['json']}")
    return 0


def main(argv=None):
    args = parse_args(sys.argv[1:] if argv is None else argv)
    os.makedirs(args.out, exist_ok=True)
    logger = logging.getLogger("seo_audit")
    logger.setLevel(logging.INFO)
    logger.propagate = False
    for handler in list(logger.handlers):
        logger.removeHandler(handler)
        handler.close()
    file_handler = logging.FileHandler(os.path.join(args.out, "audit.log"), mode="a", encoding="utf-8")
    file_handler.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
    logger.addHandler(file_handler)
    logger.addHandler(logging.StreamHandler(sys.stderr))
    try:
        return run(args, logger)
    except Exception as e:
        logger.error("audit failed: %s", e)
        return 1


if __name__ == "__main__":
    sys.exit(main())
`;

const TESTS = String.raw`"""Tests on hand-made HTML and crawl rows (not the bundled Brightleaf corpus).

Plain test functions with assert: they run with pytest on your computer and
with the workspace's small test runner.
"""
import csv
import json
import os
import shutil
import tempfile

import main
from seo.audit import audit_site
from seo.extract import parse_page


def _page(title="Page", description="A description", canonical=None, body="<h1>Heading</h1>", head_extra="", base="https://shop.example/"):
    canonical = base if canonical is None else canonical
    canon_tag = f'<link rel="canonical" href="{canonical}">' if canonical else ""
    desc_tag = f'<meta name="description" content="{description}">' if description else ""
    return f"<html><head><title>{title}</title>{desc_tag}{canon_tag}{head_extra}</head><body>{body}</body></html>"


def _workspace():
    root = tempfile.mkdtemp(prefix="seo-audit-test-")
    site = os.path.join(root, "site")
    os.makedirs(site)
    return root, site


def _write_crawl(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["url", "page_file", "status", "redirect_to", "content_type", "error"], lineterminator="\n")
        w.writeheader()
        for r in rows:
            base = {"url": "", "page_file": "", "status": "", "redirect_to": "", "content_type": "text/html", "error": ""}
            base.update(r)
            w.writerow(base)


def test_parse_page_reads_observable_facts_only():
    """Entities, headings with inline tags, canonical resolution, links and script text handling are checked."""
    html = '<html><head><title> A &amp; B </title><meta name="description" content=" Shop "><meta name="robots" content=" NoIndex "><link rel="canonical" href="/pricing"></head><body><h1>Hello <em>world</em></h1><p>Body text.</p><a href="/pricing">P</a><a href="https://other.example/x">X</a><script><h1>Fake</h1><title>Fake title</title></script><template><h1>Template</h1></template></body></html>'
    f = parse_page(html, "https://shop.example/guide/")
    assert f["title"] == "A & B" and f["title_count"] == 1
    assert f["description"] == "Shop" and f["description_count"] == 1
    assert f["robots"] == "noindex"
    assert f["canonical"] == "https://shop.example/pricing"
    assert f["headings"] == [{"level": 1, "text": "Hello world"}], f["headings"]
    assert [x["url"] for x in f["links"]] == ["https://shop.example/pricing", "https://other.example/x"]
    assert "Fake" not in f["text"] and "Body text." in f["text"]


def test_crawl_status_redirect_and_network_override_html_look():
    """A perfect saved HTML page is not called healthy when the crawl export says 301, 500 or timeout."""
    root, site = _workspace()
    try:
        for name, url in [("a.html", "https://shop.example/a"), ("b.html", "https://shop.example/b"), ("c.html", "https://shop.example/c"), ("ok.html", "https://shop.example/ok")]:
            with open(os.path.join(site, name), "w", encoding="utf-8") as f:
                f.write(_page(title=f"Title {name}", description=f"Description {name}", canonical=url))
        crawl = [
            {"url": "https://shop.example/a", "page_file": "a.html", "status": 301, "redirect_to": "/new", "error": ""},
            {"url": "https://shop.example/b", "page_file": "b.html", "status": 500, "error": ""},
            {"url": "https://shop.example/c", "page_file": "c.html", "status": None, "error": "timeout"},
            {"url": "https://shop.example/ok", "page_file": "ok.html", "status": 200, "error": ""},
        ]
        result = audit_site(crawl, site, {"site": "Test", "duplicate_min_words": 20, "duplicate_threshold": 0.8})
        by_url = {p["url"]: p for p in result["pages"]}
        assert by_url["https://shop.example/a"]["checked_html"] is False and by_url["https://shop.example/a"]["title"] is None
        types = lambda u: sorted(i["type"] for i in result["issues"] if i["url"] == u)
        assert types("https://shop.example/a") == ["redirect"], types("https://shop.example/a")
        assert types("https://shop.example/b") == ["http_5xx"], types("https://shop.example/b")
        assert types("https://shop.example/c") == ["network_error"], types("https://shop.example/c")
        assert types("https://shop.example/ok") == [], types("https://shop.example/ok")
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_duplicates_ignore_missing_titles_and_short_text():
    """Duplicate title and near-duplicate content are flagged; missing titles and short identical snippets are not."""
    root, site = _workspace()
    try:
        long_a = " ".join(f"a{i}" for i in range(45))
        long_b = " ".join(f"a{i}" for i in range(42)) + " changed1 changed2 changed3"
        other = " ".join(f"z{i}" for i in range(45))
        files = {
            "p1.html": _page(title="Guide", description="One", body=f"<h1>Guide</h1><p>{long_a}</p>"),
            "p2.html": _page(title="  guide ", description="Two", body=f"<h1>Guide</h1><p>{long_b}</p>"),
            "p3.html": _page(title="Other", description="Three", body=f"<h1>Other</h1><p>{other}</p>"),
            "p4.html": _page(title="", description="Four", body="<h1>Missing</h1><p>Short shared footer text</p>"),
            "p5.html": _page(title="   ", description="Five", body="<h1>Missing</h1><p>Short shared footer text</p>"),
        }
        for name, text in files.items():
            with open(os.path.join(site, name), "w", encoding="utf-8") as f:
                f.write(text)
        crawl = [{"url": f"https://shop.example/{name[:-5]}", "page_file": name, "status": 200, "error": ""} for name in files]
        result = audit_site(crawl, site, {"site": "Dup", "duplicate_min_words": 20, "duplicate_threshold": 0.8})
        found = {}
        for i in result["issues"]:
            found.setdefault(i["type"], []).append(i["url"])
        assert sorted(found.get("duplicate_title", [])) == ["https://shop.example/p1", "https://shop.example/p2"], found.get("duplicate_title")
        assert sorted(found.get("duplicate_content", [])) == ["https://shop.example/p1", "https://shop.example/p2"], found.get("duplicate_content")
        assert sorted(found.get("missing_title", [])) == ["https://shop.example/p4", "https://shop.example/p5"], found.get("missing_title")
        for url in ["https://shop.example/p4", "https://shop.example/p5"]:
            assert not any(i["type"] in {"duplicate_title", "duplicate_content"} and i["url"] == url for i in result["issues"])
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_link_analysis_broken_redirect_and_duplicate_links():
    """Internal/external counts, skipped anchors, duplicate links, broken targets and redirect targets are reported."""
    root, site = _workspace()
    try:
        body = '<h1>Home</h1><a href="/pricing">P</a><a href="/pricing?utm_source=x#plans">P2</a><a href="/old">Old</a><a href="/gone">Gone</a><a href="https://other.example/x">Ext</a><a href="#top">Top</a><a href="mailto:a@b.example">Mail</a>'
        with open(os.path.join(site, "home.html"), "w", encoding="utf-8") as f:
            f.write(_page(title="Home", description="Home", body=body))
        crawl = [
            {"url": "https://shop.example/", "page_file": "home.html", "status": 200, "error": ""},
            {"url": "https://shop.example/pricing", "page_file": "", "status": 200, "error": ""},
            {"url": "https://shop.example/old", "page_file": "", "status": 301, "redirect_to": "/new", "error": ""},
            {"url": "https://shop.example/gone", "page_file": "", "status": 404, "error": ""},
        ]
        result = audit_site(crawl, site, {"site": "Links", "duplicate_min_words": 20, "duplicate_threshold": 0.8})
        home_issues = [i["type"] for i in result["issues"] if i["url"] == "https://shop.example/"]
        assert "duplicate_internal_link" in home_issues and "broken_internal_link" in home_issues and "internal_link_to_redirect" in home_issues, home_issues
        home = next(p for p in result["pages"] if p["url"] == "https://shop.example/")
        assert home["link_counts"] == {"internal": 3, "external": 1, "duplicates": 1, "skipped": 2}, home["link_counts"]
        assert result["summary"]["link_counts"]["skipped"] == 2
    finally:
        shutil.rmtree(root, ignore_errors=True)


def test_end_to_end_outputs_are_deterministic_and_errors_logged():
    """main writes JSON/CSV/Markdown/log, reruns byte-identically, and a missing crawl returns 1 with a log line."""
    root, site = _workspace()
    try:
        with open(os.path.join(site, "a.html"), "w", encoding="utf-8") as f:
            f.write(_page(title="Alpha", description="", canonical="https://shop.example/a", body="<h1>Alpha</h1>"))
        crawl_path = os.path.join(root, "crawl.csv")
        _write_crawl(crawl_path, [
            {"url": "https://shop.example/a", "page_file": "a.html", "status": 200},
            {"url": "https://shop.example/broken", "status": 500},
        ])
        config_path = os.path.join(root, "config.json")
        with open(config_path, "w", encoding="utf-8") as f:
            json.dump({"site": "Mini", "duplicate_min_words": 20, "duplicate_threshold": 0.8}, f)
        out = os.path.join(root, "out")
        args = ["--crawl", crawl_path, "--site", site, "--config", config_path, "--out", out]
        assert main.main(args) == 0
        for name in ["audit.json", "issues.csv", "report.md", "audit.log"]:
            assert os.path.exists(os.path.join(out, name)), name
        with open(os.path.join(out, "audit.json"), encoding="utf-8") as f:
            audit = json.load(f)
        assert audit["schema"] == "skilltrail.seo-audit" and audit["version"] == 1 and audit["site"] == "Mini"
        assert audit["scope"].startswith("2 crawl rows and 1 saved HTML pages")
        assert [i["type"] for i in audit["issues"]][:2] == ["http_5xx", "missing_description"], audit["issues"]
        with open(os.path.join(out, "issues.csv"), encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f))
        assert [r["type"] for r in rows] == [i["type"] for i in audit["issues"]]
        with open(os.path.join(out, "report.md"), encoding="utf-8") as f:
            md = f.read()
        assert "not a full-site crawl" in md and "never inferred from saved HTML" in md and "https://shop.example/broken" in md
        first = {}
        for name in ["audit.json", "issues.csv", "report.md"]:
            with open(os.path.join(out, name), "rb") as f:
                first[name] = f.read()
        assert main.main(args) == 0
        for name, data in first.items():
            with open(os.path.join(out, name), "rb") as f:
                assert f.read() == data, f"{name} changed on rerun"
        assert main.main(["--crawl", os.path.join(root, "missing.csv"), "--site", site, "--config", config_path, "--out", out]) == 1
        with open(os.path.join(out, "audit.log"), encoding="utf-8") as f:
            log = f.read()
        assert "audit failed" in log and "crawl export not found" in log
    finally:
        shutil.rmtree(root, ignore_errors=True)
`;

const CONFIG = JSON.stringify({ site: "Brightleaf", duplicate_min_words: 20, duplicate_threshold: 0.8 }, null, 2) + "\n";

const README = String.raw`# SEO Crawl Audit

A Skilltrail project (Python Workspace, Module 6 — Web & Data Engineering).
Combines a local synthetic HTML corpus with an explicit crawl export and
writes a prioritised technical SEO report.

## Run it in the workspace

The project starts with three files to complete: \`seo/extract.py\`,
\`seo/audit.py\` and \`SYNTHESIS.md\`. Run "Run my tests" until the project's own
tests pass, then "Run main.py". Nothing is fetched from the internet and saved
HTML pages are only parsed as text (scripts are never executed).

On your own computer (after "Export (.zip)"):

    python -m venv .venv
    source .venv/bin/activate          # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    python -m pytest
    python main.py                     # data/crawl.csv + data/site -> outputs/
    python main.py --crawl data/crawl.csv --site data/site --config config.json --out outputs

Outputs: \`outputs/audit.json\`, \`outputs/issues.csv\`, \`outputs/report.md\` and
an appended \`outputs/audit.log\`. Exit code is 0 on success and 1 on error.

## Data and rules

- \`data/crawl.csv\` is the **explicit crawl export** (\`url,page_file,status,redirect_to,content_type,error\`). Statuses, redirects and network errors come only from this file — never from saved HTML.
  - A row with a status and no error is an HTTP observation (200, 301, 404, 500...).
  - A row with no status and an error (for example \`timeout\`) is a network error.
  - \`page_file\` is an optional saved HTML filename in \`data/site/\`; a saved file for a non-200 row is not trusted for metadata.
- \`data/site/*.html\` are local saved pages, parsed with \`html.parser\`. Only 200 rows with a saved file contribute metadata, headings, canonical, robots, links and duplicate checks.
- \`config.json\`: \`site\` name, \`duplicate_min_words\` (short snippets are ignored for near-duplicates), \`duplicate_threshold\` (Jaccard over 3-word shingles).

## What to implement

### \`seo/extract.py\`

\`parse_page(html_text, base_url)\` returns observable facts only:
title, description, robots, canonical, headings, links and visible text.
Ignore script/style/template/noscript content and comments. Resolve canonical
and links with \`urllib.parse.urljoin\`; collapse whitespace.

### \`seo/audit.py\`

\`audit_site(crawl_rows, site_dir, config)\` returns \`{site, scope, pages, issues, summary}\`:

- validate config and crawl rows; reject invalid URLs/status, duplicates and unsafe \`page_file\` names;
- status issues from the crawl export only (\`network_error\`, \`http_5xx\`, \`http_4xx\`, \`redirect\`);
- for 200 pages with saved HTML: missing/duplicate title and description, heading checks (missing/multiple h1, skipped levels), canonical checks, noindex, link analysis (internal/external/duplicates/skipped, broken links to crawl targets with status >= 400 or network error, links to redirects), and duplicate findings (non-empty titles/descriptions; content near-duplicates only above \`duplicate_min_words\` and \`duplicate_threshold\`);
- each issue: \`{severity, type, url, evidence, recommendation}\` with severity high/medium/low. Unknown link targets are not assumed broken.

## Files

- \`main.py\`, \`seo/crawl.py\`, \`seo/report.py\` — given: CLI/logging, explicit crawl loader, deterministic JSON/CSV/Markdown writer.
- \`seo/extract.py\`, \`seo/audit.py\` — to write (model versions are shown in the workspace after the self-assessment).
- \`tests/test_audit.py\` — the project's own tests on hand-made HTML/crawl rows.
- \`data/crawl.csv\`, \`data/site/*.html\`, \`config.json\` — synthetic Brightleaf corpus (fictional).
- \`SYNTHESIS.md\` — your short prioritised recommendations and stated limits.

## Limits

This audit covers only the supplied rows and saved pages. It is **not a full-site crawl** and cannot prove rankings, traffic, conversions, current HTTP status (outside the supplied export) or anything about pages that were not supplied. Extending it locally to a real crawler is outside this project; never point a crawler at a site you do not own or have permission to test.
`;

const SYNTHESIS_TODO = String.raw`# Brightleaf — SEO audit synthesis

Write a short prioritised synthesis (5–10 lines) for a non-technical shop owner:

1. Which high-priority issues come first and why?
2. Which medium/low issues are quick fixes?
3. What does this audit NOT prove (scope, full crawl, rankings, HTTP statuses)?
4. One concrete next action for next week.
`;

const MODEL = [
  "The Brightleaf fixture is a local sample: 9 explicit crawl rows and 6 saved HTML pages. The most urgent items come from the crawl export — the 500 on /server-error, the timeout on /status and the internal link from the homepage to the 404 /missing-page. They block visitors or crawlers before any metadata matters.",
  "Next: the duplicate guide copy repeats the same title and near-identical body while its canonical points to /guide/seo-basics; consolidate with one redirect/canonical and update internal links. Fix missing titles/descriptions, the missing h1 on /contact, the skipped heading level on /pricing and the 301 link to /guide/old; then review the noindex on /contact with the owner.",
  "Design choices: HTTP status, redirects and network errors are read only from data/crawl.csv; saved HTML only supplies observable markup facts (never executed). Link targets are checked only against supplied crawl rows, so unknown URLs are not called broken. Duplicate content uses 3-word shingles with a minimum length and Jaccard threshold, and short snippets or missing titles are ignored. Outputs are sorted and timestamp-free, so reruns are reproducible and tests use hand-made fixtures.",
  "Limits: this is not a full crawl and says nothing about rankings, traffic, conversions, live status outside the export, JavaScript-rendered content or pages not supplied. The saved HTML may be stale; a production audit would need an authorised crawler and explicit scope.",
];

export const SEO_CRAWL_AUDIT_TEMPLATE = {
  id: "seo-crawl-audit",
  label: "Project 5 — SEO Crawl Audit",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN_SOURCE,
    "seo/__init__.py": "",
    "seo/crawl.py": CRAWL_SOURCE,
    "seo/extract.py": EXTRACT_TODO,
    "seo/audit.py": AUDIT_TODO,
    "seo/report.py": REPORT_SOURCE,
    "tests/test_audit.py": TESTS,
    "config.json": CONFIG,
    "README.md": README.replaceAll("\\`", "`"),
    "SYNTHESIS.md": SYNTHESIS_TODO,
    "requirements.txt": "pytest>=8\n",
  },
  dataFiles: {
    "data/crawl.csv": "datasets/seo/crawl.csv",
    "data/site/home.html": "datasets/seo/site/home.html",
    "data/site/pricing.html": "datasets/seo/site/pricing.html",
    "data/site/guide-seo.html": "datasets/seo/site/guide-seo.html",
    "data/site/guide-copy.html": "datasets/seo/site/guide-copy.html",
    "data/site/old-guide.html": "datasets/seo/site/old-guide.html",
    "data/site/contact.html": "datasets/seo/site/contact.html",
  },
  modelFiles: { "seo/extract.py": EXTRACT_MODEL, "seo/audit.py": AUDIT_MODEL },
  grid: [
    "HTTP statuses, redirects and network errors come only from the explicit crawl export, never inferred from saved HTML.",
    "Only the supplied crawl rows and saved HTML pages are covered; the report states it is not a full crawl and claims no rankings or traffic.",
    "Saved HTML is parsed with html.parser as text; scripts and templates are ignored and never executed.",
    "Metadata, headings, canonical and robots facts are extracted and validated before creating issues.",
    "Link analysis separates internal/external, counts duplicates and skips, and flags broken or redirecting internal targets using the crawl fixture.",
    "Duplicate findings ignore missing/blank values and short snippets, use a stated similarity rule and report evidence.",
    "Issues are prioritised, traceable to URL/evidence, and written deterministically to JSON, CSV and Markdown.",
    "The README and synthesis state how to run locally, the project tests use hand-made data, and limits are explicit.",
  ],
  model: MODEL,
};
