// Harbor & Pine — should an assistant sort the messages? A practice project
// after the module "A language model in your program". The answers of the model
// are recorded in a file, written by hand: nothing is called, nothing is paid.
// Data: tools/make-assistant-dataset.py. ASSISTANT_FIGURES is calculated again
// without Python in harbor-assistant.test.mjs; the browser test runs the model.
export const ASSISTANT_WORDS = Object.freeze(["smoke", "burning", "shock", "sparks", "hot", "melted"]);
export const ASSISTANT_FIGURES = Object.freeze({
  plain: { A: { right: 33, wrong: 4, person: 3, missed: ["m33"], cost: 705.3 }, B: { right: 36, wrong: 3, person: 1, missed: ["m12", "m17", "m26"], cost: 492.9 } },
  words: { A: { right: 32, wrong: 5, person: 3, missed: ["m33"], cost: 852.9 }, B: { right: 37, wrong: 2, person: 1, missed: ["m17"], cost: 340.8 } },
});

const CONFIG = String.raw`"""Rules of the trial. Change a value here, run again, and compare."""

LABELS = ["delivery", "return", "question", "safety"]
DANGER_WORDS = []          # a message with one of these words is "safety", without asking the model
MAX_TRIES = 3              # how many times the model is asked for one message

MESSAGES_PER_MONTH = 3000
PRICE_OF_A_CALL = 0.004    # euros
MINUTES_TO_SORT = 1        # a person reads one message and sorts it
MINUTES_TO_REPAIR = 5      # a message in the wrong team: find it, move it, say sorry
PRICE_OF_AN_HOUR = 24      # euros
`;

const LOAD = String.raw`"""Reading the files (given)."""
import json


def load_messages(path="data/messages.json"):
    """[{"id", "text", "label"}, ...]: label is the right one, chosen by a person."""
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_answers(path="data/answers.json"):
    """{"A": {"prompt": "...", "answers": {"m01": ["first try", "second try"], ...}}, "B": ...}"""
    with open(path, encoding="utf-8") as f:
        return json.load(f)
`;

const DOCS = {
  sort: `    """Decide the label of one message.

    1. If the text holds one of the danger words, as a whole word (capital
       letters do not count): "safety", without asking the model.
    2. If not, read the answers in order, max_tries at most. An answer is usable
       when exactly one of the labels is in it, as a whole word. Take the first
       usable one and stop.
    3. No usable answer: the message goes to a person, and its label is None.

    Returns {"label": ..., "by": "word", "model" or "person", "calls": answers read}."""`,
  judge: `    """Compare the decisions with the labels of a person.

    messages: [{"id", "text", "label"}]. decisions: {id: what sort_message gave}.
    "right": how many have the right label
    "wrong": how many have another label
    "person": how many go to a person (label None)
    "missed": the ids of the "safety" messages that got another label, in the
              order of messages. Those that go to a person are not missed."""`,
  cost: `    """Euros for one month, if every message of the month is like those of the trial.

    decisions: the ones of the trial. result: what judge gave.
    calls: PRICE_OF_A_CALL for each answer read
    people: MINUTES_TO_SORT for each message that goes to a person, and
            MINUTES_TO_REPAIR for each wrong label, at PRICE_OF_AN_HOUR
    The trial is smaller than a month: multiply by messages_per_month / number
    of messages of the trial. Round to 2 decimals, at the end."""`,
};
const HEAD = (what) => `"""Sorting messages with a model that can be wrong.${what}"""
import re

from config import LABELS, MAX_TRIES, MINUTES_TO_REPAIR, MINUTES_TO_SORT, PRICE_OF_A_CALL, PRICE_OF_AN_HOUR


`;
const TODO = `${HEAD(" Write the three functions;\ntests/test_sorting.py checks them on small examples.")}def sort_message(text, answers, danger_words, labels=LABELS, max_tries=MAX_TRIES):
${DOCS.sort}
    raise NotImplementedError


def judge(messages, decisions):
${DOCS.judge}
    raise NotImplementedError


def month_cost(decisions, result, messages_per_month):
${DOCS.cost}
    raise NotImplementedError
`;
const MODEL = `${HEAD(" (Model version.)")}def words(text):
    return re.findall(r"[a-z]+", text.lower())


def sort_message(text, answers, danger_words, labels=LABELS, max_tries=MAX_TRIES):
${DOCS.sort}
    if set(words(text)) & {w.lower() for w in danger_words}:
        return {"label": "safety", "by": "word", "calls": 0}
    calls = 0
    for answer in answers[:max_tries]:
        calls += 1
        found = [label for label in labels if label in words(answer)]
        if len(found) == 1:
            return {"label": found[0], "by": "model", "calls": calls}
    return {"label": None, "by": "person", "calls": calls}


def judge(messages, decisions):
${DOCS.judge}
    result = {"right": 0, "wrong": 0, "person": 0, "missed": []}
    for message in messages:
        label = decisions[message["id"]]["label"]
        if label is None:
            result["person"] += 1
        elif label == message["label"]:
            result["right"] += 1
        else:
            result["wrong"] += 1
            if message["label"] == "safety":
                result["missed"].append(message["id"])
    return result


def month_cost(decisions, result, messages_per_month):
${DOCS.cost}
    calls = sum(d["calls"] for d in decisions.values())
    minutes = result["person"] * MINUTES_TO_SORT + result["wrong"] * MINUTES_TO_REPAIR
    trial = calls * PRICE_OF_A_CALL + minutes / 60 * PRICE_OF_AN_HOUR
    return round(trial * messages_per_month / len(decisions), 2)
`;

const MAIN = String.raw`"""Harbor & Pine: should an assistant sort the messages?

Run from the project folder: python main.py   (outputs/report.md is written)
"""
import os

from assistant.load import load_answers, load_messages
from assistant.sorting import judge, month_cost, sort_message
from config import DANGER_WORDS, MESSAGES_PER_MONTH, MINUTES_TO_SORT, PRICE_OF_AN_HOUR


def main():
    messages = load_messages()
    dangerous = sum(m["label"] == "safety" for m in messages)
    today = MESSAGES_PER_MONTH * MINUTES_TO_SORT / 60 * PRICE_OF_AN_HOUR

    report = ["# Trial of the assistant", ""]
    report.append(f"{len(messages)} messages sorted by a person first. {dangerous} of them are about a dangerous product.")
    report.append(f"Danger words: {', '.join(DANGER_WORDS) or 'none'}.")
    report.append(f"Today, people sort everything: {today:,.0f} € a month.")
    for name, recorded in load_answers().items():
        decisions = {m["id"]: sort_message(m["text"], recorded["answers"][m["id"]], DANGER_WORDS) for m in messages}
        result = judge(messages, decisions)
        report += ["", f"## Prompt {name}", "", recorded["prompt"], ""]
        report.append(f"- right {result['right']}, wrong {result['wrong']}, to a person {result['person']}")
        report.append(f"- dangerous products missed: {len(result['missed'])} of {dangerous}")
        report += [f"  - {m['id']}, sent to {decisions[m['id']]['label']}: {m['text']}" for m in messages if m["id"] in result["missed"]]
        alarms = [m for m in messages if decisions[m["id"]]["by"] == "word" and m["label"] != "safety"]
        report += [f"- danger word for nothing: {m['id']}: {m['text']}" for m in alarms]
        report.append(f"- cost of a month: {month_cost(decisions, result, MESSAGES_PER_MONTH):,.2f} €")
    text = "\n".join(report)
    print(text)
    os.makedirs("outputs", exist_ok=True)
    with open("outputs/report.md", "w", encoding="utf-8") as f:
        f.write(text + "\n")


if __name__ == "__main__":
    main()
`;

const TESTS = String.raw`"""Tests on small invented messages, not on the trial. They run with pytest on
your computer and with the workspace's own test runner."""
from assistant.sorting import judge, month_cost, sort_message

LABELS = ["delivery", "return", "question", "safety"]


def sort(text, answers, words=(), **options):
    d = sort_message(text, answers, list(words), labels=LABELS, **options)
    return d["label"], d["by"], d["calls"]


def test_the_first_usable_answer():
    assert sort("Where is it?", ["Delivery."]) == ("delivery", "model", 1)
    assert sort("Where is it?", ["I am not sure", "return or delivery", "Label: RETURN", "safety"]) == ("return", "model", 3)
    assert sort("Hm", ["Questions?", "return"]) == ("return", "model", 2)


def test_a_person_when_no_answer_can_be_used():
    assert sort("Hm", ["?", "Sorry", "no idea", "return"]) == (None, "person", 3)
    assert sort("Hm", ["?", "return"], max_tries=1) == (None, "person", 1)
    assert sort("Hm", []) == (None, "person", 0)


def test_danger_words_come_first():
    assert sort("SMOKE came out of it!", ["question"], ["smoke"]) == ("safety", "word", 0)
    assert sort("The plug is Hot", ["question"], ["fire", "hot"]) == ("safety", "word", 0)
    assert sort("I took a photo of the smoked glass", ["question"], ["hot", "smoke"]) == ("question", "model", 1)


def test_judge():
    truth = ["safety", "safety", "safety", "return", "return", "question"]
    given = ["return", None, "safety", "return", "safety", None]
    messages = [{"id": f"x{i}", "text": "", "label": t} for i, t in enumerate(truth)]
    decisions = {f"x{i}": {"label": g, "by": "model", "calls": 1} for i, g in enumerate(given)}
    assert judge(messages, decisions) == {"right": 2, "wrong": 2, "person": 2, "missed": ["x0"]}


def test_cost_of_a_month():
    # Prices of config.py: 4 calls, 1 message for a person, 1 to repair.
    decisions = {str(i): {"label": None, "by": "model", "calls": c} for i, c in enumerate([1, 1, 2, 0])}
    result = {"right": 2, "wrong": 1, "person": 1, "missed": []}
    assert month_cost(decisions, result, 4) == 2.42
    assert month_cost(decisions, result, 1000) == 604.0
`;

export const HARBOR_ASSISTANT_TEMPLATE = {
  id: "harbor-pine-assistant",
  label: "Harbor & Pine — Should an assistant sort the messages?",
  entry: "main.py",
  requires: [],
  files: {
    "main.py": MAIN,
    "config.py": CONFIG,
    "assistant/__init__.py": "",
    "assistant/load.py": LOAD,
    "assistant/sorting.py": TODO,
    "tests/test_sorting.py": TESTS,
    "RECOMMENDATION.md": "# Should an assistant sort the messages?\n\nWrite for the owner of the shop, in about 150 words.\n\n## My answer, and the prompt I would use\n\n## What must be in place first\n\n## What this trial does not say\n",
    "README.md": "# Harbor & Pine: should an assistant sort the messages?\n\nA Skilltrail practice project, after the module “A language model in your program”. Harbor & Pine is a fictional shop. The messages and the answers are invented and written by hand: no model is called, and nothing is paid.\n\nThe shop gets 3,000 messages a month. A person sorts each one: delivery, return, question, or safety when a product is dangerous. Two prompts were tried on 40 messages. `data/answers.json` holds every answer, as it came: some are not usable.\n\n1. Write the three functions of `assistant/sorting.py`. Run the tests after each one.\n2. Run `main.py`. Which prompt has the better score? Which one would you trust with a lamp that smokes?\n3. Put some words in `DANGER_WORDS`, in `config.py`, and run again. Read what they repair, and what they send to safety for nothing.\n4. Write `RECOMMENDATION.md`.\n\nOn your computer: `python main.py`, and `python -m pytest` for the tests (Python 3.10 or later; nothing else to install, except pytest).\n",
  },
  dataFiles: {
    "data/messages.json": "datasets/harbor-assistant/messages.json",
    "data/answers.json": "datasets/harbor-assistant/answers.json",
  },
  modelFiles: { "assistant/sorting.py": MODEL },
  grid: [
    "The answer is clear from the first line: yes, no, or yes with conditions.",
    "It gives the two scores, and the dangerous messages that each prompt missed.",
    "It does not choose a prompt on the overall score alone.",
    "It says what the danger words repair, what they do not, and which false alarm they add.",
    "It compares the cost with today's, wrong labels included.",
    "It says who reads the messages that the model could not sort.",
    "It says that 40 messages are few, and that words chosen on them must be tried on others.",
    "The owner of a shop can read it without knowing how a model works.",
  ],
  model: [
    "Prompt B has the better score: 36 right out of 40, against 33 for A. But B sent 3 of the 8 dangerous products to the wrong team, and A only 1. A lamp that burns costs more than any wrong label, and the overall score does not show it.",
    `I put six words in config.py: ${ASSISTANT_WORDS.join(", ")}. B now misses 1 dangerous message instead of 3, for one false alarm: a lamp “in smoke grey”. The message still missed is a hand cut by a broken shade. No word of the list is in it.`,
    "The cost: today, people sort everything for €1,200 a month. With B and the danger words, about €341, of which €11 for the model. Most of the rest is the time spent on wrong labels.",
    "My recommendation: use B with the danger words, but not alone yet. For one month, the assistant suggests a label and a person confirms it. We count what they change, and every safety message is read the same day.",
    "What the trial does not say: 40 messages are few, and only 8 are dangerous. I chose the words after reading these messages, so they look better here than they will elsewhere: they must be tried on new ones. The answers of a real model also change from one day to the next.",
  ],
};
