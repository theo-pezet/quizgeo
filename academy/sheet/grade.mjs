// Grades spreadsheet answers: a formula, not a typed number, that gives the
// right value on the figures shown AND on hidden variants of those figures.
// The variants check that the formula follows the cells (generalises); they
// do not, on their own, prove understanding — the correction says so.

import { parse, evaluateSheet, references, isError, sheetBounds } from "./formula.mjs";
import { repairAdvice, withoutRound } from "./repair.mjs";
import { levelOf, showSpaces } from "./texts.mjs";
import { dateText, isDay } from "./dates.mjs";

// A text must be the same, letter for letter: capitals and spaces are the exercise.
const close = (x, expected, decimals) => typeof expected === "string" ? x === expected : typeof x === "number" && Math.abs(x - expected) <= 0.5 * 10 ** -decimals + 1e-9;
const show = (v) => (isError(v) ? v.code : typeof v === "number" ? String(Math.round(v * 10000) / 10000) : showSpaces(String(v)));
// A field that expects a text keeps it as its only option: `expected` stays a
// number, so that every version can read what is saved.
const wanted = (f) => (Array.isArray(f.options) ? f.options[f.expected] : f.expected);

// Returns { errors } (formulas that cannot be read) or { items }.
export function gradeSheet(sheet, fields, answers) {
  // sheet-tables@1: this sheet reads texts, criteria and lookups.
  // sheet-texts@1: it also cuts and cleans texts.
  const tables = levelOf(sheet);
  const dated = (key, v) => (sheet.formats?.[key] === "date" && isDay(v) ? dateText(v) : null);
  const errors = {},
    formulas = {};
  for (const f of fields) {
    const raw = String(answers?.[f.key] ?? "").trim();
    if (!raw) {
      errors[f.key] = `Type a formula in ${f.key}, starting with =.`;
      continue;
    }
    if (raw.startsWith("=")) {
      try {
        parse(raw, tables);
      } catch (e) {
        errors[f.key] = isError(e) ? `${e.code} ${e.message}` : "This formula cannot be read.";
        continue;
      }
    }
    formulas[f.key] = raw;
  }
  if (Object.keys(errors).length) return { errors };
  const inputs = new Set(Object.keys(sheet.cells).filter((k) => typeof sheet.cells[k] === "number"));
  // In a table, a formula may read only texts: how many times a code is seen.
  const readable = tables ? new Set(Object.keys(sheet.cells)) : inputs;
  const bounds = sheetBounds(sheet.cells, fields.map((f) => f.key));
  const shown = evaluateSheet({ ...sheet.cells, ...formulas }, bounds, tables);
  const variantValues = sheet.variants.map((v) => evaluateSheet({ ...sheet.cells, ...v.cells, ...formulas }, bounds, tables));
  // Only the message depends on this: a repair never changes the status.
  const isRight = (f, candidate) =>
    [{ cells: {}, expected: { [f.key]: wanted(f) } }, ...sheet.variants].every((v) =>
      close(evaluateSheet({ ...sheet.cells, ...v.cells, ...formulas, [f.key]: candidate }, bounds, tables, [f.key])[f.key], v.expected[f.key], f.decimals));
  // A ROUND on the way: each cell looks right, and the next ones are not.
  const roundedTooSoon = (f) => {
    const whole = Object.fromEntries(Object.entries(formulas).map(([k, text]) => [k, /ROUND/i.test(text) ? withoutRound(text) : text]));
    if (Object.entries(whole).every(([k, text]) => text === formulas[k])) return null;
    return [{ cells: {}, expected: { [f.key]: wanted(f) } }, ...sheet.variants].every((v) => close(evaluateSheet({ ...sheet.cells, ...v.cells, ...whole }, bounds, tables, [f.key])[f.key], v.expected[f.key], f.decimals))
      ? "ROUND removes decimals that the calculation still needs. Leave all of them in the cell, and round only the figure you write in a report." : null;
  };
  const whereItGoesWrong = (f) => roundedTooSoon(f) ?? repairAdvice(formulas[f.key], (candidate) => isRight(f, candidate), {
    key: f.key,
    cells: [...readable, ...fields.map((x) => x.key)].filter((k) => k !== f.key),
    numbers: sheet.cells,
    tables,
    percents: new Set([...inputs].filter((k) => /%/.test(String(sheet.cells["A" + k.slice(1)] ?? "")) || /%/.test(String(sheet.cells[k[0] + "1"] ?? "")))),
    others: Object.entries(formulas).filter(([k, text]) => k !== f.key && text.startsWith("=") && isRight(fields.find((x) => x.key === k), text)),
  });
  const builtOn = (names) => (names.length ? `This formula uses ${names.join(", ")}, which ${names.length === 1 ? "is" : "are"} not right yet. Fix ${names.length === 1 ? "it" : "them"} first.` : null);
  const items = fields.map((f) => {
    const raw = formulas[f.key];
    const base = { key: f.key, label: f.label, unit: "", type: "formula", answer: raw, expected: dated(f.key, wanted(f)) ?? wanted(f), value: dated(f.key, shown[f.key]) ?? show(shown[f.key]) };
    if (!raw.startsWith("="))
      return {
        ...base,
        status: "incorrect",
        method: "value",
        message: close(Number(raw.replace(",", ".")), wanted(f), f.decimals) || (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw.trim()) && close(Number(raw.replaceAll(",", "")), wanted(f), f.decimals))
          ? "The number is right, but it is typed in: type a formula (=…) so the cell follows the figures."
          : /[A-Z]\$?\d|[A-Z]\(/i.test(raw)
          ? `The sign = is missing at the start: without it, the cell only holds a text. Write =${raw.trim()}`
          : !/\d/.test(raw)
          ? "This is a text, not a formula. Start with = and use cell references."
          : "This is a typed number, not a formula. Start with = and use cell references.",
      };
    const refs = references(parse(raw, tables), bounds);
    const outside = shown[f.key]?.code === "#REF!"; // a list that leaves the sheet, not a typed value
    if (!outside && !refs.some((r) => readable.has(r) || r in formulas))
      return { ...base, status: "incorrect", method: "constant", message: `This formula only contains ${tables ? "typed values" : "numbers"}. Use cell references (like B2) so it follows the figures.` };
    const v = shown[f.key];
    // Built on another answer that is not right yet? Say so.
    const wrongInputs = refs.filter((ref) => ref in formulas && ref !== f.key && !close(shown[ref], wanted(fields.find((x) => x.key === ref) ?? {}), fields.find((x) => x.key === ref)?.decimals ?? 2));
    if (isError(v)) return { ...base, status: "incorrect", method: "error", message: [`${v.code} ${v.message}`, builtOn(wrongInputs) ?? whereItGoesWrong(f)].filter(Boolean).join(" ") };
    if (tables && typeof v === "string" && typeof wanted(f) !== "string") return { ...base, status: "incorrect", method: "text", message: builtOn(wrongInputs) ?? whereItGoesWrong(f) ?? `This formula brings back a text, “${v}”. A number is expected here.` };
    if (!close(v, wanted(f), f.decimals)) return { ...base, status: "incorrect", method: "formula", message: builtOn(wrongInputs) ?? whereItGoesWrong(f) ?? (typeof wanted(f) !== "string" ? null : typeof v === "string" ? `This gives “${showSpaces(v)}”. Compare it with the text expected, letter by letter.` : "This gives a number. A text is expected here.") };
    const fails = sheet.variants.filter((variant, i) => !close(variantValues[i][f.key], variant.expected[f.key], f.decimals));
    if (fails.length)
      return { ...base, status: "incorrect", method: "not-general", message: "Right with these figures, but not when they change: " + (whereItGoesWrong(f) ?? (typeof wanted(f) === "string" ? "a word or a number of characters may be typed inside the formula. FIND gives the place of a sign, wherever it is." : null) ?? "a figure may be typed inside the formula instead of its cell, or a reference may point to the wrong cell.") };
    return { ...base, status: "correct", method: "formula", message: null };
  });
  return { items };
}
