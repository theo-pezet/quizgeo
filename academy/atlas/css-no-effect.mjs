// CSS that is right, and changes nothing. A browser says nothing about it: the
// rule names a class that no tag has, or align-items is on a box that is not a
// flex box. This looks for it, only after a check has failed. It proposes, it
// does not grade. A doubt means silence: no solution of the course may get a
// note (css-no-effect.test.mjs).
//
// sheet: { rules, tags, hits(selector) → tags, value(tag, property, width),
// from(tag, property, width) → [rule], parent(tag) }
import { closest } from "./js-help.mjs";

const WIDTHS = [320, 600, 900, 1400];
const INLINE = new Set("a strong em b i small mark abbr code span label".split(" "));
const OWN_BORDER = new Set("button input select textarea hr fieldset".split(" "));
const FITS_ITS_CONTENT = new Set("table button input select textarea".split(" "));
const KNOWN_TAGS = new Set("a article aside body button caption div em fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header html img input label legend li main nav ol p section select small span strong table tbody td textarea tfoot th thead tr ul".split(" "));
const NOTHING = /^(?:0(?:px|rem|em|%)?(?: 0(?:px|rem|em|%)?)*|auto|none|normal|start|left|static)$/;
const CENTERED = /^\S+ auto(?: \S+ auto)?$|^auto$/;

const SIZE = ["width", "min-width", "max-width", "height", "min-height", "max-height", "margin-top", "margin-bottom", "text-align", "overflow"];

function propertyNote(prop, value, el, look) {
  const shown = (tag) => look.all(tag, "display");
  const flexed = (tag) => shown(tag).some((d) => /flex/.test(d));
  const grid = (tag) => shown(tag).some((d) => /grid/.test(d));
  const up = look.parent(el);
  if (NOTHING.test(value) && !(prop === "margin" && value === "auto")) return null;
  if (["align-items", "justify-content", "gap", "row-gap", "column-gap"].includes(prop))
    return flexed(el) || grid(el) ? null : `${prop} only works on a flex or a grid box. Add display: flex; to this rule, or put ${prop} on the box that has it.`;
  if (["flex-direction", "flex-wrap"].includes(prop)) return flexed(el) ? null : `${prop} only works with display: flex; on the same tag.`;
  if (["grid-template-columns", "grid-template-rows", "grid-auto-flow", "justify-items"].includes(prop)) return grid(el) ? null : `${prop} only works with display: grid; on the same tag.`;
  if (["flex-grow", "flex-shrink", "flex-basis", "order", "align-self"].includes(prop))
    return up && (flexed(up) || (grid(up) && !prop.startsWith("flex"))) ? null : `${prop} only works on a tag that is directly inside a flex box. Here, its parent${up ? ` <${up.tag}>` : ""} is not one.`;
  const inline = INLINE.has(el.tag) && !(up && (flexed(up) || grid(up))) && shown(el).every((d) => d === "" || d === "inline");
  if (inline && SIZE.includes(prop)) return `<${el.tag}> is part of a line of text, and ${prop} does nothing there. Add display: inline-block; or display: block;.`;
  if (prop === "margin" && CENTERED.test(value) && !(up && (flexed(up) || grid(up)))) {
    if (el.tag === "img" && shown(el).every((d) => d === "" || d === "inline")) return "margin: auto does not center a picture as it is, because a picture is part of a line of text. Add display: block;.";
    if (el.tag !== "img" && !INLINE.has(el.tag) && !FITS_ITS_CONTENT.has(el.tag) && ["width", "max-width"].every((p) => look.all(el, p).every((v) => v === "" || v === "auto" || v === "none")))
      return `margin: auto centers a box that is narrower than its place. This <${el.tag}> takes the whole width: add max-width. To center the words, write text-align: center.`;
  }
  if (prop === "text-align" && el.tag === "img") return "text-align moves the words inside a tag, and a picture has none. Put text-align on the tag around the picture.";
  if (prop === "object-fit" && el.tag !== "img") return `object-fit is for a picture. Put it on <img>, not on <${el.tag}>.`;
  if (["border-width", "border-color"].includes(prop) && !OWN_BORDER.has(el.tag) && ["border", "border-style", "border-top", "border-right", "border-bottom", "border-left"].every((p) => look.all(el, p).every((v) => v === "")))
    return `${prop} draws nothing without a style. Write border: 1px solid, then the colour.`;
  return null;
}

const written = ({ declarations: d }, prop) => String(d[prop] ?? d[{ background: "background-color", "background-color": "background" }[prop]]).toLowerCase();
// The rule that wins on every tag of this one, whatever the width, or null.
function winner(rule, prop, hits, sheet) {
  let best = null;
  for (const el of hits)
    for (const width of WIDTHS) {
      const [other] = sheet.from(el, prop, width) ?? [];
      if (!other || other === rule || (best && other !== best) || written(other, prop) === written(rule, prop)) return null;
      best = other;
    }
  return best;
}
// ids, then classes and states, then tags: the order in which CSS compares.
const weight = (selector) => {
  const count = (pattern) => (selector.match(pattern) ?? []).length;
  return count(/#[A-Za-z]/g) * 1e6 + count(/\.[A-Za-z]|\[|:[a-z]/g) * 1e3 + count(/(?:^|[ >])[A-Za-z]/g);
};
const heaviest = (rule, sheet, hits) => Math.max(...rule.selectors.filter((s) => sheet.hits(s).some((el) => hits.includes(el))).map(weight));
function beatenNote(rule, prop, other, hits, sheet) {
  const [mine, its] = [rule, other].map((r) => r.selectors.join(", "));
  if (mine === its) return `“${mine}” is written twice with ${prop}, and the last one wins. Keep only one.`;
  // A general rule that gives way to a precise one is good CSS. The surprise is
  // a rule written later, for a class or an id, that still loses.
  if (sheet.rules.indexOf(other) > sheet.rules.indexOf(rule) || !rule.selectors.every((s) => /[.#]/.test(s))) return null;
  const need = heaviest(other, sheet, hits);
  // The way to the tag, taken from the other rule: proposed only if it wins.
  const way = other.selectors[0].replace(/(?:^| )[^ ]+$/, ""), longer = rule.selectors.length === 1 && way ? `${way} ${mine}` : "";
  const wins = longer && weight(longer) >= need && hits.every((el) => sheet.hits(longer).includes(el));
  return `“${mine}”: “${its}” gives another ${prop} to the same tag. It wins because it is more precise${/#/.test(its) ? ": an id counts more than any class" : ""}. ${wins ? `Write ${longer}` : "Write a more precise selector here"}, or remove ${prop} there.`;
}

// A selector that touches no tag: what is written, and what the page has.
function selectorNote(selector, sheet, names) {
  const states = selector.replace(/:[a-z-]+(?:\([^)]*\))?|\[[^\]]*\]/g, "");
  const parts = states.match(/[.#]?[A-Za-z][A-Za-z0-9_-]*/g) ?? [];
  for (const part of parts) {
    const sign = /^[.#]/.test(part) ? part[0] : "", name = sign ? part.slice(1) : part.toLowerCase();
    const home = sign === "." ? names.classes : sign === "#" ? names.ids : names.tags;
    if (home.has(name)) continue;
    const write = (found) => `No tag of the page fits “${selector}”, so its rule changes nothing. ${found}`;
    if (sign !== "." && names.classes.has(name)) return [2, write(`${name} is a class here: write .${name}, with a dot.`)];
    if (sign !== "#" && names.ids.has(name)) return [2, write(`${name} is an id here: write #${name}.`)];
    if (sign && names.tags.has(name)) return [2, write(`<${name}> is a tag: write ${name}, without ${sign === "." ? "a dot" : "#"}.`)];
    if (!sign && KNOWN_TAGS.has(name)) return [0, write(`The page has no <${name}>.`)];
    const near = name.length > 2 ? closest(name, home) : null;
    if (near) return [2, write(`Did you mean ${sign}${near}?`)];
    return [0, write(sign ? `Write ${sign === "." ? "class" : "id"}="${name}" on the tag that you want to change.` : `<${name}> is not a tag of the page.`)];
  }
  // Every name is there, but not in this order.
  const joined = states.replace(/ (?=[.#])/g, ""), apart = states.replace(/([A-Za-z0-9_-])([.#])/g, "$1 $2"), inside = states.replace(/ > /g, " ");
  if (joined !== states && !/>/.test(joined) && sheet.hits(joined).length) return [2, `“${selector}”: the space means “inside”. Here one tag has both names, so write ${joined}, without the space.`];
  if (apart !== states && sheet.hits(apart).length) return [2, `“${selector}”: without a space, one tag must have both names. Here one is inside the other: write ${apart}.`];
  if (inside !== states && sheet.hits(inside).length) return [2, `“${selector}”: the > means “directly inside”, and another tag is between them. Write ${inside}.`];
  return [1, `“${selector}” fits no tag: every name is in the page, but not one inside the other as written.`];
}

function findAll(sheet) {
  const look = {
    parent: sheet.parent,
    all: (el, prop) => WIDTHS.map((width) => String(sheet.value(el, prop, width) ?? "").toLowerCase()),
  };
  const names = { tags: new Set(sheet.tags.map((el) => el.tag)), ids: new Set(sheet.tags.map((el) => el.attrs?.id?.trim()).filter(Boolean)), classes: new Set(sheet.tags.flatMap((el) => (el.attrs?.class ?? "").split(/\s+/).filter(Boolean))) };
  const found = [];
  for (const rule of sheet.rules) {
    const hits = [];
    for (const selector of rule.selectors) {
      const here = sheet.hits(selector);
      if (here.length) hits.push(...here);
      else found.push(selectorNote(selector, sheet, names));
    }
    if (!hits.length) continue;
    // A state (:hover) is not compared: it wins only while it lasts.
    if (!rule.media && !rule.selectors.some((s) => s.includes(":")))
      for (const prop of Object.keys(rule.declarations)) {
        const other = winner(rule, prop, hits, sheet);
        const note = other && beatenNote(rule, prop, other, hits, sheet);
        if (note) { found.push([1.5, note]); break; }
      }
    for (const prop of rule.declarationOrder ?? Object.keys(rule.declarations)) {
      const notes = [...new Set(hits)].map((el) => propertyNote(prop, String(rule.declarations[prop]).toLowerCase(), el, look));
      // One tag where it works is enough. One note for each rule: the others often have the same cause.
      if (notes.every(Boolean)) { found.push([1, `“${rule.selectors.join(", ")}”: ${notes[0]}`]); break; }
    }
  }
  return [...new Set(found.sort((a, b) => b[0] - a[0]).map(([, text]) => text))];
}

// Two notes at most, the most useful first. What the start code already has is
// not told: finding it may be the exercise.
export function cssNoEffect(sheet, start = null) {
  const given = new Set(start ? findAll(start) : []);
  return findAll(sheet).filter((text) => !given.has(text)).slice(0, 2);
}
