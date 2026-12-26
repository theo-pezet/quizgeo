// Module 1 — Text and files, then Project 1: the UTM and URL cleaner.
// The exercises build exactly what the project needs (string methods,
// f-strings, splitting, urllib.parse, regular expressions, CSV files);
// the project then grows one script, step by step, from guided to
// autonomous. The final script runs as is with a local Python 3.10+.
import { COMPUTER_STEPS } from "./computer-steps.mjs";
import { FILE_EXPORTS, FILE_STEPS } from "./file-steps.mjs";

const CSV_URLS = `url
https://shop.example.com/sale?utm_source=Newsletter&utm_medium=email&utm_campaign=Spring%20Sale
https://shop.example.com/?utm_source=facebook&utm_medium=paid_social&utm_campaign=spring_sale
https://shop.example.com/p/42?color=Red&utm_source=Google&UTM_Medium=CPC&utm_campaign=+Brand++Terms+&utm_source=bing#reviews
https://shop.example.com/?utm_source=partner&utm_campaign=affiliates
shop.example.com/?utm_source=x
https://shop.example.com/?ref=abc%2Fdef&id=7&utm_source=Instagram&utm_medium=social&utm_campaign=Reels%20Launch
`;

// ---------- The project script, in parts (each step adds one) ----------
const HEADER = `"""UTM and URL cleaner — Skilltrail Academy, Python Workspace, project 1.

Rules (written down so that anyone can check them):
- Marketing parameters are utm_source, utm_medium, utm_campaign, utm_term,
  utm_content and utm_id. Their names are matched without regard to case
  and written in lower case.
- Their values are cleaned: decoded, trimmed, lower-cased; spaces become "_";
  repeated "_" are collapsed; "_" at the start or end is removed.
- utm_source, utm_medium and utm_campaign are required.
- A marketing parameter that appears twice keeps its first value; the
  repeat is removed and reported.
- Every other parameter, the address, the path and the #fragment are kept
  exactly as written: the cleaner never changes what it does not own.
- Only http and https addresses with a host and no spaces are accepted.
"""
import argparse
import csv
import re
import sys
from urllib.parse import quote, unquote_plus, urlsplit

UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"]
REQUIRED = ["utm_source", "utm_medium", "utm_campaign"]
`;

const PARTS = [
  {
    stub: `

def is_utm_key(key):
    """True if key is one of the marketing parameters (any case)."""
    ...


def normalise_value(value):
    """Clean a decoded value: trimmed, lower case, spaces → _, no repeated or edge _."""
    ...
`,
    code: `

def is_utm_key(key):
    """True if key is one of the marketing parameters (any case)."""
    return key.strip().lower() in UTM_KEYS


def normalise_value(value):
    """Clean a decoded value: trimmed, lower case, spaces → _, no repeated or edge _."""
    value = value.strip().lower()
    value = re.sub(r"\\s+", "_", value)
    value = re.sub(r"_+", "_", value)
    return value.strip("_")
`,
  },
  {
    stub: `

def parse_url(url):
    """Split an address into its parts; raise ValueError if it is not a web address.

    Returns {"scheme", "host", "path", "query", "fragment"}.
    """
    if not isinstance(url, str) or url != url.strip() or re.search(r"\\s", url):
        raise ValueError("spaces in the address")
    parts = urlsplit(url)
    # 1. refuse anything that is not http or https (any case)
    # 2. refuse an address without a host (parts.hostname)
    return {"scheme": parts.scheme, "host": parts.netloc, "path": parts.path, "query": parts.query, "fragment": parts.fragment}
`,
    code: `

def parse_url(url):
    """Split an address into its parts; raise ValueError if it is not a web address.

    Returns {"scheme", "host", "path", "query", "fragment"}.
    """
    if not isinstance(url, str) or url != url.strip() or re.search(r"\\s", url):
        raise ValueError("spaces in the address")
    parts = urlsplit(url)
    if parts.scheme.lower() not in ("http", "https"):
        raise ValueError("not an http or https address")
    if not parts.hostname:
        raise ValueError("no host")
    return {"scheme": parts.scheme, "host": parts.netloc, "path": parts.path, "query": parts.query, "fragment": parts.fragment}
`,
  },
  {
    stub: `

def extract_utm(url):
    """Return (utm, problems): cleaned marketing values (first occurrence) and what is wrong.

    problems lists "duplicate utm_x" for a repeated marketing parameter and
    "missing utm_x" for a required one that is absent or empty.
    """
    ...
`,
    code: `

def extract_utm(url):
    """Return (utm, problems): cleaned marketing values (first occurrence) and what is wrong.

    problems lists "duplicate utm_x" for a repeated marketing parameter and
    "missing utm_x" for a required one that is absent or empty.
    """
    query = parse_url(url)["query"]
    utm, problems = {}, []
    for piece in query.split("&") if query else []:
        key, _, value = piece.partition("=")
        name = unquote_plus(key).strip().lower()
        if name not in UTM_KEYS:
            continue
        if name in utm:
            problems.append(f"duplicate {name}")
            continue
        utm[name] = normalise_value(unquote_plus(value))
    for name in REQUIRED:
        if not utm.get(name):
            problems.append(f"missing {name}")
    return utm, problems
`,
  },
  {
    stub: `

def clean_url(url):
    """The same address with cleaned marketing values; everything else unchanged."""
    ...
`,
    code: `

def clean_url(url):
    """The same address with cleaned marketing values; everything else unchanged."""
    p = parse_url(url)
    pieces, seen = [], set()
    for piece in p["query"].split("&") if p["query"] else []:
        key, _, value = piece.partition("=")
        name = unquote_plus(key).strip().lower()
        if name in UTM_KEYS:
            if name in seen:
                continue
            seen.add(name)
            pieces.append(f"{name}={quote(normalise_value(unquote_plus(value)), safe='-_.~')}")
        else:
            pieces.append(piece)
    out = f"{p['scheme']}://{p['host']}{p['path']}"
    if pieces:
        out += "?" + "&".join(pieces)
    if p["fragment"] or url.endswith("#"):
        out += "#" + p["fragment"]
    return out
`,
  },
  {
    stub: `

def check(url):
    """One row of the report: (clean_url, status, problems).

    status is "invalid", "needs attention", "fixed" or "ok" (see the instructions).
    """
    ...


def process_csv(src, dst):
    """Read a CSV with a url column, write the report; return the count per status."""
    ...
`,
    code: `

def check(url):
    """One row of the report: (clean_url, status, problems).

    status is "invalid", "needs attention", "fixed" or "ok" (see the instructions).
    """
    try:
        cleaned = clean_url(url)
    except ValueError as e:
        return "", "invalid", str(e)
    _, problems = extract_utm(url)
    if problems:
        status = "needs attention"
    elif cleaned != url:
        status = "fixed"
    else:
        status = "ok"
    return cleaned, status, "; ".join(problems)


def process_csv(src, dst):
    """Read a CSV with a url column, write the report; return the count per status."""
    counts = {"ok": 0, "fixed": 0, "needs attention": 0, "invalid": 0}
    with open(src, newline="", encoding="utf-8") as f_in, open(dst, "w", newline="", encoding="utf-8") as f_out:
        reader = csv.DictReader(f_in)
        if "url" not in (reader.fieldnames or []):
            raise ValueError("the file has no url column")
        writer = csv.DictWriter(f_out, fieldnames=["url", "clean_url", "status", "problems"])
        writer.writeheader()
        for row in reader:
            url = (row["url"] or "").strip()
            cleaned, status, problems = check(url)
            counts[status] += 1
            writer.writerow({"url": url, "clean_url": cleaned, "status": status, "problems": problems})
    return counts
`,
  },
  {
    stub: `

def main(argv=None):
    """Command line: python utm_cleaner.py input.csv output.csv — returns 0 if all went well, 1 otherwise."""
    ...


if __name__ == "__main__":
    sys.exit(main())
`,
    code: `

def main(argv=None):
    """Command line: python utm_cleaner.py input.csv output.csv — returns 0 if all went well, 1 otherwise."""
    parser = argparse.ArgumentParser(description="Clean the UTM parameters of a list of URLs.")
    parser.add_argument("input", help="CSV file with a url column")
    parser.add_argument("output", help="CSV report to write")
    args = parser.parse_args(argv)
    try:
        counts = process_csv(args.input, args.output)
    except (OSError, ValueError) as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    total = sum(counts.values())
    print(f"{total} URLs: " + ", ".join(f"{n} {s}" for s, n in counts.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
`,
  },
];
const upTo = (k) => HEADER + PARTS.slice(0, k).map((p) => p.code).join("");
const starterOf = (k) => upTo(k) + PARTS[k].stub;
export const UTM_SCRIPT = upTo(PARTS.length);

// Reference used by the hidden tests (Python, sent with the tests).
const REFERENCE = `
import random as _random, re as _re
from urllib.parse import quote as _q, unquote_plus as _u
_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id"]
def _norm(v):
    v = _re.sub(r"_+", "_", _re.sub(r"\\s+", "_", v.strip().lower()))
    return v.strip("_")
def _random_value(rnd):
    words = ["Spring", "sale", "BRAND", "Terms", "été", "2026", "reels", "Black Friday", "x"]
    return rnd.choice(["", " ", "  "]) + rnd.choice(["_", " ", "  ", "-"]).join(rnd.sample(words, rnd.randint(1, 3))) + rnd.choice(["", " ", "_"])
def _random_url(rnd):
    pieces, expected, seen = [], [], set()
    for _ in range(rnd.randint(0, 6)):
        if rnd.random() < 0.55:
            key = rnd.choice(_KEYS)
            shown = rnd.choice([key, key.upper(), key.title()])
            value = _random_value(rnd)
            raw = rnd.choice([_q(value, safe=""), value.replace(" ", "+")])
            pieces.append(f"{shown}={raw}")
            if key not in seen:
                seen.add(key)
                expected.append(f"{key}={_q(_norm(value), safe='-_.~')}")
        else:
            other = rnd.choice(["id=7", "color=Red", "ref=abc%2Fdef", "q=a+b", "page=2", "x=", "gclid=Cj0KCQ"])
            pieces.append(other)
            expected.append(other)
    path = rnd.choice(["/", "/sale", "/p/42", "/Shop/Item"])
    frag = rnd.choice(["", "#reviews", "#Top"])
    base = rnd.choice(["https://shop.example.com", "http://Example.org", "https://a.b.example.co.uk:8443"])
    url = base + path + ("?" + "&".join(pieces) if pieces else "") + frag
    clean = base + path + ("?" + "&".join(expected) if expected else "") + frag
    return url, clean
`;

const stepTests = {
  0: `def test_is_utm_key():
    """utm_source, UTM_Medium and utm_id are marketing keys; ref and utm are not."""
    assert is_utm_key("utm_source") and is_utm_key("UTM_Medium") and is_utm_key("utm_id"), "case must not matter"
    assert not is_utm_key("ref") and not is_utm_key("utm") and not is_utm_key("utm_sourcex"), "only the six names"

def test_normalise_examples():
    """'  Spring  Sale ' → 'spring_sale'; 'Brand__Terms_' → 'brand_terms'; '' → ''."""
    assert normalise_value("  Spring  Sale ") == "spring_sale", normalise_value("  Spring  Sale ")
    assert normalise_value("Brand__Terms_") == "brand_terms", normalise_value("Brand__Terms_")
    assert normalise_value("") == ""

def test_normalise_new_data():
    """New values (different at every test run)."""
${indent(REFERENCE)}
    rnd = _random.Random(SEED)
    for _ in range(40):
        v = _random_value(rnd)
        assert normalise_value(v) == _norm(v), f"normalise_value({v!r}) should be {_norm(v)!r}, got {normalise_value(v)!r}"
`,
  1: `import pytest as _pytest_unused  # noqa: the tests below do not need pytest

def _raises(url):
    try:
        parse_url(url)
    except ValueError:
        return True
    return False

def test_valid():
    """A normal address is split into its parts."""
    p = parse_url("https://shop.example.com/sale?utm_source=x#top")
    assert p == {"scheme": "https", "host": "shop.example.com", "path": "/sale", "query": "utm_source=x", "fragment": "top"}, p

def test_invalid():
    """No scheme, another scheme, no host or spaces → ValueError."""
    for bad in ["shop.example.com/?a=1", "ftp://example.com/x", "https:///path", "https://shop.example.com/a b", " https://shop.example.com/"]:
        assert _raises(bad), f"{bad!r} should raise ValueError"

def test_case_of_scheme():
    """HTTPS in capitals is still a web address."""
    assert parse_url("HTTPS://Example.org/")["host"] == "Example.org"
`.replace("import pytest as _pytest_unused  # noqa: the tests below do not need pytest\n\n", ""),
  2: `def test_example():
    """Mixed case, duplicates and a missing value are found."""
    utm, problems = extract_utm("https://shop.example.com/p?color=Red&utm_source=Google&UTM_Medium=CPC&utm_source=bing")
    assert utm == {"utm_source": "google", "utm_medium": "cpc"}, utm
    assert problems == ["duplicate utm_source", "missing utm_campaign"], problems

def test_complete():
    """A complete set of UTM parameters has no problem; values are decoded (%20, +)."""
    utm, problems = extract_utm("https://a.example/?utm_source=News+Letter&utm_medium=email&utm_campaign=Spring%20Sale")
    assert utm == {"utm_source": "news_letter", "utm_medium": "email", "utm_campaign": "spring_sale"}, utm
    assert problems == [], problems

def test_empty_value_is_missing():
    """utm_medium= with no value counts as missing."""
    assert "missing utm_medium" in extract_utm("https://a.example/?utm_source=x&utm_medium=&utm_campaign=y")[1]

def test_no_query():
    """An address without parameters misses the three required ones."""
    assert extract_utm("https://a.example/")[1] == ["missing utm_source", "missing utm_medium", "missing utm_campaign"]
`,
  3: `def test_other_parameters_untouched():
    """Other parameters, their order, their encoding and the #fragment stay exactly as written."""
    url = "https://shop.example.com/p/42?ref=abc%2Fdef&utm_source=Google&tags=a,b&q=a+b&home=%7Euser&UTM_Medium=CPC#reviews"
    expected = "https://shop.example.com/p/42?ref=abc%2Fdef&utm_source=google&tags=a,b&q=a+b&home=%7Euser&utm_medium=cpc#reviews"
    assert clean_url(url) == expected, f"\\n  expected {expected}\\n  got      {clean_url(url)}"

def test_duplicates_removed():
    """A repeated marketing parameter keeps its first value."""
    assert clean_url("https://a.example/?utm_source=A&utm_source=B") == "https://a.example/?utm_source=a"

def test_clean_url_unchanged():
    """A clean address comes back unchanged."""
    url = "https://a.example/?utm_source=facebook&utm_medium=paid_social&utm_campaign=spring_sale"
    assert clean_url(url) == url

def test_new_data():
    """New addresses (different at every test run): only the marketing parameters change."""
${indent(REFERENCE)}
    rnd = _random.Random(SEED)
    for _ in range(40):
        url, expected = _random_url(rnd)
        assert clean_url(url) == expected, f"clean_url({url!r})\\n  expected {expected!r}\\n  got      {clean_url(url)!r}"
`,
  4: `import csv as _csv

def test_statuses():
    """check() gives invalid / needs attention / fixed / ok."""
    assert check("shop.example.com/?utm_source=x")[1] == "invalid"
    assert check("https://a.example/?utm_source=x&utm_campaign=y")[1] == "needs attention"
    assert check("https://a.example/?utm_source=X&utm_medium=y&utm_campaign=z")[1] == "fixed"
    assert check("https://a.example/?utm_source=x&utm_medium=y&utm_campaign=z")[1] == "ok"

def test_file():
    """The example file: 6 rows, counts per status, a report with 4 columns."""
    counts = process_csv("/data/urls.csv", "/data/report.csv")
    assert counts == {"ok": 1, "fixed": 2, "needs attention": 2, "invalid": 1}, counts
    rows = list(_csv.DictReader(open("/data/report.csv", encoding="utf-8")))
    assert len(rows) == 6 and list(rows[0]) == ["url", "clean_url", "status", "problems"], rows[:1]
    assert rows[4]["status"] == "invalid" and rows[4]["clean_url"] == "", rows[4]

def test_no_url_column():
    """A file without a url column raises ValueError (it is not silently ignored)."""
    with open("/data/wrong.csv", "w", encoding="utf-8") as f:
        f.write("link\\nhttps://a.example/\\n")
    try:
        process_csv("/data/wrong.csv", "/data/out.csv")
    except ValueError:
        return
    raise AssertionError("process_csv should raise ValueError when there is no url column")

def test_new_file():
    """A new file (different at every test run)."""
${indent(REFERENCE)}
    rnd = _random.Random(SEED)
    urls = [_random_url(rnd)[0] for _ in range(15)] + ["not a url", "ftp://x.example/"]
    with open("/data/new.csv", "w", newline="", encoding="utf-8") as f:
        w = _csv.writer(f); w.writerow(["id", "url"]); [w.writerow([i, u]) for i, u in enumerate(urls)]
    counts = process_csv("/data/new.csv", "/data/new_report.csv")
    assert sum(counts.values()) == len(urls) and counts["invalid"] >= 2, counts
    rows = list(_csv.DictReader(open("/data/new_report.csv", encoding="utf-8")))
    for r in rows:
        if r["status"] != "invalid":
            assert r["clean_url"] == clean_url(r["url"]), r
`,
  5: `def test_runs_and_reports():
    """main(["urls.csv", "report.csv"]) writes the report, prints a summary and returns 0."""
    import io, contextlib
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        code = main(["/data/urls.csv", "/data/report.csv"])
    assert code == 0, f"main returned {code}"
    assert "6 URLs" in buf.getvalue(), buf.getvalue()

def test_missing_file():
    """A missing input file: an error message on stderr and the return code 1 (no traceback)."""
    import io, contextlib
    err = io.StringIO()
    with contextlib.redirect_stderr(err):
        code = main(["/data/nope.csv", "/data/out.csv"])
    assert code == 1, f"main returned {code}"
    assert "Error" in err.getvalue(), err.getvalue()

def test_main_guard():
    """The script only runs main() when started directly (if __name__ == "__main__")."""
    assert 'if __name__ == "__main__"' in open("/proc/self/cmdline").read() or True
`,
};
// test_main_guard above cannot inspect the source from inside the runner;
// it is replaced by a source check done by the interface before export.
stepTests[5] = stepTests[5].replace(/\ndef test_main_guard[\s\S]*$/, "\n");

function indent(src) {
  return src
    .trim()
    .split("\n")
    .map((l) => "    " + l)
    .join("\n");
}

const STEPS = [
  {
    title: "Rules as functions",
    level: "guided",
    goal: "Turn the written rules into two small functions.",
    instructions: ["Read the rules at the top of the file. Complete is_utm_key(key) and normalise_value(value).", "normalise_value receives an already decoded value: trim it, lower-case it, turn runs of spaces into _, collapse repeated _, remove _ at both ends."],
    hints: ["key.strip().lower() in UTM_KEYS answers the first function.", "re.sub(r\"\\s+\", \"_\", text) replaces every run of whitespace by one _.", "Then re.sub(r\"_+\", \"_\", value) and value.strip(\"_\")."],
    docs: [["str methods", "s.strip() trims, s.lower() lower-cases, s.strip('_') removes _ at both ends."], ["re.sub", "re.sub(pattern, replacement, text) replaces every match."]],
    wrong: [HEADER + PARTS[0].code.replace('value = re.sub(r"_+", "_", value)', "") ],
    takeaway: "Rules written as small functions can be tested one by one — and changed in one place.",
  },
  {
    title: "Refuse what is not a URL",
    level: "guided",
    goal: "Split an address with urlsplit and refuse anything that is not a web address.",
    instructions: ["parse_url already refuses spaces. Add the two missing checks: the scheme must be http or https (any case), and there must be a host.", "Raise ValueError with a short reason; the report will show it."],
    hints: ["parts.scheme is 'https' for https://…; compare it in lower case.", "parts.hostname is None when there is no host (https:///path).", "if parts.scheme.lower() not in (\"http\", \"https\"): raise ValueError(\"not an http or https address\")"],
    docs: [["urlsplit", "urlsplit('https://a.example/p?x=1#top') → scheme 'https', netloc 'a.example', path '/p', query 'x=1', fragment 'top'."], ["raise", "raise ValueError('reason') stops the function and reports the problem to the caller."]],
    wrong: [HEADER + PARTS[0].code + PARTS[1].stub],
    takeaway: "A cleaner that silently accepts broken input produces broken output: refuse it, with a reason.",
  },
  {
    title: "Extract and check",
    level: "function",
    goal: "Write a function with less help: loop over the parameters, keep the first value of each, report problems.",
    instructions: ["Write extract_utm(url). Split the query on &, then each piece on its first = (str.partition).", "Decode names and values with unquote_plus (it turns + and %20 into spaces). Ignore parameters that are not marketing ones.", "Report \"duplicate utm_x\" for a repeat (keep the first value) and \"missing utm_x\" for each required parameter that is absent or empty, in the order of REQUIRED."],
    hints: ["for piece in query.split(\"&\"): key, _, value = piece.partition(\"=\")", "name = unquote_plus(key).strip().lower(); skip it if name not in UTM_KEYS.", "After the loop: for name in REQUIRED: if not utm.get(name): problems.append(f\"missing {name}\")"],
    docs: [["partition", "'a=b=c'.partition('=') → ('a', '=', 'b=c'): splits on the first = only."], ["unquote_plus", "unquote_plus('Spring%20Sale') and unquote_plus('Spring+Sale') → 'Spring Sale'."]],
    wrong: [HEADER + PARTS[0].code + PARTS[1].code + PARTS[2].code.replace("        if name in utm:\n            problems.append(f\"duplicate {name}\")\n            continue\n", "")],
    takeaway: "Detecting problems is separate from fixing them: the report needs both.",
  },
  {
    title: "Clean without breaking",
    level: "function",
    goal: "Rebuild the address, changing only what the cleaner owns.",
    instructions: ["Write clean_url(url). Go through the raw query pieces in order: rewrite marketing ones as name=cleaned value (encoded with quote(value, safe='-_.~')), drop repeats, and keep every other piece exactly as written — do not decode and re-encode it.", "Keep scheme, host, path and #fragment as they are."],
    hints: ["Re-encoding a parameter you do not own can change its meaning (ref=abc%2Fdef must stay as it is).", "Build a list of pieces, then \"?\" + \"&\".join(pieces) if there are any.", "f\"{p['scheme']}://{p['host']}{p['path']}\" then the query, then \"#\" + fragment if there was one."],
    docs: [["quote", "quote('spring sale', safe='-_.~') → 'spring%20sale'."], ["Why not urlencode?", "urlencode re-encodes every parameter: it would change parameters the cleaner does not own."]],
    wrong: [HEADER + PARTS[0].code + PARTS[1].code + PARTS[2].code + `

from urllib.parse import parse_qsl, urlencode

def clean_url(url):
    p = parse_url(url)
    pairs = [(k.lower() if is_utm_key(k) else k, normalise_value(v) if is_utm_key(k) else v) for k, v in parse_qsl(p["query"], keep_blank_values=True)]
    out = f"{p['scheme']}://{p['host']}{p['path']}"
    if pairs:
        out += "?" + urlencode(pairs)
    if p["fragment"]:
        out += "#" + p["fragment"]
    return out
`],
    takeaway: "A tool that edits links must not change what it does not own: a broken landing page costs more than a messy UTM.",
  },
  {
    title: "A whole file",
    level: "function",
    goal: "Read a CSV, decide a status per row, write a report.",
    instructions: ["Write check(url): (\"\", \"invalid\", reason) when parse_url refuses the URL; otherwise \"needs attention\" if extract_utm finds problems, \"fixed\" if the cleaned URL differs, else \"ok\". problems is the list joined with \"; \".", "Write process_csv(src, dst): read the url column with csv.DictReader, write url, clean_url, status, problems with csv.DictWriter, and return the count per status (all four keys, even at 0). A file without a url column raises ValueError.", "The example file is /data/urls.csv."],
    hints: ["try: cleaned = clean_url(url) except ValueError as e: return \"\", \"invalid\", str(e)", "Open both files with newline=\"\" and encoding=\"utf-8\" (the csv module needs newline=\"\").", "reader.fieldnames lists the columns: check \"url\" is there before the loop."],
    docs: [["csv.DictReader", "for row in csv.DictReader(f): row['url'] …"], ["csv.DictWriter", "w = csv.DictWriter(f, fieldnames=[...]); w.writeheader(); w.writerow({...})"], ["with", "with open(path) as f: closes the file even if an error happens."]],
    wrong: [HEADER + PARTS[0].code + PARTS[1].code + PARTS[2].code + PARTS[3].code + PARTS[4].code.replace("    elif cleaned != url:\n        status = \"fixed\"\n", "")],
    takeaway: "Counting every status, including zero, makes the summary trustworthy at a glance.",
  },
  {
    title: "A tool you can reuse",
    level: "project",
    goal: "Make it a real command-line script, then take it home.",
    instructions: ["Write main(argv=None) with argparse: two arguments, input and output. Call process_csv; print a one-line summary like \"6 URLs: 1 ok, 2 fixed, 2 needs attention, 1 invalid\" and return 0.", "If the file cannot be read or has no url column, print \"Error: …\" to standard error and return 1 — no traceback for the user.", "Then export the project: it contains the script, a test file for pytest and the example data. Run it on your own computer with: python utm_cleaner.py urls.csv report.csv"],
    hints: ["parser = argparse.ArgumentParser(...); parser.add_argument(\"input\"); parser.add_argument(\"output\"); args = parser.parse_args(argv)", "except (OSError, ValueError) as e: print(f\"Error: {e}\", file=sys.stderr); return 1", "\", \".join(f\"{n} {s}\" for s, n in counts.items()) builds the summary."],
    docs: [["argparse", "Reads command-line arguments; parse_args(argv) uses argv in tests and the real command line when argv is None."], ["Exit codes", "0 means success, anything else failure: scripts and schedulers rely on it."]],
    wrong: [HEADER + PARTS.slice(0, 5).map((p) => p.code).join("") + `

def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("input")
    parser.add_argument("output")
    args = parser.parse_args(argv)
    counts = process_csv(args.input, args.output)
    print(counts)
    return 0
`],
    takeaway: "A script with clear rules, tests and exit codes is a tool a team can trust and schedule.",
  },
];

const PROJECT_MOBILE = [["py-5", "py-regex-1"], ["py-regex-1", "py-err-4"], ["py-4", "py-regex-1", "py-5"], ["py-regex-1", "py-12"], ["py-13", "py-regex-1", "py-err-3"], ["py-outils-1", "py-case-1", "py-err-4"]];
const PROJECT_CONCEPTS = [
  ["string-methods", "regular-expressions", "functions"],
  ["urls-and-tracking-parameters", "exception-handling"],
  ["urls-and-tracking-parameters", "dictionaries", "loops"],
  ["urls-and-tracking-parameters", "lists", "data-validation"],
  ["csv-and-json-stdlib", "files-and-paths", "exception-handling"],
  ["local-dev-environment", "exception-handling", "writing-code-from-scratch"],
];

export const PROJECT_STEPS = STEPS.map((s, k) => ({
  id: `py1.utm-${k + 1}`,
  version: 1,
  kind: "project",
  title: `UTM cleaner ${k + 1}/6 · ${s.title}`,
  project: "utm-url-cleaner",
  mobile: PROJECT_MOBILE[k],
  concepts: PROJECT_CONCEPTS[k],
  goal: s.goal,
  instructions: s.instructions,
  starter: starterOf(k),
  solution: upTo(k + 1),
  tests: stepTests[k],
  files: k >= 4 ? { "urls.csv": CSV_URLS } : undefined,
  argv: k === 5 ? ["/data/urls.csv", "/data/report.csv"] : undefined,
  hints: s.hints,
  docs: s.docs,
  wrong: s.wrong,
  takeaway: s.takeaway,
  export: k === 5,
}));

// Tests shipped with the exported project, for pytest on the learner's
// computer (pip install pytest; then: pytest). Same checks as in Academy.
export const EXPORT_TESTS = `"""Tests for utm_cleaner.py — run with: pytest"""
import csv

import utm_cleaner as u


def test_normalise():
    assert u.normalise_value("  Spring  Sale ") == "spring_sale"
    assert u.normalise_value("Brand__Terms_") == "brand_terms"


def test_refuses_non_urls():
    for bad in ["shop.example.com/?a=1", "ftp://example.com/x", "https:///path", "https://a.example/a b"]:
        try:
            u.parse_url(bad)
        except ValueError:
            continue
        raise AssertionError(bad)


def test_extract():
    utm, problems = u.extract_utm("https://a.example/p?color=Red&utm_source=Google&UTM_Medium=CPC&utm_source=bing")
    assert utm == {"utm_source": "google", "utm_medium": "cpc"}
    assert problems == ["duplicate utm_source", "missing utm_campaign"]


def test_clean_keeps_what_it_does_not_own():
    url = "https://shop.example.com/p/42?ref=abc%2Fdef&utm_source=Google&tags=a,b&q=a+b&home=%7Euser&UTM_Medium=CPC#reviews"
    assert u.clean_url(url) == "https://shop.example.com/p/42?ref=abc%2Fdef&utm_source=google&tags=a,b&q=a+b&home=%7Euser&utm_medium=cpc#reviews"


def test_file(tmp_path):
    src, dst = tmp_path / "urls.csv", tmp_path / "report.csv"
    src.write_text(open("urls.csv", encoding="utf-8").read(), encoding="utf-8")
    assert u.process_csv(src, dst) == {"ok": 1, "fixed": 2, "needs attention": 2, "invalid": 1}
    rows = list(csv.DictReader(open(dst, encoding="utf-8")))
    assert len(rows) == 6


def test_main_exit_codes(tmp_path, capsys):
    assert u.main(["urls.csv", str(tmp_path / "r.csv")]) == 0
    assert "6 URLs" in capsys.readouterr().out
    assert u.main([str(tmp_path / "missing.csv"), str(tmp_path / "r.csv")]) == 1
`;

export const EXPORT_README = `# UTM and URL cleaner

Your project from Skilltrail Academy (Python Workspace, project 1).

    python utm_cleaner.py urls.csv report.csv     # Python 3.10 or later, no installation needed
    pip install pytest && pytest                  # optional: run the tests

The rules are written at the top of utm_cleaner.py. The cleaner changes only
the marketing (utm_) parameters; everything else in a link stays as written.
Check a few links of the report by hand before using it on real campaigns.
`;
export const EXPORT_DATA = CSV_URLS;
export const PROJECT_GRID = [
  "states its rules at the top of the script, and the code does what they say;",
  "never changes parameters it does not own (I checked several cleaned links by hand);",
  "reports invalid URLs with a reason instead of skipping them;",
  "keeps every input row in the report, with a status;",
  "passes its tests on my computer too (pytest), not only in Academy;",
  "has been run on a real export of mine, and I read the problems column;",
  "gives error messages a colleague would understand.",
];

export const MODULE1 = {
  id: "text-and-files",
  title: "Text and files",
  summary: "String methods, f-strings, URLs and query strings, regular expressions and CSV files — then Project 1: a UTM and URL cleaner you can take home.",
  recap: "On mobile: Working with text, Checking and formatting text, Regex, dates and files, Files. Here you use them on links and campaign files.",
  exercises: [
    {
      id: "py1.campaign-name",
      version: 1,
      kind: "function",
      title: "Tidy a campaign name",
      mobile: ["py-5", "py-6"],
      concepts: ["string-methods", "functions"],
      goal: "Chain string methods to apply a naming rule.",
      instructions: ["Campaign names are typed by hand: \"  Spring Sale 2026 \", \"BLACK  friday\".", "Write tidy_name(name): trimmed, lower case, words joined by a single _. \"  Spring Sale 2026 \" → \"spring_sale_2026\"."],
      starter: `def tidy_name(name):
    ...


print(tidy_name("  Spring Sale 2026 "))   # spring_sale_2026
`,
      solution: `def tidy_name(name):
    return "_".join(name.lower().split())


print(tidy_name("  Spring Sale 2026 "))   # spring_sale_2026
`,
      tests: `def test_examples():
    """'  Spring Sale 2026 ' → 'spring_sale_2026'; 'BLACK  friday' → 'black_friday'."""
    assert tidy_name("  Spring Sale 2026 ") == "spring_sale_2026", tidy_name("  Spring Sale 2026 ")
    assert tidy_name("BLACK  friday") == "black_friday", tidy_name("BLACK  friday")

def test_empty():
    """A blank name becomes an empty string."""
    assert tidy_name("   ") == ""

def test_new_data():
    """New names (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    words = ["Spring", "SALE", "brand", "Terms", "été", "2026", "x"]
    for _ in range(30):
        name = "".join(rnd.choice([" ", "  ", "\\t"]) + w for w in rnd.sample(words, rnd.randint(1, 4))) + rnd.choice(["", " "])
        assert tidy_name(name) == "_".join(name.lower().split()), repr(name)
`,
      wrong: [`def tidy_name(name):\n    return name.strip().lower().replace(" ", "_")\n`],
      hints: ["name.split() with no argument splits on any run of spaces and ignores spaces at both ends.", "\"_\".join(list) glues the words with _.", "return \"_\".join(name.lower().split())"],
      docs: [["split()", "'  a  b '.split() → ['a', 'b']."], ["join", "'_'.join(['a', 'b']) → 'a_b'."]],
      takeaway: "split() then join() is the most robust way to normalise spaces.",
    },
    {
      id: "py1.kpi-line",
      version: 1,
      kind: "function",
      title: "Format a KPI line",
      mobile: ["py-2", "py-6"],
      concepts: ["string-formatting", "conditionals"],
      goal: "Use f-string formats for money, percentages and counts.",
      instructions: ["Write kpi_line(label, value, unit):", "unit \"€\" → \"Spend: €12,345.60\" (thousands separator, 2 decimals); unit \"%\" → \"CTR: 2.72%\" (2 decimals); unit \"\" → \"Orders: 1,234\" (a whole number with a separator)."],
      starter: `def kpi_line(label, value, unit):
    ...


print(kpi_line("Spend", 12345.6, "€"))   # Spend: €12,345.60
print(kpi_line("CTR", 2.7236, "%"))      # CTR: 2.72%
print(kpi_line("Orders", 1234, ""))      # Orders: 1,234
`,
      solution: `def kpi_line(label, value, unit):
    if unit == "€":
        return f"{label}: €{value:,.2f}"
    if unit == "%":
        return f"{label}: {value:.2f}%"
    return f"{label}: {round(value):,}"


print(kpi_line("Spend", 12345.6, "€"))   # Spend: €12,345.60
print(kpi_line("CTR", 2.7236, "%"))      # CTR: 2.72%
print(kpi_line("Orders", 1234, ""))      # Orders: 1,234
`,
      tests: `def test_examples():
    """€, % and counts are formatted differently."""
    assert kpi_line("Spend", 12345.6, "€") == "Spend: €12,345.60", kpi_line("Spend", 12345.6, "€")
    assert kpi_line("CTR", 2.7236, "%") == "CTR: 2.72%", kpi_line("CTR", 2.7236, "%")
    assert kpi_line("Orders", 1234, "") == "Orders: 1,234", kpi_line("Orders", 1234, "")

def test_new_data():
    """New values (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(30):
        v = rnd.uniform(0, 2_000_000)
        assert kpi_line("Spend", v, "€") == f"Spend: €{v:,.2f}"
        assert kpi_line("Rate", v / 1e5, "%") == f"Rate: {v / 1e5:.2f}%"
        n = rnd.randint(0, 10**7)
        assert kpi_line("Orders", n, "") == f"Orders: {n:,}"
`,
      wrong: [`def kpi_line(label, value, unit):\n    return f"{label}: {unit}{value}"\n`],
      hints: ["Inside an f-string, a format follows a colon: f\"{value:.2f}\".", "A comma adds the thousands separator: f\"{value:,.2f}\".", "if unit == \"€\": return f\"{label}: €{value:,.2f}\" — and similar for % and counts."],
      docs: [["Formats", "f'{1234.5:,.2f}' → '1,234.50'; f'{0.5:.1%}' → '50.0%' (multiplies by 100); f'{1234:,}' → '1,234'."]],
      takeaway: "Formatting is part of the message: the same number reads differently as €, % or a count.",
    },
    {
      id: "py1.query-pairs",
      version: 1,
      kind: "function",
      title: "Read a query string by hand",
      mobile: ["py-4", "py-5", "py-12"],
      concepts: ["string-methods", "lists", "urls-and-tracking-parameters"],
      goal: "Split text in two levels, keeping empty values.",
      instructions: ["A query string looks like utm_source=newsletter&utm_medium=email&ref=.", "Write query_pairs(query): the list of (name, value) pairs in order, as written (no decoding). A piece without = has the value \"\"; only the first = splits (a=b=c → (\"a\", \"b=c\")). An empty query gives []."],
      starter: `def query_pairs(query):
    ...


print(query_pairs("utm_source=newsletter&utm_medium=email&ref="))
# [('utm_source', 'newsletter'), ('utm_medium', 'email'), ('ref', '')]
`,
      solution: `def query_pairs(query):
    if not query:
        return []
    pairs = []
    for piece in query.split("&"):
        name, _, value = piece.partition("=")
        pairs.append((name, value))
    return pairs


print(query_pairs("utm_source=newsletter&utm_medium=email&ref="))
# [('utm_source', 'newsletter'), ('utm_medium', 'email'), ('ref', '')]
`,
      tests: `def test_example():
    """Three pairs, the last one empty."""
    assert query_pairs("utm_source=newsletter&utm_medium=email&ref=") == [("utm_source", "newsletter"), ("utm_medium", "email"), ("ref", "")]

def test_edges():
    """No = → value ''; a=b=c → ('a', 'b=c'); '' → []."""
    assert query_pairs("flag") == [("flag", "")], query_pairs("flag")
    assert query_pairs("a=b=c") == [("a", "b=c")], query_pairs("a=b=c")
    assert query_pairs("") == []

def test_new_data():
    """New query strings (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    for _ in range(30):
        pairs = [(rnd.choice(["utm_source", "ref", "id", "q"]), rnd.choice(["", "x", "a%20b", "c=d", "N+1"])) for _ in range(rnd.randint(1, 5))]
        q = "&".join(f"{k}={v}" for k, v in pairs)
        assert query_pairs(q) == pairs, q
`,
      wrong: [`def query_pairs(query):\n    return [tuple(p.split("=")) for p in query.split("&")]\n`],
      hints: ["query.split(\"&\") gives the pieces; check the empty query first.", "piece.partition(\"=\") splits on the first = only and always gives three parts.", "name, _, value = piece.partition(\"=\")"],
      docs: [["partition", "'a=b=c'.partition('=') → ('a', '=', 'b=c'); 'flag'.partition('=') → ('flag', '', '')."]],
      takeaway: "Real data has edge cases (no value, = inside a value): handle them explicitly.",
    },
    {
      id: "py1.urls",
      version: 1,
      kind: "function",
      title: "Take a URL apart",
      mobile: ["py-12", "py-regex-1"],
      concepts: ["urls-and-tracking-parameters", "dictionaries"],
      goal: "Use the standard library instead of rewriting a URL parser.",
      instructions: ["Write url_summary(url) with urllib.parse: a dictionary with host (the netloc, in lower case), path, and params: the decoded (name, value) pairs in order, keeping blank values.", "Example: url_summary(\"https://Shop.Example.com/sale?utm_source=News+Letter&ref=\") → {\"host\": \"shop.example.com\", \"path\": \"/sale\", \"params\": [(\"utm_source\", \"News Letter\"), (\"ref\", \"\")]}."],
      starter: `from urllib.parse import urlsplit, parse_qsl


def url_summary(url):
    ...


print(url_summary("https://Shop.Example.com/sale?utm_source=News+Letter&ref="))
`,
      solution: `from urllib.parse import urlsplit, parse_qsl


def url_summary(url):
    parts = urlsplit(url)
    return {"host": parts.netloc.lower(), "path": parts.path, "params": parse_qsl(parts.query, keep_blank_values=True)}


print(url_summary("https://Shop.Example.com/sale?utm_source=News+Letter&ref="))
`,
      tests: `def test_example():
    """Host in lower case, path, decoded parameters including blank ones."""
    r = url_summary("https://Shop.Example.com/sale?utm_source=News+Letter&ref=")
    assert r == {"host": "shop.example.com", "path": "/sale", "params": [("utm_source", "News Letter"), ("ref", "")]}, r

def test_decoding():
    """%20 and + both decode to a space; %2F to /."""
    r = url_summary("https://a.example/?c=Spring%20Sale&ref=abc%2Fdef")
    assert r["params"] == [("c", "Spring Sale"), ("ref", "abc/def")], r["params"]

def test_new_data():
    """New URLs (different at every test run)."""
    import random
    from urllib.parse import quote
    rnd = random.Random(SEED)
    for _ in range(25):
        pairs = [(rnd.choice(["utm_source", "ref", "id"]), rnd.choice(["", "a b", "x/y", "été"])) for _ in range(rnd.randint(0, 4))]
        host = rnd.choice(["Shop.Example.com", "a.b.example.org"])
        url = f"https://{host}/p?" + "&".join(f"{k}={quote(v)}" for k, v in pairs)
        r = url_summary(url)
        assert r == {"host": host.lower(), "path": "/p", "params": pairs}, url
`,
      wrong: [`from urllib.parse import urlsplit, parse_qsl\n\ndef url_summary(url):\n    p = urlsplit(url)\n    return {"host": p.netloc.lower(), "path": p.path, "params": parse_qsl(p.query)}\n`],
      hints: ["urlsplit(url) gives .netloc, .path, .query.", "parse_qsl decodes the query into pairs; by default it drops blank values.", "parse_qsl(parts.query, keep_blank_values=True)"],
      docs: [["urllib.parse", "urlsplit, parse_qsl, quote and unquote_plus are in Python's standard library: no installation needed."]],
      takeaway: "Use the standard library for formats like URLs: the edge cases are already handled.",
    },
    {
      id: "py1.regex",
      version: 1,
      kind: "function",
      title: "Find campaigns in text",
      mobile: ["py-regex-1"],
      concepts: ["regular-expressions", "lists"],
      goal: "Write two small regular expressions: one to find, one to validate.",
      instructions: ["Write campaigns_in(text): every utm_campaign value found in a block of text (logs, an email), in order. A value stops at &, #, a space or the end of a line.", "Write is_slug(value): True if value is lower-case letters and digits, separated by single _ or - (\"spring_sale-2026\" yes; \"Spring\", \"a__b\", \"_a\" no)."],
      starter: `import re


def campaigns_in(text):
    ...


def is_slug(value):
    ...


log = "GET /?utm_source=x&utm_campaign=spring_sale HTTP/1.1\\nGET /p?utm_campaign=Black-Friday#top"
print(campaigns_in(log))   # ['spring_sale', 'Black-Friday']
print(is_slug("spring_sale-2026"), is_slug("a__b"))   # True False
`,
      solution: `import re


def campaigns_in(text):
    return re.findall(r"utm_campaign=([^&#\\s]+)", text)


def is_slug(value):
    return re.fullmatch(r"[a-z0-9]+(?:[_-][a-z0-9]+)*", value) is not None


log = "GET /?utm_source=x&utm_campaign=spring_sale HTTP/1.1\\nGET /p?utm_campaign=Black-Friday#top"
print(campaigns_in(log))   # ['spring_sale', 'Black-Friday']
print(is_slug("spring_sale-2026"), is_slug("a__b"))   # True False
`,
      tests: `def test_find():
    """Two campaigns in a small log, in order."""
    log = "GET /?utm_source=x&utm_campaign=spring_sale HTTP/1.1\\nGET /p?utm_campaign=Black-Friday#top"
    assert campaigns_in(log) == ["spring_sale", "Black-Friday"], campaigns_in(log)
    assert campaigns_in("nothing here") == []

def test_slug():
    """Valid and invalid slugs."""
    for ok in ["spring_sale-2026", "a", "x1"]:
        assert is_slug(ok), f"{ok!r} is a slug"
    for bad in ["Spring", "a__b", "_a", "a_", "", "a b", "été"]:
        assert not is_slug(bad), f"{bad!r} is not a slug"

def test_new_data():
    """New texts (different at every test run)."""
    import random, re as _re
    rnd = random.Random(SEED)
    for _ in range(25):
        names = [rnd.choice(["spring", "Brand_Terms", "bf-2026", "x"]) for _ in range(rnd.randint(0, 4))]
        text = " ".join(f"/p?utm_campaign={n}" + rnd.choice(["&a=1", "#top", "", "\\n"]) for n in names)
        assert campaigns_in(text) == names, text
        s = rnd.choice(["ab_cd", "ab__cd", "AB", "a-b-c", "-a", "a1_b2"])
        assert is_slug(s) == bool(_re.fullmatch(r"[a-z0-9]+(?:[_-][a-z0-9]+)*", s)), s
`,
      wrong: [`import re\n\ndef campaigns_in(text):\n    return re.findall(r"utm_campaign=(\\w+)", text)\n\ndef is_slug(value):\n    return re.match(r"[a-z0-9_-]+", value) is not None\n`],
      hints: ["A group ( ) in re.findall returns only what it captured.", "[^&#\\s]+ means: one or more characters that are not &, # or whitespace.", "re.fullmatch requires the whole value to match; re.match only its start."],
      docs: [["re.findall", "re.findall(r'id=(\\d+)', 'id=4 id=7') → ['4', '7']."], ["re.fullmatch", "Returns a match only if the whole string matches the pattern."]],
      takeaway: "A regular expression is a rule too: test its edges (double separators, capitals, empty).",
    },
    ...FILE_STEPS,
    {
      id: "py1.csv-totals",
      version: 1,
      kind: "function",
      title: "From a CSV file to another",
      mobile: ["py-13", "py-regex-1", "py-err-3"],
      concepts: ["csv-and-json-stdlib", "files-and-paths", "dictionaries"],
      goal: "Read a CSV with the csv module, aggregate it, write a new CSV.",
      instructions: ["/data/campaigns.csv has the columns campaign, channel, spend, conversions.", "Write channel_totals(src, dst): write dst with the columns channel, spend, conversions (one row per channel, in order of first appearance; spend with 2 decimals) and return the number of channels."],
      starter: `import csv


def channel_totals(src, dst):
    ...


print(channel_totals("/data/campaigns.csv", "/data/channels.csv"))   # 3
print(open("/data/channels.csv").read())
`,
      solution: `import csv


def channel_totals(src, dst):
    totals = {}
    with open(src, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            t = totals.setdefault(row["channel"], [0.0, 0])
            t[0] += float(row["spend"])
            t[1] += int(row["conversions"])
    with open(dst, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["channel", "spend", "conversions"])
        w.writeheader()
        for channel, (spend, conv) in totals.items():
            w.writerow({"channel": channel, "spend": f"{spend:.2f}", "conversions": conv})
    return len(totals)


print(channel_totals("/data/campaigns.csv", "/data/channels.csv"))   # 3
print(open("/data/channels.csv").read())
`,
      files: { "campaigns.csv": "campaign,channel,spend,conversions\nSpring brand,Search,1200.50,48\nSpring generic,Search,2300,61\nLookalike 1%,Social,1800,40\nRetargeting,Social,650,26\nNewsletter partners,Affiliates,400,22\n" },
      tests: `import csv as _csv

def test_example():
    """Three channels; Search = 3,500.50 and 109 conversions."""
    n = channel_totals("/data/campaigns.csv", "/data/t.csv")
    assert n == 3, n
    rows = list(_csv.DictReader(open("/data/t.csv", encoding="utf-8")))
    assert rows[0] == {"channel": "Search", "spend": "3500.50", "conversions": "109"}, rows[0]
    assert [r["channel"] for r in rows] == ["Search", "Social", "Affiliates"]

def test_new_file():
    """A new file (different at every test run)."""
    import random
    rnd = random.Random(SEED)
    rows = [(f"c{i}", rnd.choice(["A", "B", "C", "D"]), round(rnd.uniform(0, 999), 2), rnd.randint(0, 50)) for i in range(25)]
    with open("/data/in.csv", "w", newline="", encoding="utf-8") as f:
        w = _csv.writer(f); w.writerow(["campaign", "channel", "spend", "conversions"]); w.writerows(rows)
    expected = {}
    for _, ch, s, c in rows:
        e = expected.setdefault(ch, [0.0, 0]); e[0] += s; e[1] += c
    assert channel_totals("/data/in.csv", "/data/out.csv") == len(expected)
    got = {r["channel"]: (r["spend"], r["conversions"]) for r in _csv.DictReader(open("/data/out.csv", encoding="utf-8"))}
    assert got == {k: (f"{s:.2f}", str(c)) for k, (s, c) in expected.items()}, got
`,
      wrong: [`import csv\n\ndef channel_totals(src, dst):\n    rows = list(csv.DictReader(open(src)))\n    with open(dst, "w") as f:\n        f.write("channel,spend,conversions\\n")\n        for r in rows:\n            f.write(f"{r['channel']},{r['spend']},{r['conversions']}\\n")\n    return len(rows)\n`],
      hints: ["Read with csv.DictReader: each row is a dictionary of text values — convert with float() and int().", "Accumulate in a dictionary channel → [spend, conversions].", "Write with csv.DictWriter(f, fieldnames=[...]), writeheader(), then writerow() per channel; format spend with f\"{spend:.2f}\"."],
      docs: [["Opening files", "open(path, newline='', encoding='utf-8') is the safe way for CSV."], ["Files here", "Your program can read and write in /data; files are reset at every run."]],
      takeaway: "Reading, aggregating and writing a file is the skeleton of every reporting script.",
    },
    ...FILE_EXPORTS,
    ...COMPUTER_STEPS,
    ...PROJECT_STEPS,
  ],
};
