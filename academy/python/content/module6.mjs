// Module 6 — Web & Data Engineering (FORGE 6).
//
// URLs and saved HTML, simulated HTTP/API behaviour, SQLite and a small
// extract-transform-validate-load pipeline. Everything runs on local
// synthetic fixtures and injected transports: no live network, no real API
// key, no real-site crawl, and saved HTML is only parsed, never executed.

export const MODULE6 = {
  id: "web-data",
  title: "Web & Data Engineering",
  summary: "Normalise URLs and saved HTML, reason about HTTP and API responses on simulated transports, query SQLite with parameters, and build a small idempotent data pipeline that exports trustworthy files.",
  recap: "On mobile: HTTP requests; APIs, JSON and scraping; Python and HTTP APIs; SQL from Python. Here: recorded responses and injected transports, saved HTML pages parsed with the standard library, SQLite schemas and queries, and Projects 5 and 6 — an SEO crawl audit and an API data pipeline, both on local synthetic fixtures and with no live network.",
  requires: [],
  exercises: [
    {
      id: "py6.normalize-url",
      version: 1,
      kind: "function",
      title: "Canonical URLs for deduplication",
      mobile: ["py-12", "py-regex-1"],
      concepts: ["urls-and-tracking-parameters", "regular-expressions", "data-validation"],
      goal: "Write canonical_url(url) so the same page reached through tracking links, default ports, fragments or reordered parameters gets one stable key — and refuse what is not an http(s) URL.",
      instructions: [
        "Write canonical_url(url) returning a canonical http(s) URL string. Strip surrounding spaces; refuse (ValueError quoting the original text) a non-string, empty text, whitespace inside, a scheme other than http/https, a missing host, credentials (user:password@), or an invalid port.",
        "Lowercase the scheme and host, drop default ports (80 for http, 443 for https), keep a non-default port, use \"/\" when the path is empty, and drop the fragment. Normalise percent-encoding: decode unreserved characters (A-Z a-z 0-9 - . _ ~) and uppercase the hex digits of the others; keep the path's case.",
        "In the query, drop tracking parameters case-insensitively (utm_* and gclid, fbclid, mc_cid, mc_eid, msclkid), keep blank values and duplicates, sort pairs by (key, value), and encode them with urlencode. Keep all other parameters.",
      ],
      starter: String.raw`from urllib.parse import parse_qsl, urlencode, urlsplit


def canonical_url(url):
    ...


print(canonical_url(" HTTPS://Example.COM:443/Path/?utm_source=x&b=2&a=1#top "))
`,
      solution: String.raw`import re
from urllib.parse import parse_qsl, urlencode, urlsplit

TRACKING = {"gclid", "fbclid", "mc_cid", "mc_eid", "msclkid"}
UNRESERVED = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
HEX = set("0123456789abcdefABCDEF")


def _normalise_percent(text):
    out, i = [], 0
    while i < len(text):
        if text[i] == "%" and i + 2 < len(text) and text[i + 1] in HEX and text[i + 2] in HEX:
            code = int(text[i + 1:i + 3], 16)
            ch = chr(code)
            out.append(ch if ch in UNRESERVED else "%" + text[i + 1:i + 3].upper())
            i += 3
        else:
            out.append(text[i])
            i += 1
    return "".join(out)


def canonical_url(url):
    if not isinstance(url, str) or not url.strip() or re.search(r"\s", url.strip()):
        raise ValueError(f"not a valid URL: {url!r}")
    raw = url.strip()
    try:
        parts = urlsplit(raw)
        port = parts.port
    except ValueError:
        raise ValueError(f"not a valid URL: {url!r}") from None
    scheme = parts.scheme.lower()
    host = parts.hostname
    if scheme not in {"http", "https"} or not host or parts.username is not None or parts.password is not None:
        raise ValueError(f"not a valid URL: {url!r}")
    host = host.lower()
    if ":" in host:
        host = "[" + host + "]"
    default = 80 if scheme == "http" else 443
    netloc = host + (f":{port}" if port is not None and port != default else "")
    path = _normalise_percent(parts.path or "/")
    pairs = []
    for key, value in parse_qsl(parts.query, keep_blank_values=True):
        low = key.lower()
        if low.startswith("utm_") or low in TRACKING:
            continue
        pairs.append((key, value))
    pairs.sort()
    query = urlencode(pairs)
    return f"{scheme}://{netloc}{path}" + (f"?{query}" if pairs else "")


print(canonical_url(" HTTPS://Example.COM:443/Path/?utm_source=x&b=2&a=1#top "))
`,
      tests: String.raw`import random as _random

def test_examples():
    """Scheme, host, default port, tracking parameters, query order and fragment are normalised."""
    assert canonical_url(" HTTPS://Example.COM:443/Path/?utm_source=x&b=2&a=1#top ") == "https://example.com/Path/?a=1&b=2"
    assert canonical_url("http://Example.com:80") == "http://example.com/"
    assert canonical_url("https://example.com:8443/a?flag=&UTM_Medium=CPC&fbclid=z") == "https://example.com:8443/a?flag="
    assert canonical_url("https://example.com/a?x=1&x=2") == "https://example.com/a?x=1&x=2"

def test_encoding():
    """Unreserved percent escapes are decoded, reserved ones upper-cased, and query values re-encoded."""
    assert canonical_url("https://example.com/a%7eb/%2f?q=hello%20world&x=%2f") == "https://example.com/a~b/%2F?q=hello+world&x=%2F"
    assert canonical_url("https://example.com/caf%C3%A9") == "https://example.com/caf%C3%A9"

def test_invalid():
    """Non-http(s), hostless, credential, bad-port, whitespace and non-string inputs raise ValueError quoting the input."""
    for bad in ["", "example.com/x", "ftp://example.com/x", "https:///path", "https://user:pass@example.com/x", "https://example.com:abc/x", "https://example.com/a b", "mailto:ana@example.com", None, 12]:
        try:
            canonical_url(bad)
        except ValueError as e:
            assert repr(bad) in str(e), f"message should quote {bad!r}: {e}"
        else:
            raise AssertionError(f"{bad!r} was accepted")

def test_random_urls():
    """Random URLs (different at every test run) are idempotent and keep only sorted non-tracking parameters."""
    rnd = _random.Random(SEED)
    for _ in range(40):
        host = f"Shop{rnd.randint(1, 9)}.Example"
        path = "/" + "".join(rnd.choice("abcXYZ-._~%2f") for _ in range(6))
        keys = ["utm_source", "b", "a", "gclid", "z"]
        query = "&".join(f"{k}={rnd.randint(0, 9)}" for k in rnd.sample(keys, 4))
        url = f"HTTPS://{host}:443{path}?{query}#frag"
        got = canonical_url(url)
        assert got == canonical_url(got), got
        assert got.startswith("https://" + host.lower() + "/") and "#" not in got and "utm_" not in got and "gclid" not in got
        if "?" in got:
            pairs = got.split("?", 1)[1].split("&")
            assert pairs == sorted(pairs), pairs
`,
      wrong: [
        String.raw`from urllib.parse import parse_qsl, urlencode, urlsplit

def canonical_url(url):
    raw = url.strip()
    p = urlsplit(raw)
    if p.scheme.lower() not in {"http", "https"} or not p.hostname:
        raise ValueError(f"not a valid URL: {url!r}")
    return urlencode(parse_qsl(p.query))


print(canonical_url(" HTTPS://Example.COM:443/Path/?utm_source=x&b=2&a=1#top "))
`,
        String.raw`from urllib.parse import parse_qsl, urlencode, urlsplit

def canonical_url(url):
    raw = url.strip()
    try:
        p = urlsplit(raw)
        port = p.port
    except ValueError:
        raise ValueError(f"not a valid URL: {url!r}") from None
    if p.scheme.lower() not in {"http", "https"} or not p.hostname:
        raise ValueError(f"not a valid URL: {url!r}")
    netloc = p.hostname.lower() + (f":{port}" if port else "")
    pairs = sorted((k, v) for k, v in parse_qsl(p.query, keep_blank_values=True) if not k.lower().startswith("utm_"))
    return f"{p.scheme.lower()}://{netloc}{p.path or '/'}" + ("?" + urlencode(pairs) if pairs else "")


print(canonical_url(" HTTPS://Example.COM:443/Path/?utm_source=x&b=2&a=1#top "))
`,
      ],
      hints: [
        "urlsplit gives scheme, hostname, port, path, query and fragment. Catch the ValueError raised by parts.port.",
        "Check username/password, scheme and hostname; rebuild the netloc yourself instead of reusing parts.netloc so case and default ports are controlled.",
        "parse_qsl(query, keep_blank_values=True) gives pairs; filter tracking keys, sort the pairs, then urlencode(pairs). Normalise percent escapes before rebuilding the path.",
      ],
      docs: [
        ["urllib.parse.urlsplit(url)", "Splits a URL into scheme, netloc, path, query and fragment; .hostname and .port validate and normalise the host and port."],
        ["Tracking parameters", "utm_* and click identifiers describe how a visitor arrived, not which page they reached: removing them lets the same page deduplicate to one key."],
        ["Percent-encoding", "%7E and ~ are the same unreserved character; %2f is a reserved slash in a path and must stay encoded (in uppercase)."],
      ],
      takeaway: "Deduplication starts with a canonical key whose rules are explicit and tested.",
      skill: "python.urls-and-tracking-parameters.write",
      objectives: { test_invalid: "python.data-validation.write" },
    },
    {
      id: "py6.link-map",
      version: 1,
      kind: "function",
      title: "Inventory links in a saved HTML page",
      mobile: ["py-web-1"],
      concepts: ["web-scraping", "urls-and-tracking-parameters", "data-validation"],
      goal: "Parse local HTML with html.parser (never executing it) and return internal, external and duplicate links with a count of skipped anchors.",
      instructions: [
        "Write link_inventory(html_text, base_url) returning {\"internal\": [...], \"external\": [...], \"duplicates\": [...], \"skipped\": n}. Use html.parser.HTMLParser; only <a href=\"...\"> anchors count.",
        "Skip an anchor (and increment skipped) when href is missing or blank, when it starts with \"#\" (same-page fragment), or when the resolved URL is not http(s) (mailto:, tel:, javascript:, data:). Resolve other relative links with urljoin(base_url, href) and strip surrounding spaces.",
        "For the kept links, normalise like a canonical link: lowercase scheme and host, drop default ports, drop the fragment, drop tracking parameters (utm_*, gclid, fbclid), sort the remaining query pairs, and use \"/\" for an empty path. The scheme and path case otherwise stay as written.",
        "internal contains sorted distinct links on the base URL's host; external contains sorted distinct links on other hosts; duplicates contains sorted links (internal or external) that appeared more than once in the anchors; skipped is the number of skipped anchors.",
      ],
      starter: String.raw`from html.parser import HTMLParser
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit


class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []

    def handle_starttag(self, tag, attrs):
        ...


def link_inventory(html_text, base_url):
    ...


SAMPLE = '<a href="/pricing">P</a> <a href="#top">Top</a> <a href="mailto:hi@shop.example">Mail</a>'
print(link_inventory(SAMPLE, "https://shop.example/guide/"))
`,
      solution: String.raw`from html.parser import HTMLParser
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit

TRACKING = {"gclid", "fbclid"}


class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() != "a":
            return
        attrs = {k.lower(): v for k, v in attrs}
        self.hrefs.append(attrs.get("href"))


def _canonical_link(url):
    parts = urlsplit(url)
    scheme = parts.scheme.lower()
    host = (parts.hostname or "").lower()
    if scheme not in {"http", "https"} or not host:
        return None
    if ":" in host:
        host = "[" + host + "]"
    try:
        port = parts.port
    except ValueError:
        return None
    if port is not None and port != (80 if scheme == "http" else 443):
        host += f":{port}"
    path = parts.path or "/"
    pairs = []
    for key, value in parse_qsl(parts.query, keep_blank_values=True):
        low = key.lower()
        if low.startswith("utm_") or low in TRACKING:
            continue
        pairs.append((key, value))
    pairs.sort()
    query = urlencode(pairs)
    return f"{scheme}://{host}{path}" + (f"?{query}" if pairs else "")


def link_inventory(html_text, base_url):
    parser = LinkParser()
    parser.feed(html_text or "")
    base = _canonical_link(base_url)
    base_host = urlsplit(base).hostname if base else (urlsplit(base_url).hostname or "").lower()
    counts = {}
    skipped = 0
    for href in parser.hrefs:
        raw = (href or "").strip()
        if not raw or raw.startswith("#"):
            skipped += 1
            continue
        resolved = urljoin(base_url, raw)
        scheme = urlsplit(resolved).scheme.lower()
        if scheme not in {"http", "https"}:
            skipped += 1
            continue
        link = _canonical_link(resolved)
        if link is None:
            skipped += 1
            continue
        counts[link] = counts.get(link, 0) + 1
    links = list(counts)
    return {
        "internal": sorted(x for x in links if urlsplit(x).hostname == base_host),
        "external": sorted(x for x in links if urlsplit(x).hostname != base_host),
        "duplicates": sorted(x for x, n in counts.items() if n > 1),
        "skipped": skipped,
    }


SAMPLE = '<a href="/pricing">P</a> <a href="#top">Top</a> <a href="mailto:hi@shop.example">Mail</a>'
print(link_inventory(SAMPLE, "https://shop.example/guide/"))
`,
      tests: String.raw`import random as _random

def test_examples():
    """Relative, absolute, protocol-relative, fragment, mailto and missing anchors are classified and normalised."""
    html = """
      <a href="/pricing">Pricing</a>
      <a href="pricing?utm_source=x&amp;b=2&amp;a=1#plans">Plans</a>
      <a href="/pricing?b=2&amp;a=1">Same pricing</a>
      <a href="https://shop.example/pricing">Absolute</a>
      <a href="//cdn.example/lib">CDN</a>
      <a href="#top">Top</a>
      <a href="mailto:hi@shop.example">Mail</a>
      <a href="javascript:void(0)">JS</a>
      <a>No href</a>
    """
    got = link_inventory(html, "https://shop.example/guide/")
    assert got == {
        "internal": ["https://shop.example/guide/pricing?a=1&b=2", "https://shop.example/pricing", "https://shop.example/pricing?a=1&b=2"],
        "external": ["https://cdn.example/lib"],
        "duplicates": ["https://shop.example/pricing"],
        "skipped": 4,
    }, got

def test_ignores_scripts_and_non_anchor_attributes():
    """Only real anchor hrefs count: script text, data-href, img/src and comments are ignored."""
    html = """<!-- <a href="/commented">x</a> -->
      <script>const x = '<a href="/from-script">fake</a>';</script>
      <div data-href="/not-a-link"><img src="/image.png" alt=""></div>
      <A HREF=" https://Shop.Example:443/A?utm_medium=cpc#frag ">Upper</A>
    """
    got = link_inventory(html, "https://shop.example/")
    assert got == {"internal": ["https://shop.example/A"], "external": [], "duplicates": [], "skipped": 0}, got

def test_base_path_and_skipped_count():
    """A relative link resolves against the page's folder; blank hrefs and same-page fragments are skipped."""
    html = '<a href="sub/page">Sub</a><a href=" /root ">Root</a><a href="">Empty</a><a href="   ">Spaces</a><a href="#x">Frag</a><a href="tel:+331234">Tel</a>'
    got = link_inventory(html, "https://shop.example/guide/index.html")
    assert got["internal"] == ["https://shop.example/guide/sub/page", "https://shop.example/root"], got
    assert got["skipped"] == 4 and got["external"] == [] and got["duplicates"] == []

def test_random_links():
    """Random anchors (different at every test run): every kept link is classified once, duplicates counted, skipped counted."""
    rnd = _random.Random(SEED)
    internal, external, counts, skipped = [], [], {}, 0
    parts = []
    for i in range(30):
        kind = rnd.choice(["internal", "internal", "external", "fragment", "mail"])
        if kind == "internal":
            url = f"/p{i % 4}"
            parts.append(f'<a href="{url}">x</a>')
            full = "https://shop.example" + url
            counts[full] = counts.get(full, 0) + 1
        elif kind == "external":
            url = f"https://other{rnd.randint(0, 2)}.example/x"
            parts.append(f'<a href="{url}">x</a>')
            counts[url] = counts.get(url, 0) + 1
        elif kind == "fragment":
            parts.append('<a href="#top">x</a>')
            skipped += 1
        else:
            parts.append('<a href="mailto:a@b.example">x</a>')
            skipped += 1
    got = link_inventory(" ".join(parts), "https://shop.example/")
    exp_internal = sorted(u for u in counts if "shop.example" in u)
    exp_external = sorted(u for u in counts if "shop.example" not in u)
    assert got["internal"] == exp_internal and got["external"] == exp_external
    assert got["duplicates"] == sorted(u for u, n in counts.items() if n > 1)
    assert got["skipped"] == skipped
`,
      wrong: [
        String.raw`import re
from urllib.parse import urljoin

def link_inventory(html_text, base_url):
    links = re.findall(r'href="([^"]+)"', html_text, flags=re.I)
    full = sorted(set(urljoin(base_url, x) for x in links if not x.startswith("#") and not x.startswith("mailto:")))
    host = base_url.split("/")[2]
    return {"internal": [x for x in full if host in x], "external": [x for x in full if host not in x], "duplicates": [], "skipped": 0}


SAMPLE = '<a href="/pricing">P</a> <a href="#top">Top</a> <a href="mailto:hi@shop.example">Mail</a>'
print(link_inventory(SAMPLE, "https://shop.example/guide/"))
`,
        String.raw`from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit

class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            d = dict(attrs)
            if d.get("href"):
                self.links.append(d["href"])

def link_inventory(html_text, base_url):
    p = P(); p.feed(html_text)
    links = sorted(set(urljoin(base_url, x) for x in p.links))
    host = urlsplit(base_url).hostname
    return {"internal": [x for x in links if urlsplit(x).hostname == host], "external": [x for x in links if urlsplit(x).hostname != host], "duplicates": [], "skipped": 0}


SAMPLE = '<a href="/pricing">P</a> <a href="#top">Top</a> <a href="mailto:hi@shop.example">Mail</a>'
print(link_inventory(SAMPLE, "https://shop.example/guide/"))
`,
      ],
      hints: [
        "Subclass HTMLParser and append attrs' href when the lower-cased tag is a; convert attrs to a dict with lower-cased keys.",
        "For each anchor: count skipped when href is missing/blank, starts with #, or resolves to a non-http(s) scheme. Resolve with urljoin(base_url, href).",
        "Build one _canonical_link helper: lowercase host/scheme, strip default ports/fragment/tracking params, sort query pairs. Compare each link's urlsplit(...).hostname with the base host to split internal and external.",
      ],
      docs: [
        ["html.parser.HTMLParser", "Standard-library event parser: handle_starttag(tag, attrs) receives lower-cased tags and attribute pairs; it does not run scripts or load resources."],
        ["urllib.parse.urljoin(base, url)", "Resolves relative links ('pricing', '/pricing', '//cdn.example/x') against a base page URL."],
        ["Link inventory", "Deduplicating normalised links separates internal pages, external domains and repeated links; skipped anchors are reported, not hidden."],
      ],
      takeaway: "A link audit works on saved markup as data, resolves links explicitly and counts what it skipped.",
      skill: "python.web-scraping.write",
      objectives: { test_ignores_scripts_and_non_anchor_attributes: "python.web-scraping.write" },
    },
    {
      id: "py6.seo-page",
      version: 1,
      kind: "function",
      project: "seo-crawl-audit",
      title: "Observable SEO facts from saved HTML",
      mobile: ["py-web-1"],
      concepts: ["web-scraping", "seo-technical-audit", "data-validation"],
      goal: "Extract title, meta description, robots, canonical and heading levels from a saved HTML page — ignoring scripts, styles and templates, and never pretending to know HTTP status.",
      instructions: [
        "Write page_facts(html_text, base_url) using html.parser.HTMLParser. Return {\"title\", \"title_count\", \"description\", \"description_count\", \"robots\", \"canonical\", \"headings\"}.",
        "title: first non-empty <title> text with whitespace collapsed, else None; title_count: number of <title> tags. description: first non-empty content of <meta name=\"description\"> (name matched case-insensitively), collapsed, else None; description_count: number of such meta tags. Missing/empty values become None; counts still count the tags.",
        "robots: first non-empty <meta name=\"robots\"> content, lowercased and whitespace-collapsed, else \"\". canonical: first non-empty href of a <link> whose rel tokens include canonical (case-insensitive), resolved with urljoin(base_url, href), else None.",
        "headings: list of heading levels 1..6 in document order (e.g. [1, 2, 2, 3]). Ignore everything inside <script>, <style>, <template> and <noscript>; comments are ignored automatically.",
      ],
      starter: String.raw`from html.parser import HTMLParser
from urllib.parse import urljoin


class FactsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.titles = []
        self.descriptions = []
        self.robots = []
        self.canonicals = []
        self.headings = []

    def handle_starttag(self, tag, attrs):
        ...

    def handle_endtag(self, tag):
        ...

    def handle_data(self, data):
        ...


def page_facts(html_text, base_url):
    ...


HTML = '<html><head><title>A &amp; B</title><meta name="description" content="Shop"></head><body><h1>Hi</h1></body></html>'
print(page_facts(HTML, "https://shop.example/"))
`,
      solution: String.raw`from html.parser import HTMLParser
from urllib.parse import urljoin

IGNORED = {"script", "style", "template", "noscript"}


def _clean(text):
    return " ".join((text or "").split())


class FactsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = {"title": [], "description": [], "robots": [], "canonical": []}
        self.headings = []
        self.ignore = 0
        self.current = None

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
        if tag == "title":
            self.tags["title"].append([])
            self.current = ("title", len(self.tags["title"]) - 1)
        elif tag == "meta":
            name = (attrs.get("name") or "").strip().lower()
            if name in {"description", "robots"}:
                self.tags[name].append(attrs.get("content") or "")
        elif tag == "link":
            rels = (attrs.get("rel") or "").lower().split()
            if "canonical" in rels:
                self.tags["canonical"].append((attrs.get("href") or "").strip())
        elif len(tag) == 2 and tag[0] == "h" and tag[1] in "123456":
            self.headings.append(int(tag[1]))

    def handle_endtag(self, tag):
        tag = tag.lower()
        if self.ignore:
            if tag in IGNORED:
                self.ignore = max(0, self.ignore - 1)
            return
        if tag == "title" and self.current and self.current[0] == "title":
            self.current = None

    def handle_data(self, data):
        if self.ignore or not self.current:
            return
        kind, index = self.current
        if kind == "title":
            self.tags["title"][index].append(data)


def page_facts(html_text, base_url):
    p = FactsParser()
    p.feed(html_text or "")
    titles = [_clean("".join(parts)) for parts in p.tags["title"]]
    descriptions = [_clean(x) for x in p.tags["description"]]
    robots = [_clean(x).lower() for x in p.tags["robots"]]
    canonical = next((urljoin(base_url, x) for x in p.tags["canonical"] if x), None)
    return {
        "title": next((x for x in titles if x), None),
        "title_count": len(titles),
        "description": next((x for x in descriptions if x), None),
        "description_count": len(descriptions),
        "robots": next((x for x in robots if x), ""),
        "canonical": canonical,
        "headings": p.headings,
    }


HTML = '<html><head><title>A &amp; B</title><meta name="description" content="Shop"></head><body><h1>Hi</h1></body></html>'
print(page_facts(HTML, "https://shop.example/"))
`,
      tests: String.raw`import random as _random

def test_examples():
    """Entities, uppercase tags, relative canonical and heading order are read."""
    html = """<html><head>
      <TITLE>  Brightleaf &amp; Co  </TITLE>
      <META NAME="Description" CONTENT="  Practical   analytics  ">
      <meta name="ROBOTS" content=" NoIndex, Follow ">
      <link rel="alternate canonical" href="/pricing">
      </head><body><h1>Welcome</h1><h2>Why</h2><h3>How</h3></body></html>"""
    assert page_facts(html, "https://shop.example/guide/") == {
        "title": "Brightleaf & Co", "title_count": 1,
        "description": "Practical analytics", "description_count": 1,
        "robots": "noindex, follow",
        "canonical": "https://shop.example/pricing",
        "headings": [1, 2, 3],
    }

def test_missing_and_duplicates():
    """Missing facts are None or empty; duplicate tags are counted and the first non-empty value is used."""
    html = '<html><head><title></title><title> Second  Title </title><meta name="description" content=""><meta name="description" content="Real"><meta name="description" content="Later"></head><body><h2>No h1</h2></body></html>'
    got = page_facts(html, "https://shop.example/")
    assert got == {
        "title": "Second Title", "title_count": 2,
        "description": "Real", "description_count": 3,
        "robots": "", "canonical": None, "headings": [2],
    }, got
    empty = page_facts("<html><head></head><body></body></html>", "https://shop.example/")
    assert empty["title"] is None and empty["description"] is None and empty["canonical"] is None and empty["headings"] == []

def test_ignores_script_style_template_and_comments():
    """Fake tags inside script/style/template/noscript and HTML comments never become facts or headings."""
    html = """<html><head><title>Real</title>
      <script>const s = '<title>Fake</title><h1>Fake</h1><meta name="description" content="bad">';</script>
      <style>/* <h1>Fake</h1> */</style>
      <template><title>Template title</title><h1>Template h1</h1></template>
      <!-- <meta name="description" content="commented"> -->
      </head><body><noscript><h1>No JS</h1></noscript><h1>Real heading</h1></body></html>"""
    got = page_facts(html, "https://shop.example/")
    assert got == {
        "title": "Real", "title_count": 1,
        "description": None, "description_count": 0,
        "robots": "", "canonical": None, "headings": [1],
    }, got

def test_random_pages():
    """Random pages (different at every test run) keep the expected metadata and heading sequence."""
    rnd = _random.Random(SEED)
    for _ in range(25):
        levels = [rnd.choice([1, 1, 2, 2, 3]) for _ in range(rnd.randint(1, 8))]
        title = f" Page {rnd.randint(1, 999)} "
        desc = f" Description {rnd.randint(1, 999)} "
        html = f'<html><head><title>{title}</title><meta name="description" content="{desc}"></head><body>' + "".join(f"<h{l}>x</h{l}>" for l in levels) + "</body></html>"
        got = page_facts(html, "https://shop.example/")
        assert got["title"] == title.strip() and got["description"] == desc.strip()
        assert got["title_count"] == 1 and got["description_count"] == 1 and got["headings"] == levels
`,
      wrong: [
        String.raw`import re
from urllib.parse import urljoin

def page_facts(html_text, base_url):
    def find(pattern, flags=0):
        m = re.search(pattern, html_text, flags)
        return m.group(1).strip() if m else None
    title = find(r"<title[^>]*>(.*?)</title>", re.S | re.I)
    desc = find(r'<meta[^>]*name=["\']description["\'][^>]*content=["\']([^"\']*)', re.I)
    canon = find(r'<link[^>]*rel=["\']canonical["\'][^>]*href=["\']([^"\']+)', re.I)
    levels = [int(x) for x in re.findall(r"<h([1-6])\b", html_text, re.I)]
    return {"title": title, "title_count": 1 if title else 0, "description": desc, "description_count": 1 if desc else 0, "robots": "", "canonical": urljoin(base_url, canon) if canon else None, "headings": levels}


HTML = '<html><head><title>A &amp; B</title><meta name="description" content="Shop"></head><body><h1>Hi</h1></body></html>'
print(page_facts(HTML, "https://shop.example/"))
`,
        String.raw`from html.parser import HTMLParser
from urllib.parse import urljoin

class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.d = {"title": [], "description": [], "robots": [], "canonical": []}
        self.h = []
    def handle_starttag(self, tag, attrs):
        a = {k.lower(): v for k, v in attrs}
        if tag == "title": self.d["title"].append("")
        elif tag == "meta" and a.get("name") == "description": self.d["description"].append("")
        elif tag == "link" and "canonical" in (a.get("rel") or ""): self.d["canonical"].append("")
        elif tag in {"h1","h2","h3","h4","h5","h6"}: self.h.append(int(tag[1]))
    def handle_data(self, data):
        if self.d["title"]: self.d["title"][-1] += data

def page_facts(html_text, base_url):
    p = P(); p.feed(html_text)
    t = p.d["title"]
    return {"title": (t[0].strip() or None) if t else None, "title_count": len(t), "description": p.d["description"][0] if p.d["description"] else None, "description_count": len(p.d["description"]), "robots": "", "canonical": None, "headings": p.h}


HTML = '<html><head><title>A &amp; B</title><meta name="description" content="Shop"></head><body><h1>Hi</h1></body></html>'
print(page_facts(HTML, "https://shop.example/"))
`,
      ],
      hints: [
        "Keep counters/lists for each tag in handle_starttag; ignore everything while inside script/style/template/noscript.",
        "For <title>, collect character data between start and end tags, then collapse whitespace and take the first non-empty. Meta content and canonical href are attributes, read directly.",
        "Heading tags are h1..h6: append the level in handle_starttag. Canonical uses urljoin(base_url, href) only for the first non-empty canonical href.",
      ],
      docs: [
        ["Saved HTML facts", "Markup tells what the page says (title, description, headings, canonical, robots). It says nothing reliable about HTTP status, redirects or accessibility."],
        ["HTML entities and whitespace", "HTMLParser decodes &amp; in text; collapsing whitespace prevents cosmetic differences from looking like different titles."],
        ["Canonical link", "rel=\"canonical\" names the preferred URL for duplicate content; it is a hint for search engines, not a redirect and not an HTTP status."],
      ],
      takeaway: "Extract only observable facts: a saved HTML page cannot tell you its HTTP status or whether it ranks.",
      skill: "python.seo-technical-audit.write",
      objectives: { test_ignores_script_style_template_and_comments: "python.web-scraping.write", test_missing_and_duplicates: "python.data-validation.write" },
    },
    {
      id: "py6.seo-duplicates",
      version: 1,
      kind: "function",
      project: "seo-crawl-audit",
      title: "Duplicate titles, descriptions and near-duplicate content",
      mobile: ["py-web-1"],
      concepts: ["seo-technical-audit", "web-scraping", "data-validation"],
      goal: "Group pages with duplicate non-empty titles/descriptions, and detect near-duplicate content using word shingles — without flagging missing titles or short boilerplate.",
      instructions: [
        "Write duplicate_findings(pages, min_words=20, threshold=0.8). pages is a list of dictionaries with url plus optional title, description and text. Return {\"titles\": [...], \"descriptions\": [...], \"content\": [...]}, where each value is a list of groups (groups are sorted lists of URLs with at least 2 pages, and groups are sorted by their first URL).",
        "Titles: normalise with whitespace collapsed and casefold; group URLs sharing the same non-empty normalised title. Descriptions: same rule for non-empty descriptions. Missing, blank, None or whitespace-only values are never grouped.",
        "Content: tokenise text into lowercase letter/digit words (re.findall(r\"[^\\W_]+\", text.casefold())). Ignore pages whose text has fewer than min_words tokens — short snippets are not enough evidence of duplicate content. For the other pages, build the set of contiguous 3-word shingles (all overlapping triples) and link two pages when their Jaccard similarity (|intersection| / |union|) is at least threshold.",
        "Pages linked directly or transitively by that similarity form one content group (a group of at least 2 URLs). Return deterministic sorted groups so the report is reproducible.",
      ],
      starter: String.raw`import re


def duplicate_findings(pages, min_words=20, threshold=0.8):
    ...


PAGES = [
    {"url": "https://shop.example/a", "title": "Guide", "description": "", "text": "one two three " * 10},
    {"url": "https://shop.example/b", "title": " guide ", "description": "", "text": "one two three " * 10},
]
print(duplicate_findings(PAGES))
`,
      solution: String.raw`import re

WORD = re.compile(r"[^\W_]+")


def _key(text):
    return " ".join((text or "").split()).casefold()


def _shingles(text):
    words = WORD.findall((text or "").casefold())
    if len(words) < 3:
        return {tuple(words)} if words else set()
    return {tuple(words[i:i + 3]) for i in range(len(words) - 2)}


def _groups(values):
    buckets = {}
    for url, key in values:
        if key:
            buckets.setdefault(key, []).append(url)
    groups = [sorted(set(urls)) for urls in buckets.values() if len(set(urls)) >= 2]
    return sorted(groups, key=lambda g: g[0])


def duplicate_findings(pages, min_words=20, threshold=0.8):
    pages = list(pages or [])
    titles = _groups((p.get("url"), _key(p.get("title"))) for p in pages)
    descriptions = _groups((p.get("url"), _key(p.get("description"))) for p in pages)
    candidates = []
    for p in pages:
        words = WORD.findall((p.get("text") or "").casefold())
        if len(words) >= min_words:
            candidates.append((p.get("url"), _shingles(p.get("text"))))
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


PAGES = [
    {"url": "https://shop.example/a", "title": "Guide", "description": "", "text": "one two three " * 10},
    {"url": "https://shop.example/b", "title": " guide ", "description": "", "text": "one two three " * 10},
]
print(duplicate_findings(PAGES))
`,
      tests: String.raw`import random as _random

def _words(prefix, n=40):
    return " ".join(f"{prefix}{i}" for i in range(n))

def test_titles_and_descriptions_ignore_missing():
    """Case/spacing duplicates group; missing or blank titles and descriptions never group together."""
    pages = [
        {"url": "https://shop.example/b", "title": "  SEO   Guide ", "description": "Same", "text": ""},
        {"url": "https://shop.example/a", "title": "seo guide", "description": " same ", "text": ""},
        {"url": "https://shop.example/c", "title": "", "description": None, "text": ""},
        {"url": "https://shop.example/d", "text": ""},
        {"url": "https://shop.example/e", "title": "   ", "description": "   ", "text": ""},
    ]
    got = duplicate_findings(pages)
    assert got["titles"] == [["https://shop.example/a", "https://shop.example/b"]], got
    assert got["descriptions"] == [["https://shop.example/a", "https://shop.example/b"]], got
    assert got["content"] == []

def test_near_duplicate_content_and_short_pages():
    """Long near-duplicates group; short identical snippets are ignored; a distinct long page stays alone."""
    base = _words("a")
    near = _words("a", 38) + " changed1 changed2"
    short = "hello world this is a short reusable footer"
    pages = [
        {"url": "https://shop.example/1", "text": base},
        {"url": "https://shop.example/2", "text": near},
        {"url": "https://shop.example/3", "text": _words("z")},
        {"url": "https://shop.example/4", "text": short},
        {"url": "https://shop.example/5", "text": short},
    ]
    got = duplicate_findings(pages)
    assert got["content"] == [["https://shop.example/1", "https://shop.example/2"]], got

def test_threshold_boundary_and_transitive_groups():
    """A stricter threshold splits a borderline pair; chains of similar pages form one group."""
    pages = [
        {"url": "https://shop.example/a", "text": _words("a", 30)},
        {"url": "https://shop.example/b", "text": _words("a", 26) + " " + _words("b", 4)},
        {"url": "https://shop.example/c", "text": _words("a", 26) + " " + _words("c", 4)},
    ]
    loose = duplicate_findings(pages, min_words=20, threshold=0.5)
    assert loose["content"] == [["https://shop.example/a", "https://shop.example/b", "https://shop.example/c"]], loose
    strict = duplicate_findings(pages, min_words=20, threshold=0.999)
    assert strict["content"] == [], strict

def test_random_findings():
    """Generated pages (different at every test run) group exact copies and leave different text apart."""
    rnd = _random.Random(SEED)
    tag = rnd.randint(1000, 9999)
    p1 = " ".join(f"p{tag}w{i}" for i in range(rnd.randint(25, 60)))
    p2 = " ".join(f"q{tag}w{i}" for i in range(rnd.randint(25, 60)))
    pages = [
        {"url": "https://shop.example/x", "title": f"T{tag}", "text": p1},
        {"url": "https://shop.example/y", "title": f"t{tag}", "text": p1},
        {"url": "https://shop.example/z", "title": f"U{tag}", "text": p2},
    ]
    got = duplicate_findings(pages)
    assert got["titles"] == [["https://shop.example/x", "https://shop.example/y"]], got
    assert got["content"] == [["https://shop.example/x", "https://shop.example/y"]], got
`,
      wrong: [
        String.raw`import re

def duplicate_findings(pages, min_words=20, threshold=0.8):
    def norm(x):
        return " ".join((x or "").split()).casefold()
    titles = {}
    for p in pages:
        titles.setdefault(norm(p.get("title")), []).append(p["url"])
    return {"titles": sorted(v for v in titles.values() if len(v) > 1), "descriptions": [], "content": []}


PAGES = [{"url": "https://shop.example/a", "title": "Guide", "text": "one two three " * 10}, {"url": "https://shop.example/b", "title": " guide ", "text": "one two three " * 10}]
print(duplicate_findings(PAGES))
`,
        String.raw`import re

def duplicate_findings(pages, min_words=20, threshold=0.8):
    def norm(x):
        return " ".join((x or "").split()).casefold()
    titles = {}
    for p in pages:
        titles.setdefault(norm(p.get("title")), []).append(p["url"])
    texts = {}
    for p in pages:
        t = " ".join((p.get("text") or "").split()).casefold()
        if t:
            texts.setdefault(t, []).append(p["url"])
    return {"titles": sorted(v for k, v in titles.items() if k and len(v) > 1), "descriptions": [], "content": sorted(v for v in texts.values() if len(v) > 1)}


PAGES = [{"url": "https://shop.example/a", "title": "Guide", "text": "one two three " * 10}, {"url": "https://shop.example/b", "title": " guide ", "text": "one two three " * 10}]
print(duplicate_findings(PAGES))
`,
      ],
      hints: [
        "Normalise title/description with ' '.join(text.split()).casefold(); skip empty keys when building buckets. Sort groups and ignore buckets under 2 URLs.",
        "For content, tokenise text into words and skip pages with fewer than min_words tokens. Build 3-word shingle sets: {tuple(words[i:i+3]) for i in range(len(words)-2)}.",
        "Link pages when len(a & b) / len(a | b) >= threshold. A union-find (parent dictionary) merges transitive links; collect URLs per root and keep groups of size >= 2.",
      ],
      docs: [
        ["Shingles and Jaccard", "A shingle is a short consecutive token sequence; Jaccard similarity is shared shingles ÷ all shingles. It detects near-duplicates without needing an external library."],
        ["Why short pages are ignored", "Navigation, cookie banners and legal snippets repeat across pages; below a minimum length they are not evidence that the main content is duplicated."],
        ["Union-find", "A tiny parent map groups pages connected by similarity even when A matches B and B matches C."],
      ],
      takeaway: "Duplicate detection needs explicit normalisation, a minimum size and a stated similarity rule — otherwise it flags boilerplate.",
      skill: "python.seo-technical-audit.write",
      objectives: { test_near_duplicate_content_and_short_pages: "python.seo-technical-audit.interpret", test_titles_and_descriptions_ignore_missing: "python.data-validation.write" },
    },
    {
      id: "py6.http-status",
      version: 1,
      kind: "function",
      title: "Read simulated HTTP responses safely",
      mobile: ["py-12", "py-http-1"],
      concepts: ["http-requests", "web-apis-and-secrets", "data-validation"],
      goal: "Classify a recorded response, parse JSON only when the server really sent JSON, and separate temporary failures worth retrying from errors that should stop immediately.",
      instructions: [
        "Write read_response(response). A response is a dictionary with status (integer), optional headers (dictionary, names case-insensitive) and optional body (text). Refuse a missing/non-integer/out-of-range (100..599) status with ValueError.",
        "For a 2xx status: 204 has no body and returns data None (no content-type check needed). Any other 2xx must have a Content-Type header containing application/json (case-insensitive); otherwise raise ValueError. Parse body with json.loads and return data = the decoded JSON; invalid JSON raises ValueError. Return {\"status\", \"kind\": \"success\", \"retryable\": False, \"data\"}.",
        "For a 3xx: kind \"redirect\", retryable False, data None. For a 4xx: 429 is kind \"rate_limited\" and retryable True; 408 is kind \"client_error\" and retryable True; other 4xx are client_error and not retryable. For a 5xx: kind \"server_error\"; retryable True only for 500, 502, 503 and 504. For 1xx: kind \"informational\", retryable False. Non-success responses always return data None.",
        "Always return the four keys status, kind, retryable and data. Never treat an HTML error page or non-JSON body as a successful parsed payload.",
      ],
      starter: String.raw`import json


def read_response(response):
    ...


print(read_response({"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"items": []}'}))
`,
      solution: String.raw`import json


def read_response(response):
    if not isinstance(response, dict):
        raise ValueError("response must be a dictionary")
    status = response.get("status")
    if not isinstance(status, int) or isinstance(status, bool) or not 100 <= status <= 599:
        raise ValueError(f"invalid HTTP status: {status!r}")
    headers = {str(k).lower(): v for k, v in (response.get("headers") or {}).items()}
    data = None
    if 200 <= status < 300:
        if status == 204:
            return {"status": status, "kind": "success", "retryable": False, "data": None}
        content_type = str(headers.get("content-type", ""))
        if "application/json" not in content_type.lower():
            raise ValueError(f"expected a JSON response, got content-type {content_type!r}")
        try:
            data = json.loads(response.get("body") or "")
        except (TypeError, ValueError):
            raise ValueError("invalid JSON in response body") from None
        return {"status": status, "kind": "success", "retryable": False, "data": data}
    if 300 <= status < 400:
        kind, retryable = "redirect", False
    elif 400 <= status < 500:
        kind = "rate_limited" if status == 429 else "client_error"
        retryable = status in {408, 429}
    elif 500 <= status < 600:
        kind = "server_error"
        retryable = status in {500, 502, 503, 504}
    else:
        kind, retryable = "informational", False
    return {"status": status, "kind": kind, "retryable": retryable, "data": None}


print(read_response({"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"items": []}'}))
`,
      tests: String.raw`import random as _random

def test_success_json_and_no_content():
    """2xx responses parse JSON (any JSON value) and 204 returns data None without a body."""
    assert read_response({"status": 200, "headers": {"content-type": "Application/JSON; charset=utf-8"}, "body": '{"ok": true, "n": 2}'}) == {"status": 200, "kind": "success", "retryable": False, "data": {"ok": True, "n": 2}}
    assert read_response({"status": 201, "headers": {"Content-Type": "application/json"}, "body": "[1, 2]"})["data"] == [1, 2]
    assert read_response({"status": 204, "headers": {}, "body": ""}) == {"status": 204, "kind": "success", "retryable": False, "data": None}

def test_invalid_success_and_status():
    """HTML or invalid JSON on 200, a missing JSON content type, and bad statuses raise ValueError."""
    for res in [
        {"status": 200, "headers": {"Content-Type": "text/html"}, "body": "<h1>Error</h1>"},
        {"status": 200, "headers": {}, "body": "{}"},
        {"status": 200, "headers": {"Content-Type": "application/json"}, "body": "{not json"},
        {"status": "200", "headers": {}, "body": "{}"},
        {"status": True, "headers": {}, "body": "{}"},
        {"status": 99, "headers": {}, "body": "{}"},
        {"status": 600, "headers": {}, "body": "{}"},
    ]:
        try:
            read_response(res)
        except ValueError:
            continue
        raise AssertionError(f"accepted invalid response: {res}")

def test_classification_and_retryable():
    """3xx/4xx/5xx kinds and retryable flags follow status codes, including 408, 429 and 501."""
    expected = {
        301: ("redirect", False), 400: ("client_error", False), 401: ("client_error", False),
        404: ("client_error", False), 408: ("client_error", True), 429: ("rate_limited", True),
        500: ("server_error", True), 501: ("server_error", False), 502: ("server_error", True),
        503: ("server_error", True), 504: ("server_error", True), 599: ("server_error", False),
        101: ("informational", False),
    }
    for status, (kind, retryable) in expected.items():
        got = read_response({"status": status, "headers": {}, "body": ""})
        assert got == {"status": status, "kind": kind, "retryable": retryable, "data": None}, (status, got)

def test_random_responses():
    """Random JSON payloads and statuses (different at every test run) are classified consistently."""
    rnd = _random.Random(SEED)
    for _ in range(30):
        payload = {"id": rnd.randint(1, 999), "ok": rnd.choice([True, False])}
        got = read_response({"status": 200, "headers": {"content-type": "application/json"}, "body": __import__("json").dumps(payload)})
        assert got["data"] == payload and got["kind"] == "success" and not got["retryable"]
        status = rnd.choice([301, 400, 401, 404, 408, 429, 500, 501, 503])
        got = read_response({"status": status, "headers": {}, "body": ""})
        assert got["status"] == status and got["data"] is None
`,
      wrong: [
        String.raw`def read_response(response):
    s = response["status"]
    if 200 <= s < 300:
        try:
            return {"status": s, "kind": "success", "retryable": False, "data": __import__("json").loads(response.get("body") or "null")}
        except Exception:
            return {"status": s, "kind": "success", "retryable": False, "data": response.get("body")}
    return {"status": s, "kind": "error", "retryable": 400 <= s < 600 and s != 404, "data": None}


print(read_response({"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"items": []}'}))
`,
        String.raw`import json

def read_response(response):
    s = response["status"]
    if not isinstance(s, int) or not 100 <= s <= 599:
        raise ValueError("bad status")
    if 200 <= s < 300:
        if s == 204:
            return {"status": s, "kind": "success", "retryable": False, "data": None}
        return {"status": s, "kind": "success", "retryable": False, "data": json.loads(response.get("body") or "null")}
    kind = "redirect" if s < 400 else ("client_error" if s < 500 else "server_error")
    return {"status": s, "kind": kind, "retryable": s in {408, 429, 500, 502, 503, 504}, "data": None}


print(read_response({"status": 200, "headers": {"Content-Type": "application/json"}, "body": '{"items": []}'}))
`,
      ],
      hints: [
        "Build a case-insensitive headers dict with {str(k).lower(): v for k, v in ...}. Treat non-success statuses uniformly in a second branch.",
        "For 2xx other than 204, require 'application/json' in the lower-cased Content-Type, then json.loads the body inside try/except; raise ValueError on failure.",
        "Return exactly status, kind, retryable and data. Retryable statuses: 408, 429, 500, 502, 503, 504. Note 501 is a server error that is not retryable.",
      ],
      docs: [
        ["HTTP status families", "2xx success, 3xx redirect, 4xx client error, 5xx server error. The family guides behaviour, but 408/429 and a few 5xx are the temporary ones worth retrying."],
        ["Content-Type", "A body is JSON only if the server says so (and it parses). An HTML error page returned with 200 is not a valid payload."],
        ["204 No Content", "Success with nothing to parse: data is None, not an empty dict invented by the client."],
      ],
      takeaway: "Classify the status and validate the payload before any code trusts a response.",
      skill: "python.http-requests.write",
      objectives: { test_classification_and_retryable: "python.http-requests.interpret", test_invalid_success_and_status: "python.data-validation.write" },
    },
    {
      id: "py6.pagination",
      version: 1,
      kind: "function",
      title: "Collect paginated results without looping forever",
      mobile: ["py-12", "py-web-1"],
      concepts: ["http-requests", "loops", "data-validation"],
      goal: "Collect every item from a cursor-based API using an injected fetch_page, stop cleanly at next = None, and refuse silent truncation or repeated cursors.",
      instructions: [
        "Write collect_items(fetch_page, max_pages=5). fetch_page(cursor) returns a page dictionary {\"items\": [...], \"next\": cursor_or_None}; the first call receives cursor None. Collect items in page order and return one list.",
        "Stop and return the items when page[\"next\"] is None. Validate max_pages is an integer >= 1. Validate every page: it must be a dict, items must be a list, and next must be None, a string, or an integer (not a boolean); otherwise raise ValueError.",
        "If a next cursor has already been seen (including a page pointing to its own cursor), raise ValueError with \"repeated cursor\" — do not loop or silently stop. Track seen cursors starting with None.",
        "If max_pages pages were fetched and the last one still asks for another cursor, raise ValueError mentioning max_pages rather than returning a silently truncated list. Do not fetch an extra page just to discover the overflow.",
      ],
      starter: String.raw`def collect_items(fetch_page, max_pages=5):
    ...


def demo(cursor):
    return {"items": [1, 2], "next": None}

print(collect_items(demo))
`,
      solution: String.raw`def collect_items(fetch_page, max_pages=5):
    if not isinstance(max_pages, int) or isinstance(max_pages, bool) or max_pages < 1:
        raise ValueError("max_pages must be a positive integer")
    cursor = None
    seen = {None}
    items = []
    for _ in range(max_pages):
        page = fetch_page(cursor)
        if not isinstance(page, dict) or not isinstance(page.get("items"), list):
            raise ValueError(f"invalid page at cursor {cursor!r}")
        nxt = page.get("next")
        if nxt is not None and (not isinstance(nxt, (str, int)) or isinstance(nxt, bool)):
            raise ValueError(f"invalid next cursor: {nxt!r}")
        items.extend(page["items"])
        if nxt is None:
            return items
        if nxt in seen:
            raise ValueError(f"repeated cursor: {nxt!r}")
        seen.add(nxt)
        cursor = nxt
    raise ValueError(f"pagination exceeded max_pages={max_pages}")


def demo(cursor):
    return {"items": [1, 2], "next": None}

print(collect_items(demo))
`,
      tests: String.raw`import random as _random

def test_three_pages_in_order():
    """Pages are fetched from cursor None and chained in order until next is None."""
    calls = []
    def fetch(cursor):
        calls.append(cursor)
        if cursor is None: return {"items": [1, 2], "next": "p2"}
        if cursor == "p2": return {"items": [3], "next": "p3"}
        if cursor == "p3": return {"items": [4, 5], "next": None}
        raise AssertionError(cursor)
    assert collect_items(fetch) == [1, 2, 3, 4, 5]
    assert calls == [None, "p2", "p3"]

def test_single_page_and_empty():
    """A page with next None returns immediately; an empty page returns []."""
    assert collect_items(lambda c: {"items": [9], "next": None}) == [9]
    assert collect_items(lambda c: {"items": [], "next": None}, max_pages=1) == []
    for bad in [0, -1, True, 2.5]:
        try:
            collect_items(lambda c: {"items": [], "next": None}, max_pages=bad)
        except ValueError:
            pass
        else:
            raise AssertionError(f"accepted max_pages={bad!r}")

def test_repeated_cursor_and_max_pages():
    """A repeated cursor and an overflow past max_pages both raise instead of looping or truncating."""
    calls = []
    def loop(cursor):
        calls.append(cursor)
        return {"items": [1], "next": "again"}
    try:
        collect_items(loop, max_pages=5)
    except ValueError as e:
        assert "repeated cursor" in str(e), e
    else:
        raise AssertionError("repeated cursor was not refused")
    calls.clear()
    def long_chain(cursor):
        calls.append(cursor)
        nxt = "p1" if cursor is None else f"p{int(cursor[1:]) + 1}"
        return {"items": [cursor or "first"], "next": nxt}
    try:
        collect_items(long_chain, max_pages=2)
    except ValueError as e:
        assert "max_pages" in str(e), e
    else:
        raise AssertionError("overflow past max_pages was not refused")
    assert calls == [None, "p1"], calls

def test_invalid_page_shapes():
    """Malformed pages raise ValueError rather than crashing mysteriously or partially returning."""
    for page in [None, "x", {"items": "nope", "next": None}, {"next": None}, {"items": [], "next": 3.5}, {"items": [], "next": True}]:
        try:
            collect_items(lambda c, p=page: p)
        except ValueError:
            continue
        raise AssertionError(f"accepted page {page!r}")

def test_random_pagination():
    """Random page counts and sizes (different at every test run) preserve exact item order."""
    rnd = _random.Random(SEED)
    for _ in range(20):
        n_pages = rnd.randint(1, 5)
        pages = [{"items": [rnd.randint(0, 999) for _ in range(rnd.randint(0, 4))], "next": (f"c{i + 1}" if i + 1 < n_pages else None)} for i in range(n_pages)]
        cursors = ["c" + str(i) for i in range(1, n_pages)]
        def fetch(cursor):
            return pages[0] if cursor is None else pages[cursors.index(cursor) + 1]
        assert collect_items(fetch, max_pages=n_pages) == [x for page in pages for x in page["items"]]
`,
      wrong: [
        String.raw`def collect_items(fetch_page, max_pages=5):
    page = fetch_page(None)
    return list(page.get("items", []))


def demo(cursor):
    return {"items": [1, 2], "next": None}

print(collect_items(demo))
`,
        String.raw`def collect_items(fetch_page, max_pages=5):
    cursor = None
    items = []
    for _ in range(max_pages):
        page = fetch_page(cursor)
        items.extend(page["items"])
        cursor = page.get("next")
        if cursor is None:
            return items
    return items


def demo(cursor):
    return {"items": [1, 2], "next": None}

print(collect_items(demo))
`,
      ],
      hints: [
        "Keep cursor = None, seen = {None}, items = [] and a bounded for loop of range(max_pages). Fetch the page for the current cursor.",
        "Validate page types before using them. Extend items, return when next is None, raise if next is already in seen, otherwise add it to seen and make it the next cursor.",
        "If the loop finishes without returning, the API asked for more than max_pages pages: raise ValueError mentioning max_pages. That is safer than returning a partial list.",
      ],
      docs: [
        ["Cursor pagination", "The client sends the cursor returned by the previous response. Starting with None/absent cursor asks for the first page; next = None means the last page."],
        ["Loop protection", "A buggy or malicious API can repeat a cursor forever. A seen set plus a max_pages cap turns that into a clear error."],
        ["Injected fetch_page", "Passing a function instead of calling a real network lets tests script exact pages, retries and failures deterministically."],
      ],
      takeaway: "Pagination is a loop with an explicit stop condition, a loop guard and a cap.",
      skill: "python.http-requests.write",
      objectives: { test_repeated_cursor_and_max_pages: "python.http-requests.interpret", test_invalid_page_shapes: "python.data-validation.write" },
    },
    {
      id: "py6.retry",
      version: 1,
      kind: "function",
      title: "Bounded retries, backoff and Retry-After",
      mobile: ["py-12", "py-http-1"],
      concepts: ["http-requests", "web-apis-and-secrets", "exception-handling"],
      goal: "Retry only temporary failures, wait with capped exponential backoff or Retry-After, stop after max_attempts, and never leak credentials in an error or log.",
      instructions: [
        "Write fetch_with_retry(transport, url, headers, *, max_attempts=4, base_delay=1.0, max_delay=30.0, timeout=5.0, sleep=time.sleep). transport is called as transport(url, headers, timeout) and returns a response dictionary with status and optional headers, or raises TimeoutError. The function returns the first 2xx response.",
        "Retry only temporary failures: statuses 408, 429, 500, 502, 503 and 504, or a TimeoutError raised by transport. For every other status (including 3xx, 400, 401, 403, 404, 501) return the response immediately without retrying. Any other exception from transport propagates immediately and is not retried.",
        "Wait before each retry: if a temporary response has a valid non-negative numeric Retry-After header (case-insensitive header name), wait that many seconds; otherwise wait base_delay * 2 ** (attempt - 1). In both cases cap the wait at max_delay. For a timeout, use the exponential delay. Call sleep(delay) instead of sleeping directly, so tests are instant.",
        "When the final allowed attempt still gets a temporary status, raise RuntimeError('HTTP <status> after <max_attempts> attempts'); if it times out, raise TimeoutError('request timed out after <max_attempts> attempts'). Error messages must never contain the headers or any secret value. Keep the same headers unchanged for each call.",
      ],
      starter: String.raw`import time


def fetch_with_retry(transport, url, headers, *, max_attempts=4, base_delay=1.0, max_delay=30.0, timeout=5.0, sleep=time.sleep):
    ...


CALLS = []
def demo(url, headers, timeout):
    CALLS.append(1)
    return {"status": 200, "headers": {}, "body": ""}

print(fetch_with_retry(demo, "https://api.example/orders", {}, sleep=lambda s: None))
`,
      solution: String.raw`import math
import time

RETRYABLE = {408, 429, 500, 502, 503, 504}


def _delay(response, attempt, base_delay, max_delay):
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


def fetch_with_retry(transport, url, headers, *, max_attempts=4, base_delay=1.0, max_delay=30.0, timeout=5.0, sleep=time.sleep):
    if not isinstance(max_attempts, int) or isinstance(max_attempts, bool) or max_attempts < 1:
        raise ValueError("max_attempts must be a positive integer")
    for attempt in range(1, max_attempts + 1):
        try:
            response = transport(url, headers, timeout)
        except TimeoutError:
            if attempt >= max_attempts:
                raise TimeoutError(f"request timed out after {max_attempts} attempts") from None
            sleep(min(base_delay * (2 ** (attempt - 1)), max_delay))
            continue
        status = response.get("status") if isinstance(response, dict) else None
        if not isinstance(status, int) or isinstance(status, bool) or not 100 <= status <= 599:
            raise ValueError(f"invalid response status: {status!r}")
        if 200 <= status < 300:
            return response
        if status not in RETRYABLE:
            return response
        if attempt >= max_attempts:
            raise RuntimeError(f"HTTP {status} after {max_attempts} attempts")
        sleep(_delay(response, attempt, base_delay, max_delay))
    raise RuntimeError("unreachable")


CALLS = []
def demo(url, headers, timeout):
    CALLS.append(1)
    return {"status": 200, "headers": {}, "body": ""}

print(fetch_with_retry(demo, "https://api.example/orders", {}, sleep=lambda s: None))
`,
      tests: String.raw`import random as _random

class Fake:
    def __init__(self, items):
        self.items = list(items)
        self.calls = []
    def __call__(self, url, headers, timeout):
        self.calls.append((url, dict(headers), timeout))
        item = self.items[min(len(self.calls) - 1, len(self.items) - 1)]
        if isinstance(item, BaseException):
            raise item
        return item

def _r(status, headers=None):
    return {"status": status, "headers": headers or {}, "body": ""}

def test_retries_transient_and_times_out_then_succeeds():
    """503/502 and a timeout are retried with exponential waits; the successful response is returned."""
    waits = []
    t = Fake([_r(503), _r(502), _r(200)])
    got = fetch_with_retry(t, "https://api.example/o", {"X-Test": "1"}, max_attempts=4, base_delay=1.0, max_delay=10.0, timeout=3.5, sleep=waits.append)
    assert got["status"] == 200 and waits == [1.0, 2.0], waits
    assert len(t.calls) == 3 and all(c == ("https://api.example/o", {"X-Test": "1"}, 3.5) for c in t.calls)
    waits.clear()
    t2 = Fake([TimeoutError("slow"), _r(201)])
    assert fetch_with_retry(t2, "u", {}, sleep=waits.append, max_attempts=2)["status"] == 201
    assert waits == [1.0] and len(t2.calls) == 2

def test_retry_after_and_cap():
    """A numeric Retry-After is honoured (case-insensitive header) and waits are capped at max_delay."""
    waits = []
    t = Fake([_r(429, {"retry-after": "7"}), _r(503, {"Retry-After": "999"}), _r(200)])
    assert fetch_with_retry(t, "u", {}, max_attempts=3, base_delay=1.0, max_delay=10.0, sleep=waits.append)["status"] == 200
    assert waits == [7.0, 10.0], waits
    waits.clear()
    t2 = Fake([_r(429, {"Retry-After": "0.5"}), _r(200)])
    assert fetch_with_retry(t2, "u", {}, sleep=waits.append)["status"] == 200 and waits == [0.5]
    waits.clear()
    t3 = Fake([_r(503, {"Retry-After": "later"}), _r(200)])
    fetch_with_retry(t3, "u", {}, base_delay=2.0, sleep=waits.append)
    assert waits == [2.0], waits

def test_non_retryable_returned_once_and_exhaustion():
    """400/401/403/404/302/501 are returned after one call; persistent 503 or timeout raises a clear bounded error."""
    for status in [302, 400, 401, 403, 404, 501]:
        waits = []
        t = Fake([_r(status), _r(200)])
        got = fetch_with_retry(t, "u", {}, sleep=waits.append, max_attempts=3)
        assert got["status"] == status and len(t.calls) == 1 and waits == [], (status, len(t.calls), waits)
    waits = []
    t = Fake([_r(503)])
    try:
        fetch_with_retry(t, "u", {}, max_attempts=2, sleep=waits.append, base_delay=0.5)
    except RuntimeError as e:
        assert "HTTP 503 after 2 attempts" in str(e), e
    else:
        raise AssertionError("persistent 503 did not raise")
    assert len(t.calls) == 2 and waits == [0.5]
    t = Fake([TimeoutError("slow")])
    try:
        fetch_with_retry(t, "u", {}, max_attempts=2, sleep=lambda s: None)
    except TimeoutError as e:
        assert "2 attempts" in str(e), e
    else:
        raise AssertionError("persistent timeout did not raise")
    t = Fake([ValueError("bug"), _r(200)])
    try:
        fetch_with_retry(t, "u", {}, sleep=lambda s: None)
    except ValueError as e:
        assert "bug" in str(e) and len(t.calls) == 1
    else:
        raise AssertionError("non-timeout exception was swallowed")

def test_errors_never_leak_secrets():
    """Exhausted retries never include headers or token values in the raised message."""
    headers = {"Authorization": "Bearer super-secret-token", "X-Api-Key": "another-secret"}
    t = Fake([_r(503)])
    try:
        fetch_with_retry(t, "u", headers, max_attempts=3, sleep=lambda s: None)
    except RuntimeError as e:
        assert "super-secret-token" not in str(e) and "another-secret" not in str(e) and "Bearer" not in str(e), e
    else:
        raise AssertionError("no error")
    t2 = Fake([TimeoutError("timeout")])
    try:
        fetch_with_retry(t2, "u", headers, max_attempts=1, sleep=lambda s: None)
    except TimeoutError as e:
        assert "super-secret-token" not in str(e) and "Bearer" not in str(e), e
    else:
        raise AssertionError("no timeout error")

def test_random_sequences():
    """Random transient sequences (different at every test run) produce the expected number of calls and waits."""
    rnd = _random.Random(SEED)
    for _ in range(25):
        fails = rnd.randint(0, 3)
        statuses = [rnd.choice([408, 429, 500, 502, 503, 504]) for _ in range(fails)] + [rnd.choice([200, 201, 204])]
        t = Fake([_r(s) for s in statuses])
        waits = []
        got = fetch_with_retry(t, "u", {}, max_attempts=5, base_delay=0.5, max_delay=2.0, sleep=waits.append)
        assert got["status"] == statuses[-1] and len(t.calls) == fails + 1
        assert waits == [min(2.0, 0.5 * 2 ** i) for i in range(fails)], waits
`,
      wrong: [
        String.raw`import time

def fetch_with_retry(transport, url, headers, *, max_attempts=4, base_delay=1.0, max_delay=30.0, timeout=5.0, sleep=time.sleep):
    for attempt in range(max_attempts):
        try:
            r = transport(url, headers, timeout)
        except TimeoutError:
            sleep(base_delay * 2 ** attempt)
            continue
        if r["status"] < 500:
            return r
        if attempt == max_attempts - 1:
            raise RuntimeError(f"HTTP {r['status']} with headers {headers}")
        sleep(base_delay * 2 ** attempt)
    return r


CALLS = []
def demo(url, headers, timeout):
    CALLS.append(1)
    return {"status": 200, "headers": {}, "body": ""}

print(fetch_with_retry(demo, "https://api.example/orders", {}, sleep=lambda s: None))
`,
        String.raw`import time

def fetch_with_retry(transport, url, headers, *, max_attempts=4, base_delay=1.0, max_delay=30.0, timeout=5.0, sleep=time.sleep):
    for attempt in range(1, max_attempts + 1):
        r = transport(url, headers, timeout)
        if r["status"] < 500 and r["status"] != 429 and r["status"] != 408:
            return r
        if attempt == max_attempts:
            raise RuntimeError(f"HTTP {r['status']} after {max_attempts} attempts")
        sleep(base_delay * 2 ** (attempt - 1))
    return r


CALLS = []
def demo(url, headers, timeout):
    CALLS.append(1)
    return {"status": 200, "headers": {}, "body": ""}

print(fetch_with_retry(demo, "https://api.example/orders", {}, sleep=lambda s: None))
`,
      ],
      hints: [
        "Loop for attempt in range(1, max_attempts + 1). Wrap only transport(...) in try/except TimeoutError; other exceptions propagate.",
        "Return 2xx immediately; return any non-retryable status immediately. For retryable statuses, if this is the last attempt raise RuntimeError mentioning the status and attempt count.",
        "Compute delay: look for a case-insensitive Retry-After header on the response, accept a finite non-negative float, else base_delay * 2 ** (attempt - 1). Cap with min(delay, max_delay) and call sleep(delay). Never format headers into an error.",
      ],
      docs: [
        ["Exponential backoff", "Waits double after each failure so a struggling server is not hammered; max_attempts and max_delay bound the total cost."],
        ["Retry-After", "A 429 or 503 response may tell the client how many seconds to wait. Honour it when it is a valid number, capped by your own max_delay."],
        ["Injected transport and sleep", "Passing transport and sleep makes failure scenarios deterministic and instant in tests; on a real machine sleep would be time.sleep."],
      ],
      takeaway: "A retry policy decides what to retry, how long to wait, when to stop — and never logs the credentials.",
      skill: "python.http-requests.write",
      objectives: {
        test_retry_after_and_cap: "python.http-requests.write",
        test_non_retryable_returned_once_and_exhaustion: "python.http-requests.interpret",
        test_errors_never_leak_secrets: "python.web-apis-and-secrets.write",
      },
    },
    {
      id: "py6.api-key",
      version: 1,
      kind: "function",
      title: "API keys: environment, headers, redaction",
      mobile: ["py-web-1", "py-http-1"],
      concepts: ["web-apis-and-secrets", "exception-handling", "data-validation"],
      goal: "Read an API token from the environment, put it only in an Authorization header, reject malformed values without echoing them, and redact it from any text before logging.",
      instructions: [
        "Write auth_headers(env=None, var=\"API_TOKEN\"). Use os.environ when env is None, otherwise the mapping env. Read var (default API_TOKEN). Strip surrounding spaces. Raise ValueError naming the variable (never the token value) if the value is missing, not a string, blank, or contains whitespace or control characters inside. Return {\"Authorization\": \"Bearer <token>\"} and do not mutate env.",
        "Write redact_secret(text, secret). Return text with every occurrence of secret replaced by \"[redacted]\". If secret is empty or not a string, return text unchanged. Also replace the URL-encoded form of secret (urllib.parse.quote(secret, safe=\"\")) when it differs, so a token placed in a URL query or encoded log line is covered too.",
        "Neither function prints or logs anything; error messages contain the variable name only, so a secret value is never echoed in a traceback or log file.",
      ],
      starter: String.raw`import os
from urllib.parse import quote


def auth_headers(env=None, var="API_TOKEN"):
    ...


def redact_secret(text, secret):
    ...


print(auth_headers({"API_TOKEN": " demo-token "}))
print(redact_secret("Authorization: Bearer demo-token", "demo-token"))
`,
      solution: String.raw`import os
from urllib.parse import quote


def auth_headers(env=None, var="API_TOKEN"):
    source = os.environ if env is None else env
    value = source.get(var) if hasattr(source, "get") else None
    if not isinstance(value, str):
        raise ValueError(f"missing API token in environment variable {var}")
    token = value.strip()
    if not token or any(ch.isspace() or ord(ch) < 32 for ch in token):
        raise ValueError(f"invalid API token in environment variable {var}")
    return {"Authorization": f"Bearer {token}"}


def redact_secret(text, secret):
    if not isinstance(secret, str) or secret == "":
        return text
    out = text.replace(secret, "[redacted]")
    encoded = quote(secret, safe="")
    if encoded and encoded != secret:
        out = out.replace(encoded, "[redacted]")
    return out


print(auth_headers({"API_TOKEN": " demo-token "}))
print(redact_secret("Authorization: Bearer demo-token", "demo-token"))
`,
      tests: String.raw`import os as _os
import random as _random
import string as _string
import io as _io
import contextlib as _ctx

def test_auth_headers_and_missing_values():
    """Tokens come from env, are stripped, returned in a Bearer header, and bad values raise without naming the value."""
    env = {"API_TOKEN": "  demo-token  ", "OTHER": "do-not-print-me"}
    assert auth_headers(env) == {"Authorization": "Bearer demo-token"}
    assert env == {"API_TOKEN": "  demo-token  ", "OTHER": "do-not-print-me"}, "env must not be mutated"
    assert auth_headers({"BRIGHTLEAF_TOKEN": "abc.def"}, var="BRIGHTLEAF_TOKEN") == {"Authorization": "Bearer abc.def"}
    for bad_env, var in [({}, "API_TOKEN"), ({"API_TOKEN": ""}, "API_TOKEN"), ({"API_TOKEN": "   "}, "API_TOKEN"), ({"API_TOKEN": 123}, "API_TOKEN"), ({"API_TOKEN": None}, "API_TOKEN"), ({"API_TOKEN": "bad token"}, "API_TOKEN"), ({"API_TOKEN": "line\nbreak"}, "API_TOKEN"), ({"API_TOKEN": "tab\there"}, "API_TOKEN")]:
        try:
            auth_headers(bad_env, var=var)
        except ValueError as e:
            msg = str(e)
            assert var in msg and "do-not-print-me" not in msg and "line" not in msg and "tab" not in msg and "bad token" not in msg, msg
        else:
            raise AssertionError(f"accepted {bad_env!r}")
    saved = _os.environ.get("SKILLTRAIL_TEST_TOKEN")
    try:
        _os.environ["SKILLTRAIL_TEST_TOKEN"] = "env-token"
        assert auth_headers(var="SKILLTRAIL_TEST_TOKEN") == {"Authorization": "Bearer env-token"}
    finally:
        if saved is None:
            _os.environ.pop("SKILLTRAIL_TEST_TOKEN", None)
        else:
            _os.environ["SKILLTRAIL_TEST_TOKEN"] = saved

def test_redaction():
    """Every occurrence and the URL-encoded form are redacted; empty secrets and unrelated text are untouched."""
    token = "top-secret"
    text = "Authorization: Bearer top-secret; retry for top-secret failed"
    assert redact_secret(text, token) == "Authorization: Bearer [redacted]; retry for [redacted] failed"
    assert redact_secret("https://api.example/x?key=a%20b%2Fc&raw=a b/c", "a b/c") == "https://api.example/x?key=[redacted]&raw=[redacted]"
    assert redact_secret(text, "") == text and redact_secret(text, None) == text
    assert redact_secret("nothing here", token) == "nothing here"

def test_no_output_or_secret_leak():
    """The functions print nothing, and error messages never include the token value."""
    buf = _io.StringIO()
    with _ctx.redirect_stdout(buf), _ctx.redirect_stderr(buf):
        h = auth_headers({"API_TOKEN": "secret-xyz"})
        redact_secret("x", "secret-xyz")
    assert buf.getvalue() == "", buf.getvalue()
    try:
        auth_headers({"API_TOKEN": "secret-xyz\nbad"})
    except ValueError as e:
        assert "secret-xyz" not in str(e) and "API_TOKEN" in str(e), e
    else:
        raise AssertionError("newline token accepted")
    assert h == {"Authorization": "Bearer secret-xyz"}

def test_random_tokens():
    """Random token strings (different at every test run) are accepted and fully redacted."""
    rnd = _random.Random(SEED)
    alphabet = _string.ascii_letters + _string.digits + "-._~"
    for _ in range(25):
        token = "".join(rnd.choice(alphabet) for _ in range(rnd.randint(8, 30)))
        assert auth_headers({"K": token}, var="K") == {"Authorization": f"Bearer {token}"}
        log = f"call with {token} then {token} again"
        red = redact_secret(log, token)
        assert token not in red and red == "call with [redacted] then [redacted] again"
`,
      wrong: [
        String.raw`import os
from urllib.parse import quote

def auth_headers(env=None, var="API_TOKEN"):
    return {"Authorization": "Bearer sk-hardcoded-demo"}


def redact_secret(text, secret):
    return text


print(auth_headers({"API_TOKEN": " demo-token "}))
print(redact_secret("Authorization: Bearer demo-token", "demo-token"))
`,
        String.raw`import os
from urllib.parse import quote

def auth_headers(env=None, var="API_TOKEN"):
    source = os.environ if env is None else env
    token = (source.get(var) or "").strip()
    return {"Authorization": "Bearer " + token}


def redact_secret(text, secret):
    if not secret:
        return text
    return text.replace(secret, "[redacted]").replace(quote(secret, safe=""), "[redacted]")


print(auth_headers({"API_TOKEN": " demo-token "}))
print(redact_secret("Authorization: Bearer demo-token", "demo-token"))
`,
      ],
      hints: [
        "source = os.environ if env is None else env; value = source.get(var). Check isinstance(value, str) before stripping.",
        "After strip, reject empty tokens and any character with ch.isspace() or ord(ch) < 32. Error text uses {var} only — never {value}.",
        "For redaction: str.replace(secret, '[redacted]'), then also replace quote(secret, safe='') if it differs from secret. Leave empty/non-string secrets untouched.",
      ],
      docs: [
        ["Credentials in headers, not code", "Read tokens from environment variables at run time; never write them in source, URLs, fixtures or logs. Rotate a token that leaked."],
        ["Header injection", "A token containing a newline or space can break the HTTP header or smuggle extra headers. Strip edges and reject internal whitespace/control characters."],
        ["Redaction", "Logs and error messages are often copied into tickets. Replacing secrets (and URL-encoded forms) before logging prevents accidental disclosure."],
      ],
      takeaway: "Keep keys in the environment, in headers only, and out of every log line and error message.",
      skill: "python.web-apis-and-secrets.write",
      objectives: { test_redaction: "python.web-apis-and-secrets.interpret", test_auth_headers_and_missing_values: "python.exception-handling.write" },
    },
    {
      id: "py6.sql-schema",
      version: 1,
      kind: "function",
      title: "A normalised SQLite schema with real constraints",
      mobile: ["py-sql-1"],
      concepts: ["sql-from-python", "data-validation"],
      goal: "Create the campaigns and daily_stats tables in SQLite with primary keys, a foreign key, CHECK constraints, nullable conversions — and prove the constraints actually reject bad rows.",
      instructions: [
        "Write create_schema(conn) using sqlite3. Enable foreign-key enforcement on the connection (PRAGMA foreign_keys = ON) and create two tables if they do not already exist; commit at the end.",
        "Table campaigns: campaign_id TEXT PRIMARY KEY, name TEXT NOT NULL, channel TEXT NOT NULL, owner TEXT (nullable). Table daily_stats: campaign_id TEXT NOT NULL REFERENCES campaigns(campaign_id) ON DELETE CASCADE, day TEXT NOT NULL, spend REAL NOT NULL CHECK (spend >= 0), clicks INTEGER NOT NULL CHECK (clicks >= 0), conversions INTEGER CHECK (conversions IS NULL OR conversions >= 0), and PRIMARY KEY (campaign_id, day).",
        "Also create an index named idx_daily_stats_day on daily_stats(day). conversions may be NULL (a missing conversion count is not zero); owner may be NULL. Calling create_schema twice must be safe and keep existing rows.",
      ],
      starter: `import sqlite3


def create_schema(conn):
    ...


conn = sqlite3.connect(":memory:")
create_schema(conn)
print(sorted(r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")))
`,
      solution: `import sqlite3


def create_schema(conn):
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS campaigns (
            campaign_id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            channel TEXT NOT NULL,
            owner TEXT
        );
        CREATE TABLE IF NOT EXISTS daily_stats (
            campaign_id TEXT NOT NULL REFERENCES campaigns(campaign_id) ON DELETE CASCADE,
            day TEXT NOT NULL,
            spend REAL NOT NULL CHECK (spend >= 0),
            clicks INTEGER NOT NULL CHECK (clicks >= 0),
            conversions INTEGER CHECK (conversions IS NULL OR conversions >= 0),
            PRIMARY KEY (campaign_id, day)
        );
        CREATE INDEX IF NOT EXISTS idx_daily_stats_day ON daily_stats(day);
    """)
    conn.commit()


conn = sqlite3.connect(":memory:")
create_schema(conn)
print(sorted(r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")))
`,
      tests: `import sqlite3 as _sqlite3
import random as _random

def _db():
    c = _sqlite3.connect(":memory:")
    create_schema(c)
    return c

def test_tables_columns_primary_keys_and_index():
    """Both tables, their columns, the composite primary key, the index and foreign_keys = ON exist."""
    c = _db()
    tables = {r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
    assert {"campaigns", "daily_stats"} <= tables, tables
    cols = {r[1]: (r[2].upper(), r[3], r[5]) for r in c.execute("PRAGMA table_info(campaigns)")}
    assert cols["campaign_id"][2] == 1 and cols["name"][1] == 1 and cols["channel"][1] == 1 and cols["owner"][1] == 0, cols
    cols = {r[1]: (r[2].upper(), r[3], r[5]) for r in c.execute("PRAGMA table_info(daily_stats)")}
    assert cols["campaign_id"][2] == 1 and cols["day"][2] == 2 and cols["spend"][1] == 1 and cols["clicks"][1] == 1 and cols["conversions"][1] == 0, cols
    assert c.execute("SELECT count(*) FROM sqlite_master WHERE type = 'index' AND name = 'idx_daily_stats_day'").fetchone()[0] == 1
    assert c.execute("PRAGMA foreign_keys").fetchone()[0] == 1

def test_foreign_key_orphans_and_cascade():
    """A stats row without its campaign is refused, and deleting the campaign cascades its stats."""
    c = _db()
    try:
        c.execute("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES ('ghost', '2026-11-02', 10, 5, 1)")
    except _sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError("orphan daily_stats row was accepted (foreign keys not enforced?)")
    c.execute("INSERT INTO campaigns(campaign_id, name, channel, owner) VALUES ('C1', 'Brand', 'search', NULL)")
    c.execute("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES ('C1', '2026-11-02', 10.5, 100, 2)")
    c.execute("DELETE FROM campaigns WHERE campaign_id = 'C1'")
    assert c.execute("SELECT count(*) FROM daily_stats").fetchone()[0] == 0

def test_checks_nullable_conversions_and_duplicate_key():
    """Negative numbers are refused; NULL conversions/owner are accepted; a duplicate campaign-day is refused."""
    c = _db()
    owner = c.execute("INSERT INTO campaigns(campaign_id, name, channel) VALUES ('C1', 'Brand', 'search')")
    for sql, args in [
        ("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES (?,?,?,?,?)", ("C1", "d1", -1, 10, 1)),
        ("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES (?,?,?,?,?)", ("C1", "d1", 10, -1, 1)),
        ("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES (?,?,?,?,?)", ("C1", "d1", 10, 10, -1)),
    ]:
        try:
            c.execute(sql, args)
        except _sqlite3.IntegrityError:
            pass
        else:
            raise AssertionError(f"invalid row accepted: {args}")
    c.execute("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES ('C1', '2026-11-02', 10, 100, NULL)")
    assert c.execute("SELECT conversions FROM daily_stats WHERE campaign_id = 'C1' AND day = '2026-11-02'").fetchone()[0] is None
    try:
        c.execute("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES ('C1', '2026-11-02', 5, 10, 1)")
    except _sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError("duplicate (campaign_id, day) was accepted")

def test_rerun_keeps_rows():
    """Calling create_schema twice is safe and preserves existing data."""
    c = _db()
    c.execute("INSERT INTO campaigns(campaign_id, name, channel) VALUES ('C1', 'Brand', 'search')")
    create_schema(c)
    assert c.execute("SELECT count(*) FROM campaigns").fetchone()[0] == 1

def test_random_valid_rows_and_index_day():
    """Random campaigns and days (different at every test run) insert, and the index lists their days."""
    rnd = _random.Random(SEED)
    c = _db()
    days = set()
    for i in range(10):
        cid = f"C{rnd.randint(100, 999)}-{i}"
        day = f"2026-11-{rnd.randint(10, 28):02d}"
        c.execute("INSERT INTO campaigns(campaign_id, name, channel, owner) VALUES (?,?,?,?)", (cid, f"Campaign {i}", "search", None))
        c.execute("INSERT INTO daily_stats(campaign_id, day, spend, clicks, conversions) VALUES (?,?,?,?,?)", (cid, day, rnd.randint(0, 100), rnd.randint(0, 500), None))
        days.add(day)
    assert {r[0] for r in c.execute("SELECT DISTINCT day FROM daily_stats WHERE day >= '2026-11-10' ORDER BY day")} == days
`,
      wrong: [
        `import sqlite3

def create_schema(conn):
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS campaigns (campaign_id TEXT, name TEXT, channel TEXT, owner TEXT);
        CREATE TABLE IF NOT EXISTS daily_stats (campaign_id TEXT, day TEXT, spend REAL, clicks INTEGER, conversions INTEGER);
    """)
    conn.commit()


conn = sqlite3.connect(":memory:")
create_schema(conn)
print(sorted(r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")))
`,
        `import sqlite3

def create_schema(conn):
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS campaigns (
            campaign_id TEXT PRIMARY KEY, name TEXT NOT NULL, channel TEXT NOT NULL, owner TEXT
        );
        CREATE TABLE IF NOT EXISTS daily_stats (
            campaign_id TEXT NOT NULL REFERENCES campaigns(campaign_id) ON DELETE CASCADE,
            day TEXT NOT NULL, spend REAL NOT NULL CHECK (spend >= 0),
            clicks INTEGER NOT NULL CHECK (clicks >= 0),
            conversions INTEGER CHECK (conversions IS NULL OR conversions >= 0),
            PRIMARY KEY (campaign_id, day)
        );
        CREATE INDEX IF NOT EXISTS idx_daily_stats_day ON daily_stats(day);
    """)
    conn.commit()


conn = sqlite3.connect(":memory:")
create_schema(conn)
print(sorted(r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")))
`,
      ],
      hints: [
        "Run conn.execute(\"PRAGMA foreign_keys = ON\") explicitly on the connection: SQLite does not enforce foreign keys by default.",
        "Use PRIMARY KEY on campaign_id, PRIMARY KEY (campaign_id, day) on daily_stats, and REFERENCES campaigns(campaign_id) ON DELETE CASCADE.",
        "conversions must stay nullable: CHECK (conversions IS NULL OR conversions >= 0). Use IF NOT EXISTS so a second call preserves rows.",
      ],
      docs: [
        ["SQLite foreign keys", "REFERENCES declares a relationship, but SQLite enforces it only after PRAGMA foreign_keys = ON on that connection. ON DELETE CASCADE removes child rows."],
        ["CHECK constraints", "The database refuses rows violating CHECK expressions (negative spend, clicks or conversions). This protects every future loader, not just one script."],
        ["Normalised schema", "campaigns holds one row per campaign; daily_stats holds one row per campaign and day. The composite primary key prevents duplicate days."],
      ],
      takeaway: "A schema is a contract: primary keys, foreign keys and CHECK constraints make bad loads fail loudly.",
      skill: "python.sql-from-python.write",
      objectives: { test_checks_nullable_conversions_and_duplicate_key: "python.data-validation.write", test_foreign_key_orphans_and_cascade: "python.sql-from-python.write" },
    },
    {
      id: "py6.sql-queries",
      version: 1,
      kind: "function",
      title: "Aggregate, join and parameterise SQL queries",
      mobile: ["py-sql-1"],
      concepts: ["sql-from-python", "data-validation", "pandas-aggregating"],
      goal: "Write two SQLite queries: channel KPIs with LEFT JOIN, GROUP BY, NULL-aware counts and a spend threshold; and ordered campaign days using a parameter, not string formatting.",
      instructions: [
        "Write channel_kpis(conn, min_spend=0.0) returning a list of dictionaries sorted by channel, one per channel present in campaigns, including channels with no stats rows: {\"channel\", \"campaigns\", \"days\", \"spend\", \"conversions\", \"missing_conversions\"}.",
        "campaigns = COUNT(DISTINCT c.campaign_id); days = COUNT(s.day) (0 for a channel with no stats); spend = total stats spend rounded to 2 decimals (0.0 when none); conversions = total of non-NULL conversions (0 when none); missing_conversions = number of stats rows whose conversions IS NULL. Keep channels with COALESCE(SUM(s.spend), 0) >= min_spend using a bound parameter, not a formatted string.",
        "Write campaign_days(conn, campaign_id) returning a list of dictionaries for that campaign only, ordered by day: {\"day\", \"spend\", \"clicks\", \"conversions\"}. Preserve NULL conversions as None. Use a parameter placeholders (?) for campaign_id; the input may contain quotes, semicolons or SQL injection attempts and must be treated as data.",
        "Tables: campaigns(campaign_id, name, channel, owner) and daily_stats(campaign_id, day, spend, clicks, conversions).",
      ],
      starter: `import sqlite3


def channel_kpis(conn, min_spend=0.0):
    ...


def campaign_days(conn, campaign_id):
    ...


conn = sqlite3.connect(":memory:")
conn.executescript("CREATE TABLE campaigns(campaign_id TEXT, name TEXT, channel TEXT, owner TEXT); CREATE TABLE daily_stats(campaign_id TEXT, day TEXT, spend REAL, clicks INTEGER, conversions INTEGER);")
print(channel_kpis(conn), campaign_days(conn, "C1"))
`,
      solution: `import sqlite3


def channel_kpis(conn, min_spend=0.0):
    rows = conn.execute(
        """
        SELECT c.channel,
               COUNT(DISTINCT c.campaign_id) AS campaigns,
               COUNT(s.day) AS days,
               COALESCE(SUM(s.spend), 0) AS spend,
               COALESCE(SUM(s.conversions), 0) AS conversions,
               SUM(CASE WHEN s.day IS NOT NULL AND s.conversions IS NULL THEN 1 ELSE 0 END) AS missing_conversions
        FROM campaigns c
        LEFT JOIN daily_stats s ON s.campaign_id = c.campaign_id
        GROUP BY c.channel
        HAVING COALESCE(SUM(s.spend), 0) >= ?
        ORDER BY c.channel
        """,
        (float(min_spend),),
    ).fetchall()
    return [
        {"channel": r[0], "campaigns": int(r[1]), "days": int(r[2]), "spend": round(float(r[3]), 2), "conversions": int(r[4]), "missing_conversions": int(r[5])}
        for r in rows
    ]


def campaign_days(conn, campaign_id):
    rows = conn.execute(
        "SELECT day, spend, clicks, conversions FROM daily_stats WHERE campaign_id = ? ORDER BY day",
        (campaign_id,),
    ).fetchall()
    return [
        {"day": r[0], "spend": round(float(r[1]), 2), "clicks": int(r[2]), "conversions": None if r[3] is None else int(r[3])}
        for r in rows
    ]


conn = sqlite3.connect(":memory:")
conn.executescript("CREATE TABLE campaigns(campaign_id TEXT, name TEXT, channel TEXT, owner TEXT); CREATE TABLE daily_stats(campaign_id TEXT, day TEXT, spend REAL, clicks INTEGER, conversions INTEGER);")
print(channel_kpis(conn), campaign_days(conn, "C1"))
`,
      tests: `import sqlite3 as _sqlite3
import random as _random

def _db():
    c = _sqlite3.connect(":memory:")
    c.executescript("""
        CREATE TABLE campaigns(campaign_id TEXT, name TEXT, channel TEXT, owner TEXT);
        CREATE TABLE daily_stats(campaign_id TEXT, day TEXT, spend REAL, clicks INTEGER, conversions INTEGER);
    """)
    c.executemany("INSERT INTO campaigns VALUES (?,?,?,?)", [
        ("C1", "Brand", "search", None), ("C2", "Generic", "search", None),
        ("C3", "Social Q4", "social", None), ("C4", "Newsletter", "email", None),
    ])
    c.executemany("INSERT INTO daily_stats VALUES (?,?,?,?,?)", [
        ("C1", "2026-11-02", 10.5, 100, 2), ("C1", "2026-11-03", 4.5, 50, None),
        ("C2", "2026-11-02", 20.0, 200, 5), ("C3", "2026-11-02", 5.0, 10, 1),
    ])
    return c

def test_channel_kpis_and_threshold():
    """KPI rows are sorted by channel; the min_spend parameter filters channel totals; email with no stats is kept at zero."""
    got = channel_kpis(_db())
    assert got == [
        {"channel": "email", "campaigns": 1, "days": 0, "spend": 0.0, "conversions": 0, "missing_conversions": 0},
        {"channel": "search", "campaigns": 2, "days": 3, "spend": 35.0, "conversions": 7, "missing_conversions": 1},
        {"channel": "social", "campaigns": 1, "days": 1, "spend": 5.0, "conversions": 1, "missing_conversions": 0},
    ], got
    assert [r["channel"] for r in channel_kpis(_db(), min_spend=10)] == ["search"]
    assert [r["channel"] for r in channel_kpis(_db(), min_spend=35)] == ["search"]
    assert channel_kpis(_db(), min_spend=35.01) == []
    assert [r["channel"] for r in channel_kpis(_db(), min_spend=-1)] == ["email", "search", "social"]

def test_null_and_left_join_semantics():
    """A channel with no stats has days 0 (not COUNT(*)=1) and spend/conversions 0; NULL conversions are counted as missing."""
    by = {r["channel"]: r for r in channel_kpis(_db())}
    assert by["email"]["days"] == 0 and by["email"]["spend"] == 0.0 and by["email"]["conversions"] == 0, by["email"]
    assert by["search"]["days"] == 3 and by["search"]["missing_conversions"] == 1 and by["search"]["conversions"] == 7, by["search"]

def test_campaign_days_order_and_null():
    """campaign_days returns only that campaign, sorted by day, with NULL conversions preserved as None."""
    got = campaign_days(_db(), "C1")
    assert got == [
        {"day": "2026-11-02", "spend": 10.5, "clicks": 100, "conversions": 2},
        {"day": "2026-11-03", "spend": 4.5, "clicks": 50, "conversions": None},
    ], got
    assert campaign_days(_db(), "missing") == []

def test_parameterised_no_injection():
    """Quotes and SQL injection payloads are treated as data: no rows leak and tables survive."""
    c = _db()
    for payload in ["C1' OR '1'='1", "C1'; DROP TABLE campaigns; --", "C1' --"]:
        assert campaign_days(c, payload) == [], payload
    assert c.execute("SELECT count(*) FROM campaigns").fetchone()[0] == 4
    assert [r["channel"] for r in channel_kpis(c, min_spend=0)] == ["email", "search", "social"]
    assert c.execute("SELECT count(*) FROM daily_stats").fetchone()[0] == 4

def test_random_rows():
    """Random campaigns and stats (different at every test run) match a Python recomputation."""
    rnd = _random.Random(SEED)
    c = _sqlite3.connect(":memory:")
    c.executescript("CREATE TABLE campaigns(campaign_id TEXT, name TEXT, channel TEXT, owner TEXT); CREATE TABLE daily_stats(campaign_id TEXT, day TEXT, spend REAL, clicks INTEGER, conversions INTEGER);")
    expected = {}
    for i in range(12):
        cid = f"C{i}"
        channel = rnd.choice(["search", "social", "email"])
        c.execute("INSERT INTO campaigns VALUES (?,?,?,?)", (cid, f"Name {i}", channel, None))
        e = expected.setdefault(channel, {"campaigns": 0, "days": 0, "spend": 0.0, "conversions": 0, "missing_conversions": 0})
        e["campaigns"] += 1
        for d in range(rnd.randint(0, 3)):
            spend = round(rnd.random() * 50, 2)
            conv = None if rnd.random() < 0.3 else rnd.randint(0, 8)
            c.execute("INSERT INTO daily_stats VALUES (?,?,?,?,?)", (cid, f"2026-11-{10 + d:02d}", spend, rnd.randint(0, 100), conv))
            e["days"] += 1
            e["spend"] += spend
            if conv is None:
                e["missing_conversions"] += 1
            else:
                e["conversions"] += conv
    got = channel_kpis(c, min_spend=0)
    assert [r["channel"] for r in got] == sorted(expected)
    for r in got:
        e = expected[r["channel"]]
        assert r["campaigns"] == e["campaigns"] and r["days"] == e["days"] and r["missing_conversions"] == e["missing_conversions"]
        assert r["conversions"] == e["conversions"] and abs(r["spend"] - round(e["spend"], 2)) < 0.011, (r, e)
`,
      wrong: [
        `import sqlite3

def channel_kpis(conn, min_spend=0.0):
    rows = conn.execute("SELECT c.channel, COUNT(DISTINCT c.campaign_id), COUNT(*), COALESCE(SUM(s.spend), 0), COALESCE(SUM(s.conversions), 0), 0 FROM campaigns c LEFT JOIN daily_stats s ON s.campaign_id = c.campaign_id GROUP BY c.channel HAVING COALESCE(SUM(s.spend), 0) >= ? ORDER BY c.channel", (float(min_spend),)).fetchall()
    return [{"channel": r[0], "campaigns": int(r[1]), "days": int(r[2]), "spend": round(float(r[3]), 2), "conversions": int(r[4]), "missing_conversions": int(r[5])} for r in rows]


def campaign_days(conn, campaign_id):
    rows = conn.execute(f"SELECT day, spend, clicks, conversions FROM daily_stats WHERE campaign_id = '{campaign_id}' ORDER BY day").fetchall()
    return [{"day": r[0], "spend": round(float(r[1]), 2), "clicks": int(r[2]), "conversions": None if r[3] is None else int(r[3])} for r in rows]


conn = sqlite3.connect(":memory:")
conn.executescript("CREATE TABLE campaigns(campaign_id TEXT, name TEXT, channel TEXT, owner TEXT); CREATE TABLE daily_stats(campaign_id TEXT, day TEXT, spend REAL, clicks INTEGER, conversions INTEGER);")
print(channel_kpis(conn), campaign_days(conn, "C1"))
`,
        `import sqlite3

def channel_kpis(conn, min_spend=0.0):
    rows = conn.execute("SELECT c.channel, COUNT(DISTINCT c.campaign_id), COUNT(s.day), SUM(s.spend), SUM(s.conversions), SUM(CASE WHEN s.day IS NOT NULL AND s.conversions IS NULL THEN 1 ELSE 0 END) FROM campaigns c LEFT JOIN daily_stats s ON s.campaign_id = c.campaign_id GROUP BY c.channel HAVING SUM(s.spend) >= ? ORDER BY c.channel", (float(min_spend),)).fetchall()
    return [{"channel": r[0], "campaigns": int(r[1]), "days": int(r[2]), "spend": round(float(r[3]), 2), "conversions": int(r[4]), "missing_conversions": int(r[5])} for r in rows]


def campaign_days(conn, campaign_id):
    rows = conn.execute("SELECT day, spend, clicks, conversions FROM daily_stats WHERE campaign_id = ? ORDER BY day", (campaign_id,)).fetchall()
    return [{"day": r[0], "spend": round(float(r[1]), 2), "clicks": int(r[2]), "conversions": None if r[3] is None else int(r[3])} for r in rows]


conn = sqlite3.connect(":memory:")
conn.executescript("CREATE TABLE campaigns(campaign_id TEXT, name TEXT, channel TEXT, owner TEXT); CREATE TABLE daily_stats(campaign_id TEXT, day TEXT, spend REAL, clicks INTEGER, conversions INTEGER);")
print(channel_kpis(conn), campaign_days(conn, "C1"))
`,
      ],
      hints: [
        "Start FROM campaigns c LEFT JOIN daily_stats s ON s.campaign_id = c.campaign_id, GROUP BY c.channel. COUNT(s.day) counts real stats rows; COUNT(*) would count the unmatched row as 1.",
        "Use COALESCE(SUM(s.spend), 0), COALESCE(SUM(s.conversions), 0) and SUM(CASE WHEN s.day IS NOT NULL AND s.conversions IS NULL THEN 1 ELSE 0 END). Filter totals with HAVING ... >= ? and pass min_spend as the parameter.",
        "In campaign_days use WHERE campaign_id = ? with (campaign_id,) passed separately to execute, and ORDER BY day. Never put input inside an f-string.",
      ],
      docs: [
        ["LEFT JOIN and NULL aggregates", "An unmatched left row has NULL right columns. COUNT(column) skips NULL, SUM ignores NULL, so COALESCE turns an all-NULL sum into 0 and a CASE counts missing values."],
        ["GROUP BY and HAVING", "WHERE filters rows before grouping; HAVING filters groups after aggregation, so a spend threshold on SUM(spend) belongs in HAVING."],
        ["Parameterised queries", "The ? placeholder sends values separately from SQL text. Quotes or SQL keywords in the value are data, not code — this is the basic defence against SQL injection."],
      ],
      takeaway: "SQL answers are trustworthy when joins, NULLs and parameters follow explicit rules.",
      skill: "python.sql-from-python.write",
      objectives: { test_parameterised_no_injection: "python.sql-from-python.interpret", test_null_and_left_join_semantics: "python.data-validation.write" },
    },
    {
      id: "py6.transform",
      version: 1,
      kind: "function",
      project: "api-data-pipeline",
      title: "Validate, normalise and deduplicate API records",
      mobile: ["py-10", "py-web-1"],
      concepts: ["data-engineering-pipelines", "data-validation", "csv-and-json-stdlib"],
      goal: "Turn raw order records from API pages into clean rows, keep the first valid occurrence of each id, preserve missing discounts as None, and return every rejected record with its reasons.",
      instructions: [
        "Write transform_orders(records) returning {\"rows\": [...], \"rejects\": [...]}. Each raw record should be a dictionary with id, campaign, channel, day, amount and optional discount. A non-dictionary record is rejected with problems [\"invalid record\"] and id None.",
        "Validate in this problem order, appending only failing checks: \"invalid id\" (not a non-empty string after strip), \"invalid campaign\" (not a non-empty string after strip and whitespace collapse), \"invalid channel\" (not one of search, social, email, direct after strip and lowercasing), \"invalid day\" (not a real ISO YYYY-MM-DD date), \"invalid amount\" (bool, non-finite, negative, non-numeric, or string not matching digits with at most two decimals; strings like \"45.5\" are valid, \"1,200\" and \"12.345\" are not), \"invalid discount\" (if absent, None or blank string it is valid and stays None; otherwise it follows the same numeric rules and must be <= amount).",
        "Normalise accepted rows: id stripped; campaign stripped with internal whitespace collapsed; channel lowercased; day canonical YYYY-MM-DD; amount rounded to 2 decimals as float; discount None or rounded to 2 decimals as float (a real 0 stays 0.0, distinct from None). Output rows keep input order and have exactly the six keys id, campaign, channel, day, amount, discount.",
        "Duplicates: after a record passes all field checks, if its id was already accepted, reject it with problems [\"duplicate id\"] (first valid occurrence wins). Only accepted ids enter the seen set, so an earlier invalid record does not block a later valid one. Each reject is {\"index\": i, \"id\": stripped id string or None, \"problems\": [...]} where index is the 0-based position in records.",
      ],
      starter: `import math
import re
from datetime import date


def transform_orders(records):
    ...


print(transform_orders([{"id": "O-1", "campaign": " Brand ", "channel": "SEARCH", "day": "2026-11-02", "amount": "12.50", "discount": None}]))
`,
      solution: `import math
import re
from datetime import date

CHANNELS = {"search", "social", "email", "direct"}
MONEY = re.compile(r"^[0-9]+(\\.[0-9]{1,2})?$")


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


print(transform_orders([{"id": "O-1", "campaign": " Brand ", "channel": "SEARCH", "day": "2026-11-02", "amount": "12.50", "discount": None}]))
`,
      tests: `import random as _random

def _raw(**kw):
    base = {"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": "10.00", "discount": None}
    base.update(kw)
    return base

def test_valid_examples_and_missing_values():
    """Normalisation trims/collapses text, lowercases channel, converts money, and keeps missing discount as None (not 0)."""
    records = [
        _raw(id=" A1 ", campaign="  Brand   Search ", channel="SEARCH", day="2026-11-02", amount="120.5"),
        _raw(id="A2", campaign="Social", channel="social", amount=80, discount=None),
        _raw(id="A3", campaign="Email", channel="email", amount="45.50", discount=""),
        _raw(id="A4", campaign="Direct", channel="direct", amount=60, discount="0"),
        _raw(id="A5", campaign="Social", channel="social", amount="10", discount="2.5"),
    ]
    got = transform_orders(records)
    assert got["rejects"] == []
    assert got["rows"] == [
        {"id": "A1", "campaign": "Brand Search", "channel": "search", "day": "2026-11-02", "amount": 120.5, "discount": None},
        {"id": "A2", "campaign": "Social", "channel": "social", "day": "2026-11-02", "amount": 80.0, "discount": None},
        {"id": "A3", "campaign": "Email", "channel": "email", "day": "2026-11-02", "amount": 45.5, "discount": None},
        {"id": "A4", "campaign": "Direct", "channel": "direct", "day": "2026-11-02", "amount": 60.0, "discount": 0.0},
        {"id": "A5", "campaign": "Social", "channel": "social", "day": "2026-11-02", "amount": 10.0, "discount": 2.5},
    ]

def test_rejects_each_problem():
    """Every invalid field is reported with the expected problem name, and invalid records never become rows."""
    records = [
        _raw(id=""), _raw(id=" X1", campaign="   "), _raw(id="X2", channel="affiliate"), _raw(id="X3", day="2026-02-30"),
        _raw(id="X4", amount="-5"), _raw(id="X5", amount="12.345"), _raw(id="X6", amount="1,200"),
        _raw(id="X7", amount=True), _raw(id="X8", amount="100", discount="120"), _raw(id="X9", discount="-1"),
        _raw(id="X10", day="2026-1-2"), _raw(id=12), None, [],
    ]
    got = transform_orders(records)
    assert got["rows"] == []
    assert got["rejects"] == [
        {"index": 0, "id": None, "problems": ["invalid id"]},
        {"index": 1, "id": "X1", "problems": ["invalid campaign"]},
        {"index": 2, "id": "X2", "problems": ["invalid channel"]},
        {"index": 3, "id": "X3", "problems": ["invalid day"]},
        {"index": 4, "id": "X4", "problems": ["invalid amount"]},
        {"index": 5, "id": "X5", "problems": ["invalid amount"]},
        {"index": 6, "id": "X6", "problems": ["invalid amount"]},
        {"index": 7, "id": "X7", "problems": ["invalid amount"]},
        {"index": 8, "id": "X8", "problems": ["invalid discount"]},
        {"index": 9, "id": "X9", "problems": ["invalid discount"]},
        {"index": 10, "id": "X10", "problems": ["invalid day"]},
        {"index": 11, "id": None, "problems": ["invalid id"]},
        {"index": 12, "id": None, "problems": ["invalid record"]},
        {"index": 13, "id": None, "problems": ["invalid record"]},
    ], got["rejects"]

def test_duplicates_first_valid_wins():
    """The first valid occurrence of an id is kept; later duplicates are rejected; an earlier invalid row does not claim the id."""
    records = [
        _raw(id="A1", amount="10"), _raw(id="A1", amount="999"),
        _raw(id="B1", campaign=""), _raw(id="B1", amount="20"),
        _raw(id="C1", amount="5"), _raw(id="C1", amount="-1"),
    ]
    got = transform_orders(records)
    assert [r["id"] for r in got["rows"]] == ["A1", "B1", "C1"]
    assert got["rows"][0]["amount"] == 10.0 and got["rows"][1]["amount"] == 20.0
    assert got["rejects"] == [
        {"index": 1, "id": "A1", "problems": ["duplicate id"]},
        {"index": 2, "id": "B1", "problems": ["invalid campaign"]},
        {"index": 5, "id": "C1", "problems": ["invalid amount"]},
    ], got["rejects"]

def test_random_valid_records():
    """Random valid records (different at every test run) preserve order and normalised values."""
    rnd = _random.Random(SEED)
    expected = []
    for i in range(25):
        amount = round(rnd.random() * 200, 2)
        discount = rnd.choice([None, "", "0", round(rnd.random() * amount, 2)])
        raw = {"id": f" R{i} ", "campaign": f"  Camp   {i} ", "channel": rnd.choice(["Search", "SOCIAL", "email", "Direct"]), "day": f"2026-11-{rnd.randint(10, 28):02d}", "amount": f"{amount:.2f}", "discount": discount}
        exp_discount = None if discount in (None, "") else round(float(discount), 2)
        expected.append({"id": f"R{i}", "campaign": f"Camp {i}", "channel": raw["channel"].lower(), "day": raw["day"], "amount": round(amount, 2), "discount": exp_discount})
    got = transform_orders([{"id": f" R{i} ", "campaign": f"  Camp   {i} ", "channel": r["channel"].upper() if i % 2 else r["channel"], "day": r["day"], "amount": f"{r['amount']:.2f}", "discount": ("" if r["discount"] is None else r["discount"])} for i, r in enumerate(expected)])
    assert got["rejects"] == [] and got["rows"] == expected
`,
      wrong: [
        `import math
import re
from datetime import date


def transform_orders(records):
    rows = []
    for raw in records:
        if not isinstance(raw, dict):
            continue
        if not raw.get("id") or not raw.get("campaign") or not raw.get("day") or not raw.get("amount"):
            continue
        rows.append({"id": raw["id"].strip(), "campaign": " ".join(raw["campaign"].split()), "channel": raw.get("channel", "").strip().lower(), "day": raw["day"], "amount": round(float(raw["amount"]), 2), "discount": round(float(raw["discount"]), 2) if raw.get("discount") else 0.0})
    return {"rows": rows, "rejects": []}


print(transform_orders([{"id": "O-1", "campaign": " Brand ", "channel": "SEARCH", "day": "2026-11-02", "amount": "12.50", "discount": None}]))
`,
        `import math
import re
from datetime import date


def transform_orders(records):
    rows, rejects, seen = [], [], set()
    for i, raw in enumerate(records or []):
        if not isinstance(raw, dict):
            rejects.append({"index": i, "id": None, "problems": ["invalid record"]})
            continue
        rid = raw.get("id").strip() if isinstance(raw.get("id"), str) and raw.get("id").strip() else None
        if rid in seen:
            continue
        if rid is None or not isinstance(raw.get("campaign"), str) or not raw["campaign"].strip():
            rejects.append({"index": i, "id": rid, "problems": ["invalid id" if rid is None else "invalid campaign"]})
            continue
        try:
            day = date.fromisoformat(raw.get("day")).isoformat()
        except Exception:
            rejects.append({"index": i, "id": rid, "problems": ["invalid day"]})
            continue
        try:
            amount = round(float(raw.get("amount")), 2)
            if amount < 0:
                raise ValueError
        except Exception:
            rejects.append({"index": i, "id": rid, "problems": ["invalid amount"]})
            continue
        channel = raw.get("channel", "").strip().lower() if isinstance(raw.get("channel"), str) else ""
        if channel not in {"search", "social", "email", "direct"}:
            rejects.append({"index": i, "id": rid, "problems": ["invalid channel"]})
            continue
        discount = raw.get("discount")
        discount = None if discount in (None, "") else round(float(discount), 2)
        if discount is not None and (discount < 0 or discount > amount):
            rejects.append({"index": i, "id": rid, "problems": ["invalid discount"]})
            continue
        seen.add(rid)
        rows.append({"id": rid, "campaign": " ".join(raw["campaign"].split()), "channel": channel, "day": day, "amount": amount, "discount": discount})
    return {"rows": rows, "rejects": rejects}


print(transform_orders([{"id": "O-1", "campaign": " Brand ", "channel": "SEARCH", "day": "2026-11-02", "amount": "12.50", "discount": None}]))
`,
      ],
      hints: [
        "Validate every field first and append problems in the stated order; only append a row when problems is empty. Handle non-dict records separately with ['invalid record'].",
        "For money: reject bool before int, reject non-finite or negative numbers, and accept strings matching ^[0-9]+(\\.[0-9]{1,2})?$ after strip. Missing discount (None, absent key, or blank string) becomes None; 0 is kept as 0.0.",
        "Check duplicates after field validation using a seen set of accepted ids. Build reject objects with index, id (or None) and problems. Check discount <= amount only when amount is valid.",
      ],
      docs: [
        ["Validate, then transform", "Rejecting bad rows with explicit reasons keeps the accepted data trustworthy and makes the rejects report actionable."],
        ["Missing vs zero", "A missing discount is unknown (None); 0 means a known full discount. Collapsing one into the other changes revenue and analysis."],
        ["Idempotent keys", "A stable id lets a later load deduplicate and update the same record instead of appending duplicates."],
      ],
      takeaway: "Dirty API records become trustworthy only through explicit rules, visible rejects and a clear missing-value policy.",
      skill: "python.data-engineering-pipelines.write",
      objectives: { test_rejects_each_problem: "python.data-validation.write", test_duplicates_first_valid_wins: "python.data-engineering-pipelines.write" },
    },
    {
      id: "py6.load-sqlite",
      version: 2,
      kind: "function",
      project: "api-data-pipeline",
      title: "Idempotent load into SQLite",
      mobile: ["py-sql-1", "py-data-1"],
      concepts: ["data-engineering-pipelines", "sql-from-python", "exception-handling"],
      goal: "Load clean order rows into SQLite so rerunning the same input changes nothing, corrected rows update in place, NULL discounts stay NULL, and an invalid batch rolls back entirely.",
      instructions: [
        "Write load_orders(conn, rows). Validate every row before writing: each must be a dict with keys id, campaign, channel, day, amount and optional discount. id/campaign/channel/day must be non-empty strings; amount must be a finite non-negative number (not bool); discount must be None or a finite number between 0 and amount. If any row is invalid, raise ValueError naming the row index, and leave the database unchanged.",
        "Create the table orders if it does not exist: id TEXT PRIMARY KEY, campaign TEXT NOT NULL, channel TEXT NOT NULL, day TEXT NOT NULL, amount REAL NOT NULL CHECK (amount >= 0), discount REAL CHECK (discount IS NULL OR (discount >= 0 AND discount <= amount)).",
        "Inside one transaction, upsert every row: INSERT ... ON CONFLICT(id) DO UPDATE SET campaign = excluded.campaign, channel = excluded.channel, day = excluded.day, amount = excluded.amount, discount = excluded.discount. Missing discount must be stored as SQL NULL, never 0. Return the total number of rows currently in orders (an integer).",
        "Rerunning with the same rows must leave the same row count and values; rerunning with a changed amount for an existing id must update that row; rows not in the current batch must not be deleted.",
      ],
      starter: `import sqlite3


def load_orders(conn, rows):
    ...


conn = sqlite3.connect(":memory:")
rows = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 10.0, "discount": None}]
print(load_orders(conn, rows), load_orders(conn, rows))
`,
      solution: `import math
import sqlite3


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
    return (row["id"].strip(), row["campaign"].strip(), row["channel"].strip(), row["day"].strip(), round(float(amount), 2), None if discount is None else round(float(discount), 2))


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


conn = sqlite3.connect(":memory:")
rows = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 10.0, "discount": None}]
print(load_orders(conn, rows), load_orders(conn, rows))
`,
      tests: `import sqlite3 as _sqlite3
import random as _random

def _row(i, amount=10.0, discount=None, **kw):
    base = {"id": f"O-{i}", "campaign": f"Campaign {i}", "channel": "search", "day": f"2026-11-{10 + i:02d}", "amount": amount, "discount": discount}
    base.update(kw)
    return base

def test_initial_load_and_schema():
    """Rows are inserted once; querying shows values and NULL discounts; the orders table exists."""
    c = _sqlite3.connect(":memory:")
    rows = [_row(1, 10.0, None), _row(2, 20.5, 2.5), _row(3, 0, 0)]
    assert load_orders(c, rows) == 3
    got = c.execute("SELECT id, campaign, channel, day, amount, discount FROM orders ORDER BY id").fetchall()
    assert got == [
        ("O-1", "Campaign 1", "search", "2026-11-11", 10.0, None),
        ("O-2", "Campaign 2", "search", "2026-11-12", 20.5, 2.5),
        ("O-3", "Campaign 3", "search", "2026-11-13", 0.0, 0.0),
    ], got

def test_idempotent_rerun_and_update():
    """Loading the same rows twice changes nothing; a modified row updates in place; other rows stay."""
    c = _sqlite3.connect(":memory:")
    first = [_row(1, 10.0, None), _row(2, 20.0, 5.0)]
    assert load_orders(c, first) == 2
    before = c.execute("SELECT * FROM orders ORDER BY id").fetchall()
    assert load_orders(c, first) == 2
    assert c.execute("SELECT * FROM orders ORDER BY id").fetchall() == before
    changed = [_row(2, 25.0, 5.0, campaign="Renamed")]
    assert load_orders(c, changed) == 2
    got = c.execute("SELECT id, campaign, amount FROM orders ORDER BY id").fetchall()
    assert got == [("O-1", "Campaign 1", 10.0), ("O-2", "Renamed", 25.0)], got

def test_invalid_rolls_back_all():
    """One invalid row raises ValueError before writing, leaving existing rows untouched."""
    c = _sqlite3.connect(":memory:")
    assert load_orders(c, [_row(1)]) == 1
    before = c.execute("SELECT * FROM orders").fetchall()
    for bad in [
        [_row(2), _row(3, -1)],
        [_row(2), {"id": "O-3", "campaign": "C", "channel": "search", "amount": 1}],
        [_row(2, discount=5, amount=2)],
        [_row(2, amount=True)],
        [_row(2, campaign="")],
    ]:
        try:
            load_orders(c, bad)
        except ValueError:
            pass
        else:
            raise AssertionError(f"invalid batch accepted: {bad}")
        assert c.execute("SELECT * FROM orders").fetchall() == before

def test_null_vs_zero_discount_stored_distinctly():
    """A missing discount is SQL NULL while a real zero is 0.0."""
    c = _sqlite3.connect(":memory:")
    load_orders(c, [_row(1, 10, None), _row(2, 10, 0)])
    got = dict(c.execute("SELECT id, discount FROM orders ORDER BY id").fetchall())
    assert got["O-1"] is None and got["O-2"] == 0.0, got
    assert c.execute("SELECT count(*) FROM orders WHERE discount IS NULL").fetchone()[0] == 1

def test_random_upserts():
    """Random batches and updates (different at every test run) converge to the latest values."""
    rnd = _random.Random(SEED)
    c = _sqlite3.connect(":memory:")
    expected = {}
    for round_no in range(4):
        batch = []
        for i in rnd.sample(range(12), 6):
            amount = round(rnd.random() * 100, 2)
            discount = rnd.choice([None, 0, round(rnd.random() * amount, 2)])
            row = _row(i, amount, discount)
            batch.append(row)
            expected[row["id"]] = (row["campaign"], float(amount), discount)
        assert load_orders(c, batch) == len(expected)
    rows = c.execute("SELECT id, campaign, amount, discount FROM orders ORDER BY id").fetchall()
    assert len(rows) == len(expected)
    for rid, campaign, amount, discount in rows:
        exp_c, exp_a, exp_d = expected[rid]
        assert campaign == exp_c and abs(amount - exp_a) < 1e-9 and (discount is None if exp_d is None else abs(discount - exp_d) < 1e-9)
`,
      wrong: [
        `import sqlite3


def load_orders(conn, rows):
    conn.execute("CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, campaign TEXT NOT NULL, channel TEXT NOT NULL, day TEXT NOT NULL, amount REAL NOT NULL, discount REAL)")
    for r in rows:
        conn.execute("INSERT INTO orders VALUES (?,?,?,?,?,?)", (r["id"], r["campaign"], r["channel"], r["day"], r["amount"], r.get("discount")))
    conn.commit()
    return conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]


conn = sqlite3.connect(":memory:")
rows = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 10.0, "discount": None}]
print(load_orders(conn, rows), load_orders(conn, rows))
`,
        `import math
import sqlite3


def load_orders(conn, rows):
    clean = []
    for i, row in enumerate(rows or []):
        if not isinstance(row, dict) or not all(row.get(k) for k in ("id", "campaign", "channel", "day")):
            raise ValueError(f"bad row {i}")
        if not isinstance(row.get("amount"), (int, float)) or row["amount"] < 0:
            raise ValueError(f"bad row {i}")
        clean.append((row["id"], row["campaign"], row["channel"], row["day"], float(row["amount"]), 0.0 if row.get("discount") is None else float(row["discount"])))
    with conn:
        conn.execute("CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, campaign TEXT NOT NULL, channel TEXT NOT NULL, day TEXT NOT NULL, amount REAL NOT NULL, discount REAL)")
        conn.executemany("INSERT OR IGNORE INTO orders VALUES (?,?,?,?,?,?)", clean)
    return conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]


conn = sqlite3.connect(":memory:")
rows = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 10.0, "discount": None}]
print(load_orders(conn, rows), load_orders(conn, rows))
`,
      ],
      hints: [
        "Validate and convert all rows into tuples before opening the transaction; then a bad row raises before any SQL writes run. Use math.isfinite and reject bool explicitly.",
        "Create the table with IF NOT EXISTS and the primary key on id. Use INSERT ... ON CONFLICT(id) DO UPDATE SET each column = excluded.column; keep the six values bound with ?.",
        "The with conn: block commits on success and rolls back on error. Convert None discount to None (SQL NULL), not 0.0. Return SELECT COUNT(*) after the block.",
      ],
      docs: [
        ["Upsert", "INSERT ... ON CONFLICT(id) DO UPDATE makes loading repeatable: same ids update in place, new ids insert, row count does not grow on reruns."],
        ["Transactions", "A connection context manager commits if the block succeeds and rolls back on error. Validating all rows before writing avoids partial batches."],
        ["NULL in SQLite", "Python None binds to SQL NULL and comes back as None; 0.0 is a real number. The CHECK allows NULL or 0 <= discount <= amount."],
      ],
      takeaway: "Idempotence means the same input twice leaves the same database state — and a corrected input updates cleanly.",
      skill: "python.data-engineering-pipelines.write",
      objectives: { test_invalid_rolls_back_all: "python.exception-handling.write", test_idempotent_rerun_and_update: "python.data-engineering-pipelines.interpret" },
    },
    {
      id: "py6.export",
      version: 2,
      kind: "function",
      project: "api-data-pipeline",
      title: "Deterministic CSV and JSON exports",
      mobile: ["py-13", "py-data-1"],
      concepts: ["data-engineering-pipelines", "csv-and-json-stdlib", "files-and-paths"],
      goal: "Export clean order rows to orders.csv and orders.json in a stable order, with two-decimal amounts, quoted text and NULL discounts preserved (empty in CSV, null in JSON).",
      instructions: [
        "Write export_orders(rows, out_dir) writing out_dir/orders.csv and out_dir/orders.json (create the directory if needed) and returning {\"csv\": csv_path, \"json\": json_path, \"count\": number_of_rows}.",
        "Each row must be a dictionary with id, campaign, channel, day and amount; discount is optional and defaults to None. Validate: required strings non-empty, amount finite and >= 0, discount None/\"\" or finite between 0 and amount. Raise ValueError on invalid rows. Treat a missing/None/blank discount as None — never convert it to zero.",
        "Sort rows by id before writing, so the output does not depend on input order. CSV: header id,campaign,channel,day,amount,discount with Unix newlines, UTF-8, csv module quoting for commas/quotes/newlines; format amount and non-null discount with two decimals (e.g. 45.50), and write an empty field for a None discount. JSON: {\"schema\": \"skilltrail.api-pipeline.orders\", \"version\": 1, \"count\": n, \"orders\": [...]} where orders are the sorted rows with numeric amount, discount as null or number, ids and text unchanged; UTF-8, readable indentation, trailing newline.",
        "Exporting the same rows twice, or the same rows in a different input order, must produce byte-identical CSV and JSON files. Empty rows produce a header-only CSV and count 0 in JSON.",
      ],
      starter: `import csv
import json
import math
import os


FIELDS = ["id", "campaign", "channel", "day", "amount", "discount"]


def export_orders(rows, out_dir):
    ...


ROWS = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 45.5, "discount": None}]
print(export_orders(ROWS, "/data/export-demo"))
`,
      solution: `import csv
import json
import math
import os


FIELDS = ["id", "campaign", "channel", "day", "amount", "discount"]


def _clean_rows(rows):
    clean = []
    for i, row in enumerate(rows or []):
        if not isinstance(row, dict):
            raise ValueError(f"row {i}: not a dictionary")
        for key in ("id", "campaign", "channel", "day"):
            if not isinstance(row.get(key), str) or not row[key].strip():
                raise ValueError(f"row {i}: {key} must be a non-empty string")
        amount = row.get("amount")
        if not isinstance(amount, (int, float)) or isinstance(amount, bool) or not math.isfinite(amount) or amount < 0:
            raise ValueError(f"row {i}: invalid amount")
        amount = round(float(amount), 2)
        raw = row.get("discount")
        if raw is None or (isinstance(raw, str) and raw.strip() == ""):
            discount = None
        else:
            if isinstance(raw, (int, float)) and not isinstance(raw, bool) and math.isfinite(raw) and 0 <= raw <= amount:
                discount = round(float(raw), 2)
            elif isinstance(raw, str):
                try:
                    value = float(raw.strip())
                except ValueError:
                    raise ValueError(f"row {i}: invalid discount") from None
                if not math.isfinite(value) or value < 0 or value > amount + 1e-9:
                    raise ValueError(f"row {i}: invalid discount")
                discount = round(value, 2)
            else:
                raise ValueError(f"row {i}: invalid discount")
        clean.append({"id": row["id"], "campaign": row["campaign"], "channel": row["channel"], "day": row["day"], "amount": amount, "discount": discount})
    return sorted(clean, key=lambda r: r["id"])


def export_orders(rows, out_dir):
    clean = _clean_rows(rows)
    os.makedirs(out_dir, exist_ok=True)
    csv_path = os.path.join(out_dir, "orders.csv")
    json_path = os.path.join(out_dir, "orders.json")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\\n")
        writer.writeheader()
        for r in clean:
            writer.writerow({
                "id": r["id"], "campaign": r["campaign"], "channel": r["channel"], "day": r["day"],
                "amount": f"{r['amount']:.2f}",
                "discount": "" if r["discount"] is None else f"{r['discount']:.2f}",
            })
    payload = {"schema": "skilltrail.api-pipeline.orders", "version": 1, "count": len(clean), "orders": clean}
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\\n")
    return {"csv": csv_path, "json": json_path, "count": len(clean)}


ROWS = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 45.5, "discount": None}]
print(export_orders(ROWS, "/data/export-demo"))
`,
      tests: `import csv as _csv
import json as _json
import os as _os
import random as _random
import shutil as _shutil
import tempfile as _tempfile

FIELDS = ["id", "campaign", "channel", "day", "amount", "discount"]

def _row(i, amount=10.0, discount=None, **kw):
    base = {"id": f"O-{i}", "campaign": f"Campaign {i}", "channel": "search", "day": f"2026-11-{10 + i:02d}", "amount": amount, "discount": discount}
    base.update(kw)
    return base

def _dir():
    return _tempfile.mkdtemp(prefix="skilltrail-export-")

def test_writes_sorted_csv_and_json():
    """Both files are sorted by id; amounts have two decimals; None discount is empty in CSV and null in JSON."""
    d = _dir()
    try:
        rows = [_row(2, 45.5, None), _row(1, 200, 0), _row(3, 80, 5)]
        got = export_orders(rows, d)
        assert got["count"] == 3 and got["csv"] == _os.path.join(d, "orders.csv") and got["json"] == _os.path.join(d, "orders.json")
        with open(got["csv"], encoding="utf-8", newline="") as f:
            raw = f.read()
        assert raw.endswith("\\n") and "\\r\\n" not in raw
        with open(got["csv"], encoding="utf-8", newline="") as f:
            cr = list(_csv.DictReader(f))
        assert [r["id"] for r in cr] == ["O-1", "O-2", "O-3"], cr
        assert list(cr[0].keys()) == FIELDS
        assert cr[0]["amount"] == "200.00" and cr[0]["discount"] == "0.00"
        assert cr[1]["amount"] == "45.50" and cr[1]["discount"] == ""
        with open(got["json"], encoding="utf-8") as f:
            payload = _json.load(f)
        assert payload["schema"] == "skilltrail.api-pipeline.orders" and payload["version"] == 1 and payload["count"] == 3
        assert [r["id"] for r in payload["orders"]] == ["O-1", "O-2", "O-3"]
        assert payload["orders"][0]["discount"] == 0.0 and payload["orders"][1]["discount"] is None and payload["orders"][2]["discount"] == 5.0
        assert payload["orders"][1]["amount"] == 45.5
    finally:
        _shutil.rmtree(d, ignore_errors=True)

def test_deterministic_and_empty():
    """Byte-identical outputs across reruns and input orders; empty rows give a header-only CSV and count 0 JSON."""
    d = _dir()
    try:
        rows = [_row(3), _row(1, discount=0), _row(2, 12.5, 1.25)]
        a = export_orders(rows, d)
        with open(a["csv"], "rb") as f: csv1 = f.read()
        with open(a["json"], "rb") as f: json1 = f.read()
        b = export_orders(list(reversed(rows)), d)
        with open(b["csv"], "rb") as f: csv2 = f.read()
        with open(b["json"], "rb") as f: json2 = f.read()
        assert csv1 == csv2 and json1 == json2, "export changed with input order"
        c = export_orders([], d)
        assert c["count"] == 0
        with open(c["csv"], encoding="utf-8", newline="") as f:
            lines = f.read().splitlines()
        assert lines == [",".join(FIELDS)], lines
        with open(c["json"], encoding="utf-8") as f:
            empty = _json.load(f)
        assert empty["orders"] == [] and empty["count"] == 0
    finally:
        _shutil.rmtree(d, ignore_errors=True)

def test_missing_discount_defaults_none():
    """A row without a discount key is exported as empty CSV field and JSON null, not zero."""
    d = _dir()
    try:
        row = {"id": "O-9", "campaign": "Brand", "channel": "social", "day": "2026-11-02", "amount": 15}
        got = export_orders([row], d)
        with open(got["csv"], encoding="utf-8", newline="") as f:
            cr = list(_csv.DictReader(f))[0]
        assert cr["discount"] == "" and cr["amount"] == "15.00", cr
        with open(got["json"], encoding="utf-8") as f:
            assert _json.load(f)["orders"][0]["discount"] is None
    finally:
        _shutil.rmtree(d, ignore_errors=True)

def test_quoting_and_invalid_rows():
    """Commas, quotes and newlines in campaign names round-trip through CSV; invalid rows raise ValueError."""
    d = _dir()
    try:
        name = 'Brand, "Q4"\\nline'
        got = export_orders([_row(1, campaign=name)], d)
        with open(got["csv"], encoding="utf-8", newline="") as f:
            assert list(_csv.DictReader(f))[0]["campaign"] == name
        with open(got["json"], encoding="utf-8") as f:
            assert _json.load(f)["orders"][0]["campaign"] == name
        for bad in [[_row(1, -1)], [_row(1, discount=50, amount=2)], [{"id": "X"}], [None]]:
            try:
                export_orders(bad, d)
            except ValueError:
                pass
            else:
                raise AssertionError(f"invalid rows accepted: {bad}")
    finally:
        _shutil.rmtree(d, ignore_errors=True)

def test_random_rows_shuffled():
    """Random rows (different at every test run) export identically after shuffling."""
    rnd = _random.Random(SEED)
    d = _dir()
    try:
        rows = [_row(i, round(2 + rnd.random() * 98, 2), rnd.choice([None, 0, 1.5])) for i in range(20)]
        a = export_orders(rows, d)
        with open(a["json"], "rb") as f: j1 = f.read()
        rnd.shuffle(rows)
        b = export_orders(rows, d)
        with open(b["json"], "rb") as f: j2 = f.read()
        assert j1 == j2 and b["count"] == 20
        payload = _json.loads(j2)
        assert [r["id"] for r in payload["orders"]] == sorted(r["id"] for r in rows)
    finally:
        _shutil.rmtree(d, ignore_errors=True)
`,
      wrong: [
        `import csv
import json
import os

FIELDS = ["id", "campaign", "channel", "day", "amount", "discount"]


def export_orders(rows, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    rows = sorted(rows, key=lambda r: r["id"])
    csv_path = os.path.join(out_dir, "orders.csv")
    json_path = os.path.join(out_dir, "orders.json")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\\n"); w.writeheader()
        for r in rows:
            w.writerow({**r, "amount": f"{float(r['amount']):.2f}", "discount": f"{float(r.get('discount') or 0):.2f}"})
    out = [{"id": r["id"], "campaign": r["campaign"], "channel": r["channel"], "day": r["day"], "amount": round(float(r["amount"]), 2), "discount": round(float(r.get("discount") or 0), 2)} for r in rows]
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump({"schema": "skilltrail.api-pipeline.orders", "version": 1, "count": len(out), "orders": out}, f, indent=2); f.write("\\n")
    return {"csv": csv_path, "json": json_path, "count": len(out)}


ROWS = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 45.5, "discount": None}]
print(export_orders(ROWS, "/data/export-demo"))
`,
        `import csv
import json
import os

FIELDS = ["id", "campaign", "channel", "day", "amount", "discount"]


def export_orders(rows, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    rows = list(rows)
    csv_path = os.path.join(out_dir, "orders.csv")
    json_path = os.path.join(out_dir, "orders.json")
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\\n"); w.writeheader()
        for r in rows:
            w.writerow({**r, "amount": f"{float(r['amount']):.2f}", "discount": "" if r.get("discount") is None else f"{float(r['discount']):.2f}"})
    out = [{"id": r["id"], "campaign": r["campaign"], "channel": r["channel"], "day": r["day"], "amount": round(float(r["amount"]), 2), "discount": None if r.get("discount") is None else round(float(r["discount"]), 2)} for r in rows]
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump({"schema": "skilltrail.api-pipeline.orders", "version": 1, "count": len(out), "orders": out}, f, indent=2); f.write("\\n")
    return {"csv": csv_path, "json": json_path, "count": len(out)}


ROWS = [{"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 45.5, "discount": None}]
print(export_orders(ROWS, "/data/export-demo"))
`,
      ],
      hints: [
        "Validate rows into clean dictionaries first (missing/blank discount -> None), then sort by id. os.makedirs(out_dir, exist_ok=True) creates the folder.",
        "CSV: csv.DictWriter(f, fieldnames=FIELDS, lineterminator='\\n') handles quoting; format numeric fields with f\"{x:.2f}\" and use \"\" for None discount.",
        "JSON: json.dump({\"schema\": ..., \"version\": 1, \"count\": len(clean), \"orders\": clean}, f, ensure_ascii=False, indent=2) then f.write('\\n'). Sorting and fixed key order make reruns byte-identical.",
      ],
      docs: [
        ["Deterministic exports", "Sorting rows by a stable key and avoiding timestamps or set iteration makes files diff-friendly and testable."],
        ["CSV quoting", "The csv module quotes fields containing commas, quotes or newlines; text survives a round trip through DictReader."],
        ["Missing values in exports", "An empty CSV field and JSON null both mean unknown; writing 0.00 would change the meaning to a known zero."],
      ],
      takeaway: "Exports are part of the product: stable order, explicit nulls and round-trip-safe text.",
      skill: "python.data-engineering-pipelines.write",
      objectives: { test_missing_discount_defaults_none: "python.data-validation.write", test_deterministic_and_empty: "python.reproducible-analysis.write" },
    },
    {
      id: "py6.read-api",
      version: 1,
      kind: "questions",
      title: "Read API responses and SEO evidence without guessing",
      mobile: [],
      concepts: ["http-requests", "web-apis-and-secrets", "web-scraping", "seo-technical-audit"],
      goal: "Decide what statuses, retries, secrets, saved HTML and crawl fixtures really prove — and what an audit must refuse to claim.",
      instructions: ["Answer from what you did in this module."],
      questions: [
        { id: "q_status", prompt: "A call returns 429 with Retry-After: 5. What is the right next move?", options: ["Treat it as a permanent client error and stop immediately", "Wait about 5 seconds (bounded by the retry policy and max_attempts), then retry; do not hammer the endpoint", "Retry immediately in a tight loop until it works", "Delete the API key and create a new one"], answer: 1, explain: "429 is a rate limit: honour Retry-After within a bounded retry policy and stop after max_attempts.", skill: "python.http-requests.interpret" },
        { id: "q_pagination", prompt: "A paginated endpoint keeps returning the same next cursor after page 3. What should the client do?", options: ["Append the items again until memory is full", "Stop silently and pretend the list is complete", "Detect the repeated cursor and raise an explicit error; never loop forever or silently truncate", "Increase the page size"], answer: 2, explain: "A seen-cursor guard plus a max_pages cap turns an API bug into a clear error instead of an infinite loop or a silent partial result.", skill: "python.http-requests.interpret" },
        { id: "q_secret", prompt: "An error log line prints the request headers while debugging a 401. What should you do?", options: ["Keep it: logs are private", "Remove the token from code, rotate it, log only status and URL without headers, and redact secrets before logging", "Move the token from the header to the query string", "Email the log to the API provider"], answer: 1, explain: "Credentials go in headers read from the environment, never in URLs, code or logs; a leaked token should be rotated.", skill: "python.web-apis-and-secrets.interpret" },
        { id: "q_parse", prompt: "You need to inspect a saved HTML page with a Python script. Which approach respects safety and correctness?", options: ["Run the page's scripts in a browser and scrape the final DOM", "Parse the text with html.parser and read markup/attributes as data; never execute scripts or load remote resources", "eval() the HTML to turn it into a dict", "Use regex on all tags including script bodies"], answer: 1, explain: "Saved HTML is untrusted data: parse it, never execute it. Script bodies and comments are not page facts.", skill: "python.web-scraping.interpret" },
        { id: "q_seo_status", prompt: "A saved HTML snapshot has a perfect title and h1, but the crawl export says the URL returns 500 today. What should the audit report?", options: ["A healthy page with no issue", "An HTTP 500 issue from the explicit crawl export, noting the saved HTML may be stale; status is never inferred from markup", "A missing title issue because 500 pages have no title", "A redirect to the homepage"], answer: 1, explain: "Markup is static content; status, redirects and network failures come only from an explicit HTTP observation like the crawl fixture.", skill: "python.seo-technical-audit.interpret" },
        { id: "q_seo_limit", prompt: "Your script audits 8 saved pages and the supplied crawl fixture. A colleague writes \"full SEO audit of the site: no ranking problems found.\" What is the honest scope?", options: ["The claim is fine because Python parsed the pages", "Only the supplied pages and fixture were checked: markup issues and explicit HTTP fixtures; not a full crawl, not rankings, traffic or total site health", "It is full because 8 pages is enough", "If no issues were found, the site ranks everywhere"], answer: 1, explain: "A local sample audit never proves full-site coverage or search rankings; state the scope and limits in the report.", skill: "python.seo-technical-audit.interpret" },
      ],
      hints: ["Temporary or permanent?", "Does the file prove the HTTP response?", "What was actually observed?"],
      docs: [
        ["Reading evidence", "A status code, a header, saved markup and a crawl export are different observations. Claim only what the observed source can support."],
        ["Safe API behaviour", "Bounded retries, cursor loop guards, token redaction and content-type/JSON checks are habits, not optional extras."],
      ],
      takeaway: "Trustworthy web data work separates what was observed from what was assumed.",
    },
    {
      id: "py6.read-data",
      version: 1,
      kind: "questions",
      title: "Read SQL and pipeline results like an engineer",
      mobile: [],
      concepts: ["sql-from-python", "data-engineering-pipelines", "data-validation", "web-scraping"],
      goal: "Spot NULL and JOIN mistakes, SQL injection, non-idempotent loads, missing-value lies and over-claims from a saved snapshot.",
      instructions: ["Answer from what you did in this module."],
      questions: [
        { id: "q_saved", prompt: "A saved HTML page was downloaded last week. It has a meta description, canonical and h1. Can this file prove the URL is currently reachable and returns 200?", options: ["Yes: if the tags parse, the page is up", "No: it is a static snapshot; reachability, status and redirects come only from an explicit HTTP observation such as today's crawl export", "Yes if the title is present", "Only when there is no script tag"], answer: 1, explain: "A saved file is a frozen observation of markup. Current HTTP behaviour needs a fresh explicit HTTP fixture, never an inference from HTML.", skill: "python.web-scraping.interpret" },
        { id: "q_join", prompt: "campaigns LEFT JOIN daily_stats: a campaign has no stats rows. A colleague computes COUNT(*) for its number of days. What is wrong?", options: ["Nothing", "The unmatched row has NULL stats columns, so COUNT(*) returns 1; COUNT(s.day) correctly returns 0", "COUNT(*) should be replaced by SUM(*)", "LEFT JOIN must be changed to RIGHT JOIN"], answer: 1, explain: "COUNT(column) ignores NULLs from the unmatched left-join row, while COUNT(*) counts the row itself.", skill: "python.sql-from-python.interpret" },
        { id: "q_null", prompt: "Two rows have conversions NULL. SUM(conversions) is 7, AVG(conversions) ignores them, and COUNT(conversions) is lower than COUNT(*). Which reading is right?", options: ["NULL was treated as 0 everywhere", "SQL aggregates ignore NULL: the total of known values is 7, the average is over known rows only, and missing conversions must be counted or reported separately — not silently zeroed", "AVG counts NULL as zero", "COUNT(conversions) counts NULL rows"], answer: 1, explain: "Missing is unknown, not zero. SQL SUM/AVG/COUNT(column) skip NULLs, so report how many values are missing before interpreting totals.", skill: "python.sql-from-python.interpret" },
        { id: "q_injection", prompt: "A script builds WHERE campaign_id = '{name}' with an f-string. A user enters ' OR '1'='1. What is the fix?", options: ["Escape the quote with a backslash", "Use a parameter placeholder (?) and pass the value separately so it is always data, never SQL code", "Remove the WHERE clause", "Only allow lowercase letters in the URL"], answer: 1, explain: "Parameterised queries send SQL text and values separately, so quotes and comments in the value cannot change the query structure.", skill: "python.sql-from-python.interpret" },
        { id: "q_idempotent", prompt: "The pipeline is rerun on the same API fixture. Which behaviour shows an idempotent load?", options: ["Each run appends the same 12 rows", "Rows are keyed by a stable id and upserted in a transaction: rerunning the same input leaves the same row count and values, while corrected rows update in place", "The script deletes the whole database first", "Duplicates are hidden in the CSV only"], answer: 1, explain: "Idempotence means repeating the same run converges to the same stored state; stable keys and upserts provide it without deleting unrelated rows.", skill: "python.data-engineering-pipelines.interpret" },
        { id: "q_export", prompt: "An order's discount is missing. The CSV shows an empty field and JSON shows null. A colleague wants 0.00 instead. What is the right response?", options: ["Change it to 0.00: numbers are easier", "Keep missing as empty/null (unknown); 0.00 means a known zero discount and would change totals and interpretation", "Drop the column", "Replace missing with the average discount"], answer: 1, explain: "Empty/null preserve unknown values; filling zero invents a fact. A real zero discount is stored explicitly as 0.00.", skill: "python.data-engineering-pipelines.interpret" },
        { id: "q_quality", prompt: "Pages overlap and two records have the same id; one row has an impossible date. Which pipeline behaviour is trustworthy?", options: ["Silently drop bad rows and keep going", "Log rejected rows with their index and reasons, keep the first valid id for duplicates, count accepted/rejected rows, and never turn a missing value into zero", "Fail the whole run on any duplicate", "Keep the last duplicate silently"], answer: 1, explain: "A trustworthy pipeline reports what it excluded and why, deduplicates by an explicit rule, and keeps missing values distinguishable from zero.", skill: "python.data-engineering-pipelines.interpret" },
      ],
      hints: ["Missing or zero?", "What does NULL do in an aggregate?", "Can a rerun change the row count?"],
      docs: [
        ["SQL NULL semantics", "COUNT(column) counts non-NULL values, COUNT(*) counts rows, SUM/AVG ignore NULL. COALESCE displays a total as 0 but does not mean the missing values were zero."],
        ["Trustworthy pipelines", "Stable ids, transactions, explicit validation, logged rejects, idempotent upserts and deterministic exports make reruns safe to inspect."],
      ],
      takeaway: "SQL and pipeline results are only as honest as their NULL policy, their keys and their reruns.",
    },
  ],
};
