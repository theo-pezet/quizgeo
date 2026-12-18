// ATLAS laboratory adapter for the common laboratory contract (CP-012).
// ATLAS is a foundation prototype on this branch: the UI keeps its Module 0
// work in memory only and the descriptor intentionally declares no active
// backup adapter yet. The proposed native contract lives in atlas/contract.mjs
// and in ATLAS-ARCHITECTURE.md; public activation stays blocked until that
// recovery contract is approved and tested.

import { defineLab } from "./labs.mjs";
import {
  ATLAS_ACTIVITIES,
  ATLAS_CONTENT_VERSION as CONTENT_VERSION,
  ATLAS_MODULE_0,
  ATLAS_MODULES,
  ATLAS_PROJECT,
  ATLAS_SKILLS,
  ATLAS_WORK_ITEMS,
  atlasSkillIdsForWork,
  atlasWorkItem,
} from "./atlas/content.mjs";

export const ATLAS_CONTENT_VERSION = CONTENT_VERSION;

// Pure progress summary over the proposed native ATP state shape (or any
// object with the same attempts/helpEvents/drafts fields). It reads facts only.
export function atlasProgress(data = {}) {
  const attempts = Array.isArray(data?.attempts) ? data.attempts : [];
  const helpEvents = Array.isArray(data?.helpEvents) ? data.helpEvents : [];
  const drafts = data?.drafts && typeof data.drafts === "object" ? data.drafts : {};
  const passed = new Set(attempts.filter((a) => a?.passed && a.activityId).map((a) => a.activityId));
  return {
    attempts: attempts.length,
    completedActivities: passed.size,
    helpEvents: helpEvents.length,
    drafts: Object.keys(drafts).length,
  };
}

export function describeAtlasSessionSlot(slot) {
  if (typeof slot !== "string") return null;
  if (slot === "atlas") return "ATLAS";
  const id = slot.startsWith("atlas:work:") ? slot.slice("atlas:work:".length) : slot.startsWith("atlas:") ? slot.slice("atlas:".length) : "";
  if (!id) return null;
  const item = atlasWorkItem(id);
  return item ? "ATLAS · " + item.title : null;
}

export function createAtlasLabDefinition({ atlasUI }) {
  if (!atlasUI || typeof atlasUI.render !== "function" || typeof atlasUI.click !== "function")
    throw Error("ATLAS lab requires an ATLAS UI adapter.");
  return defineLab({
    id: "atlas",
    name: "ATLAS",
    description: "Build real web interfaces with HTML, CSS and the browser",
    icon: "code",
    status: "available",
    content: {
      version: ATLAS_CONTENT_VERSION,
      modules: () =>
        ATLAS_MODULES.map((module) => ({
          id: module.id,
          title: module.title,
          summary: module.summary,
          availableActivities: module.activityIds.length,
          projectId: module.projectId,
        })),
      activities: () =>
        ATLAS_WORK_ITEMS.map((item) => ({
          id: item.id,
          moduleId: item.moduleId,
          title: item.title,
          version: item.version,
          kind: item.kind,
          skills: atlasSkillIdsForWork(item),
        })),
      skills: () => Object.keys(ATLAS_SKILLS),
    },
    navigation: {
      homePage: "atlas",
      matchesPage: (page) => page === "atlas" || page.startsWith("atlas:"),
      ownsAction: (action) => typeof action === "string" && action.startsWith("atlas-"),
    },
    ui: {
      render: (page) => atlasUI.render(page),
      activeNav: () => "lab",
      crumb: (page) => atlasUI.crumb(page),
      click: (action) => atlasUI.click(action),
      input: (el) => atlasUI.input(el),
      keydown: (event) => atlasUI.keydown(event),
      passport: () => atlasUI.passport() ?? "",
      describeSessionSlot: describeAtlasSessionSlot,
    },
    progress: atlasProgress,
    // Intentionally no `backup` descriptor in this foundation slice: ATLAS is
    // not part of Backup yet. See atlas/contract.mjs for the proposed native
    // format and ATLAS-ARCHITECTURE.md for the activation gate.
  });
}

export { ATLAS_ACTIVITIES, ATLAS_MODULE_0, ATLAS_PROJECT };
