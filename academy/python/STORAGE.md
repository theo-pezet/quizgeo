# Python workspace storage, format 1 (`skilltrail.python.v1`)

The Python workspace keeps its data in its own `localStorage` key, on Academy's origin, never on the runner's. It is independent of the Finance Lab save (`skilltrail.academy.finance.v3`) and shares only the tab lock, so one tab writes at a time.

```json
{
  "schema": "skilltrail.python", "version": 1,
  "exercises": { "py0.ctr": { "head": "<revision id>", "revisions": [ { "id": "…", "at": "ISO date", "kind": "autosave|run|test|reset|import|start", "code": "…" } ] } },
  "attempts": [ { "id": "…", "exerciseId": "py0.ctr", "version": 1, "at": "…", "seed": 123, "passed": 2, "total": 2, "ok": true, "failed": [] } ],
  "help": [ { "id": "…", "exerciseId": "py0.ctr", "type": "hint-1|hint-2|hint-3|solution", "at": "…" } ],
  "reviews": { "utm-url-cleaner": { "checked": [0, 2], "at": "…" } }
}
```

## Revisions

- **Autosave.** The code is saved 0.5 s after typing stops. An autosave replaces the previous autosave if that one is less than 2 minutes old.
- **Kept revisions.** Run, Test and Reset create revisions that are kept. Reset keeps the replaced code in the history.
- **Cap.** At most 40 revisions per exercise. The oldest go first; the head is never removed.

## Evidence

- Only test runs are attempts. A plain run is not evidence.
- Hints and the solution are recorded once per exercise.
- Documentation, Stop and crashes of the runtime are never recorded against the learner.

| Status | When |
|---|---|
| *Passed on your own* | The first passing test run came before any help |
| *Passed with n hints* | Hints were seen before the first passing test run |
| *Passed after seeing the solution* | The solution was seen before the first passing test run |
| *…then again on new data* | After the solution, another passing test run used a different seed |

`reviews` is optional: the self-assessment grid of an open project. It is not evidence. On import, ours is kept when both sides differ, and the difference is reported as a conflict.

## Failures

- **Unreadable save:** it is never overwritten. The workspace works in memory and asks the learner to export.
- **Changed by another tab, or no tab lock:** saving is paused, with a message.
- **Storage full or refused:** the code stays on screen, with a message to export it.
- **Runtime crash:** it cannot lose code, because code is saved by Academy before each run.

## Backup (`skilltrail.python.backup`, version 1)

The backup file is `{format, version, notice, exportedAt, data}`, where `data` has the format above.

**Import:**
1. The file is validated completely first. An invalid file changes nothing.
2. Revisions, attempts and help records are merged by id.
3. When both sides moved the same exercise to different code, our head stays the head and theirs goes into the history. This is reported as a conflict.

**Not tamper-proof:** anyone can edit this JSON. It records practice, not certification.

**Next formats.** Datasets (Module 3) will go to IndexedDB with a manifest; this format will be migrated, never replaced silently. Project export already produces a `.zip` (`python/zip.mjs`).
