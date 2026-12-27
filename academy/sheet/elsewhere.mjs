// Functions that Excel or Google Sheets have and this sheet does not. They are
// not mistakes: the advice says what to write here. The grammar is untouched.
const SEVERAL = (name) => `${name} fills several cells at once. Here, one formula gives one value: use SUM, or one cell at a time.`;
const STEPS = (name) => `${name} does the whole calculation at once. Here, write it step by step with + - * and /: that is what this exercise is about.`;
const SAID = {
  SUMPRODUCT: () => "Here, write each product, then add them: B2*C2+B3*C3.",
  POWER: () => "There is no power here. Multiply the cell by itself: B2*B2.",
  IFS: () => "Here, put one IF inside the other: IF(B2>50, 1, IF(B2>20, 2, 3)).",
  LET: () => "Here, a formula gives no name to a value. Write the calculation directly, with the cells.",
  SUBTOTAL: () => "Here, use SUM: write SUM(…).",
  IFERROR: () => "IFERROR is not in this sheet. Test the cell that divides first: IF(C2=0, 0, B2/C2).",
  AND: () => "Here, put one IF inside the other: IF(B2>0, IF(C2>0, 1, 0), 0).",
  OR: () => "Here, put one IF inside the other: IF(B2>0, 1, IF(C2>0, 1, 0)).",
  NOT: () => "Here, turn the sign round instead: B2<=50 is the contrary of B2>50.",
  TODAY: () => "TODAY changes every morning, and the result with it. Here, use the values that are in the sheet.",
  DAYS: (level) => (level === "dates" ? "A date is a number of days here. Subtract the first day from the last one: B3-B2." : null),
};
const SAME = { SOMMEPROD: "SUMPRODUCT", PUISSANCE: "POWER", SWITCH: "IFS", SISCONDITIONS: "IFS", ET: "AND", OU: "OR", NON: "NOT", SIERREUR: "IFERROR", NOW: "TODAY", AUJOURDHUI: "TODAY", MAINTENANT: "TODAY", DATEDIF: "DAYS", JOURS: "DAYS", DATEDIFF: "DAYS" };
const FILLS = "FILTER FILTRE UNIQUE SORT SORTBY TRIER QUERY ARRAYFORMULA TRANSPOSE SPLIT TEXTSPLIT SEQUENCE MAP BYROW IMPORTRANGE";
const WHOLE = "PMT VPM NPV VAN IRR TRI FV VC PV VA RATE NPER SLN CAGR RRI STDEV ECARTYPE VAR CORREL FORECAST TREND GROWTH";
const REAL = "MEDIAN MEDIANE LARGE SMALL RANK RANG ROUNDUP ROUNDDOWN ARRONDISUP ARRONDIINF CEILING FLOOR INT ENT MOD TEXT TEXTE NETWORKDAYS WORKDAY RAND ALEA RANDBETWEEN ISBLANK COUNTBLANK COUNTUNIQUE CHOOSE INDIRECT OFFSET GOOGLEFINANCE LN LOG EXP PI MAXIFS MINIFS AVERAGEA PERCENTILE QUARTILE LEFT RIGHT MID LEN FIND TRIM SUMIF SUMIFS COUNTIF COUNTIFS AVERAGEIF COUNT COUNTA ABS DATE YEAR MONTH DAY";
const has = (list, name) => ` ${list} `.includes(` ${name} `);

// name: the unknown function, in capitals. known: the functions of this sheet.
export function elsewhereAdvice(name, level, known) {
  const same = Object.hasOwn(SAME, name) ? SAME[name] : name;
  if (known.includes(same) || ["AND", "OR"].includes(same) && level) return same === name ? null : `Here, use ${same}: write ${same}(…).`;
  if (Object.hasOwn(SAID, same)) return SAID[same](level);
  if (has(FILLS, name)) return SEVERAL(name);
  if (has(WHOLE, name)) return STEPS(name);
  if (has(REAL, name)) return `${name} exists in other spreadsheets, but not in this one. Here: ${known.slice(0, 8).join(", ")}${known.length > 8 ? "…" : ""}, and + - * /.`;
  return null;
}

// Signs of other spreadsheets or of other languages.
export function elsewhereSign(body, message, level = false) {
  const other = /(?:\b\w+|'[^']+')!\s*(\$?[A-Z]{1,2}\$?\d+)/i.exec(body);
  if (other) return `There is only one sheet here: write ${other[1].toUpperCase()} without a sheet name.`;
  if (/Unexpected character “\?”/.test(message)) return "To choose between two values, write IF(condition, value if true, value if false).";
  if (/Unexpected character “%”/.test(message) && /\)\s*%/.test(body)) return "Here, % only follows a number. After a parenthesis, write /100.";
  const bare = body.replace(/"[^"]*"/g, '""');
  const stopped = /^Unexpected|^IF needs three parts|after the end/.test(message) || /^A sign is missing/.test(message);
  if (!stopped) return null;
  const both = /[\w)]\s*(?:\b(and|or)\b|(&&|\|\|))\s*[\w(]/i.exec(bare);
  if (both) {
    const word = both[2] ? (both[2] === "&&" ? "AND" : "OR") : both[1].toUpperCase();
    return level ? `${word} comes first, like a function: ${word}(B2>2, C2>2).` : SAID[word]();
  }
  if (/==/.test(bare)) return "To compare, one = is enough: IF(B2=C2, 1, 0).";
  if (/!=/.test(bare)) return "“Different” is written <>: IF(B2<>C2, 1, 0).";
  const turned = /=([<>])/.exec(bare);
  if (turned) return `The = goes last: ${turned[1]}=.`;
  if (/[<>]=?\s*[A-Z\d.$]+\s*[<>]/i.test(bare) && !/<>/.test(bare)) return level ? "Write two conditions: AND(B2>10, B2<30)." : "One comparison at a time: IF(B2>10, IF(B2<30, 1, 0), 0).";
  if (/[²³]/.test(bare)) return "There is no power sign here. Multiply the cell by itself: B2*B2.";
  if (/√/.test(bare)) return "For a square root, write SQRT(B2).";
  if (/\/\s*\//.test(bare)) return "To divide, write one / only.";
  if (/\bMath\s*\./i.test(bare)) return "Here, the function stands alone: ROUND(B2, 2).";
  if (/\.\s*toFixed\b/.test(bare)) return "To round, write ROUND(B2, 2).";
  if (/(?:^|[^A-Z\d.$])\d{1,3}\.\d{3},\d|(?:^|[^A-Z\d.$])\d{1,3},\d{3}\.\d/i.test(bare)) return "A number has no sign between the thousands, and its decimals use a dot: 1234.5.";
  if (/,\s*,/.test(bare) && /\bIF\b/i.test(bare)) return "One part of IF is empty. Write a value there, even 0.";
  if (/[(,;]\s*\d+\s*:\s*\d+/.test(bare) || /[A-Z]\d+\s*:\s*\d+(?!\d)/i.test(bare)) return "Both ends of a list need their letter: B2:B5.";
  if (/^Unexpected “[A-Z]\d+”/.test(message) && /\b[A-Z]{1,2}\d+\s+[A-Z]{1,2}\d+/i.test(bare) && /\b(?:SUM|AVERAGE|MIN|MAX)\s*\(/i.test(bare)) return "Inside the parentheses, separate two cells with a comma, or write a list with a colon: B2:B5.";
  return null;
}
