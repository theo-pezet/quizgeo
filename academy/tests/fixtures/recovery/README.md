# Recovery fixtures (synthetic, versioned)

These files are synthetic test data only. They contain no personal data, no real backups and no secrets.

- `finance-state-v3.json`: a validated Finance & Analytics v3 state with successful and failed attempts, hints, notes, an open exercise and a two-month simulator game, plus the supported `theme` preference.
- `python-workspace-v2.json`: a validated Python workspace format-2 document with code revisions, successful/failed attempts, hints, historical (`py5.periods@1`) and current (`py5.periods@2`) evaluation references, a review-context attempt, and a multi-file project with file revisions.

They are used by the isolated-profile browser tests for DR-002 (native backups) and DR-001 (global backup). If the storage schema changes, regenerate valid fixtures with the application modules rather than editing records by hand; never replace them with a real user backup.
