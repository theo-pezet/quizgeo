// Common laboratory contract and registry (CP-012).
//
// A lab is a plain descriptor, not a plugin framework: no remote loading, no
// inherited base class and no identical internal data model. Metadata and
// common contributions are declared here; lab-specific behaviour stays in the
// lab's own module. Available labs expose content metadata, navigation rules
// and optional capabilities. Planned labs are metadata-only entries.
//
// Read LABS.md for the full contract, integration examples and storage
// strategy (CP-013).

export const LAB_CONTRACT_VERSION = 1;
export const LAB_STATUSES = Object.freeze(["available", "planned"]);

const ID_RE = /^[a-z][a-z0-9-]{1,39}$/;
const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const nonEmpty = (x) => typeof x === "string" && x.trim().length > 0;
const assertFunction = (value, label) => {
  if (typeof value !== "function") throw Error("Lab contract: " + label + " must be a function.");
};
const freezeRecord = (value) => (isRecord(value) ? Object.freeze({ ...value }) : value);

// Planned entries describe existing roadmap placeholders shown as "Planned" in
// the shell. They have no content, route or activity and never pretend to work.
export const PLANNED_LABS = Object.freeze([
  Object.freeze({ id: "seo-geo", name: "SEO & GEO", description: "Organic acquisition and visibility", icon: "search", status: "planned" }),
  Object.freeze({ id: "paid-acquisition", name: "Paid Acquisition", description: "Campaign economics and experiments", icon: "mission", status: "planned" }),
  Object.freeze({ id: "marketing-strategy", name: "Marketing Strategy", description: "Positioning, segmentation and growth", icon: "route", status: "planned" }),
  Object.freeze({ id: "web-development", name: "Web Development", description: "Build and ship real projects", icon: "code", status: "planned" }),
  Object.freeze({ id: "ai-engineering", name: "AI Engineering", description: "AI workflows and evaluation", icon: "ai", status: "planned" }),
  Object.freeze({ id: "cmo-leadership", name: "CMO Leadership", description: "Budget, teams and executive decisions", icon: "skill", status: "planned" }),
]);

export function validateBackupAdapter(backup, label = "backup") {
  if (!isRecord(backup)) throw Error("Lab contract: " + label + " must be an object.");
  if (!nonEmpty(backup.section) || !ID_RE.test(backup.section)) throw Error("Lab contract: " + label + ".section must be a stable slug.");
  if (!nonEmpty(backup.nativeFormat)) throw Error("Lab contract: " + label + ".nativeFormat must be a non-empty string.");
  if (!Array.isArray(backup.versions) || !backup.versions.length || !backup.versions.every((v) => Number.isInteger(v) && v >= 1))
    throw Error("Lab contract: " + label + ".versions must be a non-empty list of positive integers.");
  if (!nonEmpty(backup.engine)) throw Error("Lab contract: " + label + ".engine must name the storage engine.");
  if (backup.capabilities !== undefined && (!Array.isArray(backup.capabilities) || !backup.capabilities.every(nonEmpty)))
    throw Error("Lab contract: " + label + ".capabilities must be a list of strings.");
  return Object.freeze({
    ...backup,
    versions: Object.freeze([...backup.versions]),
    ...(backup.capabilities ? { capabilities: Object.freeze([...backup.capabilities]) } : {}),
  });
}

export function defineLab(definition) {
  if (!isRecord(definition)) throw Error("Lab contract: definition must be an object.");
  const lab = definition;
  if (!nonEmpty(lab.id) || !ID_RE.test(lab.id)) throw Error("Lab contract: id must be a stable lowercase slug (2-40 characters).");
  for (const field of ["name", "description", "icon"]) {
    if (!nonEmpty(lab[field])) throw Error(`Lab contract: ${lab.id}.${field} must be a non-empty string.`);
  }
  if (!LAB_STATUSES.includes(lab.status)) throw Error(`Lab contract: ${lab.id}.status must be "available" or "planned".`);

  if (lab.status === "planned") {
    return Object.freeze({ ...lab });
  }

  if (!isRecord(lab.content)) throw Error(`Lab contract: ${lab.id}.content is required for an available lab.`);
  if (!Number.isInteger(lab.content.version) || lab.content.version < 1) throw Error(`Lab contract: ${lab.id}.content.version must be a positive integer.`);
  for (const field of ["modules", "activities", "skills"]) assertFunction(lab.content[field], `${lab.id}.content.${field}`);

  if (!isRecord(lab.navigation)) throw Error(`Lab contract: ${lab.id}.navigation is required for an available lab.`);
  if (!nonEmpty(lab.navigation.homePage)) throw Error(`Lab contract: ${lab.id}.navigation.homePage must be a non-empty string.`);
  for (const field of ["matchesPage", "ownsAction"]) assertFunction(lab.navigation[field], `${lab.id}.navigation.${field}`);

  if (!isRecord(lab.ui)) throw Error(`Lab contract: ${lab.id}.ui is required for an available lab.`);
  assertFunction(lab.ui.render, `${lab.id}.ui.render`);
  for (const field of ["click", "activeNav", "crumb", "input", "change", "keydown", "focusin", "handlesSubmit", "submit", "passport", "describeSessionSlot", "reviewBanner"]) {
    if (lab.ui[field] !== undefined) assertFunction(lab.ui[field], `${lab.id}.ui.${field}`);
  }

  if (lab.progress !== undefined) assertFunction(lab.progress, `${lab.id}.progress`);
  const backup = lab.backup !== undefined ? validateBackupAdapter(lab.backup, `${lab.id}.backup`) : undefined;

  return Object.freeze({
    ...lab,
    content: Object.freeze({ ...lab.content }),
    navigation: Object.freeze({ ...lab.navigation }),
    ui: Object.freeze({ ...lab.ui }),
    ...(lab.progress !== undefined ? { progress: lab.progress } : {}),
    ...(backup !== undefined ? { backup } : {}),
  });
}

/**
 * Build a validated registry. The shell only talks to this object: it adds
 * labs by registering a descriptor, not by adding branches to the shell.
 */
export function createLabRegistry(definitions = []) {
  if (!Array.isArray(definitions)) throw Error("Lab registry: definitions must be an array.");
  const all = definitions.map(defineLab);
  const byId = new Map();
  const homePages = new Map();
  const backupSections = new Map();
  for (const lab of all) {
    if (byId.has(lab.id)) throw Error("Lab registry: duplicate lab id " + lab.id);
    byId.set(lab.id, lab);
    if (lab.status === "available") {
      if (homePages.has(lab.navigation.homePage)) throw Error("Lab registry: duplicate home page " + lab.navigation.homePage);
      homePages.set(lab.navigation.homePage, lab.id);
      if (lab.backup) {
        if (backupSections.has(lab.backup.section))
          throw Error(`Lab registry: duplicate backup section ${lab.backup.section} claimed by ${backupSections.get(lab.backup.section)} and ${lab.id}`);
        backupSections.set(lab.backup.section, lab.id);
      }
    }
  }
  const available = all.filter((lab) => lab.status === "available");
  const planned = all.filter((lab) => lab.status === "planned");

  // A page, action or form has exactly one owner. Registration order is only
  // an ordering rule, never a tie-breaker: overlapping claims fail loudly.
  const singleOwner = (predicate, label, value) => {
    const owners = available.filter(predicate);
    if (owners.length > 1)
      throw Error(`Lab registry: ${label} ${JSON.stringify(value)} claimed by multiple labs: ${owners.map((lab) => lab.id).join(", ")}`);
    return owners[0] ?? null;
  };

  const registry = {
    contractVersion: LAB_CONTRACT_VERSION,
    all: () => [...all],
    available: () => [...available],
    planned: () => [...planned],
    get: (id) => byId.get(id) ?? null,
    at: (index) => all[index] ?? null,
    indexOf: (id) => all.findIndex((lab) => lab.id === id),

    // Page resolution: the unique available lab whose navigation claims the
    // page and whose UI renders it. The shell does not inspect lab identities.
    page(pageName) {
      const lab = singleOwner((item) => item.navigation.matchesPage(pageName), "page", pageName);
      if (!lab) return null;
      const html = lab.ui.render(pageName);
      if (html === null || html === undefined) return null;
      return {
        lab,
        html,
        activeNav: typeof lab.ui.activeNav === "function" ? lab.ui.activeNav(pageName) : "lab",
        crumb: typeof lab.ui.crumb === "function" ? lab.ui.crumb(pageName) : lab.name,
      };
    },

    actionOwner(action) {
      return singleOwner((lab) => lab.navigation.ownsAction(action), "action", action);
    },

    click(action) {
      const lab = registry.actionOwner(action);
      if (!lab) return false;
      if (typeof lab.ui.click !== "function") throw Error(`Lab ${lab.id} claims action ${action} but has no ui.click.`);
      lab.ui.click(action);
      return true;
    },

    dispatchInput(el) {
      for (const lab of available) lab.ui.input?.(el);
    },

    dispatchChange(el) {
      for (const lab of available) lab.ui.change?.(el);
    },

    dispatchKeydown(event) {
      for (const lab of available) lab.ui.keydown?.(event);
    },

    dispatchFocusin(el) {
      for (const lab of available) lab.ui.focusin?.(el);
    },

    submit(form) {
      const lab = singleOwner(
        (item) => typeof item.ui.handlesSubmit === "function" && item.ui.handlesSubmit(form),
        "form",
        form?.id ?? "",
      );
      if (!lab) return false;
      if (typeof lab.ui.submit !== "function") throw Error(`Lab ${lab.id} claims a form but has no ui.submit.`);
      lab.ui.submit(form);
      return true;
    },

    passportSections() {
      return available
        .filter((lab) => typeof lab.ui.passport === "function")
        .map((lab) => ({ lab, html: lab.ui.passport() }))
        .filter((entry) => Boolean(entry.html));
    },

    reviewBanners() {
      return available
        .filter((lab) => typeof lab.ui.reviewBanner === "function")
        .map((lab) => ({ lab, html: lab.ui.reviewBanner() }))
        .filter((entry) => Boolean(entry.html));
    },

    describeSessionSlot(slot) {
      for (const lab of available) {
        if (typeof lab.ui.describeSessionSlot !== "function") continue;
        const label = lab.ui.describeSessionSlot(slot);
        if (typeof label === "string" && label.length) return label;
      }
      return String(slot);
    },

    describeSessionSlots(slots = []) {
      return (slots ?? []).map((slot) => registry.describeSessionSlot(slot));
    },

    progressFor(id, data) {
      const lab = registry.get(id);
      if (!lab || lab.status !== "available" || typeof lab.progress !== "function") return null;
      return lab.progress(data);
    },

    backupAdapters() {
      return available.filter((lab) => lab.backup).map((lab) => ({ labId: lab.id, ...lab.backup }));
    },
  };
  return Object.freeze(registry);
}
