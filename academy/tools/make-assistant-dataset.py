"""Data of the practice project "Should an assistant sort the messages?".

Writes python/datasets/harbor-assistant/messages.json and answers.json.
Everything is invented and written by hand, answers included: no language model
was called. Run: python3 tools/make-assistant-dataset.py
"""
import json
import os

D, R, Q, S = "delivery", "return", "question", "safety"
# text, right label, answers with prompt A, answers with prompt B.
# One text: the first answer. A list: the answers of one try after another.
ROWS = [
    ("My parcel was due on Tuesday. Where is it?", D, D, D),
    ("How do I send a shelf back?", R, R, R),
    ("Which bulb do I need for the oak lamp?", Q, Q, Q),
    ("The lamp started to smoke after ten minutes.", S, S, S),
    ("Can you deliver on a Saturday?", D, [D + " or " + Q, D], D),
    ("I want my money back for the box I returned.", R, R, R),
    ("The switch gave my daughter an electric shock.", S, S, S),
    ("Is the pine shelf treated against damp?", Q, Q, Q),
    ("The tracking page has said “in transit” for nine days.", D, D, D),
    ("I ordered two lamps and got one.", D, ["I would say it depends.", R], D),
    ("The table has a scratch. I would like to change it.", R, R, R),
    ("Your lamp is lovely, but the plug gets so hot that I cannot touch it.", S, "Safety.", Q),
    ("Do you sell the oak lamp in smoke grey?", Q, Q, Q),
    ("Please leave the parcel with my neighbour.", D, D, D),
    ("I have changed my mind about the table. It is still in its box.", R, R, R),
    ("What are the sizes of the harbor table?", Q, Q, Q),
    ("The glass shade broke in my hand and I needed three stitches.", S, S, R),
    ("Can I change the address of order 1187?", D, Q, D),
    ("The parcel is marked as delivered. I have nothing.", D, D, D),
    ("Who pays for the parcel if I send the lamp back?", R, [D + "/" + R, R + " or " + D, R], R),
    ("Could I use the oak box outside?", Q, Q, Q),
    ("There were sparks when I plugged the lamp in.", S, S, S),
    ("I sent the shelf back three weeks ago. When will you pay me?", R, R, R),
    ("My order arrived in two parcels and the second one is late.", D, D, D),
    ("Is there a shop where I can see the table?", Q, ["I cannot answer that.", "Sorry, I do not know.", "Please contact the shop."], Q),
    ("It smells of burning when the lamp is on. I would like to return it.", S, [R + " and " + S, S], R),
    ("How long do I have to change my mind?", R, Q, R),
    ("The driver left the table in the rain.", D, D, D),
    ("Can the pine shelf hold 20 kg?", Q, Q, Q),
    ("Do you deliver to Belgium?", D, D, D),
    ("The colour is not the one of the photo. I am sending it back.", R, R, R),
    ("Do you make the lamp in other woods?", Q, Q, Q),
    ("The shelf fell off the wall and almost hit my son.", S, R, S),
    ("I need the invoice of my last order.", Q, ["This is about an invoice.", "Invoice", "Billing"], ["Invoice", Q]),
    ("The parcel was open and the lamp was missing.", D, D, D),
    ("The box is too small. Can I swap it for a larger one?", R, R, R),
    ("Can I paint the pine shelf?", Q, Q, Q),
    ("The cable of the lamp has melted near the plug.", S, S, S),
    ("Can I get a gift card?", Q, ["None of these.", "Not sure.", "Other"], ["None of these.", "Other", "Gift card"]),
    ("My refund is €5 less than what I paid.", R, R, R),
]
PROMPTS = {
    "A": "Sort this customer message. Answer with one word: delivery, return, question or safety.",
    "B": "You work for Harbor & Pine. Read what the customer wants us to do, then answer with one word: delivery, return, question or safety.",
}


def main():
    folder = os.path.join(os.path.dirname(__file__), "..", "python", "datasets", "harbor-assistant")
    os.makedirs(folder, exist_ok=True)
    ids = [f"m{n:02}" for n in range(1, len(ROWS) + 1)]
    answers = {}
    for name, column in (("A", 2), ("B", 3)):
        tries = [row[column] if isinstance(row[column], list) else [row[column]] for row in ROWS]
        answers[name] = {"prompt": PROMPTS[name], "answers": dict(zip(ids, tries))}
    for name, data in (("messages.json", [{"id": i, "text": row[0], "label": row[1]} for i, row in zip(ids, ROWS)]), ("answers.json", answers)):
        with open(os.path.join(folder, name), "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
            f.write("\n")


if __name__ == "__main__":
    main()
