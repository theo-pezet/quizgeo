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
import { lessonById, LESSONS, lessonSkills } from "./content/index.mjs";
import { exportBundle, parseBackup, previewImport, applyImport, restoreSession } from "./backup.mjs";
import { calculate, round2, parseAnswer } from "./finance-engine.mjs";

const icons = {
  home: '<path d="M3 10 12 3l9 7v10H3zM9 20v-7h6v7"/>',
  route:
    '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h9a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9"/>',
  lab: '<path d="M9 3h6m-5 0v7L4 20h16l-6-10V3M7 15h10"/>',
  review: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/><path d="M12 8v4l3 2"/>',
  mission:
    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6"/>',
  book: '<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1v15"/>',
  skill: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>',
  chart: '<path d="M4 20h16M6 17V9m6 8V4m6 13v-5"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  ai: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[k] +
  "</svg>";
const nav = [
  ["home", "Overview"],
  ["route", "Career path"],
  ["lab", "Laboratories"],
  ["review", "Reviews"],
  ["mission", "Missions"],
  ["book", "Formula library"],
  ["skill", "Skill passport"],
];
const labs = [
  [
    "chart",
    "Finance & Analytics",
    "Profitability, acquisition economics, statistics",
    "Available",
  ],
  ["code", "Python Workspace", "Write and run real Python, from reading to writing", "Available"],
  ["search", "SEO & GEO", "Organic acquisition and visibility", "Planned"],
  [
    "mission",
    "Paid Acquisition",
    "Campaign economics and experiments",
    "Planned",
  ],
  [
    "route",
    "Marketing Strategy",
    "Positioning, segmentation and growth",
    "Planned",
  ],
  ["code", "Web Development", "Build and ship real projects", "Planned"],
  ["ai", "AI Engineering", "AI workflows and evaluation", "Planned"],
  [
    "skill",
    "CMO Leadership",
    "Budget, teams and executive decisions",
    "Planned",
  ],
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
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const btn = (label, action, primary = false) =>
  `<button class="btn ${primary ? "primary" : ""}" data-action="${action}">${label}</button>`;
const heading = (label, title, desc) =>
  `<div class="eyebrow">${label}</div><h1>${title}</h1><p class="intro">${desc}</p>`;
const labrows = (all = false) =>
  `<div class="rows">${(all ? labs : labs.slice(0, 4)).map((l, i) => `<button class="listrow" data-action="lab-${i}"><span class="labicon">${icon(l[0])}</span><span class="grow"><strong>${l[1]}</strong><small>${l[2]}</small></span><span class="status">${l[3]}</span><span aria-hidden="true">›</span></button>`).join("")}</div>`;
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
    lessonsUI.reviewBanner() +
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
function render() {
  const pythonHtml = page.startsWith("python") ? pythonUI.render(page) : null;
  const lessonHtml = pythonHtml ?? lessonsUI.render(page);
  const active = page.startsWith("review") ? "review" : page === "workspace" || lessonHtml !== null ? "lab" : page;
  $("nav").innerHTML = nav
    .map(
      ([k, l], i) =>
        `${i === 0 ? '<div class="navlabel">Workspace</div>' : i === 5 ? '<div class="navlabel">Knowledge</div>' : ""}<button class="nav ${active === k ? "active" : ""}" ${active === k ? 'aria-current="page"' : ""} data-action="${k}">${icon(k)}${l}</button>`,
    )
    .join("");
  $("crumb").textContent =
    page === "workspace"
      ? "Finance & Analytics · CAC"
      : pythonHtml !== null
        ? pythonUI.crumb(page)
        : lessonHtml !== null
        ? lessonsUI.crumb(page)
        : nav.find((n) => n[0] === page)?.[1] || "Laboratories";
  $("main").innerHTML =
    lessonHtml !== null
      ? lessonHtml
      : page === "home"
      ? home()
      : page === "workspace"
        ? workspace()
        : page === "book"
          ? library()
          : page === "skill"
            ? passport()
            : page === "route"
              ? career()
              : page === "mission"
                ? missions()
                : heading(
                    "EXPLORE",
                    "Laboratories",
                    "Choose a domain to develop through practice.",
                  ) +
                  '<div class="section">' +
                  labrows(true) +
                  '</div><div class="notice" id="labNote">Finance & Analytics is the only available laboratory. Other laboratories are planned.</div>';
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
    `<div class="section panel"><h2>Finance & Analytics</h2><p class="muted tiny">Each row is one skill: recall (knows it), apply (computes it), interpret (explains it). It shows the best evidence so far. “Retained over time” needs two correct answers on your own, on different cases, at least ${POLICY.durable.minDaysApart} days apart. Practice results are a record of your exercises, not a professional certification.</p><div class="tablewrap"><table class="table"><thead><tr><th>Skill</th><th>Best evidence</th><th>Correct / attempted</th><th>On your own</th></tr></thead><tbody>
 ${lessonsUI.passportRows()}</tbody></table></div><p class="muted tiny">Evidence policy v${POLICY.version}</p></div>
 ${pythonUI.passport()}
 <div class="section panel"><div class="sectionhead"><h2>Backup</h2>${btn("Export backup", "export")}</div>
 <p class="muted tiny">Your progress lives only in this browser. A backup file keeps everything, including saves that could not be read. Importing adds what is missing and never replaces what you already have.</p>
 <label class="tiny">Import a backup file <input type="file" id="importFile" accept=".json,application/json"></label>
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
function download() {
  const bundle = exportBundle(store.raw(), store.unreadable().length ? null : state);
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `skilltrail-academy-backup-${bundle.exportedAt.slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener("change", async (e) => {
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
document.addEventListener("keydown", (e) => (e.target?.id === "pyCode" ? pythonUI.keydown(e) : lessonsUI.keydown(e)));
document.addEventListener("change", (e) => pythonUI.change(e.target));
document.addEventListener("focusin", (e) => lessonsUI.focusin(e.target));
document.addEventListener("input", (e) => {
  pythonUI.input(e.target);
  lessonsUI.input(e.target);
  const t = e.target;
  if (t.id === "search") $("formulaList").innerHTML = formulaItems(t.value);
  if (t.form?.id === "answers") drafts[mode][t.name] = t.value;
  if (t.id === "decision") drafts.pro.note = t.value;
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target;
  if (["item", "missionNote", "quarterMonth", "quarterDebrief"].includes(form.id)) return lessonsUI.submit(form);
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
  if (a.startsWith("l-")) return lessonsUI.click(a);
  if (a.startsWith("py-")) return pythonUI.click(a);
  if (nav.some(([k]) => k === a)) return go(a);
  if (a.startsWith("session-")) {
    session = Number(a.slice(8));
    return go("home", ".selected");
  }
  if (a.startsWith("mode-")) return setMode(a.slice(5));
  if (a.startsWith("lab-")) {
    const i = Number(a.slice(4));
    if (!i) return go("finance");
    if (labs[i]?.[1] === "Python Workspace") return go("python");
    go("lab", "#labNote");
    $("labNote").textContent = labs[i][1] + " is planned.";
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
    case "resume-writing":
      // QA-002: this tab now holds the lock (the other tab closed). Code
      // typed here while read-only is kept for the reloaded page, which
      // saves it as a new revision (history keeps every earlier one).
      pythonUI.keepDraft();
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
          (r.restored.length ? ` Open exercise restored: ${r.restored.map((m) => (m === "train" ? "Training" : "Deep work")).join(", ")}.` : "") +
          (r.kept.length ? ` Your current open exercise was kept: ${r.kept.map((m) => (m === "train" ? "Training" : "Deep work")).join(", ")}.` : "");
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
  document.body.classList.toggle("dark", dark);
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
        `The other Skilltrail tab was closed. This tab can save again once it is reloaded from what is saved. ${btn("Resume saving here", "resume-writing")}<span class="tiny"> Python code on screen is kept. Finance Lab answers given in this tab since it became read-only are not.</span>`;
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
