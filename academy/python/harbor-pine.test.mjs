// Harbor & Pine practice project: same shop as ATLAS, figures recomputed here
// without the Python model.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SHOP_PRODUCTS } from "../atlas/quality-curriculum.mjs";
import { HARBOR_FIGURES, HARBOR_ORDERS_TEMPLATE as T, PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { PROJECT_TEMPLATES } from "./content/projects.mjs";
import { checkPath } from "./projects.mjs";

const read = (name) => readFileSync(new URL("./datasets/harbor-pine/" + name, import.meta.url), "utf8");
const catalogue = JSON.parse(read("catalogue.json"));
const rows = read("orders.csv").trim().split("\n").slice(1).map((line) => line.split(","));

function figures(prices = {}) {
  const price = (p) => prices[p] ?? catalogue[p].price;
  const reasons = {}, seen = new Set(), orders = new Map(), units = {};
  for (const row of rows) {
    const [order, , p, q] = row;
    const why = !/^\d+$/.test(q) || Number(q) < 1 || Number(q) > 20 ? "wrong quantity" : !catalogue[p] ? "unknown product" : seen.has(row.join()) ? "repeated line" : null;
    if (why) { reasons[why] = (reasons[why] ?? 0) + 1; continue; }
    seen.add(row.join());
    units[p] = (units[p] ?? 0) + Number(q);
    orders.set(order, [...(orders.get(order) ?? []), [p, Number(q)]]);
  }
  const cents = (x) => Math.round(x * 100) / 100;
  const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
  const results = [...orders.values()].map((lines) => {
    const products = sum(lines, ([p, q]) => price(p) * q);
    return { lines, result: (products < 50 ? products + 5 : products) * 0.98 - sum(lines, ([p, q]) => catalogue[p].cost * q) - Math.max(...lines.map(([p]) => catalogue[p].shipping)) };
  });
  const losing = results.filter((r) => r.result < 0);
  const refused = sum(Object.values(reasons), (n) => n);
  return {
    accepted: rows.length - refused, refused, reasons, orders: orders.size, sales: sum(Object.entries(units), ([p, q]) => price(p) * q),
    tableSales: units.T3 * price("T3"), tableUnits: units.T3, tableAlone: cents(losing[0]?.result ?? 0), result: cents(sum(results, (r) => r.result)),
    losing: losing.length, lost: cents(sum(losing, (r) => r.result)), kinds: [...new Set(losing.map((r) => JSON.stringify(r.lines)))],
  };
}

test("the shop is the one built in ATLAS: same products and prices", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(catalogue).map(([id, p]) => [id, [p.name, p.price]])), { ...SHOP_PRODUCTS });
});

test("the model answer rests on recomputed figures", () => {
  const { kinds, ...got } = figures();
  assert.deepEqual(got, { ...HARBOR_FIGURES });
  assert.deepEqual(kinds, ['[["T3",1]]'], "only a table sold alone loses money");
  const dearer = figures({ T3: 130 });
  assert.equal(dearer.losing, 0);
  assert.equal(Math.round((dearer.result - got.result) * 100) / 100, 382.2);
  assert.ok(T.model.some((m) => m.includes("€382.20")) && T.model.some((m) => m.includes("€933.94")));
});

test("template: valid paths, nothing given away, separate from the curriculum projects", () => {
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  assert.equal(T.files["shop/figures.py"].match(/raise NotImplementedError/g).length, 3);
  assert.doesNotMatch(T.modelFiles["shop/figures.py"], /NotImplementedError/);
  assert.doesNotMatch(T.files["tests/test_figures.py"], /data\//);
  assert.equal(T.grid.length, 8);
  assert.deepEqual(Object.keys(PRACTICE_TEMPLATES).filter((id) => PROJECT_TEMPLATES[id]), []);
});
