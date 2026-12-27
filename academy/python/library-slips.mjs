// NumPy and pandas say what broke inside them, rarely what was mistyped. The
// line that failed and the rest of the program tell more. Every sentence is
// returned only when the code itself shows the slip.
import { oneSlip } from "./sql-slips.mjs";

const NP = "allclose any arange argmax argmin argsort array asarray clip column_stack concatenate corrcoef cumsum diff dot exp full isfinite isnan linspace log log1p maximum mean median minimum ones percentile polyfit prod quantile sqrt std unique var vstack where zeros".split(" ");
const PD = "DataFrame Series Timedelta Timestamp concat crosstab cut date_range isna merge notna pivot_table qcut read_csv read_html read_json read_sql_query to_datetime to_numeric".split(" ");
const MODULES = "collections csv datetime json math matplotlib numpy pandas pathlib random re scipy sqlite3 statistics".split(" ");
const TEXT = "capitalize contains endswith extract isdigit len lower lstrip match replace rstrip slice split startswith strip title upper".split(" ");
const DATE = "date day day_name dayofweek floor hour month normalize quarter strftime to_period tz_convert tz_localize weekday year".split(" ");
const VALUES = "T columns dtype dtypes index ndim shape size values".split(" ");

const quoted = (source) => new Set([...source.matchAll(/"([^"\\\n]+)"|'([^'\\\n]+)'/g)].map((m) => m[1] ?? m[2]));

export function librarySlip(type, message, code, source = "") {
  const has = (alias) => new RegExp(`^\\s*import [\\w.]+ as ${alias}\\b`, "m").test(source);
  let m;

  if (type === "NameError" && (m = /^name '(\w+)' is not defined/.exec(message))) {
    const name = m[1];
    const glued = /^(np|pd|plt)([A-Za-z]\w{2,})$/.exec(name);
    if (glued && has(glued[1])) return `A dot is missing: ${glued[1]}.${glued[2]}`;
    const called = new RegExp(`(?:^|[^\\w.])${name}\\s*\\(`).test(code);
    if (called && NP.includes(name) && has("np")) return `${name} belongs to NumPy: write np.${name}(…).`;
    if (called && PD.includes(name) && has("pd")) return `${name} belongs to pandas: write pd.${name}(…).`;
    const near = /Did you mean: '(\w+)'/.exec(message)?.[1];
    const isMine = near && new RegExp(`(?:^|[^\\w."'])${near}\\s*(?:=(?!=)|,|\\)|:|in\\b)`).test(source);
    if (name.length > 2 && !isMine && new RegExp(`\\[\\s*${name}\\s*\\]`).test(code)) return `If ${name} is the name of a column or of a key, write it between quotes: ["${name}"].`;
  }

  if (type === "ModuleNotFoundError" && (m = /^No module named '(\w+)'/.exec(message))) {
    const near = MODULES.filter((k) => k !== m[1] && (k === m[1].toLowerCase() || (k.length > 3 && oneSlip(m[1], k))));
    if (near.length === 1) return `Did you mean ${near[0]}?`;
  }

  // A key or a column written in two ways in the same program.
  const missing =
    (type === "KeyError" && (/^'([^']+)'$/.exec(message) ?? /\['([^',\]]+)'\] (?:not in index|do not exist)/.exec(message))) ||
    (type === "ValueError" && /^Missing column provided to 'parse_dates': '([^',]+)'$/.exec(message));
  if (missing) {
    const names = quoted(source), name = missing[1];
    if (names.has(name) && name.length > 2) {
      const near = [...names].filter((n) => n !== name && n.length > 2 && (n.toLowerCase() === name.toLowerCase() || (name.length > 3 && oneSlip(name, n))));
      if (near.length === 1) return `This program writes both "${name}" and "${near[0]}". Is it the same name?`;
    }
    if (type === "ValueError") return "The file has no column with this name. Look at its first line.";
  }

  if (type === "AttributeError" && (m = /^'(?:Series|Index)' object has no attribute '(str|dt)(\w+)'/.exec(message)) && (m[1] === "str" ? TEXT : DATE).includes(m[2])) return `A dot is missing: .${m[1]}.${m[2]}`;
  if (type === "AttributeError" && /^'(?:function|method|builtin_function_or_method)' object has no attribute/.test(message)) return "This is the function itself, not its result. The ( ) may be missing where it was called.";
  if (type === "AttributeError" && /^'bool' object has no attribute/.test(message) && (m = /\.([a-z]\w*)\s*(?:==|!=)/.exec(code)) && !VALUES.includes(m[1])) return `The ( ) may be missing after ${m[1]}: without them, the method itself is compared.`;

  if (type === "TypeError") {
    if (/not '(?:builtin_function_or_)?method'$/.test(message) && (m = /\.([A-Za-z]\w*)\s*\)/.exec(code))) return `The ( ) is missing after ${m[1]}: write .${m[1]}().`;
    if (/object is not callable$/.test(message) && (m = new RegExp(`\\.(${VALUES.join("|")})\\(\\s*\\)`).exec(code))) return `.${m[1]} is a value, not a function. Remove the ( ) after it.`;
    if (/np\.array\(\s*\[[^\][]*\]\s*,\s*\[/.test(code)) return "Put the rows in one list: np.array([[1, 2], [3, 4]]).";
    if (/^(?:Cannot interpret|array\(\) takes)/.test(message) && /np\.array\(\s*-?[\d.]/.test(code)) return "Put the values in one list: np.array([1, 2, 3]).";
  }
  // tp > "0", (1 - conf) / "2", history["0"]
  if (type === "IndexError" && /^only integers/.test(message) && (m = /\[\s*["'](-?\d+)["']\s*\]/.exec(code))) return `A position is a number, without quotes: [${m[1]}].`;
  if (/^(?:TypeError|_?UFuncNoLoop\w*)$/.test(type) && !/'str' and 'str'/.test(message) && (m = /[\w)\]]\s*(?:[<>]=?|[-+*/%]|\*\*)\s*["'](-?\d+(?:\.\d+)?)["']/.exec(code))) return `Between quotes, ${m[1]} is a text. Write the number without quotes.`;
  if (/^_?UFuncNoLoop\w*$/.test(type) || (type === "TypeError" && /^Invalid comparison between dtype=(?:float|int)\d+ and str/.test(message))) return "Numbers and texts are mixed in one operation. Look for a number between quotes, or convert the column with astype(float).";
  if (type === "ValueError" && /^Cannot subset columns with a tuple/.test(message)) return "Several columns go in a list, inside the brackets: df[[\"order\", \"price\"]].";
  if (type === "ValueError" && /is not a valid Merge type/.test(message)) return "The message gives the words that how= accepts. Capitals count.";
  return null;
}
