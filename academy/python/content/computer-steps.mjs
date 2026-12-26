// From this page to your own computer: the folder where a program runs, and the
// first evening in a terminal. Nothing is executed for real: a path is a text,
// and the terminal is a page to read.
import { but, tests } from "./web-steps.mjs";

const WALK = `def go(here, path):
    parts = [] if path.startswith("/") else here.split("/")
    for name in path.split("/"):
        if name == "..":
            parts = parts[:-1]
        elif name not in ("", "."):
            parts = parts + [name]
    return "/" + "/".join(p for p in parts if p)


def opens(here, path, files):
    address = go(here, path)
    return address if address in files else None


files = ["/home/noor/shop/report.py", "/home/noor/shop/exports/june.csv"]
for folder in ["/home/noor", "/home/noor/shop", "/home/noor/shop/exports"]:
    print(folder, "->", opens(folder, "exports/june.csv", files))
`;
const READ = "python.modules-and-packages.read";

export const COMPUTER_STEPS = [
  {
    id: "py9.file-walk",
    version: 1,
    kind: "function",
    mobile: ["py-13"],
    title: "Where am I? The folders of a computer",
    concepts: ["files-and-paths"],
    skill: "python.files-and-paths.write",
    goal: "Follow a path from folder to folder, and say which file a program really opens.",
    instructions: [
      "A program always runs from one folder. open(\"exports/june.csv\") looks for the file from there, and not from the place where the program is saved. This is why a program works in one folder, and not in the next one.",
      "A path that starts with / is a full address. Another path starts from here, the folder where you are. In a path, .. goes up one folder, and . changes nothing.",
      "Write go(here, path): the full address where you arrive. go(\"/home/noor/shop\", \"../photos\") gives \"/home/noor/photos\". Above / there is nothing: .. stays there. An empty name, as in shop//photos or in a / at the end, changes nothing.",
      "Write opens(here, path, files): the full address of the file, if it is in the list files. Otherwise None.",
    ],
    starter: `def go(here, path):
    ...


def opens(here, path, files):
    ...


files = ["/home/noor/shop/report.py", "/home/noor/shop/exports/june.csv"]
for folder in ["/home/noor", "/home/noor/shop", "/home/noor/shop/exports"]:
    print(folder, "->", opens(folder, "exports/june.csv", files))
`,
    solution: WALK,
    tests: tests(`
def _go(here, path, expected):
    got = go(here, path)
    assert got is not None and got is not ..., "go gives nothing back. Is the return missing?"
    assert isinstance(got, str), f"go must give a text. Yours is: {type(got).__name__}."
    assert got == expected, f"From {here}, the path {path!r} arrives at {expected}. Yours: {got!r}."

def test_down():
    """Into a folder, then into a folder of this folder."""
    _go("/home/noor", "shop", "/home/noor/shop")
    _go("/home/noor", "shop/exports", "/home/noor/shop/exports")
    _go("/", "home", "/home")

def test_up():
    """.. goes up one folder, as many times as it is written, and never above /."""
    _go("/home/noor/shop", "../photos", "/home/noor/photos")
    _go("/home/noor/shop/exports", "../../photos/2026", "/home/noor/photos/2026")
    _go("/home/noor", "shop/exports/..", "/home/noor/shop")
    _go("/home", "..", "/")
    _go("/home", "../../../srv", "/srv")

def test_full_address():
    """A path that starts with / does not depend on the place where you are."""
    _go("/home/noor/shop", "/srv/site", "/srv/site")
    _go("/home/noor/shop", "/", "/")
    _go("/home/noor", "/srv/../home", "/home")

def test_same_place():
    """A point, an empty name and a / at the end change nothing."""
    _go("/home/noor", ".", "/home/noor")
    _go("/home/noor", "./shop/", "/home/noor/shop")
    _go("/home/noor", "shop//exports", "/home/noor/shop/exports")
    _go("/", ".", "/")
    _go("/home", "a.b/..c", "/home/a.b/..c")

def test_opens():
    """The same words open a file in one folder, and nothing in the next one."""
    files = ["/home/noor/shop/report.py", "/home/noor/shop/exports/june.csv"]
    for here, path, expected in [("/home/noor/shop", "exports/june.csv", files[1]), ("/home/noor", "exports/june.csv", None), ("/home/noor/shop/exports", "../report.py", files[0]), ("/", files[1], files[1]), ("/home/noor/shop", "exports", None)]:
        got = opens(here, path, files)
        assert got == expected, f"From {here}, open({path!r}) finds {expected!r}. Yours: {got!r}."

def test_random_walks():
    """Other folders, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(60):
        here = [r.choice("abc") for _ in range(r.randint(0, 3))]
        names = [r.choice(["..", "..", ".", "", "a", "d", "e"]) for _ in range(r.randint(1, 6))]
        full = r.random() < 0.25
        if names[0] == "":
            names[0] = "."
        place = [] if full else list(here)
        for name in names:
            if name == "..":
                if place:
                    place.pop()
            elif name not in ("", "."):
                place.append(name)
        expected = "/" + "/".join(place)
        start, path = "/" + "/".join(here), ("/" if full else "") + "/".join(names)
        _go(start, path, expected)
        assert opens(start, path, ["/z", expected]) == expected, "The address is in the list files: opens must give it back."
        assert opens(start, path, ["/z", expected + "x"]) is None, "The address is not in the list files: opens must give None."`),
    wrong: [
      but(WALK, ['[] if path.startswith("/") else here.split("/")', 'here.split("/")']),
      but(WALK, ["parts = parts[:-1]", "parts = parts[:-1] or parts"]),
      but(WALK, ['elif name not in ("", "."):', 'elif name != "":']),
      but(WALK, ['elif name not in ("", "."):', 'elif name != ".":']),
      but(WALK, [' for p in parts if p)', " for p in parts)"]),
      but(WALK, ["address in files", "path in files"]),
      but(WALK, ["address if address in files else None", "address"]),
    ],
    hints: [
      "Cut the path at each / with path.split(\"/\"), and walk one name at a time. Keep the folders where you are in a list.",
      "Three cases for a name: .. removes the last folder of the list (parts[:-1] of an empty list is an empty list), . and an empty name do nothing, and any other name is added.",
      "The list starts with here.split(\"/\"), or empty if the path starts with /. At the end: \"/\" + \"/\".join(…), without the empty names.",
    ],
    docs: [
      ["Ask the computer", "In a terminal, pwd writes the folder where you are, ls lists what it holds (dir also works on Windows), and cd exports goes into exports. In Python, os.getcwd() gives the folder of the program."],
      ["On Windows", "A full address starts with the letter of the disk, as in C:\\Users\\Noor, and is written with \\. Python also accepts / there: write / and your program works everywhere."],
      ["A program that never gets lost", "Path(__file__).parent is the folder where the program is saved. Path(__file__).parent / \"exports\" / \"june.csv\" works from any folder."],
    ],
    takeaway: "“No such file or directory” is a question: from which folder? Ask where you are before you look for the file.",
  },
  {
    id: "py9.file-computer",
    version: 1,
    kind: "questions",
    mobile: ["py-13"],
    title: "The first evening on your own computer",
    concepts: ["modules-and-packages"],
    goal: "Read what a terminal answers, and say why a program that works here does not start at home.",
    instructions: [
      "Here, Python is ready. At home, you install it from the site of Python, then you write commands in a terminal: a window where the computer answers with text.",
      "Noor has downloaded her project in Documents/shop, and tries to run it. The name of the folder where she is stands before the sign %, and ~ is her own folder. What she types comes after this sign. Read, then answer.",
    ],
    code: `~ % python report.py
zsh: command not found: python

~ % python3 report.py
python3: can't open file '/Users/noor/report.py':
[Errno 2] No such file or directory

~ % cd Documents/shop
shop % python3 report.py
Traceback (most recent call last):
  File "/Users/noor/Documents/shop/report.py", line 1
    import pandas
ModuleNotFoundError: No module named 'pandas'

shop % python3 -m venv .venv
shop % source .venv/bin/activate
(.venv) shop % pip install -r requirements.txt
Successfully installed numpy-2.3.5 pandas-2.3.3 ...
(.venv) shop % python report.py
Report written: outputs/report.html

--- the next morning, in a new window ---
~ % cd Documents/shop
shop % python3 report.py
ModuleNotFoundError: No module named 'pandas'`,
    questions: [
      { id: "q_name", prompt: "What does the first answer mean?", options: ["Python is broken and must be installed again", "report.py has a mistake in its first line", "This computer has no command called python", "The project needs the internet to start"], answer: 2, explain: "The terminal looked for a program with this name. On a Mac and on many Linux computers, it is called python3. On Windows, it is often py.", skill: READ },
      { id: "q_folder", prompt: "Python has started. Why does it not open report.py?", options: ["It looks in /Users/noor, and the file is in Documents/shop", "The file is empty, so there is nothing to open", "Noor does not have the right to read it", "The file must be called main.py"], answer: 0, explain: "The answer gives the full address that was tried. After cd Documents/shop, the same command finds the file.", skill: READ },
      { id: "q_module", prompt: "What is missing when Python says ModuleNotFoundError?", options: ["A file of the project, lost in the download", "The word pandas, which is not written correctly", "The folder data, with the sales", "pandas: it does not come with Python"], answer: 3, explain: "Python comes with csv, json or datetime. Other people write pandas or NumPy: pip brings them from the internet. Here on this site, they were already installed.", skill: READ },
      { id: "q_venv", prompt: "What does (.venv) say at the start of a line?", options: ["The report is being written in this folder", "python and pip now work with the packages of this project", "The computer is connected to the internet", "The program runs faster than before"], answer: 1, explain: "A virtual environment is a folder with the packages of one project. Another project can have other versions, and nothing is mixed.", skill: READ },
      { id: "q_morning", prompt: "In the evening it worked. What does Noor do in the morning?", options: ["Install Python again, as it was damaged in the night", "Write source .venv/bin/activate, then python report.py", "Copy pandas in the folder of the shop", "Remove the line import pandas from the program"], answer: 1, explain: "The environment is active in one window, until it closes. The packages are still there: activate it again in each new window.", skill: READ },
      { id: "q_send", prompt: "Noor sends the project to Ana. What should she leave out?", options: ["requirements.txt, as pip has already read it", "report.py, as Ana can write it again", "The folder .venv: Ana makes her own", "Nothing: a project must always be sent whole"], answer: 2, explain: "It holds thousands of files made for this computer. requirements.txt is the list of the names and versions: with it, Ana makes the same environment in one command.", skill: READ },
    ],
    hints: ["For each refusal, read the last line first. It names what was not found: a command, a file or a package.", "Look at what stands before the sign %: it changes twice, and each change explains an answer.", "What was made for this window only, and what stays on the disk?"],
    docs: [
      ["On Windows", "Write py -m venv .venv, then .venv\\Scripts\\activate. After that, python and pip are the same as here. If the window refuses to activate, open Command Prompt and try again there."],
      ["Check the name before pip install", "Everybody can publish a package. Some have almost the name of a famous one, and steal passwords. Copy the name from the site of the project."],
      ["An editor", "The terminal runs the program. To write it, use an editor of code, such as VS Code or the small one that comes with Python, called IDLE. A word processor adds signs that Python cannot read."],
    ],
    takeaway: "A command, a file, a package: at the start, almost every refusal says that one of these three was not found. The last line gives its name.",
  },
];
