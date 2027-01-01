// Finance Lab interface: programme overview, chapters, lessons and lesson
// items (exercises and quick checks). Content comes from content/; this
// module only renders it and turns learner actions into progress calls.
//
// academy.mjs keeps the shell (navigation, CAC workspace, passport,
// backups) and delegates to createLessonsUI(ctx) for pages "finance",
// "chapter:<id>" and "lesson:<id>", for actions starting with "l-", and
// for the form "item".

import { groupsOf, nextHere } from "./content/groups.mjs";
import { answers, offerHtml, unsent } from "./unsent.mjs";
import { CHAPTERS, lessonById, itemOf, lessonSkills, exerciseFor } from "./content/index.mjs";
import { beginItem, openedItem, submitItem, nextItem, slotOf, help, helpOf, note, recommendation } from "./progress.mjs";
import { skillEvidence, attemptLabel, pendingLabel, POLICY } from "./evidence.mjs";
import { skills as REGISTRY } from "./skills.mjs";
import { schedule, dueReviews, startReview, reviewSlot, REVIEW } from "./review.mjs";
import { evaluateSheet, isError, sheetBounds, shiftFormula, toCSV } from "./sheet/formula.mjs";
import { cohortCurve } from "./sim/cohort.mjs";
import { customersFor, marginalCac } from "./sim/forecast.mjs";
import * as SN from "./stats/num.mjs";
import { samplingDistribution, runningRate, histogram as histo, normalDraw, abTests, peeking } from "./sim/stats.mjs";
import { stream } from "./sim/prng.mjs";
import { uuid } from "./ids.mjs";
import * as Q from "./sim/quarter.mjs";
import { openGame, gamesOf, startGame, playMonth, closeGame, replayGame, simOf, RATINGS, JUSTIFICATION_LIMIT } from "./games.mjs";
import { wordsHere } from "./trade-words.mjs";
import { cardTables } from "./card-tables.mjs";
import { levelOf, showSpaces } from "./sheet/texts.mjs";
import { dateText, isDay } from "./sheet/dates.mjs";
import { formulaLines, formulaText } from "./sheet/formula-text.mjs";
import { longDate, withLastPractised } from "./ui-kit.mjs";
import { signKey } from "./answer-sign.mjs";
import { FINANCE_MISSES, itemDone, lessonItems, missesInARow, missingBasis, nextFinanceStep, practisedLessons, solved as isSolved } from "./next-step.mjs";

const HINT_TYPES = ["hint", "definition", "solution"];
const HINT_BUTTONS = ["I need a hint", "Show the formula", "Show the calculation"];
// Several questions in a row: one line each. The words do not change, and a
// question inside quotation marks stays with its sentence.
export const questionLines = (text) => text.replace(/\? (?=[A-Z])/g, "?\0").split("\0").reduce((lines, part) => {
  const last = lines.at(-1);
  const open = last !== undefined && last.split("“").length > last.split("”").length;
  return open ? [...lines.slice(0, -1), `${last} ${part}`] : [...lines, part];
}, []);
const unitText = (u) => ({ "€": "€", "%": "%", "×": "×", pp: "points", "": "" })[u] ?? u;

export function createLessonsUI(ctx) {
  const { esc, btn, heading, calculator } = ctx;
  const results = {}; // slot -> graded result shown once
  const errors = {}; // slot -> { field: message }
  const drafts = {}; // slot -> { field: value }
  const missionDrafts = {}; // missionId -> unsaved text kept in this tab's memory
  const dirtyForms = new Set(); // in-memory mission/quarter drafts not yet saved
  const markFormDraft = (form) => {
    if (form) dirtyForms.add(form);
  };
  const clearFormDraft = (form) => {
    if (form) dirtyForms.delete(form);
  };
  const hasUnsavedDrafts = () => {
    for (const [id, text] of Object.entries(missionDrafts)) {
      const l = lessonById[id];
      const saved = l ? recommendation(st(), noteKey(l)) ?? "" : "";
      if (text !== saved) return true;
    }
    for (const form of [...dirtyForms]) {
      if (!form?.isConnected) dirtyForms.delete(form);
      else return true;
    }
    return Object.values(drafts).some((d) => d && Object.values(d).some((v) => String(v ?? "").trim() !== ""));
  };
  let tab = "learn";
  let currentLesson = null;
  let currentPage = "finance";
  const currentItem = {}; // lessonId -> exercise id shown in Practice
  const shownExample = new Set();
  const exercise = (ref) => {
    try {
      return exerciseFor(ref.generator);
    } catch {
      return null;
    }
  };

  const st = () => ctx.state();
  // Formulas list several equations separated by wide spaces: one per line.
  const lines = (t) => t.split(/\s{3,}/).map(esc).join("<br>");
  const attemptsOf = (lessonId) => st().attempts.filter((a) => a.lessonId === lessonId || (lessonId === "acq.cac" && a.mode !== "exercise"));

  function status(lesson) {
    const done = attemptsOf(lesson.id).length;
    const items = lessonItems(lesson).length;
    const practised = new Set(attemptsOf(lesson.id).map((a) => itemDone(a.itemId ?? ""))).size;
    if (lesson.kind === "workspace") return done ? `${done} attempt${done === 1 ? "" : "s"}` : "Not started";
    return practised ? `${practised}/${items} practised` : "Not started";
  }

  // ---------- Pages ----------

  function overview() {
    const last = st().prefs?.last;
    const lastLesson = last && lessonById[last.lessonId];
    return (
      heading("FINANCE & ANALYTICS", "Finance & Marketing Analytics", "Nine chapters, from the arithmetic behind KPIs to executive decisions. Start anywhere: prerequisites are recommendations, not locks.") +
      (lastLesson ? `<div class="section notice"><strong>Continue where you left off:</strong> ${esc(lastLesson.title)} ${btn("Resume →", "l-lesson-" + lastLesson.id, true)}</div>` : "") +
      reviewBanner() +
      `<div class="section"><div class="rows">${CHAPTERS.map((c, i) => {
        const available = c.lessons.length > 0;
        return `<button class="listrow" data-action="l-chapter-${c.id}"${available ? "" : ' aria-disabled="true"'}><span class="labicon" aria-hidden="true">${i + 1}</span><span class="grow"><strong>${esc(c.title)}</strong><small>${esc(c.summary)}</small></span><span class="status">${available ? (c.planned.length ? "Partly available" : "Available") : "Planned"}</span><span aria-hidden="true">›</span></button>`;
      }).join("")}</div></div>`
    );
  }

  function chapter(id) {
    const c = CHAPTERS.find((x) => x.id === id);
    if (!c) return overview();
    const n = CHAPTERS.indexOf(c) + 1;
    const next = nextHere(c, (lid) => attemptsOf(lid).length > 0);
    return (
      `<div class="actions back">${btn("← All chapters", "l-overview")}</div>` +
      heading(`CHAPTER ${n}`, esc(c.title), esc(c.summary)) +
      (next ? `<div class="section notice"><strong>Next in this chapter:</strong> ${esc(lessonById[next].title)}<div class="actions">${btn("Open the lesson", "l-lesson-" + next, true)}</div></div>` : "") +
      groupsOf(c)
        .filter(([, ids]) => ids.length)
        .map(([title, ids]) => `<div class="section">${title ? `<h2>${esc(title)}</h2>` : ""}<div class="rows">${ids
            .map((lid) => {
              const l = lessonById[lid];
              const pre = l.prerequisites.map((p) => lessonById[p]?.title).filter(Boolean);
              return `<button class="listrow" data-action="l-lesson-${l.id}"><span class="grow"><strong>${esc(l.title)}</strong><small>${esc(l.summary)} ${l.minutes} min${pre.length ? " · Builds on: " + esc(pre.join(", ")) : ""}</small></span><span class="status">${status(l)}</span><span aria-hidden="true">›</span></button>`;
            })
            .join("")}</div></div>`)
        .join("") +
      ((c.missions ?? []).length
        ? `<div class="section"><h2>Professional mission${c.missions.length > 1 ? "s" : ""}</h2><div class="rows">${c.missions
            .map((mid) => {
              const m = lessonById[mid];
              return `<button class="listrow" data-action="l-lesson-${m.id}"><span class="grow"><strong>${esc(m.title)}</strong><small>${esc(m.summary)} About ${m.minutes} min · Builds on: ${esc(m.prerequisites.map((p) => lessonById[p]?.title).filter(Boolean).join(", "))}</small></span><span class="status">${missionStatus(m)}</span><span aria-hidden="true">›</span></button>`;
            })
            .join("")}</div></div>`
        : "") +
      (c.planned.length
        ? `<div class="section"><h2>Planned in this chapter</h2><ul class="muted">${c.planned.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>${c.meanwhile ? `<p class="muted">Already explained in another chapter: <strong>${esc(lessonById[c.meanwhile].title)}</strong>.</p><div class="actions">${btn("Open that lesson", "l-lesson-" + c.meanwhile)}</div>` : ""}</div>`
        : "")
    );
  }

  function lessonPage(id) {
    const l = lessonById[id];
    if (!l) return overview();
    if (l.kind === "mission") return mission(l);
    const c = CHAPTERS.find((x) => x.id === l.chapter);
    return (
      `<div class="actions back">${btn("← " + esc(c.title), "l-chapter-" + c.id)}</div>` +
      heading(esc(c.title.toUpperCase()), esc(l.title), esc(l.summary)) +
      (l.mobile ? `<p class="tiny muted" id="seenOnMobile">Seen on mobile: <span class="tag">${esc(l.mobile.title)}</span></p>` : "") +
      `<div class="tabs" role="group" aria-label="Lesson part">${[
        ["learn", "Learn · no calculation"],
        ["practice", "Practice"],
      ]
        .map(([k, label]) => `<button class="${tab === k ? "active" : ""}" aria-pressed="${tab === k}" data-action="l-tab-${k}">${label}</button>`)
        .join("")}</div>` +
      (tab === "learn" ? learn(l) : practice(l))
    );
  }

  // The words of the job that another lesson teaches: their meaning, here.
  function wordsHtml(l) {
    const words = wordsHere(l);
    return words.length ? `<details class="wordshere"><summary>Words used here: ${esc(words.map((w) => w.word).join(", "))}</summary><dl>${words.map((w) => `<dt>${esc(w.word)}${w.long ? ` <span class="muted">${esc(w.long)}</span>` : ""}</dt><dd>${esc(w.text)} <span class="muted">In French: <span lang="fr">${esc(w.fr)}</span>.</span></dd>`).join("")}</dl></details>` : "";
  }
  function learn(l) {
    const exampleOpen = shownExample.has(l.id);
    return `<div class="workspace"><div class="lesson">
 <span class="eyebrow">EXPLANATION · ${l.minutes} MIN</span>
 ${l.explain.map((p) => `<p>${formulaText(p)}</p>`).join("")}
 <div class="explain"><div class="formula">${formulaLines(l.formula.text)}</div>${l.formula.note ? `<p class="tiny muted">${lines(l.formula.note)}</p>` : ""}</div>
 ${wordsHtml(l)}
 <h2>Worked example</h2>
 <p>${formulaText(l.example.context)}</p>
 ${exampleOpen ? `<ol class="workedsteps">${l.example.steps.map((s) => `<li>${formulaText(s)}</li>`).join("")}</ol><p><strong>Answer:</strong> ${formulaText(l.example.answer)}</p>` : btn("Show the worked example", "l-example-" + l.id)}
 ${demo(l)}
 <h2>Frequent mistakes</h2>
 ${l.mistakes.map((m) => `<p><strong>${esc(m.title)}.</strong> ${formulaText(m.text)}</p>`).join("")}
 <h2>In practice</h2>
 <p>${esc(l.professional)}</p>
 <div class="actions">${btn("Practise this →", "l-tab-practice", true)}</div>
 </div><aside><div class="panel"><h3>Quick check</h3><p class="muted tiny">No calculation. Checks that the idea is clear.</p>
 ${l.checks.length ? item(l, "check") : ""}<p class="muted tiny">${l.checks.length} questions in this lesson's bank: “Try another question” draws the next one.</p></div></aside></div>`;
  }

  // ---------- Professional mission ----------
  // Graded analysis steps (ordinary items), then an open recommendation:
  // saved as a note (versions kept, included in backups), assessed by the
  // learner with a grid, compared with a model answer. Never auto-graded.
  const selfKey = (m) => `${m.id}@1#self-assessment`;
  const noteKey = (m) => `${m.id}@1`;
  const shownModel = new Set();
  function missionStatus(m) {
    const done = new Set(attemptsOf(m.id).filter((a) => Object.values(a.results).every((x) => x === "correct")).map((a) => a.itemId)).size;
    const wrote = (recommendation(st(), noteKey(m)) ?? "").trim().length > 0;
    const g = m.game ? gamesOf(st(), m.game).at(-1) : null;
    const played = g ? ` · quarter: ${g.closedAt ? "debriefed" : g.months.length === Q.MONTHS ? "played, debrief to do" : `month ${g.months.length}/${Q.MONTHS}`}` : "";
    const text = m.game ? "review" : "recommendation";
    return done || wrote || g || attemptsOf(m.id).length ? `${done}/${m.exercises.length} steps solved${played}${wrote ? ` · ${text} written` : done === m.exercises.length ? ` · ${text} to write` : ""}` : "Not started";
  }
  // What the mission relies on. Advice, never a lock: a mission can be tried first.
  function missionBasis(m) {
    const lessons = m.prerequisites.map((id) => lessonById[id]).filter(Boolean);
    const done = practisedLessons(st().attempts.filter(isSolved));
    const missing = lessons.some((l) => !done.has(l.id));
    return `<div class="notice stack" id="missionBasis"><h2 class="side-title">Lessons this mission uses</h2><ul class="atlas-path">${lessons.map((l) => `<li><button type="button" data-action="l-lesson-${l.id}"><span>${esc(l.title)}</span><span class="tiny muted">${done.has(l.id) ? "✓ practised" : `${l.minutes} min`}</span></button></li>`).join("")}</ul>${missing ? '<p class="small">Something new here? Open the lesson first. You can also try the mission now: each step has hints.</p>' : ""}</div>`;
  }
  function mission(m) {
    const c = CHAPTERS.find((x) => x.id === m.chapter);
    const current = currentItem[m.id] ?? "brief";
    const tabs = [["brief", "Brief"], ...m.exercises.map((e) => [e.id, `${e.level} · ${e.title}`]), ...(m.game ? [["quarter", "The quarter"]] : []), ["recommend", m.game ? "Quarter review" : "Recommendation"]];
    const body =
      current === "brief"
        ? `<div class="lesson">${m.brief.map((p) => `<p>${esc(p)}</p>`).join("")}${m.dossier ? table(m.dossier) : ""}${wordsHtml(m)}<p class="tag">Fictional company · invented figures</p>${missionBasis(m)}<div class="actions">${btn("Start step 1 →", `l-item-${m.id}|${m.exercises[0].id}`, true)}</div></div>`
        : current === "recommend"
          ? recommend(m)
          : current === "quarter" && m.game
            ? quarter(m)
            : `<div class="lesson">${item(m, current)}</div>`;
    return (
      `<div class="actions back">${btn("← " + esc(c.title), "l-chapter-" + c.id)}</div>` +
      heading("PROFESSIONAL MISSION", esc(m.title.replace(/^Mission: /, "")), esc(m.summary)) +
      `<div class="tabs" role="group" aria-label="Mission part">${tabs.map(([k, label]) => `<button class="${current === k ? "active" : ""}" aria-pressed="${current === k}" data-action="l-item-${m.id}|${k}">${esc(label)}</button>`).join("")}</div>` +
      `<div class="workspace">${body}<aside><div class="panel"><h2 class="side-title">Mission</h2><p class="muted tiny">${esc(missionStatus(m))}</p><p class="muted tiny">${esc(m.professional)}</p>${calculator()}</div></aside></div>`
    );
  }
  // What the corrections of the steps have shown, to write with the figures in sight.
  function stepFigures(m) {
    const value = (f) => (f.type === "choice" ? f.options[f.expected] : f.expected.toLocaleString("en-GB", { maximumFractionDigits: f.decimals }) + (f.unit && !f.label.includes(unitText(f.unit)) ? " " + unitText(f.unit) : ""));
    const steps = m.exercises.map((e) => {
      const fields = attemptsOf(m.id).filter((a) => a.itemId === e.id).at(-1)?.snapshot?.fields ?? [];
      return `<h3>${e.level} · ${esc(e.title)}</h3>${fields.length ? `<dl class="step-figures">${fields.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(String(value(f)))}</dd></div>`).join("")}</dl>` : `<p class="tiny muted">Not done yet. ${btn("Open this step", `l-item-${m.id}|${e.id}`)}</p>`}`;
    });
    return `<details id="missionFigures"><summary>Figures of your steps</summary><p class="tiny muted">The values of the corrections, whatever you had answered.</p>${steps.join("")}</details>`;
  }
  function recommend(m) {
    const rec = m.recommendation;
    const savedText = recommendation(st(), noteKey(m)) ?? "";
    const text = missionDrafts[m.id] ?? savedText;
    const checked = new Set((recommendation(st(), selfKey(m)) ?? "").split(",").filter(Boolean));
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const open = shownModel.has(m.id);
    return `<div class="lesson">
 <h2>Your recommendation</h2>
 <p class="muted tiny">Not graded automatically: several recommendations can be defensible depending on your assumptions. Only clicking <strong>Save my recommendation</strong> stores it on this device (and in backups), with its previous versions.</p>
 <p class="tiny muted" id="missionDraftNotice" role="note">Unsaved edits stay in this tab only. If the page reloads, you can bring them back here; closing the tab discards them.</p>
 ${offerHtml(m.id, savedText)}
 <ul>${rec.prompt.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
 ${stepFigures(m)}
 <form id="missionNote" data-mission="${esc(m.id)}"><label for="missionText"><strong>Recommendation</strong> <span class="muted tiny" id="wordCount">${words} words · aim for about ${rec.limit}</span></label>
 <textarea id="missionText" data-unsent="${esc(m.id)}" name="text" rows="10" maxlength="4000">${esc(text)}</textarea>
 <button class="btn primary">Save my recommendation</button> <span class="tiny muted" role="status" id="missionSaved"></span></form>
 <h2>Self-assessment</h2>
 <p class="muted tiny">Tick what your recommendation does. This is for you: it is not evidence in the passport.</p>
 <form id="missionGrid" data-mission="${esc(m.id)}"><fieldset class="choice"><legend><strong>My recommendation…</strong></legend>${rec.criteria.map((cr, i) => `<label><input type="checkbox" name="c${i}" value="${i}"${checked.has(String(i)) ? " checked" : ""}> ${esc(cr)}</label>`).join("")}</fieldset><p class="tiny muted" role="status" id="gridScore">${checked.size}/${rec.criteria.length} criteria met</p></form>
 <h2>Model answer</h2>
 ${
   open
     ? `<div class="explain">${rec.modelAnswer.map((p) => `<p>${esc(p)}</p>`).join("")}<h3>Other defensible answers</h3><ul>${rec.alternatives.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>`
     : `<p class="muted tiny">${words ? "Compare once you are done." : "Write yours first: reading the model answer before writing turns the mission into a reading exercise."}</p>${btn("Show the model answer", "l-model-" + m.id)}`
 }
 </div>`;
  }

  // ---------- Run a quarter (dynamic simulation) ----------
  // Only decisions are saved; figures are replayed from the game's seed.
  // A month is recorded once (playMonth is idempotent) and only if the
  // save succeeds, so a double click or a refresh never plays two months.
  const quarterMsg = {}; // mission id -> message shown once
  const quarterRefused = {}; // mission id -> what was typed in a month that was not played, shown once
  const eur0 = (n) => (n < 0 ? "−€" : "€") + Math.abs(Math.round(n)).toLocaleString("en-GB");
  const int0 = (n) => Math.round(n).toLocaleString("en-GB");
  const pct1 = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-GB", { maximumFractionDigits: 1 }) + "%";
  const newSeed = () => {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return 1 + (a[0] % 2147483646);
  };
  function monthsTable(view, results) {
    const cols = ["", ...view.history.map((h) => "Last Q · month " + (h.month + 3)), ...results.map((r) => "Month " + r.month)];
    const all = [...view.history, ...results];
    const row = (label, f) => [label, ...all.map(f)];
    const rows = [
      ...Q.CHANNELS.flatMap((ch) => [row(ch + " spend", (x) => eur0(x.channels[ch].spend)), row(ch + " new customers", (x) => int0(x.channels[ch].customers)), row(ch + " CAC", (x) => (x.channels[ch].customers ? eur0(x.channels[ch].spend / x.channels[ch].customers) : "—"))]),
      row("New customers", (x) => int0(x.newCustomers)),
      row("Revenue", (x) => eur0(x.revenue)),
      row("Contribution", (x) => eur0(x.contribution)),
      row("Ads + fixed costs", (x) => eur0(x.adSpend + x.fixed)),
      row("Operating profit", (x) => eur0(x.operatingProfit)),
      row("Cash at month end", (x) => (x.cash === undefined ? "—" : eur0(x.cash))),
    ];
    return table({ caption: "Observed figures (last quarter at last quarter's budgets, then your months)", columns: cols, rows });
  }
  // The month just played, next to the one before: on a phone the full table
  // starts at last quarter and hides the newest column.
  function monthResult(view, results) {
    if (!results.length) return "";
    const now = results.at(-1);
    const before = results.at(-2) ?? view.history.at(-1);
    const cac = (x, ch) => (x.channels[ch].customers ? eur0(x.channels[ch].spend / x.channels[ch].customers) : "—");
    const line = (label, f) => [label, f(before), f(now)];
    return `<section id="monthResult" tabindex="-1" aria-label="Results of month ${now.month}"><h2>Results of month ${now.month}</h2>${table({
      caption: "Compared with the month before",
      columns: ["", results.length > 1 ? "Month " + before.month : "Last quarter, final month", "Month " + now.month],
      rows: [
        line("New customers", (x) => int0(x.newCustomers)),
        ...Q.CHANNELS.map((ch) => line(ch + " spend", (x) => eur0(x.channels[ch].spend))),
        ...Q.CHANNELS.map((ch) => line(ch + " CAC", (x) => cac(x, ch))),
        line("Operating profit", (x) => eur0(x.operatingProfit)),
        line("Cash at month end", (x) => (x.cash === undefined ? "—" : eur0(x.cash))),
      ],
    })}</section>`;
  }
  function quarter(m) {
    const games = gamesOf(st(), m.game);
    const game = openGame(st(), m.game) ?? games.at(-1);
    const msg = quarterMsg[m.id] ? `<p class="notice" role="status">${esc(quarterMsg[m.id])}</p>` : "";
    delete quarterMsg[m.id];
    const past = games.filter((g) => g !== game && g.closedAt).length;
    if (!game)
      return `<div class="lesson">${msg}<h2>Run the quarter</h2><p>Three months, one budget decision each. Your decisions are saved when you validate them and cannot be changed afterwards. Each game has its own market luck; the preparation steps are graded separately, so your calculations count whatever happens in the game.</p><div class="actions">${btn("Start the quarter", "l-gstart-" + m.id, true)}</div></div>`;
    if (!simOf(game))
      return `<div class="lesson" data-game-id="${esc(game.id)}">${msg}<h2>A quarter from another version</h2><p class="muted">This game was played with simulator version ${esc(String(game.model.version))}, which this version of the Academy does not have. It is kept unchanged (and in backups) but cannot be replayed here.</p><pre class="tiny">${esc(JSON.stringify(game.months.map((x) => x.budgets)))}</pre><div class="actions">${btn("Start a new quarter", "l-gnew-" + m.id)}</div></div>`;
    const state = replayGame(game);
    const view = Q.observe(state);
    const decided = game.months
      .map((x) => `<li><strong>Month ${x.month}:</strong> ${Q.CHANNELS.map((ch) => `${ch} ${eur0(x.budgets[ch])}`).join(" · ")}${x.justification ? `<br><span class="tiny muted">${esc(x.justification)}</span>` : ""}</li>`)
      .join("");
    const head = `${msg}<p class="tag">${esc(m.title.replace(/^Mission: /, ""))} · game started ${longDate(game.startedAt)}${past ? ` · ${past} earlier game${past === 1 ? "" : "s"} kept` : ""}</p>`;
    if (state.month < Q.MONTHS) {
      const mo = state.month + 1;
      const typed = quarterRefused[m.id];
      delete quarterRefused[m.id];
      const last = typed ?? game.months.at(-1)?.budgets ?? Q.world(game.seed).reference;
      const lastQ = view.history.reduce((t, h) => t + h.newCustomers, 0);
      return `<div class="lesson quarter" data-game-id="${esc(game.id)}">${head}${monthResult(view, state.results)}<h2 id="quarterMonthTitle" tabindex="-1">Month ${mo} of ${Q.MONTHS}</h2>
 <div class="kpis"><div><small>Cash now</small><strong>${eur0(view.cash)}</strong></div><div><small>Suppliers due this month</small><strong>${eur0(view.payable)}</strong></div><div><small>New customers so far</small><strong>${int0(state.results.reduce((t, r) => t + r.newCustomers, 0))} <span class="tiny muted">/ last Q ${int0(lastQ)}</span></strong></div></div>
 <p class="muted tiny">Facts you know: first order €${view.firstAov} on average · contribution rate ${Math.round(view.contributionRate * 100)}% · fixed costs ${eur0(view.fixed)} a month · objectives +${view.objectives.newCustomersGrowth}% new customers, cash ≥ ${eur0(view.objectives.cashFloor)}. You do not know the channels' response curves: estimate them from the figures.</p>
 ${monthsTable(view, state.results)}
 ${decided ? `<h3>Your decisions so far</h3><ul>${decided}</ul>` : ""}
 ${ctx.blocked?.() ? `<p class="notice">Saving is disabled in this tab (another tab is active, or storage is unavailable): the quarter can be read here, not played.</p>` : `<form id="quarterMonth" data-mission="${esc(m.id)}" data-game="${esc(game.id)}" data-month="${mo}">
 <fieldset class="budgets"><legend><strong>Budgets for month ${mo}</strong> <span class="tiny muted">(whole euros; total at most ${eur0(Math.min(view.budgetCap, Math.max(0, view.cash)))})</span></legend>
 <div class="fields">${Q.CHANNELS.map((ch) => `<label>${ch} <span class="tiny muted">max ${eur0(view.caps[ch])}</span><input name="${ch}" inputmode="numeric" value="${esc(String(last[ch] ?? ""))}" data-budget></label>`).join("")}</div>
 <p class="tiny" role="status" id="quarterTotal"></p></fieldset>
 <label for="quarterWhy"><strong>Why this allocation?</strong> <span class="tiny muted">What you expect, and what would make you change course.</span></label>
 <textarea id="quarterWhy" name="why" rows="4" maxlength="${JUSTIFICATION_LIMIT}" required>${esc(String(typed?.why ?? ""))}</textarea>
 <p class="tiny muted">Validating is final for this month: the decision is saved, then the month's results appear.</p>
 <button class="btn primary">Validate month ${mo}</button></form>`}</div>`;
    }
    return `<div class="lesson quarter" data-game-id="${esc(game.id)}">${head}${debrief(m, game, state, view)}</div>`;
  }
  function debrief(m, game, state, view) {
    const sum = Q.summary(state);
    const expected = Q.replay(game.seed, game.months.map((x) => ({ budgets: x.budgets })), { noise: false, counterfactual: true });
    const lastQ = view.history.reduce((t, h) => t + h.newCustomers, 0);
    const growth = 100 * (sum.newCustomers / lastQ - 1);
    const own = { name: "Hindsight: your totals, best split", decisions: Q.ownTotalsBestSplit(game.seed, game.months) };
    const refs = [own, ...Q.referenceStrategies(game.seed)].map((r) => {
      const s = Q.replay(game.seed, r.decisions, { counterfactual: true });
      return { ...r, sum: Q.summary(s), ahead: Q.contributionAhead(s), overdraft: s.results.some((x) => x.overdraft) };
    });
    const more = refs[0].sum.newCustomers - sum.newCustomers;
    const mine = { name: "Your quarter", sum, ahead: Q.contributionAhead(state) };
    const row = (x) => [x.name + (x.overdraft ? " †" : ""), int0(x.sum.newCustomers), eur0(x.sum.adSpend), eur0(x.sum.operatingProfit), eur0(x.sum.minCash), eur0(x.ahead)];
    const d = game.debrief ?? { ratings: {}, analysis: "" };
    const scale = {
      calculations: ["Calculations", "Did I compute CAC, marginal cost and cash correctly before deciding? (see the four preparation steps)"],
      risk: ["Understanding of risk", "Did I plan for a bad month: cash floor, the uncertainty of my estimates, a stop rule?"],
      justification: ["Justification of decisions", "Were my reasons explicit, based on the figures available at the time, and consistent from month to month?"],
      analysis: ["Analysis after the decisions", "Did I separate luck from decisions and learn something I would apply next time?"],
    };
    const levels = ["Not yet", "Partly", "Mostly", "Fully"];
    return `<h2 id="quarterDebriefTitle" tabindex="-1">Debrief</h2>
 <p>The result of a quarter mixes your decisions and luck. The debrief separates them: <em>expected</em> figures replay your decisions without the random demand swings; the reference strategies faced exactly the same swings as you.</p>
 <div class="kpis"><div><small>New customers vs last quarter</small><strong>${pct1(growth)}</strong> <span class="tiny muted">objective +${view.objectives.newCustomersGrowth}%</span></div><div><small>Lowest cash</small><strong>${eur0(sum.minCash)}</strong> <span class="tiny muted">floor ${eur0(view.objectives.cashFloor)}${sum.minCash < view.objectives.cashFloor ? " · breached" : ""}</span></div><div><small>Operating profit (quarter)</small><strong>${eur0(sum.operatingProfit)}</strong></div></div>
 ${table({ caption: "Decisions vs luck, month by month", columns: ["Month", "Customers", "Expected", "Luck", "Profit", "Expected profit"], rows: state.results.map((r, i) => { const e = expected.results[i]; return ["Month " + r.month, int0(r.newCustomers), int0(e.newCustomers), (r.newCustomers - e.newCustomers >= 0 ? "+" : "−") + int0(Math.abs(r.newCustomers - e.newCustomers)), eur0(r.operatingProfit), eur0(e.operatingProfit)]; }) })}
 ${table({ caption: "Reference strategies, same luck as you", columns: ["Strategy", "Customers", "Ads", "Profit", "Lowest cash", "Value ahead*"], rows: [row(mine), ...refs.map(row)] })}
 ${refs.some((x) => x.overdraft) || expected.results.some((x) => x.overdraft) ? `<p class="tiny muted">† In this replay the budget exceeded the cash available in at least one month: a real company could not have spent it.</p>` : ""}
 ${sum.adSpend ? `<p>${more > 0 ? `With the same money each month, the best split between the channels would have brought ${int0(more)} more customer${more === 1 ? "" : "s"} (${pct1((100 * more) / sum.newCustomers)}).` : "With the same money each month, your split between the channels was as good as the best one, or better thanks to luck."} The rest of the difference with the other lines comes from how much was spent.</p>` : ""}
 <p class="tiny muted">The hindsight strategies know the true response curves, which you could not see: they are a benchmark, not what you should have done. *Value ahead: the model's estimate of the contribution that the customers acquired this quarter will bring over the next 12 months if their loyalty holds — acquisition is partly an investment. Your result is shown, not rated: a good quarter can come from luck, and a careful one can have a bad draw.</p>
 <form id="quarterDebrief" data-mission="${esc(m.id)}" data-game="${esc(game.id)}">
 <h3>Self-assessment</h3>
 <p class="muted tiny">Rate the quality of your process, not the result. For you only: it is not evidence in the passport.</p>
 ${RATINGS.map((k) => `<fieldset class="choice"><legend><strong>${scale[k][0]}</strong> <span class="tiny muted">${scale[k][1]}</span></legend>${levels.map((lv, i) => `<label class="inline"><input type="radio" name="${k}" value="${i + 1}"${d.ratings[k] === i + 1 ? " checked" : ""}> ${lv}</label>`).join(" ")}</fieldset>`).join("")}
 <label for="quarterAnalysis"><strong>What I learnt</strong> <span class="tiny muted">One decision you would keep, one you would change with what you knew then.</span></label>
 <textarea id="quarterAnalysis" name="learnt" rows="4" maxlength="${JUSTIFICATION_LIMIT}">${esc(d.analysis)}</textarea>
 <button class="btn primary">Save my debrief</button> <span class="tiny muted" role="status" id="quarterSaved"></span></form>
 <div class="actions">${btn("Write the quarter review →", `l-item-${m.id}|recommend`, true)}${game.closedAt ? btn("Start a new quarter", "l-gnew-" + m.id) : ""}</div>`;
  }
  function quarterSubmit(form) {
    const m = lessonById[form.dataset.mission];
    let played = false;
    const back = () => ctx.go("lesson:" + m.id, form.id === "quarterMonth" ? (played ? "#monthResult, #quarterDebriefTitle" : "#quarterMonth input") : "#quarterSaved");
    if (ctx.blocked?.()) {
      quarterMsg[m.id] = "Saving is disabled in this tab, so the quarter cannot continue here (nothing was simulated).";
      return back();
    }
    const at = new Date().toISOString();
    const game = st().games?.find((g) => g.id === form.dataset.game);
    if (!game) return back();
    if (form.id === "quarterDebrief") {
      const v = Object.fromEntries(new FormData(form));
      const before = structuredClone(game);
      closeGame(st(), game.id, Object.fromEntries(RATINGS.filter((k) => v[k]).map((k) => [k, Number(v[k])])), String(v.learnt ?? ""), at);
      if (!ctx.save()) Object.assign(game, before);
      else clearFormDraft(form);
      ctx.go("lesson:" + m.id, "#quarterSaved");
      const el = document.getElementById("quarterSaved");
      if (el) el.textContent = ctx.blocked?.() ? "Not saved." : "Saved.";
      return;
    }
    const v = Object.fromEntries(new FormData(form));
    const budgets = {};
    for (const ch of Q.CHANNELS) {
      const t = String(v[ch] ?? "").replace(/[€\s,]/g, "");
      budgets[ch] = /^\d+$/.test(t) ? Number(t) : NaN;
    }
    try {
      const r = playMonth(st(), game.id, Number(form.dataset.month), budgets, String(v.why ?? "").trim(), at);
      if (r.played && !ctx.save()) {
        game.months.pop(); // not saved: not played
        quarterMsg[m.id] = "Could not save, so the month was not played.";
        quarterRefused[m.id] = v;
      } else if (r.played) {
        clearFormDraft(form);
        played = true;
        quarterMsg[m.id] = Number(form.dataset.month) < Q.MONTHS ? `Month ${form.dataset.month} played. Read the results before deciding the next one.` : "Quarter finished. Compare what you decided with what luck did.";
      }
    } catch (e) {
      quarterMsg[m.id] = e.message.replace(/^\w/, (c) => c.toUpperCase()) + ". Nothing was simulated.";
      quarterRefused[m.id] = v;
    }
    return back();
  }
  function quarterTotal(form) {
    const caps = Q.world(st().games.find((g) => g.id === form.dataset.game).seed);
    let total = 0;
    for (const ch of Q.CHANNELS) total += Number(String(form.elements[ch].value).replace(/[€\s,]/g, "")) || 0;
    const el = document.getElementById("quarterTotal");
    if (el) el.textContent = `Total ${eur0(total)} of ${eur0(caps.budgetCap)} · after ads and fixed costs alone, cash would be ${eur0(replayGame(st().games.find((g) => g.id === form.dataset.game)).cash - total - caps.fixed)} before receipts and suppliers.`;
  }

  function practice(l) {
    const list = l.exercises
      .map((e) => {
        const done = attemptsOf(l.id).filter((a) => a.itemId === e.id);
        const best = done.length ? done.map((a) => attemptLabel(st(), a)).at(-1) : "Not tried yet";
        return `<li><strong>Level ${e.level} · ${esc(e.title)}</strong><br><span class="tiny muted">${esc(best)}</span></li>`;
      })
      .join("");
    const current = currentItem[l.id] ?? l.exercises[0].id;
    return `<div class="workspace"><div class="lesson">
 <div class="tabs" role="group" aria-label="Exercise">${l.exercises.map((e) => `<button class="${e.id === current ? "active" : ""}" aria-pressed="${e.id === current}" data-action="l-item-${l.id}|${e.id}">Level ${e.level}</button>`).join("")}</div>
 ${item(l, current)}
 </div><aside><div class="panel"><h2 class="h3">Progression</h2><ol class="steps plain">${list}</ol>
 <p class="muted tiny">Each level adds a step. Hints are always available; the passport records what you solved with support and on your own.</p>
 <div class="actions">${btn("Formula library", "book")}${btn("Review the lesson", "l-tab-learn")}</div>${calculator()}</div></aside></div>`;
  }

  // ---------- One item: exercise or quick check ----------

  function chart(c) {
    if (c.type === "line") return lineChart(c);
    if (c.type === "hist") return histChart(c);
    if (c.type === "strip") return stripChart(c);
    if (c.type === "intervals") return intervalChart(c);
    const max = Math.max(...c.values);
    const w = 52,
      h = 160;
    const bars = c.values
      .map((v, i) => {
        const bh = Math.round((v / max) * (h - 30));
        return `<g><rect x="${i * w + 8}" y="${h - bh}" width="${w - 16}" height="${bh}" rx="3"></rect><text x="${i * w + w / 2}" y="${h - bh - 6}" text-anchor="middle">${(v / 1000).toLocaleString("en-GB")}k</text><text x="${i * w + w / 2}" y="${h + 16}" text-anchor="middle">${esc(c.labels[i])}</text></g>`;
      })
      .join("");
    const label = `${c.title}. Axis starts at zero. ` + c.labels.map((l, i) => `${l}: ${c.values[i].toLocaleString("en-GB")}`).join(", ");
    return `<figure class="chart"><figcaption class="tiny muted">${esc(c.title)} · axis starts at 0</figcaption><svg viewBox="0 0 ${c.values.length * w} ${h + 24}" role="img" aria-label="${esc(label)}">${bars}<line x1="0" x2="${c.values.length * w}" y1="${h}" y2="${h}"></line></svg></figure>`;
  }

  // Histogram: counts per bin, with optional vertical markers (a mean, the
  // true value). Text alternative lists every bin.
  const fmtNum = (v, unit) => (unit === "%" ? (Math.round(v * 100) / 100).toLocaleString("en-GB") + "%" : (Math.round(v * 100) / 100).toLocaleString("en-GB"));
  function histChart(c) {
    const W = 420, H = 170, L = 8, B = 24, T = 10;
    const max = Math.max(...c.bins.map((b) => b.count), 1);
    const lo = c.bins[0].from, hi = c.bins[c.bins.length - 1].to;
    const x = (v) => L + ((v - lo) / (hi - lo)) * (W - 2 * L);
    const bw = (W - 2 * L) / c.bins.length;
    const bars = c.bins.map((b, i) => { const h = ((H - T - B) * b.count) / max; return `<rect x="${(L + i * bw + 1).toFixed(1)}" y="${(H - B - h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="1"></rect>`; }).join("");
    const marks = (c.markers ?? []).map((m, k) => `<line class="ref m${k}" x1="${x(m.value).toFixed(1)}" x2="${x(m.value).toFixed(1)}" y1="${T}" y2="${H - B}"></line>`).join("");
    const ticks = [lo, (lo + hi) / 2, hi].map((v, i) => `<text x="${x(v).toFixed(1)}" y="${H - 6}" text-anchor="${["start", "middle", "end"][i]}">${fmtNum(v, c.unit)}</text>`).join("");
    const legend = (c.markers ?? []).length ? `<p class="legend tiny">${c.markers.map((m, k) => `<span class="km${k}">${esc(m.name)}: ${fmtNum(m.value, c.unit)}</span>`).join(" ")}</p>` : "";
    const label = `${c.title}. ` + c.bins.map((b) => `${fmtNum(b.from, c.unit)} to ${fmtNum(b.to, c.unit)}: ${b.count}`).join("; ") + (c.markers ?? []).map((m) => `. ${m.name}: ${fmtNum(m.value, c.unit)}`).join("");
    return `<figure class="chart hist"><figcaption class="tiny muted">${esc(c.title)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><line class="axis" x1="${L}" x2="${W - L}" y1="${H - B}" y2="${H - B}"></line>${bars}${marks}${ticks}</svg>${legend}</figure>`;
  }
  // Strip: each value as a dot on one axis, with markers (mean, median).
  function stripChart(c) {
    const W = 420, H = 90, L = 16;
    const lo = Math.min(...c.values, ...(c.markers ?? []).map((m) => m.value)), hi = Math.max(...c.values, ...(c.markers ?? []).map((m) => m.value));
    const x = (v) => L + ((v - lo) / (hi - lo || 1)) * (W - 2 * L);
    const dots = c.values.map((v) => `<circle cx="${x(v).toFixed(1)}" cy="40" r="5"></circle>`).join("");
    const marks = (c.markers ?? []).map((m, k) => `<line class="ref m${k}" x1="${x(m.value).toFixed(1)}" x2="${x(m.value).toFixed(1)}" y1="18" y2="62"></line>`).join("");
    const ticks = [lo, hi].map((v, i) => `<text x="${x(v).toFixed(1)}" y="${H - 8}" text-anchor="${i ? "end" : "start"}">${fmtNum(v, c.unit)}</text>`).join("");
    const legend = `<p class="legend tiny">${(c.markers ?? []).map((m, k) => `<span class="km${k}">${esc(m.name)}: ${fmtNum(m.value, c.unit)}</span>`).join(" ")}</p>`;
    const label = `${c.title}. Values: ${c.values.map((v) => fmtNum(v, c.unit)).join(", ")}` + (c.markers ?? []).map((m) => `. ${m.name}: ${fmtNum(m.value, c.unit)}`).join("");
    return `<figure class="chart strip"><figcaption class="tiny muted">${esc(c.title)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><line class="axis" x1="${L}" x2="${W - L}" y1="40" y2="40"></line>${marks}${dots}${ticks}</svg>${legend}</figure>`;
  }
  // One difference with its interval, on an axis that always shows 0.
  function diffChart(low, est, high) {
    const W = 420, H = 70, lo0 = Math.min(low, 0), hi0 = Math.max(high, 0), pad = (hi0 - lo0) * 0.15 || 1;
    const x = (v) => 12 + ((v - (lo0 - pad)) / (hi0 - lo0 + 2 * pad)) * (W - 24);
    const f = (v) => (v >= 0 ? "+" : "−") + Math.abs(Math.round(v * 100) / 100).toLocaleString("en-GB");
    const label = `Difference ${f(est)} points, 95% interval ${f(low)} to ${f(high)} points; ${low > 0 || high < 0 ? "excludes" : "includes"} 0.`;
    return `<figure class="chart diff"><figcaption class="tiny muted">Difference (treatment − control), points, with its 95% interval</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><line class="axis" x1="12" x2="${W - 12}" y1="34" y2="34"></line><line class="ref" x1="${x(0).toFixed(1)}" x2="${x(0).toFixed(1)}" y1="12" y2="50"></line><text x="${x(0).toFixed(1)}" y="64" text-anchor="middle">0</text><line class="ci" x1="${x(low).toFixed(1)}" x2="${x(high).toFixed(1)}" y1="34" y2="34"></line><line class="ci" x1="${x(low).toFixed(1)}" x2="${x(low).toFixed(1)}" y1="27" y2="41"></line><line class="ci" x1="${x(high).toFixed(1)}" x2="${x(high).toFixed(1)}" y1="27" y2="41"></line><circle cx="${x(est).toFixed(1)}" cy="34" r="5"></circle><text x="${x(low).toFixed(1)}" y="20" text-anchor="middle">${f(low)}</text><text x="${x(high).toFixed(1)}" y="20" text-anchor="middle">${f(high)}</text></svg></figure>`;
  }

  // Confidence intervals as horizontal segments around a vertical true value;
  // the ones that miss it are drawn dashed (not by colour alone).
  function intervalChart(c) {
    const W = 420, row = 3.2, T = 8, H = T * 2 + c.intervals.length * row + 16;
    const lo = Math.min(c.truth, ...c.intervals.map((i) => i.low)), hi = Math.max(c.truth, ...c.intervals.map((i) => i.high));
    const x = (v) => 10 + ((v - lo) / (hi - lo || 1)) * (W - 20);
    const segs = c.intervals.map((iv, k) => `<line class="${iv.hit ? "hit" : "miss"}" x1="${x(iv.low).toFixed(1)}" x2="${x(iv.high).toFixed(1)}" y1="${T + k * row}" y2="${T + k * row}"></line>`).join("");
    const misses = c.intervals.filter((i) => !i.hit).length;
    const label = `${c.title}. ${c.intervals.length - misses} of ${c.intervals.length} intervals contain the true value ${fmtNum(c.truth, c.unit)}; ${misses} miss it (dashed).`;
    return `<figure class="chart intervals"><figcaption class="tiny muted">${esc(c.title)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${segs}<line class="ref" x1="${x(c.truth).toFixed(1)}" x2="${x(c.truth).toFixed(1)}" y1="2" y2="${H - 14}"></line><text x="${x(c.truth).toFixed(1)}" y="${H - 2}" text-anchor="middle">true ${fmtNum(c.truth, c.unit)}</text></svg><p class="legend tiny"><span class="khit">contains the true value</span> <span class="kmiss">misses it (dashed)</span></p></figure>`;
  }

  // Line chart: one or two series and an optional horizontal reference
  // (a CAC). The y axis starts at zero so curves are not exaggerated.
  const fmtAxis = (v, unit) => (unit === "€" ? "€" : "") + (Math.round(v * 10) / 10).toLocaleString("en-GB") + (unit === "%" ? "%" : "");
  function lineChart(c) {
    const W = 420,
      H = 180,
      L = 44,
      B = 22,
      T = 10;
    const all = c.series.flatMap((x) => x.values).concat(c.reference ? [c.reference.value] : []);
    const max = Math.max(...all, 0) * 1.1 || 1;
    const n = c.labels.length;
    const x = (i) => L + (n === 1 ? 0 : (i * (W - L - 8)) / (n - 1));
    const y = (v) => T + (H - T - B) * (1 - v / max);
    const lines = c.series
      .map((sr, k) => `<polyline class="s${k}" points="${sr.values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"></polyline>`)
      .join("");
    const ref = c.reference ? `<line class="ref" x1="${L}" x2="${W - 8}" y1="${y(c.reference.value).toFixed(1)}" y2="${y(c.reference.value).toFixed(1)}"></line><text x="${W - 10}" y="${(y(c.reference.value) - 4).toFixed(1)}" text-anchor="end">${esc(c.reference.name)}</text>` : "";
    const step = Math.ceil(n / 8);
    const ticks = c.labels.map((lb, i) => (i % step ? "" : `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(lb)}</text>`)).join("");
    const yt = [0, max / 2, max].map((v) => `<text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${fmtAxis(v, c.unit)}</text>`).join("");
    const legend = c.series.length > 1 || c.reference ? `<p class="legend tiny">${c.series.map((sr, k) => `<span class="k${k}">${esc(sr.name)}</span>`).join(" ")}${c.reference ? ` <span class="kref">${esc(c.reference.name)}</span>` : ""}</p>` : "";
    const label = `${c.title}. Axis starts at zero. ` + c.series.map((sr) => `${sr.name}: ` + sr.values.map((v, i) => `${c.labels[i]} ${fmtAxis(v, c.unit)}`).join(", ")).join(". ") + (c.reference ? `. ${c.reference.name}: ${fmtAxis(c.reference.value, c.unit)}` : "");
    return `<figure class="chart line"><figcaption class="tiny muted">${esc(c.title)} · axis starts at 0</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><line class="axis" x1="${L}" x2="${W - 8}" y1="${y(0)}" y2="${y(0)}"></line>${yt}${ticks}${ref}${lines}</svg>${legend}</figure>`;
  }

  // Whole sentences beside each other: read from the left, and one card for each
  // row on a phone. Figures stay on the right, in columns.
  const wordy = (t) => t.columns.length > 2 && t.rows.some((r) => r.slice(1).some((v) => String(v).length > 30 && /\p{L}{3}/u.test(v)));
  // A column where most cells are phrases: also read from the left.
  const phrases = (t, i) => i > 0 && t.rows.filter((r) => (String(r[i]).match(/\p{L}{2,}/gu) ?? []).length > 2).length * 2 > t.rows.length;
  function table(t) {
    const cards = wordy(t);
    const side = t.columns.map((_, i) => (!cards && phrases(t, i) ? ' class="phrase"' : ""));
    const made = `<table class="${cards ? "table" : "datatable"}"><caption class="tiny muted">${esc(t.caption)}</caption><thead><tr>${t.columns.map((c, i) => `<th scope="col"${side[i]}>${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((v, i) => (i ? `<td${side[i]}>${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
    return `<div class="tablewrap">${cards ? cardTables(made) : made}</div>`;
  }

  // ---------- Interactive demo (Learn tab) ----------
  // Moves assumptions and shows their consequences. Nothing is recorded:
  // exploring a demo is not evidence of competence.
  const eur2 = (n) => (n < 0 ? "−€" : "€") + Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const DEMOS = {
    regression: {
      title: "Try it: one unusual week, and predicting far away",
      note: "Eight weeks of spend (€k) and orders. Move week 8's orders (an unusual week) and the spend you want to predict for. Nothing here is recorded.",
      fields: [
        { key: "y8", label: "Orders in week 8 (spend €26k)", min: 40, max: 260, step: 5, value: 120, show: (v) => String(v) },
        { key: "x", label: "Predict orders at spend (€k)", min: 5, max: 100, step: 1, value: 15, show: (v) => "€" + v + "k" },
      ],
      output(v) {
        const xs = [6, 9, 11, 14, 17, 19, 23, 26], ys = [38, 49, 55, 66, 74, 80, 92, v.y8];
        const lr = SN.linearRegression(xs, ys);
        const pred = lr.intercept + lr.slope * v.x;
        const out = v.x > 26 || v.x < 6;
        const W = 420, H = 200, L = 30, B = 22;
        const X = (x) => L + (x / 100) * (W - L - 10), Y = (y) => H - B - (Math.max(0, y) / 300) * (H - B - 10);
        const svg = `<figure class="chart scatter"><figcaption class="tiny muted">Orders vs spend (€k) · axes start at 0 · shaded: range observed</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`Eight weeks, fitted line orders = ${fmtNum(lr.intercept)} + ${fmtNum(lr.slope)} × spend, R² ${fmtNum(lr.r2)}. Prediction at €${v.x}k: ${fmtNum(pred)}${out ? ", outside the observed range" : ""}.`)}"><rect class="range" x="${X(6)}" y="10" width="${X(26) - X(6)}" height="${H - B - 10}"></rect><line class="axis" x1="${L}" x2="${W - 10}" y1="${H - B}" y2="${H - B}"></line><line class="fit" x1="${X(0)}" y1="${Y(lr.intercept)}" x2="${X(100)}" y2="${Y(lr.intercept + lr.slope * 100)}"></line>${xs.map((x, i) => `<circle cx="${X(x).toFixed(1)}" cy="${Y(ys[i]).toFixed(1)}" r="4"></circle>`).join("")}<circle class="pred" cx="${X(v.x).toFixed(1)}" cy="${Y(pred).toFixed(1)}" r="6"></circle><text x="${L}" y="${H - 6}">0</text><text x="${W - 10}" y="${H - 6}" text-anchor="end">€100k</text></svg></figure>`;
        return `<dl class="demoout"><div><dt>Slope (orders per €k)</dt><dd>${fmtNum(lr.slope)}</dd></div><div><dt>R²</dt><dd>${fmtNum(lr.r2)}</dd></div><div><dt>Prediction at €${v.x}k</dt><dd>${fmtNum(pred)}</dd></div></dl>${svg}<p class="tiny muted">${out ? "Extrapolation: no week had that spend. The line cannot know about saturation or anything else that changes out there." : "Inside the observed range."} ${Math.abs(v.y8 - 100) > 60 ? "One unusual week moves the slope and R² a lot with only eight points." : ""}</p>`;
      },
    },
    mmm: {
      title: "Try it: carry-over and saturation",
      note: "A four-week campaign in a 12-week period. Change the carry-over (adstock) and how fast the response saturates. A teaching model, not a fitted mix model. Nothing here is recorded.",
      fields: [
        { key: "spend", label: "Weekly spend during the campaign (€k)", min: 5, max: 100, step: 5, value: 30, show: (v) => "€" + v + "k" },
        { key: "lambda", label: "Carry-over λ", min: 0, max: 0.9, step: 0.1, value: 0.5, show: (v) => v.toFixed(1) },
        { key: "half", label: "Spend for half the maximum response (€k)", min: 5, max: 100, step: 5, value: 30, show: (v) => "€" + v + "k" },
      ],
      output(v) {
        const spend = Array.from({ length: 12 }, (_, t) => (t >= 2 && t < 6 ? v.spend : 0));
        const ad = [];
        spend.forEach((x, t) => ad.push(x + (t ? v.lambda * ad[t - 1] : 0)));
        const resp = ad.map((a) => (1000 * a) / (a + v.half));
        const during = resp.slice(2, 6).reduce((a, b) => a + b, 0), after = resp.slice(6).reduce((a, b) => a + b, 0);
        return `<dl class="demoout"><div><dt>Extra orders during the campaign</dt><dd>${Math.round(during).toLocaleString("en-GB")}</dd></div><div><dt>Extra orders after it stopped</dt><dd>${Math.round(after).toLocaleString("en-GB")}</dd></div><div><dt>Share after</dt><dd>${fmtNum((100 * after) / (during + after || 1), "%")}</dd></div></dl>${lineChart({ title: "Extra orders per week (model)", unit: "", labels: spend.map((_, t) => "W" + (t + 1)), series: [{ name: "Extra orders", values: resp.map((x) => Math.round(x)) }] })}<p class="tiny muted">${v.lambda >= 0.5 ? "Much of the effect arrives after the campaign: a model without carry-over would credit it to whatever ran next." : "Little carry-over: the effect stops with the spend."} ${v.spend > 2 * v.half ? "Saturated: doubling the spend would add little." : ""}</p>`;
      },
    },
    risk: {
      title: "Try it: expected value vs downside",
      note: "One bet: a chance of a gain, otherwise a loss. The histogram shows 400 simulated companies each taking the bet once. Nothing here is recorded.",
      seeded: true,
      fields: [
        { key: "p", label: "Chance of the gain", min: 5, max: 95, step: 5, value: 50, show: (v) => v + "%" },
        { key: "win", label: "Gain (€k)", min: 50, max: 1000, step: 50, value: 300, show: (v) => "+€" + v + "k" },
        { key: "lose", label: "Loss (€k)", min: 50, max: 1000, step: 50, value: 200, show: (v) => "−€" + v + "k" },
        { key: "limit", label: "Largest loss the company can absorb (€k)", min: 50, max: 1000, step: 50, value: 250, show: (v) => "€" + v + "k" },
      ],
      output(v, seed) {
        const ev = (v.p / 100) * v.win - (1 - v.p / 100) * v.lose;
        const rand = stream(seed, "demo.risk");
        const outcomes = Array.from({ length: 400 }, () => (rand() < v.p / 100 ? v.win : -v.lose));
        const ruined = outcomes.filter((o) => -o > v.limit).length;
        const verdict = v.lose > v.limit ? "The downside exceeds what the company can absorb: whatever the expected value, this bet risks the company." : ev > 0 ? "Positive expected value and a survivable downside: a reasonable bet — which will still lose sometimes." : "Negative expected value: not worth taking.";
        return `<dl class="demoout"><div><dt>Expected value</dt><dd>${ev >= 0 ? "+" : "−"}€${fmtNum(Math.abs(ev))}k</dd></div><div><dt>Chance of losing</dt><dd>${100 - v.p}%</dd></div><div><dt>Simulated companies that could not absorb the loss</dt><dd>${ruined} of 400</dd></div></dl>${histChart({ title: "Outcome for 400 simulated companies (€k)", unit: "", bins: histo(outcomes, -1000, 1000, 40), markers: [{ name: "Expected value", value: ev }] })}<p class="tiny muted">${verdict}</p>`;
      },
    },
    ab: {
      title: "Try it: the uncertainty around a difference",
      note: "Set the results of an A/B test. The interval shows the plausible differences; the p-value, how surprising the data would be with no difference. Nothing here is recorded.",
      fields: [
        { key: "n", label: "Users per group", min: 200, max: 50000, step: 200, value: 5000, show: (v) => v.toLocaleString("en-GB") },
        { key: "a", label: "Control conversion rate", min: 1, max: 20, step: 0.1, value: 4, show: (v) => v + "%" },
        { key: "b", label: "Treatment conversion rate", min: 1, max: 20, step: 0.1, value: 4.5, show: (v) => v + "%" },
      ],
      output(v) {
        const k1 = Math.round((v.n * v.a) / 100), k2 = Math.round((v.n * v.b) / 100);
        const t = SN.twoPropZTest(k1, v.n, k2, v.n), ci = SN.newcombeInterval(k1, v.n, k2, v.n);
        const sig = t.pValue !== null && t.pValue < 0.05;
        const verdict = t.pValue === null ? "z-test not applicable: pooled variance is zero (both groups at 0% or both at 100%). The interval is still valid; use Fisher's exact test." : sig ? (ci.low > 0 ? "Significant: plausible lifts are all positive." : "Significant: plausible effects are all negative.") : "Not significant: the interval includes 0 — and possibly effects that matter. Not significant ≠ no effect.";
        const zText = t.z === null ? "not defined" : fmtNum(t.z);
        const pText = t.pValue === null ? "not applicable" : t.pValue < 0.0001 ? "< 0.0001" : fmtNum(t.pValue, "");
        return `<dl class="demoout"><div><dt>Absolute lift</dt><dd>${fmtNum(100 * t.diff)} points</dd></div><div><dt>95% interval (Newcombe)</dt><dd>${fmtNum(100 * ci.low)} to ${fmtNum(100 * ci.high)} points</dd></div><div><dt>z · p-value</dt><dd>${zText} · ${pText}</dd></div></dl>${diffChart(100 * ci.low, 100 * t.diff, 100 * ci.high)}<p class="tiny muted">${verdict}${t.ok || t.pValue === null ? "" : " Fewer than 10 conversions in a group: use Fisher's exact test."}</p>`;
      },
    },
    power: {
      title: "Try it: power and false positives",
      note: "200 simulated A/B tests with the true rates you set (simulation, not evidence). With equal rates, every “significant” result is a false positive; with a real lift, the share detected is the power.",
      seeded: true,
      fields: [
        { key: "n", label: "Users per group", min: 500, max: 5000, step: 500, value: 2000, show: (v) => v.toLocaleString("en-GB") },
        { key: "base", label: "Control rate", min: 2, max: 20, step: 1, value: 10, show: (v) => v + "%" },
        { key: "lift", label: "True relative lift", min: 0, max: 40, step: 5, value: 20, show: (v) => "+" + v + "%" },
      ],
      output(v, seed) {
        const pA = v.base / 100, pB = Math.min(0.99, pA * (1 + v.lift / 100));
        const tests = abTests(seed, pA, pB, v.n, 200);
        const share = tests.filter((t) => t.pValue !== null && t.pValue < 0.05).length / 2;
        const theory = v.lift ? 100 * SN.powerTwoProp(pA, pB, v.n) : 5;
        const need = v.lift ? SN.sampleSizeTwoProp(pA, pB) : null;
        const pValues = tests.map((t) => t.pValue).filter((p) => p !== null);
        return `<dl class="demoout"><div><dt>${v.lift ? "Detected (power, simulated)" : "False positives (simulated)"}</dt><dd>${fmtNum(share, "%")}</dd></div><div><dt>${v.lift ? "Power (formula)" : "Expected (α)"}</dt><dd>${fmtNum(theory, "%")}</dd></div><div><dt>Users per group for 80% power</dt><dd>${need ? need.toLocaleString("en-GB") : "—"}</dd></div></dl>${histChart({ title: "p-values of the 200 simulated tests", unit: "", bins: histo(pValues, 0, 1, 20), markers: [{ name: "α = 0.05", value: 0.05 }] })}<p class="tiny muted">${v.lift ? (share < 80 ? "Underpowered: most real effects of this size would be missed, and the ones found would overstate it." : "Well powered for this effect.") : "With no true difference, p-values are spread evenly: about 5% fall below 0.05 by chance."}</p>`;
      },
    },
    peeking: {
      title: "Try it: looking before the end",
      note: "300 simulated A/A tests (no true difference; 1,000 users per group, 10% conversion). Stop at the first look with p < 0.05. Simulation, not evidence.",
      seeded: true,
      fields: [{ key: "looks", label: "Looks during the test", min: 1, max: 20, step: 1, value: 1, show: (v) => String(v) }],
      output(v, seed) {
        const looks = [1, 2, 4, 5, 10, 20].reduce((best, l) => (Math.abs(l - v.looks) < Math.abs(best - v.looks) ? l : best), 1);
        const r = peeking(seed, 0.1, 1000, looks, 300);
        const curve = [1, 2, 5, 10, 20].map((l) => Math.round(1000 * peeking(seed, 0.1, 1000, l, 100).anyLook) / 10);
        return `<dl class="demoout"><div><dt>Looks used (divides the test evenly)</dt><dd>${looks}</dd></div><div><dt>False positives, stopping at first p &lt; 0.05</dt><dd>${fmtNum(100 * r.anyLook, "%")}</dd></div><div><dt>Nominal rate</dt><dd>5%</dd></div></dl>${lineChart({ title: "False positives by number of looks (%)", unit: "%", labels: ["1", "2", "5", "10", "20"], series: [{ name: "Stop at first p < 0.05", values: curve }], reference: { name: "5% intended", value: 5 } })}`;
      },
    },
    value: {
      title: "Try it: is it worth deploying?",
      note: "Turn an estimated lift and its interval into money, against the cost of deploying. Nothing here is recorded.",
      fields: [
        { key: "lift", label: "Estimated lift", min: -0.5, max: 2, step: 0.05, value: 0.3, show: (v) => (v >= 0 ? "+" : "") + v.toFixed(2) + " points" },
        { key: "half", label: "Half-width of the 95% interval", min: 0.05, max: 1.5, step: 0.05, value: 0.25, show: (v) => "± " + v.toFixed(2) + " points" },
        { key: "users", label: "Users per month", min: 10000, max: 1000000, step: 10000, value: 200000, show: (v) => v.toLocaleString("en-GB") },
        { key: "value", label: "Contribution per extra conversion", min: 5, max: 100, step: 5, value: 30, show: (v) => "€" + v },
        { key: "cost", label: "First-year cost of deploying", min: 0, max: 500000, step: 10000, value: 80000, show: (v) => "€" + v.toLocaleString("en-GB") },
      ],
      output(v) {
        const g = (l) => v.users * 12 * (l / 100) * v.value - v.cost;
        const lo = g(v.lift - v.half), mid = g(v.lift), hi = g(v.lift + v.half);
        const e = (x) => (x < 0 ? "−€" : "€") + Math.abs(Math.round(x)).toLocaleString("en-GB");
        const verdict = lo > 0 ? "Positive across the interval: a robust decision to deploy." : hi < 0 ? "Negative across the interval: not worth deploying, whatever the significance." : mid > 0 ? "Positive at the estimate, negative at the low end: a bet — consider a longer test or a staged rollout." : "Negative at the estimate: only the optimistic end pays.";
        return `<dl class="demoout"><div><dt>Net gain, low end</dt><dd>${e(lo)}</dd></div><div><dt>Net gain, estimate</dt><dd>${e(mid)}</dd></div><div><dt>Net gain, high end</dt><dd>${e(hi)}</dd></div><div><dt>Interval includes 0?</dt><dd>${v.lift - v.half <= 0 && v.lift + v.half >= 0 ? "Yes (not significant)" : "No (significant)"}</dd></div></dl><p class="tiny muted">${verdict}</p>`;
      },
    },
    outlier: {
      title: "Try it: one extreme day",
      note: "Nine days of orders. Move the biggest day and watch the mean and the median. Nothing here is recorded in your passport.",
      fields: [{ key: "big", label: "Orders on the biggest day", min: 70, max: 1500, step: 10, value: 70, show: (v) => String(v) }],
      output(v) {
        const xs = [50, 52, 55, 58, 60, 61, 64, 66, v.big];
        const m = SN.mean(xs), md = SN.median(xs);
        return `<dl class="demoout"><div><dt>Mean</dt><dd>${fmtNum(m)}</dd></div><div><dt>Median</dt><dd>${fmtNum(md)}</dd></div><div><dt>Mean − median</dt><dd>${fmtNum(m - md)}</dd></div></dl>${stripChart({ title: "Orders per day", values: xs, markers: [{ name: "Mean", value: m }, { name: "Median", value: md }] })}<p class="tiny muted">${m > md * 1.3 ? "The mean now describes almost no real day; the median still does." : "With no extreme day, mean and median agree."}</p>`;
      },
    },
    spread: {
      title: "Try it: same average, different spread",
      note: "Daily revenue simulated from a normal model (an assumption) with the same mean; change the spread. A target of €800 a day is needed to break even. Nothing here is recorded.",
      seeded: true,
      fields: [{ key: "sd", label: "Standard deviation of daily revenue", min: 0, max: 400, step: 10, value: 100, show: (v) => "€" + v }],
      output(v, seed) {
        const rand = stream(seed, "demo.spread");
        const days = Array.from({ length: 120 }, () => 1000 + v.sd * normalDraw(rand));
        const below = days.filter((d) => d < 800).length;
        const model = v.sd ? 100 * SN.normalCdf((800 - 1000) / v.sd) : 0;
        return `<dl class="demoout"><div><dt>Mean of the model</dt><dd>€1,000</dd></div><div><dt>Days below €800 (simulated, 120 days)</dt><dd>${below}</dd></div><div><dt>Share below €800 (normal model)</dt><dd>${fmtNum(model, "%")}</dd></div></dl>${histChart({ title: "120 simulated days of revenue (€)", bins: histo(days, 0, 2000, 40), markers: [{ name: "Break-even", value: 800 }] })}`;
      },
    },
    lln: {
      title: "Try it: watching a rate settle",
      note: "Simulated visitors arrive one by one; each converts with the true rate you set (known only because we simulate). Draw again to see another run. Nothing here is recorded.",
      seeded: true,
      fields: [
        { key: "p", label: "True conversion rate", min: 1, max: 20, step: 1, value: 5, show: (v) => v + "%" },
        { key: "n", label: "Visitors", min: 50, max: 5000, step: 50, value: 1000, show: (v) => v.toLocaleString("en-GB") },
      ],
      output(v, seed) {
        const run = runningRate(seed, v.p / 100, v.n);
        const pts = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000].filter((k) => k <= v.n);
        return `<dl class="demoout"><div><dt>After 10 visitors</dt><dd>${fmtNum(100 * run[9], "%")}</dd></div><div><dt>After ${v.n.toLocaleString("en-GB")}</dt><dd>${fmtNum(100 * run[v.n - 1], "%")}</dd></div><div><dt>True rate</dt><dd>${v.p}%</dd></div></dl>${lineChart({ title: "Observed conversion rate so far (%)", unit: "%", labels: pts.map(String), series: [{ name: "Observed rate", values: pts.map((k) => Math.round(1e4 * run[k - 1]) / 100) }], reference: { name: "True rate", value: v.p } })}`;
      },
    },
    sampling: {
      title: "Try it: small vs large samples",
      note: "The same test repeated 500 times on a page with a 5% true rate. Each bar counts how many repetitions observed a given rate. Nothing here is recorded.",
      seeded: true,
      fields: [{ key: "n", label: "Visitors per test", min: 20, max: 4000, step: 20, value: 200, show: (v) => v.toLocaleString("en-GB") }],
      output(v, seed) {
        const rates = samplingDistribution(seed, 0.05, v.n, 500).map((x) => 100 * x);
        const observed = SN.sd(rates);
        const theory = 100 * SN.seProportion(0.05, v.n);
        return `<dl class="demoout"><div><dt>Standard error (formula)</dt><dd>${fmtNum(theory)} points</dd></div><div><dt>SD of the 500 observed rates</dt><dd>${fmtNum(observed)} points</dd></div><div><dt>Range observed</dt><dd>${fmtNum(Math.min(...rates), "%")} – ${fmtNum(Math.max(...rates), "%")}</dd></div></dl>${histChart({ title: "Observed rates in 500 repeated tests (%)", unit: "%", bins: histo(rates, 0, 15, 30), markers: [{ name: "True rate", value: 5 }] })}`;
      },
    },
    ci: {
      title: "Try it: what “95%” refers to",
      note: "100 simulated samples from a page whose true rate is 5%. Each line is one 95% Wilson interval. About 95 of 100 should contain the true rate — but any single one either does or does not. Nothing here is recorded.",
      seeded: true,
      fields: [{ key: "n", label: "Visitors per sample", min: 50, max: 4000, step: 50, value: 400, show: (v) => v.toLocaleString("en-GB") }],
      output(v, seed) {
        const rates = samplingDistribution(seed, 0.05, v.n, 100);
        const ivs = rates.map((r) => { const w = SN.wilsonInterval(Math.round(r * v.n), v.n); return { low: 100 * w.low, high: 100 * w.high, hit: w.low <= 0.05 && w.high >= 0.05 }; });
        const hits = ivs.filter((i) => i.hit).length;
        const width = SN.mean(ivs.map((i) => i.high - i.low));
        return `<dl class="demoout"><div><dt>Intervals containing 5%</dt><dd>${hits} of 100</dd></div><div><dt>Average width</dt><dd>${fmtNum(width)} points</dd></div></dl>${intervalChart({ title: "100 intervals, one per sample (%)", unit: "%", truth: 5, intervals: ivs })}`;
      },
    },
    ltv: {
      title: "Try it: what moves LTV and payback",
      note: "A teaching model: every customer orders in month 0; returns then fade month after month. Move the assumptions and watch the curve. Nothing here is recorded in your passport.",
      fields: [
        { key: "aov", label: "Order value", min: 20, max: 150, step: 5, value: 60, show: (v) => "€" + v },
        { key: "rate", label: "Contribution margin rate", min: 10, max: 60, step: 1, value: 30, show: (v) => v + "%" },
        { key: "ret", label: "Customers ordering in month 1", min: 0, max: 40, step: 1, value: 15, show: (v) => v + "%" },
        { key: "decay", label: "How fast returns fade", min: 0.1, max: 1.5, step: 0.1, value: 0.5, show: (v) => (v <= 0.3 ? "slowly" : v <= 0.8 ? "moderately" : "fast") + ` (${v})` },
        { key: "cac", label: "CAC", min: 5, max: 120, step: 1, value: 35, show: (v) => "€" + v },
      ],
      output(v) {
        const rows = cohortCurve({ params: { firstAov: v.aov, repeatAov: v.aov, contributionRate: v.rate / 100, firstReturn: v.ret / 100, decay: v.decay } }, 24);
        const cum = rows.map((r) => Math.round(r.cumContributionPerCustomer * 100) / 100);
        const pay = cum.findIndex((c) => c >= v.cac);
        return `<dl class="demoout">
 <div><dt>First order, after CAC</dt><dd>${eur2(cum[0] - v.cac)}</dd></div>
 <div><dt>12-month contribution LTV</dt><dd>${eur2(cum[11])}</dd></div>
 <div><dt>24-month contribution LTV</dt><dd>${eur2(cum[23])}</dd></div>
 <div><dt>LTV/CAC (12 months)</dt><dd>${(Math.round((cum[11] / v.cac) * 100) / 100).toLocaleString("en-GB")}×</dd></div>
 <div><dt>Payback</dt><dd>${pay === -1 ? "not within 24 months" : pay === 0 ? "on the first order" : "month " + pay}</dd></div>
 </dl>${lineChart({ title: "Cumulative contribution per customer vs CAC (€)", unit: "€", labels: cum.map((_, i) => "M" + i), series: [{ name: "Cumulative contribution", values: cum }], reference: { name: "CAC", value: v.cac } })}`;
      },
    },
    marginal: {
      title: "Try it: where does the next euro stop paying?",
      note: "A teaching model of diminishing returns: new customers = scale × spend^elasticity, calibrated so that €10,000 buys customers at the CAC you set. Nothing here is recorded in your passport.",
      fields: [
        { key: "spend", label: "Monthly ad spend", min: 2000, max: 40000, step: 1000, value: 10000, show: (v) => "€" + v.toLocaleString("en-GB") },
        { key: "cac", label: "CAC at €10,000 a month", min: 15, max: 60, step: 1, value: 30, show: (v) => "€" + v },
        { key: "e", label: "How fast returns diminish", min: 0.5, max: 0.9, step: 0.05, value: 0.7, show: (v) => (v >= 0.8 ? "slowly" : v >= 0.65 ? "moderately" : "fast") + ` (elasticity ${v})` },
        { key: "value", label: "Contribution per new customer (12 months)", min: 10, max: 120, step: 1, value: 45, show: (v) => "€" + v },
      ],
      output(v) {
        const resp = { elasticity: v.e, scale: 10000 / v.cac / 10 ** v.e };
        const n = customersFor(v.spend, resp);
        const levels = Array.from({ length: 20 }, (_, i) => (i + 1) * 2000);
        const net = levels.map((s) => customersFor(s, resp) * v.value - s);
        const best = levels[net.indexOf(Math.max(...net))];
        const marg = marginalCac(v.spend, resp);
        return `<dl class="demoout">
 <div><dt>New customers</dt><dd>${Math.round(n).toLocaleString("en-GB")}</dd></div>
 <div><dt>Average CAC</dt><dd>${eur2(v.spend / n)}</dd></div>
 <div><dt>Marginal CAC (next customer)</dt><dd>${eur2(marg)}</dd></div>
 <div><dt>Contribution after ads</dt><dd>${eur2(n * v.value - v.spend)}</dd></div>
 <div><dt>Best spend in this model</dt><dd>about €${best.toLocaleString("en-GB")}</dd></div>
 </dl><p class="tiny muted">${marg <= v.value ? "The next customer still costs less than they bring: more budget would add contribution." : "The next customer costs more than they bring: this budget is past the point where extra spend pays."}</p>${lineChart({ title: "Value of new customers vs spend (€)", unit: "€", labels: levels.map((s) => "€" + s / 1000 + "k"), series: [{ name: "Value of new customers", values: levels.map((s) => Math.round(customersFor(s, resp) * v.value)) }, { name: "Ad spend", values: levels }] })}`;
      },
    },
  };
  const demoValues = {};
  // Simulated demos are reproducible: a seed per lesson, 1 at first, moved
  // on by "Draw again" (STATS_SIM_VERSION fixes what each seed draws).
  const demoSeed = {};
  function demo(l) {
    const d = DEMOS[l.demo?.type];
    if (!d) return "";
    const v = (demoValues[l.id] ??= Object.fromEntries(d.fields.map((f) => [f.key, f.value])));
    const seed = (demoSeed[l.id] ??= 1);
    return `<h2>${esc(d.title)}</h2>
 <p class="muted tiny">${esc(d.note)}</p>
 <form id="demo" class="demo" data-lesson="${esc(l.id)}">${d.fields.map((f) => `<label><span>${esc(f.label)} <output data-for="${f.key}">${esc(f.show(v[f.key]))}</output></span><input type="range" name="${f.key}" aria-label="${esc(f.label)}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v[f.key]}"></label>`).join("")}</form>
 ${d.seeded ? `<div class="actions">${btn("Draw again", "l-redraw-" + l.id)}<span class="tiny muted">Simulation ${seed}</span></div>` : ""}
 <div id="demoOut" aria-live="polite">${d.output(v, seed)}</div>`;
  }

  function field(slot, f, i) {
    const err = errors[slot]?.[f.key];
    const value = drafts[slot]?.[f.key] ?? "";
    if (f.type === "choice")
      return `<fieldset class="choice"${err ? ' aria-invalid="true"' : ""}><legend><strong>${esc(f.label)}</strong></legend>${f.options
        .map((o, j) => `<label><input type="radio" name="${f.key}" value="${j}"${String(value) === String(j) ? " checked" : ""}> ${esc(o)}</label>`)
        .join("")}${err ? `<p class="fielderror" id="err-${f.key}">${esc(err)}</p>` : ""}</fieldset>`;
    return `<div class="numfield"><label><strong>${esc(f.label)}</strong><input class="field" name="${f.key}" inputmode="decimal" autocomplete="off" maxlength="24" value="${esc(value)}"${err ? ` aria-invalid="true" aria-describedby="err-${f.key}"` : ""}${i === 0 ? " data-first" : ""}>${err ? `<span class="fielderror" id="err-${f.key}">${esc(err)}</span>` : ""}</label>${signKey(esc, f.key, f.label)}</div>`;
  }

  // The correction of a large sheet: first what to repair, two cells for each
  // column. The rest is one click away.
  function reviewLines(items, line) {
    if (items.length <= 12 || items.some((it) => it.type !== "formula")) return items.map(line).join("");
    const folded = (list, title) => (list.length ? `<details><summary>${title}</summary>${list.map(line).join("")}</details>` : "");
    const columns = new Map();
    for (const it of items) if (it.status !== "correct") columns.set(it.key[0], [...(columns.get(it.key[0]) ?? []), it]);
    const right = items.filter((it) => it.status === "correct");
    return [...columns].map(([column, wrong]) => (wrong.length < 4 ? wrong.map(line).join("") : wrong.slice(0, 2).map(line).join("") + folded(wrong.slice(2), `${wrong.length - 2} more cells of column ${column} to repair`))).join("") + folded(right, right.length === items.length ? `Your ${right.length} formulas` : `${right.length} right ${right.length === 1 ? "cell" : "cells"}`);
  }

  // ---------- Spreadsheet grid ----------

  // `fmt` "percent" shows 0.256 as 25.6% (the value itself stays 0.256, as
  // in spreadsheets); a sheet lists such cells in `sheet.formats`.
  const cellText = (v, fmt) =>
    v === undefined || v === null || v === ""
      ? ""
      : isError(v)
        ? v.code
        : typeof v === "number"
          ? fmt === "date" && isDay(v)
            ? dateText(v)
            : fmt === "percent"
              ? (Math.round(v * 10000) / 100).toLocaleString("en-GB", { maximumFractionDigits: 2 }) + "%"
              : (Math.round(v * 100) / 100).toLocaleString("en-GB", { maximumFractionDigits: 2 })
          : showSpaces(String(v));
  // The formula of one answer cell, in full, above the grid.
  const shownCell = (fields) => (fields.some((f) => f.key === lastCell) ? lastCell : fields[0].key);
  const lineOf = (cell, draft) => `<strong>${cell}</strong> <code>${draft?.[cell]?.trim() ? esc(draft[cell]) : "no formula yet"}</code>`;
  function showLine(el) {
    const line = document.getElementById("sheetLine");
    if (line) line.innerHTML = lineOf(el.dataset.cell, { [el.dataset.cell]: el.value });
  }
  // On a phone most sheets are wider than the screen, and the cells to fill are
  // often on the right, out of sight: say so, and give a way to reach them.
  function showWide() {
    const wrap = document.querySelector(".sheetwrap"), wide = document.getElementById("sheetWide");
    if (wrap && wide) wide.hidden = wrap.scrollWidth <= wrap.clientWidth + 1;
  }
  if (typeof window !== "undefined") window.addEventListener("resize", showWide);
  function grid(slot, sheet, fields) {
    if (typeof requestAnimationFrame !== "undefined") requestAnimationFrame(showWide);
    const answer = new Set(fields.map((f) => f.key));
    const { cols, rows } = sheetBounds(sheet.cells, [...answer]);
    const values = livePreview(slot, sheet, fields);
    // Formulas on tables are longer than a cell: the whole one is shown above.
    let html = `${sheet.tables ? `<p class="sheetline" id="sheetLine">${lineOf(shownCell(fields), drafts[slot])}</p>` : ""}<p class="tiny muted sheetwide" id="sheetWide" hidden>Wider than your screen: slide it, or <button type="button" class="linkish" data-action="l-tocell">go to ${shownCell(fields)}</button></p><div class="sheetwrap"><table class="sheet" role="grid" aria-label="Spreadsheet"><thead><tr><th scope="col"></th>${Array.from({ length: cols }, (_, c) => `<th scope="col">${String.fromCharCode(65 + c)}</th>`).join("")}</tr></thead><tbody>`;
    for (let r = 1; r <= rows; r++) {
      html += `<tr><th scope="row">${r}</th>`;
      for (let c = 0; c < cols; c++) {
        const name = String.fromCharCode(65 + c) + r;
        if (answer.has(name)) {
          const f = fields.find((x) => x.key === name);
          const err = errors[slot]?.[name];
          html += `<td class="answer"><input class="sheetcell" data-keys="sheet" size="7" name="${name}" data-cell="${name}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="120" placeholder="Type here" aria-label="Cell ${name}: ${esc(f.label)}" value="${esc(drafts[slot]?.[name] ?? "")}"${err ? ` aria-invalid="true" aria-describedby="err-${name}"` : ""}><span class="live" data-live="${name}">${cellText(values[name], sheet.formats?.[name])}</span></td>`;
        } else {
          const v = sheet.cells[name];
          html += `<td class="${typeof v === "number" ? "num" : "label"}"><button type="button" class="sheetref" data-action="l-ref-${name}" aria-label="${name}: ${esc(cellText(v, sheet.formats?.[name])) || "empty"}, insert this reference" title="Insert ${name} at the cursor">${esc(cellText(v, sheet.formats?.[name]))}</button></td>`;
        }
      }
      html += "</tr>";
    }
    html += `</tbody></table></div>`;
    html += `<p class="sheetrule"><strong>Formulas only.</strong> A typed number — even the right one — does not pass. Use cell references; click a data cell to insert its reference at the cursor. Checks also run on hidden variants of the figures.${sheet.texts ? " The sign ␣ shows a space that a real spreadsheet hides." : ""}</p>`;
    const many = fields.length > 8;
    if (many) html += `<details class="tiny sheetcells"${Object.keys(errors[slot] ?? {}).length ? " open" : ""}><summary>What each of the ${fields.length} cells holds</summary>`;
    html += `<ul class="tiny muted sheethelp">${fields.map((f) => `<li><strong>${f.key}</strong>: ${esc(f.label.replace(/^[A-Z]\d+ · /, ""))}${errors[slot]?.[f.key] ? ` <span class="fielderror" id="err-${f.key}">${esc(errors[slot][f.key])}</span>` : ""}</li>`).join("")}</ul>${many ? "</details>" : ""}`;
    // Inside the answer form: type="button" so they never submit it.
    const tool = (label, action) => btn(label, action).replace("<button", '<button type="button"');
    html += `<div class="actions sheettools">${tool("Fill down", "l-filldown")}${tool("Fill right", "l-fillright")}${tool("Download values (CSV)", "l-csv-values")}${tool("Download formulas (CSV)", "l-csv-formulas")}</div><p class="tiny muted" id="sheetToolNote" role="status"></p>`;
    return html + `<details class="tiny muted sheethow"><summary>How this sheet works</summary><p>Live results update as you type (a calculation tool, never counted as help). Arrow keys and Enter move between answer cells. Fill down (Ctrl+D) and Fill right (Ctrl+R) copy the formula of the selected cell into the answer cells below it or to its right, moving references that have no $. Absolute references such as $B$2 stay fixed. Downloads open in any spreadsheet; work done there is not recorded.</p></details>`;
  }
  // Fill down: from `from` into the answer cells directly below it, in the
  // same column, while they are answer cells. Returns the cells filled.
  function fillDown(form, from, across = false) {
    const p = st().pending[form.dataset.slot];
    if (!p || !from?.dataset?.cell) return [];
    const col = from.dataset.cell.charCodeAt(0),
      row = Number(from.dataset.cell.slice(1));
    const formula = from.value.trim();
    if (!formula.startsWith("=")) return null;
    const filled = [];
    for (let k = 1; ; k++) {
      const name = across ? String.fromCharCode(col + k) + row : String.fromCharCode(col) + (row + k);
      const cell = form.querySelector(`.sheetcell[data-cell="${name}"]`);
      if (!cell) break;
      cell.value = across ? shiftFormula(formula, 0, k, levelOf(p.snapshot.sheet)) : shiftFormula(formula, k, 0, levelOf(p.snapshot.sheet));
      input(cell);
      filled.push(name);
    }
    return filled;
  }
  let lastCell = null;
  let lastCaret = null;
  function rememberSheetCaret(el) {
    if (!el?.classList?.contains("sheetcell")) return;
    lastCell = el.dataset.cell;
    showLine(el);
    lastCaret = { cell: el.dataset.cell, start: el.selectionStart ?? el.value.length, end: el.selectionEnd ?? el.value.length };
  }
  // SNT-WS-004: the caret/selection also moves through native pointer, arrow,
  // Home/End, Shift+selection and focus transfer without an input event.
  // Snapshot it before focus leaves the cell, and refresh after real changes.
  if (typeof document !== "undefined") {
    const rememberActiveCell = () => {
      const active = document.activeElement;
      if (active?.classList?.contains("sheetcell")) rememberSheetCaret(active);
    };
    document.addEventListener("pointerdown", rememberActiveCell, true);
    document.addEventListener("mousedown", rememberActiveCell, true);
    document.addEventListener("focusout", (e) => {
      if (e.target?.classList?.contains("sheetcell")) rememberSheetCaret(e.target);
    }, true);
    for (const type of ["pointerup", "mouseup", "keyup", "click", "select"]) {
      document.addEventListener(type, (e) => {
        if (e.target?.classList?.contains("sheetcell")) rememberSheetCaret(e.target);
      }, true);
    }
    document.addEventListener("selectionchange", rememberActiveCell, true);
  }
  function sheetTool(kind) {
    const form = document.getElementById("item");
    const note = document.getElementById("sheetToolNote");
    const p = form && st().pending[form.dataset.slot];
    if (!p?.snapshot.sheet) return;
    if (kind === "filldown" || kind === "fillright") {
      const from = form.querySelector(`.sheetcell[data-cell="${lastCell}"]`) ?? form.querySelector(".sheetcell");
      const where = kind === "fillright" ? "to the right of" : "below";
      let filled;
      try {
        filled = fillDown(form, from, kind === "fillright");
      } catch (e) {
        note.textContent = isError(e) ? `${e.code} ${e.message}` : "This formula cannot be filled down.";
        return;
      }
      note.textContent = filled === null ? `Type a formula (=…) in ${from.dataset.cell} first, then fill it.` : filled.length ? `Filled ${filled.join(", ")} from ${from.dataset.cell}.` : `No answer cell ${where} ${from.dataset.cell}.`;
      return;
    }
    const fields = p.snapshot.fields.map((f) => f.key);
    const formulas = Object.fromEntries(fields.map((k) => [k, drafts[form.dataset.slot]?.[k] ?? ""]).filter(([, v]) => v));
    const csv = toCSV({ ...p.snapshot.sheet.cells, ...formulas }, sheetBounds(p.snapshot.sheet.cells, fields), kind, levelOf(p.snapshot.sheet), p.snapshot.sheet.formats);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `skilltrail-sheet-${kind}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    note.textContent = kind === "values" ? "Downloaded the values shown (no formulas)." : "Downloaded the formulas. Text cells are protected so a spreadsheet does not run them (some spreadsheets drop that protection if you save the file again as CSV).";
  }

  function livePreview(slot, sheet, fields) {
    const formulas = Object.fromEntries(fields.map((f) => [f.key, drafts[slot]?.[f.key] ?? ""]).filter(([, v]) => v));
    return evaluateSheet({ ...sheet.cells, ...formulas }, sheetBounds(sheet.cells, fields.map((f) => f.key)), levelOf(sheet));
  }

  function item(l, itemId, slot = slotOf(l.id, itemId)) {
    // Actions name the slot only when it is not the lesson's own one (reviews).
    const ref = slot === slotOf(l.id, itemId) ? `${l.id}|${itemId}` : `${l.id}|${itemId}|${slot}`;
    const meta = itemOf(l.id, itemId);
    const isCheck = meta.kind === "check";
    const r = results[slot];
    if (r) return correction(l, itemId, r, isCheck, slot);
    const p = openedItem(st(), slot) ?? beginItem(st(), l.id, itemId);
    ctx.save();
    const typed = drafts[slot] ?? answers.of(slot, p.id);
    if (typed) drafts[slot] = typed;
    const shown = p.snapshot;
    const support = helpOf(st(), p.id).map((e) => e.label);
    const hints = isCheck ? [] : (exercise(p)?.hints ?? []);
    return `<div class="item${shown.sheet ? " item-sheet" : ""}" id="item-${esc(itemId)}">
 ${isCheck ? "" : `<p class="tag">Counts as: ${pendingLabel(st(), p, p.skills)}${support.length ? " · " + esc(support.join(", ")) : ""}</p>`}
 ${shown.context ? `<p>${formulaText(shown.context)}</p>` : ""}
 ${shown.simulated ? '<p class="tag">Simulated data</p>' : ""}
 ${shown.chart ? chart(shown.chart) : ""}
 ${shown.table ? table(shown.table) : ""}
 ${shown.data.length ? `<div class="data">${shown.data.map((d) => `<div class="datum"><small>${esc(d.label)}</small><strong>${esc(d.value)}</strong></div>`).join("")}</div>` : ""}
 <p class="asked"><strong>${questionLines(shown.question).map((q) => `<span>${formulaText(q)}</span>`).join(" ")}</strong></p>
 ${isCheck || shown.sheet ? "" : '<p class="muted tiny">Round to two decimals unless asked otherwise. A unit is optional but must match (€, %, ×, points). No thousands separators.</p>'}
 <form id="item" data-slot="${esc(slot)}"${shown.sheet ? " data-sheet" : ""}>${shown.sheet ? grid(slot, shown.sheet, shown.fields) : shown.fields.map((f, i) => field(slot, f, i)).join("")}
 <p role="alert" class="fielderror" id="itemError"></p><button class="btn primary">${isCheck ? "Check" : "Check my answer"}</button></form>
 ${
   isCheck
     ? ""
     : `<div class="actions">${p.hint < 3 ? btn(HINT_BUTTONS[p.hint], "l-hint-" + ref) : ""}${slot.startsWith("rv:") || l.kind === "mission" ? "" : btn("Skip to a new case", "l-next-" + ref)}</div>
 ${p.hint ? `<div class="explain" tabindex="-1" id="hint">${hints.slice(0, p.hint).map((h, i) => `<p><strong>Hint ${i + 1}</strong> · ${formulaText(h)}</p>`).join("")}${btn("Back to answer", "l-focus")}</div>` : ""}`
 }</div>`;
  }

  function correction(l, itemId, r, isCheck, slot) {
    // Actions name the slot only when it is not the lesson's own one (reviews).
    const ref = slot === slotOf(l.id, itemId) ? `${l.id}|${itemId}` : `${l.id}|${itemId}|${slot}`;
    const ex = exercise(r.attempt);
    const score = r.items.filter((i) => i.status === "correct").length;
    // “125.55 €” is not cut before its unit; “new customers” may be.
    const whole = (value, unit) => (unit && unit.length < 3 ? `<span class="whole">${esc(String(value))} ${unitText(unit)}</span>` : esc(String(value)) + (unit ? " " + unitText(unit) : ""));
    const show = (it) =>
      it.type === "choice"
        ? esc(it.options[it.answer])
        : it.type === "formula"
          ? `<code>${esc(it.answer)}</code>${it.answer.startsWith("=") ? " → " + esc(it.value) : ""}`
          : whole(it.answer, it.unit);
    const expected = (it) =>
      it.type === "choice" ? esc(it.options[it.expected]) : whole(it.expected, it.unit);
    const next = l.exercises.find((e) => e.level > (l.exercises.find((x) => x.id === itemId)?.level ?? 99));
    const inReview = currentPage.startsWith("review-item:");
    // After a mistake, the answer is on the screen: another case comes before the next level.
    const solved = score === r.items.length;
    // Nothing left at a higher level: the same next step as Today.
    const after = solved && !inReview && (isCheck || !next) ? nextFinanceStep(st().attempts, { lessonId: l.id, itemId }, { chapters: CHAPTERS, lessonById }) : null;
    const misses = solved || inReview ? 0 : missesInARow(st().attempts.filter((a) => a.lessonId === l.id && a.itemId === itemId), isSolved);
    const basis = misses >= FINANCE_MISSES ? missingBasis(l, st().attempts, lessonById) : null;
    const stuck =
      misses < FINANCE_MISSES || (l.kind === "mission" && !basis)
        ? ""
        : `<div class="notice stack" id="stuck"><p><strong>${misses} misses in a row on this exercise.</strong> One missing piece is usually enough to explain it.${l.kind === "mission" ? "" : " Read the worked example again, then take a new case with the first hint."}${basis ? ` This part builds on “${esc(basis.title)}”, not solved yet: starting there may be quicker.` : ""}</p><div class="actions">${l.kind === "mission" ? "" : btn("Back to the lesson", "l-tab-learn")}${basis ? btn(`Open: ${basis.title}`, "l-lesson-" + basis.id) : ""}</div></div>`;
    return `<div class="explain" id="review" tabindex="-1"><h2>${score}/${r.items.length} correct · ${attemptLabel(st(), r.attempt)}</h2>
 ${reviewLines(r.items, (it) => `<p><strong>${esc(it.label)} · ${it.status}</strong><br>Your answer: ${show(it)}${it.status === "correct" ? "" : `. Expected: ${expected(it)}`}${it.message ? `<br>${formulaText(it.message)}` : ""}</p>`)}
 <ol class="workedsteps">${(ex?.steps ?? r.attempt.snapshot.steps ?? []).map((s) => `<li>${formulaText(s)}</li>`).join("")}</ol>
 ${ex?.takeaway ? `<p><strong>In practice:</strong> ${formulaText(ex.takeaway)}</p>` : ""}</div>${stuck}
 <div class="actions">${
   inReview
     ? btn(dueReviews(st()).length ? "Next review →" : "Back to reviews", "l-reviews", true) + btn("Open the lesson", "l-lesson-" + l.id)
     : l.kind === "mission"
       ? btn("Retry this step", "l-retry-" + ref) + btn(next ? `Step ${next.level} →` : "Write the recommendation →", "l-item-" + l.id + "|" + (next ? next.id : "recommend"), true)
       : (isCheck ? btn("Try another question", "l-next-" + ref, !after) : btn("Retry this case", "l-retry-" + ref) + btn("New case →", "l-next-" + ref, !after && (!next || !solved))) +
       (!isCheck && next ? btn(`Level ${next.level} →`, "l-item-" + l.id + "|" + next.id, solved) : after ? btn(`Next: ${after.title} →`, after.action, true) : "")
 }</div>`;
  }

  // ---------- Actions ----------

  // Opening a lesson shows its explanation and formula: recorded as a
  // reference (definition) for its skills, like the library. The worked
  // example is recorded separately, only when shown.
  function enter(id) {
    const l = lessonById[id];
    st().prefs ??= {};
    st().prefs.last = { lessonId: id };
    // Entering a lesson shows its explanation (an exposure); a mission's
    // brief shows no formula, so it records none.
    if (l.kind !== "mission") help(st(), "definition", lessonSkills(l), l.title + " lesson");
    ctx.save();
  }

  const here = (lessonId) => (currentPage.startsWith("review-item:") ? currentPage : "lesson:" + lessonId);

  // ---------- Reviews ----------

  const day = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  function reviewBanner() {
    const due = dueReviews(st());
    return due.length
      ? `<div class="section notice"><strong>${due.length} review${due.length === 1 ? "" : "s"} ready.</strong> A few minutes, no lesson shown first: the best way to check what has stuck. ${btn("Start reviewing →", "l-reviews", true)}</div>`
      : "";
  }
  function reviews() {
    const all = schedule(st());
    const due = dueReviews(st());
    const later = all.filter((r) => !r.isDue).slice(0, 6);
    const row = (r, open) =>
      `<div class="listrow"><span class="grow"><strong>${esc(REGISTRY[r.skill].label)}</strong><small>${esc(lessonById[r.lessonId].title)} · ${r.kind === "check" ? "concept question" : r.kind === "workspace" ? "new case in the CAC workspace" : "new case"} · last practised ${day(Date.parse(r.lastAt))}${r.independent ? ` · solved on your own ${r.independent}×` : ""}</small></span>${open ? btn("Review", `l-review-${r.lessonId}|${r.itemId}|${r.skill}`, true) : `<span class="status">From ${day(r.due)}</span>`}</div>`;
    return (
      heading("FINANCE & ANALYTICS", "Reviews", "Skills you practised come back after a few days, as new cases with no lesson shown first. Missing a review costs nothing: it simply waits.") +
      `<div class="section"><h2>Ready now</h2>${due.length ? `<div class="rows">${due.map((r) => row(r, true)).join("")}</div>` : `<p class="muted">Nothing to review right now.${all.length ? "" : " Practise a lesson first: its skills will come back here."}</p>`}</div>` +
      (later.length ? `<div class="section"><h2>Coming up</h2><div class="rows">${later.map((r) => row(r, false)).join("")}</div></div>` : "") +
      `<p class="muted tiny">Intervals after each success on your own: ${REVIEW.intervalsDays.join(", ")} days (review schedule v${REVIEW.version}). Two successes on your own, on different cases, at least ${POLICY.durable.minDaysApart} days apart, show a skill as “Retained over time”.</p>`
    );
  }
  function reviewItem(lessonId, itemId, skill) {
    const l = lessonById[lessonId];
    return (
      `<div class="actions back">${btn("← Reviews", "l-reviews")}</div>` +
      heading("REVIEW", esc(itemOf(lessonId, itemId).title), esc(l.title) + " · no lesson shown first. Hints are available; they are recorded as usual.") +
      `<div class="workspace"><div class="lesson">${item(l, itemId, reviewSlot({ lessonId, itemId, skill }))}</div><aside><div class="panel"><h3>Tools</h3><p class="muted tiny">The calculator is never counted as help.</p>${calculator()}</div></aside></div>`
    );
  }

  function click(action) {
    const rest = action.slice(2);
    const dash = rest.indexOf("-");
    const verb = dash < 0 ? rest : rest.slice(0, dash);
    const arg = dash < 0 ? "" : rest.slice(dash + 1);
    const [lessonId, itemId, given] = arg.split("|");
    const slot = given || (itemId ? slotOf(lessonId, itemId) : null);
    switch (verb) {
      case "overview":
        return ctx.go("finance");
      case "reviews": {
        const next = dueReviews(st())[0];
        if (next && currentPage.startsWith("review-item:")) return click(`l-review-${next.lessonId}|${next.itemId}|${next.skill}`);
        return ctx.go("review");
      }
      case "review": {
        const [lid, iid, skill] = arg.split("|");
        const r = schedule(st()).find((x) => x.skill === skill && x.lessonId === lid && x.itemId === iid);
        if (!r) return ctx.go("review");
        const rs = reviewSlot(r);
        delete results[rs];
        delete drafts[rs];
        startReview(st(), r);
        ctx.save();
        if (r.kind === "workspace") return ctx.openWorkspace(r.itemId);
        return ctx.go(`review-item:${lid}|${iid}|${skill}`, "#item-" + iid);
      }
      case "chapter":
        return ctx.go("chapter:" + arg);
      case "lesson": {
        const l = lessonById[arg];
        if (!l) return;
        if (l.kind === "workspace") return ctx.openWorkspace();
        tab = "learn";
        enter(arg);
        return ctx.go("lesson:" + arg);
      }
      case "tab":
        tab = arg;
        if (arg === "learn") enter(currentLesson);
        return ctx.go("lesson:" + currentLesson, ".tabs .active");
      case "example":
        shownExample.add(arg);
        help(st(), "worked-example", lessonSkills(lessonById[arg]), lessonById[arg].title + " worked example");
        ctx.save();
        return ctx.go("lesson:" + arg, ".workedsteps");
      case "item":
        currentItem[lessonId] = itemId;
        tab = "practice";
        return ctx.go("lesson:" + lessonId, "#item-" + itemId);
      case "hint": {
        const p = st().pending[slot];
        if (!p || p.hint >= 3) return;
        p.hint++;
        help(st(), HINT_TYPES[p.hint - 1], p.skills, "hint " + p.hint);
        ctx.save();
        return ctx.go(here(lessonId), "#hint");
      }
      case "redraw":
        demoSeed[arg] = (demoSeed[arg] ?? 1) + 1;
        return ctx.go("lesson:" + arg, `[data-action="l-redraw-${arg}"]`);
      case "gstart":
      case "gnew": {
        const m = lessonById[arg];
        if (!m?.game) return;
        if (ctx.blocked?.()) {
          quarterMsg[arg] = "Saving is disabled in this tab: the quarter cannot start here.";
          return ctx.go("lesson:" + arg);
        }
        const open = openGame(st(), m.game);
        if (!open) {
          startGame(st(), m.game, { id: uuid(), seed: newSeed(), at: new Date().toISOString() });
          if (!ctx.save()) st().games.pop();
        }
        currentItem[arg] = "quarter";
        return ctx.go("lesson:" + arg, "#quarterMonthTitle"); // the figures first, not the fields
      }
      case "model":
        shownModel.add(arg);
        return ctx.go("lesson:" + arg, ".explain");
      case "ref": {
        const form = document.getElementById("item");
        if (!form || form.dataset.sheet === undefined) return;
        const active = document.activeElement;
        const activeCell = active?.classList?.contains("sheetcell") ? active : null;
        const target = activeCell ?? (lastCell ? form.querySelector(`.sheetcell[data-cell="${lastCell}"]`) : null) ?? form.querySelector(".sheetcell");
        if (!target) return;
        // Use the live selection when the cell still has focus; when a
        // reference button has taken focus, use the snapshot taken just
        // before that focus transfer (pointerdown/mousedown/focusout/keyup/
        // selectionchange/select). Never rely on a previous edit position.
        const known = lastCaret?.cell === target.dataset.cell ? lastCaret : null;
        const live = activeCell === target && Number.isInteger(target.selectionStart) ? { start: target.selectionStart, end: target.selectionEnd ?? target.selectionStart } : null;
        const fallback = Number.isInteger(target.selectionStart) ? target.selectionStart : target.value.length;
        const start = live ? live.start : known ? known.start : fallback;
        const end = live ? live.end : known ? known.end : Number.isInteger(target.selectionEnd) ? target.selectionEnd : start;
        const insert = target.value === "" ? "=" + arg : arg;
        // The formula line shows what was added: keep the sheet where it is, the
        // next reference is often beside this one.
        target.focus({ preventScroll: Boolean(document.getElementById("sheetLine")) });
        target.setRangeText(insert, start, end, "end");
        target.selectionStart = target.selectionEnd = start + insert.length;
        input(target);
        rememberSheetCaret(target);
        const note = document.getElementById("sheetToolNote");
        if (note) note.textContent = `Inserted ${arg} into ${target.dataset.cell}.`;
        return;
      }
      case "tocell": {
        const cells = [...document.querySelectorAll("#item .sheetcell")];
        const cell = cells.find((c) => c.dataset.cell === lastCell) ?? cells[0];
        cell?.scrollIntoView({ block: "center", inline: "center" });
        return cell?.focus({ preventScroll: true });
      }
      case "filldown":
        return sheetTool("filldown");
      case "fillright":
        return sheetTool("fillright");
      case "csv":
        return sheetTool(arg === "formulas" ? "formulas" : "values");
      case "focus":
        return document.querySelector("#item [data-first], #item input")?.focus();
      case "retry":
        delete results[slot];
        delete drafts[slot];
        return ctx.go(here(lessonId), "#item-" + itemId);
      case "next":
        delete results[slot];
        delete drafts[slot];
        nextItem(st(), slot);
        ctx.save();
        return ctx.go("lesson:" + lessonId, "#item-" + itemId);
    }
  }

  function submit(form) {
    if (form.id === "quarterMonth" || form.id === "quarterDebrief") return quarterSubmit(form);
    if (form.id === "missionNote") {
      const m = lessonById[form.dataset.mission];
      const changed = note(st(), noteKey(m), form.elements.text.value);
      const saved = ctx.save();
      if (saved) {
        delete missionDrafts[m.id];
        unsent.saved(m.id);
        document.querySelector("#main .unsent")?.remove();
        clearFormDraft(form);
      }
      document.getElementById("missionSaved").textContent = saved ? (changed ? "Saved." : "No change to save.") : "Not saved.";
      return;
    }
    const slot = form.dataset.slot;
    const values = Object.fromEntries(new FormData(form));
    drafts[slot] = values;
    const r = submitItem(st(), slot, values);
    if (!r) return;
    if (r.errors) {
      errors[slot] = r.errors;
      ctx.go(currentPage, "#item [aria-invalid=true]");
      return;
    }
    delete errors[slot];
    delete drafts[slot];
    answers.sent(slot);
    results[slot] = r;
    ctx.save();
    ctx.go(currentPage, "#review");
  }

  function input(el) {
    const form = el.form;
    if (form?.id === "missionNote") {
      missionDrafts[form.dataset.mission] = el.value;
      unsent.keep(form.dataset.mission, el.value);
      markFormDraft(form);
      const t = el.value.trim();
      document.getElementById("wordCount").textContent = `${t ? t.split(/\s+/).length : 0} words · aim for about ${lessonById[form.dataset.mission].recommendation.limit}`;
      return;
    }
    if (form?.id === "missionGrid") {
      const m = lessonById[form.dataset.mission];
      const ticked = [...form.querySelectorAll("input:checked")].map((x) => x.value);
      note(st(), selfKey(m), ticked.join(","));
      ctx.save();
      document.getElementById("gridScore").textContent = `${ticked.length}/${m.recommendation.criteria.length} criteria met`;
      return;
    }
    if (form?.id === "quarterMonth") {
      markFormDraft(form);
      if (el.dataset.budget !== undefined) quarterTotal(form);
      return;
    }
    if (form?.id === "quarterDebrief") {
      markFormDraft(form);
      return;
    }
    if (el.classList?.contains("sheetcell")) rememberSheetCaret(el);
    if (form?.id === "demo") {
      const v = demoValues[form.dataset.lesson];
      const d = DEMOS[lessonById[form.dataset.lesson]?.demo?.type];
      const f = d?.fields.find((x) => x.key === el.name);
      if (!v || !f) return;
      v[f.key] = Math.min(f.max, Math.max(f.min, Number(el.value)));
      form.querySelector(`[data-for="${f.key}"]`).textContent = f.show(v[f.key]);
      document.getElementById("demoOut").innerHTML = d.output(v, demoSeed[form.dataset.lesson] ?? 1);
      return;
    }
    if (form?.id !== "item") return;
    const slot = form.dataset.slot;
    drafts[slot] ??= {};
    drafts[slot][el.name] = el.value;
    answers.keep(slot, st().pending[slot]?.id, drafts[slot]);
    if (form.dataset.sheet !== undefined) {
      const p = st().pending[slot];
      if (!p) return;
      const values = livePreview(slot, p.snapshot.sheet, p.snapshot.fields);
      for (const span of form.querySelectorAll("[data-live]")) span.textContent = cellText(values[span.dataset.live], p.snapshot.sheet.formats?.[span.dataset.live]);
    }
  }

  // Spreadsheet keyboard: arrows move between answer cells; Enter moves
  // down and submits from the last cell.
  function keydown(e) {
    const el = e.target;
    if (!el.classList?.contains("sheetcell")) return;
    rememberSheetCaret(el);
    // Ctrl+D / Ctrl+R (Cmd on Mac): fill this cell from the answer cell above
    // or on the left, as in spreadsheets.
    if ((e.ctrlKey || e.metaKey) && ["d", "r"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      const right = e.key.toLowerCase() === "r";
      const c = el.dataset.cell.charCodeAt(0),
        row = Number(el.dataset.cell.slice(1));
      const name = right ? String.fromCharCode(c - 1) + row : String.fromCharCode(c) + (row - 1);
      const source = el.form.querySelector(`.sheetcell[data-cell="${name}"]`);
      const note = document.getElementById("sheetToolNote");
      if (!source?.value.trim().startsWith("=")) return void (note.textContent = right ? "Ctrl+R copies the formula of the answer cell just on the left." : "Ctrl+D copies the formula of the answer cell just above.");
      try {
        const tables = levelOf(st().pending[el.form.dataset.slot]?.snapshot.sheet);
        el.value = right ? shiftFormula(source.value.trim(), 0, 1, tables) : shiftFormula(source.value.trim(), 1, 0, tables);
        input(el);
        note.textContent = `Filled ${el.dataset.cell} from ${source.dataset.cell}.`;
      } catch (err) {
        note.textContent = isError(err) ? `${err.code} ${err.message}` : "This formula cannot be filled down.";
      }
      return;
    }
    const cells = [...el.form.querySelectorAll(".sheetcell")];
    const i = cells.indexOf(el);
    const pos = (c) => [c.dataset.cell.charCodeAt(0), Number(c.dataset.cell.slice(1))];
    // Nearest answer cell in a direction (dc, dr), on the same row or column.
    const by = (dc, dr) => {
      const [col, row] = pos(el);
      return cells
        .map((c) => [c, ...pos(c)])
        .filter(([, cc, rr]) => (dc ? rr === row && Math.sign(cc - col) === dc : cc === col && Math.sign(rr - row) === dr))
        .sort((a, b) => Math.abs(a[1] - col) + Math.abs(a[2] - row) - (Math.abs(b[1] - col) + Math.abs(b[2] - row)))[0]?.[0];
    };
    let target = null;
    if (e.key === "ArrowDown") target = by(0, 1) ?? cells[i + 1];
    else if (e.key === "ArrowUp") target = by(0, -1) ?? cells[i - 1];
    else if (e.key === "ArrowRight" && el.selectionStart === el.value.length) target = by(1, 0);
    else if (e.key === "ArrowLeft" && el.selectionStart === 0) target = by(-1, 0);
    else if (e.key === "Enter") {
      e.preventDefault();
      if (cells[i + 1]) target = cells[i + 1];
      else el.form.requestSubmit();
    } else return;
    if (target) {
      e.preventDefault();
      target.focus();
    }
  }

  // ---------- Passport ----------

  // A skill has one row, where it is first taught: a second one, in another
  // chapter, would count the same proof twice.
  function passportRows() {
    const listed = new Set();
    return CHAPTERS.filter((c) => c.lessons.length)
      .map((c) => {
        const rows = c.lessons
          .flatMap((lid) => lessonSkills(lessonById[lid]).map((k) => [lid, k]))
          .filter(([, k]) => !listed.has(k) && listed.add(k))
          .map(([lid, k]) => {
            const e = skillEvidence(st(), k);
            return `<tr data-practised="${e.attempts > 0}"><th>${esc(REGISTRY[k].label)}<br><small class="muted">${esc(lessonById[lid].title)} · ${REGISTRY[k].facet}</small></th><td>${withLastPractised(e.label, e.lastAt)}</td><td>${e.attempts ? e.correct + "/" + e.attempts : "—"}</td><td>${e.independent || "—"}</td></tr>`;
          })
          .join("");
        return `<tr data-practised="${rows.includes('data-practised="true"')}" data-group><th colspan="4" class="grouphead">${esc(c.title)}</th></tr>${rows}`;
      })
      .join("");
  }

  // QA-003: every professional mission, for the Missions page.
  function missionRows() {
    const ids = CHAPTERS.flatMap((c) => c.missions ?? []).filter((id) => lessonById[id]);
    return ids
      .map((mid) => {
        const m = lessonById[mid];
        return `<button class="listrow" data-action="l-lesson-${m.id}"><span class="grow"><strong>${esc(m.title)}</strong><small>${esc(m.summary)} About ${m.minutes} min</small></span><span class="status${missionStatus(m) === "Not started" ? " status-new" : ""}">${missionStatus(m)}</span><span aria-hidden="true">›</span></button>`;
      })
      .join("");
  }

  // Read-only summaries for Today/Learn (real stored facts, no invented score).
  function missionSummaries() {
    return CHAPTERS.flatMap((c) => c.missions ?? [])
      .filter((id) => lessonById[id])
      .map((mid) => {
        const m = lessonById[mid];
        const solved = m.exercises.every((x) => attemptsOf(mid).some((a) => a.itemId === x.id && isSolved(a)));
        const written = (recommendation(st(), noteKey(m)) ?? "").trim().length > 0;
        const played = !m.game || Boolean(gamesOf(st(), m.game).at(-1)?.closedAt);
        return { id: mid, title: m.title, summary: m.summary, minutes: m.minutes, status: missionStatus(m), solved, written, finished: solved && written && played };
      });
  }

  return {
    missionRows,
    missionSummaries,
    hasUnsavedDrafts,
    dueReviewCount: () => dueReviews(st()).length,
    render(page) {
      currentPage = page;
      if (page === "finance") return overview();
      if (page === "review") return reviews();
      if (page.startsWith("review-item:")) {
        const [lid, iid, skill] = page.slice(12).split("|");
        currentLesson = lid;
        return reviewItem(lid, iid, skill);
      }
      if (page.startsWith("chapter:")) return chapter(page.slice(8));
      if (page.startsWith("lesson:")) {
        currentLesson = page.slice(7);
        return lessonPage(currentLesson);
      }
      return null;
    },
    click,
    keydown,
    focusin: (el) => {
    if (el.classList?.contains("sheetcell")) rememberSheetCaret(el);
    },
    resume: () => st().prefs?.last?.lessonId && lessonById[st().prefs.last.lessonId],
    submit,
    input,
    passportRows,
    reviewBanner: () => reviewBanner(),
    crumb(page) {
      if (page === "review" || page.startsWith("review-item:")) return "Reviews";
      if (page.startsWith("chapter:")) return CHAPTERS.find((c) => c.id === page.slice(8))?.title;
      if (page.startsWith("lesson:")) return lessonById[page.slice(7)]?.title;
      return "Finance & Analytics";
    },
    policyNote: () => `Evidence policy v${POLICY.version}`,
  };
}
