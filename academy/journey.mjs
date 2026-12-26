import { PRACTICE_TEMPLATES } from "./python/content/harbor-pine.mjs";
import { projectState } from "./python/project-brief.mjs";
import { headOf } from "./python/projects.mjs";

// "Run Harbor & Pine": the real projects of the labs, in the order of a company's
// life. Optional. It holds no exercise, no storage and no score of its own: each
// status is read from what the labs already saved.
export const JOURNEY = Object.freeze([
  { stage: "Open", lab: "atlas", id: "atlas.company-page", title: "Introduce the company", why: "Customers and partners need to know who you are.", make: "A clear, accessible page about the company" },
  { stage: "Open", lab: "atlas", id: "atlas.storefront-collection", title: "Show the first collection", why: "Most visitors arrive on a phone.", make: "A collection page that fits every screen" },
  { stage: "Sell", lab: "atlas", id: "atlas.forms-list-shop", title: "Open the online shop", why: "Visitors can look. Now they must be able to choose.", make: "Search, cart and limited stock" },
  { stage: "Sell", lab: "atlas", id: "atlas.forms-checkout", title: "Take the first orders", why: "A mistake at the last step loses the sale.", make: "A checkout that explains every error" },
  { stage: "Grow", lab: "atlas", id: "atlas.forms-quality-import", title: "Accept orders from a partner", why: "Data from outside can be wrong or dangerous.", make: "An import desk that refuses bad lines" },
  { stage: "Grow", lab: "python", id: "harbor-pine-orders", title: "Find out which orders make money", why: "The shop sells well, but some orders cost more than they bring.", make: "A Python report on the shop's 120 orders, and your advice" },
  { stage: "Decide", lab: "finance", id: "mission.qbr", title: "Defend the next budget", why: "Growth costs money. Someone must choose where it goes.", make: "A budget review with your recommendation", company: "Fernhill Outdoor" },
  { stage: "Decide", lab: "finance", id: "mission.quarter", title: "Run a whole quarter", why: "Now decide with incomplete information, month after month.", make: "Three months of decisions, then your review", company: "Northwind Outdoor" },
].map(Object.freeze));

// "The delivery question": one decision followed through the three labs. Each step
// starts with what the previous one found; each lab also gives those figures, so a
// learner can enter anywhere.
export const DELIVERY_CASE = Object.freeze([
  { stage: "1 · Understand", key: "case-hand", lab: "finance", id: "mission.delivery", title: "Calculate four orders by hand", why: "You cannot check a program if you do not know the result to expect.", make: "The result of four orders, today and with another limit" },
  { stage: "2 · Calculate", key: "case-all", lab: "python", id: "harbor-pine-delivery", title: "Calculate the 120 orders", why: "Four orders are not the shop. Your program must first find your four results again.", make: "A file that compares five limits" },
  { stage: "3 · Show", key: "case-page", lab: "atlas", id: "atlas.forms-case-delivery", title: "Build the page that helps to choose", why: "Nobody knows how many customers will leave. The owner must be able to try.", make: "A calculator that reads the file of step 2" },
  { stage: "4 · Decide", key: "case-advice", lab: "finance", id: "mission.delivery", part: "recommend", title: "Write your advice", why: "A figure decides nothing. Someone must say what to do, and what could go wrong.", make: "Your recommendation to the owner, in about 200 words" },
].map(Object.freeze));

// "The search question": from three searches by hand to the page itself.
export const SEARCH_CASE = Object.freeze([
  { stage: "1 · Understand", key: "seo-hand", lab: "finance", id: "mission.seo", title: "Calculate three searches by hand", why: "The search shown the most is not always the one that pays.", make: "The visits, the orders and the month when the work is paid back" },
  { stage: "2 · Calculate", key: "seo-all", lab: "python", id: "harbor-pine-search", title: "Read the whole report", why: "Three searches are not the shop. The report has two months and seven pages.", make: "A ranking of the pages, in euros" },
  { stage: "3 · Repair", key: "seo-page", lab: "atlas", id: "atlas.forms-page-search", title: "Repair the page of the shelves", why: "The page is seen 9,000 times a month, and its title says nothing about shelves.", make: "A title, a description and an outline that keep their promise" },
  { stage: "4 · Decide", key: "seo-advice", lab: "finance", id: "mission.seo", part: "recommend", title: "Write your plan", why: "Nobody can promise a place in the results. Say what to do first, and how you will know that it works.", make: "Your recommendation to the owner, in about 200 words" },
  { stage: "5 · Check", key: "seo-proof", lab: "finance", id: "mission.proof", title: "Ten months later: did the work pay?", why: "The clicks are much higher, and the agency takes all the credit. The season helped too.", make: "The part that comes from the work, and your answer to the agency" },
  { stage: "6 · Protect", key: "seo-move", lab: "python", id: "harbor-pine-move", title: "Move the site without losing its visitors", why: "The shop changes its site. Each old address that leads nowhere loses the visits that you worked for.", make: "The list of the redirects, and the pages that a person must decide" },
].map(Object.freeze));

// "The report of every Monday": once by hand, the message, then the program.
export const MONDAY_CASE = Object.freeze([
  { stage: "1 · Do it by hand", key: "monday-hand", lab: "finance", id: "mission.monday", title: "Make the report in a spreadsheet", why: "The dashboard says that revenue has doubled. You have the raw export, and an hour.", make: "Three clean sheets, and the order that made the week" },
  { stage: "2 · Say it", key: "monday-advice", lab: "finance", id: "mission.monday", part: "recommend", title: "Write to the owner", why: "The owner reads four lines. They decide with them.", make: "A short message, with what you propose" },
  { stage: "3 · Do it once for all", key: "monday-all", lab: "python", id: "harbor-pine-monday", title: "Write the program that makes the report", why: "The same work comes back every Monday. Your program must first find your figures again.", make: "A Python program that writes the report of any week" },
].map(Object.freeze));

// "An open day at the workshop": announce it, name the links, count, then answer.
export const OPENDAY_CASE = Object.freeze([
  { stage: "1 · Announce", key: "openday-page", lab: "atlas", id: "atlas.forms-page-share", title: "Repair the card of the shared link", why: "A customer sends the page to 12,000 people, and the card shows no picture and the wrong date.", make: "The title, the sentence and the picture that people see before they click" },
  { stage: "2 · Follow", key: "openday-links", lab: "atlas", id: "atlas.forms-measure-links", title: "Give each link its name", why: "Without names, all the visits look the same. With names written by hand, one campaign becomes four.", make: "A JavaScript function that writes the links of any campaign" },
  { stage: "3 · Count", key: "openday-count", lab: "finance", id: "mission.openday", title: "Count who came, and what is left", why: "The number of visitors grew by half. A step in the middle got worse.", make: "Four short calculations: channels, people who came, sales, cost" },
  { stage: "4 · Decide", key: "openday-advice", lab: "finance", id: "mission.openday", part: "recommend", title: "Answer the owner", why: "“Let's open every month. Do you agree?”", make: "Your answer, in about 180 words" },
].map(Object.freeze));

// "An advert that loses money": the page, a fair trial, the searches, the answer.
export const ADVERT_CASE = Object.freeze([
  { stage: "1 · Repair", key: "advert-page", lab: "atlas", id: "atlas.forms-page-landing", title: "Repair the page where the advert arrives", why: "2,000 people clicked for a lamp at 15% off. The page says “Welcome”, and 6 of them buy one.", make: "A page that keeps the promise, with one thing to do" },
  { stage: "2 · Compare", key: "advert-trial", lab: "atlas", id: "atlas.forms-measure-split", title: "Show two versions, fairly", why: "The new page looks better. To know, the same person must always see the same version.", make: "A JavaScript function that shares the visitors out" },
  { stage: "3 · Count", key: "advert-count", lab: "finance", id: "mission.advert", title: "Find the clicks that bring money", why: "Even with a better page, the total is close to zero. One search takes what the others bring.", make: "Four short calculations: a lamp, a click, each search, and what the advert really adds" },
  { stage: "4 · Decide", key: "advert-answer", lab: "finance", id: "mission.advert", part: "recommend", title: "Answer the owner", why: "“Adverts do not work for small shops. Shall we stop?”", make: "Your answer, in about 180 words" },
  { stage: "5 · Go further", key: "advert-words", lab: "python", id: "harbor-pine-adverts", title: "Read the small searches, word by word", why: "Two months later, 73 searches of 77 are too small to judge. Their words are not.", make: "A Python program, and the list of the words to block" },
].map(Object.freeze));

function pythonFinished(data, name) {
  const p = data.projects[name], t = PRACTICE_TEMPLATES[p.template];
  return Boolean(t && p.files) && projectState(t, (path) => p.files[path] && headOf(p.files[path]), data.reviews?.[name]?.checked).finished;
}

const LABS = { atlas: "ATLAS", python: "Python", finance: "Finance" };
const TEXT = { passed: "Passed", started: "Started", new: "Not started", loading: "Checking…", error: "Could not be read" };

// data: { atlas, atlasLoaded, atlasError, python, pythonLoaded, pythonError },
// missions: [{ id, status }], where status is the text the Finance lab shows.
export function journeySteps(data, missions, { atlas = true, steps = JOURNEY } = {}) {
  return steps.filter((step) => atlas || step.lab !== "atlas").map((step) => {
    const at = (state, action, text = TEXT[state]) => ({ ...step, labName: LABS[step.lab], state, action, text });
    if (step.lab === "finance") {
      const mission = missions.find((m) => m.id === step.id);
      if (step.part === "recommend") return at(mission?.written ? "passed" : "new", `l-item-${step.id}|recommend`, mission?.written ? "Written" : TEXT.new);
      const status = mission?.status ?? TEXT.new;
      // A case with its own "advice" step: the calculation is over once solved.
      const over = steps.some((s) => s.id === step.id && s.part) ? mission?.solved : mission?.finished;
      return at(over ? "passed" : status === TEXT.new ? "new" : "started", "l-lesson-" + step.id, status);
    }
    const unread = !data[step.lab + "Loaded"] ? "loading" : data[step.lab + "Error"] ? "error" : null;
    if (step.lab === "python") {
      const mine = Object.entries(data.python?.projects ?? {}).filter(([, p]) => p?.template === step.id).map(([name]) => name);
      const finished = mine.find((name) => pythonFinished(data.python, name));
      return at(unread ?? (finished ? "passed" : mine.length ? "started" : "new"), mine.length ? "py-pjopen-" + (finished ?? mine[0]) : "py-pjshow-" + step.id, !unread && finished ? "Finished" : undefined);
    }
    const { htmlAttempts = [], htmlDrafts = [], jsModules = [] } = data.atlas ?? {};
    const forms = step.id.startsWith("atlas.forms-");
    const item = jsModules.flatMap((m) => m.items).find((i) => i.id === step.id);
    const tried = htmlAttempts.filter((a) => a.activityId === step.id);
    const state = item?.passed || tried.some((a) => a.passed) ? "passed" : item?.draftAt || item?.attemptAt || tried.length || htmlDrafts.some((d) => d.id === step.id) ? "started" : "new";
    return at(unread ?? state, (forms ? "atlas-forms-open-" : "atlas-open-") + step.id);
  });
}
