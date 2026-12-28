// The planned labs have no lab of their own, but part of their work is already
// taught in the open ones. Titles are checked in already-here.test.mjs.
import { PY_MODULE_CATALOG as MODULES } from "./python/content/catalog.mjs";

const item = (title, lab, action) => Object.freeze({ title, lab, action });
const mission = (id, title) => item(title, "Finance", "l-lesson-" + id);
const web = (id, title) => item(title, "ATLAS", "atlas-forms-open-atlas.forms-" + id);
// By its name, not its place: a new module must not move the link.
const pythonModule = (id) => {
  const i = MODULES.findIndex((m) => m.id === id);
  return item(MODULES[i].title, "Python", "learn-module-python-" + i);
};
const python = (id, title) => item(title, "Python", "py-open-" + id);

export const ALREADY_HERE = Object.freeze({
  "seo-geo": Object.freeze([
    mission("mission.seo", "Mission: The SEO plan"),
    mission("mission.proof", "Mission: Did the work pay?"),
    mission("mission.answers", "Mission: Do AI assistants recommend us?"),
    python("py9.llm-named", "Who is in the answers?"),
    python("py9.intent", "What do these people want?"),
    python("py9.rivals", "Two pages, one search"),
    python("py9.links-in", "They recommend a page that is gone"),
    python("py9.robots", "The lamps have disappeared from Google"),
    python("py9.moved", "The shop has moved three times"),
    web("page-search", "The page in a list of results"),
    web("page-guide", "A good guide that nobody opens"),
    web("page-data", "The price that nobody changed"),
  ]),
  "paid-acquisition": Object.freeze([
    item("Marketing Experimentation", "Finance", "l-chapter-experimentation"),
    mission("mission.exp", "Mission: Experimentation Review"),
    mission("mission.claims", "Mission: Who made the sale?"),
    mission("mission.advert", "Mission: Should we pay for these clicks?"),
    mission("acq.creators", "Pay a creator for a video?"),
    mission("acq.bidding", "Let the machine set the bids"),
    mission("acq.copy", "Write words that sell, and that are true"),
    mission("acq.leads", "Sell to companies: from a contact to a contract"),
    web("page-landing", "The page where the advert arrives"),
    web("measure-links", "One campaign, four names"),
    python("py8.last-visit", "Which link came just before the sale?"),
  ]),
  "marketing-strategy": Object.freeze([
    mission("acq.reach", "Be known by people who do not buy today"),
    mission("acq.resale", "Sell through somebody else: a marketplace, a reseller"),
    mission("exec.position", "What will people remember about you?"),
    item("Customer Economics", "Finance", "l-chapter-customer"),
    mission("stat.interviews", "Talk to ten customers"),
    mission("cust.referrals", "Customers who bring customers"),
    mission("exec.launch", "Launch a new product"),
    mission("cust.trial", "Free first: a trial, or a free version"),
    mission("cust.inbox", "The e-mails that nobody sees"),
    mission("exec.incident", "The day the site falls"),
    mission("bud.balance", "What the shop owns, and what it owes"),
    mission("exec.flow", "The work that waits"),
    mission("acq.local", "Found by the people next door"),
    mission("fin.pricing", "Which price do we ask?"),
    mission("acq.social", "Publish without paying for adverts"),
    mission("acq.images", "Whose picture is it?"),
    mission("cust.returns", "The parcels that come back"),
    mission("cust.help", "When customers write to you"),
    mission("ana.tools", "Three tools, three numbers"),
    mission("mission.quiet", "Mission: Should we win back quiet customers?"),
    mission("mission.price", "Mission: Should the lamp cost more?"),
    mission("mission.delivery", "Mission: The delivery question"),
    mission("ana.rfm", "RFM segmentation"),
    python("py8.cohorts", "Do the customers of January come back?"),
  ]),
  "ai-engineering": Object.freeze([
    python("py9.llm-examples", "Show it, do not only explain it"),
    python("py9.srv-online", "The site goes online"),
    python("py9.srv-react", "A page in React and TypeScript"),
    mission("stat.alarm", "The alarm that is usually wrong"),
    mission("mission.drafts", "Mission: Can the assistant write our product pages?"),
    pythonModule("language-model-steps"),
    pythonModule("towards-ai-engineering"),
  ]),
  "cmo-leadership": Object.freeze([
    mission("exec.market", "How large is this market?"),
    item("Budgeting & Forecasting", "Finance", "l-chapter-budgeting"),
    mission("bud.finance-words", "The words of the finance team: EBITDA, depreciation, working capital"),
    mission("exec.agency", "Work with an agency: the brief, the price, the way out"),
    mission("exec.hiring", "Hire someone: the need, the cost, a fair choice"),
    mission("exec.benchmark", "Compare yourself with the others: benchmarks and market share"),
    mission("mission.qbr", "Mission: Quarterly Marketing Budget Review"),
    mission("mission.quarter", "Mission: Run a quarter"),
    mission("mission.openday", "Mission: The open day"),
  ]),
});

export const alreadyHere = (labId, { atlas = false } = {}) => (ALREADY_HERE[labId] ?? []).filter((x) => atlas || x.lab !== "ATLAS");
