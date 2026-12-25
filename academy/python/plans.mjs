// One way to build the longest exercises, step by step. After each step, the
// learner pastes a few lines under the code and compares what they show.
//
// This is a way to work, not help on the code: it adds no rule to the brief,
// it opens for everyone and it is not recorded. It lives outside the published
// exercises, so it can be improved without a new version. The repair
// py7.debug-leakage has no plan: its steps would name the bugs to find.
// plans.test.mjs builds each exercise in this order and compares every output.
//
// { setup?: lines to paste once, steps: [{ text, code, see }] }
const run = String.raw;
const step = (text, code, see) => ({ text, code, see });

export const PYTHON_PLANS = Object.freeze({
  "py6.normalize-url": { steps: [
    step("The parts. Cut the address with urlsplit and build it again: scheme and host in small letters, / when there is no path, nothing after #.",
      run`print(canonical_url("HTTPS://Shop.Example#top"))
print(canonical_url("https://shop.example/Guide"))`, "https://shop.example/\nhttps://shop.example/Guide"),
    step("The port. Write it only when it is not the usual one for this scheme.",
      run`print(canonical_url("http://shop.example:80/a"))
print(canonical_url("https://shop.example:8443/a"))`, "http://shop.example/a\nhttps://shop.example:8443/a"),
    step("The question part. Read the pairs, leave out the tracking ones, sort the others and write them again.",
      run`print(canonical_url("https://shop.example/a?b=2&utm_source=mail&a=1"))
print(canonical_url("https://shop.example/a?flag=&GCLID=z"))`, "https://shop.example/a?a=1&b=2\nhttps://shop.example/a?flag="),
    step("The % signs of the path. Write a small function for one text, and use it on the path.",
      run`print(canonical_url("https://shop.example/a%7eb/%2f"))`, "https://shop.example/a~b/%2F"),
    step("What is not a web address. Refuse it with ValueError, and quote the original text.",
      run`for bad in ["", "a b", "ftp://shop.example/x", "https://ana:pw@shop.example/", None]:
    try:
        print("accepted", canonical_url(bad))
    except ValueError as error:
        print("refused", repr(bad) in str(error))`, "refused True\nrefused True\nrefused True\nrefused True\nrefused True"),
  ] },
  "py6.link-map": { setup: run`BASE = "https://shop.example/guide/"`, steps: [
    step("The parser alone. For each <a>, keep its href, or None when it has none.",
      run`parser = LinkParser()
parser.feed('<a href="/tea">Tea</a> <p>Text</p> <a name="top">No link</a> <img src="cup.png">')
print(parser.hrefs)`, "['/tea', None]"),
    step("What to skip. Go through the hrefs and count the anchors that are not links to a web page.",
      run`print(link_inventory('<a>None</a> <a href="#top">Top</a> <a href="mailto:hi@shop.example">Mail</a> <a href="/tea">Tea</a>', BASE)["skipped"])`, "3"),
    step("The links to keep. Complete each one with urljoin and write it the canonical way. Then separate the two hosts.",
      run`links = link_inventory('<a href="cups?utm_source=x">Cups</a> <a href="/tea#price">Tea</a> <a href="HTTPS://Other.example">Other</a>', BASE)
print(links["internal"])
print(links["external"])`, "['https://shop.example/guide/cups', 'https://shop.example/tea']\n['https://other.example/']"),
    step("The links that come twice. Count them after you have written them the same way.",
      run`print(link_inventory('<a href="/tea">Tea</a> <a href="/tea#price">Price</a> <a href="/cups">Cups</a>', BASE)["duplicates"])`, "['https://shop.example/tea']"),
  ] },
  "py6.seo-page": { setup: run`BASE = "https://shop.example/"`, steps: [
    step("The headings. When a tag opens, keep its level if it is h1 to h6. Put the other keys in the answer, empty for now.",
      run`print(page_facts("<h1>Tea</h1><h2>Green</h2><p>Text</p><h3>Japan</h3>", BASE)["headings"])`, "[1, 2, 3]"),
    step("The title. The text comes in handle_data, sometimes in several pieces: remember that you are inside a title, and join the pieces at the end.",
      run`facts = page_facts("<title> Tea\n &amp; cups </title><title>Old</title><p>Text</p>", BASE)
print(facts["title"], facts["title_count"])`, "Tea & cups 2"),
    step("The description and the robots. Both are in the attributes of <meta>. Count the tags, even the empty ones.",
      run`facts = page_facts('<meta name="Description" content=""><meta name="description" content=" Tea  shop "><meta name="robots" content="NoIndex, Follow">', BASE)
print(facts["description"], facts["description_count"], facts["robots"])`, "Tea shop 2 noindex, follow"),
    step("The canonical address. It is a <link>, and rel may hold several words.",
      run`print(page_facts('<link rel="stylesheet" href="a.css"><link rel="Canonical" href="/tea">', BASE)["canonical"])`, "https://shop.example/tea"),
    step("What the reader never sees. Between the start and the end of these four tags, keep nothing.",
      run`facts = page_facts("<template><h2>Hidden</h2><title>No</title></template><h1>Seen</h1>", BASE)
print(facts["headings"], facts["title"])`, "[1] None"),
  ] },
  "py6.seo-duplicates": { steps: [
    step("The titles. Write one function that puts together the URLs with the same text: you will need it twice.",
      run`pages = [{"url": "/b", "title": "Tea  Guide"}, {"url": "/a", "title": " tea guide "}, {"url": "/c", "title": " "}, {"url": "/d"}]
print(duplicate_findings(pages)["titles"])`, "[['/a', '/b']]"),
    step("The descriptions. The same function, on another key.",
      run`pages = [{"url": "/d", "description": "Cups"}, {"url": "/b", "description": "Tea"}, {"url": "/a", "description": "tea"}, {"url": "/c", "description": "CUPS"}]
print(duplicate_findings(pages)["descriptions"])`, "[['/a', '/b'], ['/c', '/d']]"),
    step("Two pages with almost the same text. Make the words, then the groups of three words, then compare each pair of pages.",
      run`text = "Our green tea comes from a small farm in the hills and we ship it in a paper bag every single Monday"
pages = [{"url": "/a", "text": text}, {"url": "/b", "text": text.upper() + "!"}, {"url": "/c", "text": "Green tea"}, {"url": "/d", "text": "green tea"}]
print(duplicate_findings(pages)["content"])`, "[['/a', '/b']]"),
    step("A chain. When /a is close to /b, and /b to /c, the three pages make one group.",
      run`words = [f"word{i}" for i in range(40)]
pages = [{"url": url, "text": " ".join(words[start:start + 30])} for url, start in [("/a", 0), ("/b", 2), ("/c", 4)]]
print(duplicate_findings(pages)["content"])`, "[['/a', '/b', '/c']]"),
  ] },
  "py6.retry": { setup: run`# A pretend server: it gives these answers, one after the other.
def attempt(*answers, **options):
    left, waits = list(answers), []
    def transport(url, headers, timeout):
        answer = left.pop(0)
        if answer == "silent":
            raise TimeoutError
        return answer if isinstance(answer, dict) else {"status": answer, "headers": {}}
    try:
        result = fetch_with_retry(transport, "https://api.example", {}, sleep=waits.append, **options)["status"]
    except Exception as error:
        result = f"{type(error).__name__}: {error}"
    print(result, "waits:", waits)`, steps: [
    step("One call. Call transport once and return what it gives.",
      run`attempt(200)
attempt(404)`, "200 waits: []\n404 waits: []"),
    step("Try again. When the status is temporary, wait and call again. Each wait is twice the one before.",
      run`attempt(503, 500, 200)`, "200 waits: [1.0, 2.0]"),
    step("The last attempt. Stop after max_attempts, with the error of the brief.",
      run`attempt(503, 503, max_attempts=2)`, "RuntimeError: HTTP 503 after 2 attempts waits: [1.0]"),
    step("A server that says nothing. transport raises TimeoutError: treat it like a temporary failure, with its own last error.",
      run`attempt("silent", 200)
attempt("silent", "silent", max_attempts=2)`, "200 waits: [1.0]\nTimeoutError: request timed out after 2 attempts waits: [1.0]"),
    step("The right wait. Follow Retry-After when it is a valid number, and never wait longer than max_delay.",
      run`attempt({"status": 429, "headers": {"retry-after": "7"}}, 200)
attempt({"status": 429, "headers": {"Retry-After": "soon"}}, 200)
attempt(503, 503, 503, 200, max_delay=3.0)`, "200 waits: [7.0]\n200 waits: [1.0]\n200 waits: [1.0, 2.0, 3.0]"),
  ] },
  "py6.transform": { setup: run`good = {"id": " O-1 ", "campaign": " Spring  sale ", "channel": "SEARCH", "day": "2026-11-02", "amount": "12.5"}`, steps: [
    step("A good order. Clean its fields and put it in rows. The two lists are in the answer from the start.",
      run`print(transform_orders([good])["rows"])`, "[{'id': 'O-1', 'campaign': 'Spring sale', 'channel': 'search', 'day': '2026-11-02', 'amount': 12.5, 'discount': None}]"),
    step("The texts. Make a list of problems for each order, in the order of the brief, and reject the order when the list is not empty.",
      run`for reject in transform_orders([{**good, "id": " ", "channel": "radio"}, "not an order", good])["rejects"]:
    print(reject)`, "{'index': 0, 'id': None, 'problems': ['invalid id', 'invalid channel']}\n{'index': 1, 'id': None, 'problems': ['invalid record']}"),
    step("The day and the amount. Write one function for money that gives None when the value is not right: the discount will use it too.",
      run`print(transform_orders([{**good, "day": "2026-02-30"}])["rejects"])
for amount in ["1,200", "12.345", -1, True, float("nan")]:
    print(amount, transform_orders([{**good, "amount": amount}])["rejects"][0]["problems"])`, "[{'index': 0, 'id': 'O-1', 'problems': ['invalid day']}]\n1,200 ['invalid amount']\n12.345 ['invalid amount']\n-1 ['invalid amount']\nTrue ['invalid amount']\nnan ['invalid amount']"),
    step("The discount. Empty is None, 0 is a real 0, and it cannot be more than the amount.",
      run`print([row["discount"] for row in transform_orders([{**good, "discount": " "}])["rows"]])
print([row["discount"] for row in transform_orders([{**good, "discount": 0}])["rows"]])
print(transform_orders([{**good, "discount": "20"}])["rejects"])`, "[None]\n[0.0]\n[{'index': 0, 'id': 'O-1', 'problems': ['invalid discount']}]"),
    step("The same id twice. Remember an id only when its order is accepted.",
      run`print(transform_orders([{**good, "day": "?"}, good, good])["rejects"])`, "[{'index': 0, 'id': 'O-1', 'problems': ['invalid day']}, {'index': 2, 'id': 'O-1', 'problems': ['duplicate id']}]"),
  ] },
  "py6.load-sqlite": { setup: run`good = {"id": "O-1", "campaign": "Brand", "channel": "search", "day": "2026-11-02", "amount": 10.0, "discount": None}
def saved(conn):
    return conn.execute("SELECT id, amount, discount FROM orders ORDER BY id").fetchall()`, steps: [
    step("The table and the rows. Create the table, insert each row, return the count. The last line of the start code loads twice: keep one load for now.",
      run`shop = sqlite3.connect(":memory:")
print(load_orders(shop, [good, {**good, "id": "O-2", "discount": 2.0}]))
print(saved(shop))`, "2\n[('O-1', 10.0, None), ('O-2', 10.0, 2.0)]"),
    step("The same load again. An id that exists is updated, never added a second time. You can put the last line back.",
      run`shop = sqlite3.connect(":memory:")
load_orders(shop, [good, {**good, "id": "O-2"}])
print(load_orders(shop, [{**good, "amount": 12.0}]))
print(saved(shop))`, "2\n[('O-1', 12.0, None), ('O-2', 10.0, None)]"),
    step("A wrong row. Check every row before you write the first one, so that nothing is saved.",
      run`shop = sqlite3.connect(":memory:")
load_orders(shop, [good])
for wrong in [{"amount": -5}, {"campaign": " "}, {"discount": 20}]:
    try:
        load_orders(shop, [{**good, "id": "O-8"}, {**good, "id": "O-9", **wrong}])
        print("accepted")
    except ValueError as error:
        print("refused, row 1 named:", "1" in str(error))
print(saved(shop))`, "refused, row 1 named: True\nrefused, row 1 named: True\nrefused, row 1 named: True\n[('O-1', 10.0, None)]"),
  ] },
  "py6.export": { setup: run`orders = [
    {"id": "O-2", "campaign": "Tea, cups", "channel": "search", "day": "2026-11-02", "amount": 45.5, "discount": None},
    {"id": "O-1", "campaign": "Brand", "channel": "email", "day": "2026-11-03", "amount": 10, "discount": 2},
]`, steps: [
    step("The CSV file. Sort, then write the header and the rows, with two decimals. Return the three values from the start.",
      run`result = export_orders(orders, "/data/export-try")
print(result["count"])
print(open(result["csv"], encoding="utf-8").read())`, "2\nid,campaign,channel,day,amount,discount\nO-1,Brand,email,2026-11-03,10.00,2.00\nO-2,\"Tea, cups\",search,2026-11-02,45.50,"),
    step("The JSON file. Same rows, but the amounts stay numbers and an absent discount is null.",
      run`text = open(export_orders(orders, "/data/export-try")["json"], encoding="utf-8").read()
print(json.loads(text)["count"], [order["discount"] for order in json.loads(text)["orders"]], text.endswith("}\n"))`, "2 [2.0, None] True"),
    step("The checks. A blank discount is an absent one, and a wrong row stops everything before a file is written.",
      run`print(export_orders([{**orders[0], "discount": " "}], "/data/export-try")["count"])
for wrong in [{"amount": "10"}, {"amount": -1}, {"discount": 99}, {"id": ""}]:
    try:
        export_orders([{**orders[0], **wrong}], "/data/export-try")
        print("accepted", wrong)
    except ValueError:
        print("refused", wrong)`, "1\nrefused {'amount': '10'}\nrefused {'amount': -1}\nrefused {'discount': 99}\nrefused {'id': ''}"),
  ] },
  "py7.split-scale": { setup: run`rows = np.array([[i, i * 10.0, 5.0] for i in range(10)])
labels = np.arange(10)`, steps: [
    step("Three groups. Shuffle the positions, cut them in three, and take the labels of each group. Return what you have for now.",
      run`parts = split_and_scale(rows, labels, seed=0)
print(parts["y_train"], parts["y_val"], parts["y_test"])`, "[4 6 2 7 3 5] [9 0] [8 1]"),
    step("The scaler. Take the mean and the standard deviation of the training rows only. The third column never changes: its scale is 1.",
      run`parts = split_and_scale(rows, labels, seed=0)
print(parts["mean"].round(2), parts["scale"].round(2))`, "[ 4.5 45.   5. ] [ 1.71 17.08  1.  ]"),
    step("The three tables. Scale each one with the same mean and the same scale.",
      run`parts = split_and_scale(rows, labels, seed=0)
print(parts["X_val"].round(2))
print(parts["X_test"].round(2))`, "[[ 2.63  2.63  0.  ]\n [-2.63 -2.63  0.  ]]\n[[ 2.05  2.05  0.  ]\n [-2.05 -2.05  0.  ]]"),
    step("The refusals. Look at the fractions, the sizes and the values before you calculate.",
      run`for table, options in [(rows, {"train": 0.8}), (rows[:2], {}), (rows * np.nan, {}), (rows[:, 0], {})]:
    try:
        split_and_scale(table, labels[:len(table)], **options)
        print("accepted")
    except ValueError:
        print("refused")`, "refused\nrefused\nrefused\nrefused"),
  ] },
  "py7.metrics": { steps: [
    step("The four counts. One mask for each case, and .sum() counts it.",
      run`result = binary_metrics([1, 1, 1, 0, 0, 0, 0, 0], [1, 1, 0, 1, 0, 0, 0, 0])
print(result["tp"], result["fp"], result["tn"], result["fn"])`, "2 1 4 1"),
    step("The four rates, when every division is possible.",
      run`result = binary_metrics([1, 1, 1, 1, 0, 0, 0, 0], [1, 1, 1, 0, 1, 1, 0, 0])
print(result["accuracy"], round(result["precision"], 3), round(result["recall"], 3), round(result["f1"], 3))`, "0.625 0.6 0.75 0.667"),
    step("The rates that do not exist. Nobody predicted 1, then nobody is really 1, then no 1 is found.",
      run`for truth, predicted in [([1, 0], [0, 0]), ([0, 0], [1, 0]), ([1, 0], [0, 1])]:
    result = binary_metrics(truth, predicted)
    print(result["precision"], result["recall"], result["f1"])`, "None 0.0 None\n0.0 None None\n0.0 0.0 0.0"),
    step("The refusals. Check the shapes and the values first.",
      run`for truth, predicted in [([], []), ([1, 0], [1]), ([1, 2], [1, 0]), (["a", "b"], [1, 0])]:
    try:
        binary_metrics(truth, predicted)
        print("accepted")
    except ValueError:
        print("refused")`, "refused\nrefused\nrefused\nrefused"),
  ] },
  "py7.baseline": { steps: [
    step("The class to predict. Count the ones and the zeros of the training labels. Look at the tie.",
      run`print([majority_baseline(labels, [0, 1])["majority"] for labels in ([0, 0, 1], [1, 1, 0], [1, 0])])`, "[0, 1, 0]"),
    step("The predictions. The same class for every validation row, then the four counts, the accuracy and the share of ones.",
      run`result = majority_baseline([0, 0, 0, 1], [0] * 9 + [1])
print(result["tp"], result["fp"], result["tn"], result["fn"], result["accuracy"], result["val_positive_rate"])`, "0 0 9 1 0.9 0.1"),
    step("The other rates. Take the rules of your binary_metrics: the code is the same.",
      run`for train, validation in [([0, 0, 1], [0, 1]), ([1, 1, 0], [1, 1, 0, 0]), ([1, 1, 0], [0, 0])]:
    result = majority_baseline(train, validation)
    print(result["precision"], result["recall"], None if result["f1"] is None else round(result["f1"], 3))`, "None 0.0 None\n0.5 1.0 0.667\n0.0 None None"),
    step("The refusals. Both lists follow the same rules, so one function can check them.",
      run`for train, validation in [([], [1]), ([1, 0], []), ([1, 2], [1]), ([1, 0], ["a"])]:
    try:
        majority_baseline(train, validation)
        print("accepted")
    except ValueError:
        print("refused")`, "refused\nrefused\nrefused\nrefused"),
  ] },
  "py7.threshold": { steps: [
    step("The cheapest limit. Make the list of candidates, calculate the cost of each one, keep the smallest.",
      run`result = choose_threshold([1, 0, 0], [0.7, 0.2, 0.4])
print(result["threshold"], result["cost"])
result = choose_threshold([0, 1, 0, 1], [0.1, 0.3, 0.6, 0.9])
print(result["threshold"], result["cost"])`, "0.7 0.0\n0.3 1.0"),
    step("The ties. Three limits cost the same here: keep the highest.",
      run`result = choose_threshold([1, 0], [0.3, 0.6], fn_cost=1, fp_cost=1)
print(result["threshold"], result["cost"])`, "1.0 1.0"),
    step("The rest of the answer. Count the mistakes at the limit you chose, then calculate the two rates.",
      run`for truth, chances in [([1, 0], [0.3, 0.6]), ([0, 0], [0.2, 0.4])]:
    result = choose_threshold(truth, chances)
    print(result["fp"], result["fn"], result["precision"], result["recall"])`, "1 0 0.5 1.0\n0 0 None None"),
    step("The refusals. Check the labels, the probabilities and the costs first.",
      run`for truth, chances, cost in [([1, 0], [0.5], 1), ([1, 2], [0.5, 0.5], 1), ([1, 0], [0.5, 1.5], 1), ([1, 0], [0.5, 0.5], -1)]:
    try:
        choose_threshold(truth, chances, fn_cost=cost)
        print("accepted")
    except ValueError:
        print("refused")`, "refused\nrefused\nrefused\nrefused"),
  ] },
  "py3.pd-clean": { setup: run`raw = pd.read_csv("/data/campaigns.csv", dtype=str, keep_default_na=False)`, steps: [
    step("The rows to remove. Take out the TOTAL line, then the repeated rows, and count both. For now, kept is the whole table and anomalies is empty.",
      run`print(clean(raw)[2]["removed"])`, "{'total_line': 1, 'duplicates': 1}"),
    step("The corrections. For each column, make the new values, count those that changed, then replace the column.",
      run`print(clean(raw)[2]["corrected"])`, "{'channel': 2, 'date': 1, 'spend': 1, 'revenue': 0}"),
    step("The rows to exclude. Write the reasons in a new column, then separate the rows that have one.",
      run`kept, anomalies, report = clean(raw)
print(report["excluded"], len(anomalies))
print(sorted(set("; ".join(anomalies["problems"]).split("; "))))`, "5 5\n['conversions exceed clicks', 'missing conversions', 'missing revenue', 'missing spend', 'negative spend']"),
    step("The types. Turn the counts into whole numbers once the unreadable rows are gone, and finish the report.",
      run`kept, anomalies, report = clean(raw)
print(kept[["impressions", "clicks", "conversions"]].sum().tolist())
print(report["rows_used"], list(anomalies.columns)[-1])`, "[7137919, 174625, 9954]\n86 problems"),
  ] },
});

// The lines of one step, as the page adds them under the learner's code.
const linesOf = (plan, i) => `# Step ${i + 1} of the plan. You can delete these lines.\n${plan.setup ? plan.setup + "\n\n" : ""}${plan.steps[i].code}`;

// Which step is at the end of this code, or -1. Changed lines are the learner's own.
export function stepAtEnd(plan, code) {
  const text = code.trimEnd();
  return plan ? plan.steps.findIndex((_, i) => text.endsWith("\n" + linesOf(plan, i))) : -1;
}
// The code with the lines of step i at its end, in place of those of another step.
export function withStep(plan, code, i) {
  const last = stepAtEnd(plan, code);
  const text = last < 0 ? code : code.trimEnd().slice(0, -linesOf(plan, last).length);
  return `${text.trimEnd()}\n\n\n${linesOf(plan, i)}\n`;
}
// Did the end of the output show what the step says?
export const stepShown = (plan, i, output) => ("\n" + output.replace(/\r/g, "").trimEnd()).endsWith("\n" + plan.steps[i].see);
