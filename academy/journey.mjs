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

const LABS = { atlas: "ATLAS", python: "Python", finance: "Finance" };
const TEXT = { passed: "Passed", started: "Started", new: "Not started", loading: "Checking…", error: "Could not be read" };

// data: { atlas, atlasLoaded, atlasError, python, pythonLoaded, pythonError },
// missions: [{ id, status }], where status is the text the Finance lab shows.
export function journeySteps(data, missions, { atlas = true } = {}) {
  return JOURNEY.filter((step) => atlas || step.lab !== "atlas").map((step) => {
    const at = (state, action, text = TEXT[state]) => ({ ...step, labName: LABS[step.lab], state, action, text });
    if (step.lab === "finance") {
      const status = missions.find((m) => m.id === step.id)?.status ?? TEXT.new;
      return at(status === TEXT.new ? "new" : "started", "l-lesson-" + step.id, status);
    }
    const unread = !data[step.lab + "Loaded"] ? "loading" : data[step.lab + "Error"] ? "error" : null;
    if (step.lab === "python") {
      const mine = Object.entries(data.python?.projects ?? {}).filter(([, p]) => p?.template === step.id).map(([name]) => name);
      // The lab does not record whether a project is finished, so neither do we.
      return at(unread ?? (mine.length ? "started" : "new"), mine.length ? "py-pjopen-" + mine[0] : "py-projects");
    }
    const { htmlAttempts = [], htmlDrafts = [], jsModules = [] } = data.atlas ?? {};
    const forms = step.id.startsWith("atlas.forms-");
    const item = jsModules.flatMap((m) => m.items).find((i) => i.id === step.id);
    const tried = htmlAttempts.filter((a) => a.activityId === step.id);
    const state = item?.passed || tried.some((a) => a.passed) ? "passed" : item?.draftAt || item?.attemptAt || tried.length || htmlDrafts.some((d) => d.id === step.id) ? "started" : "new";
    return at(unread ?? state, (forms ? "atlas-forms-open-" : "atlas-open-") + step.id);
  });
}
