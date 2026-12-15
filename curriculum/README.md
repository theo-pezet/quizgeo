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
