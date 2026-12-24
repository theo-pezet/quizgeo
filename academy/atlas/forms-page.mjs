// Building blocks shared by the Module 4 and Module 5 exercises: page trees and
// user actions. Published exercises are built from them, so changing one of
// these helpers changes published content (the fingerprint tests would fail).
import { FORMS_CONTRACT } from "./forms-protocol.mjs";

// ---- Page building ------------------------------------------------------

export const t = (text) => ({ type: "text", text });
export const el = (tag, attrs = {}, ...children) => ({ type: "element", tag, attrs, children: children.map((c) => (typeof c === "string" ? t(c) : c)) });
export const line = (id, text, attrs = {}) => el("p", { id, ...attrs }, ...(text ? [text] : []));
export const errorLine = (id) => line(id, "", { class: "error" });
export const field = (labelText, id, attrs, error) =>
  el("div", { class: "field" }, el("label", { for: id }, labelText), el("input", { id, autocomplete: "off", ...attrs, ...(error ? { "aria-describedby": error } : {}) }), ...(error ? [errorLine(error)] : []));
export const checkbox = (labelText, id, error) =>
  el("div", { class: "field choice" }, el("input", { id, type: "checkbox", ...(error ? { "aria-describedby": error } : {}) }), el("label", { for: id }, labelText), ...(error ? [errorLine(error)] : []));
export const choice = (labelText, id, options) =>
  el("div", { class: "field" }, el("label", { for: id }, labelText), el("select", { id }, ...options.map(([value, text]) => el("option", { value }, text))));
export const button = (id, text, attrs = {}) => el("button", { id, type: "submit", ...attrs }, text);
export const page = (title, formId, controls, after) => ({ contract: FORMS_CONTRACT, nodes: [el("main", {}, el("h1", {}, title), el("form", { id: formId, novalidate: "" }, ...controls), ...after)] });
export const status = (id, text) => line(id, text, { role: "status" });

// ---- User actions -------------------------------------------------------

export const type = (target, value) => ({ type: "input", target, value });
export const pick = (target, value) => ({ type: "change", target, value });
export const click = (target) => ({ type: "click", target, value: null });
export const enter = (target) => ({ type: "submit", target, value: null });
