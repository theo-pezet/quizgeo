// ATLAS Module 2 — frozen QA7 historical plan builder for edition @2.
//
// This module is a deliberate, immutable copy of the scenario generator and
// fixed/generated scenario definitions shipped in QA7
// (77217ebcd5d1953e6ab2908f8d2b2527e511cc28). It exists so that persisted @2
// attempts continue to be validated against their true historical plan even
// after current content or @3 definitions evolve. @2 referentials remain
// frozen and non-crediting. Do not edit these historical scenarios in place.
import { stream } from "../sim/prng.mjs";
import { getAtlasJsCurriculumReferential } from "./js-curriculum-content.mjs";

export const ATLAS_JS_HISTORICAL_V2_VERSION = "atlas-js-module2@2";
export const ATLAS_JS_HISTORICAL_V2_POLICY = "atlas-js-module2-experimental@2";
export const ATLAS_JS_HISTORICAL_V2_CONTRACT = "atlas-js-curriculum@1";
const HISTORICAL_V2_DEFAULT_SEED = 20261220;
const HISTORICAL_V2_META = Object.freeze({
  "atlas.js-variables-types": { entryFunctions: ["productPriceLabel"], fixed: 4, generated: 3 },
  "atlas.js-operators-metrics": { entryFunctions: ["netRevenue"], fixed: 4, generated: 3 },
  "atlas.js-conditions": { entryFunctions: ["shippingFee"], fixed: 5, generated: 3 },
  "atlas.js-functions": { entryFunctions: ["lineTotal", "discountAmount", "finalCharge"], fixed: 6, generated: 3 },
  "atlas.js-arrays-objects": { entryFunctions: ["catalogueValue"], fixed: 4, generated: 3 },
  "atlas.js-debugging": { entryFunctions: ["orderStatus"], fixed: 4, generated: 3 },
  "atlas.js-order-engine": {
    entryFunctions: ["calculateSubtotal", "discountRate", "shippingCost", "calculateOrder", "validateOrder"],
    fixed: 32,
    generated: 5,
  },
});
const HISTORICAL_V2_ITEMS = Object.freeze(Object.fromEntries(Object.entries(HISTORICAL_V2_META).map(([id, meta]) => [id, Object.freeze({
  id,
  kind: id === "atlas.js-order-engine" ? "project" : "activity",
  entryFunctions: Object.freeze([...meta.entryFunctions]),
  scenarioCounts: Object.freeze({ fixed: meta.fixed, generated: meta.generated }),
})])));

// --- Expected host-side formulas (independent from learner code) ----------

function expectedProductLabel(price, quantity, inStock) {
  return "price=" + price + ", quantity=" + quantity + ", total=" + (price * quantity) + ", available=" + String(inStock);
}
function expectedNetRevenue(price, quantity, discountPercent) {
  const gross = price * quantity;
  const discount = gross * discountPercent / 100;
  return Math.round((gross - discount) * 100) / 100;
}
function expectedShippingFee(subtotal, member) {
  if (subtotal <= 0) return 0;
  if (member === true) return 0;
  if (subtotal >= 75) return 0;
  return 9.9;
}
function expectedLineTotal(price, quantity) {
  return price * quantity;
}
function expectedDiscountAmount(gross, discountPercent) {
  return Math.round(gross * discountPercent) / 100;
}
function expectedFinalCharge(price, quantity, discountPercent, shippingFee) {
  const subtotal = expectedLineTotal(price, quantity);
  const discount = expectedDiscountAmount(subtotal, discountPercent);
  return Math.round((subtotal - discount + shippingFee) * 100) / 100;
}
function expectedCatalogueValue(items) {
  let total = 0;
  for (const item of items) total += item.price * item.quantity;
  return total;
}
function expectedOrderStatus(price, quantity, isMember) {
  const total = price * quantity;
  if (total >= 100) return "priority";
  if (isMember === true) return "member";
  return "standard";
}
function expectedProjectSubtotal(items) {
  let total = 0;
  for (const item of items) total += item.price * item.quantity;
  return total;
}
function expectedProjectDiscountRate(customer, subtotal) {
  if (customer.member === true) {
    if (subtotal >= 150) return 0.15;
    return 0.1;
  }
  if (subtotal >= 200) return 0.05;
  return 0;
}
function expectedProjectShippingCost(subtotal, customer) {
  if (subtotal === 0) return 0;
  if (customer.member === true) return 0;
  if (subtotal >= 75) return 0;
  return 9.9;
}
function expectedProjectOrderTotal(order) {
  const subtotal = expectedProjectSubtotal(order.items);
  const rate = expectedProjectDiscountRate(order.customer, subtotal);
  const discount = subtotal * rate;
  const shipping = expectedProjectShippingCost(subtotal, order.customer);
  return Math.round((subtotal - discount + shipping) * 100) / 100;
}
function expectedProjectOrderValid(order) {
  if (order === null || typeof order !== "object" || Array.isArray(order)) return false;
  if (!Array.isArray(order.items)) return false;
  if (order.customer === null || typeof order.customer !== "object" || Array.isArray(order.customer)) return false;
  if (typeof order.customer.member !== "boolean") return false;
  for (const item of order.items) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) return false;
    if (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price < 0) return false;
    if (typeof item.quantity !== "number" || !Number.isFinite(item.quantity) || item.quantity <= 0) return false;
    if (Math.floor(item.quantity) !== item.quantity) return false;
  }
  return true;
}

function deepFreezeCopy(value) {
  if (Array.isArray(value)) return Object.freeze(value.map(deepFreezeCopy));
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value)) out[key] = deepFreezeCopy(value[key]);
    return Object.freeze(out);
  }
  return value;
}

function makeScenario({ id, label, entry, args, expectedType, expectedValue, checkId, generated = false }) {
  return Object.freeze({
    id,
    label,
    entry,
    args: deepFreezeCopy(args),
    clicks: Object.freeze([]),
    observeIds: Object.freeze([]),
    expectedType,
    expectedValue,
    checkId,
    generated: generated === true,
  });
}

// --- Fixed scenarios (host expected values computed from the formulas) -----

const FIXED = {
  "atlas.js-variables-types": [
    makeScenario({ id: "standard", label: "Standard product: price 12.5, quantity 4, in stock", entry: "productPriceLabel", args: [12.5, 4, true], expectedType: "string", expectedValue: expectedProductLabel(12.5, 4, true), checkId: "variables-typed-output" }),
    makeScenario({ id: "zero-quantity", label: "Zero quantity: price 19.5, quantity 0, unavailable", entry: "productPriceLabel", args: [19.5, 0, false], expectedType: "string", expectedValue: expectedProductLabel(19.5, 0, false), checkId: "variables-zero-boundaries" }),
    makeScenario({ id: "zero-price", label: "Zero price: price 0, quantity 7, in stock", entry: "productPriceLabel", args: [0, 7, true], expectedType: "string", expectedValue: expectedProductLabel(0, 7, true), checkId: "variables-zero-boundaries" }),
    makeScenario({ id: "decimal-price", label: "Decimal price: price 2.5, quantity 3, unavailable", entry: "productPriceLabel", args: [2.5, 3, false], expectedType: "string", expectedValue: expectedProductLabel(2.5, 3, false), checkId: "variables-typed-output" }),
  ],
  "atlas.js-operators-metrics": [
    makeScenario({ id: "standard-discount", label: "Standard order with 10% discount: price 24, quantity 4", entry: "netRevenue", args: [24, 4, 10], expectedType: "number", expectedValue: expectedNetRevenue(24, 4, 10), checkId: "operators-commercial-formula" }),
    makeScenario({ id: "no-discount", label: "No discount: price 12.5, quantity 3, 0%", entry: "netRevenue", args: [12.5, 3, 0], expectedType: "number", expectedValue: expectedNetRevenue(12.5, 3, 0), checkId: "operators-boundary-discount" }),
    makeScenario({ id: "full-discount", label: "Full discount: price 19.5, quantity 4, 100%", entry: "netRevenue", args: [19.5, 4, 100], expectedType: "number", expectedValue: expectedNetRevenue(19.5, 4, 100), checkId: "operators-boundary-discount" }),
    makeScenario({ id: "round-to-cents", label: "Fractional cents: price 2.5, quantity 3, 25% discount", entry: "netRevenue", args: [2.5, 3, 25], expectedType: "number", expectedValue: expectedNetRevenue(2.5, 3, 25), checkId: "operators-rounding-cents" }),
  ],
  "atlas.js-conditions": [
    makeScenario({ id: "below-threshold", label: "Below free-shipping threshold: subtotal 74.99, non-member", entry: "shippingFee", args: [74.99, false], expectedType: "number", expectedValue: expectedShippingFee(74.99, false), checkId: "conditions-threshold-boundaries" }),
    makeScenario({ id: "at-threshold", label: "Exactly at free-shipping threshold: subtotal 75, non-member", entry: "shippingFee", args: [75, false], expectedType: "number", expectedValue: expectedShippingFee(75, false), checkId: "conditions-threshold-boundaries" }),
    makeScenario({ id: "member-free", label: "Member below threshold: subtotal 20, member", entry: "shippingFee", args: [20, true], expectedType: "number", expectedValue: expectedShippingFee(20, true), checkId: "conditions-membership-rule" }),
    makeScenario({ id: "empty-order", label: "Empty order: subtotal 0, non-member", entry: "shippingFee", args: [0, false], expectedType: "number", expectedValue: expectedShippingFee(0, false), checkId: "conditions-zero-order" }),
    makeScenario({ id: "negative-subtotal", label: "Negative subtotal: subtotal -10, non-member", entry: "shippingFee", args: [-10, false], expectedType: "number", expectedValue: expectedShippingFee(-10, false), checkId: "conditions-zero-order" }),
  ],
  "atlas.js-functions": [
    makeScenario({ id: "line-total", label: "Line total helper: price 12.5, quantity 4", entry: "lineTotal", args: [12.5, 4], expectedType: "number", expectedValue: expectedLineTotal(12.5, 4), checkId: "functions-line-total" }),
    makeScenario({ id: "discount-helper", label: "Discount helper: gross 80, 15%", entry: "discountAmount", args: [80, 15], expectedType: "number", expectedValue: expectedDiscountAmount(80, 15), checkId: "functions-discount-helper" }),
    makeScenario({ id: "discount-helper-rounding", label: "Discount helper rounding to cents: gross 19.99, 15%", entry: "discountAmount", args: [19.99, 15], expectedType: "number", expectedValue: expectedDiscountAmount(19.99, 15), checkId: "functions-discount-helper" }),
    makeScenario({ id: "final-charge-standard", label: "Composed final charge: price 24, quantity 2, 10% discount, shipping 9.9", entry: "finalCharge", args: [24, 2, 10, 9.9], expectedType: "number", expectedValue: expectedFinalCharge(24, 2, 10, 9.9), checkId: "functions-composition" }),
    makeScenario({ id: "final-charge-free-shipping", label: "Composed final charge with free shipping: price 15, quantity 4, 20% discount", entry: "finalCharge", args: [15, 4, 20, 0], expectedType: "number", expectedValue: expectedFinalCharge(15, 4, 20, 0), checkId: "functions-composition" }),
    makeScenario({ id: "final-charge-rounding", label: "Composed final charge rounding to cents: price 19.99, quantity 2, 10% discount, shipping 9.9", entry: "finalCharge", args: [19.99, 2, 10, 9.9], expectedType: "number", expectedValue: expectedFinalCharge(19.99, 2, 10, 9.9), checkId: "functions-composition" }),
  ],
  "atlas.js-arrays-objects": [
    makeScenario({ id: "two-products", label: "Two products in the catalogue", entry: "catalogueValue", args: [[{ name: "Ash chair", price: 80, quantity: 2 }, { name: "Cedar table", price: 45, quantity: 1 }]], expectedType: "number", expectedValue: expectedCatalogueValue([{ price: 80, quantity: 2 }, { price: 45, quantity: 1 }]), checkId: "arrays-catalogue-sum" }),
    makeScenario({ id: "empty-catalogue", label: "Empty catalogue", entry: "catalogueValue", args: [[]], expectedType: "number", expectedValue: expectedCatalogueValue([]), checkId: "arrays-empty-catalogue" }),
    makeScenario({ id: "zero-stock", label: "One product with zero stock and one available", entry: "catalogueValue", args: [[{ name: "Reclaimed bench", price: 120, quantity: 0 }, { name: "Reed stool", price: 15, quantity: 3 }]], expectedType: "number", expectedValue: expectedCatalogueValue([{ price: 120, quantity: 0 }, { price: 15, quantity: 3 }]), checkId: "arrays-mixed-stock" }),
    makeScenario({ id: "decimal-prices", label: "Decimal product prices", entry: "catalogueValue", args: [[{ name: "Cushion", price: 12.5, quantity: 2 }, { name: "Linen lamp", price: 7.25, quantity: 4 }]], expectedType: "number", expectedValue: expectedCatalogueValue([{ price: 12.5, quantity: 2 }, { price: 7.25, quantity: 4 }]), checkId: "arrays-catalogue-sum" }),
  ],
  "atlas.js-debugging": [
    makeScenario({ id: "priority-order", label: "High-value non-member order: price 120, quantity 1", entry: "orderStatus", args: [120, 1, false], expectedType: "string", expectedValue: expectedOrderStatus(120, 1, false), checkId: "debugging-priority-rule" }),
    makeScenario({ id: "priority-boundary", label: "Priority boundary: price 50, quantity 2, member", entry: "orderStatus", args: [50, 2, true], expectedType: "string", expectedValue: expectedOrderStatus(50, 2, true), checkId: "debugging-boundary-rule" }),
    makeScenario({ id: "member-order", label: "Member below priority threshold: price 30, quantity 1", entry: "orderStatus", args: [30, 1, true], expectedType: "string", expectedValue: expectedOrderStatus(30, 1, true), checkId: "debugging-membership-branch" }),
    makeScenario({ id: "standard-order", label: "Standard non-member order: price 20, quantity 1", entry: "orderStatus", args: [20, 1, false], expectedType: "string", expectedValue: expectedOrderStatus(20, 1, false), checkId: "debugging-membership-branch" }),
  ],
  "atlas.js-order-engine": [
    makeScenario({ id: "subtotal-empty", label: "Project subtotal: empty items array", entry: "calculateSubtotal", args: [[]], expectedType: "number", expectedValue: expectedProjectSubtotal([]), checkId: "project-subtotal" }),
    makeScenario({ id: "subtotal-two-items", label: "Project subtotal: two product objects", entry: "calculateSubtotal", args: [[{ name: "Ash chair", price: 80, quantity: 2 }, { name: "Cedar table", price: 45, quantity: 1 }]], expectedType: "number", expectedValue: expectedProjectSubtotal([{ price: 80, quantity: 2 }, { price: 45, quantity: 1 }]), checkId: "project-subtotal" }),
    makeScenario({ id: "discount-regular-small", label: "Project discount: non-member below 200", entry: "discountRate", args: [{ member: false }, 80], expectedType: "number", expectedValue: expectedProjectDiscountRate({ member: false }, 80), checkId: "project-discount-rate" }),
    makeScenario({ id: "discount-member-small", label: "Project discount: member below 150", entry: "discountRate", args: [{ member: true }, 120], expectedType: "number", expectedValue: expectedProjectDiscountRate({ member: true }, 120), checkId: "project-discount-rate" }),
    makeScenario({ id: "discount-nonmember-large", label: "Project discount: non-member at 200", entry: "discountRate", args: [{ member: false }, 200], expectedType: "number", expectedValue: expectedProjectDiscountRate({ member: false }, 200), checkId: "project-discount-rate" }),
    makeScenario({ id: "discount-member-large", label: "Project discount: member at 150", entry: "discountRate", args: [{ member: true }, 150], expectedType: "number", expectedValue: expectedProjectDiscountRate({ member: true }, 150), checkId: "project-discount-rate" }),
    makeScenario({ id: "shipping-empty", label: "Project shipping: empty order", entry: "shippingCost", args: [0, { member: false }], expectedType: "number", expectedValue: expectedProjectShippingCost(0, { member: false }), checkId: "project-shipping-cost" }),
    makeScenario({ id: "shipping-nonmember-paid", label: "Project shipping: non-member below 75", entry: "shippingCost", args: [50, { member: false }], expectedType: "number", expectedValue: expectedProjectShippingCost(50, { member: false }), checkId: "project-shipping-cost" }),
    makeScenario({ id: "shipping-nonmember-free", label: "Project shipping: non-member at 75", entry: "shippingCost", args: [75, { member: false }], expectedType: "number", expectedValue: expectedProjectShippingCost(75, { member: false }), checkId: "project-shipping-cost" }),
    makeScenario({ id: "shipping-member-free", label: "Project shipping: member below 75", entry: "shippingCost", args: [20, { member: true }], expectedType: "number", expectedValue: expectedProjectShippingCost(20, { member: true }), checkId: "project-shipping-cost" }),
    makeScenario({ id: "order-regular", label: "Project order total: non-member above 75 with free shipping and no discount", entry: "calculateOrder", args: [{ items: [{ name: "Ash chair", price: 24, quantity: 2 }, { name: "Cedar table", price: 35, quantity: 1 }], customer: { member: false } }], expectedType: "number", expectedValue: expectedProjectOrderTotal({ items: [{ price: 24, quantity: 2 }, { price: 35, quantity: 1 }], customer: { member: false } }), checkId: "project-order-total" }),
    makeScenario({ id: "order-member", label: "Project order total: member with large-order discount and free shipping", entry: "calculateOrder", args: [{ items: [{ name: "Oak desk", price: 30, quantity: 4 }, { name: "Linen lamp", price: 20, quantity: 3 }], customer: { member: true } }], expectedType: "number", expectedValue: expectedProjectOrderTotal({ items: [{ price: 30, quantity: 4 }, { price: 20, quantity: 3 }], customer: { member: true } }), checkId: "project-order-total" }),
    makeScenario({ id: "order-small-nonmember", label: "Project order total: non-member below 75 with paid shipping and a decimal subtotal", entry: "calculateOrder", args: [{ items: [{ name: "Reed stool", price: 19.99, quantity: 2 }], customer: { member: false } }], expectedType: "number", expectedValue: expectedProjectOrderTotal({ items: [{ price: 19.99, quantity: 2 }], customer: { member: false } }), checkId: "project-order-total" }),
    makeScenario({ id: "order-large-nonmember", label: "Project order total: non-member at 200 with 5% discount and free shipping", entry: "calculateOrder", args: [{ items: [{ name: "Harbor bench", price: 55, quantity: 4 }], customer: { member: false } }], expectedType: "number", expectedValue: expectedProjectOrderTotal({ items: [{ price: 55, quantity: 4 }], customer: { member: false } }), checkId: "project-order-total" }),
    makeScenario({ id: "validation-valid", label: "Project validation: valid non-empty order", entry: "validateOrder", args: [{ items: [{ name: "Ash chair", price: 80, quantity: 2 }], customer: { member: true } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 80, quantity: 2 }], customer: { member: true } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-empty-cart", label: "Project validation: empty items array is valid", entry: "validateOrder", args: [{ items: [], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-valid-zero-price", label: "Project validation: valid order with zero price and a non-member customer", entry: "validateOrder", args: [{ items: [{ name: "Cushion sample", price: 0, quantity: 2 }], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 0, quantity: 2 }], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-null-order", label: "Project validation: null order is invalid", entry: "validateOrder", args: [null], expectedType: "boolean", expectedValue: expectedProjectOrderValid(null), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-missing-customer", label: "Project validation: missing customer is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: 1 }] }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: 1 }] }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-null-customer", label: "Project validation: null customer is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: 1 }], customer: null }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: 1 }], customer: null }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-member-missing", label: "Project validation: missing member property is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: 1 }], customer: {} }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: 1 }], customer: {} }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-member-wrong-type", label: "Project validation: non-boolean member property is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: 1 }], customer: { member: "true" } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: 1 }], customer: { member: "true" } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-items-missing", label: "Project validation: missing items property is invalid", entry: "validateOrder", args: [{ customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-items-wrong-type", label: "Project validation: non-array items object is invalid", entry: "validateOrder", args: [{ items: { name: "Ash chair" }, customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: { name: "Ash chair" }, customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-zero-quantity", label: "Project validation: quantity 0 is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: 0 }], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: 0 }], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-negative-quantity", label: "Project validation: negative quantity is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: -2 }], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: -2 }], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-fractional-quantity", label: "Project validation: fractional quantity is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: 1.5 }], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: 1.5 }], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-non-numeric-quantity", label: "Project validation: non-numeric quantity is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: 15, quantity: "2" }], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: 15, quantity: "2" }], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-negative-price", label: "Project validation: negative price is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: -5, quantity: 1 }], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: -5, quantity: 1 }], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-non-numeric-price", label: "Project validation: non-numeric price is invalid", entry: "validateOrder", args: [{ items: [{ name: "Reed stool", price: "20", quantity: 1 }], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [{ price: "20", quantity: 1 }], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-null-item", label: "Project validation: null item is invalid", entry: "validateOrder", args: [{ items: [null], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: [null], customer: { member: false } }), checkId: "project-order-validation" }),
    makeScenario({ id: "validation-non-object-item", label: "Project validation: non-object item is invalid", entry: "validateOrder", args: [{ items: ["Ash chair"], customer: { member: false } }], expectedType: "boolean", expectedValue: expectedProjectOrderValid({ items: ["Ash chair"], customer: { member: false } }), checkId: "project-order-validation" }),
  ],
};

// --- Generated scenarios (bounded, deterministic per seed) -----------------

function randomInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}
function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}
function tupleKey(args) {
  return JSON.stringify(args);
}

function generatedChecksFor(item, seed) {
  const rand = stream(seed, `atlas-js-curriculum.${item.id}.generated@1`);
  const fixedKeys = new Set(FIXED[item.id].map((scenario) => tupleKey(scenario.args)));
  const generated = [];
  const push = (spec) => {
    if (fixedKeys.has(tupleKey(spec.args))) return false;
    generated.push(makeScenario({ ...spec, generated: true }));
    return true;
  };
  if (item.id === "atlas.js-variables-types") {
    let attempts = 0;
    while (generated.filter((s) => s.id === "generated-1").length === 0 && attempts < 100) {
      attempts += 1;
      const price = (1 + Math.floor(rand() * 396)) / 4;
      const quantity = randomInt(rand, 1, 20);
      const inStock = rand() < 0.5;
      push({ id: "generated-1", label: `Generated 1: price ${price}, quantity ${quantity}, available ${inStock}`, entry: "productPriceLabel", args: [price, quantity, inStock], expectedType: "string", expectedValue: expectedProductLabel(price, quantity, inStock), checkId: "variables-typed-output" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-2").length === 0 && attempts < 100) {
      attempts += 1;
      const price = (1 + Math.floor(rand() * 396)) / 4;
      push({ id: "generated-2", label: `Generated 2: zero quantity boundary with price ${price}`, entry: "productPriceLabel", args: [price, 0, false], expectedType: "string", expectedValue: expectedProductLabel(price, 0, false), checkId: "variables-zero-boundaries" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-3").length === 0 && attempts < 100) {
      attempts += 1;
      const price = (1 + Math.floor(rand() * 396)) / 4;
      const quantity = randomInt(rand, 1, 20);
      const inStock = rand() < 0.5;
      if (generated.some((s) => tupleKey(s.args) === tupleKey([price, quantity, inStock]))) continue;
      push({ id: "generated-3", label: `Generated 3: price ${price}, quantity ${quantity}, available ${inStock}`, entry: "productPriceLabel", args: [price, quantity, inStock], expectedType: "string", expectedValue: expectedProductLabel(price, quantity, inStock), checkId: "variables-typed-output" });
    }
  } else if (item.id === "atlas.js-operators-metrics") {
    let attempts = 0;
    while (generated.filter((s) => s.id === "generated-1").length === 0 && attempts < 100) {
      attempts += 1;
      const price = (1 + Math.floor(rand() * 160)) / 4;
      const quantity = randomInt(rand, 1, 12);
      const discountPercent = pick(rand, [10, 20, 30, 40]);
      push({ id: "generated-1", label: `Generated 1: price ${price}, quantity ${quantity}, discount ${discountPercent}%`, entry: "netRevenue", args: [price, quantity, discountPercent], expectedType: "number", expectedValue: expectedNetRevenue(price, quantity, discountPercent), checkId: "operators-commercial-formula" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-2").length === 0 && attempts < 100) {
      attempts += 1;
      const price = (2 + Math.floor(rand() * 80)) / 4;
      const discountPercent = pick(rand, [0, 50, 100]);
      push({ id: "generated-2", label: `Generated 2: zero quantity boundary with price ${price}, discount ${discountPercent}%`, entry: "netRevenue", args: [price, 0, discountPercent], expectedType: "number", expectedValue: expectedNetRevenue(price, 0, discountPercent), checkId: "operators-boundary-discount" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-3").length === 0 && attempts < 200) {
      attempts += 1;
      const price = (1 + Math.floor(rand() * 120)) / 4;
      const quantity = randomInt(rand, 1, 10);
      const discountPercent = pick(rand, [15, 25, 35, 45]);
      const expected = expectedNetRevenue(price, quantity, discountPercent);
      const scaled = expected * 100;
      if (Math.abs((scaled % 1) - 0.5) < 1e-9) continue;
      push({ id: "generated-3", label: `Generated 3: rounding to cents for price ${price}, quantity ${quantity}, discount ${discountPercent}%`, entry: "netRevenue", args: [price, quantity, discountPercent], expectedType: "number", expectedValue: expected, checkId: "operators-rounding-cents" });
    }
  } else if (item.id === "atlas.js-conditions") {
    let attempts = 0;
    while (generated.filter((s) => s.id === "generated-1").length === 0 && attempts < 100) {
      attempts += 1;
      const subtotal = (1 + Math.floor(rand() * 420)) / 4;
      push({ id: "generated-1", label: `Generated 1: non-member threshold check with subtotal ${subtotal}`, entry: "shippingFee", args: [subtotal, false], expectedType: "number", expectedValue: expectedShippingFee(subtotal, false), checkId: "conditions-threshold-boundaries" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-2").length === 0 && attempts < 100) {
      attempts += 1;
      const subtotal = (1 + Math.floor(rand() * 280)) / 4;
      push({ id: "generated-2", label: `Generated 2: member free shipping with subtotal ${subtotal}`, entry: "shippingFee", args: [subtotal, true], expectedType: "number", expectedValue: expectedShippingFee(subtotal, true), checkId: "conditions-membership-rule" });
    }
    push({ id: "generated-3", label: "Generated 3: empty order for a member", entry: "shippingFee", args: [0, true], expectedType: "number", expectedValue: expectedShippingFee(0, true), checkId: "conditions-zero-order" });
  } else if (item.id === "atlas.js-functions") {
    let attempts = 0;
    while (generated.filter((s) => s.id === "generated-1").length === 0 && attempts < 100) {
      attempts += 1;
      const price = (1 + Math.floor(rand() * 200)) / 4;
      const quantity = randomInt(rand, 1, 15);
      push({ id: "generated-1", label: `Generated 1: lineTotal with price ${price}, quantity ${quantity}`, entry: "lineTotal", args: [price, quantity], expectedType: "number", expectedValue: expectedLineTotal(price, quantity), checkId: "functions-line-total" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-2").length === 0 && attempts < 100) {
      attempts += 1;
      const gross = (1 + Math.floor(rand() * 99)) / 2;
      const discountPercent = pick(rand, [10, 20, 30]);
      push({ id: "generated-2", label: `Generated 2: discountAmount with gross ${gross}, discount ${discountPercent}%`, entry: "discountAmount", args: [gross, discountPercent], expectedType: "number", expectedValue: expectedDiscountAmount(gross, discountPercent), checkId: "functions-discount-helper" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-3").length === 0 && attempts < 100) {
      attempts += 1;
      const price = (1 + Math.floor(rand() * 80)) / 2;
      const quantity = randomInt(rand, 1, 12);
      const discountPercent = pick(rand, [10, 20]);
      const shippingFee = pick(rand, [0, 9.9]);
      push({ id: "generated-3", label: `Generated 3: finalCharge with price ${price}, quantity ${quantity}, discount ${discountPercent}%, shipping ${shippingFee}`, entry: "finalCharge", args: [price, quantity, discountPercent, shippingFee], expectedType: "number", expectedValue: expectedFinalCharge(price, quantity, discountPercent, shippingFee), checkId: "functions-composition" });
    }
  } else if (item.id === "atlas.js-arrays-objects") {
    const names = ["Ash chair", "Cedar table", "Reed stool", "Oak desk", "Linen lamp", "Harbor bench"];
    let attempts = 0;
    while (generated.filter((s) => s.id === "generated-1").length === 0 && attempts < 100) {
      attempts += 1;
      const size = randomInt(rand, 2, 5);
      const items = [];
      for (let i = 0; i < size; i += 1) {
        items.push({ name: names[i % names.length], price: (1 + Math.floor(rand() * 160)) / 4, quantity: randomInt(rand, 1, 6) });
      }
      push({ id: "generated-1", label: `Generated 1: catalogue with ${size} products`, entry: "catalogueValue", args: [items], expectedType: "number", expectedValue: expectedCatalogueValue(items), checkId: "arrays-catalogue-sum" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-2").length === 0 && attempts < 100) {
      attempts += 1;
      const size = randomInt(rand, 3, 5);
      const items = [];
      for (let i = 0; i < size; i += 1) {
        items.push({ name: names[i % names.length], price: (1 + Math.floor(rand() * 160)) / 4, quantity: i === size - 1 ? 0 : randomInt(rand, 1, 5) });
      }
      push({ id: "generated-2", label: `Generated 2: mixed stock catalogue with ${size} products and a zero-quantity item`, entry: "catalogueValue", args: [items], expectedType: "number", expectedValue: expectedCatalogueValue(items), checkId: "arrays-mixed-stock" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-3").length === 0 && attempts < 100) {
      attempts += 1;
      const size = randomInt(rand, 1, 4);
      const items = [];
      for (let i = 0; i < size; i += 1) {
        let price = (1 + Math.floor(rand() * 160)) / 4;
        if (i === 0 && Number.isInteger(price)) price += 0.25;
        items.push({ name: names[i % names.length], price, quantity: randomInt(rand, 1, 8) });
      }
      push({ id: "generated-3", label: `Generated 3: decimal-price catalogue with ${size} product${size === 1 ? "" : "s"}`, entry: "catalogueValue", args: [items], expectedType: "number", expectedValue: expectedCatalogueValue(items), checkId: "arrays-catalogue-sum" });
    }
  } else if (item.id === "atlas.js-debugging") {
    let attempts = 0;
    while (generated.filter((s) => s.id === "generated-1").length === 0 && attempts < 200) {
      attempts += 1;
      const price = randomInt(rand, 30, 70);
      const quantity = randomInt(rand, 3, 5);
      if (price * quantity < 100) continue;
      const isMember = rand() < 0.5;
      push({ id: "generated-1", label: `Generated 1: priority order with price ${price}, quantity ${quantity}, member ${isMember}`, entry: "orderStatus", args: [price, quantity, isMember], expectedType: "string", expectedValue: expectedOrderStatus(price, quantity, isMember), checkId: "debugging-priority-rule" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-2").length === 0 && attempts < 50) {
      attempts += 1;
      const divisors = pick(rand, [2, 4, 5]);
      const boundaryPrice = 100 / divisors;
      const boundaryMember = rand() < 0.5;
      const label = `Generated 2: exactly 100 priority boundary with price ${boundaryPrice}, quantity ${divisors}, member ${boundaryMember}`;
      if (fixedKeys.has(tupleKey([boundaryPrice, divisors, boundaryMember]))) continue;
      push({ id: "generated-2", label, entry: "orderStatus", args: [boundaryPrice, divisors, boundaryMember], expectedType: "string", expectedValue: expectedOrderStatus(boundaryPrice, divisors, boundaryMember), checkId: "debugging-boundary-rule" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-3").length === 0 && attempts < 100) {
      attempts += 1;
      const price = randomInt(rand, 5, 19);
      const quantity = randomInt(rand, 1, 4);
      const isMember = rand() < 0.5;
      push({ id: "generated-3", label: `Generated 3: below-priority order with price ${price}, quantity ${quantity}, member ${isMember}`, entry: "orderStatus", args: [price, quantity, isMember], expectedType: "string", expectedValue: expectedOrderStatus(price, quantity, isMember), checkId: "debugging-membership-branch" });
    }
  } else if (item.id === "atlas.js-order-engine") {
    const names = ["Ash chair", "Cedar table", "Reed stool", "Oak desk", "Linen lamp", "Harbor bench"];
    let attempts = 0;
    while (generated.filter((s) => s.id === "generated-1").length === 0 && attempts < 100) {
      attempts += 1;
      const size = randomInt(rand, 3, 5);
      const items = [];
      for (let i = 0; i < size; i += 1) {
        items.push({ name: names[i % names.length], price: randomInt(rand, 10, 70), quantity: randomInt(rand, 1, 5) });
      }
      push({ id: "generated-1", label: `Generated 1: project subtotal with ${size} products`, entry: "calculateSubtotal", args: [items], expectedType: "number", expectedValue: expectedProjectSubtotal(items), checkId: "project-subtotal" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-2").length === 0 && attempts < 100) {
      attempts += 1;
      const customer = { member: rand() < 0.5 };
      const subtotal = randomInt(rand, 40, 260);
      push({ id: "generated-2", label: `Generated 2: project discount for ${customer.member ? "member" : "non-member"} with subtotal ${subtotal}`, entry: "discountRate", args: [customer, subtotal], expectedType: "number", expectedValue: expectedProjectDiscountRate(customer, subtotal), checkId: "project-discount-rate" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-3").length === 0 && attempts < 100) {
      attempts += 1;
      const customer = { member: rand() < 0.5 };
      const subtotal = randomInt(rand, 0, 140);
      push({ id: "generated-3", label: `Generated 3: project shipping for ${customer.member ? "member" : "non-member"} with subtotal ${subtotal}`, entry: "shippingCost", args: [subtotal, customer], expectedType: "number", expectedValue: expectedProjectShippingCost(subtotal, customer), checkId: "project-shipping-cost" });
    }
    attempts = 0;
    while (generated.filter((s) => s.id === "generated-4").length === 0 && attempts < 100) {
      attempts += 1;
      const size = randomInt(rand, 2, 4);
      const items = [];
      for (let i = 0; i < size; i += 1) {
        items.push({ name: names[i % names.length], price: randomInt(rand, 5, 80), quantity: randomInt(rand, 1, 4) });
      }
      const customer = { member: rand() < 0.5 };
      const order = { items, customer };
      push({ id: "generated-4", label: `Generated 4: full order total for ${size} products and a ${customer.member ? "member" : "non-member"}`, entry: "calculateOrder", args: [order], expectedType: "number", expectedValue: expectedProjectOrderTotal(order), checkId: "project-order-total" });
    }
    // Generated validation scenario: one invalid order chosen from a bounded,
    // reproducible family. The fixed validation scenarios cover every promised
    // invalid category independently of this random choice. Retry
    // deterministically when the drawn mutation duplicates a fixed scenario so
    // every seed still yields 5 generated scenarios.
    let validationAttempts = 0;
    while (generated.filter((s) => s.id === "generated-5").length === 0 && validationAttempts < 64) {
      validationAttempts += 1;
      const mutation = randomInt(rand, 0, 7);
      let invalidOrder;
      let mutationLabel;
      if (mutation === 0) {
        invalidOrder = { items: [{ name: "Ash chair", price: 20, quantity: 2 }] };
        mutationLabel = "missing customer";
      } else if (mutation === 1) {
        invalidOrder = { items: [{ name: "Ash chair", price: -5, quantity: 2 }], customer: { member: false } };
        mutationLabel = "negative price";
      } else if (mutation === 2) {
        invalidOrder = { items: [{ name: "Ash chair", price: 20, quantity: 1.5 }], customer: { member: false } };
        mutationLabel = "non-integer quantity";
      } else if (mutation === 3) {
        invalidOrder = { items: [{ name: "Ash chair", price: "20", quantity: 2 }], customer: { member: false } };
        mutationLabel = "non-numeric price";
      } else if (mutation === 4) {
        invalidOrder = null;
        mutationLabel = "null order";
      } else if (mutation === 5) {
        invalidOrder = { items: [null], customer: { member: false } };
        mutationLabel = "null item";
      } else if (mutation === 6) {
        invalidOrder = { items: [{ name: "Ash chair", price: 20, quantity: 2 }], customer: { member: "true" } };
        mutationLabel = "non-boolean member";
      } else {
        invalidOrder = { items: { name: "Ash chair" }, customer: { member: false } };
        mutationLabel = "non-array items";
      }
      push({ id: "generated-5", label: `Generated 5: invalid order (${mutationLabel})`, entry: "validateOrder", args: [invalidOrder], expectedType: "boolean", expectedValue: expectedProjectOrderValid(invalidOrder), checkId: "project-order-validation" });
    }
  } else {
    throw Error(`No generated scenario family for Module 2 item ${item.id}.`);
  }
  if (generated.length !== item.scenarioCounts.generated) {
    throw Error(`Generated scenario count mismatch for ${item.id}: expected ${item.scenarioCounts.generated}, got ${generated.length}.`);
  }
  return generated;
}

export function isValidAtlasJsCurriculumSeed(seed) {
  return Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff;
}

function normalizeCurriculumSeed(seed) {
  if (seed === undefined) return HISTORICAL_V2_DEFAULT_SEED;
  if (!isValidAtlasJsCurriculumSeed(seed)) throw Error("Evaluation seed must be an unsigned 32-bit integer.");
  return seed;
}


export function getAtlasJsCurriculumV2Plan(itemId, options = {}) {
  const item = HISTORICAL_V2_ITEMS[itemId];
  if (!item) throw Error("Unknown historical Module 2 @2 item: " + itemId);
  const seed = normalizeCurriculumSeed(options && typeof options === "object" ? options.seed : undefined);
  const referential = getAtlasJsCurriculumReferential(item.id, 2);
  if (
    !referential ||
    referential.version !== 2 ||
    referential.edition !== ATLAS_JS_HISTORICAL_V2_VERSION ||
    referential.policy !== ATLAS_JS_HISTORICAL_V2_POLICY ||
    referential.durableCredit !== false
  ) {
    throw Error("Missing frozen historical Module 2 @2 referential for " + item.id);
  }
  const fixed = FIXED[item.id];
  if (!Array.isArray(fixed)) throw Error("Missing historical Module 2 @2 fixed scenarios for " + item.id);
  const generated = generatedChecksFor(item, seed);
  const scenarios = [...fixed, ...generated];
  const seen = new Set();
  for (const scenario of scenarios) {
    if (seen.has(scenario.id)) throw Error("Duplicate historical Module 2 @2 scenario id " + scenario.id);
    seen.add(scenario.id);
    if (!referential.checks.includes(scenario.checkId)) throw Error(`Historical Module 2 @2 scenario ${scenario.id} maps unknown check ${scenario.checkId}`);
    if (!item.entryFunctions.includes(scenario.entry)) throw Error(`Historical Module 2 @2 scenario ${scenario.id} uses unknown entry ${scenario.entry}`);
  }
  return Object.freeze({
    contract: ATLAS_JS_HISTORICAL_V2_CONTRACT,
    moduleVersion: ATLAS_JS_HISTORICAL_V2_VERSION,
    referentialVersion: referential.evaluationRef,
    evaluationRef: referential.evaluationRef,
    policy: ATLAS_JS_HISTORICAL_V2_POLICY,
    durableCredit: false,
    seed,
    fixedScenarioCount: fixed.length,
    generatedScenarioCount: generated.length,
    item,
    referential,
    scenarios: Object.freeze(scenarios),
  });
}
