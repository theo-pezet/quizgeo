import { coach } from "./coaching.mjs";
import {
  begin,
  help,
  helpOf,
  score,
  openStore,
  scenario,
  submit,
  nextCase,
  note as saveNote,
  recommendation,
  recommendations,
  compute,
  readAnswer,
} from "./progress.mjs";
import { metricSkill } from "./skills.mjs";
import { skillEvidence, attemptLabel, pendingLabel, POLICY } from "./evidence.mjs";
import { createLessonsUI } from "./lessons-ui.mjs";
import { createPythonUI } from "./python/ui.mjs";
import { createAtlasUI } from "./atlas/ui.mjs";
import { isAtlasPreviewEnabled } from "./atlas/activation.mjs";
import { lessonById, LESSONS, lessonSkills } from "./content/index.mjs";
import { exportBundle, parseBackup, previewImport, applyImport, restoreSession } from "./backup.mjs";
import {
  MAX_GLOBAL_BACKUP_BYTES,
  VERSION_V1,
  VERSION_V2,
  buildGlobalBackup,
  parseGlobalBackup,
  previewGlobalImport,
  serializeGlobalBackup,
  readPreferences,
  readPreferenceRaw,
  applyPreferences,
  readImportJournal,
  applyGlobalImport,
  mergeFinanceIntoState,
  sha256Text,
  journalMatchesBackup,
  abandonImportJournal,
} from "./global-backup.mjs";
import { calculate, round2, parseAnswer } from "./finance-engine.mjs";
import { btn, esc, heading, labRows, navHtml } from "./ui-kit.mjs";
import { createLabRegistry, PLANNED_LABS } from "./labs.mjs";
import { createFinanceLabDefinition } from "./labs-finance.mjs";
import { createPythonLabDefinition } from "./labs-python.mjs";
import { createAtlasLabDefinition } from "./labs-atlas.mjs";
import { loadVersion, showVersion } from "./version.mjs";

const nav = [
  ["home", "Overview"],
  ["route", "Career path"],
  ["lab", "Laboratories"],
  ["review", "Reviews"],
  ["mission", "Missions"],
  ["book", "Formula library"],
  ["skill", "Skill passport"],
  ["backup", "Backup"],
];
const formulas = [
  [
    "Paid-media CAC",
    "Advertising spend ÷ ad-attributed new customers",
    "€12,000 ÷ 300 = €40",
    "Advertising-only acquisition cost; excludes other acquisition expenses.",
  ],
  [
    "Gross Profit",
    "Net revenue − cost of goods sold",
    "€50,000 − €20,000 = €30,000",
    "Profit before operating costs.",
  ],
  [
    "Gross Margin Rate",
    "Gross profit ÷ net revenue × 100",
    "€30,000 ÷ €50,000 × 100 = 60%",
    "Share of revenue remaining after COGS.",
  ],
  [
    "ROAS",
    "Ad-attributed revenue ÷ advertising spend",
    "€30,000 ÷ €10,000 = 3×",
    "Revenue ratio, not profit or causal incremental impact.",
  ],
  [
    "Gross Profit Less Ads",
    "Gross profit − advertising spend",
    "€30,000 − €10,000 = €20,000",
    "Not net profit; other costs are excluded.",
  ],
];
let page = "home",
  session = 0,
  mode = "learn",
  step = 0;
const $ = (id) => document.getElementById(id);
function labrows(all = false) {
  return labRows(registry.all(), all);
}
const sessions = [
  ["Light", "5–10 min", "Explore a worked example. No test."],
  ["Training", "15–25 min", "Practice with help when you need it."],
  ["Deep work", "30–60 min", "Work through a professional case."],
];
function programmeCard() {
  const last = lessonsUI.resume();
  return `<div class="section panel"><span class="eyebrow">FINANCE & MARKETING ANALYTICS</span><h2>${last ? "Continue: " + esc(last.title) : "Start with the foundations"}</h2><p class="muted">${last ? "Pick up the lesson you opened last, or browse the programme." : "Ratios, percentages, margins and break-even: short lessons you can read without calculating, then practise step by step."}</p><div class="actions">${last ? btn("Resume →", "l-lesson-" + last.id, true) : btn("Start: Fractions and ratios →", "l-lesson-math.ratios", true)}${btn("Open the programme", "l-overview")}</div></div>`;
}
function home() {
  return (
    heading(
      "YOUR WORKSPACE",
      "Build skills that transfer.",
      "Your path toward becoming a marketing director with expertise in web development and AI.",
    ) +
    programmeCard() +
    registry.reviewBanners().map((entry) => entry.html).join("") +
    `<div class="section"><div class="sectionhead"><h2>Choose your pace</h2><span class="muted tiny">No penalties for taking a lighter session</span></div><div class="sessions">${sessions.map((s, i) => `<button class="session ${session === i ? "selected" : ""}" aria-pressed="${session === i}" data-action="session-${i}"><span class="num">${s[1]}</span><strong>${s[0]}</strong><span>${s[2]}</span></button>`).join("")}</div></div><div class="section feature"><div class="featurecopy"><div class="eyebrow">${["GUIDED LESSON", "PRACTICE SESSION", "PROFESSIONAL CASE"][session]} · FINANCE & ANALYTICS</div><h2>${["Understand customer acquisition cost", "Practice customer acquisition cost", "Review a campaign investment"][session]}</h2><p class="muted">${["Follow a solved example, understand the formula and discover what the number means for a real business.", "Try a calculation on your own, with progressive hints available whenever you get stuck.", "Interpret the economics of a fictional campaign and decide what evidence you need before scaling."][session]}</p>${btn(["Explore lesson →", "Start training →", "Open case →"][session], "start", true)}</div><div class="featurevisual"><span class="visual-label">Today’s concept</span>${btn("Reveal CAC formula", "reveal")}<p class="tiny muted">How much does paid media cost per new customer?</p>${btn("Open formula library", "book")}</div></div><div class="section grid2"><div><div class="sectionhead"><h2>Laboratories</h2><button class="link" data-action="lab">View all →</button></div>${labrows()}</div><div><div class="sectionhead"><h2>Career path</h2><button class="link" data-action="route">Explore →</button></div><div class="panel"><span class="eyebrow">CAREER OBJECTIVE</span><h3 style="font-size:19px;margin-top:8px">Marketing director</h3><p class="muted tiny">Marketing · Web · AI</p><div class="progressrow"><div class="between"><strong>Financial fundamentals</strong><span class="tag">Start here</span></div><p class="tiny muted">First practical learning track</p></div><div class="progressrow"><strong>Marketing strategy</strong><p class="tiny muted">Planned track</p></div><p class="tiny muted" style="margin-top:12px">Review your practice history in the Skill passport.</p></div></div></div>`
  );
}
function workspace() {
  const learn = mode === "learn",
    train = mode === "train";
  const labels = [
    "Understand the concept",
    "See the formula",
    "Follow the calculation",
    "Interpret the result",
  ];
  return (
    heading(
      "FINANCE & ANALYTICS / 01",
      "Customer acquisition cost",
      "All amounts exclude VAT. A fictional retailer invests in paid advertising. Understand the economics before making a decision.",
    ) +
    `<div class="tabs" role="group" aria-label="Learning mode">${[
      ["learn", "Light"],
      ["train", "Training"],
      ["pro", "Deep work"],
    ]
      .map(
        ([m, l]) =>
          `<button class="${mode === m ? "active" : ""}" aria-pressed="${mode === m}" data-action="mode-${m}">${l}</button>`,
      )
      .join(
        "",
      )}</div><div class="workspace"><div class="lesson"><span class="eyebrow">${learn ? "WORKED EXAMPLE · NO TEST" : train ? "GUIDED PRACTICE" : "E-COMMERCE PROFITABILITY"}</span><h2>${learn ? labels[step] : train ? "Calculate paid-media CAC" : "Should the business scale its campaign?"}</h2><p>${learn ? ["Imagine 300 first-time buyers and 100 returning buyers from one month of ads. Only the 300 new buyers count here. We measure ad spend alone. Full CAC would also include costs such as staff and agency fees.", "Divide the advertising spend by the number of new customers attributed to those ads.", "Split €12,000 equally across 300 buyers. Cancel two zeros on each side to get 120 ÷ 3. Check by multiplying €40 by 300 to recover the budget.", "If each first order contributes €32 after variable costs but before ads, you are €8 short per buyer. At €50 contribution, €10 remains before overhead. The same €40 CAC can lead to different decisions."][step] : train ? "Calculate the advertising-only cost per new customer. Hints are available at any time." : "Your manager proposes doubling the advertising budget. Explain whether the information provided is enough to support that decision."}</p>${learn ? `<div class="data"><div class="datum"><small>Advertising spend</small><strong>€12,000</strong></div><div class="datum"><small>Ad-attributed new customers</small><strong>300</strong></div></div>${step >= 1 ? '<div class="explain"><div class="formula">Paid-media CAC = <span class="fraction"><span>Ad spend</span><span>New attributed customers</span></span></div>' + (step >= 2 ? "<strong>€12,000 ÷ 300 = €40</strong>" : "") + "</div>" : ""}${step === 3 ? '<div class="notice">Next evidence: contribution margin per customer, retention, full acquisition costs and incremental lift.</div>' : ""}<div class="actions">${step > 0 ? btn("← Back", "step-back") : ""}${step < 3 ? btn("Continue →", "step-next", true) : btn("Continue to training →", "mode-train", true)}</div>` : practice(train)}</div><aside><div class="panel"><h3>${learn ? "Lesson outline" : train ? "Your support toolkit" : "Decision toolkit"}</h3>${learn ? `<ol class="steps">${labels.map((l, i) => `<li class="${i === step ? "current" : ""}"><span class="stepnum">${i < step ? "✓" : i + 1}</span>${l}</li>`).join("")}</ol>` : `<p class="muted tiny">${train ? "Use hints whenever you need them. Your passport shows what you solved with support and what you solved on your own." : "Open-ended reasoning requires a rubric and review; no automatic mastery claim."}</p>`}<div class="actions">${btn("Formula library", "book")}</div>${calculator()}</div><div class="panel" style="margin-top:12px"><h3>Why this matters</h3><p class="muted tiny">As a marketing director, you need to connect acquisition costs to the economics of the business, not simply memorize a KPI.</p></div></aside></div>`
  );
}
function library() {
  return (
    heading(
      "REFERENCE",
      "Formula library",
      "Find the definition, formula, worked example and professional limitations of a metric.",
    ) +
    `${resume()}<input class="field filter" id="search" type="search" aria-label="Search formulas" placeholder="Search CAC, margin, markup, break-even…"><div class="panel" id="formulaList">${formulaItems("")}</div>`
  );
}
// Lesson formulas, after the acquisition formulas. Opening one records a
// reference for that lesson's skills, like opening the lesson.
function lessonFormulaItems(q) {
  return LESSONS.filter((l) => l.formula && [l.title, l.formula.text, l.formula.note ?? ""].join(" ").toLowerCase().includes(q.toLowerCase()))
    .map((l) => `<details data-lesson="${l.id}"><summary>${esc(l.title)}</summary><div class="formula">${l.formula.text.split(/\s{3,}/).map(esc).join("<br>")}</div>${l.formula.note ? `<p class="muted">${l.formula.note.split(/\s{3,}/).map(esc).join("<br>")}</p>` : ""}<p>${btn("Open the lesson", "l-lesson-" + l.id)}</p></details>`)
    .join("");
}
function formulaItems(q) {
  const a = formulas.filter((f) =>
    f.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  const extra = lessonFormulaItems(q);
  return a.length || extra
    ? extra + a
        .map(
          (f) =>
            `<details data-index="${formulas.indexOf(f)}"><summary>${f[0]}</summary><p>${definitions[formulas.indexOf(f)]}</p><div class="formula">${f[1]}</div><p class="muted">${f[3]}</p><details data-example="${formulas.indexOf(f)}"><summary>Worked example</summary><p>${f[2]}</p></details></details>`,
        )
        .join("")
    : "<p>No matching formula.</p>";
}
function career() {
  return (
    heading(
      "YOUR CAREER",
      "Marketing director",
      "A progressive pathway from foundational knowledge to real-world decisions and projects.",
    ) +
    `<div class="section rows">${[
      [
        "01",
        "Financial fundamentals",
        "Learn how revenue, costs and acquisition interact.",
      ],
      ["02", "Acquisition & measurement", "Evaluate channels and experiments."],
      [
        "03",
        "Strategy & leadership",
        "Allocate resources and defend decisions.",
      ],
      [
        "04",
        "Web development & AI",
        "Build and evaluate useful digital systems.",
      ],
    ]
      .map(
        (r, i) =>
          `<div class="listrow"><span class="labicon">${r[0]}</span><span class="grow"><strong>${r[1]}</strong><small>${r[2]}</small></span>${i === 0 ? btn("Explore", "start") : '<span class="status">Planned</span>'}</div>`,
      )
      .join("")}</div>`
  );
}
function missions() {
  return (
    heading(
      "PRACTICAL WORK",
      "Missions",
      "Practice in realistic business contexts, with support before independent assessment.",
    ) +
    (lessonsUI.missionRows() ? `<div class="section"><h2>Finance &amp; Analytics missions</h2><div class="rows">${lessonsUI.missionRows()}</div></div>` : "") +
    `<div class="section panel"><span class="tag">Deep work</span><h2 style="margin-top:14px">Should we scale paid acquisition?</h2><p class="muted">Analyze campaign economics and identify evidence required before committing more budget.</p>${btn("Open mission", "professional", true)}</div><div class="notice">Future missions: profitability audit, A/B test interpretation, SEO growth plan and website project. Planned.</div>`
  );
}
function labCatalogPage() {
  const names = registry.available().map((lab) => lab.name);
  const note = names.length === 1
    ? `${names[0]} is the only available laboratory. Other laboratories are planned.`
    : names.length
      ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are available laboratories. Other laboratories are planned.`
      : "No laboratory is available yet.";
  return (
    heading("EXPLORE", "Laboratories", "Choose a domain to develop through practice.") +
    '<div class="section">' +
    labrows(true) +
    '</div><div class="notice" id="labNote">' + esc(note) + "</div>"
  );
}
function render() {
  const owned = registry.page(page);
  const active = owned ? owned.activeNav : page;
  $("nav").innerHTML = navHtml(nav, active);
  $("crumb").textContent = owned ? owned.crumb : nav.find((n) => n[0] === page)?.[1] || "Laboratories";
  $("main").innerHTML = owned
    ? owned.html
    : page === "home"
      ? home()
      : page === "book"
        ? library()
        : page === "skill"
          ? passport()
          : page === "backup"
            ? backupPage()
            : page === "route"
              ? career()
              : page === "mission"
                ? missions()
                : labCatalogPage();
}
const definitions = [
  "Average advertising cost per first-time buyer credited to the campaign. Full CAC also includes non-media costs such as salaries and agency fees.",
  "Money left after paying for goods sold. Advertising and overhead still need to be covered.",
  "Cents left per euro of sales after product costs. Dividing by cost instead would give markup.",
  "Revenue credited to ads per euro spent. A high ratio can still hide a loss when product costs are high.",
  "Amount left across the store after product and advertising costs. This cannot isolate the campaign’s contribution.",
];
const keys = [
  "paidMediaCAC",
  "grossProfit",
  "grossMarginRate",
  "roas",
  "grossProfitLessAds",
];
const units = ["€", "€", "%", "×", "€"];
const drafts = { train: {}, pro: {} },
  results = {};
let store, state, returnMode;
const pending = () => Object.keys(state.pending).length > 0;
const fmtPlain = (n) => String(n);
const fmt = (n) => n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
// Help recorded for an open attempt, plus help seen just before it started.
function supportOf(p) {
  const skills = (p.mode === "train" ? ["paidMediaCAC"] : keys).map((k) => metricSkill[k]);
  const start = Date.parse(p.startedAt);
  const before = state.helpEvents
    .filter(
      (e) =>
        e.attemptId === null &&
        e.skills.some((k) => skills.includes(k)) &&
        start - Date.parse(e.at) >= 0 &&
        start - Date.parse(e.at) <= POLICY.exposureWindowMinutes * 60000,
    )
    .map((e) => e.label + " (just before)");
  return [...before, ...helpOf(state, p.id).map((e) => e.label)];
}
function calculator() {
  return `<details><summary>Calculator</summary><form id="calc">
 <label>First number<input class="field" name="left"></label>
 <label>Operation<select class="field" name="op">${["÷", "×", "+", "−"].map((op) => `<option>${op}</option>`).join("")}</select></label>
 <label>Second number<input class="field" name="right"></label>
 <button class="btn">Calculate</button> <output aria-live="polite"></output><p class="tiny muted" id="calcExact"></p><button type="button" class="btn" data-action="calc-reuse" hidden>Use as first number</button></form></details>`;
}
function resume() {
  return `<div class="actions">${returnMode ? btn("← Return to session", "mode-" + returnMode) : ""}</div>
 ${pending() ? '<p class="notice" id="aid" role="status">Opening a formula is recorded as using a reference, and its worked example as guidance, for that metric only. The calculator is never counted.</p>' : ""}`;
}
function feedback(result, d) {
  const v = calculate(d);
  const expressions = [
    d.adSpend + " ÷ " + d.newCustomers,
    d.revenue + " − " + d.cogs,
    v.grossProfit + " ÷ " + d.revenue + " × 100",
    d.attributedRevenue + " ÷ " + d.adSpend,
    v.grossProfit + " − " + d.adSpend,
  ];
  return `<div class="explain" id="review" tabindex="-1"><h3>${score(result.attempt)}/${result.items.length} correct · ${attemptLabel(state, result.attempt)}</h3>
 ${result.items
   .map((item) => {
     const i = keys.indexOf(item.key);
     return `<p><strong>${formulas[i][0]} · ${item.status}</strong><br>Your answer: ${item.answer} ${units[i]}. ${coach(item, d)}<br>${expressions[i]} ≈ ${item.expected.toFixed(2)} ${units[i]}<br>${definitions[i]}</p>`;
   })
   .join("")}
 <p>${mode === "train" ? "Compare this cost per buyer with contribution per buyer before ads. Revenue alone cannot tell you whether acquisition pays back." : v.grossProfitLessAds < 0 ? "Store gross profit cannot cover ads this month. Check product costs and attribution before increasing spend." : "Covering ads at store level does not prove that the next euro of ad spend will pay back."}</p></div>
 <div class="actions">${btn("Retry this case", "retry")}${btn("New case →", "next", true)}</div>`;
}
function practice(train) {
  const d = scenario(state, mode),
    r = results[mode],
    p = state.pending[mode];
  const rows = [
    ["Net revenue", d.revenue],
    ["Cost of goods sold", d.cogs],
    ["Ad-attributed revenue", d.attributedRevenue],
    ["Advertising spend", d.adSpend],
    ["Ad-attributed new customers", d.newCustomers],
  ];
  const hints = [
    "Think in euros per first-time buyer. Ignore repeat orders and keep both figures in the same month.",
    "Paid-media CAC = advertising spend ÷ ad-attributed new customers.",
    `€${fmt(d.adSpend)} ÷ ${d.newCustomers} ≈ €${round2(calculate(d).paidMediaCAC).toFixed(2)} per buyer. Round only after dividing.`,
  ];
  return `${d.simulated ? `<p class="notice tiny">Simulated ${esc(d.label.toLowerCase())}. The figures are consistent with each other but come from teaching assumptions, not sector statistics.</p>` : ""}<p class="tiny muted">${d.id} · One month · Fictional data. Attribution assigns credit and cannot establish incremental sales.</p>
 <div class="data">${rows
   .slice(train ? 3 : 0)
   .map(
     ([label, n]) =>
       `<div class="datum"><small>${label}</small><strong>${label.endsWith("customers") ? "" : "€"}${fmt(n)}</strong></div>`,
   )
   .join("")}</div>
 ${
   r
     ? feedback(r, d)
     : `<p class="tag">Counts as: ${pendingLabel(state, p, (train ? ["paidMediaCAC"] : keys).map((k) => metricSkill[k]))}${supportOf(p).length ? " · " + esc(supportOf(p).join(", ")) : ""}</p>
 <p class="muted tiny">Round to two decimal places. Use a dot or comma, no thousands separators. A unit is optional (€, %, ×) but must match the metric. Hints, lessons and formulas are recorded for the metric they cover. The calculator is never counted.</p>
 <form id="answers">${(train ? [0] : [1, 2, 0, 3, 4]).map((i) => `<label><strong>${formulas[i][0]} (${units[i]})</strong><input class="field" name="${keys[i]}" autocomplete="off" maxlength="24" value="${esc(drafts[mode][keys[i]] ?? "")}"></label>`).join("")}
 <p role="alert" id="error"></p><button class="btn primary">${train ? "Check answer" : "Submit calculations"}</button></form><div class="actions">${btn("Skip to new case", "next")}</div>
 ${
   train
     ? `<div class="actions">${btn(["I need a hint", "Show formula", "Show calculation", "Review example"][p.hint], "hint")}</div>
 ${
   p.hint
     ? `<div class="explain" tabindex="-1" id="hint">${hints
         .slice(0, p.hint)
         .map((text, i) => `<p><strong>Hint ${i + 1}</strong> · ${text}</p>`)
         .join("")}${btn("Back to answer","answer-focus")}</div>`
     : ""
 }`
     : ""
 }`
 }
 ${
   train
     ? ""
     : `<h2>Budget decision</h2><p>Would you double ad spend? Cite two KPIs, explain one limitation and propose a test. Your recommendation is for human review only.</p>
 <label>Your recommendation<textarea class="field" id="decision" rows="5" maxlength="4000">${esc(drafts.pro.note ?? recommendation(state, d.id) ?? "")}</textarea></label>
 ${btn("Save recommendation", "note")}<p role="status" id="saved"></p>
 <details><summary>Self-review checklist</summary>${["Did I connect the figures to a specific budget choice?", "Did I distinguish store results from attributed sales and acknowledge missing costs?", "Did I request retention and marginal acquisition data?", "Did I propose a holdout test and a threshold for scaling?"].map((q) => `<p><label><input type="checkbox"> ${q}</label></p>`).join("")}</details>`
 }`;
}
function passport() {
  return (
    heading(
      "COMPETENCY RECORD",
      "Skill passport",
      "Local practice only. Mobile knowledge is not synced. Results do not certify professional mastery.",
    ) +
    registry.passportSections().map((entry) => entry.html).join("") +
    ` <div class="section panel" id="financeBackup"><div class="sectionhead"><h2>Finance backup (advanced)</h2>${btn("Export Finance data only", "export")}</div>
 <p class="muted tiny">This Finance-only backup keeps your Finance &amp; Analytics progress, attempts, help, notes, simulator games and theme preference, including Finance saves that could not be read. It does not include Python work. To save everything, use Backup in the navigation. Importing adds what is missing and never replaces what you already have.</p>
 <label class="tiny">Restore or merge a Finance backup <input type="file" id="importFile" accept=".json,application/json"></label>
 <div id="importPreview" role="status">${importView()}</div></div>
 <div class="section panel"><div class="sectionhead"><h2>Practice history</h2></div>
 ${
   state.attempts
     .slice()
     .reverse()
     .map(
       (a) =>
         `<p>${esc(a.at.slice(0, 10))} · ${a.mode === "exercise" ? esc(lessonById[a.lessonId]?.title ?? a.lessonId) : a.legacy && a.legacy.mode === null ? "Finance v1" : a.mode === "train" ? "CAC · Training" : "CAC · Deep work"} · ${esc(a.caseId)} · ${score(a)}/${a.skills.length} · ${attemptLabel(state, a)}${helpOf(state, a.id).length ? " · support used: " + esc(helpOf(state, a.id).map((e) => e.label).join(", ")) : ""}</p>`,
     )
     .join("") || "No completed attempts yet."
 }
 ${Object.entries(recommendations(state))
   .map(
     ([id, n]) =>
       `<details><summary>Recommendation · ${esc(id)}</summary><p>${esc(n)}</p></details>`,
   )
   .join("")}</div>`
  );
}
const lessonsUI = createLessonsUI({
  esc,
  btn,
  heading,
  calculator: () => calculator(),
  state: () => state,
  save: () => store.save(),
  blocked: () => store.blocked(),
  go: (target, focus) => go(target, focus),
  openWorkspace: (m = "learn") => {
    // A review opens a fresh case: never show the previous correction.
    if (m !== "learn") delete results[m];
    setMode(m);
  },
});
function go(target, focus = "h1") {
  page = target;
  render();
  const el = document.querySelector(focus);
  if (el) {
    if (!el.matches("button,input")) el.tabIndex = -1;
    el.focus();
  }
  if (focus === "h1") window.scrollTo(0, 0);
}
// The Light lesson reveals the method step by step: step 0 is context only,
// step 1 shows the formula (a reference), steps 2–3 solve an example
// (guidance). Help is recorded only once it is actually on screen.
function lessonSeen() {
  if (step >= 1) help(state, "definition", [metricSkill.paidMediaCAC], "lesson formula");
  if (step >= 2) help(state, "worked-example", [metricSkill.paidMediaCAC], "worked lesson");
}
function setMode(m) {
  mode = m;
  session = ["learn", "train", "pro"].indexOf(m);
  returnMode = m;
  if (m === "learn") lessonSeen();
  else if (!results[m]) begin(state, m);
  store.save();
  go("workspace");
}
function note() {
  const id = scenario(state, "pro").id;
  if (drafts.pro.note !== undefined) saveNote(state, id, drafts.pro.note);
  return store.save();
}
let importing = null,
  importResult = "";
let globalImport = null,
  globalPreviewError = "",
  globalBusy = false,
  backupStatusText = "",
  backupStatusKind = "status",
  globalOutcome = null,
  journalConflict = null;
function importView() {
  if (!importing) return importResult;
  if (importing.error) return `<p class="notice">${esc(importing.error)}</p>`;
  const { preview, parsed } = importing;
  const conflicts = preview.conflicts.length + parsed.internalConflicts.length;
  return `<div class="notice"><p><strong>${preview.added} new record${preview.added === 1 ? "" : "s"}</strong> to add${preview.extended ? ` · ${preview.extended} game${preview.extended === 1 ? "" : "s"} continued further in the file` : ""} · ${preview.duplicates} already here${conflicts ? ` · ${conflicts} conflict${conflicts === 1 ? "" : "s"}: your current version will be kept` : ""}${parsed.unreadable.length ? ` · ${parsed.unreadable.length} unreadable part${parsed.unreadable.length === 1 ? "" : "s"} left in the file` : ""}.</p>
 ${parsed.session || Object.keys(parsed.prefs).length ? `<label class="tiny"><input type="checkbox" id="restoreSession"> Also restore where I was: case numbers, open exercises (if none is open here) and theme</label>` : ""}
 <div class="actions">${store.blocked() ? "<span class=\"tiny\">Import is unavailable while saving is disabled.</span>" : btn("Import " + (preview.added + (preview.extended ?? 0)), "import-confirm", true)}${btn("Cancel", "import-cancel")}</div></div>`;
}
function recovery() {
  const keys = store.unreadable();
  if (!keys.length) return "";
  return `<div class="actions">${btn("Download a backup", "export")}${btn("Set the unreadable save aside…", "aside-ask")}</div><p class="tiny" id="asideText" hidden>The unreadable data is copied to a separate place in this browser, kept in your backups, and you continue with everything that can still be read. Nothing is deleted. ${btn("Set aside and continue", "aside-confirm", true)}</p>`;
}
function prefStorage() {
  try {
    return window.localStorage;
  } catch {
    throw Error("Browser storage is unavailable.");
  }
}
function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function download(at = new Date().toISOString()) {
  const bundle = exportBundle(store.raw(), store.unreadable().length ? null : state, at);
  downloadText(`skilltrail-academy-backup-${bundle.exportedAt.slice(0, 10)}.json`, JSON.stringify(bundle, null, 2));
  return bundle;
}

// ---------- Central Backup page (DR-001 + global backup v2) ----------
// Availability comes from the common laboratory registry: labs register their
// native backup adapters; preferences are owned by the shell. ATLAS stays
// disabled in normal mode, so its section is explicitly shown as unavailable
// instead of being silently omitted from a "complete" version 2 export.
function backupSectionPresence() {
  const adapters = registry.backupAdapters();
  const sections = new Set(adapters.map((adapter) => adapter.section));
  return {
    finance: sections.has("finance"),
    python: sections.has("python"),
    atlas: sections.has("atlas") && Boolean(atlasUI),
    preferences: true,
  };
}
function backupAvailableSections() {
  const presence = backupSectionPresence();
  return ["finance", "python", "atlas", "preferences"].filter((section) => presence[section]);
}
function globalJournalHtml() {
  let journal = null;
  try {
    journal = readImportJournal(window.localStorage);
  } catch {}
  if (!journal) return "";
  const names = journal.version === 2 ? ["finance", "python", "atlas", "preferences"] : ["finance", "python", "preferences"];
  const sections = names.map((s) => `${s}: ${journal.sections[s]}`).join(", ");
  const versionLabel = journal.version === 2 ? ` Global backup version ${journal.backupVersion ?? 2};` : "";
  const fingerprint = journal.backupSha256
    ? `Linked backup fingerprint (SHA-256, identity check only — not proof of authenticity): <code>${esc(journal.backupSha256.slice(0, 12))}…</code>. Only the same backup file can resume this recovery; another file is refused until you abandon this notice.`
    : "This older recovery notice has no backup fingerprint, so another selected file cannot be verified as the same one. You can explicitly abandon this notice to continue; already imported data are kept.";
  const actions = globalBusy
    ? ""
    : tabWritable
      ? `<div class="actions">${btn("Abandon recovery notice (imported data is kept)", "global-journal-abandon")}</div>`
      : '<p class="tiny">This tab is read-only (another tab is active): the recovery notice cannot be abandoned here. Reload this tab after the active tab closes.</p>';
  return `<div class="notice" id="globalJournalNotice" role="status"><strong>An earlier global import did not finish.</strong>${esc(versionLabel)} Started ${esc(String(journal.startedAt ?? "").slice(0, 16).replace("T", " "))}; ${esc(sections)}. Select the same backup file again to finish: records already imported are skipped as duplicates and existing data is never overwritten. <span class="tiny">${fingerprint} The journal contains no backup data.</span>${actions}</div>`;
}
function globalOutcomeHtml() {
  if (!globalOutcome) return "";
  const lines = (globalOutcome.lines ?? []).map((l) => `<p class="tiny">${esc(l)}</p>`).join("");
  return `<div class="notice" id="globalOutcome" role="${globalOutcome.kind === "success" ? "status" : "alert"}"><p><strong>${esc(globalOutcome.title)}</strong></p>${lines}</div>`;
}
function journalConflictHtml() {
  if (!journalConflict) return "";
  const oldHash = journalConflict.existing?.backupSha256;
  const oldLabel = oldHash ? `fingerprint ${esc(oldHash.slice(0, 12))}…` : "no fingerprint (older recovery notice)";
  return `<div class="notice" id="globalJournalConflict" role="alert">
  <p><strong>A different backup is already being recovered.</strong></p>
  <p class="tiny">The interrupted import is linked to ${oldLabel}; the file you selected (${esc(journalConflict.fileName)}) has fingerprint ${esc(journalConflict.hash.slice(0, 12))}… . Nothing was imported and the existing recovery notice was not replaced.</p>
  <p class="tiny">These fingerprints only check that the same file is selected; they do not prove authenticity. Select the same backup file to resume, or explicitly abandon the previous recovery notice. Abandoning only clears the notice; data already imported are kept.</p>
  ${tabWritable ? `<div class="actions">${btn("Abandon recovery notice (imported data is kept)", "global-journal-abandon")}${btn("Cancel", "global-import-cancel")}</div>` : '<p class="tiny">This tab is read-only (another tab is active): the recovery notice cannot be abandoned here. Reload this tab after the active tab closes.</p><div class="actions">' + btn("Cancel", "global-import-cancel") + "</div>"}</div>`;
}
function globalPreviewHtml() {
  if (journalConflict) return journalConflictHtml();
  if (globalPreviewError) return `<p class="notice" role="alert" id="globalPreviewError"><strong>Nothing imported:</strong> ${esc(globalPreviewError)}</p>`;
  if (!globalImport) return "";
  const { parsed, preview, fileName, size, resuming } = globalImport;
  const f = preview.finance,
    py = preview.python,
    at = preview.atlas,
    pr = preview.preferences;
  const conflictText = preview.conflicts
    .slice(0, 8)
    .map((c) => `${c.section}: ${c.kind}${c.key ? " " + c.key : ""}${c.id ? " " + c.id : ""}`)
    .join("; ");
  const sessionNote = f.session ? " Case numbers move forward; an unfinished Finance exercise is restored only where none is open here (the current open exercise is kept)." : "";
  const unreadableNote = f.unreadable ? ` ${f.unreadable} unreadable Finance part${f.unreadable === 1 ? "" : "s"} in the file will not be imported.` : "";
  const atlasLine =
    parsed.version === VERSION_V2 && at
      ? `<p><strong>ATLAS:</strong> ${at.added} new record${at.added === 1 ? "" : "s"} to add (${at.drafts.added} HTML/CSS draft${at.drafts.added === 1 ? "" : "s"}, ${at.revisions.added} HTML/CSS revision${at.revisions.added === 1 ? "" : "s"}, ${at.attempts.added} HTML/CSS attempt${at.attempts.added === 1 ? "" : "s"}, ${at.helpEvents.added} HTML/CSS help event${at.helpEvents.added === 1 ? "" : "s"}${at.javascript ? `, ${at.javascript.added} JavaScript record${at.javascript.added === 1 ? "" : "s"} to add (${at.javascript.drafts.added} draft${at.javascript.drafts.added === 1 ? "" : "s"}, ${at.javascript.revisions.added} code revision${at.javascript.revisions.added === 1 ? "" : "s"}, ${at.javascript.attempts.added} evaluated attempt${at.javascript.attempts.added === 1 ? "" : "s"}, ${at.javascript.assistanceEvents.added} assistance event${at.javascript.assistanceEvents.added === 1 ? "" : "s"})` : ""}); ${at.duplicates} already present; ${at.conflicts} conflict${at.conflicts === 1 ? "" : "s"} (current kept).${at.dropped ? ` ${at.dropped} old revision${at.dropped === 1 ? "" : "s"} would exceed the native history cap.` : ""}</p>`
      : "";
  const sectionScope =
    parsed.version === VERSION_V2
      ? "Sections present: Finance &amp; Analytics, Python workspace, ATLAS, Preferences."
      : "Sections present: Finance &amp; Analytics, Python workspace, Preferences (version 1 compatibility; no ATLAS section).";
  return `<div id="globalPreviewBox" role="status">
  <p class="tiny"><strong>${esc(fileName)}</strong> · global backup v${parsed.version} · exported ${esc(String(parsed.exportedAt).slice(0, 10))} · ${Number(size).toLocaleString("en-GB")} bytes</p>
  <p class="tiny">${sectionScope}</p>
  ${resuming ? '<p class="tiny"><strong>Resuming the interrupted import:</strong> this is the same backup file (SHA-256 fingerprint matches). Records already imported are skipped as duplicates.</p>' : ""}
  <p><strong>Finance &amp; Analytics:</strong> ${f.added} new record${f.added === 1 ? "" : "s"}${f.extended ? ` (${f.extended} game${f.extended === 1 ? "" : "s"} continued further)` : ""}; ${f.duplicates} already present; ${f.conflicts} conflict${f.conflicts === 1 ? "" : "s"} (current kept).${sessionNote}${unreadableNote}</p>
  <p><strong>Python workspace:</strong> ${py.revisions} code/file revision${py.revisions === 1 ? "" : "s"}, ${py.attempts} attempt${py.attempts === 1 ? "" : "s"} and ${py.help} help record${py.help === 1 ? "" : "s"} to add; ${py.duplicates} already present; ${py.conflicts} conflict${py.conflicts === 1 ? "" : "s"} (current kept). Historical evaluation references and multi-file project histories are kept.${py.dropped ? ` ${py.dropped} old record${py.dropped === 1 ? "" : "s"} would be dropped by native caps.` : ""}</p>
  ${atlasLine}
  <p><strong>Preferences:</strong> ${pr.added.length ? "will add " + esc(pr.added.join(", ")) : "nothing to add"}; ${pr.duplicates.length} already present; ${pr.conflicts} conflict${pr.conflicts === 1 ? "" : "s"} (current kept).</p>
  ${preview.conflicts.length ? `<p class="tiny"><strong>Conflicts (your current versions are kept):</strong> ${esc(conflictText)}${preview.conflicts.length > 8 ? "; …" : ""}</p>` : ""}
  <div class="actions">${
    !tabWritable
      ? '<span class="tiny">This tab is read-only (another tab is active). Reload it before importing.</span>'
      : globalBusy
        ? '<span class="tag">Importing…</span>'
        : btn("Import " + preview.totals.added + " item" + (preview.totals.added === 1 ? "" : "s"), "global-import-confirm", true) + btn("Cancel", "global-import-cancel")
  }</div></div>`;
}
function backupPage() {
  let status = `<p class="tiny muted" id="backupStatus" role="status"></p>`;
  if (backupStatusText) status = `<p class="notice" id="backupStatus" role="${backupStatusKind === "error" ? "alert" : "status"}">${esc(backupStatusText)}</p>`;
  const presence = backupSectionPresence();
  const atlasAvailable = Boolean(presence.atlas);
  const sectionSummary = `<ul class="tiny" id="backupSectionList">
  <li><strong>Finance &amp; Analytics</strong> — available (localStorage): progress, attempts, help events, notes, simulator games and unreadable raw parts kept for recovery.</li>
  <li><strong>Python workspace</strong> — available (IndexedDB): code and project revision history, attempts, hints, evaluation references and multi-file projects.</li>
  <li><strong>ATLAS</strong> — ${atlasAvailable ? "available (dedicated IndexedDB, local development opt-in <code>?atlas=1</code>): HTML/CSS drafts, revision history, attempts, help events, evaluation references and project, plus saved JavaScript Module 2 drafts, code revisions, evaluated attempts and assistance history. Saved JavaScript data is preserved and included in native ATLAS v2 and global version 2 backups even when the JavaScript editor is disabled in this URL." : "<strong>unavailable in this normal mode</strong>: ATLAS is disabled and exposed only with the local development opt-in <code>?atlas=1</code> on loopback. A complete global version 2 backup cannot be produced here; the version 1 compatibility export excludes ATLAS explicitly."}</li>
  <li><strong>Preferences</strong> — available (localStorage): supported theme and Python editor preferences.</li>
  </ul>`;
  const primaryButtons = atlasAvailable
    ? btn("Export all my Skilltrail data (global v2)", "global-export", true) + btn("Export global v1 compatibility (QA6 — no ATLAS)", "global-export-v1")
    : btn("Export all my Skilltrail data (global v1 compatibility — ATLAS unavailable)", "global-export", true) + btn("Export global v1 compatibility (QA6 — no ATLAS)", "global-export-v1");
  return (
    heading("DATA & RECOVERY", "Backup & restore", "Save or restore all of your Skilltrail Academy data stored in this browser.") +
    globalOutcomeHtml() +
    globalJournalHtml() +
    status +
    `<div class="section panel" id="exportPanel"><h2>Export</h2>
  <p class="muted tiny"><strong>Export all my Skilltrail data</strong> with a global backup. ${atlasAvailable ? "Global version 2 includes Finance &amp; Analytics, the Python workspace, ATLAS (including saved JavaScript Module 2 work, preserved even when the JavaScript editor is disabled) and supported preferences; a separate version 1 compatibility export remains available for QA6 and does not contain ATLAS." : "In this normal mode ATLAS is disabled and its section is unavailable, so a complete global version 2 backup cannot be produced here. The export button creates an explicit global version 1 compatibility backup for Finance &amp; Analytics, the Python workspace and supported preferences; ATLAS is not included."}</p>
  ${sectionSummary}
  <div class="actions">${globalBusy ? '<span class="tag">Working…</span>' : primaryButtons}</div>
  <p class="tiny muted">A local backup is a practice record, not a certificate and not tamper-proof. Keep it private. Version 1 compatibility exports stay readable and importable; version 2 adds the ATLAS section additively.</p>
  <h2 style="margin-top:18px">Advanced exports</h2>
  <div class="actions">${globalBusy ? "" : btn("Export Finance data only", "global-export-finance") + btn("Export Python work only", "global-export-python") + (atlasAvailable ? btn("Export ATLAS work only", "global-export-atlas") : "")}</div>
  <p class="tiny muted">Finance-only, Python-only and ATLAS-only native backups remain available. Their dedicated restore controls are in the Skill passport (Finance), the Python workspace and the ATLAS module. Raw draft recovery for an unsaved ATLAS draft remains on the ATLAS page and is never presented as a validated native backup.</p></div>` +
    `<div class="section panel" id="importPanel"><h2>Restore or merge a backup</h2>
  <p class="muted tiny">Select a Skilltrail global backup (version 1 or version 2). All sections are validated and previewed before anything changes. Existing records and preferences are kept when they conflict; nothing is overwritten silently. Imports are idempotent, and old Finance-only, Python-only or ATLAS-only exports still use their dedicated restore controls. A version 2 backup containing ATLAS is refused before any write when the ATLAS adapter is unavailable in this normal mode.</p>
  <label class="tiny">Restore or merge a backup <input type="file" id="globalImportFile" accept=".json,application/json"${globalBusy ? " disabled" : ""}></label>
  <div id="globalImportPreview" role="status" aria-live="polite">${globalPreviewHtml()}</div></div>` +
    `<div class="section panel"><h2>Limits and recovery</h2>
  <p class="tiny muted" id="globalLimitsNote"><strong>Global version 1 compatibility (QA6) limits:</strong> Finance and Python sections are limited to 5,000,000 JavaScript characters each (historical character count, not UTF-8 bytes) and the global file to ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} UTF-8 bytes; no per-section UTF-8 limit is applied to version 1. A valid QA6 version 1 backup with a Unicode section over 5,000,000 UTF-8 bytes but under 5,000,000 JavaScript characters remains readable, importable and re-exportable without truncation. Version 1 never includes ATLAS.</p>
  <p class="tiny muted" id="globalV2LimitsNote"><strong>Global version 2 (complete) limits:</strong> the global file is limited to ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} UTF-8 bytes of the final indented JSON; Finance, Python and ATLAS sections each have a strict limit of 5,000,000 UTF-8 bytes (ATLAS measured on its canonical indented native backup). If a section exceeds a version 2 limit, no data is truncated: the version 2 export is refused with an explicit message, and the global version 1 compatibility export and native Finance, Python and ATLAS exports remain available.</p>
  <p class="tiny muted">Finance (localStorage), Python (IndexedDB), ATLAS (dedicated IndexedDB) and preferences are separate browser stores and engines: an import is applied section by section with a small SHA-256-bound recovery journal, not as one cross-engine transaction. If an import fails or the page closes early, select the same backup again to finish; already imported records are skipped. Global version 1 backups and journals remain readable and importable.</p></div>`
  );
}
async function exportGlobal({ version = null } = {}) {
  if (globalBusy) return;
  const presence = backupSectionPresence();
  const targetVersion = version ?? (presence.atlas && presence.finance && presence.python ? VERSION_V2 : VERSION_V1);
  if (targetVersion === VERSION_V2 && !presence.atlas) {
    globalOutcome = null;
    backupStatusKind = "error";
    backupStatusText =
      "Global export failed: ATLAS is disabled in this normal mode, so its section is unavailable. No complete global version 2 backup was produced. Use the explicit global version 1 compatibility export (Finance & Analytics, Python workspace and supported preferences; ATLAS is not included).";
    if (page === "backup") render();
    return;
  }
  globalBusy = true;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText =
    targetVersion === VERSION_V2
      ? "Preparing global version 2 backup: waiting for Finance, Python and ATLAS saves to finish…"
      : "Preparing global version 1 compatibility backup: waiting for Python saves to finish…";
  if (page === "backup") render();
  try {
    const at = new Date().toISOString();
    if (targetVersion === VERSION_V2) {
      // Wait for confirmed writes in each lab before reading its section. No
      // section is read from an unconfirmed/error/read-only state for a file
      // presented as a complete global version 2 backup.
      if (!tabWritable || store.blocked()) {
        throw Error("Finance saving is disabled in this tab (another tab active, storage failure or unreadable saved data). A complete global version 2 backup requires the active writable tab; no complete backup was produced.");
      }
      if (!store.save()) throw Error("Finance data could not be saved and confirmed in browser storage. No complete global version 2 backup was produced.");
      const finance = exportBundle(store.raw(), state, at);
      const python = await pythonUI.exportCompleteBackup(at);
      const atlas = await atlasUI.exportCompleteBackup(at);
      const preferences = readPreferences(prefStorage());
      const envelope = buildGlobalBackup({ version: VERSION_V2, finance, python, atlas: atlas.backup, preferences, exportedAt: at });
      const text = serializeGlobalBackup(envelope);
      if (new TextEncoder().encode(text).length > MAX_GLOBAL_BACKUP_BYTES) throw Error("Global version 2 backup is larger than the supported UTF-8 byte limit.");
      downloadText(`skilltrail-academy-global-backup-v2-${at.slice(0, 10)}.json`, text);
      backupStatusKind = "success";
      backupStatusText = `Global backup complete and download started: global version 2 — Finance & Analytics, Python workspace, ATLAS (including saved JavaScript Module 2 work) and supported preferences (${at.slice(0, 10)}).`;
    } else {
      const python = await pythonUI.exportNativeBackup(at);
      const finance = exportBundle(store.raw(), store.unreadable().length ? null : state, at);
      const envelope = buildGlobalBackup({ version: VERSION_V1, finance, python, preferences: readPreferences(prefStorage()), exportedAt: at });
      const text = serializeGlobalBackup(envelope);
      if (new TextEncoder().encode(text).length > MAX_GLOBAL_BACKUP_BYTES) throw Error("Global backup is larger than the supported UTF-8 byte limit.");
      downloadText(`skilltrail-academy-global-backup-${at.slice(0, 10)}.json`, text);
      backupStatusKind = "success";
      backupStatusText = `Global backup complete and download started: global version 1 compatibility backup — Finance & Analytics, Python workspace and supported preferences (${at.slice(0, 10)}). ATLAS is not included in this version 1 export.`;
    }
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = "Global export failed: " + (e?.message ?? e) + " No complete global backup was produced.";
  } finally {
    globalBusy = false;
    if (page === "backup") render();
  }
}
async function exportPythonOnly() {
  if (globalBusy) return;
  globalBusy = true;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText = "Preparing Python backup: waiting for saves to finish…";
  if (page === "backup") render();
  try {
    const b = await pythonUI.exportNativeBackup();
    downloadText(`skilltrail-python-${b.exportedAt.slice(0, 10)}.json`, JSON.stringify(b, null, 1));
    backupStatusKind = "success";
    backupStatusText = `Python-only backup complete and download started (${b.exportedAt.slice(0, 10)}). It does not include Finance data.`;
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = "Python export failed: " + (e?.message ?? e) + " No Python backup was produced.";
  } finally {
    globalBusy = false;
    if (page === "backup") render();
  }
}
async function exportAtlasOnly() {
  if (globalBusy || !atlasUI) return;
  globalBusy = true;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText = "Preparing ATLAS backup: waiting for ATLAS saves to finish…";
  if (page === "backup") render();
  try {
    const { backup, text } = await atlasUI.exportNativeBackup();
    downloadText(`skilltrail-atlas-${backup.exportedAt.slice(0, 10)}.json`, text);
    backupStatusKind = "success";
    backupStatusText = `ATLAS-only backup complete and download started (${backup.exportedAt.slice(0, 10)}). It does not include Finance, Python or preferences.`;
  } catch (e) {
    backupStatusKind = "error";
    backupStatusText = "ATLAS export failed: " + (e?.message ?? e) + " No ATLAS backup was produced.";
  } finally {
    globalBusy = false;
    if (page === "backup") render();
  }
}
async function handleGlobalFile(input) {
  const file = input.files?.[0];
  if (!file || globalBusy) return;
  globalImport = null;
  globalPreviewError = "";
  globalOutcome = null;
  journalConflict = null;
  backupStatusKind = "status";
  backupStatusText = "Checking backup…";
  if (file.size > MAX_GLOBAL_BACKUP_BYTES) {
    globalPreviewError = `File too large (${file.size.toLocaleString("en-GB")} bytes; limit ${MAX_GLOBAL_BACKUP_BYTES.toLocaleString("en-GB")} bytes).`;
    backupStatusText = "";
    try {
      input.value = "";
    } catch {}
    if (page === "backup") render();
    return;
  }
  globalBusy = true;
  if (page === "backup") render();
  try {
    const text = await file.text();
    const sha = await sha256Text(text);
    let existing = null;
    try {
      existing = readImportJournal(prefStorage());
    } catch {}
    if (existing && !journalMatchesBackup(existing, sha)) {
      // Never replace an interrupted import's journal with a different file.
      journalConflict = { fileName: file.name, hash: sha, existing };
      backupStatusText = "";
      try {
        input.value = "";
      } catch {}
      return;
    }
    // Validate the whole file and adapter availability BEFORE writing anything:
    // a v2 backup containing ATLAS is refused here when ATLAS is unavailable.
    const parsed = parseGlobalBackup(text, { availableSections: backupAvailableSections() });
    if (parsed.version === VERSION_V2 && !atlasUI) {
      throw Error("This global version 2 backup contains an ATLAS section, but the ATLAS adapter is not available in this mode. Nothing was imported and no section was written.");
    }
    // Only after full validation do pending lab drafts get flushed so the
    // preview reflects confirmed native state.
    await pythonUI.flushPending();
    if (parsed.version === VERSION_V2) await atlasUI.flushPendingForGlobal();
    const current = {
      financeState: state,
      pythonData: await pythonUI.dataSnapshot(),
      preferenceRaw: readPreferenceRaw(prefStorage()),
      ...(parsed.version === VERSION_V2 ? { atlasState: await atlasUI.backupSnapshot() } : {}),
    };
    const preview = previewGlobalImport(parsed, current);
    globalImport = { parsed, preview, fileName: file.name, size: file.size, sha256: sha, resuming: Boolean(existing) };
    backupStatusText = "";
  } catch (e) {
    globalPreviewError = e?.message ?? String(e);
    globalImport = null;
    journalConflict = null;
    backupStatusText = "";
    try {
      input.value = "";
    } catch {}
  } finally {
    globalBusy = false;
    if (page === "backup") {
      render();
      $("globalImportPreview")?.querySelector("button")?.focus();
    }
  }
}
async function confirmGlobalImport() {
  if (!globalImport || globalBusy) return;
  if (!tabWritable) {
    globalPreviewError = "This tab is read-only (another tab is active). Reload it before importing.";
    render();
    return;
  }
  const { parsed, sha256 } = globalImport;
  globalBusy = true;
  journalConflict = null;
  globalOutcome = null;
  backupStatusKind = "status";
  backupStatusText = "Importing all sections…";
  render();
  const applyFinanceSection = async (p) => {
    if (!tabWritable || store.blocked()) throw Error("Finance saving is disabled in this tab (other tab active or storage failure).");
    const before = structuredClone(state);
    try {
      const merged = mergeFinanceIntoState(state, p.finance.records, p.finance.session);
      for (const m of merged.session.restored) delete results[m];
      if (!store.save()) throw Error("Finance data could not be saved; existing saved Finance data is unchanged.");
      return { ok: true, added: merged.report.added, extended: merged.report.extended ?? 0, duplicates: merged.report.duplicates, conflicts: merged.report.conflicts.length, restored: merged.session.restored, kept: merged.session.kept };
    } catch (e) {
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, before);
      throw Error(e?.message ?? "Finance data could not be saved; existing saved Finance data is unchanged.");
    }
  };
  const applyPythonSection = async (p) => {
    const report = await pythonUI.applyBackupText(p.python.text);
    return { ok: true, revisions: report.revisions, attempts: report.attempts, help: report.help, duplicates: report.duplicates, conflicts: report.conflicts.length, updated: report.updated ?? 0, dropped: report.dropped ?? 0 };
  };
  const applyAtlasSection = async (p) => {
    if (!atlasUI) throw Error("The ATLAS adapter is not available in this mode. Existing saved ATLAS work is unchanged.");
    if (!tabWritable) throw Error("ATLAS saving is disabled in this tab (read-only or another tab active). Existing saved ATLAS work is unchanged.");
    const report = await atlasUI.applyNativeBackup(p.atlas.backup);
    return { ok: true, ...report };
  };
  const applyPreferencesSection = (p) => {
    if (!tabWritable) throw Error("Preferences saving is disabled in this tab (read-only or another tab active).");
    const r = applyPreferences(prefStorage(), p.preferences);
    if (r.applied.includes("theme")) setTheme(p.preferences.theme === "dark", true);
    return { ok: true, added: r.added.length, applied: r.applied, duplicates: r.duplicates.length, conflicts: r.conflicts.length };
  };
  let result;
  try {
    result = await applyGlobalImport({
      parsed,
      backupSha256: sha256,
      journalStorage: prefStorage(),
      applyFinance: applyFinanceSection,
      applyPython: applyPythonSection,
      ...(parsed.version === VERSION_V2 ? { applyAtlas: applyAtlasSection } : {}),
      applyPreferences: applyPreferencesSection,
    });
  } catch (e) {
    result = { ok: false, partial: false, results: {}, error: e?.message ?? String(e), journal: null, journalError: null };
  }
  globalImport = null;
  globalBusy = false;
  backupStatusText = "";
  const lines = [];
  const r = result.results ?? {};
  if (result.error) lines.push(result.error);
  if (r.finance)
    lines.push(
      r.finance.ok
        ? `Finance & Analytics: imported ${r.finance.added} new record${r.finance.added === 1 ? "" : "s"}${r.finance.extended ? ` (${r.finance.extended} game${r.finance.extended === 1 ? "" : "s"} continued)` : ""}; ${r.finance.duplicates} already present; ${r.finance.conflicts} conflict${r.finance.conflicts === 1 ? "" : "s"} kept current.${r.finance.restored?.length ? " Open exercise restored: " + registry.describeSessionSlots(r.finance.restored).join(", ") + "." : ""}${r.finance.kept?.length ? " Current open exercise kept: " + registry.describeSessionSlots(r.finance.kept).join(", ") + "." : ""}`
        : `Finance & Analytics: failed — ${r.finance.error || "not saved"}. Existing saved Finance data is unchanged.`,
    );
  if (r.python)
    lines.push(
      r.python.ok
        ? `Python workspace: imported ${r.python.revisions} code/file revision${r.python.revisions === 1 ? "" : "s"}, ${r.python.attempts} attempt${r.python.attempts === 1 ? "" : "s"}, ${r.python.help} help record${r.python.help === 1 ? "" : "s"}; ${r.python.duplicates} already present; ${r.python.conflicts} conflict${r.python.conflicts === 1 ? "" : "s"} kept current.`
        : `Python workspace: failed — ${r.python.error || "not saved"}. Existing saved Python work is unchanged.`,
    );
  if (r.atlas)
    lines.push(
      r.atlas.ok
        ? `ATLAS: imported ${r.atlas.added} new record${r.atlas.added === 1 ? "" : "s"} (${r.atlas.drafts?.added ?? 0} HTML/CSS draft${(r.atlas.drafts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.revisions?.added ?? 0} HTML/CSS revision${(r.atlas.revisions?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.attempts?.added ?? 0} HTML/CSS attempt${(r.atlas.attempts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.helpEvents?.added ?? 0} HTML/CSS help event${(r.atlas.helpEvents?.added ?? 0) === 1 ? "" : "s"}${r.atlas.javascript ? `, ${r.atlas.javascript.added} JavaScript record${r.atlas.javascript.added === 1 ? "" : "s"} (${r.atlas.javascript.drafts?.added ?? 0} draft${(r.atlas.javascript.drafts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.revisions?.added ?? 0} code revision${(r.atlas.javascript.revisions?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.attempts?.added ?? 0} evaluated attempt${(r.atlas.javascript.attempts?.added ?? 0) === 1 ? "" : "s"}, ${r.atlas.javascript.assistanceEvents?.added ?? 0} assistance event${(r.atlas.javascript.assistanceEvents?.added ?? 0) === 1 ? "" : "s"})` : ""}); ${r.atlas.duplicates} already present; ${r.atlas.conflicts} conflict${r.atlas.conflicts === 1 ? "" : "s"} kept current.${r.atlas.dropped ? ` ${r.atlas.dropped} old revision${r.atlas.dropped === 1 ? "" : "s"} exceeded the native history cap.` : ""}`
        : `ATLAS: failed — ${r.atlas.error || "not saved"}. Existing saved ATLAS work is unchanged.`,
    );
  if (r.preferences)
    lines.push(
      r.preferences.ok
        ? `Preferences: added ${r.preferences.applied?.length ?? 0} (${(r.preferences.applied ?? []).join(", ") || "none"}); ${r.preferences.duplicates} already present; ${r.preferences.conflicts} conflict${r.preferences.conflicts === 1 ? "" : "s"} kept current.`
        : `Preferences: failed — ${r.preferences.error || "not saved"}.`,
    );
  if (result.journal) lines.push("Recovery notice kept: select the same backup file again to finish; already imported records are skipped and existing data is never overwritten.");
  if (result.journalError) lines.push("Recovery journal warning: " + result.journalError);
  if (result.ok) {
    globalOutcome = { kind: "success", title: "Global import complete.", lines };
  } else {
    globalOutcome = { kind: "error", title: result.partial ? "Global import incomplete — review the section results." : "Global import failed — no success was saved.", lines };
  }
  render();
  $("globalOutcome")?.querySelector("p")?.focus?.();
}
document.addEventListener("change", async (e) => {
  if (e.target.id === "globalImportFile") {
    await handleGlobalFile(e.target);
    return;
  }
  if (e.target.id !== "importFile" || !e.target.files[0]) return;
  const file = e.target.files[0];
  try {
    if (file.size > 5_000_000) throw Error("File too large.");
    const parsed = parseBackup(await file.text());
    importing = { parsed, preview: previewImport(state, parsed.records) };
  } catch (err) {
    importing = { error: err.message };
  }
  importResult = "";
  $("importPreview").innerHTML = importView();
  $("importPreview").querySelector("button")?.focus();
});
document.addEventListener("keydown", (e) => registry.dispatchKeydown(e));
document.addEventListener("change", (e) => registry.dispatchChange(e.target));
document.addEventListener("focusin", (e) => registry.dispatchFocusin(e.target));
document.addEventListener("input", (e) => {
  registry.dispatchInput(e.target);
  const t = e.target;
  if (t.id === "search") $("formulaList").innerHTML = formulaItems(t.value);
  if (t.form?.id === "answers") drafts[mode][t.name] = t.value;
  if (t.id === "decision") drafts.pro.note = t.value;
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  if (registry.submit(form)) return;
  const values = Object.fromEntries(new FormData(form));
  if (form.id === "calc") {
    const r = compute(values.left, values.op, values.right);
    const rounded = r === null ? null : round2(r);
    form.querySelector("output").textContent =
      r === null ? "Use valid numbers and a nonzero divisor." : fmtPlain(rounded);
    $("calcExact").textContent =
      r !== null && r !== rounded ? "Rounded to 2 decimals. Exact: " + String(+r.toPrecision(12)) : "";
    form.querySelector('[data-action="calc-reuse"]').hidden = r === null;
    form.dataset.result = r === null ? "" : String(+r.toPrecision(12));
    return;
  }
  if (form.id !== "answers" || results[mode]) return;
  const read = Object.fromEntries(Object.keys(values).map((k) => [k, readAnswer(values[k], k)]));
  const invalid = Object.keys(values).filter(
    (k) => read[k].error || parseAnswer(read[k].text) === null,
  );
  const unitError = invalid.map((k) => read[k].error).find(Boolean);
  for (const k of Object.keys(values))
    form.elements[k].setAttribute("aria-invalid", invalid.includes(k));
  if (invalid.length) {
    $("error").textContent =
      unitError ??
      "Enter a number in every field, with at most two decimal places and no thousands separators.";
    form.elements[invalid[0]].focus();
    return;
  }
  results[mode] = submit(state, mode, values);
  if (mode === "pro" && drafts.pro.note !== undefined) note();
  else store.save();
  go("workspace", "#review");
});
document.addEventListener("click", (e) => {
  // Library: the definition and the worked example are two levels of help
  // (with reference / guided), recorded separately for that metric only.
  const detail = e.target.closest("summary")?.parentElement;
  if (detail && !detail.open && detail.dataset.lesson) {
    const l = lessonById[detail.dataset.lesson];
    const modes = help(state, "definition", lessonSkills(l), l.title + " formula");
    store.save();
    if ($("aid"))
      $("aid").textContent = modes.length
        ? modes.map((m) => (m === "train" ? "Training" : m === "pro" ? "Deep work" : "Open exercise")).join(" and ") + " · reference recorded for " + l.title + "."
        : "No open case uses this formula. Noted as recent study.";
  }
  const entry = detail?.dataset.index ?? detail?.dataset.example;
  if (detail && !detail.open && entry !== undefined) {
    const i = Number(entry);
    const example = detail.dataset.example !== undefined;
    const modes = help(
      state,
      example ? "worked-example" : "definition",
      [metricSkill[keys[i]]],
      formulas[i][0] + (example ? " worked example" : ""),
    );
    store.save();
    if ($("aid"))
      $("aid").textContent = modes.length
        ? modes.map((m) => (m === "train" ? "Training" : "Deep work")).join(" and ") +
          (example ? " · worked example" : " · reference") + " recorded for " + formulas[i][0] + " only."
        : "No open case uses this formula. Noted as recent study.";
  }
  const a = e.target.closest("[data-action]")?.dataset.action;
  if (!a) return;
  if (registry.click(a)) return;
  if (nav.some(([k]) => k === a)) return go(a);
  if (a.startsWith("session-")) {
    session = Number(a.slice(8));
    return go("home", ".selected");
  }
  if (a.startsWith("mode-")) return setMode(a.slice(5));
  if (a.startsWith("lab-")) {
    const lab = registry.at(Number(a.slice(4)));
    if (!lab) return;
    if (lab.status === "available") return go(lab.navigation.homePage);
    go("lab", "#labNote");
    $("labNote").textContent = lab.name + " is planned.";
    return;
  }
  switch (a) {
    case "theme":
      setTheme(!document.body.classList.contains("dark"), true);
      break;
    case "start":
      setMode(["learn", "train", "pro"][session]);
      break;
    case "professional":
      setMode("pro");
      break;
    case "reveal":
      step = 1;
      setMode("learn");
      break;
    case "step-next":
    case "step-back":
      step += a === "step-next" ? 1 : -1;
      lessonSeen();
      store.save();
      go("workspace", ".lesson h2");
      break;
    case "calc-reuse": {
      const form = $("calc");
      form.elements.left.value = form.dataset.result;
      form.elements.right.value = "";
      form.elements.right.focus();
      break;
    }
    case "answer-focus":
      $("answers").elements.paidMediaCAC.focus();
      break;
    case "hint": {
      const p = state.pending.train;
      if (p.hint === 3) return setMode("learn");
      p.hint++;
      help(
        state,
        ["hint", "definition", "solution"][p.hint - 1],
        [metricSkill.paidMediaCAC],
        "CAC hint " + p.hint,
      );
      store.save();
      go("workspace", "#hint");
      break;
    }
    case "retry":
    case "next": {
      if (mode === "pro" && drafts.pro.note !== undefined) note();
      if (a === "next" && !nextCase(state, mode)) {
        $("warning").textContent = "Case limit reached.";
        return;
      }
      drafts[mode] = {};
      delete results[mode];
      setMode(mode);
      break;
    }
    case "note":
      $("saved").textContent = note()
        ? "Saved locally."
        : "In memory only. Export before leaving.";
      break;
    case "export":
      download();
      break;
    case "global-export":
      return void exportGlobal();
    case "global-export-v1":
      return void exportGlobal({ version: VERSION_V1 });
    case "global-export-v2":
      return void exportGlobal({ version: VERSION_V2 });
    case "global-export-atlas":
      return void exportAtlasOnly();
    case "global-export-finance": {
      if (globalBusy) break;
      try {
        const b = download();
        globalOutcome = null;
        backupStatusKind = "success";
        backupStatusText = `Finance-only backup complete and download started (${b.exportedAt.slice(0, 10)}). It does not include Python work.`;
      } catch (e) {
        backupStatusKind = "error";
        backupStatusText = "Finance export failed: " + (e?.message ?? e) + " No Finance backup was produced.";
      }
      if (page === "backup") render();
      break;
    }
    case "global-export-python":
      return void exportPythonOnly();
    case "global-import-cancel":
      globalImport = null;
      globalPreviewError = "";
      globalOutcome = null;
      journalConflict = null;
      backupStatusText = "";
      if (page === "backup") render();
      break;
    case "global-journal-abandon": {
      if (globalBusy) break;
      if (!tabWritable) {
        backupStatusKind = "error";
        backupStatusText = "This tab is read-only (another tab is active); it cannot abandon the recovery notice.";
        if (page === "backup") render();
        break;
      }
      try {
        if (!abandonImportJournal(prefStorage())) throw Error("The recovery notice could not be cleared by browser storage.");
        journalConflict = null;
        globalImport = null;
        globalPreviewError = "";
        backupStatusKind = "status";
        backupStatusText = "";
        globalOutcome = { kind: "success", title: "Recovery notice abandoned.", lines: ["Only the recovery notice was cleared. Data already imported were kept; nothing was deleted. You can now select a backup file."] };
      } catch (e) {
        backupStatusKind = "error";
        backupStatusText = "Could not abandon the recovery notice: " + (e?.message ?? e);
      }
      if (page === "backup") render();
      break;
    }
    case "global-import-confirm":
      return void confirmGlobalImport();
    case "resume-writing":
      // QA-002: this tab now holds the lock (the other tab closed). Drafts
      // typed here while read-only are kept for the reloaded page, which
      // saves them as new revisions (history keeps every earlier one).
      pythonUI.keepDraft();
      atlasUI?.keepDraft?.();
      {
        const guard = atlasUI?.resumeGuard?.();
        if (guard && !guard.ok) {
          $("warning").innerHTML = `<strong>Resume paused.</strong> ${esc(guard.reason ?? "A pending assistance event could not be kept for the reload.")} ${btn("Resume saving here", "resume-writing")}`;
          break;
        }
      }
      location.reload();
      break;
    case "import-cancel":
      importing = null;
      importResult = "";
      $("importPreview").innerHTML = importView();
      break;
    case "import-confirm": {
      const report = applyImport(state, importing.parsed.records);
      let restored = "";
      if ($("restoreSession")?.checked) {
        const r = restoreSession(state, importing.parsed.session);
        for (const [k, v] of Object.entries(importing.parsed.prefs))
          if (k === THEME_KEY) setTheme(v === "dark", true);
        restored =
          " Case numbers restored." +
          (r.restored.length ? ` Open exercise restored: ${registry.describeSessionSlots(r.restored).join(", ")}.` : "") +
          (r.kept.length ? ` Your current open exercise was kept: ${registry.describeSessionSlots(r.kept).join(", ")}.` : "");
        for (const m of r.restored) delete results[m];
      }
      const ok = store.save();
      importing = null;
      importResult = `<p class="notice">${ok ? `Imported ${report.added} record${report.added === 1 ? "" : "s"}${report.extended ? ` and continued ${report.extended} game${report.extended === 1 ? "" : "s"}` : ""}.${restored}` : "Imported in memory only. Saving is disabled."}${report.conflicts.length ? ` ${report.conflicts.length} conflict${report.conflicts.length === 1 ? "" : "s"} kept your current version.` : ""}</p>`;
      go("skill", "#importPreview");
      break;
    }
    case "aside-ask":
      $("asideText").hidden = false;
      $("asideText").querySelector("button").focus();
      break;
    case "aside-confirm":
      if (store.setAside()) location.reload();
      else $("warning").textContent = "Could not set the save aside. Download a backup, then close other Academy tabs and try again.";
      break;
  }
});
$("theme").dataset.action = "theme";
// Display preference only: kept apart from progress so read-only tabs can
// still remember it. Defaults to the system setting.
const THEME_KEY = "skilltrail.academy.prefs.theme";
function setTheme(dark, remember) {
  // Sentier V2 (data-theme on <html>) and the historical `.dark` class on
  // <body> are kept in lockstep; the saved preference format is unchanged.
  document.body.classList.toggle("dark", dark);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  if (remember)
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {}
}
try {
  const saved = localStorage.getItem(THEME_KEY);
  setTheme(saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches, false);
} catch {}
let tabWritable = false;
// The Python workspace keeps its own storage (python/store.mjs); it shares
// only this tab's lock, so two tabs never write at the same time.
const pythonUI = createPythonUI({
  esc: (x) => esc(x),
  btn: (...a) => btn(...a),
  heading: (...a) => heading(...a),
  go: (t, f) => go(t, f),
  storage: () => {
    try {
      return window.localStorage;
    } catch {
      return { getItem: () => null, setItem: () => { throw Error("no storage"); } };
    }
  },
  writable: () => tabWritable,
  rerender: () => render(),
});
// ATLAS stays a local development prototype: disabled by default, enabled
// only on a localhost/loopback origin with the explicit ?atlas=1 opt-in.
// A normal hosted build keeps Web Development announced as planned and exposes
// no ATLAS page, action, passport section or evidence. See atlas/activation.mjs.
const atlasPreviewEnabled = isAtlasPreviewEnabled(globalThis.location);
const atlasUI = atlasPreviewEnabled
  ? createAtlasUI({
      esc: (x) => esc(x),
      btn: (...a) => btn(...a),
      heading: (...a) => heading(...a),
      go: (t, f) => go(t, f),
      writable: () => tabWritable,
      rerender: () => render(),
      isAtlasPage: () => typeof page === "string" && (page === "atlas" || page.startsWith("atlas:")),
    })
  : null;
const registry = createLabRegistry([
  createFinanceLabDefinition({ lessonsUI, renderWorkspace: () => workspace() }),
  createPythonLabDefinition({ pythonUI }),
  ...(atlasUI ? [createAtlasLabDefinition({ atlasUI })] : []),
  ...PLANNED_LABS.filter((lab) => !(atlasUI && lab.id === "web-development")),
]);
// UX-003: optional, same-origin static metadata generated by packaging; local
// files or standalone builds fall back honestly without inventing a version.
loadVersion().then((loaded) => showVersion(document.getElementById("versionBadge"), loaded));
function start(writable) {
  tabWritable = writable;
  let storage;
  try {
    storage = window.localStorage;
  } catch {}
  store = openStore(
    storage,
    writable,
    (message) => ($("warning").textContent = message),
  );
  state = store.state;
  $("recovery").innerHTML = recovery();
  const differ = store.conflicts().length;
  if (differ)
    $("recovery").insertAdjacentHTML(
      "beforeend",
      `<p class="tiny">${differ} record${differ === 1 ? "" : "s"} from an older save differ${differ === 1 ? "s" : ""} from the version already saved here. The saved version was kept; the older save is unchanged. ${btn("Export backup", "export")}</p>`,
    );
  returnMode = Object.keys(state.pending).at(-1);
  render();
  pythonUI.prepare();
  atlasUI?.prepare();
}
// QA-002: a read-only tab waits for the lock. When the other tab closes,
// this tab gets the lock (so no third tab can take it) and offers to resume
// saving. It does not start writing by itself: its screen may be older than
// what the other tab saved, so resuming reloads from storage first.
const LOCK = "skilltrail.finance.v2";
const holdUntilLeaving = () => new Promise((resolve) => window.addEventListener("pagehide", resolve, { once: true }));
function waitForLock() {
  navigator.locks
    .request(LOCK, () => {
      $("warning").innerHTML =
        `The other Skilltrail tab was closed. This tab can save again once it is reloaded from what is saved. ${btn("Resume saving here", "resume-writing")}<span class="tiny"> Python code and ATLAS drafts on screen are kept. Finance Lab answers and new ATLAS checks/help given in this tab since it became read-only are not.</span>`;
      return holdUntilLeaving();
    })
    .catch(() => {});
}
if (navigator.locks) {
  navigator.locks
    .request(LOCK, { ifAvailable: true }, (lock) => {
      start(Boolean(lock));
      if (lock) return holdUntilLeaving();
      waitForLock();
    })
    .catch(() => start(false));
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
} else {
  start(false);
  $("warning").textContent =
    "This browser cannot guarantee safe saving across tabs, so progress is read-only here. Please use a recent version of Chrome, Edge, Firefox or Safari. You can still export a backup.";
}
