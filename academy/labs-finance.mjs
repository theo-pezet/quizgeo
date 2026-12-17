// Finance & Analytics lab adapter for the common laboratory contract
// (CP-012). The legacy CAC workspace still renders through the shell-provided
// port; chapters, lessons, reviews and passport rows live in lessons-ui.mjs.
// This module only describes the lab and translates shared contract calls.

import { defineLab } from "./labs.mjs";
import { CHAPTERS, LESSONS, itemOf, lessonById, lessonSkills } from "./content/index.mjs";
import { CONTENT_VERSION } from "./progress.mjs";
import { skills as FINANCE_SKILLS } from "./skills.mjs";
import { POLICY } from "./evidence.mjs";

export const FINANCE_BACKUP_ADAPTER = Object.freeze({
  section: "finance",
  nativeFormat: "skilltrail.academy.backup",
  versions: Object.freeze([1]),
  engine: "localStorage",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

// Human-readable labels for restored open activities. Finance owns its slot
// vocabulary ("train", "pro", lesson items "ex:<lesson>/<item>" and review
// items "rv:<lesson>/<item>@<skill>"), so different activities never collapse
// into the same generic "Deep work" label (UX-001).
export function describeFinanceSessionSlot(slot) {
  if (typeof slot !== "string") return null;
  if (slot === "train") return "Training";
  if (slot === "pro") return "Deep work";
  const lesson = /^ex:([^/]+)\/([^/]+)$/.exec(slot);
  if (lesson) {
    const [, lessonId, itemId] = lesson;
    const l = lessonById[lessonId];
    if (!l) return null;
    const item = itemOf(lessonId, itemId);
    return l.title + (item?.title ? " · " + item.title : "");
  }
  const review = /^rv:([^/]+)\/([^@]+)@(.+)$/.exec(slot);
  if (review) {
    const [, lessonId, itemId] = review;
    const l = lessonById[lessonId];
    if (!l) return null;
    const item = itemOf(lessonId, itemId);
    return "Review · " + l.title + (item?.title ? " · " + item.title : "");
  }
  return null;
}

// Pure progress summary over the native Finance state (facts, not verdicts).
export function financeProgress(state = {}) {
  const attempts = Array.isArray(state?.attempts) ? state.attempts : [];
  const activities = new Set(attempts.map((a) => (a.lessonId ? `${a.lessonId}/${a.itemId ?? ""}` : a.mode ?? "workspace")));
  return {
    attempts: attempts.length,
    completedActivities: activities.size,
    helpEvents: Array.isArray(state?.helpEvents) ? state.helpEvents.length : 0,
    notes: Array.isArray(state?.notes) ? state.notes.length : 0,
    games: Array.isArray(state?.games) ? state.games.length : 0,
  };
}

export function financePassportHtml(lessonsUI) {
  return `<div class="section panel"><h2>Finance & Analytics</h2><p class="muted tiny">Each row is one skill: recall (knows it), apply (computes it), interpret (explains it). It shows the best evidence so far. “Retained over time” needs two correct answers on your own, on different cases, at least ${POLICY.durable.minDaysApart} days apart. Practice results are a record of your exercises, not a professional certification.</p><div class="tablewrap"><table class="table"><thead><tr><th>Skill</th><th>Best evidence</th><th>Correct / attempted</th><th>On your own</th></tr></thead><tbody>
 ${lessonsUI.passportRows()}</tbody></table></div><p class="muted tiny">Evidence policy v${POLICY.version}</p></div>`;
}

export function createFinanceLabDefinition({ lessonsUI, renderWorkspace }) {
  if (!lessonsUI || typeof lessonsUI.render !== "function") throw Error("Finance lab requires a lessons UI adapter.");
  if (typeof renderWorkspace !== "function") throw Error("Finance lab requires a workspace renderer.");
  return defineLab({
    id: "finance",
    name: "Finance & Analytics",
    description: "Profitability, acquisition economics, statistics",
    icon: "chart",
    status: "available",
    content: {
      version: CONTENT_VERSION,
      modules: () =>
        CHAPTERS.map((chapter) => ({
          id: chapter.id,
          title: chapter.title,
          summary: chapter.summary,
          availableLessons: chapter.lessons.length,
          plannedLessons: chapter.planned?.length ?? 0,
        })),
      activities: () =>
        LESSONS.map((lesson) => ({
          id: lesson.id,
          moduleId: lesson.chapter,
          title: lesson.title,
          kind: lesson.kind ?? "lesson",
          skills: lessonSkills(lesson),
        })),
      skills: () => Object.keys(FINANCE_SKILLS),
    },
    navigation: {
      homePage: "finance",
      matchesPage: (page) =>
        page === "finance" ||
        page === "workspace" ||
        page === "review" ||
        page.startsWith("review-item:") ||
        page.startsWith("chapter:") ||
        page.startsWith("lesson:"),
      ownsAction: (action) => typeof action === "string" && action.startsWith("l-"),
    },
    ui: {
      render: (page) => (page === "workspace" ? renderWorkspace() : lessonsUI.render(page)),
      activeNav: (page) => (page === "review" || page.startsWith("review-item:") ? "review" : "lab"),
      crumb: (page) => (page === "workspace" ? "Finance & Analytics · CAC" : lessonsUI.crumb(page) ?? "Finance & Analytics"),
      click: (action) => lessonsUI.click(action),
      input: (el) => lessonsUI.input(el),
      keydown: (event) => lessonsUI.keydown(event),
      focusin: (el) => lessonsUI.focusin(el),
      handlesSubmit: (form) => ["item", "missionNote", "quarterMonth", "quarterDebrief"].includes(form?.id),
      submit: (form) => lessonsUI.submit(form),
      passport: () => financePassportHtml(lessonsUI),
      reviewBanner: () => lessonsUI.reviewBanner(),
      describeSessionSlot: describeFinanceSessionSlot,
    },
    progress: financeProgress,
    backup: FINANCE_BACKUP_ADAPTER,
  });
}
