// ATLAS foundation UI: Module 0 local prototype. All work state lives in this
// tab's memory only; nothing is written to localStorage/IndexedDB, nothing is
// sent to a server and the lab is not part of the global Backup.

import { ATLAS_ACTIVITIES, ATLAS_PROJECT, ATLAS_SKILLS, ATLAS_WORK_ITEMS, ATLAS_ROADMAP, ATLAS_MODULE_0, atlasWorkItem } from "./content.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";
import { renderPreviewDocument } from "./render.mjs";
import { evaluateAtlasWork } from "./evaluate.mjs";
import {
  ATLAS_EVIDENCE_POLICY,
  classifyAttempt,
  createAtlasAttempt,
  createAtlasHelpEvent,
  outcomeLabel,
} from "./contract.mjs";

let idCounter = 0;
function newId(prefix) {
  try {
    if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  } catch {}
  idCounter++;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

export function createAtlasUI(ctx) {
  if (!ctx || typeof ctx.esc !== "function" || typeof ctx.btn !== "function" || typeof ctx.heading !== "function" || typeof ctx.go !== "function")
    throw Error("ATLAS UI requires esc, btn, heading and go helpers.");
  const esc = ctx.esc;
  const btn = ctx.btn;
  const heading = ctx.heading;
  const go = ctx.go;

  const state = {
    activityId: null,
    drafts: {}, // activityId -> { html, css }
    hints: {}, // activityId -> number shown
    results: {}, // activityId -> { result, attempt }
    helpEvents: [], // in-memory synthetic session events only
    attempts: [], // in-memory synthetic session attempts only
    note: "",
  };

  function ensureDraft(id) {
    const work = atlasWorkItem(id);
    if (!work) return null;
    if (!state.drafts[id]) state.drafts[id] = { html: work.starterHtml, css: work.starterCss };
    return state.drafts[id];
  }

  function currentWork() {
    return atlasWorkItem(state.activityId);
  }

  function latestAttempt(id) {
    for (let i = state.attempts.length - 1; i >= 0; i--) {
      if (state.attempts[i].activityId === id) return state.attempts[i];
    }
    return null;
  }

  function statusLabel(id) {
    const latest = latestAttempt(id);
    return latest ? outcomeLabel(latest.outcome) : "Not checked";
  }

  function renderHome() {
    const rows = ATLAS_WORK_ITEMS.map((item) => {
      const latest = latestAttempt(item.id);
      const status = latest ? outcomeLabel(latest.outcome) : "Not checked";
      const badge = item.kind === "project" ? "PROJECT" : "ACTIVITY";
      return `<button class="listrow atlas-row" type="button" data-action="atlas-open-${esc(item.id)}"><span class="labicon" aria-hidden="true">›</span><span class="grow"><strong>${esc(item.title)}</strong><small>${esc(item.summary)}</small></span><span class="status">${badge} · ${esc(status)}</span></button>`;
    }).join("");
    const roadmap = ATLAS_ROADMAP.map((area) => `<li>${esc(area.title)} <span class="tag">${esc(area.status)}</span></li>`).join("");
    const skills = Object.entries(ATLAS_SKILLS).map(([id, label]) => `<li><code>${esc(id)}</code> — ${esc(label)}</li>`).join("");
    const sessionCount = new Set(state.attempts.filter((a) => a.passed).map((a) => a.activityId)).size;
    return (
      heading(
        "ATLAS · WEB DEVELOPMENT",
        "Build pages you can explain",
        "ATLAS is the future web development laboratory: build real interfaces, inspect your code, find your errors and complete professional projects. The mobile app teaches the concepts; Academy lets you apply them.",
      ) +
      `<div class="notice" id="atlasPrototypeNotice" role="status"><strong>Foundation prototype — local only.</strong> This Module 0 prototype is usable in this tab, but its work is kept in memory only: reloading the page clears it, it is not saved, and ATLAS is not included in Backup or the global passport. Public activation stays blocked until ATLAS has an approved and tested recovery contract.</div>` +
      `<div class="section"><div class="sectionhead"><h2>${esc(ATLAS_MODULE_0.title)}</h2><span class="tag">Foundation slice</span></div><p class="muted">${esc(ATLAS_MODULE_0.summary)}</p><div class="rows">${rows}</div><p class="tiny muted" id="atlasSessionSummary">Session progress (not persisted): ${sessionCount} of ${ATLAS_WORK_ITEMS.length} work items checked successfully in this tab.</p></div>` +
      `<div class="section grid2"><div class="panel" id="atlasIndependenceNote"><h2>How checks and help work</h2><p class="muted tiny">Checks are deterministic: they inspect the HTML structure and CSS declarations, never the visual beauty of a design or the quality of an open-ended recommendation.</p><p class="tiny">Every work item has three progressive hints. Opening any hint before a check records help: a successful check then counts as <strong>${esc(ATLAS_EVIDENCE_POLICY.withHelp)}</strong>. A successful check without any hint counts as <strong>${esc(ATLAS_EVIDENCE_POLICY.independent)}</strong>. Results in this prototype are session-only and are not durable evidence.</p></div><div class="panel"><h2>ATLAS roadmap</h2><ul class="tiny">${roadmap}</ul></div></div>` +
      `<div class="section panel"><h2>Module 0 skills</h2><ul class="tiny">${skills}</ul><p class="tiny muted">Skills use the common format <code>domain.concept.apply</code>; the future evaluation policy reference is <code>${esc(ATLAS_EVIDENCE_POLICY.id)}</code>.</p></div>`
    );
  }

  function feedbackHtml(item, id) {
    const stored = state.results[id];
    if (!stored) {
      return `<p class="muted tiny" id="atlasResultSummary">No check has been run for this version yet. Update the preview to see the safe rendering, then run <strong>Check my work</strong>.</p>`;
    }
    const { result, attempt } = stored;
    const outcome = outcomeLabel(attempt.outcome);
    const helpCount = attempt.helpEventIds.length;
    const list = result.checks
      .map((c) => `<li class="${c.ok ? "pass" : "fail"}"><strong>${esc(c.label)}</strong>${c.ok ? "" : " — " + esc(c.message)}</li>`)
      .join("");
    const diagnostics = result.diagnostics.length
      ? `<div class="notice" id="atlasDiagnostics"><strong>Diagnostics</strong><ul class="tiny">${result.diagnostics.map((d) => `<li>${esc(d.message)}</li>`).join("")}</ul></div>`
      : "";
    let helpText;
    if (attempt.outcome === "independent") {
      helpText = `No hint was opened for this activity before this check: this attempt is recorded as <strong>${esc(outcome)}</strong>.`;
    } else if (attempt.outcome === "with-help") {
      helpText = `${helpCount} hint${helpCount === 1 ? "" : "s"} opened before this check: this attempt counts as <strong>${esc(outcome)}</strong>, not independent success.`;
    } else {
      helpText = "Not all deterministic checks passed yet. Open a hint if you need one; any hint marks the next successful check as solved with guidance.";
    }
    const outcomeTag = attempt.outcome === "independent" ? "Solved on your own" : attempt.outcome === "with-help" ? "Solved with guidance" : "Not yet complete";
    return `<p class="tag" id="atlasOutcomeTag">${esc(outcomeTag)}</p><p class="tiny" id="atlasResultSummary"><strong>${result.passed} / ${result.total} deterministic checks passed.</strong> ${helpText}</p><p class="tiny muted">Evidence reference (session only): <code>${esc(attempt.evaluationRef)}</code> · attempt <code>${esc(attempt.id)}</code></p><ul class="pytests" id="atlasChecks">${list}</ul>${diagnostics}`;
  }

  function renderWork(id) {
    const item = atlasWorkItem(id);
    if (!item) return renderHome();
    state.activityId = id;
    const draft = ensureDraft(id);
    const preview = renderPreviewDocument({ html: draft.html, css: draft.css });
    const shown = state.hints[id] ?? 0;
    const hints = item.hints ?? [];
    const hintItems = hints
      .slice(0, shown)
      .map((hint, index) => `<p class="tiny" id="atlasHint${index + 1}"><strong>Hint ${index + 1}</strong> — ${esc(hint)}</p>`)
      .join("");
    const tasks = item.tasks.map((task) => `<li>${esc(task)}</li>`).join("");
    const skillIds = item.skills ?? [item.skill];
    const next = ATLAS_WORK_ITEMS[ATLAS_WORK_ITEMS.findIndex((w) => w.id === id) + 1] ?? null;
    const nextButton = next ? btn(`Next: ${next.title} →`, `atlas-open-${next.id}`) : "";
    const hintButton = shown < hints.length && shown < ATLAS_LIMITS.hintsPerActivity ? btn(`Show hint ${shown + 1} of ${hints.length}`, "atlas-hint") : "";
    const noteHtml = state.note ? `<p class="notice" id="atlasNote" role="status">${esc(state.note)}</p>` : "";
    return (
      `<div class="actions back">${btn("← ATLAS module", "atlas-home")}</div>` +
      heading(
        `ATLAS · MODULE 0 · ${item.kind === "project" ? "PROJECT" : "ACTIVITY"}`,
        item.title,
        item.summary,
      ) +
      `<div class="section panel"><p class="muted">${esc(item.brief)}</p><h2>Your tasks</h2><ul class="tiny">${tasks}</ul><p class="tiny muted">Skills: ${skillIds.map((s) => `<code>${esc(s)}</code>`).join(", ")} · Version ${item.version} · <strong>Session only — not saved, not in Backup.</strong></p></div>` +
      `<div class="atlas-work">` +
      `<div class="atlas-main">` +
      `<div class="panel" id="atlasEditorPanel"><div class="sectionhead"><h2>Your page</h2><span class="tag">Memory only</span></div>` +
      `<label class="tiny" for="atlasHtml">HTML</label><textarea id="atlasHtml" class="field atlas-code" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${ATLAS_LIMITS.htmlChars}" aria-describedby="atlasEditorHelp">${esc(draft.html)}</textarea>` +
      `<label class="tiny" for="atlasCss">CSS</label><textarea id="atlasCss" class="field atlas-code" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" maxlength="${ATLAS_LIMITS.cssChars}" aria-describedby="atlasEditorHelp">${esc(draft.css)}</textarea>` +
      `<p class="tiny muted" id="atlasEditorHelp">Edit with the keyboard; Tab moves between controls. HTML and CSS stay in this tab's memory only. Only supported semantic HTML and safe CSS are rendered; scripts, events, external URLs, forms, images, embedded content and CSS url()/@import are refused.</p>` +
      `<div class="actions">${btn("Update preview", "atlas-preview")}${btn("Check my work", "atlas-check", true)}${hintButton}${btn("← Back to module", "atlas-home")}</div></div>` +
      `<div class="panel" id="atlasHints" tabindex="-1"><h2>Hints (help)</h2>${hintItems || '<p class="tiny muted">No hint opened yet. Hints are help: opening one before a check marks the next successful attempt as solved with guidance, not independent success.</p>'}<p class="tiny muted">Hints used before a successful check: ${state.helpEvents.filter((e) => e.activityId === id).length}.</p></div>` +
      `</div>` +
      `<div class="atlas-side">` +
      `<div class="panel" id="atlasPreviewPanel"><div class="sectionhead"><h2 id="atlasPreviewTitle" tabindex="-1">Safe preview</h2><span class="tag">Sandboxed iframe</span></div><p class="tiny muted" id="atlasPreviewStatus">Rendered from sanitized HTML and CSS in a sandboxed iframe: no scripts, network, storage, cookies, forms, popups or downloads.</p><iframe id="atlasPreview" class="atlas-preview" title="ATLAS learner page preview" sandbox="" referrerpolicy="no-referrer" srcdoc="${esc(preview.srcdoc)}"></iframe><p class="tiny muted">Sanitized allowlist only. The Academy page, its storage and its DOM are never exposed to learner content.</p></div>` +
      `<div class="panel" id="atlasFeedbackPanel"><div class="sectionhead"><h2>Check results</h2><span class="tag">Deterministic</span></div>${noteHtml}<div id="atlasFeedback" tabindex="-1" aria-live="polite">${feedbackHtml(item, id)}</div><div class="actions">${nextButton}</div></div>` +
      `</div></div>`
    );
  }

  function render(page) {
    if (page === "atlas") return renderHome();
    if (typeof page === "string" && page.startsWith("atlas:work:")) {
      const id = page.slice("atlas:work:".length);
      if (!atlasWorkItem(id)) return null;
      return renderWork(id);
    }
    return null;
  }

  function crumb(page) {
    if (typeof page === "string" && page.startsWith("atlas:work:")) {
      const item = atlasWorkItem(page.slice("atlas:work:".length));
      return item ? `ATLAS · ${item.title}` : "ATLAS";
    }
    return "ATLAS";
  }

  function click(action) {
    if (typeof action !== "string" || !action.startsWith("atlas-")) return;
    if (action === "atlas-home") {
      state.activityId = null;
      state.note = "";
      return go("atlas", "h1");
    }
    if (action.startsWith("atlas-open-")) {
      const id = action.slice("atlas-open-".length);
      if (!atlasWorkItem(id)) return;
      ensureDraft(id);
      state.activityId = id;
      state.note = "";
      return go(`atlas:work:${id}`, "#atlasHtml");
    }
    const id = state.activityId;
    const item = currentWork();
    if (!id || !item) return;
    const draft = ensureDraft(id);
    if (action === "atlas-preview") {
      state.note = "Preview updated from the current editor text. The preview is sandboxed: no learner script or network request runs.";
      return go(`atlas:work:${id}`, "#atlasPreviewTitle");
    }
    if (action === "atlas-hint") {
      const shown = state.hints[id] ?? 0;
      if (shown >= (item.hints?.length ?? 0) || shown >= ATLAS_LIMITS.hintsPerActivity) return;
      state.hints[id] = shown + 1;
      const event = createAtlasHelpEvent({
        id: newId("atlas-help"),
        activityId: id,
        index: shown + 1,
        at: new Date().toISOString(),
      });
      state.helpEvents.push(event);
      state.note = `Hint ${shown + 1} opened. It is recorded as help for this activity: a later successful check will count as solved with guidance, not independent success.`;
      return go(`atlas:work:${id}`, "#atlasHints");
    }
    if (action === "atlas-check") {
      const result = evaluateAtlasWork(item, { html: draft.html, css: draft.css });
      const helpEventIds = state.helpEvents.filter((e) => e.activityId === id).map((e) => e.id);
      const attempt = createAtlasAttempt({
        id: newId("atlas-attempt"),
        activityId: id,
        version: item.version,
        passed: result.ok,
        checks: result.checks.map((c) => c.id),
        helpEventIds,
        at: new Date().toISOString(),
      });
      // Keep the attempt coherent: recompute the outcome from the facts.
      attempt.outcome = classifyAttempt(attempt);
      state.attempts.push(attempt);
      state.results[id] = { result, attempt };
      state.note = "";
      return go(`atlas:work:${id}`, "#atlasFeedback");
    }
  }

  function input(el) {
    if (!el || (el.id !== "atlasHtml" && el.id !== "atlasCss")) return;
    const id = state.activityId;
    if (!id || !atlasWorkItem(id)) return;
    const draft = ensureDraft(id);
    if (el.id === "atlasHtml") draft.html = el.value;
    else draft.css = el.value;
    // Temporal validity: never leave an old "solved" verdict attached to
    // edited text. Invalidate the stored result and the visible feedback.
    const hadResult = Boolean(state.results[id]);
    state.results[id] = null;
    if (hadResult) {
      const feedback = document.getElementById("atlasFeedback");
      if (feedback) feedback.innerHTML = `<p class="notice" id="atlasStaleResult" role="status">Edited since the last check. Run <strong>Check my work</strong> to evaluate the current text.</p>`;
    }
    const previewStatus = document.getElementById("atlasPreviewStatus");
    if (previewStatus) previewStatus.textContent = "Preview may show the previous version. Click Update preview or Check my work to render the current text.";
  }

  function keydown(event) {
    if (!event || !(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;
    const id = event.target?.id;
    if (id === "atlasHtml" || id === "atlasCss") {
      event.preventDefault();
      click("atlas-check");
    }
  }

  function passport() {
    const skills = Object.entries(ATLAS_SKILLS).map(([id, label]) => `<li><code>${esc(id)}</code> — ${esc(label)}</li>`).join("");
    return `<div class="section panel" id="atlasPassport"><h2>ATLAS · Web development (foundation prototype)</h2><p class="muted tiny">The local prototype keeps attempts in memory for the current tab only. No durable ATLAS evidence is recorded yet, and ATLAS does not participate in Backup or the global import yet.</p><ul class="tiny">${skills}</ul><p class="tiny muted">Policy reference: <code>${esc(ATLAS_EVIDENCE_POLICY.id)}</code> (proposed; not active).</p></div>`;
  }

  return {
    render,
    activeNav: () => "lab",
    crumb,
    click,
    input,
    keydown,
    passport,
    _state: state,
  };
}
