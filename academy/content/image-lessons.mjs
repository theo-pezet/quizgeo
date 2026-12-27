// The pictures of a shop: rights, price, AI pictures, and what they promise.
const ex = (id, level, title, generator, skillOf) => ({ id, level, title, generator: { id: generator, version: 1 }, skillOf });
const I = "acquisition.images";
const i = (id, facet, question, options, explanation) => ({ id, skill: `${I}.${facet}`, question, options, answer: 0, explanation });

export const IMAGE_LESSONS = [
  {
    id: "acq.images",
    chapter: "acquisition",
    title: "Whose picture is it?",
    minutes: 30,
    summary: "Know what you may do with a photo, compare its price with an AI picture, and never show a product that the customer will not receive.",
    prerequisites: ["acq.copy", "acq.costs"],
    explain: [
      "You paid a photographer, and you have the files. You do not have every right. In many countries, the photographer keeps the rights that the contract does not give. Write them down: which use (site, adverts, posters), which countries, and until when.",
      "A picture found on the internet belongs to somebody, even without a name under it. A picture library sells or gives a licence: read what it allows. Some free pictures are only for uses that are not commercial.",
      "A customer posts a beautiful photo of your lamp. Ask before you use it, say where it will appear, and keep the answer. If a person can be recognised, that person must agree too.",
      "An AI tool makes a picture in a minute. Then comes the work: the lamp has a wrong switch, the shadow is false, the wood is another wood. Count the time to choose and to correct. Read also what the tool allows, and do not ask for the style of a living artist or for a known person.",
      "In the European Union, since August 2026, a picture made or changed with AI that could be taken for a real one, such as a scene that never happened, must usually be announced as such. A small correction of the light is another matter. The rules are new, and they are still being explained: ask somebody who knows.",
      "The label is not the whole answer. If the picture shows a rug thicker than the real one, it misleads people, with or without a label. An AI room around a real photo of the product is often a good use. An AI product is a risk.",
    ],
    formula: { name: "The price of a picture", text: "One picture = (tool or day + rights + hours × cost of an hour) ÷ pictures that can be used", note: "Leave out the pictures thrown away: they cost time, and nobody will see them." },
    example: {
      context: "A photographer asks €800 for a day and €200 for the rights, and gives 40 pictures. An AI tool costs €30, plus 6 hours at €35, and 8 pictures can be used.",
      steps: ["Photographer: 800 + 200 = €1,000", "One photo: 1,000 ÷ 40 = €25", "AI: 30 + 6 × 35 = €240", "One AI picture: 240 ÷ 8 = €30"],
      answer: "The tool looked almost free. With the hours, one of its pictures costs more than a photo of the real product.",
    },
    mistakes: [
      { title: "“We paid, so it is ours”", text: "You paid for a use. A photo made for the site cannot always go on a poster, or to a reseller." },
      { title: "Taking a picture from a search engine", text: "The search shows pictures. It gives no right. Agencies look for their pictures with programs, and send an invoice." },
      { title: "Making the product more beautiful than it is", text: "More people order, and more parcels come back. The reviews then show the real photo." },
    ],
    checks: [
      i("contract", "recall", "What must a contract say about a photo?", ["The uses, the places and the time", "The camera, the lens and the light", "The number of people who will see it"], "What the contract does not say often stays with the photographer."),
      i("found", "recall", "A picture on a blog has no name under it. May the shop use it?", ["No, not without the agreement of its author", "Yes, since nobody has put a name on it", "Yes, with a link to the blog under it"], "No name does not mean no author. Find another picture, or ask."),
      i("customer", "recall", "A customer posts a photo of your lamp and names the shop. What do you do before you use it?", ["Ask them, say where it will appear, keep the answer", "Nothing, because they named the shop", "Change the colours, so that it becomes yours"], "A kind message is enough most of the time, and people are often proud."),
      i("label", "interpret", "An AI picture shows a lamp brighter than the real one. The team adds “made with AI”. Is it enough?", ["No: it still shows something false", "Yes: people have been told", "Yes, if the words are large enough"], "The label says how the picture was made. It does not say that the lamp is weaker."),
      i("room", "interpret", "Which use of AI has the least risk?", ["A new wall behind a real photo of the lamp", "A new lamp, drawn from its description only", "A happy customer who does not exist"], "The product stays real. The invented customer is a false testimony."),
      i("reseller", "interpret", "A reseller asks for your photos, for its own site. What do you check first?", ["Whether our contract allows this", "Whether the photos are large enough", "Whether it will also show other brands"], "Your right to use a photo is not always a right to give it to others."),
    ],
    exercises: [
      ex("cost", 1, "A photographer, or an AI tool?", "acq.image-cost", { photo: `${I}.apply`, total: `${I}.apply`, ai: `${I}.apply`, choice: `${I}.interpret` }),
      ex("rights", 2, "Five posters in the street", "acq.image-rights", { ready: `${I}.apply`, extend: `${I}.apply`, fresh: `${I}.apply`, choice: `${I}.interpret` }),
      ex("true", 3, "The rug that looked thicker", "acq.image-true", { kept: "math.percentage.apply", photo: `${I}.apply`, ai: `${I}.apply`, choice: `${I}.interpret` }),
    ],
    professional: "Keep the original files and the contracts in the same folder. The day when a photographer writes to you, the answer takes two minutes and not two weeks.",
  },
];
