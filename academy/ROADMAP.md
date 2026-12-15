# Skilltrail — Mobile and Academy: roadmap of the common map

*Recorded in Summit phase 3, slice 2; updated in Summit phase 4, slice 1 (15 Dec 2026). A requirement and an architecture proposal. Only the schema is prepared (`curriculum/`, not in use); the mobile app is not modified.*

## 1. The requirement (Théo, Product Owner)

Skilltrail Academy must not become only a financial calculation platform.

- **The mobile app teaches**: concepts and knowledge, in short sessions.
- **Academy applies them**: exercises, simulations and real projects on a computer.

| Mobile (knowledge) | Academy (practice) |
|---|---|
| Finance, marketing analytics | Spreadsheets, financial analysis, budget reviews |
| SEO | Site audits, SEO strategies |
| Python | Programming, data analysis |
| HTML / CSS / JavaScript | Building sites and applications |
| AI | Building neural networks, small Transformers, RAG, agents |
| Management | Decisions and simulated professional situations |

- All mobile knowledge counts in the learner's overall path, but **not every lesson needs a dedicated PC exercise**.
- **One project can draw on several lessons**, sometimes from several subjects. For example, an SEO audit uses HTML, analytics and writing.
- The future common map links:
  - mobile lesson ids;
  - skill ids;
  - Academy practical activities;
  - prerequisites;
  - professional projects;
  - a teaching coverage status.

## 2. What exists today (ids only, observed in the repository)

- **Mobile.** Subjects (`marketing`, `ia`, `python`, `html`, `css`, `js`, `secu`) contain units (`mkt-analytics-1`, `py-3`…, 105 units). Units contain cards whose keys name a concept: `mkt-paid-1:def:marketing-roas`, `mkt-analytics-1:cloze:marketing-ctr`. Card keys are frozen by tests (`keys-v1.2.json`), so they are a stable base for references.
- **Academy.**
  - Lessons have ids such as `acq.roas-mer` and `bud.marginal`; exercises have ids within their lesson (`acq.roas-mer/roas`) and generators have versioned ids (`acq.roas@1`).
  - Missions have ids too (`mission.qbr`).
  - Skills have ids of the form `<domain>.<concept>.<facet>`. They live in a registry (`academy/skills.mjs`, version 7) designed from the start to become the common registry.
- **The gap.** Mobile has no Finance subject. The finance chapters in Academy rely on mobile's marketing analytics concepts: ROAS, CPA, CTR, AOV, subscription and repurchase.

## 3. Proposed architecture (Claude's opinion, for ChatGPT's review)

### Principle: map ids, never copy content

Each app keeps its own content and its own way of teaching. The map holds only **identifiers and typed links**. A definition, a question or an exercise is never duplicated in the map. That avoids two texts drifting apart.

### One small, versioned data package, in this repository

A folder `curriculum/` at the root, independent of both apps. It holds JSON with a JSON Schema and no runtime code:

| File | Holds | Owner |
|---|---|---|
| `skills.json` | Skill ids (`finance.roas.apply`…), labels (en, fr), facet, aliases (ids never change) | Shared; the Academy registry moves here |
| `concepts.json` | Concept ids shared by both apps (`roas`, `ctr`, `ltv`), each with its skills | Shared |
| `mobile.json` | Mobile unit or card-concept → concept ids (`marketing-roas` → `roas`) | Mobile side |
| `academy.json` | Academy lessons, exercises and missions → skill ids. Generated from `academy/content`, never typed by hand | Generated |
| `projects.json` | Professional projects: the skills they apply, the lessons they draw on, their prerequisites | Academy side |
| `coverage.json` | Not stored: computed by a script and published as a report | Computed |

### Links are typed and stay at the concept or skill level

- **Link types:**
  - `teaches`: a mobile card or unit teaches a concept;
  - `practises`: an Academy exercise practises a skill;
  - `applies`: a project applies a skill in context;
  - `requires`: a prerequisite between skills.
- **Concept or skill level, not card by card:**
  - mapping each of the ~1,900 mobile cards to exercises would be unmaintainable;
  - a card key already names its concept (`def:marketing-roas`), so the mobile mapping is mostly derived.

### Statuses: computed availability, explicit decisions (updated, phase 4)

ChatGPT's statuses are adopted, with one rule that separates facts from choices:

| Status | Kind | Meaning |
|---|---|---|
| **Practice available** | computed | At least one Academy exercise `practises` a skill of the concept |
| **Project available** | computed | At least one project `applies` a skill of the concept |
| **Theory only** | decision | Mobile teaches it; practice on a computer is not useful (reason required) |
| **Practice planned** | decision | Practice is needed, not built yet |
| **Academy extension** | decision | Taught in Academy with no mobile lesson (e.g. confidence intervals today) |
| **Unmapped** | default | No link and no decision yet |

- **Computed statuses** come from the existing activities, so they cannot go stale.
- **Decisions** carry a reason, an author and a date, and stay reviewable.
- A computed status takes precedence over a decision: once an exercise exists, "practice planned" shows as "practice available". The decision record is kept for history.

A script in each app's CI checks that every id in the map exists, and fails on dangling references. That lets the map evolve without silent breakage.

### Why not a database, a backend or a shared npm package now

- Zero cost, nothing to host.
- Both apps already validate their content with tests.
- JSON files read by tests in both CIs are enough.
- Revisit only if non-developers must edit the map: then a small editor that writes the same JSON.

### What to avoid

- Two registries of skills: the Academy registry becomes the shared one. The mobile app reads it later, when Théo decides; nothing changes on mobile now.
- Ids that encode a language or a title: ids stay English, kebab-case and permanent, with aliases.
- Linking content by text similarity: links are explicit and reviewed.
- "Coverage = number of exercises". A project that applies five skills in context can be worth more than ten drill exercises.

## 4. Order of work (proposal)

1. **Done (this slice).** Record the requirement and the architecture (this file).
2. **Prepared (phase 4, slice 1).**
   - `curriculum/schema.json` (proposal v0) and a two-concept example.
   - A test that checks that every id in the example exists: Academy lessons and exercises, skills, and mobile card keys, read-only from `keys-v1.2.json`. That test is the prototype of the dangling-id check.
   - Links carry `reviewedBy` and are never inferred from similar names or card keys.
3. **Next, after the mobile content is mapped and reviewed.** Move the Academy skill registry into `curriculum/` and generate `academy.json` from content. Academy only; no mobile change.
4. **Then.** Map the mobile **marketing** concepts that Academy finance uses (ROAS, CPA, CTR, AOV, retention, subscription). Produce the first coverage report.
5. **Later, with Théo's go for mobile changes.**
   - The mobile app reads `skills.json` to show "practise this on a computer".
   - Academy shows which mobile lessons prepare a project.
6. **Each new Academy lab** (SEO audit, Python data analysis, web building, AI builds) starts by listing the mobile concepts it applies. Projects come first; drill exercises fill the gaps.

## 5. Illustration (not the full map)

```
concept roas          teaches  ← mobile mkt-paid-1:def:marketing-roas, mkt-paid-1:cloze:marketing-roas
skill   finance.roas.apply  practises ← academy acq.roas-mer/roas, CAC workspace (Professional)
skill   acquisition.roas-mer.interpret  practises ← academy acq.roas-mer quick checks
project mission.qbr   applies  → customer.ltv-cac.apply, budget.marginal.apply, budget.scenario.apply …
status  roas: taught and practised; applied in mission.qbr through LTV/CAC
```
