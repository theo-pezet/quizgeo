# Academy handoff — Finance engine

## Completed
- Standalone ES module `finance-engine.mjs` with seeded synthetic cases, validated inputs, five financial metrics, decimal parsing, two-decimal rounding and grading.
- `finance-engine.test.mjs`: 17 checks, including validation of 1,000 generated cases.
- All 17 checks passed in a JavaScript execution environment using the same function bodies committed to the repository. Both committed files were read back and matched the submitted text. The Node module test command itself has not yet been executed; no browser, Expo or CI tests were run.

## Reproduce locally
From repository root: `node academy/finance-engine.test.mjs`.

## Next
Build a standalone English desktop-first interface with explicit units, no answer choices, feedback only after a complete submission, separate first attempts and retries, local progress and versioned export. Ask learners to explain the budget decision; do not score open-ended reasoning as a verified skill yet. Test accessibility and browser behavior before deployment.

## Boundaries
No dependency changes, no main merge, no Cloudflare changes, no paid resources. Repository is public. Generated data are fictional; attribution is a simplified assumption, not causal incrementality. Cases can intentionally have negative gross profit. Numeric inputs accept a decimal dot or comma and up to two decimals, but no grouping separators. Do not equate gross profit less ads with net profit or paid-media CAC with blended CAC.

## Review request for Claude
Independently verify financial definitions, rounding edge cases, case realism, numeric input usability and the distinction between practice scores and demonstrated mastery. Review changes in `academy/finance-lab` before proposing a merge. Preserve the mobile application.

## UI implementation — 2026-12-12
- Added `academy/index.html` with responsive English UI, native browser modules, mission form, deterministic feedback, independent vs assisted attempts, local progress, per-metric practice accuracy, recommendation notes, and versioned JSON export.
- Read-back equality verified. Static checks: unique HTML IDs, all literal DOM ID references present, engine import present, no external scripts. Browser execution not yet verified (local environment cannot resolve GitHub). No CI or deployment performed.
- Run from a checked-out branch: `python -m http.server 8000` from repository root; open http://localhost:8000/academy/ . Do not use file:// because the ES module import requires HTTP.
- Next acceptance tests: empty/invalid input, correct and wrong submission, duplicate submit, retry classification, new case, reload persistence, JSON export, keyboard navigation, narrow viewport, blocked storage, malformed stored data. Review storage recovery and cross-tab conflicts before treating progress as reliable. Strategic text is saved locally, not evaluated.
- No production changes, no merge, no additional dependencies or paid resources. Browser prototype remains experimental.

## Tranche CAC du 12 décembre 2026 — point de reprise

Branche locale academy/finance-lab, base 892fef2. Aucun push, déploiement, changement mobile, CI, Cloudflare ou facturation. Coût supplémentaire 0 €. Lire le diff avec `git diff 892fef2 HEAD -- academy`. Les notes v0.1 ci-dessus décrivent l'ancien prototype.

- bdfa954 — progress.mjs et progress.test.mjs. État de pratique distinct du moteur financier inchangé. Lecture de skilltrail.academy.finance.v1 si v2 absente, conservation de la clé v1. Aucune fusion ultérieure des deux versions. Les essais v1 restent identifiables par leur ancien schéma et portent sur cinq KPI.
- 8538007 — index.html, academy.css et academy.mjs reprennent le HTML, les styles, les icônes et les interactions de la référence v0.2. Séparation pour tester la logique sans DOM, aucun paquet applicatif ajouté. Durcissement de la validation des sauvegardes et sixième test. Six destinations, deux thèmes, autres laboratoires Planned. L’Overview masque la formule pendant un essai ouvert. Le passeport montre les résultats observés par indicateur et le journal exportable.
- Light explique le périmètre, la fraction, le contrôle inverse et deux scénarios de contribution. Training commence à la graine 100001 (18 000 / 597 ≈ 30,15 €), Deep work reprend la graine historique ou 1. Cas mensuels fictifs HT. Arrondir uniquement le résultat final au centième, demi-unités à l'écart de zéro. Point ou virgule, aucun séparateur de milliers. Aucun score pour saisie invalide. Les cinq KPI du cas 1 valent 34 560 €, 72 %, 15,04 €, 1,62 × et 26 560 €. La recommandation est séparée de la note numérique.
- Un essai commence à l'ouverture du mode pratique. Les modes gardent des brouillons séparés en mémoire. Les aides sont persistées immédiatement. Un indice CAC ou une leçon concerne aussi tout cas Deep work ouvert. Une autre formule concerne uniquement Deep work. Recherche seule et calculatrice neutres. Les corrections consultées marquent aussi les essais ouverts concernés. Une nouvelle soumission sur un identifiant corrigé est assistée. Le changement de mode seul ne crée aucun score. Skip abandonne les calculs en cours. Les réponses déjà soumises, les notes enregistrées et les aides survivent au rechargement normal.
- Export Skill passport en JSON v2 avec historique, identifiants, réponses, aides, dates ISO, recommandations et versions. Données locales en clair, éviter toute information sensible. Web Locks réserve l'écriture à un onglet. En cas de conflit, stockage inaccessible, illisible ou plein, exporter la session en mémoire puis recharger après résolution. Ne pas effacer l'original avant sauvegarde. Sans Web Locks utiliser localhost ou HTTPS avec un navigateur compatible. L'export de secours ne récupère pas les octets illisibles.

### Reproduire depuis la racine

```sh
node academy/finance-engine.test.mjs
node --test academy/progress.test.mjs
python3 -m http.server 3000 --bind 127.0.0.1 --directory academy
```

Ouvrir http://127.0.0.1:3000/ dans le navigateur. Les données dépendent de l’origine exacte, port inclus. Pour relire une ancienne sauvegarde utiliser sa même origine. Le double-clic file:// ne charge pas les modules.

Résultats exécutés sur cette version — 17/17 moteur et 6/6 logique, git diff --check propre. Chromium Linux sans interface via Playwright externe au dépôt, serveur HTTP local. Parcours des quatre étapes, recherche CAC et ouverture avec Entrée, trois indices, erreur et correction, relance assistée, saut de cas, saisie invalide, essai indépendant, cinq bonnes réponses dont virgule, note, rechargement, lecture de l'export téléchargé (trois essais), deuxième onglet bloqué, thème sombre, vérification de largeur à 320 px sur six destinations et mission, calculatrice et JSON corrompu laissé intact. Premier passage bloqué sur le changement de cas après relance, bouton ajouté. Deux erreurs du script de test (contexte multi-onglet, navigation vers Missions) corrigées avant le passage complet. Stockage indisponible et quota simulés en tests Node.

### Revue indépendante proposée

- ChatGPT — relire la clarté des indices, les distinctions CAC complet, attribution et rentabilité marginale. Tester avec une personne débutante. Vérifier les contrastes et l'ergonomie avec clavier seul et lecteur d'écran.
- Claude — contrôler la migration, la pertinence des aides entre modes, les arrondis et les cas négatifs. Vérifier notamment les collisions de graines à très longue échéance et les écritures concurrentes d'une ancienne version.
- Limites — aucun audit WCAG, comparaison pixel par pixel, test Safari/Firefox, appareil physique, CI ou suite mobile. Les cases de la grille, le thème et les brouillons non enregistrés sont temporaires. Pas d'import JSON, de synchronisation ni de certification. Une aide extérieure ou consultée avant le début d'un essai ne peut être déduite. La validation structurelle ne garantit pas l'intégrité de données modifiées manuellement.

# Mission Bedrock — Les fondations (Claude, from 14 Dec 2026)

Branch `academy/bedrock`, created from `abb5743` (`academy/finance-lab`, left untouched as the prototype reference). Codex's local commit `a3a95f5` is **not** included automatically; see lot 5. No merge into `main`, no deployment, no paid service, no mobile app change, no Expo code touched.

## How to run every test

```sh
node --test "academy/**/*.test.mjs"                    # unit tests
pip install -r academy/tests/requirements.txt           # pytest + Playwright (Python)
python -m playwright install chromium                   # or set CHROME_PATH to a local Chrome
python -m pytest academy/tests/browser -v -p no:cacheprovider
```

CI: `.github/workflows/academy-tests.yml` runs both on pushes to `academy/**` branches and on pull requests touching `academy/`. It has read-only permissions, no secrets, no deployment.

## Lot 1 — Safety net (done)

- `academy/tests/browser/`: pytest + Playwright. Fresh browser context per test, local HTTP server on a free port.
  - `test_core.py`: the 13 scenarios of the 14 Dec audit (one test each).
  - `test_codex_flow.py`: Codex's end-to-end scenario (`originaux/check.py` from his handoff archive), adapted to the shared fixtures. Its keyboard-return step only runs once the "Back to answer" button exists.
  - `test_known_defects.py`: the three real defects of the audit, as **strict xfail** — D1 calculator shows 15 decimals, D2 export after an unreadable save holds no original data, D3 missing favicon. When a defect is fixed the test turns red until its marker is removed, so a fix cannot go unnoticed and the markers cannot hide other regressions. The fourth audit failure (unnamed controls) was a false positive of the audit script: now a normal passing test.
- Results (Chrome, local): unit 7/7 files (17/17 engine checks + 6/6 progress), browser 14 passed, 3 xfailed.

## Lot 2 — Save format v3 (done)

New key `skilltrail.academy.finance.v3`. Files: `progress.mjs` (rewritten), `ids.mjs`, `skills.mjs`, fixtures in `tests/fixtures/`.

- **Facts, not verdicts.** An attempt stores `results` per skill, `answers`, `generator {id, version, seed}`, `snapshot` (the five figures shown) and `startedAt`/`at`. Help is a separate list `helpEvents {id, attemptId, caseId, type, skills, label, at}`. Help types: `retry`, `solution`, `worked-example`, `hint`, `definition`, `tool`, `unknown`.
- **Four separate versions:** `registryVersion` (skills.mjs), `contentVersion` (3, per attempt), generator version (per attempt), and the evaluation policy version (lot 4).
- **Skill ids** `<domain>.<concept>.<facet>` with facets recall / apply / interpret / decide, e.g. `finance.paid-media-cac.apply`. Ids are permanent; renames go through `aliases`. Format chosen so the mobile app can adopt the same registry later (not done: mobile untouched).
- **Ids.** New attempts, help events and notes: `crypto.randomUUID()` (fallback `getRandomValues`). The pending attempt gets its id at `begin`, so help is linked to it before submission. Migrated records: `legacy-<64-bit hash of their canonical content>`.
- **Migration.** v1 and v2 keys are never written or deleted. They are re-read and merged on every start; the merge is idempotent (same id + same content = duplicate, skipped). Consequence: an old v2 tab that keeps writing is picked up at the next start. Seeds and pending attempts come from v2 only on the first migration. Seed 0 is now accepted. Old attempts keep their old verdict (`legacy.kind`); old help labels are mapped to types and skills (`CAC hint 1/2/3` → hint/definition/solution, formula names → definition of that metric, lessons/corrections → worked-example).
- **Scoped help.** Help is recorded only on open attempts that evaluate the same skill: the margin formula no longer touches Training; a Training correction marks only the CAC skill of an open Deep work case (as a worked example from another case, `sourceCaseId`).
- **Recommendations** are versioned notes (max 4,000 characters, last 20 versions per case kept).
- **Web Lock name unchanged** (`skilltrail.finance.v2`) on purpose: a tab still running the old code and a tab running v3 exclude each other.

Limits (documented, not fixed):
- Deduplication of old history relies on content: two old attempts identical in every field, including the millisecond timestamp, become one. They could not be told apart anyway.
- Old help scope is reconstructed from labels; for `retry`, `worked correction` and unknown labels it covers every skill of the attempt.
- Snapshots of old attempts are regenerated from generator finance@1 (`snapshotSource: "regenerated"`); this is exact as long as finance@1 is never modified — it is frozen.
- If a v1 or v2 save is unreadable, the app blocks writes (as before). Lot 3 adds the recovery path.

Tests: unit 16/16 (`progress.test.mjs` rewritten around the two real fixtures) + engine 17/17; browser 15 passed, 3 xfailed (new: v2 save migrates in the browser and stays byte-identical).

## Lot 3 — Backups and recovery (done)

Files: `backup.mjs` (new), `progress.mjs` (`unreadable()`, `raw()`, `setAside()`), UI in the Skill passport and under the warning banner.

- **Export** (`Export backup`, also offered in the warning banner): a bundle `{format: "skilltrail.academy.backup", version: 1, exportedAt, raw, state}`. `raw` holds the exact text of the Academy keys only (v3, v2, v1 and quarantine copies), so an unreadable save travels byte for byte. `state` is omitted when a save is unreadable.
- **Import** (file field in the passport): accepts bundles and older exports (plain v3, v2 or v1 saves; the v0.2 "Export JSON" files are plain v2). A **preview** shows records to add, those already present, conflicts and unreadable parts; nothing changes until "Import". Records are merged by id: duplicates skipped, a same id with different content is a **conflict, reported, current version kept**. Pending attempts, seeds and preferences are not imported. Limit 5 MB.
- **Unreadable save:** writes stay blocked as before, and two explicit actions appear: download a backup, or "Set the unreadable save aside…" (two-step confirmation, no browser dialog). Setting aside copies the unreadable text under `skilltrail.academy.finance.quarantine.<time>.<v1|v2|v3>`, verifies the copy, then continues with what can still be read. An unreadable v3 save is replaced only after its copy is verified; v1/v2 keys are never modified — they are skipped while their content hash is unchanged (`ignoredLegacy`). Nothing is deleted. Needs this tab's lock.
- We do not claim to repair corrupted data: it is preserved, not restored.

Decision: a backup's internal duplicates (the same record in `raw` and `state`) are merged; their conflicts are counted in the preview.

Tests: unit 24/24 (new `backup.test.mjs`: export→wipe→import identity, double import adds nothing, conflict kept, old formats, key filtering, set-aside of v3 and legacy, set-aside refused without lock). Browser 17 passed, 2 xfailed. **Audit defect D2 fixed** (its xfail marker removed, the scenario is now a normal test).

## Lot 4 — Evidence levels, policy v1 (done)

File: `evidence.mjs` (new). Nothing it computes is saved: change the policy, bump `POLICY.version`, and every history is re-evaluated with no migration.

| Level | Learner-facing label | Reached when, for one skill of one attempt |
|---|---|---|
| 0 exposed | Correction reviewed | Wrong answer (the correction was shown) |
| 1 assisted | Solved with the worked solution | Correct after `solution`, `retry` (case already corrected) or `unknown` help |
| 2 guided | Solved with guidance | Correct after `hint` or `worked-example` (lesson, correction of another case) |
| 3 with-reference | Solved with a reference | Correct after `definition` (formula library, "Show formula") |
| 4 independent | Solved on your own | Correct with no help, or only neutral `tool` use |
| 5 durable | Retained over time | Skill level 4 at least twice, on different cases, ≥ 3 days apart |

- Each help caps only the skills it concerns: help on gross margin does not touch CAC (tested).
- Thresholds (`ceiling` per help type, `durable.successes`, `durable.minDaysApart`, `durable.distinctCases`) are data in `POLICY`, tested with other values. Durability uses an exact search, not a greedy pass (a greedy pass missed valid pairs; tested).
- What levels mean is stated in the code and in the passport: levels 0–4 describe one exercise; level 5 is a first sign of retention; **no level is a professional certification**.
- UI: the open attempt says how it will count ("Counts as: Solved with guidance · CAC hint 1"); the correction, the history and the passport use the same words. The passport table now shows best evidence, correct/attempted and the number of successes on your own per calculation, plus the policy version. The word "assisted" no longer appears to the learner.
- Facets: the registry separates recall / apply / interpret / decide; today only "apply" skills are evaluated. The Deep work recommendation (`finance.ad-budget.decide`) stays unscored: open-ended reasoning needs a rubric and review.

Change of behaviour to review: an old v2 attempt marked "assisted" only because of a formula opened for another metric is now shown as "Solved on your own" for the metrics that formula did not cover.

Tests: unit 32/32 (`evidence.test.mjs`: every help type's ceiling, wrong answers, scope, durability rules, configurable thresholds, encouraging labels). Browser 17 passed, 2 xfailed (wording updated in Codex's scenario, each change commented).

## Lot 5 — Quick fixes and review of Codex's a3a95f5 (done)

**Codex's a3a95f5** (recovered from his bundle, object id verified, diff identical to his `a3a95f5.diff`). Reviewed, then integrated **partially** in commit `7e61aec`, which keeps Codex as author:
- Taken: `coaching.mjs` + `coaching.test.mjs` (targeted advice after a wrong KPI: inverted ratio, revenue instead of spend, 0.72 instead of 72 %, total revenue instead of attributed revenue), and the "Back to answer" button after hints (keyboard return to the answer field; his browser scenario's keyboard step now runs and passes).
- Left out: `offline.mjs`. It bundles modules by deleting `import` lines with a regular expression and concatenating files; with the new modules it breaks (aliased imports such as `note as saveNote`, shared top-level names). A standalone/offline build should come from a real build step or an import map, decided later. Also left out: his HANDOFF notes about his preview server (still readable in a3a95f5).
- Review remark: the coaching guesses one likely error from the number only; its wording ("Check…") stays suggestive, which is right.

**Fixes:**
- D1 calculator: result shown rounded to 2 decimals with the exact value below; "Use as first number" chains operations on the exact value; calculator inputs accept up to 12 decimals.
- Units: answers such as `72%`, `€30.15`, `1.6×` are understood (`normalizeAnswer`); thousands separators stay refused because `1,000` is ambiguous with a decimal comma. Error message says so.
- D3 favicon: inline SVG icon, no extra file, no 404.
- Theme: remembered in `skilltrail.academy.prefs.theme` (kept apart from progress, so read-only tabs remember it too); defaults to the system setting.
- Browsers without Web Locks: still read-only (integrity first, as ChatGPT asked: a localStorage lock is not atomic), with a clear message and backup export available.
- Already done in lot 2: seed 0, note validation and volume cap.
- Not done (low value now): persisting the self-review checklist.

**Known defects file is now empty**: D1, D2, D3 all fixed and covered by normal tests.

Tests: unit 36/36 (+ coaching 2, units, calculator chaining); browser 20 passed, 0 xfailed.

## Lot 6 — Economic simulator, design and skeleton (done, not wired)

Folder `academy/sim/`: `DESIGN.md` (read this first), `prng.mjs`, `archetypes.mjs`, `world.mjs`, `world.test.mjs`. **No exercise uses it**; `index.html` does not load it.

- "Hidden world, visible observations": `createWorld(archetype, seed)` → `simulateMonth(world, budget)` (truth + reported) → `observe(month, view)`. One month, one paid channel, three archetypes.
- Sourced data, teaching assumptions, simulated parameters, observations, and attributed vs incremental effects are kept apart (DESIGN.md §3). Each range is tagged `sourced` (with source ids) or `pedagogical`; a test enforces it. Only 4 ranges are sourced today; sources are public summaries, listed with their reliability and disagreements; primary documents still to read.
- Result on 30,000 simulated shops: median attributed ROAS 3.2–4.2, no accidental negative gross margin, and in about half the shops a reassuring ROAS hides ads that do not pay back on the first order — an intended lesson that depends on two teaching assumptions to review.
- The `finance-kpis` view has the exact shape of a finance@1 case: a future `finance@2` generator can reuse every exercise.
- Questions for ChatGPT and Théo at the end of DESIGN.md.

Tests: 8 property tests on 30,000 worlds (accounting identities, diminishing returns, plausible ranges, no seed pattern, determinism). Unit total 44/44.

## End of Bedrock — state for the next session

- Branch `academy/bedrock`, draft PR #40 against `academy/finance-lab`. Not merged anywhere. `academy/finance-lab` untouched.
- Tests at the end: unit 44/44 (`node --test "academy/**/*.test.mjs"`), browser 20/20 with no known defect left (`python -m pytest academy/tests/browser`). Both also run in CI (`academy-tests.yml`).
- Files changed outside `academy/`: only `.github/workflows/academy-tests.yml`. Mobile app, Expo code and its CI untouched.

**Decisions that need review before final integration** (structural, as agreed):
1. Save format v3 and its migration (lot 2): legacy keys read and merged on every start, never written.
2. Set-aside of unreadable saves (lot 3): the only path where the app writes over an unreadable v3 save, after a verified copy.
3. Evidence policy v1 (lot 4): help ceilings and durability rule; old attempts can move from "assisted" to "on your own" for metrics their help did not cover.
4. Skill id format `<domain>.<concept>.<facet>` (lot 2), meant to be shared with the mobile app later.
5. Simulator teaching assumptions (lot 6, DESIGN.md §9).

**Disagreement documented** (ChatGPT asked for them): none blocking. One nuance on lot 5: ChatGPT suggested a localStorage lock for browsers without Web Locks; I kept them read-only, which is what ChatGPT's own integrity caveat implies.

**Suggested next mission:** wire `finance@2` (simulator) behind the existing exercises for new cases only, after the review of DESIGN.md; then the first interpret/decide exercises with a rubric.

## Final review by ChatGPT (PR #40 at 2f0e8d2) — what was confirmed and fixed

Each observation was first reproduced with a script, then fixed with a targeted test (unit tests named `R1`–`R5` in `progress.test.mjs`, plus `backup.test.mjs`, `evidence.test.mjs`, `sim/world.test.mjs`, browser tests).

| Observation | Verdict | Fix |
|---|---|---|
| Same old attempt in v1 and v2 → artificial conflict | **Confirmed** (3 conflicts on the real fixture) | `legacy.sourceVersion` removed: the converted record no longer depends on which key it came from (`legacy.mode: null` marks the v1 prototype). R1 |
| Merge reports from `load()` ignored | **Confirmed** | `store.conflicts()`; a non-blocking notice says the saved version was kept and offers a backup. R2 |
| Old help ambiguous; absence of info ≠ autonomy | **Confirmed in part.** v1 had no hints at all; v1/v2 never recorded help seen *before* an attempt | Old "independent" results stay visible but **no longer count for "Retained over time"** (`legacyCountsForDurable: false`). The same gap existed in v3: help seen with no exercise open is now kept as a dated exposure (`attemptId: null`) and caps an attempt started within 30 minutes on that skill. R5 + evidence tests |
| Import restores only records | **Confirmed** | "Merge" stays the default. New explicit option in the preview: "Also restore where I was" (case numbers, open exercises if none is open here — never replaced —, theme). Tested: restore, then resume the exercise with its hints still counted (unit + browser) |
| `setAside()` under storage faults | **Not reproduced** — the code already returned `false` without touching the original | Fault tests added: copy fails (quota), copy corrupted, final write fails. In each case the original or a verified copy remains |
| Import validation | **Confirmed**: bad dates, duplicate ids, skills/results mismatch were accepted | `validate()` checks dates, unique ids per collection, exactly one result per skill, help events on a finished attempt must match its case, open exercises must use a known generator. `merge()` refuses help attached to an attempt of another case (reported as conflict). R3 |
| Unknown skills | **Already correct** (tested now): kept, never credited — the passport only reads registry skills | R3 |
| "Correction reviewed" for any wrong answer | **Agree**: the app always *displays* the correction, it cannot know it was read | Label now "Not solved yet · correction shown" |
| Library: definition vs worked example | **Confirmed**: the library entry showed a worked example but was recorded as a definition | The worked example is a separate disclosure, recorded as `worked-example` (guided); the definition stays a reference. Consistently, the Light lesson records help only when shown (step 1 formula = reference, step 2+ worked example = guided; step 0 records nothing), and the home page formula is behind "Reveal CAC formula" |
| `isDurable()` 200 cap | **Confirmed**: a valid early pair was missed after 200 later successes | Cap removed; exact linear check for the default rule, cross-checked against the exhaustive search on 500 random sets |
| Units not checked | **Confirmed**: "30.15%" was accepted as a CAC | `readAnswer(value, metric)`: unit optional, must match (€, %, ×), explanatory message otherwise. Input instructions updated |
| Calculation tools neutral | Unchanged (tested) | — |

Evidence policy is now **v2** (labels, exposures, legacy rule). Facts are unchanged, so all histories re-evaluate without migration. Label "Solved with a hint" became "Solved with guidance" because worked examples share that level.

**Simulator** (`sim/DESIGN.md` updated, `SIM_VERSION` 1):
- **Confirmed defect:** v0 added every paid order on top of the no-ads month, which contradicted its own incrementality. Now `orders(budget) = baseline + incremental`, non-incremental paid orders are taken from the baseline, and `counterfactual(world)` = the zero-budget month (tested on 30,000 worlds).
- Budgets limited to 0–€1,000,000; overrides checked against physical bounds; intentional deficit scenario tested.
- Contribution margin: new teaching parameter `variableCostShare` (6–16 %); `truth.incrementalContribution`.
- Precision: cents by default (first lessons), `"report"` rounding for advanced missions.
- ROAS: the test is now a sanity band (median 1–10), not a target; medians are reported as outcomes.
- Sources table now gives period, population, limits; marked as not yet verified by ChatGPT.

**Points I put up for discussion (not blocking):**
1. *Exposure window of 30 minutes* (`POLICY.exposureWindowMinutes`): a reasonable default, not a researched value.
2. *Asymmetry*: a correction of another case seen **during** an open attempt counts as guidance on the shared skill, but the learner's own correction seen **just before** the next case does not. I kept it on purpose: feedback on your own work is the normal practice loop, and retention is measured by "Retained over time" anyway. Counting it would make almost every consecutive exercise "guided".
3. *Home page*: the CAC formula is now behind a button (UX change, for consistency with the policy). Théo may prefer another layout.
4. *Simulator*: with variable costs, 63–72 % of shops have ads that do not pay back on the first order. Without repeat purchases this overstates reality; to revisit with the LTV chapter.

Tests after the review: unit 64/64, browser 24/24.

# Mission SUMMIT — Finance & Marketing Analytics Lab (Claude, from 14 Dec 2026)

Branch `academy/summit`, created from `e54457e` (Bedrock as validated). PR #40 stays as the Bedrock review reference. No merge into `main`, no deployment, no paid service, no mobile change.

## Lot S1 — Two review observations (both reproduced, fixed)

- `observe()` forced at least one attributed new customer, even with a zero budget (reproduced: 1 customer for €0). Now 0 is possible, and `kpis(observation)` returns ratios with `{ value: null, reason }` when a denominator is 0 (CAC with no ads or no customers, ROAS with no spend, margin with no revenue) — never 0 or Infinity.
- Restore while an exercise stays open: case numbers could go back (reproduced: open case 100005 kept, counter reset to 100003, so the learner met 100005 again two cases later). Now case numbers only move forward: max of here, the backup and any open exercise.

## Lot S2 — Content architecture, generic exercises, two chapters of content (engine side)

- `content/` holds the programme as data: `program.mjs` (nine chapters, available lessons and planned topics), `math.mjs` (6 lessons), `business.mjs` (7 lessons), `acquisition.mjs` (the CAC lesson, which keeps its Light / Training / Deep work workspace), `index.mjs` (lookups, quick checks as generators). No lesson is written in the interface module.
- A lesson: explanation, formula, fully worked example, frequent mistakes, quick checks (no calculation), levelled exercises (1 → 3, from one operation to combined indicators), professional interpretation, prerequisites, and for each exercise field the skill it evaluates (`skillOf`).
- `exercises/`: 35 seeded generators (`math.*`, `fin.*`) with three progressive hints (method, formula, calculation), a correction that shows the real figures, targeted diagnoses of typical mistakes, and a professional takeaway. Registered by `id@version`; a generator is never changed in place.
- `progress.mjs`: `beginItem` / `submitItem` / `nextItem`. An open item freezes what is shown (`snapshot`) and is graded on it. Tolerance: half a unit of the requested precision. Units are optional but must match (€, %, ×, pp, none). A field maps to a skill; a skill is correct only if all its fields are. Help, hints, retries and exposures reuse the Bedrock evidence machinery unchanged.
- Skills: registry v2 adds 26 skills (recall / apply / interpret facets) for the two chapters. Existing ids unchanged.

Verification (`content.test.mjs`): every generator recomputed by an **independent formula** on 300 seeds; corrections always show the expected value; ≥10 distinct cases per generator; 18 typical mistakes each get a specific diagnosis; every worked example's arithmetic recomputed and found in the lesson text; lessons complete and prerequisites ordered; grading per skill, on the frozen snapshot, with units and choices. Unit total 76/76.

## Lot S3 — finance@2 connected (new CAC cases only)

- `sim/finance2.mjs`: generator `finance@2` = one simulated month (`observe`, cents) of an apparel, beauty or home-goods shop chosen from the hashed seed. Cases always have spend, revenue and customers (deterministic guard loop).
- New Training and Deep work cases use finance@2 (`GENERATOR`). Old attempts (snapshots), exercises opened before Summit (their stored generator, finance@1) and migrated history are untouched (`LEGACY_GENERATOR`).
- Training and Deep work now freeze the figures shown when the case opens (`pending.snapshot`) and are graded on them; pre-Summit open cases without snapshot regenerate from their frozen finance@1 generator.
- The workspace says "Simulated … shop. The figures are consistent with each other but come from teaching assumptions, not sector statistics."
- Tests (`sim/finance2.test.mjs`): 3,000 cases coherent (no zero denominator, positive margin, attributed ≤ total, cents), three archetypes; a Bedrock save with a finance@1 case open is still graded on finance@1 figures, the next case is finance@2; grading uses the frozen figures.

## Lot S6 — Finance Lab interface

- `lessons-ui.mjs` renders the programme (9 chapters, available / partly available / planned), chapters (lessons, duration, "builds on"), lessons with two tabs: **Learn · no calculation** (explanation, formula, worked example on demand, frequent mistakes, in practice, quick check) and **Practice** (levels 1–3, progressive hints, per-field correction with diagnosis, worked correction with the real figures, takeaway, retry / new case / next level; calculator and library always at hand).
- Laboratories → Finance & Analytics now opens the programme. The CAC workspace is reached from Acquisition Economics → Customer acquisition cost.
- Home: "Continue: <last lesson>" or "Start with the foundations". The last lesson is kept in `prefs.last`.
- Formula library: lesson formulas added (search "markup", "break-even"…); opening one records a reference for that lesson.
- Skill passport: one row per skill, grouped by chapter, with its facet (recall / apply / interpret), best evidence, correct/attempted, successes on your own.
- Help recorded by lessons (same policy v2): opening a lesson = reference (definition) for its skills; showing the worked example = guidance; hints 1/2/3 = hint / definition / solution. The practice tag shows how the attempt will count.

Browser tests (`tests/browser/test_lessons.py`): programme and statuses; learning without calculation then quick check; hints, diagnosis of a typical mistake, new case; unit mismatch on the field; **every level of every lesson solved in the browser**; chart from zero with a text description; resume and passport; contrast (light and dark), accessible names, 320 px. Browser total 32/32, unit 80/80.

## Lot S7 — Preview file, programme notes, end of the first Summit slice

- `tools/build-standalone.mjs` builds **one HTML file** (`dist/skilltrail-academy.html`, about 230 KB, not committed) that opens by double click: every module is embedded and loaded through Blob URLs, so modules keep their exact code (no concatenation). Tested from `file://` in Chromium: Web Locks and localStorage work, progress survives a reload, no network request. CI builds it after the tests and attaches it to the run as the artifact `skilltrail-academy-preview` (30 days; an artifact, not a deployment).
- `content/PROGRAM.md`: what is available, review status of the content, sources, and Claude's opinions on chapter split, prerequisites, lesson data structure, exercise generation and a future teaching spreadsheet.

### State at the end of this slice
- Available: Mathematical Foundations (6 lessons), Business Finance (7 lessons), Acquisition Economics → CAC (existing workspace, new cases from the simulator). Chapters 4–9 shown as planned.
- Tests: unit 80/80 (`node --test "academy/**/*.test.mjs"`), browser 33/33 (`python -m pytest academy/tests/browser`).
- Saves: v3 unchanged in shape (new optional fields: `exerciseSeeds`, `prefs.last`, attempts with `mode: "exercise"`); Bedrock saves load as before; a CAC case opened before Summit keeps finance@1.
- Not done in this slice (next): CPM / CTR / CPC / CPA / ROAS lessons; question banks for quick checks; review queue; teaching spreadsheet; human review of the content wording.

# Summit phase 2 (Claude, 14 Dec 2026)

Order chosen: **A → C → B → D** rather than A → B → C → D. Reason: the review queue (C) is small and builds directly on A's question banks; doing it before B lets the acquisition lessons be written with review in mind, and leaves the self-contained spreadsheet (D) last, where a shortage of time would cost least. ChatGPT's four lots are all kept.

## Lot A — Consolidation

Confirmed observations (reproduced first):
- **All 13 quick checks had `answer: 0` and options were never shuffled** (reproduced: "0000000000000"). New generator `bank.<lesson>@1`: each lesson has a bank of 3 or more concept questions (`content/banks.mjs`, 32 new questions); the seed rotates through the bank and shuffles the options; the case id is the question, so the same question again is a retry and another question is another case. The skill comes from the question (recall or interpret). `check.<lesson>.<id>@1` (phase 1) is **kept unchanged** for attempts and open items that use it, but no longer offered.
- **Restore ignored `exerciseSeeds`** (reproduced: lost after restore). Now exported in the session and restored forward-only per item, like case numbers; open items here are never replaced; a restored open item is graded on its frozen figures (tested).

Wording and hypotheses:
- COGS: scope stated (online shops that buy and resell), with the manufacturer case explained (production wages and factory overheads can be part of the cost of goods made). New quick-check question on it.
- Contribution: variable costs now listed consistently with every formula and generator — product cost (COGS, which already includes product packaging), shipping, payment fee. Simulator comment aligned.
- Break-even: needs a positive contribution per order; assumes constant price and unit costs and fixed costs that stay fixed — stated in the lesson, its formula note and a new bank question. Generators only produce positive contributions (tested, including after a price cut).

New content:
- **Fixed and variable costs** (before Contribution): classify costs, total and average cost, quiet vs busy month.
- **Case: one month of a shop** (end of chapter 2): revenue → gross profit → contribution → result → break-even in one case (5 fields), then a price-cut decision (break-even before/after).

Safeguard: **published generators cannot change silently.** `tests/fixtures/generator-fingerprints.json` holds a fingerprint of every generator's output (seeds 1–20); a test fails if one changes, or if a new one is not registered with `node academy/tools/fingerprints.mjs` (which only adds). Checked: all 48 phase-1 generators produce exactly what they produced at 0c3dfa5.

Tests: unit 84/84, browser 33/33.

## Lot C — Reviews by skill

`review.mjs` (computed from stored facts, nothing saved; `REVIEW.version` 1):
- Every practised skill gets a due date: latest answer + `intervalsDays[stage]` = 1, 3, 7, 21 days, where the stage is the number of distinct cases solved on your own (not counting old v1/v2 results). A wrong last answer brings it back after 1 day. Thresholds are data, tested.
- **No penalty:** a missed review stays due; evidence never changes because of a review not done (tested).
- The item: for "apply" skills, an exercise — the easiest first, harder ones once the skill has been solved on your own; for recall and interpret, the lesson's question bank, drawing a question on that exact skill (`seedForSkill`). A review always opens a case not answered before.
- **No lesson shown first**: the review page shows the item, hints and calculator only. So a correct review answer can count as "Solved on your own", and two of them on different cases ≥ 3 days apart reach "Retained over time" (tested end to end: lesson day 0 = with reference; reviews day 2 and 6 = retained). Hints remain available and are recorded as usual — learning with support is never blocked.
- CAC workspace skills are not scheduled here: the workspace keeps its own Training loop.
- Interface: "Reviews" in the navigation; a banner on Home and on the programme when reviews are ready; "Ready now" and "Coming up" lists; after an answer, "Next review →".

Tests: unit 90/90 (`review.test.mjs`: intervals, wrong answer, no penalty, retention via reviews, bank question on the right skill, CAC excluded), browser 34/34 (review three days later: new case, no formula, counts as on your own).

## Lot B — Acquisition Economics

Chapter 3 now has 7 lessons, in this order: **Impressions, clicks and conversions** (CTR, conversion rate, funnel) · **CPM, CPC and CPA** (and how they chain; a campaign with no conversion has no CPA) · **Customer acquisition cost** (existing workspace) · **Paid-media and blended CAC** (and CPA ≠ CAC) · **ROAS and MER** (double counting across platforms) · **First-order profitability** (first-order profit, break-even ROAS = 1 ÷ contribution rate, maximum CAC) · **Attributed vs incremental performance** (reading a holdout test; attributed vs incremental CPA).

- 17 new generators (`exercises/acquisition.mjs`), each with independent-formula tests, typical-mistake diagnoses (11 tested) and corrections with the real figures; 18 concept questions (3 per lesson); 21 new skills (`acquisition.*`, registry v4). Existing ids kept: the ROAS exercise and the CAC questions credit `finance.roas.apply` and `finance.paid-media-cac.apply`, the same skills as the CAC workspace, so the passport and reviews see one competence.
- Scopes and units made explicit in the lessons: CPA counts all conversions, CAC first-time customers only; blended CAC = advertising + other marketing costs ÷ all new customers (definitions vary, ours is stated); MER = total revenue ÷ total marketing spend (some tools publish the inverse — stated); zero denominators shown as "not defined".
- The simulator is used where it helps (level 2 of the incrementality lesson): the case and the lesson say the gap comes from teaching assumptions and must be measured in a real business.
- First-order profitability ends on the LTV question, which is left to Customer Economics as decided.
- Reviews now cover CAC through these lessons (a CAC skill practised in the workspace is reviewed with a "Paid-media vs blended CAC" case). Skills only practised in the workspace (e.g. gross profit less ads) stay with the workspace.

Tests: unit 90/90; browser 34/34, including every level of every acquisition lesson solved in the browser.

## Lot D — Teaching spreadsheet (first version)

New lesson **Working in a spreadsheet** (end of Business Finance): margin rates by product (D2:D4), totals and MER (SUM, a ratio on totals), a break-even model (contribution and break-even from five inputs). Three concept questions; skills `analytics.spreadsheet.*` (registry v5).

- `sheet/formula.mjs`: a tokeniser and a recursive-descent parser for a fixed grammar — numbers, cell references A1–H30, `+ − × ÷` (`*` `/`), parentheses, unary minus, `SUM`, `AVERAGE` (ranges or lists, empty and text cells skipped), `ROUND(x, d)` (half away from zero). **No `eval`, no `Function`, no dynamic import** (a test scans the sources; `=constructor`, `=toString(1)`… are refused). Errors are values with an explanation: `#SYNTAX!`, `#NAME?`, `#REF!`, `#VALUE!`, `#DIV/0!`, `#CIRC!` (circular references detected), and they propagate.
- `sheet/grade.mjs`: an answer counts only if it is a **formula with references**. A typed number ("the number is right, but it is typed in"), a formula of constants, a formula error, or a formula that is right on the figures shown but wrong on **three hidden variants** ("a figure may be typed inside the formula") are each told apart. A formula built on another answer cell that is wrong names that cell. As agreed, variants check that formulas follow the cells; the lesson does not claim they prove understanding.
- Interface: a real grid (column letters, row numbers, labelled figures, answer cells as inputs with accessible names), **live results** while typing (a calculation tool, never counted as help), arrow keys and Enter between answer cells (Enter on the last one submits), formula errors shown on the cell before grading. Corrections show the learner's formula and its value, then the reference formulas.
- Spreadsheet items reuse the generic item engine: frozen snapshot (grid and hidden variants), hints, reviews, passport.
- Not done (next): CSV export (with protection against formula injection in text fields), copying a formula down a column, ROUNDUP, more functions.

Tests: unit 98/98 (`sheet/formula.test.mjs`: precedence, functions, every error, refused syntax, no eval, grading kinds, reference formulas pass on 200 seeds × 3 variants); browser 35/35 (live result, keyboard moves, syntax error on the cell, typed number refused).

## End of Summit phase 2 — state for the next session

- Branch `academy/summit`, PR #41 (base `academy/bedrock`, draft). No merge into `main`, no deployment.
- Content: 3 chapters, **23 lessons** (6 + 10 + 7, the CAC workspace included), 60 exercise generators, 66 concept questions, reviews, a teaching spreadsheet. Chapters 4–9 planned.
- Tests: unit 98/98, browser 35/35; CI green; single-file preview built by CI (artifact `skilltrail-academy-preview`).
- Saves: still format v3; new optional data only (attempts on new items, `exerciseSeeds`). Bedrock and Summit phase 1 saves load unchanged; phase-1 quick-check attempts keep their generator `check.*@1`.
- Opinions and next steps: `content/PROGRAM.md` §3 and §5.

### Preview file: compatibility and data
- Tested in Chromium (Chrome / Edge) from `file://` and over HTTP. Firefox and Safari were not tested here; Safari may restrict storage for local files.
- Progress is stored in the browser only (localStorage), separately for each way of opening the app: the file and a served copy do not share progress. Private windows and "clear site data" erase it. Use **Skill passport → Export backup** before switching browser or computer, and import it on the other side.
- Two tabs of the app: only the first can save (the second is read-only, by design).

# Summit phase 3 (Claude, 15 Dec 2026)

Split in two slices, as allowed: **slice 1** = review fixes, spreadsheet hardening, Customer Economics with cohorts (priority); **slice 2** = Budgeting & Forecasting and spreadsheet enrichment.

## Lot R — Review and spreadsheet observations (all reproduced first)

| Observation | Reproduction | Fix |
|---|---|---|
| `startReview()` could reuse an item already open on another skill | A quick check opened in a lesson (recall question) was returned for an *interpret* review | Reviews have their own slot per skill: `rv:<lesson>/<item>@<skill>`. Never an item opened in a lesson, never one opened for another skill |
| Bank repetitions | Rotation could serve a question already answered | `chooseSeed()`: a case never answered before; for banks, a question on that skill; when all were answered, the one answered longest ago (then honestly a retry) |
| Several questions per skill | 9 of 31 skills had a single question | 9 questions added; every question-tested skill now has ≥ 2 distinct questions (tested). New bank version `bank.<lesson>@2`; `@1` keeps its original questions (fingerprints unchanged) |
| Shuffled options ≠ new case | Already true (case id = the question); now tested in reviews | — |
| Same-session successes advanced the schedule | 3 successes in 3 minutes → stage 3, next review in 21 days | `spacedSuccesses()`: a success counts only if it comes at or after the review it was due for (12 h tolerance). Same case: stage 1, review in 3 days |
| `references()` expanded unbounded ranges | `=SUM(A1:Z99999)`: 2.2 s blocking | Only ranges inside the sheet are expanded (1 ms) |
| No limits on formulas | 20,000 nested parentheses: stack overflow; 40,000-character formula accepted | Max 200 characters, 120 tokens, 20 levels of nesting; refused with an explanation |
| Empty cell vs outside the grid | Grid = A–H × 1–30 regardless of what is shown | Bounds = the area shown (`sheetBounds`): empty cell inside = 0 (skipped by SUM/AVERAGE), outside = `#REF!` naming the area. Explained in the lesson |

No penalty and hints in reviews are unchanged. No JavaScript from the learner is ever executed (test unchanged).

Tests: unit 102/102, browser 35/35.

## Lots A + B — Customer Economics and cohort model (slice 1)

- `sim/cohort.mjs` (COHORT_VERSION 1): e-commerce cohort curve (share ordering in month m = `firstReturn × m^−decay`, month 0 = first order), cumulative revenue/contribution per customer, repeat rate, payback month; subscription archetype (constant churn). Parameters come from the existing archetypes (first order value, contribution rate, attributed CAC) plus repeat assumptions; overrides are validated. `sim/world.mjs` (SIM_VERSION 1) and every published generator are unchanged (fingerprints: 53 additions, no change).
- `exercises/customer.mjs`: 17 generators `cust.*@1`; `content/customer.mjs`: 6 lessons, 24 questions; `skills.mjs` registry v6 (+20 `customer.*` skills).
- Item snapshots can carry `table` and `simulated`; `chart.type = "line"` (series + reference line). Answers to table items are computed from the rounded figures shown.
- LTV lesson: interactive demo (sliders → LTV, LTV/CAC, payback, curve). Not recorded (browser test checks attempts and helpEvents are unchanged).
- Tests (unit 106/106, browser 37/37): independent formulas, typical mistakes (13 new diagnoses) and worked examples for every new generator and lesson; contrasts asserted on 300 seeds (late payback, discount vs search cohorts, optimistic retention below 1×, churn delays payback); `sim/cohort.test.mjs`; browser tests for the demo and for tables/line charts (contrast, 320 px).
- Sources and opinions (LTV definition, cohort architecture, retention hypotheses, subscription, phase split, multi-period simulator): `content/PROGRAM.md` §6.

### Next (slice 2)
Lot C Budgeting & Forecasting (marketing budget, P&L, revenue and cost forecasts, allocation, actual vs budget, scenarios and sensitivity, marginal returns, a full case with self-assessment grid and model answer); Lot D spreadsheet (absolute references, fill-down, CSV export protected against formula injection, cohort/forecast/scenario templates, simple charts).

# Summit phase 3, slice 2 (Claude, 15 Dec 2026)

## Lot R2 — ChatGPT's two observations (reproduced first)
| Observation | Reproduction | Fix |
|---|---|---|
| `repeatRate` assumes independent monthly purchases | 15%/month: 83% under independence vs 49% for a mixed cohort with the same average | Renamed `repeatRateIfIndependent`, documented as an upper bound, tested; unused by generators; lesson mistake added |
| Skills only evaluated in the CAC workspace excluded from reviews | `finance.gross-profit-less-ads.apply` had no review item | Workspace reviews: the review opens Professional mode on a case never answered (`nextCase` first, so not a retry); the workspace never shows the previous correction |
| `spacedSuccesses()` and distinct cases | The same case solved twice a week apart counted 2 | Each counted success must be on a case not already counted |

## Lot D — Spreadsheet
- Parser: `$B$2`, `B$2`, `$B2` (evaluated like plain refs). Columns A–M (a label + 12 months). Limits unchanged (200 characters, 120 tokens, depth 20).
- `shiftFormula(text, dRow, dCol)`: rebuilt from tokens; refuses moves outside the sheet. UI: Fill down / Fill right buttons, Ctrl+D / Ctrl+R; `type="button"` so they never submit.
- `toCSV(cells, bounds, "values" | "formulas")` + `csvField`: OWASP neutralisation (= + - @ TAB CR LF and full-width forms), RFC 4180 quoting incl. `;`, only parser-accepted formulas exported as formulas. UTF-8 BOM for spreadsheet compatibility. Tests: injection payloads, cell breakout, negative numbers stay numbers.
- Models: `sheet.forecast@1` (growth in `$B$1`), `sheet.cohorts@1` (layered cohorts), `sheet.scenarios@1` (shared assumptions with `$`), `sheet.variance@1`. A test shows that forgetting `$` breaks a filled-down forecast.

## Lot C — Budgeting & Forecasting (chapter 5)
- `sim/forecast.mjs` (FORECAST_VERSION 1): cohort-based monthly forecast + constant-elasticity response (`customersFor`, `marginalCac`, `planFor`, `forecast`). Composes cohort v1; world v1 untouched.
- 11 lessons, 19 generators `bud.*@1` + 4 sheet models, 44 questions (≥ 2 per question-tested skill), 33 `budget.*` skills (registry v7). Marginal-returns demo (sliders → average vs marginal CAC, best spend, chart; not recorded).
- Tests: independent formulas incl. brute-force allocation optimum and diminishing-returns assertions; worked examples; typical-mistake diagnoses (10 new).

## Professional mission — Quarterly Marketing Budget Review (`mission.qbr`)
- `content/mission-qbr.mjs`: fixed fictional case (Fernhill Outdoor), 4 graded steps (`mission.qbr.*@1`, registered in GENERATORS but not EXERCISES since they do not vary), then the recommendation: saved with `note()` (versions kept, in backups), self-assessment grid stored as a note `mission.qbr@1#self-assessment` (hidden from the passport list), model answer with "other defensible answers". Not auto-graded, not evidence; mission items never become reviews.
- Chapter page lists missions (`chapter.missions`); lesson page dispatches `kind: "mission"`; entering a mission records no "definition" exposure.

## Roadmap
- `academy/ROADMAP.md`: mobile teaches / Academy applies; proposed `curriculum/` map (ids only, typed links, computed coverage). Nothing built, mobile untouched.

Tests: unit 114/114, browser 40/40 (see PR #41 for the CI run).

# Summit phase 4, slice 1 (Claude, 15 Dec 2026)

| Lot | Commit | Content |
|---|---|---|
| R3 + C (engine) | 66d09cb | MIN, MAX, SQRT, IF (comparisons only as IF's first argument, lazy branches), `25%` literals, `sheet.formats` percent display; repeat-rate nuance (lower with heterogeneous customers, higher with negatively correlated purchases); marginal CAC → 0 documented as a model limit (`VALID_RANGE`); new `sim/forecast.test.mjs` |
| A | 78526bf | Chapter 6 Applied Statistics: 12 lessons, 24 generators `stat.*@1` + `sheet.stats-spread@1`, `sheet.stats-compare@1`; 48 questions; 36 `stats.*` skills (registry v8); `stats/num.mjs` (no dependency) checked against SciPy/NumPy references (`tools/stats-reference.py` → `tests/fixtures/stats-reference.json`) and exact arithmetic; `sim/stats.mjs` (STATS_SIM_VERSION 1); five seeded demos (not evidence); chart types `hist`, `strip`, `intervals` with text alternatives and non-colour encodings |
| Docs | (this commit) | PROGRAM.md §8 (sources, numerical methods, opinions), ROADMAP.md (statuses), `curriculum/` schema v0 + example + dangling-id test prototype |

Notes for the next developer:
- Fields can have more than 2 decimals (`decimals: 3` or `4`); content tests round to the field's decimals.
- `stat.lln@1` picks the first simulated run (seed, seed + 1e6, …) where the early gap is clear; the demo shows every run.
- Mission steps and demos never produce review items or evidence.

Slice 2: chapter 7 Marketing Experimentation + Experimentation Review mission.

# Summit phase 4, slice 2 (Claude, 15 Dec 2026)

| Lot | Commit | Content |
|---|---|---|
| R4 | 6cefa1f | `stats/num.mjs` validation (RangeError on impossible inputs), degenerate z-test, log Γ (Lanczos) + exact small factorials (binomCdf 21 s → 30 ms), hypergeometric + Fisher (R/SciPy two-sided convention), z-test, Newcombe, power, sample size, MDE, SRM; SciPy references extended; `sim/stats.mjs` A/B and peeking simulations with bounded draws; `stat.skew@2`, `stat.ci-mean@2` (wording) |
| B + D | efb3606 | Chapter 7 Marketing Experimentation: 11 lessons, 22 generators `exp.*@1`, 44 questions, 30 `experiment.*` skills (registry v9); demos `ab`, `power`, `peeking`, `value`; chart `diff`; mission `mission.exp` (`content/mission-exp.mjs`, dossier table in the brief); tests for the language rules |
| Docs | (this commit) | PROGRAM.md §9, ROADMAP.md §6–7 (depth tracks, AI comparisons, next steps), this file |

Notes for the next developer:
- Missions are generic: `kind: "mission"`, `brief`, optional `dossier` table, `exercises` (generators registered in GENERATORS, not EXERCISES), `recommendation` {prompt, limit, criteria, modelAnswer, alternatives}. Notes `<id>@1` and `<id>@1#self-assessment`.
- Choice fields need distinct keys when a generator has several (see `exp.small-win`: `sig`, `worth`).
- Fields with 2 decimals should use `round2` (consistent with the content tests).

# Summit phase 5 (Claude, 15 Dec 2026)

| Lot | Commit | Content |
|---|---|---|
| R5 | 6065e48 | `powerTwoProp` degenerate cases (effective rate 0), `srmTest` empty group flagged, `binomCdf` n ≤ 10⁶, `sim/stats.mjs` validation; mission `mission.exp` steps `quality@2`/`value@2` (displayed figures), conditional model answer, no opportunistic extension |
| A + B | 5425e78 | Chapter 8 Advanced Marketing Analytics (6 lessons, `ana.*@1` ×12) and chapter 9 Executive Decision-Making (5 lessons, `exec.*@1` ×9); `linearRegression`, `mae`, `mape` in `stats/num.mjs` (SciPy references); demos `regression`, `mmm`, `risk`; registry v10 |
| C | df3fc9e | Mission Run a quarter: `sim/quarter.mjs` (QUARTER_SIM v1), `games.mjs` (saved games), mission content `content/mission-quarter.mjs` (`mission.quarter.*@1`), debrief UI |
| D + docs | (this commit) | `tools/audit.mjs` (+ test), FINANCE-LAB-V1.md (closure, alpha checklist), PYTHON-WORKSPACE.md (proposal only), PROGRAM.md §10, ROADMAP.md §7 |

Notes for the next developer:
- **Games.** A save may contain `games` (absent in older saves, which need no migration). Only decisions are stored, and figures are always replayed.
  - To change the economy, publish `QUARTER_SIM_VERSION 2` alongside v1 and register it in `GAME_MISSIONS`. Never edit v1: old games must replay identically.
  - `playMonth` is idempotent; the UI rolls a month back if the save fails.
- **Missions** can declare `game: "<mission id>"`: they then get a "The quarter" tab, and the recommendation tab is renamed "Quarter review".
- **Closure audit.** `node academy/tools/audit.mjs` prints the report; `content.test.mjs` fails on any blocking finding.

# Mission FORGE, tranche 1 (Claude, 15 Dec 2026) — branch `academy/forge` (from Summit 2d0bf06)

| Lot | Commit | Content |
|---|---|---|
| R | aecebc8 | Run a quarter: counterfactual replays flag `overdraft` instead of refusing (played games unchanged); importing a closed game with the same decisions but another debrief is a conflict (`debrief differs`), no longer a silent duplicate |
| A | d5acfee | Map of the mobile Python content: inventory tool and snapshot, `curriculum/python.json` (50 concepts, 79 teaches links with card ids, 7 proposed projects), schema extended, `academy/curriculum.test.mjs`; Academy CI also runs on mobile content changes |
| C | f2612a3 | `prototypes/python-runner/`: throwaway Pyodide 314.0.8 runner on a separate origin with a strict CSP; 33/33 automated checks (`measure.py`, `results.json`) |
| B + D + docs | (this commit) | PYTHON-CURRICULUM.md (coverage report and programme), PYTHON-WORKSPACE.md (isolation, measurements, storage, offline, UX, tranche 2), ROADMAP.md |

Notes for the next developer:
- **The mobile app is read, never written.**
  - Regenerate the snapshot with `node academy/tools/mobile-inventory.mjs` (since Forge tranche 3; it replaced the Python tool).
  - Rebuild the map with `python3 curriculum/build_python_map.py curriculum/python.json`.
  - `curriculum.test.mjs` fails if either is stale or if a mobile id disappears.
- **The prototype is outside every build and CI job.** Its Pyodide files are git-ignored, so run `./fetch-pyodide.sh` first.
- **The prototype's measurements come from a 2-vCPU cloud VM with headless Chrome.** Package figures (NumPy, pandas, matplotlib) and phone figures are still missing: see `prototypes/python-runner/README.md`.

# Mission FORGE, tranche 2 (Claude, 15 Dec 2026)

| Delivery | Commit | Content |
|---|---|---|
| 1 | bc204aa | Python Workspace v1: runner on its own origin (`python-runner/`), protocol v1, storage `skilltrail.python.v1`, workspace page, Module 0 (12 exercises), content tests in Pyodide (Node), browser tests including isolation probes; CI fetches Pyodide and runs the isolation tests in Firefox and WebKit |
| 2 | (this commit) | Module 1 (6 exercises) and Project 1, the UTM cleaner (6 steps, `.zip` export with pytest tests); `argv` and `sys.exit(0)` support; output sent in blocks; Academy's proposed CSP applied by the local server and tested; hosting proposal; `curriculum/python-activities.json`; docs (PYTHON-WORKSPACE.md rewritten, PYTHON-CURRICULUM.md §3, TESTING-PYTHON.md, `python/PROTOCOL.md`, `python/STORAGE.md`) |

Notes for the next developer:
- **Running locally.**
  - `./academy/python-runner/fetch-pyodide.sh`, then `python3 academy/tools/serve-python.py`.
  - Unit tests: `node --test "academy/**/*.test.mjs"`. The Python checks are skipped, with a message, if Pyodide is missing.
  - Browser tests: `CHROME_PATH=… python3 -m pytest academy/tests/browser`; `PY_BROWSERS=chromium,firefox,webkit` where those are installed.
- **Python content is data** (`python/content/*.mjs`). An exercise needs:
  - mobile unit ids and concepts from the map;
  - three hints and a solution;
  - Python tests (`test_*` functions with a docstring; `SEED` for new data);
  - at least one wrong answer that the tests must reject.
  
  After adding exercises, run `node academy/tools/python-activities.mjs`.
- **Changing an exercise.** A published exercise changes with a new `version` (attempts record it). Code saves are kept as they are.
- **Do not serve `python-runner/` from Academy's origin.** The local server refuses it, and the client refuses a runner on its own origin.

# Mission FORGE, tranche 3 (Claude, 15 Dec 2026)

| Lot | Commit | Content |
|---|---|---|
| R | 4d42b14 | Store: consistent and bounded attempts, unique ids across collections, import on a copy with caps, autosave drafts; client start timeout, failure report and Try again; fresh interpreter for every test run plus a partial reset for plain runs; only the exercise's own tests are reported |
| A + B | 59f8ca9 | Module 2 (12 activities: questions, repair, write, test-writing with mutation checks, regression); Python skills by facet, policy `python@1`, a Python section in the Skill passport |
| C | 0eea495 | Mobile ↔ Academy independence: tests on the committed snapshot, drift report (broken / aliased / new / reworded), `mobile-aliases.json`, non-blocking CI step, policy in curriculum/README.md |
| D + docs | (this commit) | Module 3 first look (standard library), dataset with 11 defects, reference results computed twice, pandas project prepared but not offered; PYTHON-WORKSPACE.md §2–6, PYTHON-CURRICULUM.md §4 |

Notes for the next developer:
- **Python exercise kinds:**
  - `guided`, `function`, `program`, `project`, `debug`, `regression`: code plus tests;
  - `questions`: answered in Academy, no runner;
  - `tests`: the learner writes `test_` functions; checkers use `LEARNER_TESTS` and `_run_learner_tests(impl_src)`.
- **Each exercise declares the skill of its tests:**
  - `skill` (the default), with optional per-test `objectives`;
  - questions carry their own `skill`;
  - Modules 0–1 have theirs in `OBJECTIVES` in `python/skills.mjs`.
  
  The content test refuses an expected test without a known skill, and a registry skill that no activity evidences.
- **Datasets:** after changing the generator or the rules, run `python3 academy/tools/make-campaign-dataset.py …`, `python3 academy/python/datasets/reference.py … > ….expected.json`, then `node academy/tools/make-dataset-module.mjs`.
- **Mobile drift:** `node academy/tools/curriculum-drift.mjs`. To refresh the snapshot, run `node academy/tools/mobile-inventory.mjs`, then fix any broken references (with an alias or a remap), then the tests.

# Mission FORGE, tranche 4 (Claude, 16 Dec 2026)

| Lot | Commit | Content |
|---|---|---|
| A | bb1c2e1 | `tools/fetch-pyodide-packages.py` (lock-file dependencies, official CDN then release archive, sha256 check, licence report); workflow `python-scientific-stack.yml` (cache, report, benchmark, content tests); runner loads allowed packages on import and returns matplotlib figures as PNG |
| A fix | 935eda9 | CI found that NumPy cannot be re-initialised once removed from `sys.modules` (NumPy's own guard, same in desktop CPython; PYTHON-WORKSPACE.md §2): the partial reset now drops only the learner's own modules. (This commit also carried the first lot B files — `projects.mjs`, `idb.mjs` and their tests — staged with it.) |
| B 1/2 | a6d5877 | IndexedDB format 2 wired into the workspace: migration verified and idempotent, old key kept, older-tab merge, conflicts and full disk; benchmark fix (pandas 3 NaN with `dtype=str`) |
| B 2/2 | 9ff3c5d | Multi-file projects: protocol field `project`, `/project`, own test files; projects page; deleted files kept; `.zip` export and bounded import (`unzip.mjs`) |
| C | 1b1776a | Module 3 part 2 with pandas (5 activities), Project 2 template with grid and model answer; content tests run in Pyodide with the packages in CI; `tests/scientific/check_content_cpython.py` |
| D | 236cf0d | Python Reviews v1; evidence policy `python@2` |
| docs | (this commit) | PYTHON-WORKSPACE.md §1–7, STORAGE.md (format 2, migration), PROTOCOL.md (`project`, `packages`), PYTHON-CURRICULUM.md §5, TESTING-PYTHON.md, ROADMAP.md §11 |

Notes for the next developer:
- **Scientific checks run in CI only** (this environment cannot download the wheels). Read them with `gh api repos/theo-pezet/quizgeo/actions/runs?head_sha=<sha>` → job logs, or the job summary. Locally, `check_content_cpython.py` gives a fast first verdict with a CPython that has pandas.
- **An exercise that imports pandas, NumPy, matplotlib or SciPy must declare `requires`** (a content test checks it), and only Module 3 part 2 may do so for now.
- **Projects:** `python/projects.mjs` (rules, pure functions), `store.mjs` (transactional changes), `ui.mjs` (pages), `unzip.mjs` (import). Templates live with their module (`CAMPAIGN_REPORT_TEMPLATE`).
- **Storage:** never delete `skilltrail.python.v1` automatically. Tests read the saved document from IndexedDB with the `saved(page)` helper in `tests/browser/test_python.py`.
- **Policy changes** keep the old version exported (`PY_POLICY_V1`) and a test that reads the same records with it.

# Mission FORGE, tranche 5 (Claude, 16 Dec 2026)

| Lot | Commit | Content |
|---|---|---|
| A + maintenance | ebe1e85 | Module 4 (11 activities), Project 3 template, seeded datasets (`make-stats-datasets.py`) and standard-library references (`stats_reference.py`) recomputed in JavaScript; data files loaded lazily (`python/datafiles.mjs`); STORAGE.md aligned with python@2; NumPy re-initialisation clarified |
| B | 1573ad0 | Module 5 (9 activities), Project 4 template, time-series datasets and references; tzdata loaded with pandas/zoneinfo; project tests written without pytest-only features (CI found that `import pytest` is refused in the workspace) |
| fix | 1904e4f | Single-file preview: the data-file base URL is resolved lazily (blob: URLs cannot be a base) — found by CI |
| C | 5307688 | Second activities for every single-activity skill (10, plus one AI-review activity); content tests import packages outside the time guard (tracing slowed SciPy's import past it in CI) |
| D | 0793e50 | CodeMirror 6 optional editor for projects (vendored, reproducible, MIT, no eval) |
| docs | (this commit) | PYTHON-WORKSPACE.md (§1, §2 NumPy, §6b opinions, §7), PYTHON-CURRICULUM.md §6, TESTING-PYTHON.md, ROADMAP.md §12, STORAGE.md |

Notes for the next developer:
- **Datasets:** regenerate with `python3 academy/tools/make-stats-datasets.py academy/python/datasets` and `python3 academy/tools/make-timeseries-datasets.py academy/python/datasets/timeseries`, then the references (`stats_reference.py`, `timeseries_reference.py` → `*.expected.json`), then `node academy/tools/make-dataset-module.mjs`. Never edit the expected JSON by hand.
- **`dataFiles`** (activities and templates) name files under `academy/python/`; the UI fetches them, the Node content tests and `check_content_cpython.py` read them from disk.
- **Templates' tests** must run both with pytest (export) and with the workspace's small runner: plain `test_` functions, `assert`, `math.isclose`, `tempfile` — no fixtures, no `pytest.approx`, no `import pytest`.
- **`modelFiles`** of a template are the reference implementation: CI runs the template with them (bench.py) and the model answer shows them.
- **CodeMirror:** rebuild per `vendor/codemirror/README.md`; the test pins the bundle's sha256.
- **Intermittent project test (tranche 4):** not seen again in about 30 runs; its assertion prints status, tests and console if it recurs.
- **Firefox, reload and the write lock (seen in CI at 8388201):** after `page.reload()`, the new page can start before the old one has released the Web Lock, so it opens read-only and does not merge an older tab's format-1 save. The migration test now leaves the page (about:blank) before reopening it. The same can happen to a learner who reloads in Firefox: the tab says another tab is active; a second reload fixes it. Worth a product decision (retry the lock for a few seconds instead of `ifAvailable`) — not changed here, as it touches the Finance Lab's locking too.

# Mission FORGE 6 (Claude, 18 Dec 2026)

Branche `academy/forge-6` depuis `academy/core` @ `10a2a4fb0dd1038296eaf5da7a078181bfa08d70` ; aucun changement mobile, workflow, Cloudflare ou déploiement.

- **LOT 2** : `academy/labs.mjs` refuse les revendications multiples de page, action, formulaire (à la résolution) et de section de sauvegarde (à la construction) ; conventions dans `LABS.md` §3.1 et tests de collision dans `labs.test.mjs`.
- **Données HTML inertes** : `.html` accepté comme type de données texte dans les projets, ZIP, dataFiles et contrôles Runner ; jamais servi comme page, rendu ou exécuté.
- **Module 6 — Web & Data Engineering** (`python/content/module6.mjs`, 15 activités : 13 exercices + 2 questions) : URLs/déduplication/liens, HTML sauvegardé et SEO observable, HTTP/API simulé (statuts, JSON, pagination, retries bornés/Retry-After, clés), SQLite (schéma, contraintes, JOIN/GROUP BY/NULL, paramètres), pipeline (validation, déduplication, chargement idempotent, exports déterministes). Deux concepts Academy-extension, 12 compétences, 16 entrées de référentiels ajoutées append-only (manifeste 91 entrées), chaque nouvelle compétence pratiquée par au moins deux activités.
- **Projets 5 (SEO Crawl Audit) et 6 (API Data Pipeline)** (`python/content/project5.mjs`, `project6.mjs`) : templates multi-fichiers enregistrés dans `ui.mjs`, données locales `datasets/seo/` et `datasets/api/fixture.json`, tests propres sur données fabriquées, fichiers modèles affichés après auto-évaluation, grilles 8 points. Projets marqués disponibles dans la carte via `py6.seo-page`/`py6.seo-duplicates` et `py6.transform`/`py6.load-sqlite`/`py6.export`.
- **Validation** : `bench.py` exécute aussi les Projets 5–6 dans le Runner réel ; tests navigateur `test_seo_crawl_audit_project_runs_in_runner` et `test_api_data_pipeline_project_runs_in_runner` (échec du template incomplet puis réussite avec fichiers modèles) ; `python/forge6.test.mjs` couvre revues, sauvegarde native, fusion idempotente, conservation des preuves `evaluationRef` et fichiers HTML de projet.
- **Note pour la suite** : Module 7/Projet 7 et ATLAS ne sont pas commencés. Les Projets 2–4 restent `proposed` dans la convention de la carte (étapes) ; ne pas modifier leurs activités historiques sans décision dédiée. Les fixtures `.example` et le jeton de démonstration local ne sont pas des secrets.

# Mission FORGE 7 (Claude, 18 Dec 2026)

Branche `academy/forge-7` depuis `academy/forge-6` @ `81d572b5bc42cd70df7392b25e58e3746ef612ff` ; aucun changement mobile, workflow, Cloudflare, format de sauvegarde ou déploiement.

- **Module 7 — Towards AI Engineering** (`python/content/module7.mjs`, 15 activités : 13 exercices codés/debug + 2 ensembles de questions) : shapes/axes, masques booléens, broadcasting/matrice, sigmoïde stable, log-loss et gradients (différences finies, L2, logits extrêmes), entraînement par descente de gradient, prédiction/seuil, split sans fuite + scaler sur train seulement, métriques de confusion avec None sur dénominateur nul, baseline majoritaire, seuil de validation par coût, early stopping sur validation, réparation d'un pipeline IA qui fuit, questions de lecture et d'audit de code IA. NumPy + bibliothèque standard uniquement (`requires: ["numpy"]`), aucun nouveau package, aucun réseau.
- **Projet 7 — Churn Model from Scratch** (`python/content/project7.mjs`, template `churn-model`, projet carte `churn-model-from-scratch`) : dataset synthétique local `datasets/churn/churn-2026.csv` (générateur `tools/make-churn-dataset.py`, seed 7101 ; 1 000 clients, 7 variables, 277 résiliations = 27,7 %, sans données réelles/manquantes) ; `main.py`, `churn/load.py`, `churn/report.py` fournis ; `churn/prepare.py`, `churn/model.py`, `churn/evaluate.py` à écrire ; tests indépendants sur données fabriquées (4), grille 8 points, modèle avec chiffres du fixture, README/SYNTHESIS. Sorties déterministes `metrics.json`, `churn_report.md`, `predictions_test.csv` et `run.log`. Sur le fixture : seuil validation 0,3234, validation accuracy 0,800 / precision 0,535 / recall 0,844 / F1 0,655 ; test gelé accuracy 0,750 / precision 0,545 / recall 0,737 / F1 0,627 ; baseline validation accuracy 0,775 / recall 0.
- **Compétences/concepts/référentiels** : 6 compétences (`numpy-arrays`, `logistic-regression-from-scratch`, `honest-model-evaluation` en write/interpret), 2 concepts Academy-extension, 15 référentiels `py7.*@1` ajoutés append-only (manifeste 91 → 106 entrées ; aucune entrée historique modifiée). 103 activités, 61 compétences, 55 concepts.
- **Correction carte des projets** : `python/content/projects.mjs` devient le registre canonique des templates (`PROJECT_TEMPLATES`, `PROJECT_ID_BY_TEMPLATE`, `AVAILABLE_PROJECT_IDS`) ; `ui.mjs` et `tools/python-activities.mjs` le lisent ; `python-activities.json` expose `availableProjects` ; `curriculum.test.mjs` vérifie la disponibilité via étapes Projet 1 + `availableProjects`. Les Projets 2–7 (et 1) sont `available` dans la carte ; aucune preuve/tentative historique touchée.
- **Validation** : `forge7.test.mjs` (revues ≥2 activités, référentiels figés, politique solution vue = with-help, sauvegarde/fusion/historique, contrat dataset/NumPy only, correction carte) ; tests navigateur Module 7 et Projet 7 quand le wheel NumPy est présent ; `bench.py` ajoute un contrôle sigmoïde stable Module 7 et exécute les tests + `main.py` du Projet 7 dans le Runner réel ; tests de contenu avec toutes les wheels ; surveillance CP-014 et `test_warm_start_with_service_worker`.
- **Note pour la suite** : clôture Forge/QA5 et éventuel démarrage ATLAS ou NEURAL dans une mission séparée ; ne pas modifier les référentiels historiques. Le dataset et les coefficients du générateur sont synthétiques, sans interprétation causale.

# Mission FORGE FINAL GATE 01 (Claude, 18 Dec 2026)

Branche `academy/forge-final-gate` depuis `academy/checkpoint-qa` @ `218c07f101d7ab160419a44613abf748604054b3` (source QA5 déployée, P5 `08452ac…`) ; PR brouillon vers `academy/checkpoint-qa`, aucune fusion, aucun tag, aucun déploiement, aucun changement mobile/workflow/Cloudflare. Rapport : `FORGE-FINAL-GATE-01-REPORT.md` à la racine du checkout de travail.

- **LOT A — cache Runner :** migration QA4→QA5 reproduite avec profil persistant synthétique (QA4 cache `v2`, runner `3c6047…` sans `.html` ; QA5 cache `v3`, runner `90513a…` avec `.html`) : premier lancement d'un projet SEO `.html` rejeté `bad project file` avec l'ancien Runner en cache, puis après rechargement 5 tests exécutés (0/5 attendu sur gabarit incomplet) ; redémarrages à chaud et démarrage à froid QA5 réussis. Le Runner public déployé sert bien les fichiers QA5 (hash `sw.js`/`runner.mjs` identiques, cache `v3`). **Correctif initial (QA-005), complété par QA-006 :** le message ne présente plus le cache comme une certitude et rapporte l'état réel de persistance (sauvegarde confirmée, écriture en attente, lecture seule/échec avec export avant rechargement) ; remplacement de la fausse mention « No test file found » lors d'un rejet de projet, aucun rechargement automatique fragile, aucune perte de données ; tests navigateur avec faux ancien Runner (Chromium/Firefox/WebKit).
- **LOT B — 7 projets :** audit indépendant dans le vrai Runner : gabarits incomplets en échec pédagogique attendu (Projets 2 : 2/4 échecs `NotImplementedError` ; 3 : 9/10 ; 4 : 6/6 ; 5 : 5/5 ; 6 : 5/5 ; 7 : 4/4), implémentations de référence 100 % tests verts et `main.py` conforme aux référentiels ; export ZIP/réimport exact, persistance IndexedDB simulée, sauvegarde native/fusion idempotente, aucune dépendance réseau/API facturable. Projet 1 (6 étapes) couvert par les tests de contenu et le test navigateur export/pytest. Observation : le Projet 2 n'a pas de `modelFiles` embarqués dans le template (référence disponible dans `PANDAS_SCRATCH.KPIS` + benchmark), à considérer pour une future retouche pédagogique.
- **LOT C — pédagogie :** 103 activités (91 codables + 12 questions), 61 compétences toutes pratiquées par ≥2 activités, 106 référentiels append-only inchangés, indices/docstrings/cas limites/solutions alternatives revus par tests et analyse structurelle ; aucune modification de résultat attendu ni de tolérance.
- **LOT D — données :** migration QA4→QA5, exports/restauration Finance/Python/globaux, double import, conflits, pannes injectées, reprise onglet et conservation des preuves/projets/révisions validés sur profils isolés synthétiques.
- **LOT E — résiduels :** CP-006 reste ouvert / **NOT TESTED** (aucun lecteur d'écran réel disponible ; option CodeMirror non par défaut) ; CP-014 : 10 exécutions consécutives documentées dans le rapport (surveillance maintenue) ; UX-002/UX-004 sans spécification détaillée restent ouvertes ; **UX-005** corrigé : le texte d'import ZIP liste désormais `.html` (+ test navigateur).
- **LOT F — matrice :** suites unitaires/navigateur Chromium/Firefox/WebKit disponibles, wheels scientifiques complètes, benchmark, référentiels, sauvegardes, contrôles négatifs packaging (sur la base QA5 `218c07f…`, le pin P5 restant inchangé), `git diff --check`, deux runs CI scientifiques sur le SHA final. Les résultats détaillés, limites (lecteur d'écran/appareils physiques non testés, hôte non testé par cet agent) et le verdict sont dans `FORGE-FINAL-GATE-01-REPORT.md`.

# Mission FORGE FINAL REVIEW 02 (18 Dec 2026) — QA-006

Revue indépendante de la PR #50 : la fusion est refusée temporairement car le message QA-005 affirmait `Your files are saved.` sans exploiter le résultat réel de la sauvegarde (onglet lecture seule, échec IndexedDB, écriture asynchrone en attente). Reproduction sur `65077bf…` dans `qa-006-before.json` ; correction sur `academy/forge-final-gate` :

- **QA-006 (ui.mjs)** : `saveProjectForRun` attend la confirmation réelle (flush IndexedDB + `backing.error()` + état lecture seule/problème) ; le message QA-005 reste provisoire sur la cause cache et affiche l'état exact de persistance : sauvegarde confirmée avec conseil de rechargement seulement après confirmation (formulation Review 03 : « code from this run ») ; `Saving…` / `Do not reload yet` tant que l'écriture est en attente ; en onglet lecture seule ou après échec d'écriture, « not saved on this device » et `Export (.zip)` avant tout rechargement (portée limitée au fichier actif non persisté) ; indication à conserver (`bad project file`, types/chemins) si le problème persiste après rechargement. L'export `pjzip` inclut désormais le tampon courant de l'éditeur pour protéger les modifications non persistées. Aucun rechargement automatique, aucune modification du verrouillage/stockage/isolation.
- **Tests permanents** (`test_python.py`) : sauvegarde réussie, onglet lecture seule + export ZIP, échec IndexedDB injecté + export ZIP, écriture asynchrone en attente (transaction `oncomplete` retardée), rejet sans fichier HTML (message générique inchangé), conservation du message exact d'état de sauvegarde ; exécutés Chromium/Firefox/WebKit. UX-005 (`.html` dans le texte d'import ZIP) revérifié. Rapport : `FORGE-FINAL-REVIEW-02-REPORT.md`. Branche packaging séparée `academy/qa6-packaging` préparée depuis le SHA produit final avec pin explicite/version QA6, sans merge/tag/déploiement.

# Mission FORGE FINAL REVIEW 03 (18 Dec 2026) — validité temporelle du message de sauvegarde

Revue ciblée de la PR #50 sur `eb75f35eaa995abd35d5e34151850354e95e09f3` : après un rejet `bad project file` d'un projet `.html`, une nouvelle édition du code laissait le message du Runner affirmer que les dernières modifications étaient sauvegardées et conseiller un rechargement ; une ancienne confirmation IndexedDB en attente pouvait aussi s'appliquer au nouveau contenu (reproduit dans `qa-03-before.json`).

- **Correctif minimal (`academy/python/ui.mjs`)** : `input()` incrémente `editRevision` et `saveSeq`, invalide immédiatement le jeton/état de rejet et remplace le message comme la liste des tests par un texte neutre indiquant que la nouvelle édition rend l'ancien conseil de rechargement obsolète et que le code exécuté par l'ancien run est distinct des modifications ultérieures. Toute confirmation asynchrone ancienne est ignorée (jeton supprimé pour le message, séquence rendue obsolète pour `#pySaved`) ; si une édition survient avant l'arrivée du rejet, `editRevision !== runRevision` produit directement le message neutre. Les messages par état parlent désormais du « code from this run » et la mention `Export (.zip)` précise qu'il protège seulement le fichier actif non persisté dans l'éditeur, sans garantir la récupération d'éditions antérieures abandonnées dans d'autres fichiers. Aucun changement du stockage, verrouillage, isolation, CSP, origine ou protocole.
- **Tests de non-régression (`test_python.py`)** : 2 nouveaux tests (édition après confirmation → message neutre, plus de conseil de rechargement, sauvegarde ultérieure séparée ; édition pendant écriture en attente → l'ancienne confirmation ne marque pas le nouveau contenu comme sauvegardé, l'écriture récente se confirme seule) ; constantes de messages exacts et assertions de portée prudente de l'export mises à jour ; 7 tests QA-006/UX-005 ciblés au total. Rapport concis : `FORGE-FINAL-REVIEW-03-REPORT.md`. Branche/PR packaging QA6 `academy/qa6-packaging` / #51 réépinglée sur le SHA produit final avec contrôles négatifs rejoués, sans merge/tag/déploiement.

# Publication QA6 (18 Dec 2026)

- **Source QA6 publiée :** `e96fda55d79c4b41de68b8067cc2713c630588b5` sur `academy/checkpoint-qa`, produit P6 `855d41b5b82263d1eaf2f795fadee6c4d7813ae5`, tag `academy-qa/deploy-2026-12-18-qa6`, workflow **Academy QA deploy** [run 50357671098](https://github.com/theo-pezet/quizgeo/actions/runs/50357671098) réussi. Workers : Academy `244e5cef-65a7-484d-bd05-8a216ea74180`, Runner `6eb92213-2377-41be-8101-d3fb30f1a52e`. 21 contrôles externes réussis.
- **Recette Chrome indépendante (direction technique) :** démarrage Python en 2,1 s, CTR 2,72 %, lecture de fichiers HTML dans un projet SEO, persistance après rechargement, isolation des écritures entre onglets, preuves historiques examinées conservées — QA6 opérationnelle avec réserves.
- **Réserves :** scénario de l'ancien Runner en cache non reproduit sur QA6 hébergée ; Firefox, Safari et appareils mobiles physiques non retestés sur cette version hébergée ; CP-006, CP-014, UX-002, UX-004 restent à surveiller. Les décisions et conclusions historiques QA4/QA5 restent inchangées dans `DECISIONS.md` et `DEPLOY-QA.md`.

# Mission ATLAS FOUNDATION 01 (18 Dec 2026)

Branche `academy/atlas-foundation`, créée depuis la source QA6 exacte `e96fda55d79c4b41de68b8067cc2713c630588b5`. Aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/workflow/packaging, aucune dépense, aucune donnée personnelle. Livrables racine : `ATLAS-ARCHITECTURE.md`, `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `ATLAS-FOUNDATION-01-REPORT.md`, `ATLAS-FOUNDATION-01.patch` + SHA-256.

- **LOT A — architecture :** `academy/labs-atlas.mjs` intègre ATLAS via `defineLab`/`createLabRegistry` (troisième laboratoire disponible ; l'entrée planifiée `web-development` est remplacée par ATLAS, les autres planned inchangées) ; `academy/academy.mjs` n'ajoute qu'un enregistrement et les styles préfixés. Responsabilités séparées : éditeur textarea clavier (`atlas/ui.mjs`), parseurs/sanitizers HTML/CSS (`atlas/html.mjs`, `atlas/css.mjs`), rendu `srcdoc` sandboxé (`atlas/render.mjs`), évaluation déterministe (`atlas/checks.mjs`, `atlas/evaluate.mjs`), contrat de données proposé (`atlas/contract.mjs`). Options d'isolation comparées dans `ATLAS-ARCHITECTURE.md` §4 ; recommandation : iframe `sandbox=""` + `srcdoc` + sanitizer allowlisté + CSP interne stricte, CSP parente/origines inchangées, Runner Python non utilisé. Limites de ressources dans `atlas/limits.mjs`.
- **LOT B — cartographie :** `curriculum/atlas.json` (11 concepts, 1 projet disponible, liens `teaches`/`applies` avec `reviewedBy`) et instantané lecture seule `curriculum/inventory/mobile-web.json` généré par `academy/tools/mobile-web-inventory.mjs` depuis les sources mobiles réelles (`units.ts`, `units.extra.json`, `cards.manual.json`, `deck.json`) : 48 unités html/css/js/secu, 344 cartes, aucun identifiant inventé. `academy/atlas/curriculum.test.mjs` vérifie unités/cartes/compétences/projet ; les liens restent « to be confirmed by Théo and ChatGPT ». Roadmap 8 domaines et distinction mobile/Academy/extension dans `ATLAS-CURRICULUM.md`.
- **LOT C — prototype :** Module 0 HTML/CSS fonctionnel localement : 6 activités (`atlas.html-document`, `atlas.html-headings`, `atlas.html-sections-links`, `atlas.html-accessibility`, `atlas.css-selectors`, `atlas.css-box-model`) + mini-projet professionnel `atlas.company-page` (Harbor & Pine fictif), 6 compétences `web.*.apply`, consignes/hints en anglais, 3 indices progressifs, contrôles déterministes de structure/accessibilité/box model, diagnostics, distinction explicite `Solved on your own` / `Solved with guidance` / `Not yet complete` (politique proposée `atlas@1`), aperçu réel reflétant le CSS sûr. État en mémoire de l'onglet uniquement, bandeau explicite « non sauvegardé, pas dans Backup, activation publique bloquée ».
- **LOT D — sécurité :** aucun JavaScript apprenant, aucun réseau, aucun stockage/cookie/DOM parent, aucun formulaire actif/navigation externe/popup/download, aucun rendu HTML non fiable dans le DOM principal, aucune dépendance distante. Tests négatifs sur payload combiné script/événements/URL/SVG/iframe/formulaire/meta refresh/CSS `url()`/`@import`/`expression` : contenu retiré, aucun XSS/requête/dialogue/popup/download, `localStorage` et `parent.document` en `SecurityError`, CSP interne stricte vérifiée, clic lien interne sans changement d'URL parente ; tests unitaires sanitizer/limites et navigateur Chromium/Firefox/WebKit. Voir `ATLAS-SECURITY.md`.
- **LOT E — stockage/sauvegardes :** schéma natif proposé `skilltrail.atlas` v1 + `skilltrail.atlas.backup` v1 (`attempts`, `helpEvents`, `drafts`), référentiels `atlas:<activityId>@<version>`, identifiants de preuve `atlas:<activityId>@<version>:<attemptId>`, politique `atlas@1`, validation/export/parse/aperçu/fusion additive idempotente avec conflits conservés côté courant dans `atlas/contract.mjs` (fonctions pures, non branchées). Format global v1 strictement inchangé ; format global v2 additif étudié (`ATLAS_GLOBAL_V2_PROPOSAL`) sans implémentation ; aucun adaptateur `backup` ATLAS actif ; activation publique bloquée jusqu'à validation du contrat.
- **LOT F — tests :** `academy/atlas/atlas.test.mjs` (11 tests), `academy/atlas/curriculum.test.mjs` (4), `academy/labs.test.mjs` (contrat/collisions/ATLAS), suite Node complète **263/263** pass, 0 fail, 0 skipped ; `academy/tests/browser/test_atlas.py` **21/21** en Chromium/Firefox/WebKit (7 tests × 3 moteurs, dont test négatif d'isolation) ; non-régression navigateur Chromium complète : **102 passed, 1 erreur de setup transitoire** (`test_no_horizontal_overflow_at_320px`, timeout 5 s `#nav button` sous charge de l'hôte, relancé seul 1 passed en 2,94 s, aucune assertion en échec) ; Firefox/WebKit ciblé non-régression Python/isolation/Finance : **10/10 passed** ; standalone : **2/2 passed** (build 98 modules incluant ATLAS). Incidents locaux intermittents sous charge de l'hôte conservés dans les rapports précédents ; aucun test supprimé ni délai augmenté. Détails, logs et verdict dans `ATLAS-FOUNDATION-01-REPORT.md`.
- **Décisions à arbitrer :** voir `ATLAS-ARCHITECTURE.md` §8 (activation publique/porte de sortie, moteur natif ATLAS et politique d'aide, format global v2 additif, sandbox JavaScript futur, médias/formulaires, éditeur CodeMirror vs textarea, revue pédagogique humaine, mise à jour aperçu explicite vs debounce).

# Mission ATLAS FOUNDATION REVIEW 01 (18 Dec 2026)

Branche `academy/atlas-foundation`, au-dessus du candidat fondation 01 `7295d4871975c3c5cfb4038c396b0d70ce6e3638` (source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`). Aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/workflow/packaging, aucune dépense, aucune donnée personnelle. Livrables racine : `ATLAS-FOUNDATION-REVIEW-01-REPORT.md`, `ATLAS-FOUNDATION-REVIEW-01-NEGATIVE-TESTS.md`, `ATLAS-FOUNDATION-REVIEW-01.patch` + SHA-256 ; docs mis à jour `ATLAS-ARCHITECTURE.md`, `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md` et état `PROJECT_STATE.md`, `QA.md`, `DECISIONS.md` (D-021), `LABS.md`, `BACKUP.md`.

- **LOT A — moteur pédagogique (P0) :** les 4 défauts ont été reproduits avant correction par `academy/atlas/review01.test.mjs` (5 fail / 0 pass, log avant) : `atlas.html-document` sans `<body>` noté 7/7 ; couleur CSS `not-a-real-colour` + `font-family: 20px` notées 5/5 ; `body { display: none; }` ajouté à la solution box-model noté 5/5 ; `<script>` dans `<head>` noté 7/7 sans diagnostic ; contrat acceptant activité inconnue/date invalide/contrôles vides. Correctifs : `html.mjs` (`lateDoctype`, audit du non-rendu : toutes têtes `<head>`, têtes dupliquées/imbriquées dans `<body>`, éléments racine/frères hors structure, attributs wrapper) ; `css.mjs` (validation par propriété : couleurs nommées/hex/rgb/hsl bornées, `font-family` sans longueur, longueurs/keywords, bordures, display, flex/grid simples ; noms de couleurs CSS complets) ; `checks.mjs` (squelette `documentParts` strict, `<body>` réel/contenu visible, moteur statique de sélecteurs et cascade avec spécificité de tout le sélecteur, ordre source, shorthands/longhands padding/margin/border, correspondance sélecteur ↔ éléments, contrôles communs `document-structure` et `css-contradictions` refusant `display: none` sur contenu attendu ; totaux 9/7/7/8/7/7 et 16) ; `evaluate.mjs` (injection du moteur). Limites honnêtes documentées : parseur HTML allowlisté (pas HTML5 complet), moteur statique sans héritage/layout/polices réelles ni pseudo-classes dynamiques. Alternatives valides du sous-ensemble acceptées (testées), starter incomplet en échec, réponses fausses/invalides/contournements refusés.
- **LOT B — contrat de preuves durci (P1) :** `contract.mjs` valide les dates ISO réelles (calendrier/heure/fuseau), l'activité/version connue et l'`evaluationRef` cohérent, les résultats individuels de contrôles (`{ id, ok }` non vide, sans doublon, complet pour le référentiel, `passed` = conjonction), les événements d'aide (activité/version identiques à la tentative, indice borné, date antérieure), doublons et références orphelines ; référentiels **figés statiquement append-only** (`ATLAS_EVALUATION_REFERENTIALS`, cohérence vérifiée par test avec contrôles/compétences courants) ; préservation des références historiques inconnues à l'import/fusion (`allowUnknownReferences`) **sans jamais créditer de compétence** (`creditedSkills`) ; politique `atlas@1` distingue pratique/indépendant/aide et rappelle que le JSON local n'est pas infalsifiable. UI mise à jour pour enregistrer les contrôles individuels et la version d'aide. Aucun stockage navigateur, aucun adaptateur `backup`, format global v1 inchangé.
- **LOT C — désactivation locale explicite (P1) :** `atlas/activation.mjs` + `academy/academy.mjs` : ATLAS désactivé par défaut et sur toute origine non-loopback même avec `?atlas=1` ; activable uniquement en développement local explicite (`?atlas=1` sur `localhost`/`127.0.0.1`/`::1` en `http(s)`). En mode normal/hébergé, `PLANNED_LABS` conserve `web-development` (« Web Development », planifié), ATLAS n'est pas enregistré, toute page/action/preuve/passeport ATLAS est absente (actions détournées et navigation directe refusées par le registre). Mécanisme produit anti-exposition accidentelle, **pas une frontière d'authentification/sécurité**. `labs.test.mjs` et `test_atlas.py` couvrent défaut désactivé, opt-in local, origine hébergée simulée.
- **LOT D — tests et sécurité :** `review01-engine.test.mjs` (matrice solution officielle + alternatives valides + starter/fausses réponses/invalides/contournements pour chaque activité et le projet ; HTML/CSS malformés, éléments interdits en head/root, `<head>` imbriqué/dupliqué, contournements de limites, activation), `review01-contract.test.mjs` (dates, référentiels, contrôles, aide/chronologie, doublons/orphelins, références inconnues, fusion), `review01.test.mjs` (5 régressions P0/contrat). Suite ciblée ATLAS + labs **41/41** ; suite Node complète **280/280** (0 fail/skip/todo) ; `test_atlas.py` **25/25** sur Chromium/Firefox/WebKit (8 tests × 3 moteurs + simulation origine hébergée) ; Chromium complet **104 passed, 1 timeout transitoire** (`test_ux003_version_badge_local_packaged_invalid_and_absent`, 5 s `#nav button` après rechargement, relancé seul 1 passed en 4,27 s, 3 relances isolées supplémentaires exit 0 ; aucun délai augmenté ni assertion supprimée) ; Firefox/WebKit ciblé **10/10** ; standalone **2/2** (build 99 modules) ; manifeste référentiels Python **106 OK** ; audit Finance `--check` et dérive curriculum exit 0. `ATLAS-SECURITY.md` et `ATLAS-FOUNDATION-REVIEW-01-NEGATIVE-TESTS.md` détaillent les preuves ; le timeout local intermittent `#nav button` reste consigné comme incident d'hôte non reproduit isolément.
- **LOT E — documentation et livraison :** `ATLAS-ARCHITECTURE.md` (§1, §2, §3, §4, §6, §8, §9), `ATLAS-CURRICULUM.md` (contrôles et fiabilité pédagogique), `ATLAS-SECURITY.md` (porte locale, audit non-rendu, limites, tests), `PROJECT_STATE.md`, `QA.md`, `DECISIONS.md` (D-021), `LABS.md`, `BACKUP.md` mis à jour ; rapport, rapport négatif détaillé et patch cumulatif sur QA6 `e96fda55…` + SHA-256. Verdict et limites dans `ATLAS-FOUNDATION-REVIEW-01-REPORT.md`.

# Mission ATLAS FOUNDATION FINAL GATE 01 (19 Dec 2026)

Branche `academy/atlas-foundation`, au-dessus du candidat revue 01 `6fc4736243cfcfecad75c0fd39a1375f8b9aecf1` (source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`), PR brouillon #52 vers `academy/checkpoint-qa`. Aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/workflow/packaging, aucune dépense, aucune donnée personnelle. Livrables racine : `ATLAS-FOUNDATION-FINAL-GATE-01-REPORT.md`, `ATLAS-FOUNDATION-FINAL-GATE-01.patch` + SHA-256 ; logs locaux `ATLAS-FOUNDATION-FINAL-GATE-01-logs/` (non suivis).

- **LOT A — CI en échec :** l'échec `test_atlas_preview_reflects_solution_css_in_sandbox[chromium]` de la PR (`Frame.evaluate: getComputedStyle ... parameter 1 is not of type 'Element'`) a été analysé depuis le journal GitHub. Cause racine : course de chargement du test — après le clic de re-rendu, le test lisait `.card`/`getComputedStyle` dans la nouvelle iframe avant le parse de son `srcdoc` (`about:srcdoc`, `readyState: loading`, `body: null`) ; reproduction locale 24/40 évaluations immédiates vides. Ce n'est pas un défaut de rendu : attente déterministe de l'élément rendu (`preview_frame`, `frame_locator` + wait) → 40/40 succès, aucun délai augmenté, aucune assertion affaiblie. Le même helper est utilisé pour le test malveillant et les nouveaux tests d'aperçu.
- **LOT B — cohérence correcteur/aperçu (4 défauts reproduits avant correction, 4 fail / 0 pass, `final-gate01.test.mjs`) :**
  - **B1 ordre des déclarations :** `css.mjs` conserve l'ordre source par règle (`declarationOrder`), déduplique les propriétés répétées en gardant la dernière à sa position réelle, `sanitizeCss` sérialise cet ordre ; `checks.mjs` utilise un ordre global règle × déclaration pour la cascade (padding/margin/border shorthand/longhand, spécificité complète). `padding-top: 40px; padding: 0;` et `border: 2px solid; border-width: 0;` échouent ; les alternatives valides (`padding: 4px; padding: 24px;`, longhand avant shorthand) passent et le rendu réel correspond.
  - **B2 texte invisible :** `css-contradictions` résout l'héritage de `font-size` et `color` pour les nœuds de texte directs ; `body { font-size: 0; }` (unités/`%` zéro), `.card { font-size: 0px }` ou `color` transparente héritée masquant du texte échouent ; tailles positives et surcharges de branche restent valides.
  - **B3 transparence :** `isFullyTransparentColor` couvre `transparent`, hex 4/8 à alpha nul, `rgb/rgba/hsl/hsla` alpha `0`/`0%` ; bordures, couleurs de texte, fonds d'en-tête requis et texte hérité l'utilisent ; alpha > 0/opaque passent ; syntaxes CSS hors sous-ensemble toujours refusées explicitement.
  - **B4 divergence structurelle :** `sanitizeHtml` retourne `htmlAttrs`/`bodyAttrs` allowlistés et `renderPreviewDocument` les sérialise échappés sur `<html>`/`<body>` ; `body class="design"` + `body.design`, classes multiples + id, `html.root body` sont identiques dans l'évaluation et l'aperçu sandboxé ; attributs dangereux/non supportés (style, événements, data-*, classe invalide) restent comptés et refusés par `safe-content`.
  - **Ressources :** cache de sélecteurs LRU borné à 256 entrées (`ATLAS_SELECTOR_CACHE_LIMIT`, `selectorCacheSize()`), test de borne sur évaluations répétées à sélecteurs uniques.
- **LOT C — validation et livraison :** tests unitaires ciblés ATLAS + labs **46/46** ; suite Node complète **285/285** ; navigateur `test_atlas.py` **37/37 sur Chromium/Firefox/WebKit** (12 tests × 3 moteurs + origine hébergée simulée) ; contrôles d'aperçu réels pour B1–B4 (padding/box-sizing, taille héritée à 0/positive, bordure/couleur transparente/alpha, `body.design` couleur calculée) ; régressions Academy et CI finales rapportées dans `ATLAS-FOUNDATION-FINAL-GATE-01-REPORT.md`. Documentation mise à jour : `ATLAS-ARCHITECTURE.md` (§4, §10), `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `PROJECT_STATE.md`, `QA.md`, `DECISIONS.md` (D-022). Contraintes : aucun nouveau module, aucun stockage ATLAS, aucun changement des sauvegardes globales, aucun JavaScript apprenant, sandbox/CSP inchangées, ATLAS désactivé hors local explicite, aucun changement mobile/Cloudflare/Personal Alpha/packaging/workflow, 0 €.

# Mission ATLAS PERSISTENCE 01 (19 Dec 2026)

Branche `academy/atlas-foundation`, au-dessus du candidat validé `95358dadd88199e32fc340c47e52e8ef76c88445` (PR brouillon #52 vers `academy/checkpoint-qa`, source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`). Aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/Personal Alpha/QA6/workflow/packaging, aucune dépense, aucune donnée personnelle. Livrables racine non suivis : `ATLAS-PERSISTENCE-01-REPORT.md`, `ATLAS-PERSISTENCE-01.patch` + SHA-256, `ATLAS-PERSISTENCE-01-logs/` ; documentation `academy/atlas/STORAGE.md` + mise à jour `ATLAS-ARCHITECTURE.md`, `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `PROJECT_STATE.md`, `QA.md`, `DECISIONS.md` (D-023), `LABS.md`, `BACKUP.md`.

- **LOT A — stockage IndexedDB natif :** `academy/atlas/storage.mjs` ouvre la base dédiée/namespacée `skilltrail-atlas` (v1, magasin `kv`, clés `state` `{text, rev}` et `meta`). Le document `skilltrail.atlas` v1 (`attempts`, `helpEvents`, `drafts`, `revisions`) conserve brouillons HTML/CSS, historique de révisions (`autosave` regroupé < 120 s, `check`, `import`, `manual`, `restore`, `start`, plafond 40), tentatives/résultats individuels/`evaluationRef`, événements d'aide, politique `atlas@1`, projet `atlas.company-page` (mêmes collections) et progression calculée. Limites explicites : 40 révisions/élément, 100 brouillons, 5 000 tentatives/aides, 4 000 000 caractères d'état, 5 000 000 octets de sauvegarde ; validation complète (`contract.mjs`) avant chaque écriture/import ; migration future via `migrateAtlasStateDocument` (version inconnue/plus récente refusée, laissée intacte ; aucune migration localStorage ATLAS). Stockage local honnêtement non permanent, non synchronisé, non infalsifiable.
- **LOT B — fiabilité des écritures :** file sérialisée, transaction IndexedDB unique état+méta, contrôle `rev` contre les conflits, promesse confirmée seulement après `transaction.oncomplete` (`Saving…` puis `Saved on this device.`), verrou d'onglet partagé du shell, second onglet `Read-only`, reprise explicite `Resume saving here` (shell appelle `atlasUI.keepDraft()` ; brouillon restauré en révision `import`), messages compréhensibles quota (`no room left`)/transaction interrompue/conflit/indisponible, brouillons préservés à l'écran et en `sessionStorage` en cas d'échec et exportables, repli mémoire read-only sans écrasement si IndexedDB indisponible ou état illisible/plus récent. Aucune écriture partielle silencieuse. Principes Finance/Python repris dans un moteur ATLAS séparé, sans modifier/fusionner leurs moteurs.
- **LOT C — sauvegarde native ATLAS :** `skilltrail.atlas.backup` v1 exporté/importé depuis l'accueil ATLAS : export complet, validation complète avant import, aperçu ajouts/doublons/conflits par catégorie, fusion `mergeAtlasBackup` additive/idempotente, conflits conservés côté courant, restauration en profil vierge, double import sans doublon, refus JSON/format/version/données invalides, `replaceDoc` atomique (état inchangé en cas d'échec). `ATLAS_BACKUP_ADAPTER` déclaré dans `labs-atlas.mjs` ; **format global v1 strictement inchangé et sans ATLAS ; v2 non implémenté ; passeport durable sans preuves ATLAS** ; fixtures synthétiques.
- **LOT D — interface, preuves et liens internes :** avertissements « memory only/session only » remplacés par la réalité du stockage local ; états `Saving…`, `Saved on this device.`, `Read-only`, `Storage error`/`Not saved.` affichés (`#atlasSaveStatus`) ; section passeport ATLAS informative seulement. Défaut réel découvert et corrigé dans l'iframe : les fragments `#cible` quittaient le `srcdoc` sandboxé (base `about:blank`, `<base>` interdit par `base-uri 'none'`, aucun script) ; `renderPreviewDocument` résout les fragments allowlistés vers `about:srcdoc#cible` sans changer sandbox/CSP, rendant **Skip to main content** et les liens internes fonctionnels en Chromium/Firefox/WebKit.
- **LOT E — validation :** tests unitaires `storage.test.mjs` (9 tests synthétiques) + suite ATLAS ciblée **55/55** ; suite Node complète **294/294** (0 fail/skip/todo) ; navigateur `test_atlas.py` **58/58 sur Chromium/Firefox/WebKit** (19 tests × 3 moteurs + origine hébergée simulée, 124,78 s) ; Chromium complet local **115 passed + 1 erreur de setup transitoire** (fixture `#nav button` 5 s, `test_learn_without_calculation_then_quick_check` sous charge de l'hôte, relancé seul **1 passed en 2,40 s**, aucune assertion en échec, aucun délai augmenté ni test supprimé) ; régressions Firefox/WebKit ciblées **10/10** (65,22 s) ; standalone **2/2** (3,16 s, build 100 modules 2332 KB) ; référentiels Python 106 OK, audit Finance `--check` et dérive curriculum exit 0 ; CI finale au SHA exact dans `ATLAS-PERSISTENCE-01-REPORT.md`. Documentation : `academy/atlas/STORAGE.md`, `ATLAS-ARCHITECTURE.md` (§1, §3, §5, §6, §8, §11), `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `PROJECT_STATE.md`, `QA.md`, `DECISIONS.md` (D-023), `LABS.md` (§10), `BACKUP.md`. Contraintes absolues : aucun nouveau module pédagogique, aucun JavaScript apprenant, aucun changement sandbox/CSP, aucune activation publique, aucun changement mobile/Cloudflare/Personal Alpha/QA6, aucun merge/tag/déploiement, aucun service payant, 0 € supplémentaire.

# Mission ATLAS PERSISTENCE REVIEW 01 (19 Dec 2026)

Branche `academy/atlas-foundation`, base imposée `0a62ee002bfb179ea165b299c8ea42348d238188` (PERSISTENCE 01, PR brouillon #52 vers `academy/checkpoint-qa`, source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`). Verdict direction initial `REVIEW REQUIRED` après trois CI vertes PERSISTENCE 01 et reproduction de AP-001/AP-002/AP-003 sur le code source exact. Aucun merge, tag, déploiement, changement Cloudflare/Access/Workers/mobile/Personal Alpha/QA6/workflow/packaging, aucune dépense, aucune donnée personnelle. Livrables racine non suivis : `ATLAS-PERSISTENCE-REVIEW-01-REPORT.md`, `ATLAS-PERSISTENCE-REVIEW-01.patch` + SHA-256, `ATLAS-PERSISTENCE-REVIEW-01-logs/`.

- **AP-001 — références historiques et réouverture :** `storage.mjs` acceptait les références inconnues à l'écriture/import mais `openAtlasStore` rechargeait avec `validateAtlasState` strict par défaut, rendant le stockage illisible en écriture à la réouverture d'un document importé contenant par exemple `atlas.html-document@999`. Correction : `validateAtlasStateStructure(doc)` (validation structurelle, références inconnues conservées) est désormais la validation par défaut et partagée de la lecture/réouverture, de l'écriture, de l'import, de l'export, de la fusion et de `creditedSkills` ; aucune compétence n'est créditée pour une référence inconnue (`creditedSkills` `{}`), les documents corrompus (contrôles non booléens, listes vides, doublons, dates invalides) et versions de schéma incompatibles restent strictement refusés. Tests : Node `PERSISTENCE REVIEW01 AP-001` + navigateur `test_atlas_historical_unknown_references_reopen_and_credit_nothing` (3 moteurs).
- **AP-002 — limites UTF-8 :** les limites étaient comparées à `.length` JavaScript (unités UTF-16) et l'export au JSON compact, acceptant par exemple 90 brouillons de 20 000 `漢` (1,8 M unités JS, 5,4 M octets UTF-8). Correction : `utf8ByteLength` (`TextEncoder`) mesure les octets UTF-8 réels ; `ATLAS_LIMITS.stateBytes = 4 000 000` (alias `stateChars` conservé mais interprété en octets) et `backupBytes = 5 000 000` ; l'état est mesuré sur `JSON.stringify(doc)`, la sauvegarde sur sa sérialisation canonique indentée `serializeAtlasBackup` (`JSON.stringify(backup, null, 1)`) à l'export comme à l'import ; l'interface vérifie les octets du fichier (`file.size`) et du texte lu (`utf8ByteLength(text)`). Tests : Node `PERSISTENCE REVIEW01 AP-002` (ASCII, accents, CJK, emojis, bornes, reproduction exacte, cas 1000×100 contrôles : compact 2 500 000 octets < 4 M mais sauvegarde indentée 5 367 125 octets > 5 M, refusée à l'export et à l'import ; aller-retour export→parse réussi pour tous les alphabets acceptés) + navigateur `test_atlas_export_refuses_indented_utf8_backup_above_byte_limit` (3 moteurs, aucun téléchargement, statut d'erreur explicite).
- **AP-003 — export des modifications non enregistrées :** un rejet de validation avant transaction laissait `store.doc` sur l'ancien brouillon, `flush()` répondre `{ ok: true }` et l'export produire un fichier « complet » sans la modification récente. Correction : `storage.mjs` mémorise le rejet en attente (`pendingRejection` séquencé) et `flush()` retourne `{ ok: false, error: AtlasValidationError }` jusqu'à ce qu'une mutation valide ultérieure soit réellement commitée, sans verrouiller le stockage ni affecter `error()`/`canWrite()` ; `ui.mjs` maintient le brouillon non confirmé le plus récent par élément en mémoire (`unsavedDrafts`) et en `sessionStorage` avec séquence (`editSeq`), l'affiche (`displayDraft`), le restaure après rechargement (`restoreDraft`) y compris en cas d'échec de validation, ne le remplace jamais par une sauvegarde plus ancienne qui aboutit ensuite (`forgetSavedDraft` comparé par séquence), affiche `Storage error … Not saved.` au lieu de `Saved on this device.` tant qu'il n'est pas dans le document validé, refuse un export natif « complet » si un brouillon récent est absent du document enregistré ou si `flush()` signale un rejet de validation sans erreur de stockage, et propose une récupération texte brute distincte et explicite (`atlas-export-recovery`, `.txt` marqué `NOT A NATIVE BACKUP — cannot be imported`, HTML/CSS bruts). Quota/interruption/lecture seule continuent d'exporter le travail à l'écran avec l'avertissement explicite « some changes are not saved in browser storage » ; `sessionStorage` indisponible reste géré en mémoire tant que la page est ouverte. Tests : Node `PERSISTENCE REVIEW01 AP-003` (`getDraft` ancien, base inchangée, `flush()` en échec puis écriture valide ultérieure `ok: true` et `flush()` `ok: true`) + navigateur `test_atlas_unsaved_draft_blocks_complete_export_and_offers_raw_recovery`, `test_atlas_unsaved_draft_survives_navigation_and_session_storage_failure`, `test_atlas_newer_rejected_draft_is_not_replaced_by_older_successful_save` (3 moteurs ; rejet 20 001 caractères, indice ultérieur sans masquage, navigation immédiate, export refusé sans téléchargement, récupération `.txt`, rechargement, correction valide qui remplace le brouillon rejeté, transaction ancienne retardée qui n'écrase pas le brouillon récent, `sessionStorage` indisponible).
- **Validation :** tests permanents nouveaux en échec sur `0a62ee00…` (5 tests navigateur : **5 failed / 0 passed** dans un worktree détaché ; tests Node revue : chargement 0 pass / 1 fail car helpers absents du code de départ) ; après correction : `storage.test.mjs` **12 tests synthétiques**, suite ATLAS ciblée **58/58**, suite Node complète **297/297** (0 fail/skip/todo), navigateur `test_atlas.py` **73/73 sur Chromium/Firefox/WebKit** (24 tests × 3 moteurs + origine hébergée simulée, 183,52 s), Chromium complet local **119 passed, 1 failed + 1 erreur de setup transitoires** (fixture `#nav button` : `test_flow_error_explained_tests_saved` après `page.reload()` et `test_second_tab_is_read_only` au chargement, sous charge de l'hôte ; relancés isolément **2 passed en 11,92 s**, aucune assertion en échec, aucun délai augmenté ni test supprimé), régressions Firefox/WebKit ciblées **10/10** (68,97 s), standalone **2/2** (3,24 s, build 100 modules **2342 KB**), manifeste référentiels Python **106 entrées OK**, audit Finance `--check` et dérive curriculum exit 0. Premier passage 3 moteurs : timeout transitoire de navigation Firefox dans `test_atlas_transparent_colours_are_refused_and_reflected_in_preview` (**72 passed / 1 failed**), relancé seul **1 passed en 5,32 s**, puis passage complet final **73/73** ; aucun test supprimé/affaibli, aucun délai augmenté. Preuves et logs : `ATLAS-PERSISTENCE-REVIEW-01-logs/`, rapport `ATLAS-PERSISTENCE-REVIEW-01-REPORT.md`.
- **Périmètre et contraintes :** aucun nouveau module pédagogique, aucun stockage distant, aucun changement du format global v1 (Finance/Python/préférences, sans ATLAS), format global v2 non implémenté, aucune preuve ATLAS dans le passeport durable, aucune activation publique (`?atlas=1` loopback uniquement), aucun changement sandbox/CSP, aucun JavaScript apprenant, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflow/packaging, aucun merge/tag/déploiement, aucun service payant, 0 € supplémentaire. Documentation mise à jour : `academy/atlas/STORAGE.md`, `ATLAS-ARCHITECTURE.md` (§12 + limites/mises à jour), `ATLAS-CURRICULUM.md`, `ATLAS-SECURITY.md`, `academy/BACKUP.md`, `academy/LABS.md` (§11), `academy/PROJECT_STATE.md`, `academy/DECISIONS.md` (D-024), `academy/QA.md`, `academy/HANDOFF.md`.

# Mission ACADEMY GLOBAL BACKUP V2 (19 Dec 2026)

Branche `academy/atlas-foundation`, base approuvée `8580e257159dcdb982febf597483ae7f2caee163` (ATLAS PERSISTENCE REVIEW 01 approuvé ; PERSISTENCE approuvé sur `0a62ee00…`), PR brouillon #52 vers `academy/checkpoint-qa`, source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`. Aucun merge, tag, déploiement, changement mobile/Cloudflare/Personal Alpha/packaging/workflows, aucun service payant, aucune donnée personnelle, 0 € supplémentaire. Livrables racine non suivis : `ACADEMY-GLOBAL-BACKUP-V2-REPORT.md`, `ACADEMY-GLOBAL-BACKUP-V2.patch` + SHA-256, `ACADEMY-GLOBAL-BACKUP-V2-logs/`.

- **LOT A — format global v2 additif :** `academy/global-backup.mjs` implémente `skilltrail.academy.global-backup` version 2 avec les sections `finance`, `python`, `atlas` (enveloppe native `skilltrail.atlas.backup` v1) et `preferences`, un inventaire par section avec compteurs et une sérialisation canonique indentée (`serializeGlobalBackup`). Les sections natives existantes sont réutilisées (`parseBackup`/`mergeBackup` Finance, `mergeBackup` Python, `parseAtlasBackup` ATLAS) sans fusionner les moteurs ; la disponibilité des sections vient du registre (`registry.backupAdapters()` : `finance`, `python`, `atlas`). Le format global v1 (trois sections, sans ATLAS) reste strictement inchangé, lisible/importable et exportable explicitement (`Export global v1 compatibility (QA6 — no ATLAS)`) ; en mode normal l'export primaire est un v1 de compatibilité clairement identifié car ATLAS est désactivé. En mode normal la section ATLAS est affichée indisponible, aucun export v2 présenté comme complet n'est produit sans elle, et un import v2 contenant ATLAS est refusé explicitement avant toute écriture (validation + disponibilité avant flush/journal) quand l'adaptateur manque.
- **LOT B — fiabilité des exports :** l'export global v2 attend la confirmation des écritures de chaque laboratoire : Finance (`store.save()` dans l'onglet actif), Python (`pythonUI.exportCompleteBackup` : brouillon d'éditeur en attente inclus, file IndexedDB confirmée, refus lecture seule/erreur stockage/brouillon non confirmé) et ATLAS (`atlasUI.exportCompleteBackup` : brouillon en attente vidé/confirmé, aucune erreur stockage ou brouillon non enregistré, transaction confirmée). Un état non confirmé/erreur/lecture seule ou un échec refuse la production d'un fichier présenté comme complet sans téléchargement. La limite de 20 000 000 octets UTF-8 est mesurée sur le texte final indenté ; les sections Finance/Python/ATLAS sont bornées à 5 000 000 octets UTF-8 réels (accents, CJK, emojis, indentation testés) et les préférences restent additives. Les exports natifs Finance/Python/ATLAS et la récupération texte brute ATLAS sont conservés.
- **LOT C — journal et restauration :** journal séquentiel `version: 2` (`backupVersion: 2`, sections `finance`/`python`/`atlas`/`preferences`, SHA-256 du fichier, sans copie de données) avec validation intégrale avant modification, aperçu par section (ajouts/doublons/conflits, compteurs ATLAS, session Finance, préférences), fusion idempotente sans écrasement silencieux (conflits conservés côté courant ; ATLAS via `mergeAtlasBackup` et transaction état+méta à contrôle `rev`, sans écriture si aucune nouveauté ; Finance/Python/Préférences selon leurs règles natives), écritures réservées à l'onglet actif, reprise explicite après rechargement/fermeture de page, aucun faux succès si une section échoue. Les journaux et sauvegardes v1 restent lisibles/repris ; aucune atomicité commune multi-moteurs n'est prétendue ; chaque moteur reste transactionnel pour sa section et conserve son état existant en cas d'échec (Finance restaure l'état mémoire, Python restaure sa copie en mémoire, ATLAS n'écrit pas état/méta). Matrice de compatibilité v1/v2 et procédure de rollback documentées dans `academy/BACKUP.md`.
- **LOT D — interface Backup :** la page Backup affiche un récapitulatif `#backupSectionList` (Finance, Python, ATLAS disponible ou explicitement indisponible en mode normal, Préférences), distingue l'export global v2 complet de l'export v1 de compatibilité QA6, ajoute l'export natif ATLAS seul (`global-export-atlas`), affiche le périmètre des sections présentes et les résultats par section (dont `ATLAS:` avec drafts/révisions/tentatives/aides), les conflits, les échecs partiels et l'avis de récupération à quatre sections. Aucune modification de la politique d'attribution des compétences ni du passeport durable.
- **LOT E — validation :** Node ciblé `atlas/*.test.mjs` + `labs.test.mjs` + `global-backup.test.mjs` + `global-backup-v2.test.mjs` + `backup.test.mjs` **89/89** (dont `global-backup-v2.test.mjs` 6/6) ; suite Node complète **303/303** (0 fail/skip/todo) ; nouveau navigateur `test_global_v2.py` **22 passed, 2 skipped sur Chromium/Firefox/WebKit** (8 tests × 3 moteurs ; fermeture réelle CDP Chromium-only skippée sur Firefox/WebKit et couverte dans la suite Chromium) ; `test_atlas.py` **73/73** (3 moteurs) ; `test_backup.py` **11/11** (Chromium, v1 inchangé) ; Chromium complet local **127 passed, 2 failed** (deux tests v1 existants de `test_backup.py` : `test_real_page_close_during_import_leaves_journal_and_resumes_same_file` assertion transitoire sous charge pendant la fermeture CDP, et `test_global_import_read_only_tab_does_not_offer_or_run_confirm` timeout de fixture `#nav button` 20 s ; relancés isolément **1 passed** en **12,87 s** et **5,82 s**, et `test_backup.py` complet **11/11** en 69,50 s, aucun test supprimé/affaibli ni délai augmenté) ; régressions Firefox/WebKit ciblées **10/10** (67,88 s) ; standalone **2/2** (3,95 s, build 100 modules **2369 KB**) ; manifeste référentiels Python **106 entrées OK**, audit Finance `--check` et dérive curriculum exit 0. Preuves de récupération : échecs quota Finance/Python/ATLAS avec reprise après rechargement, fermeture réelle de page au milieu d'une section ATLAS puis reprise du même fichier, double import, conflits dans chaque laboratoire, refus v2 en mode normal avant écriture, onglet lecture seule. Détails, matrice v1/v2, rollback et logs : `ACADEMY-GLOBAL-BACKUP-V2-REPORT.md`, `academy/BACKUP.md`, `ACADEMY-GLOBAL-BACKUP-V2-logs/`.
- **Documentation mise à jour :** `academy/BACKUP.md` (format v2, matrice v1/v2, rollback), `academy/LABS.md` (§6, §12), `ATLAS-ARCHITECTURE.md` (§1, §6, §8), `ATLAS-SECURITY.md`, `ATLAS-CURRICULUM.md`, `academy/PROJECT_STATE.md`, `academy/DECISIONS.md` (D-025), `academy/QA.md`, `academy/HANDOFF.md`, `academy/atlas/STORAGE.md`, `academy/python/STORAGE.md`, `academy/labs-atlas.mjs` commentaires, `academy/atlas/contract.mjs` (`ATLAS_GLOBAL_V2_PROPOSAL` mis à jour). Contraintes : format global v1 inchangé, aucune fusion de moteurs, aucun nouveau contenu pédagogique, aucun JavaScript apprenant, aucune activation publique ATLAS, aucun changement mobile/Cloudflare/Personal Alpha/packaging/workflows, aucun merge/tag/déploiement, 0 € supplémentaire.

# Mission ACADEMY GLOBAL BACKUP V2 REVIEW 01 (19 Dec 2026)

Branche `academy/atlas-foundation`, base `ff3f263df8ad2dc8e07455038e44338895c27598` (ACADEMY GLOBAL BACKUP V2), PR brouillon #52 vers `academy/checkpoint-qa`, source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`. Aucun merge, tag, déploiement, changement Cloudflare/mobile/Personal Alpha/QA6/packaging/workflows, aucune donnée personnelle, 0 € supplémentaire. Livrables racine non suivis : `ACADEMY-GLOBAL-BACKUP-V2-REVIEW-01-REPORT.md`, `ACADEMY-GLOBAL-BACKUP-V2-REVIEW-01.patch` + SHA-256, `ACADEMY-GLOBAL-BACKUP-V2-REVIEW-01-logs/`.

- **GB-001 — régression des limites Unicode v1 :** `academy/global-backup.mjs` appliquait la limite de 5 000 000 octets UTF-8 de `parseFinanceSection`/`parsePythonSection` aussi aux sauvegardes globales v1 via `validateSections`, contredisant le contrat QA6 v1 (limites Finance/Python en caractères JavaScript, limite globale 20 M octets UTF-8). Correction : `strictBytes = version === VERSION_V2` ; v1 conserve exactement les contrôles historiques (5 000 000 caractères `text.length`, 20 000 000 octets UTF-8 globaux), v2 conserve les limites strictes de 5 000 000 octets UTF-8 réels par section Finance/Python/ATLAS. En v2, un dépassement renvoie une erreur explicite (`… section too large for global version 2 (limit 5,000,000 UTF-8 bytes). No data was truncated. Use the explicit global version 1 compatibility export or the native … export instead.`) sans fichier ni troncature, et les exports v1 de compatibilité/natifs restent disponibles. Le garde global 20 M octets UTF-8 et les protections contre les fichiers excessifs sont inchangés.
- **Preuves permanentes avant/après :** `academy/global-backup-review01.test.mjs` échoue sur `ff3f263` (2 fail / 1 pass : section Python 2 000 000 caractères CJK ≈ 6 001 940 octets UTF-8 et section Finance valide ≈ 10 887 898 octets UTF-8 rejetées en v1) et passe 3/3 après correction ; le test navigateur GB-001 de `test_global_v2.py` échoue avant correction (import v1 Unicode refusé) et passe après (import v1 exact, refus v2 explicite sans téléchargement, repli export v1 complet).
- **Compatibilité avec le véritable code QA6 :** worktree détaché `e96fda55…` ; les modules QA6 réels (`backup.mjs`, `python/store.mjs`, `global-backup.mjs`) produisent des sauvegardes v1 synthétiques — Python 20 révisions × 100 000 caractères CJK (section 2 002 020 caractères / 6 001 940 octets UTF-8, fichier 6 012 221 octets) et Finance valide (section 3 687 898 caractères / 10 887 898 octets UTF-8, fichier 10 925 450 octets). Avant correction, le candidat `ff3f263` les rejette ; après correction il les importe avec conservation exacte des données, double import 0 ajout/0 conflit, réexporte en v1 (sections Finance/Python/préférences, sans ATLAS) et le code QA6 réel relit ces réexports. Un journal v1 créé par `applyGlobalImport` QA6 avec la sauvegarde Python Unicode (`backupSha256` 043d70a5…) est lu par le candidat après mise à jour, repris (hash identique) jusqu'à succès complet puis supprimé, avec conservation exacte des 20 révisions de 100 000 caractères.
- **Validation :** Node ciblé **92/92** (`global-backup-review01.test.mjs` 3/3), suite Node complète **306/306** (0 fail/skip/todo), navigateur `test_global_v2.py` **25 passed, 2 skipped sur Chromium/Firefox/WebKit** (9 tests × 3 moteurs ; fermeture réelle CDP Chromium-only skippée sur Firefox/WebKit), `test_atlas.py` **73/73** (3 moteurs), `test_backup.py` **11/11** (Chromium), Chromium complet local **129 passed, 1 erreur de setup transitoire** (fixture `#nav button` 5 s sur `test_spreadsheet_live_results_keyboard_and_typed_values` sous charge de l'hôte ; relancé seul **1 passed en 2,84 s**, aucune assertion en échec, aucun délai augmenté ni test supprimé ; 130 tests collectés), régressions Firefox/WebKit ciblées **10/10** (72,69 s), standalone **2/2** (3,37 s, build 100 modules **2370 KB**), référentiels Python **106 entrées OK**, audit Finance `--check` et dérive curriculum exit 0. Logs et fixtures QA6 : `ACADEMY-GLOBAL-BACKUP-V2-REVIEW-01-logs/`.
- **Documentation et contraintes :** `academy/BACKUP.md` (limites v1 historiques vs v2 strictes, matrice v1/v2, refus sans troncature, rollback), `academy/LABS.md` §12, `academy/DECISIONS.md` (D-026), `academy/QA.md`, `academy/HANDOFF.md`, `academy/PROJECT_STATE.md`, `ATLAS-SECURITY.md`. Aucun nouveau contenu pédagogique, aucun changement architectural inutile, aucune activation publique ATLAS, aucun changement Cloudflare/mobile/Personal Alpha/QA6/workflows, aucune donnée personnelle, 0 € supplémentaire.

# Mission ATLAS SKILL PASSPORT 01 (19 Dec 2026)

Branche `academy/atlas-foundation`, base approuvée `3b4f84d8c045fb93d306ec0122766df2598c4d1b` (ACADEMY GLOBAL BACKUP V2 REVIEW 01), PR brouillon #52 vers `academy/checkpoint-qa`, source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`. Aucun merge, tag, déploiement, changement Cloudflare/mobile/Personal Alpha/QA6/packaging/workflows, aucune donnée personnelle, 0 € supplémentaire. Livrables racine non suivis : `ATLAS-SKILL-PASSPORT-01-REPORT.md`, `ATLAS-SKILL-PASSPORT-01.patch` + SHA-256, `ATLAS-SKILL-PASSPORT-01-logs/`.

- **LOT A — politique d'évaluation :** `academy/atlas/contract.mjs` formalise `atlas@1` : portes d'intégrité `document-structure`, `css-contradictions`, `safe-content` obligatoires pour tout crédit ; `skillChecks` figé dans chaque référentiel `atlas:<activityId>@<version>` associant chaque compétence à ses contrôles ; une compétence n'est créditée que si les portes et tous ses contrôles mappés passent. Un projet partiellement réussi crédite uniquement les compétences réellement démontrées, jamais les six automatiquement ; une porte en échec ne crédite rien. Statuts `none`/`Not practised yet`, `not-yet`/`Not yet complete`, `with-help`/`Solved with guidance`, `independent`/`Solved on your own` avec compteurs séparés. Brouillons, aperçus et exécutions ne sont pas des preuves ; références historiques inconnues visibles non créditées ; rétention jamais revendiquée (`retentionClaim: false`, une activité dédiée par compétence + un projet partagé étant insuffisants).
- **LOT B — passeport durable :** `academy/atlas/ui.mjs` rend `#atlasPassport` fonctionnel uniquement quand ATLAS est activé (`?atlas=1` loopback) : six compétences, meilleur niveau de preuve, réussites autonomes/assistées/non complètes, mention « Retention not assessed yet », résultats réels du projet `atlas.company-page` (date, résultat, contrôles réussis / total, compétences démontrées et « Not yet »), historique des tentatives avec `evaluationRef`, encart des références inconnues, note de politique et bouton vers le module. En mode normal sans activation, aucune section ni interface expérimentale n'est exposée. Aucun système de points ni certification.
- **LOT C — intégrité :** `academy/atlas/storage.mjs` expose `confirmedSnapshot()`, mis à jour uniquement après transaction IndexedDB confirmée ; le passeport lit toujours ce snapshot confirmé, jamais le document optimiste de l'éditeur. Une tentative issue d'une écriture en échec ou non confirmée n'est jamais créditée ; l'erreur affiche `#atlasPassportStorageNotice` ; le passeport se rafraîchit si une écriture se termine pendant qu'il est visible. Tests permanents : `academy/atlas/skill-passport.test.mjs` **7/7** (politique/mapping/portes, statuts, brouillon non probant, projet partiel 5/6 et portes en échec 0/6, rétention, références inconnues, sauvegarde/aller-retour/idempotence/conflits, snapshot confirmé), `storage.test.mjs` (confirmation après commit, exclusion de l'optimiste en échec), `test_atlas.py` (passeport, projet réel 15/16 puis complet 16/16, historique après rechargement, sauvegarde native restaurée et double import sans double attribution, référence inconnue non créditée, erreur de stockage sans crédit) et `test_global_v2.py` (preuves restaurées depuis la sauvegarde globale v2, double import idempotent, libellés de limites v1/v2). Non-régression Finance/Python : moteurs, formats et référentiels inchangés.
- **LOT D — cohérence des informations :** `academy/academy.mjs` remplace le texte ambigu par `#globalLimitsNote` (limites historiques v1 : sections Finance/Python ≤ 5 000 000 caractères JavaScript, fichier global ≤ 20 000 000 octets UTF-8, aucune limite UTF-8 par section, sans ATLAS) et `#globalV2LimitsNote` (limites strictes v2 : fichier final indenté ≤ 20 000 000 octets UTF-8, sections Finance/Python/ATLAS ≤ 5 000 000 octets UTF-8, refus explicite sans troncature et repli v1/natifs disponibles), sans modification de la logique de sauvegarde. Les textes ATLAS (accueil, panneau de sauvegarde native, page de travail, passeport) mentionnent clairement l'inclusion dans la sauvegarde globale v2 et l'exclusion de l'export v1 de compatibilité.
- **Validation locale :** Node ciblé **100/100**, suite Node complète **314/314** (0 fail/skip/todo), `test_atlas.py` **76 passed sur Chromium/Firefox/WebKit** (25 tests × 3 moteurs + origine hébergée simulée, 188,09 s), `test_global_v2.py` **25 passed, 2 skipped sur Chromium/Firefox/WebKit** (fermeture réelle CDP Chromium-only, 132,34 s), `test_backup.py` **11/11** (Chromium, 66,80 s), régressions Firefox/WebKit ciblées **10/10** (65,55 s), standalone **2/2** (3,17 s, build 100 modules **2388 KB**), Chromium complet **130 passed, 1 erreur de setup transitoire** (`test_hints_solution_and_reset` : fixture `#nav button` 20 s sous charge de l'hôte, relancée isolément **1 passed en 4,47 s**, aucune assertion en échec, aucun délai augmenté ni test supprimé ; 131 tests collectés), référentiels Python **106 entrées OK**, audit Finance `--check` et dérive curriculum exit 0. Deux timeouts transitoires Firefox `open_backup` lors de tentatives antérieures de `test_global_v2.py` ont été isolément réussis puis le passage complet final 3 moteurs est vert ; logs dans `ATLAS-SKILL-PASSPORT-01-logs/`.
- **Documentation et contraintes :** `ATLAS-CURRICULUM.md` §4 (tableau de correspondance activités/contrôles/compétences et politique), `ATLAS-ARCHITECTURE.md` §13, `ATLAS-SECURITY.md`, `academy/atlas/STORAGE.md` §7, `academy/BACKUP.md`, `academy/LABS.md` §13, `academy/PROJECT_STATE.md`, `academy/DECISIONS.md` (D-027), `academy/QA.md`, `academy/HANDOFF.md` ; rapport `ATLAS-SKILL-PASSPORT-01-REPORT.md`. Aucun nouveau module pédagogique, aucun changement de format de sauvegarde, aucun JavaScript apprenant, aucune activation publique ATLAS, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflows/packaging, aucune donnée personnelle, 0 € supplémentaire.

# Mission ATLAS MODULE 01 (19 Dec 2026)

Branche `academy/atlas-foundation`, base approuvée `5d368e9e4487841aef5760a294fcb60df78fdef3` (ATLAS SKILL PASSPORT 01), PR brouillon #52 vers `academy/checkpoint-qa`, source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`. Aucun merge, tag, déploiement, changement Cloudflare/mobile/Personal Alpha/QA6/packaging/workflows, aucune donnée personnelle, 0 € supplémentaire. Livrables racine non suivis : `ATLAS-MODULE-01-REPORT.md`, `ATLAS-MODULE-01.patch` + SHA-256, `ATLAS-MODULE-01-logs/`.

- **LOT A — correction ciblée du passeport :** `#atlasPassport` traite désormais aussi `lastWriteError` (rejet de validation de stockage enregistré par `trackStoreWrite`, même quand `store.error()` reste null et que `pendingRejection` est conservé par le stockage) : aucune tentative refusée n'est créditée (`confirmedSnapshot()` reste la seule source) et `#atlasPassportStorageNotice` « ATLAS write refused by storage validation » explique explicitement son absence. En onglet lecture seule, les preuves confirmées restent visibles mais `#atlasPassportReadOnlyNotice` précise que les nouvelles vérifications/aides de l'onglet ne sont ni enregistrées ni créditées. Tests navigateur permanents ajoutés dans `test_atlas.py` (rejet de validation par limite d'état + onglet lecture seule).
- **LOT B — Module 1:** `academy/atlas/content.mjs` (version de contenu 2) ajoute `ATLAS_MODULE_1` (`module1-layout-responsive`) avec six activités progressives (`atlas.layout-flex-row`, `atlas.layout-align-distribute`, `atlas.layout-grid-cards`, `atlas.layout-fluid-panel`, `atlas.layout-media-query`, `atlas.layout-mobile-first`) et le projet `atlas.storefront-collection`. Chaque item fournit explication, exemple guidé (`guidedExample`), consigne/tâches, exercice avec aperçu sandboxé, trois indices, solution de référence, contrôles déterministes et compétences versionnées. L'interface `academy/atlas/ui.mjs` regroupe les activités par module, affiche le panneau Concept/Guided example et propose les largeurs d'aperçu `Mobile 375px` / `Desktop 900px` / `Fit panel` (`academy/academy.css`).
- **LOT C — mini-projet professionnel :** `atlas.storefront-collection` (Harbor & Pine, e-commerce fictif) réutilise le HTML sémantique/accessible et le box-model du Module 0 dans une page de collection responsive : navigation Flexbox qui wrap, trois cartes produit, conteneur fluide, grille 1 colonne mobile puis 3 colonnes sous `@media (min-width: 48rem)`, gap et padding/bordure ; 12 compétences (6 Module 0 + 6 Module 1) et 20 contrôles au total. Aucune simulation globale d'entreprise e-commerce n'est implémentée.
- **LOT D — moteur sûr étendu :** `academy/atlas/css.mjs` ajoute uniquement un sous-ensemble borné (`align-content`, `justify-items`, `align-self`, `justify-self`, `flex-shrink`, `flex-basis`, `grid-template-columns`, `grid-template-rows`, `grid-auto-flow`) et `@media` limité à une condition unique `(min-width: longueur)` ou `(max-width: longueur)` en `px`/`rem`/`em`. `sanitizeCss` regroupe/sérialise ces blocs sans copier de CSS brut ; `createStyleEngine` filtre par viewport ; `evaluate.mjs` fournit deux moteurs statiques (320 px mobile, 1280 px desktop) ; `checks.mjs` ajoute les contrôles Module 1 et vérifie les contradictions dans chaque viewport. Sont explicitement refusés : `and`/OR, `prefers-*`, `@media` imbriqué, `repeat()`, `minmax()`, `calc()`, `min()`, `max()`, `clamp()`, raccourcis `flex`/`grid`, `position`, `float`, tracks invalides/négatifs et ressources externes. CSP interne et `iframe sandbox=""` inchangés ; aucun JavaScript apprenant. L'analyse statique n'est pas présentée comme une validation complète du rendu responsive : les tests navigateur vérifient en plus les styles calculés réels à 375/900 px.
- **LOT E — référentiels, curriculum, preuves :** sept référentiels Module 1 `@1` ajoutés en append-only dans `academy/atlas/contract.mjs` (aucun référentiel Module 0 modifié), `skillChecks` figé ; `curriculum/atlas.json` marque `flexbox-grid-responsive` implémenté avec les six compétences et ajoute le projet `atlas-storefront-collection` (apply vers les concepts Module 0 + responsive) ; `academy/atlas/module01.test.mjs` (5 tests) et `atlas.test.mjs`/`labs.test.mjs`/`curriculum.test.mjs` mis à jour. `test_atlas.py` ajoute les tests navigateur Module 1 (concept/exemple guidé, rendu réel mobile/desktop, media query réelle, passeport 12 compétences, projet 20/20, LOT A).
- **Validation locale :** Node ciblé `atlas/*.test.mjs` + `labs.test.mjs` + `global-backup*.test.mjs` + `backup.test.mjs` **105/105**, suite Node complète **319/319** (0 fail/skip/todo), `test_atlas.py` **85 passed sur Chromium/Firefox/WebKit** (28 tests × 3 moteurs + origine hébergée simulée, 248,25 s), `test_global_v2.py` **25 passed, 2 skipped sur Chromium/Firefox/WebKit** (fermeture réelle CDP Chromium-only, 155,92 s ; un timeout transitoire Firefox `globalImportPreview` lors d'une tentative antérieure, test isolé réussi en 18,76 s puis passage complet final vert), `test_backup.py` **11/11** (Chromium, 74,80 s), régressions Firefox/WebKit ciblées **10/10** (75,98 s), standalone **2/2** (3,69 s, build 100 modules **2475 KB**), Chromium complet **134 passed** (433,63 s, 0 échec/erreur, 134 tests collectés), référentiels Python **106 entrées OK**, audit Finance `--check` et dérive curriculum exit 0. Logs : `ATLAS-MODULE-01-logs/`.
- **Documentation et contraintes :** `ATLAS-CURRICULUM.md` §3/§5, `ATLAS-ARCHITECTURE.md` §2/§4/§13/§14, `ATLAS-SECURITY.md`, `academy/atlas/STORAGE.md` §7, `academy/BACKUP.md`, `academy/LABS.md` §13/§14, `academy/PROJECT_STATE.md`, `academy/DECISIONS.md` (D-028), `academy/QA.md`, `academy/HANDOFF.md` ; rapport `ATLAS-MODULE-01-REPORT.md`. Aucun changement de format de sauvegarde, aucun nouveau module hors première tranche Module 1, aucun JavaScript apprenant, aucune activation publique ATLAS, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflows/packaging, aucune donnée personnelle, 0 € supplémentaire.

# Mission ATLAS MODULE 01 REVIEW 01 (19 Dec 2026)

Branche `academy/atlas-foundation`, candidat corrigé `440884f38ada91a38d788efc7dd5cf27b0c7ba63` (ATLAS MODULE 01), PR brouillon #52 vers `academy/checkpoint-qa`, source QA6 `e96fda55d79c4b41de68b8067cc2713c630588b5`. Aucun merge, tag, déploiement, changement Cloudflare/mobile/Personal Alpha/QA6/packaging/workflows, aucune donnée personnelle, 0 € supplémentaire. Livrables racine non suivis : `ATLAS-MODULE-01-REVIEW-01-REPORT.md`, `ATLAS-MODULE-01-REVIEW-01.patch` + SHA-256, `ATLAS-MODULE-01-REVIEW-01-logs/`.

- **AT-M1-001 — faux positifs de grilles :** sur `atlas.storefront-collection`, `grid-template-columns: 0px 0px 0px` et `1000px 1000px 1000px` obtenaient 20/20 et 12 compétences (reproduit dans `pre-fix-reproduction.log`). `gridTrackCount(value, viewportWidth, gapValue)` dans `academy/atlas/checks.mjs` reçoit désormais la largeur de référence et la gouttière : il refuse les dimensions nulles (`0`, `0px`, `0fr`, `0%`, etc.) et les largeurs définies estimables (`px`, `rem`/`em` à 16 px, `pt`, `%`/`vw`) dont la somme avec les gouttières horizontales connues dépasse la largeur du viewport. Les alternatives fixes ou en pourcentage qui tiennent restent acceptées (`200px 1fr 200px`, `200px 200px 200px`, `10rem 1fr 10rem`, `30% 1fr 30%`, `80px 80px 80px`), de même que les alternatives flexibles. Le CSS reste sûr/supporté (`safe-content` vrai) ; les variantes zéro/1000px échouent `storefront-grid` et `storefront-mobile-first` (18/20) et ne créditent plus `web.grid-layout.apply` ni `web.mobile-first-layout.apply` (crédit partiel des autres compétences conservé). Limites documentées : pas de moteur de layout (`fr`, `auto`/`min-content`/`max-content`, `ch`, `vh` comptés sans être mesurés ; plafonds de conteneur, `repeat()`/`minmax()`, enroulement et grilles imbriquées non simulés). Les activités `atlas.layout-grid-cards` et `atlas.layout-mobile-first` refusent aussi ces tracks.
- **AT-M1-002 — concordance viewports/aperçus :** `ATLAS_STATIC_VIEWPORTS` devient `{ mobile: 375, desktop: 900 }` (au lieu de 320/1280), source commune des contrôles statiques, des libellés/boutons d'aperçu (`Mobile 375px` / `Desktop 900px`), du statut `#atlasPreviewWidthStatus` et des styles CSS des iframes ; `academy.css` retire les bordures horizontales des iframes à largeur fixe (border-box global) pour que leur largeur de contenu réelle et `window.innerWidth` soient exactement 375 px et 900 px. Les breakpoints `min-width` valides vont de 40rem (640 px) à la référence desktop 900 px inclus : `48rem`/`50rem` restent valides, `64rem` (1024 px) et les surcharges `850px`/`1100px` échouent à 900 px. Les consignes (`content.mjs`) et le statut d'aperçu indiquent explicitement que seuls ces deux points de référence sont contrôlés et qu'aucune largeur intermédiaire n'est certifiée.
- **Preuves avant/après :** avant correction, `pre-fix-reproduction.log` montrait 20/20 et 12 compétences pour les quatre variantes, `module01-review01.test.mjs` échouait 3/3 et le test navigateur Chromium échouait sur la largeur réelle d'iframe. Après correction : `module01-review01.test.mjs` 3/3, 14 solutions officielles valides, alternatives acceptées, test navigateur `test_atlas_module1_review01_viewport_alignment_grid_limits_and_credit` (largeurs réelles exactes 375/900, styles calculés, refus 64rem/0px/1000px, passeport : 3 tentatives de projet en échec, Grid/mobile-first `Not yet complete` 0/0/3, aucun 20/20 ni crédit indu). Validation locale complète : `module01-review01.test.mjs` **3/3**, Node ciblé **108/108**, suite Node complète **322/322** (0 fail/skip/todo), `test_atlas.py` **88 passed sur Chromium/Firefox/WebKit** (29 tests × 3 moteurs + origine hébergée simulée, 276,70 s), `test_global_v2.py` **25 passed, 2 skipped sur Chromium/Firefox/WebKit** (fermeture réelle CDP Chromium-only, 169,70 s), `test_backup.py` **11/11** (Chromium, 85,03 s), régressions Firefox/WebKit ciblées **10/10** (102,53 s, 211 désélectionnés), standalone **2/2** (4,10 s, build 100 modules **2480 KB**), Chromium complet local **132 passed, 3 erreurs de setup transitoires** (fixture `#nav button` 5 s/20 s sur `test_double_submit_records_one_attempt`, `test_learner_tests_are_ignored_and_test_runs_are_fresh[chromium]` et `test_stale_runner_saved_project_reports_persisted_state[chromium]` sous charge de l'hôte ; relancés isolément **3 passed en 12,48 s**, aucune assertion en échec, aucun délai augmenté ni test supprimé ; 135 tests collectés), référentiels Python **106 entrées OK**, audit Finance `--check` et dérive curriculum exit 0. Logs : `ATLAS-MODULE-01-REVIEW-01-logs/`.
- **Documentation et contraintes :** `ATLAS-CURRICULUM.md` §3/§5, `ATLAS-ARCHITECTURE.md` §2/§4/§14/§15, `ATLAS-SECURITY.md`, `academy/atlas/STORAGE.md` §6, `academy/LABS.md` §14/§15, `academy/PROJECT_STATE.md`, `academy/DECISIONS.md` (D-029), `academy/QA.md`, `academy/HANDOFF.md` ; rapport `ATLAS-MODULE-01-REVIEW-01-REPORT.md`. Aucun nouveau module, aucune reconstruction générale d'ATLAS, aucun changement de référentiel/version de contenu/format de sauvegarde/CSP/sandbox, aucun JavaScript apprenant, aucune activation publique ATLAS, aucun changement mobile/Cloudflare/Personal Alpha/QA6/workflows/packaging, aucune donnée personnelle, 0 € supplémentaire.
