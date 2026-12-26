// Practice project "A day at the server of the shop": the figures of the model
// answer, calculated again without Python, then the program itself.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { HARBOR_SERVER_TEMPLATE as T, SERVER_FIGURES as F } from "./content/harbor-server.mjs";
import { checkPath } from "./projects.mjs";

const text = (name) => readFileSync(new URL(`./datasets/harbor-server/${name}.csv`, import.meta.url), "utf8").trim().split("\n").slice(1);
const products = new Map(text("products").map((l) => l.split(",")).map(([n, name, price, stock]) => [+n, { name, price: +price, stock: +stock }]));
const sessions = new Map(text("sessions").map((l) => l.split(",")));
const old = text("orders").map((l) => l.split(",")).map(([number, email, lines, total, state]) => ({ number: +number, email, lines: lines.split(" ").map((x) => x.split("x").map(Number)), total: +total, state }));
// Only the body holds commas and quotes.
const requests = text("requests").map((l) => l.match(/^([^,]*),([^,]*),([^,]*),([^,]*),([^,]*),(.*)$/).slice(1)).map(([time, visitor, method, path, token, body]) => ({ time, visitor, method, path, email: sessions.get(token), body: body.replace(/^"|"$/g, "").replaceAll('""', '"') }));
const HOTEL = "192.0.2.50", CURIOUS = "203.0.113.9";

test("the files are possible: totals, sessions, hours", () => {
  for (const o of old) assert.equal(o.lines.reduce((n, [p, q]) => n + products.get(p).price * q, 0), o.total, String(o.number));
  assert.equal(new Set(sessions.values()).size, sessions.size);
  assert.deepEqual(requests.map((q) => q.time), requests.map((q) => q.time).sort());
  assert.ok(requests.every((q) => /^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d+$/.test(q.visitor)), "addresses kept for documentation");
  assert.ok([...sessions.values()].every((e) => e.endsWith(".example")));
});

test("the model answer rests on recomputed figures", () => {
  const stock = new Map([...products].map(([n, p]) => [n, p.stock])), states = new Map(old.map((o) => [o.number, { ...o }]));
  const keys = new Set(), orders = [], hotel = [], signedOut = [], missing = [];
  let again = 0;
  const value = (lines) => lines.reduce((n, l) => n + products.get(+l.product).price * +l.quantity, 0);
  for (const q of requests) {
    const cancel = q.path.match(/^\/orders\/(\d+)\/cancel$/), o = cancel && states.get(+cancel[1]);
    if (o && q.method === "POST" && o.email === q.email && o.state === "paid") { o.state = "cancelled"; for (const [p, n] of o.lines) stock.set(p, stock.get(p) + n); }
    if (q.method !== "POST" || q.path !== "/orders") continue;
    let data; try { data = JSON.parse(q.body); } catch { continue; }
    if (q.visitor === HOTEL) { assert.ok(data.lines.every((l) => typeof l.quantity === "string")); hotel.push(value(data.lines)); continue; }
    if (!q.email) { signedOut.push(value(data.lines)); continue; }
    if (data.lines.some((l) => !Number.isInteger(l.quantity) || l.quantity < 1)) continue;
    if (keys.has(q.email + data.key)) { again++; continue; }
    const need = Object.groupBy(data.lines, (l) => l.product), short = Object.entries(need).some(([p, ls]) => ls.reduce((n, l) => n + l.quantity, 0) > stock.get(+p));
    if (short) { missing.push(data.lines); continue; }
    for (const l of data.lines) stock.set(l.product, stock.get(l.product) - l.quantity);
    keys.add(q.email + data.key);
    orders.push({ visitor: q.visitor, value: value(data.lines), own: data.lines[0].price });
  }
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const curious = requests.filter((q) => q.visitor === CURIOUS), his = orders.filter((o) => o.visitor === CURIOUS);
  assert.deepEqual({
    requests: requests.length, visitors: new Set(requests.map((q) => q.visitor)).size, orders: orders.length, sales: sum(orders.map((o) => o.value)), again,
    hotel: { orders: hotel.length, value: sum(hotel) }, signedOut: { orders: signedOut.length, value: sum(signedOut) },
    stock: { orders: missing.length, value: sum(missing.map(value)), reefWanted: sum(missing.flat().filter((l) => l.product === 21).map((l) => l.quantity)) },
    curious: { read: curious.filter((q) => q.method === "GET").length, sent: curious.filter((q) => q.path === "/orders").length, accepted: his.length, paid: sum(his.map((o) => o.value)) },
  }, F);
  assert.deepEqual(his.map((o) => o.own), [1, 0]);
  assert.deepEqual(curious.filter((q) => q.method === "GET").map((q) => +q.path.split("/")[2]).sort(), old.map((o) => o.number));
  assert.ok(missing.every((lines) => lines.some((l) => l.product === 21)) && stock.get(21) === 0);
  const model = T.model.join(" ");
  for (const part of [`${F.orders} orders, worth €2,409`, "tried six times to order, for €879", "Three people were no longer signed in when they ordered, for €370", "Three more orders, for €352", "from 1001 to 1024", "€1 and €0", "ours: €310", "tried five addresses"]) assert.ok(model.includes(part), part);
  assert.equal(requests.filter((q) => q.visitor === "203.0.113.77").length, 5);
  assert.doesNotMatch(model, /@|-[0-9a-f]{8}/);
});

test("template: valid paths, nothing given away, its own test data", () => {
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  for (const p of Object.values(T.dataFiles)) assert.ok(existsSync(new URL("./" + p, import.meta.url)), p);
  assert.equal(T.files["shop/server.py"].match(/raise NotImplementedError/g).length, 5);
  assert.doesNotMatch(T.modelFiles["shop/server.py"], /NotImplementedError/);
  assert.doesNotMatch(T.files["tests/test_server.py"], /data\/|Pier/);
  assert.equal(T.grid.length, 8);
  assert.equal(PRACTICE_TEMPLATES[T.id], T);
});

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
test("the program gives these figures; other right ways pass, usual mistakes do not", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const run = (server, visitor = "") => {
    const files = { ...T.files, ...Object.fromEntries(Object.entries(T.dataFiles).map(([p, from]) => [p, readFileSync(new URL("./" + from, import.meta.url), "utf8")])), "shop/server.py": server, "main.py": T.files["main.py"].replace('LOOK_AT = ""', `LOOK_AT = "${visitor}"`) };
    py.globals.set("files", py.toPy(files));
    return JSON.parse(py.runPython(`
import contextlib, importlib, io, json, os, runpy, shutil, sys
shutil.rmtree("/project", ignore_errors=True)
for path, text in files.items():
    os.makedirs(os.path.dirname("/project/" + path), exist_ok=True)
    open("/project/" + path, "w").write(text)
os.chdir("/project")
sys.path[:] = ["/project"] + [p for p in sys.path if p != "/project"]
for name in [n for n in sys.modules if n == "main" or n.split(".")[0] in ("shop", "tests")]:
    del sys.modules[name]
importlib.invalidate_caches()
space = runpy.run_path("tests/test_server.py")
failed = []
for name in [n for n in space if n.startswith("test_")]:
    try:
        space[name]()
    except Exception:
        failed.append(name)
out = io.StringIO()
written = None
with contextlib.redirect_stdout(out):
    try:
        runpy.run_path("main.py", run_name="__main__")
        written = open("outputs/journal.csv").read()
    except Exception as e:
        print("stopped:", type(e).__name__)
json.dumps({"failed": failed, "out": out.getvalue(), "written": written})`));
  };
  const model = T.modelFiles["shop/server.py"];
  const start = run(T.files["shop/server.py"]);
  assert.equal(start.failed.length, 10);
  assert.match(start.out, /stopped: NotImplementedError/);
  const { failed, out, written } = run(model);
  assert.deepEqual(failed, []);
  for (const line of ["142 requests from 19 visitors.", "24 new orders, 2409 €. 4 second clicks made no second order.", "Reef lamp 0", "400 badly written: 9, worth 891 €", "401 not signed in: 3, worth 370 €", "409 not enough stock: 3, worth 352 €", "203.0.113.9: 27 refused out of 29", "25 × 404 No such order", "192.0.2.50: 6 refused out of 12", "203.0.113.77: 5 refused out of 5"]) assert.ok(out.includes(line), line + "\n" + out);
  assert.equal(written.trim().split("\n").length, F.requests + 1);
  for (const token of sessions.keys()) assert.ok(!written.includes(token) && !out.includes(token), "a token is never written");

  const hotel = run(model, HOTEL).out.split("All that 192.0.2.50 asked:")[1];
  assert.equal(hotel.match(/^ {6}-> /gm).length, 12);
  assert.ok(hotel.includes('POST /orders {"key": "hotel-60", "lines": [{"product": 52, "quantity": "6"}]}') && !hotel.includes("GET /orders"), hotel);
  for (const token of sessions.keys()) assert.ok(!hotel.includes(token));

  const mistakes = [
    ['path.split("?")[0].strip', "path.strip"],
    ["parts[1].isascii() and parts[1].isdecimal()", 'parts[1].lstrip("-").isdecimal()'],
    ["    if method not in actions:\n        raise Refused(405, \"Wrong method\")\n    return actions[method], number", '    return actions.get(method, "see"), number'],
    ["except ValueError:", "except KeyError:"],
    ["    if not isinstance(data, dict):\n        raise Refused(400, \"The body must be an object\")\n", ""],
    ["not isinstance(key, str) or not key", "key is None"],
    [" or not asked:", ":"],
    ["type(product) is not int or product not in products", "product not in products"],
    [" or product not in products", ""],
    ["type(quantity) is not int or quantity < 1", "not isinstance(quantity, int) or quantity < 1"],
    ["type(quantity) is not int or quantity < 1", "type(quantity) is not int or quantity < 0"],
    ["type(quantity) is not int or quantity < 1", "int(quantity or 0) < 1"],
    ["lines[product] = lines.get(product, 0) + quantity", "lines[product] = quantity"],
    ["if lines[product] > 20", "if quantity > 20"],
    ["if lines[product] > 20", "if lines[product] >= 20"],
    ['    if (email, key) in shop["keys"]:\n        return shop["orders"][shop["keys"][email, key]]\n', ""],
    ['["stock"] < quantity', '["stock"] <= quantity'],
    ['products[product]["name"])\n    for product, quantity in lines.items():\n', 'products[product]["name"])\n'],
    ['max(shop["orders"], default=0) + 1', 'len(shop["orders"]) + 1'],
    ['products[product]["price"] * quantity', 'products[product]["price"]'],
    [' or order["email"] != email', ""],
    ['    if order["state"] == "sent":\n        raise Refused(409, "Already sent")\n', ""],
    ['    if order["state"] == "paid":\n', "    if True:\n"],
    ["order = own_order(number, email, shop)", 'order = shop["orders"][number]'],
  ];
  for (const [from, to] of mistakes) {
    assert.ok(model.includes(from), from);
    assert.ok(run(model.replace(from, to)).failed.length, "not caught: " + to);
  }
  const other = `import json
import re

from shop.refused import Refused

RULES = [("GET", "/products", "products"), ("GET", r"/products/([0-9]+)", "product"), ("POST", "/orders", "order"),
         ("GET", r"/orders/([0-9]+)", "see"), ("POST", r"/orders/([0-9]+)/cancel", "cancel")]


def find(method, path):
    path, *_ = path.partition("?")
    for wanted, pattern, action in RULES:
        found = re.fullmatch(pattern, path)
        if found:
            if method != wanted:
                raise Refused(405, "Wrong method")
            return action, int(found[1]) if found.groups() else None
    raise Refused(404, "No such address")


def read_order(body, products):
    lines = {}
    try:
        data = json.loads(body)
        key = data["key"]
        assert isinstance(key, str) and key and data["lines"]
        for line in data["lines"]:
            p, q = line["product"], line["quantity"]
            assert type(p) is int and type(q) is int and q > 0 and p in products
            lines[p] = lines.get(p, 0) + q
        assert max(lines.values()) <= 20
    except (ValueError, KeyError, TypeError, AssertionError):
        raise Refused(400, "This order cannot be read") from None
    return key, lines


def place(email, key, lines, shop):
    number = shop["keys"].get((email, key))
    if number is None:
        for p in lines:
            if lines[p] > shop["products"][p]["stock"]:
                raise Refused(409, f"Not enough left: {shop['products'][p]['name']}")
        number, total = max(shop["orders"]) + 1, 0
        for p, q in lines.items():
            shop["products"][p]["stock"] -= q
            total += q * shop["products"][p]["price"]
        shop["orders"][number] = dict(number=number, email=email, lines=dict(lines), total=total, state="paid")
        shop["keys"][(email, key)] = number
    return shop["orders"][number]


def own_order(number, email, shop):
    for order in shop["orders"].values():
        if (order["number"], order["email"]) == (number, email):
            return order
    raise Refused(404, "No such order")


def cancel(number, email, shop):
    order = own_order(number, email, shop)
    if order["state"] == "cancelled":
        return order
    if order["state"] == "sent":
        raise Refused(409, "Already sent")
    for p in order["lines"]:
        shop["products"][p]["stock"] += order["lines"][p]
    order["state"] = "cancelled"
    return order
`;
  const second = run(other);
  assert.deepEqual(second.failed, []);
  const same = (o) => o.split("\n").filter((l) => !l.includes("× 400")).join("\n");
  assert.equal(same(second.out), same(out));
});
