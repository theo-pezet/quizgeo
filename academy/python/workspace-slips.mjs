// Lines that work on a computer, or did in an older version, but not here.
// They come from tutorials and assistants, so they are not mistakes: the advice
// says why the line stops and what to write in its place. See errors.mjs.
const NOT_HERE = "Your line may be right on your own computer.";
const NO_NETWORK = `The workspace is closed: no program can reach a website from here. ${NOT_HERE} Use the files or the values given in the exercise.`;
const NO_PACKAGE = {
  requests: "requests asks a website for a page, and this workspace is closed: no program can reach a website from here. Use the files or the values given in the exercise.",
  openai: "This workspace cannot call an AI: it reaches no website, and a secret key must never be written here. Use the answers given in the exercise.",
  openpyxl: "Excel files are not available here. Read or write a CSV file in its place: pd.read_csv(…) or df.to_csv(…).",
  tabulate: "to_markdown needs a package that is not here. Write print(df) or print(df.to_string(index=False)).",
  seaborn: "seaborn is not here. Draw with matplotlib: import matplotlib.pyplot as plt, or call df.plot(…).",
  tqdm: "tqdm draws a progress bar and is not here. Remove it, and loop on the list itself.",
  dotenv: "There is no .env file and no secret here. Remove these lines, and use the values given in the exercise.",
};
Object.assign(NO_PACKAGE, { httpx: NO_PACKAGE.requests.replace("requests", "httpx"), aiohttp: NO_PACKAGE.requests.replace("requests", "aiohttp"), anthropic: NO_PACKAGE.openai, mistralai: NO_PACKAGE.openai, xlsxwriter: NO_PACKAGE.openpyxl, xlrd: NO_PACKAGE.openpyxl, plotly: NO_PACKAGE.seaborn.replace("seaborn", "plotly"), altair: NO_PACKAGE.seaborn.replace("seaborn", "altair") });
// Spelled well, and useful elsewhere: “check its spelling” would mislead.
const REAL = new Set("sklearn statsmodels polars flask fastapi django bs4 lxml yaml selenium playwright scrapy streamlit torch tensorflow transformers PIL cv2 nltk spacy sqlalchemy psycopg2 pymysql boto3 pydantic rich tkinter turtle multiprocessing networkx".split(" "));
// Methods that pandas had, and that many pages on the web still show.
const OLD = {
  append: "Recent versions of pandas have no .append() for tables. Write pd.concat([df, other]), with the two tables in a list.",
  applymap: "applymap has a new name in pandas: write .map(…) in its place.",
  iteritems: "iteritems has a new name in pandas: write .items() in its place.",
  ix: ".ix has left pandas. Write .loc[…] with names, or .iloc[…] with positions.",
  as_matrix: "as_matrix has left pandas. Write .to_numpy() in its place.",
};

export function workspaceSlip(type, message, line, source = "") {
  let m;
  if (type === "SyntaxError") {
    if (/^\s*[!%]?\s*(?:pip3?|conda|python3? -m pip)\s+install\b/.test(line)) return "This line is for a terminal, not for Python. Nothing can be installed here: remove it. What the exercise needs is already there.";
    if (/^\s*[!%]\s*[a-z]/.test(line)) return "A line that starts with ! or % is for a notebook such as Jupyter or Colab. Remove it: here, charts appear by themselves.";
  }
  // Pyodide has no keyboard: Python says EOFError, and Pyodide OSError 29.
  if (type === "OSError" && /^\[Errno 29\]/.test(message) && /\binput\s*\(/.test(line || source)) return "input() cannot ask a question here: nobody can type an answer. Give the value to a variable instead.";
  if (type === "URLError" || type === "gaierror" || (type === "OSError" && /Host is unreachable/.test(message))) return NO_NETWORK;
  if (type === "OSError" && /does not support processes/.test(message)) return `One program cannot start another one here. ${NOT_HERE} Do the work with Python itself: for example os.listdir() gives the names of the files.`;
  if (type === "RuntimeError" && /^can't start new thread/.test(message)) return `Only one thing runs at a time here: there are no threads. ${NOT_HERE} Call the function directly.`;
  if ((type === "ModuleNotFoundError" || type === "ImportError") && ((m = /^No module named '([\w]+)/.exec(message)) || (m = /^(\w+)(?:, \w+)* is not installed in this copy/.exec(message)) || (m = /^`Import (\w+)` failed/.exec(message)))) {
    if (Object.hasOwn(NO_PACKAGE, m[1])) return NO_PACKAGE[m[1]];
    if (m[1] === "google" && /google\.colab/.test(line || source)) return "google.colab only exists in Google Colab. Remove this line: here, the files of the exercise are already in place.";
  }
  if (type === "ModuleNotFoundError" && (m = /^(?:No module named|The module) '_?(\w+)|^(\w+)(?:, \w+)* is not installed in this copy/.exec(message)) && REAL.has(m[1] ?? m[2])) return `${m[1] ?? m[2]} is a real package, but it is not in this workspace and cannot be added. Use Python's own modules, or numpy, pandas and matplotlib.`;
  if (type === "ImportError" && /^cannot import name 'window' from 'js'/.test(message)) return `A program cannot open a page of the browser from here. ${NOT_HERE}`;
  if (type === "NameError" && /^name 'display' is not defined/.test(message)) return "display() belongs to notebooks such as Jupyter. Write print(…) here.";
  if (type === "KeyError" && /\benviron\s*\[/.test(line)) return "There is no secret and no setting of this kind here. Use the value given in the exercise. In a real program, os.environ.get(…) gives None when the setting is missing.";
  if (type === "ValueError" && (m = /'(\w+)' is no longer supported for offsets\. Please use '(\w+)' instead/.exec(message))) return `Recent versions of pandas write this frequency ${m[2]}: replace "${m[1]}" with "${m[2]}".`;
  if (type === "AttributeError" && (m = /^'(?:DataFrame|Series|DataFrameGroupBy)' object has no attribute '(\w+)'/.exec(message)) && Object.hasOwn(OLD, m[1])) return OLD[m[1]];
  return null;
}
