// Someone else's project: the files around the code, then a page written with
// React and TypeScript. Both are read, never run: nothing is installed here.
// The code of the page and its message were run once with the real tools
// (React 19, TypeScript 7), outside the workspace.
const READ = "python.web-backends.read";

export const PROJECT_STEPS = [
  {
    id: "py9.srv-project",
    version: 1,
    kind: "questions",
    mobile: ["py-http-1"],
    title: "A project that is not yours",
    concepts: ["web-backends"],
    goal: "Open a site written by someone else, and know what each file around the code is for.",
    instructions: [
      "You receive the site of the shop. Most of the files at the top contain no page: they say how to install, start, check and publish the project.",
      "npm is to JavaScript what pip is to Python: it installs packages. package.json lists the packages and the commands of the project. package-lock.json notes the exact version of each package that was installed.",
      "Read the files below, then answer.",
    ],
    code: `README.md            how to start, in ten lines
.gitignore           node_modules/   .env
.env.example         MAIL_KEY=       DATABASE_URL=
package-lock.json    9,000 lines
src/                 the pages

package.json
  "scripts": {
    "dev":   "next dev",
    "build": "next build",
    "start": "next start",
    "test":  "vitest run"
  },
  "dependencies": { "next": "^16.0.0", "react": "^19.1.0" }

Dockerfile
  FROM node:24
  WORKDIR /app
  COPY package.json package-lock.json ./
  RUN npm ci
  COPY . .
  RUN npm run build
  CMD ["npm", "start"]

.github/workflows/tests.yml
  on: pull_request
  steps:  npm ci  ->  npm test`,
    questions: [
      { id: "q_start", prompt: "You have just received the folder. How do you see the site on your computer?", options: ["Open package.json in the browser", "npm install, then npm run dev", "npm run dev, and npm downloads what is missing", "npm run build, then open the folder src"], answer: 1, explain: "First the packages, once. Then the command that the project calls dev. The README usually says it, and package.json always shows the names.", skill: READ },
      { id: "q_env", prompt: "The site starts, then says: MAIL_KEY is missing. What do you do?", options: ["Write the key in .env.example, so that everybody has it", "Write the key in the page that sends the mail", "Remove the line that asks for it", "Copy .env.example to .env, and ask the team for the value"], answer: 3, explain: ".env.example gives the names, without the values. .env holds the real ones, and .gitignore keeps it out of Git.", skill: READ },
      { id: "q_lock", prompt: "An assistant proposes to delete package-lock.json, because it is long and nobody reads it. What would be lost?", options: ["The exact versions that work together today", "The list of the packages of the project", "The pages of the site", "Nothing: npm writes the same file again"], answer: 0, explain: "It would be made again with the newest versions allowed on that day. Two people could then have two different projects. Keep the file, and commit it.", skill: READ },
      { id: "q_caret", prompt: "react is written ^19.1.0. Which version may npm install, if there is no package-lock.json?", options: ["19.1.0 only", "20.0.0, if it is the newest", "19.2.0, but not 20.0.0", "19.0.5, because it is older and safer"], answer: 2, explain: "The sign ^ accepts what is newer, as long as the first number stays the same. A new first number announces changes that can break your code.", skill: READ },
      { id: "q_docker", prompt: "What is the Dockerfile for?", options: ["It makes the pages faster for the visitors", "It keeps the orders of the customers in a safe place", "It is the recipe of a small machine where the site always runs the same way", "It sends the site to GitHub"], answer: 2, explain: "Read it like a recipe: start from a machine with Node 24, install the packages, copy the code, build, start. The host follows it, and so does a colleague.", skill: READ },
      { id: "q_red", prompt: "A colleague proposes a change. GitHub shows a red cross next to tests.yml. What does it mean?", options: ["At least one step failed on this change: read which one before you accept it", "The site is down for the customers", "The colleague has no right to change the project", "The change was refused, and is lost"], answer: 0, explain: "A machine of GitHub installs the project and runs the tests for each proposed change. The cross says that a step failed, and the journal says which one.", skill: READ },
    ],
    hints: ["Ask of each file: does it install, start, check or publish the project?", "A name that ends in .example is a model: it is copied, and then filled in.", "on: says when, and the steps say what is done."],
    docs: [["In a Python project", "The same roles have other names: requirements.txt or pyproject.toml for the packages, and the folder .venv in place of node_modules."]],
    takeaway: "README, then package.json, then .env.example: three short files are enough to start most projects.",
  },
  {
    id: "py9.srv-react",
    version: 1,
    kind: "questions",
    mobile: ["py-http-1"],
    title: "A page in React and TypeScript",
    concepts: ["web-backends"],
    goal: "Read the kind of page that assistants write most, and say what it shows.",
    instructions: [
      "Assistants often answer with React and TypeScript. You do not need to write them today. But you must be able to read what you publish.",
      "React: a part of the page is a function. It receives values, called props, and gives back what to show. useState keeps a value, called the state. When the state changes, React calls the function again and updates the page.",
      "TypeScript: JavaScript, plus a note that says what each value must be. A tool reads the notes before the page is published, and reports what does not fit. Then the notes are removed.",
    ],
    code: `type Lamp = { id: string; name: string; price: number; stock?: number };

function LampList({ lamps }: { lamps: Lamp[] }) {
  const [search, setSearch] = useState("");
  const found = lamps.filter((lamp) => lamp.name.includes(search));
  return (
    <section>
      <label>Search
        <input value={search}
               onChange={(e) => setSearch(e.target.value)} />
      </label>
      <ul>
        {found.map((lamp) => (
          <li key={lamp.id}>
            {lamp.name}: {lamp.price.toFixed(2)} €
            {lamp.stock === 0 && " sold out"}
          </li>
        ))}
      </ul>
      {found.length === 0 && <p>No lamp found.</p>}
    </section>
  );
}

--- in another file ---
const pier: Lamp = { id: "p", name: "Pier", price: "24" };

error TS2322: Type 'string' is not assignable to type 'number'.`,
    questions: [
      { id: "q_type", prompt: "A visitor types a Q in the field. What makes the list shorter?", options: ["setSearch changes the state, and React calls LampList again", "The browser asks the server for the lamps with a Q", "filter changes the list lamps, and removes the others", "The label is tied to the list by its name"], answer: 0, explain: "Nobody writes “update the list”. The page is described from the state, and React draws it again each time the state changes.", skill: READ },
      { id: "q_case", prompt: "The shop has one lamp, called Pier. A visitor types pier, in small letters. What do they see?", options: ["Pier: 24.00 €", "An empty page, because the function stops", "No lamp found.", "All the lamps, because nothing fits"], answer: 2, explain: "includes compares letter by letter, and P is not p. Ask for toLowerCase() on both sides. This page works in a demonstration, and loses real customers.", skill: READ },
      { id: "q_props", prompt: "Where does lamps come from?", options: ["useState creates it, empty", "The part of the page that uses LampList gives it", "The line type Lamp fills it", "React finds it in the database"], answer: 1, explain: "It is a prop: somewhere else, there is <LampList lamps={…} />. If the list is wrong, look there first.", skill: READ },
      { id: "q_error", prompt: "What does the message TS2322 ask you to repair?", options: ["The type Lamp: price should accept texts too", "The name pier, which must start with a capital letter", "The package TypeScript, which is too old", "The price of pier: write 24, without the quotes"], answer: 3, explain: "“string” is a text, “number” a number. The value is wrong, not the note. An assistant sometimes widens the type to silence the message: the mistake then stays.", skill: READ },
      { id: "q_server", prompt: "The site is published without any error. One day the server sends the price of a lamp as \"24\", a text. What happens?", options: ["TypeScript refuses the answer of the server", "The price is turned into a number, since the type says number", "The page breaks on toFixed: the notes are gone, and nobody checks what arrives", "The page shows 24.00 € as usual"], answer: 2, explain: "Types are read before publication only. What comes from outside must be checked by code, when it arrives.", skill: READ },
      { id: "q_stock", prompt: "stock?: means that stock may be missing. What does the line of such a lamp show?", options: ["“sold out”, since nothing is left", "“undefined” after the price", "Nothing: the function stops at this lamp", "Its name and its price only"], answer: 3, explain: "A missing stock is not 0, so nothing is added. The page does not say that the stock is unknown: decide with the shop what it should say.", skill: READ },
    ],
    hints: ["Between { and } in the page, there is ordinary JavaScript.", "condition && text shows the text only when the condition is true.", "Follow one value: where it is given, where it changes, where it is shown."],
    docs: [["What to ask an assistant", "“Which values can be missing? What happens when the list is empty, slow to arrive, or refused?” Most pages made by an assistant forget at least one."]],
    takeaway: "Props come from outside, the state changes inside, and the page is a description of both. Types check your code, never the data that arrives.",
  },
];
