// CSS that is spelled well and still wrong: text-align: middle, display: center,
// padding: 10px, 20px. The general advice said “check the spelling”. These
// sentences are read last, when nothing more precise was found, and each value
// proposed here is accepted by the course (css-slips.test.mjs checks them).
const WORDS = {
  "text-align": { middle: "center", centre: "center", centered: "center", top: "left", justified: "justify" },
  "align-items": { middle: "center", centre: "center", top: "flex-start", bottom: "flex-end", left: "flex-start", right: "flex-end" },
  "justify-content": { middle: "center", centre: "center", left: "flex-start", right: "flex-end", between: "space-between", around: "space-around", evenly: "space-evenly", top: "flex-start", bottom: "flex-end" },
  "flex-direction": { vertical: "column", horizontal: "row", columns: "column", rows: "row", line: "row" },
  "flex-wrap": { yes: "wrap", true: "wrap", no: "nowrap", none: "nowrap", "no-wrap": "nowrap" },
  "text-transform": { capital: "uppercase", capitals: "uppercase", upper: "uppercase", caps: "uppercase", lower: "lowercase", capitalise: "capitalize", capitalized: "capitalize" },
  "text-decoration": { no: "none", underlined: "underline", strike: "line-through", strikethrough: "line-through", crossed: "line-through" },
  "font-weight": { strong: "bold", heavy: "bold", bolded: "bold", light: "lighter", regular: "normal" },
  "font-style": { italics: "italic", regular: "normal" },
  "font-size": { big: "large", bigger: "larger", normal: "medium", tiny: "small" },
  display: { flexbox: "flex", grids: "grid", hidden: "none", hide: "none", inline_block: "inline-block", inlineblock: "inline-block" },
  overflow: { none: "hidden", hide: "hidden" },
  "white-space": { "no-wrap": "nowrap", none: "nowrap" },
  "border-style": { line: "solid", dash: "dashed", dots: "dotted", dot: "dotted" },
};
// The right idea under another property.
const ELSEWHERE = {
  "display: center": "display does not centre. For a text, write text-align: center; For blocks in a row, write display: flex; and justify-content: center;",
  "margin: center": "to centre a block that has a width, write margin: 0 auto;",
  "font-style: bold": "bold is a weight: font-weight: bold;",
  "font-weight: italic": "italic is a style: font-style: italic;",
  "text-decoration: bold": "bold is a weight: font-weight: bold;",
  "text-decoration: italic": "italic is a style: font-style: italic;",
  "text-align: vertical": "to centre from top to bottom, write display: flex; and align-items: center; on the parent.",
};
const COLOURS = /^(light|dark|medium|pale|deep|sky|royal|navy|forest|sea|hot) (blue|green|red|grey|gray|pink|yellow|orange|violet|cyan|sea green)$/;

// The words after “was refused: ”, or null.
export function cssValueSlip(prop, raw) {
  const value = raw.trim().replace(/\s+/g, " ").toLowerCase();
  const own = (table, key) => (Object.hasOwn(table, key) ? table[key] : null);
  const elsewhere = own(ELSEWHERE, `${prop}: ${value}`);
  if (elsewhere) return elsewhere;
  if (/^(?:inherit|initial|unset|revert|currentcolor)$/.test(value)) return "this word is valid CSS, but not part of this activity: write the value itself.";
  const word = own(WORDS, prop) && own(WORDS[prop], value);
  if (word) return `here, the word is ${word}: ${prop}: ${word};`;
  if (/^:/.test(value)) return "one : is enough between the property and its value.";
  if (/^=/.test(value)) return "a declaration is written with : and no =.";
  if (/^(["']).*\1$/.test(value) && prop !== "font-family") return `write the value without quotes: ${prop}: ${value.slice(1, -1)};`;
  if (/\d\s+%/.test(value)) return "no space between the number and its sign: 50%, not 50 %.";
  if (/\d,\d+\s*(?:px|rem|em|%|fr|vh|vw)?(?![\d,])/.test(value) && !/\(/.test(value)) return "decimals use a dot: 1.5rem, not 1,5rem.";
  if (/^(?:padding|margin|gap|border|border-(?:radius|width|top|right|bottom|left)|grid-template-(?:columns|rows))$/.test(prop) && /,/.test(value)) return `separate the values with spaces, without commas: ${prop}: ${value.replace(/\s*,\s*/g, " ")};`;
  if (/^padding/.test(prop) && /(?:^|\s)-\d/.test(value)) return "padding cannot be below 0. To move a block closer, use a margin.";
  if (/^padding/.test(prop) && /\bauto\b/.test(value)) return "auto works with margin, not with padding.";
  if (/^(?:padding|margin|border-radius|border-width)$/.test(prop) && value.split(" ").length > 4) return "four values at most: top, right, bottom, left.";
  if (/^(?:padding|margin)-/.test(prop) && value.split(" ").length > 1) return `one value only: ${prop} is for one side.`;
  if (prop === "font-weight" && /^\d+\s*(?:px|rem|em|%)$/.test(value)) return "a weight has no unit: 700, not 700px.";
  if (prop === "color" || prop === "background-color") {
    if (/^rgb\(\s*[\d.]+\s*,\s*[\d.]+\s*\)$/.test(value)) return "rgb needs three numbers: red, green and blue, for example rgb(36, 107, 89).";
    if (COLOURS.test(value)) return `the name of a colour is written in one word: ${value.replaceAll(" ", "")}.`;
    if (/^[a-z]+(?: [a-z]+)*$/.test(value)) return "no colour has this name. Names are in English, in one word, such as red or darkgreen. A code is more precise: #246b59.";
  }
  if (/\d\s*(?:pixels?|pix|p)$/.test(value)) return "the unit is px: 16px.";
  if (/^\(?\d+(?:\.\d+)?\s*(?:cm|mm|in|pt|pc)\b/.test(value)) return "this unit is for paper. For a screen, use rem or px: 1rem, 16px.";
  return null;
}

// A property that nobody has, and the one that does this work.
const PROPERTIES = {
  "font-color": "color", "text-color": "color", colour: "color", "font-colour": "color", "text-size": "font-size", "bg-color": "background-color", bgcolor: "background-color", "back-color": "background-color",
  "background-colour": "background-color", align: "text-align", "align-text": "text-align", "text-position": "text-align", bold: "font-weight", italic: "font-style", underline: "text-decoration", "text-weight": "font-weight", "text-style": "font-style",
  rounded: "border-radius", "corner-radius": "border-radius", radius: "border-radius", "border-corner": "border-radius", justify: "justify-content", "justify-items-center": "justify-items", "align-content-center": "align-content",
  "line-spacing": "line-height", "text-spacing": "letter-spacing", spacing: "gap", "font-name": "font-family", "font-type": "font-family", uppercase: "text-transform", "grid-columns": "grid-template-columns", "grid-column-template": "grid-template-columns",
  "grid-rows": "grid-template-rows", direction: "flex-direction", wrap: "flex-wrap", "word-wrap": "overflow-wrap", "margin-center": "margin", "max-size": "max-width", "min-size": "min-width", largeur: "width", hauteur: "height",
};
const REAL = /^(?:z-index|visibility|columns?|column-(?:count|width|rule)|content|object-(?:fit|position)|aspect-ratio|top|left|right|bottom|inset|vertical-align|clear|resize|user-select|pointer-events|scroll-.*|will-change|clip-path|mask.*|backdrop-filter|background-.*|border-(?:image|collapse|spacing).*|caption-side|table-layout|text-(?:indent|overflow|wrap|underline-offset)|font-(?:variant|stretch|feature-settings).*|grid-.*|accent-color|appearance|direction|writing-mode)$/;
// The words after “was ignored: ”, or null. known: true when the page accepts it.
export function cssPropertySlip(prop, known) {
  const right = Object.hasOwn(PROPERTIES, prop) ? PROPERTIES[prop] : null;
  if (right && known(right)) return `the property is called ${right}.`;
  if (/^size$/.test(prop)) return "for a text, write font-size. For a block, write width or height.";
  if (/^shadow$/.test(prop)) return "shadows are not part of this course. Remove the line to pass this check.";
  return REAL.test(prop) ? "it is valid CSS, but not part of this course. Remove the line to pass this check." : null;
}
// Something that is not even the name of a property: // note, paddingTop, style="…
export function cssNameSlip(text) {
  if (/^\/\//.test(text)) return "In CSS, a comment is written between /* and */. A line that starts with // spoils what follows it.";
  if (/^#(?![\w-]+$)/.test(text)) return "In CSS, a comment is written between /* and */.";
  if (/^[a-z]+(?:_[a-z]+)+$/.test(text)) return `The words of a property are joined with -: ${text.replaceAll("_", "-")}.`;
  if (/^--/.test(text)) return "Named values are not part of this activity: write the colour or the length itself.";
  if (/^style\s*=/.test(text)) return 'Inside { }, write the declarations alone, without style="…".';
  return null;
}

// A selector that this course does not read.
export function cssSelectorSlip(raw) {
  const text = raw.trim();
  const comment = /^(?:\/\/|#\s)/.test(text) ? "In CSS, a comment is written between /* and */." : null;
  if (comment) return comment;
  if (/<!--/.test(text)) return "<!-- --> is for HTML. In CSS, a comment is written between /* and */.";
  if (/^<\/?style/i.test(text)) return "The CSS is already in its own place here: write the rules without <style>.";
  if (/^["'].*["']$/.test(text)) return "A selector has no quotes.";
  if (/^<\/?[a-z][a-z0-9]*>/i.test(text)) return `Write the name of the tag without < and >: ${text.replace(/[<>/]/g, "")}.`;
  if (/^,|,\s*,|,$/.test(text)) return "One comma too many: a comma only separates two selectors, as in h1, h2.";
  if (/(?:^|[\s,>])[.#]\s/.test(text)) return "No space after the . or the #: .card, not . card.";
  if (/[.#](?:$|[\s,>])/.test(text)) return "A . or a # must be followed by a name: .card or #menu.";
  if (/[.#]\d/.test(text)) return "The name of a class or of an id starts with a letter: .step1, not .1step.";
  if (/\s:\s|\s:|:\s/.test(text)) return "No space around the : of a:hover.";
  return null;
}

// @media whose condition could not be read.
export function cssMediaSlip(header) {
  const text = header.replace(/^@media\s*/i, "").trim().toLowerCase();
  if (!text) return "The condition is missing.";
  if (/^\((?:min|max)-width\s*:\s*[\d.]+\s*(?:px|rem|em)\s*\)\s*\S/.test(text) && !/\band\b|,/.test(text)) return "A { is missing after the condition: the rules go inside.";
  if (/\band\b.*\band\b|\)\s*and\s*\(/.test(text)) return "Write one condition only.";
  if (/^(?:only\s+)?(?:screen|all)\s+and\b/.test(text)) return "Write one condition only, without “screen and”.";
  if (/^print\b/.test(text)) return "Printing is not part of this course.";
  if (/^(?:min|max)-width/.test(text)) return "The condition goes in parentheses.";
  if (/\((?:min|max)-width\s+[\d.]/.test(text)) return "A : is missing after min-width or max-width.";
  if (/[<>]/.test(text)) return "Write min-width for “at least”, and max-width for “at most”.";
  if (/\((?:min|max)-width\s*:\s*[\d.]+\s*\)/.test(text)) return "The number needs its unit: 48rem or 768px.";
  if (/\((?:min|max)-width\s*:\s*[\d.]+\s+(?:px|rem|em)\s*\)/.test(text)) return "No space between the number and its unit: 48rem.";
  if (/\(\s*width\s*:/.test(text)) return "width alone means exactly this size. Write min-width or max-width.";
  return null;
}
