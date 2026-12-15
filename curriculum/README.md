# curriculum/ — common map between the mobile app and Academy (proposal v0)

**Status: preparation only.** Nothing reads these files yet. The skill registry has not moved here, and the mobile app is not changed. Before any migration, the real mobile content will be mapped and reviewed (Théo, ChatGPT).

- `schema.json`: JSON Schema of the map. It holds ids and typed links (`teaches`, `practises`, `applies`, `requires`), never content.
- `examples/roas.json`: two concepts to illustrate the shape. They are not reviewed.

## Statuses (per concept)

**Computed from activities.** These are never typed by hand, so they cannot go stale:
- **Practice available**: at least one Academy exercise `practises` a skill of the concept.
- **Project available**: at least one project `applies` a skill of the concept.

**Explicit decisions** (`decision`, with a reason, an author and a date; reviewable):
- **Theory only**: mobile teaches it, and practice on a computer is not useful (e.g. the history of AI).
- **Practice planned**: practice is needed and not built yet.
- **Academy extension**: taught in Academy with no mobile lesson (e.g. confidence intervals today).

**Neither computed nor decided:** **Unmapped**, meaning no link and no decision yet.

The availability statuses take precedence over the decisions. A concept decided "practice planned" becomes "practice available" automatically once an exercise exists. The decision record is kept for history.

## Rules

- Ids are permanent, English and kebab-case. Renaming adds the old id to `aliases`; an alias is never reused.
- Links are explicit and carry who reviewed them. They are **never inferred** from similar names or card keys. Card keys may *suggest* candidates for a reviewer, never create links.
- A check in each app's CI will fail on dangling ids. It will be added when the map is first used.

## Independent evolution of the mobile app and Academy (Forge tranche 3)

The mobile app is not finished: questions, answers, explanations and features will keep changing. That must never block Academy, and Academy must never block the mobile app.

1. **Each app evolves on its own.** Academy's tests read the **committed snapshot** `inventory/mobile-python.json`, never the live mobile files. A mobile commit cannot break Academy's build.
2. **Skill ids are stable.** Academy evidence is attached to Academy activities and skills (`python.<concept>.<facet>`), never to mobile question keys. Mobile ids are used only for the map and the "seen on mobile" recap.
3. **A corrected mobile question is "reworded".** It has the same id and different wording. The drift report lists it, and nothing needs to change in Academy.
4. **A new mobile notion is "new".** The drift report lists it as *to map*. It has no decision until someone reviews it.
5. **A removed or renamed id that the map or an activity uses is "broken".** The report names it and who uses it. Three fixes are possible:
   - an alias in `mobile-aliases.json` (`{"units": {"old": "new"}, "cards": {…}}`);
   - a remapping;
   - retiring the link, with a dated decision.
6. **Migrations preserve evidence.** Aliases keep old links valid. Academy activities keep their own ids and versions, so past attempts stay readable.
7. **An outdated map never makes Academy unusable.** At runtime Academy only displays mobile titles from the snapshot; an unknown id is shown as the id.

**Tools:**
- `node academy/tools/curriculum-drift.mjs` (`--github` prints CI annotations; `--strict` fails on broken references) compares the live mobile content with the snapshot and the map.
- `node academy/tools/mobile-inventory.mjs` refreshes the snapshot. Refreshing it is an **Academy** change, made when Academy is ready: from then on `academy/curriculum.test.mjs` requires every snapshot unit to be mapped, and every reference to resolve. Use `CURRICULUM_STRICT=1` to check the live content strictly beforehand.

**CI:**
- Academy's workflow runs the drift report on every change to the mobile content files. It is non-blocking: warnings for broken references, notices for new or reworded content.
- Academy's own checks stay blocking: map structure, ids, links, activities.
