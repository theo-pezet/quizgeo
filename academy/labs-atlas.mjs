// ATLAS laboratory adapter for the common laboratory contract (CP-012).
// ATLAS is a local development prototype: its Module 0 work is persisted in
// the dedicated skilltrail-atlas IndexedDB database, its native backup adapter
// is registered for the laboratory registry and ACADEMY GLOBAL BACKUP V2, and
// public activation stays disabled outside the explicit local ?atlas=1 opt-in.

import { defineLab } from "./labs.mjs";
import {
  ATLAS_ACTIVITIES,
  ATLAS_CONTENT_VERSION as CONTENT_VERSION,
  ATLAS_MODULE_0,
  ATLAS_MODULE_1,
  ATLAS_MODULES,
  ATLAS_PROJECT,
  ATLAS_PROJECTS,
  ATLAS_SKILLS,
  ATLAS_WORK_ITEMS,
  atlasSkillIdsForWork,
  atlasWorkItem,
} from "./atlas/content.mjs";
import { getFormsItem } from "./atlas/forms-curriculum.mjs";
import { getAtlasJsCurriculumItem } from "./atlas/js-curriculum.mjs";
import { getAtlasJsDomItem } from "./atlas/js-dom-curriculum.mjs";

export const ATLAS_CONTENT_VERSION = CONTENT_VERSION;

export const ATLAS_BACKUP_ADAPTER = Object.freeze({
  section: "atlas",
  nativeFormat: "skilltrail.atlas.backup",
  versions: Object.freeze([1, 2]),
  currentVersion: 2,
  engine: "IndexedDB",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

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
  const lesson = id.replace(/^(?:forms|lesson):/, "");
  const item = atlasWorkItem(id) ?? getFormsItem(lesson) ?? getAtlasJsCurriculumItem(lesson) ?? getAtlasJsDomItem(lesson);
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
      change: (el) => atlasUI.change?.(el),
      keydown: (event) => atlasUI.keydown(event),
      passport: () => atlasUI.passport() ?? "",
      describeSessionSlot: describeAtlasSessionSlot,
    },
    progress: atlasProgress,
    // Native ATLAS backup (skilltrail.atlas.backup v1) is implemented in the
    // ATLAS UI with its own IndexedDB engine. Global backup v1 stays unchanged
    // without ATLAS; global backup v2 embeds this native section through the
    // registered adapter when ATLAS is available (local ?atlas=1 opt-in only).
    backup: ATLAS_BACKUP_ADAPTER,
  });
}

export { ATLAS_ACTIVITIES, ATLAS_MODULE_0, ATLAS_MODULE_1, ATLAS_PROJECT, ATLAS_PROJECTS };
