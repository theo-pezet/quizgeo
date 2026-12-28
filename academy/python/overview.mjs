// Lightweight first paint of the Python home overview while the full Python UI
// (and its exercise content) loads with import(). Same structure and actions as
// the real overview, using only the compact catalogue.
import { moduleRows } from "../module-path.mjs";

const KIND = { guided: "Guided", function: "Write a function", program: "Write a program", project: "Project step", questions: "Read and explain", debug: "Repair", tests: "Write tests", regression: "Change safely" };

export function pythonOverviewPreview({ esc, btn, heading, modules, parts, afterFirstLines }) {
  const first = modules[0]?.exercises?.[0] ?? null;
  const starts = parts.map((part) => modules.findIndex((m) => m.id === part.from));
  const links = modules.map((m, i) => `<li><button type="button" data-action="py-goto-${i}"><span>Module ${i}: ${esc(m.title)}</span><span class="tiny muted">0 of ${m.exercises.length} passed</span></button></li>`);
  const pathParts = parts.map((part, n) => `<h4>${esc(part.title)}</h4><ol class="atlas-path">${links.slice(starts[n], starts[n + 1]).join("")}</ol>`).join("");
  const path = `<div class="section panel module-path" id="pyPath"><h2>Your next step</h2>${first ? `<p><strong>${esc(first.title)}</strong><br><span class="tiny muted">Module 0 · new</span></p><div class="actions">${btn("Start", "py-open-" + esc(first.id), true)}</div>${afterFirstLines ? `<p class="tiny muted">Already write a little code? Start at <button type="button" class="link" data-action="py-open-${esc(afterFirstLines.id)}">${esc(afterFirstLines.title)}</button>.</p>` : ""}` : ""}<h3>All modules</h3>${pathParts}</div>`;
  const rows = (m) => m.exercises.map((e) => `<button class="listrow" data-action="py-open-${esc(e.id)}"><span class="grow"><strong>${esc(e.title)}</strong><small>${esc(KIND[e.kind] ?? e.kind ?? "")} · ${esc(e.goal ?? "")}</small></span><span class="status status-new">Not started</span><span aria-hidden="true">></span></button>`).join("");
  const sections = modules.map((m, i) => `<div class="section"><div class="sectionhead"><h2>Module ${i} · ${esc(m.title)}</h2></div><p class="muted">${esc(m.summary ?? "")}</p><p class="tiny muted">${esc(m.recap ?? "")}</p>${moduleRows("py", i, m.exercises.length, rows(m), i === 0)}<button type="button" class="link to-modules" data-action="py-goto-top">All modules</button></div>`).join("");
  return heading("PYTHON WORKSPACE", "Write and run real Python", "Python runs in your browser, on this device. It loads only when you open an exercise (a few seconds the first time).") +
    path + sections +
    `<div class="section"><h2>Reviews</h2><p class="muted">Consolidate a skill with another activity, when you like.</p><div class="actions">${btn("Python reviews", "py-reviews")}</div></div>` +
    `<div class="section"><h2>Projects</h2><p class="muted">Several files, an entry point and your own tests, like on a computer.</p><div class="actions">${btn("Your projects", "py-projects")}</div></div>` +
    `<div class="section"><h2>Your Python work</h2><p class="muted tiny">Saved on this device, separately from your Finance Lab progress.</p><div class="actions">${btn("Export my Python work", "py-backup")}</div></div>`;
}
